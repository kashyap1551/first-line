import type { TokenUsage } from "./ai-config";
import { AiInvalidOutputError } from "./ai-errors";
import { answerQuestion, type CheckFailure, type RetryKind, type Topic } from "./answer";
import type { Article } from "./content";
import type { CallFacts, CaseRun, EvalReport, ReportRow } from "./eval-report";
import { evalHistory, type EvalCase } from "./eval-score";

// The model comparison (Step 93, Phase B): replies that came back from a batch are put
// through the real answer step, with the same checks as the live site, and scored by the
// same code as every counted run.

/** What came back for one AI call: text, an unusable reply, or no reply at all. */
export type Reply =
  | { text: string; usage?: TokenUsage; stop?: string | null }
  | { invalid: true; usage?: TokenUsage }
  | { failed: true };

export type Need = { system: string; user: string };

/**
 * Runs one case through the answer step with the replies so far. If the answer step asks
 * for one more, returns that request instead of a result.
 */
export async function replayCase(
  c: EvalCase,
  articles: Article[],
  replies: Reply[],
  /** A visitor's own articles (Step 130): their instructions and the articles their browser picked. */
  own?: { instructions: string; chosen: { first: string[]; second: string[] } },
): Promise<{ run: CaseRun } | { need: Need }> {
  let sent = 0;
  let need: Need | undefined;
  let topic: Topic | undefined;
  let checkFailure: CheckFailure | undefined;
  const answerRetries: RetryKind[] = [];
  const calls: CallFacts[] = [];
  // The answer step logs a failed call; asking for a reply we don't have yet is not one.
  const logError = console.error;
  console.error = () => {};
  try {
    const result = await answerQuestion(c.question, {
      articles,
      aiEnabled: "true",
      history: evalHistory(c),
      ...own,
      callAi: async ({ system, user }) => {
        const reply = replies[sent];
        if (!reply) {
          need = { system, user };
          throw new Error("a reply is needed");
        }
        sent++;
        if ("failed" in reply) throw new Error("the call failed");
        if (reply.usage) {
          calls.push({
            httpStatus: 200,
            promptTokens:
              reply.usage.input_tokens + (reply.usage.cache_creation_input_tokens ?? 0) + (reply.usage.cache_read_input_tokens ?? 0),
            cachedTokens: reply.usage.cache_read_input_tokens ?? 0,
            completionTokens: reply.usage.output_tokens,
          });
        }
        if ("invalid" in reply) throw new AiInvalidOutputError();
        return reply.text;
      },
      beforeRetry: async (kind) => void answerRetries.push(kind),
      onCheckFailed: (failure) => (checkFailure = failure),
      onTopic: (t) => (topic = t),
    });
    if (need) return { need };
    return {
      run: {
        id: c.id,
        result,
        calls,
        sent,
        seconds: 0,
        ...(c.history ? { historySent: true } : {}),
        ...(answerRetries.includes("quote") ? { quoteRetried: true } : {}),
        ...(answerRetries.length > 0 ? { answerRetries } : {}),
        ...(checkFailure ? { checkFailure } : {}),
        ...(topic ? { topic } : {}),
      },
    };
  } finally {
    console.error = logError;
  }
}

export type ModelSummary = {
  model: string;
  /** Wrong answers over all questions, not only the ones in a bar. */
  wrong: number;
  /** Of the 7 older bars (5 core, 2 version 2). */
  olderBarsPassed: number;
  /** Of the 9 version 3 groups. */
  groupsPassed: number;
  medianSeconds: number | null;
  usdPerRun: number;
};

export const summarize = (
  model: string,
  report: EvalReport,
  medianSeconds: number | null,
  usdPerRun: number,
): ModelSummary => ({
  model,
  wrong: report.rows.filter((r) => r.verdict === "wrong_answer").length,
  olderBarsPassed: [...report.core.bars, ...(report.v2?.bars ?? [])].filter((b) => b.pass === true).length,
  groupsPassed: (report.v3 ?? []).filter((g) => g.pass === true).length,
  medianSeconds,
  usdPerRun,
});

/**
 * The rule written before the run (docs/AI-UPGRADE.md): a Claude model must pass all 7
 * older bars, have no more wrong answers than the current model, pass at least as many
 * version 3 groups and reply in under 5 seconds (median). "current" when none does.
 */
export function recommend(current: ModelSummary, candidates: ModelSummary[]): string {
  const good = candidates.filter(
    (m) =>
      m.olderBarsPassed === 7 &&
      m.wrong <= current.wrong &&
      m.groupsPassed >= current.groupsPassed &&
      m.medianSeconds !== null &&
      m.medianSeconds < 5,
  );
  good.sort((a, b) => a.wrong - b.wrong || a.usdPerRun - b.usdPerRun);
  return good[0]?.model ?? "current";
}

type SheetRow = Pick<ReportRow, "id" | "outcome" | "verdict" | "answer" | "reason">;

const ORDERS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];

const shown = (row: SheetRow | undefined) => {
  if (!row) return "no result";
  if (row.outcome === "answered") return `answered: "${row.answer}"`;
  if (row.outcome === "handover") return "handed to a person";
  return row.outcome === "declined" ? "turned away as off-topic" : row.outcome;
};

/**
 * For reading blind: the questions where the three runs differ, with the replies as X, Y
 * and Z in an order that changes from question to question. The key is kept apart.
 */
export function blindSheet(cases: EvalCase[], byModel: Record<string, SheetRow[]>) {
  const models = Object.keys(byModel);
  const key: Record<string, Record<string, string>> = {};
  const parts = [
    "# Blind reading sheet\n\nQuestions where the three runs differ. Say which reply is best, then open blind-key.json.",
  ];
  for (const c of cases) {
    const rows = models.map((m) => byModel[m].find((r) => r.id === c.id));
    if (new Set(rows.map((r) => `${r?.outcome}|${r?.verdict}`)).size < 2) continue;
    const order = ORDERS[Number(c.id.slice(1)) % ORDERS.length].filter((i) => i < models.length);
    key[c.id] = Object.fromEntries(order.map((model, i) => ["XYZ"[i], models[model]]));
    const earlier = c.history?.at(-1)?.question;
    parts.push(
      [
        `## ${c.id}`,
        ...(earlier ? [`Earlier question: ${earlier}`] : []),
        `Question: ${c.question}`,
        `The test expects: ${c.expected}${c.accepted_ids.length ? ` (${c.accepted_ids.join(", ")})` : ""}`,
        "",
        ...order.map((model, i) => `- ${"XYZ"[i]}: ${shown(rows[model])}`),
      ].join("\n"),
    );
  }
  return { sheet: `${parts.join("\n\n")}\n`, key };
}
