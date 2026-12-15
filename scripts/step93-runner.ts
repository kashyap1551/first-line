// Phase B of Step 93 (the paid runs), written so that tests can drive it with a fake
// service. scripts/step93.ts wires it to the real Claude API and to the files.
//
// Money rules: nothing is submitted whose worst case could take the total past $3; what a
// batch really cost is added from the reply's token counts; a stage's replies are saved
// and never paid for twice.

import { AI_STEPS, ANTHROPIC_PRICES, BATCH_FACTOR, costUsd, type AiStep, type AnthropicModel, type TokenUsage } from "../lib/ai-config";
import { ANSWER_SCHEMA } from "../lib/ai-schemas";
import { answerQuestion } from "../lib/answer";
import { anthropicClient, buildRequest, logCall, replyText, withRetries } from "../lib/anthropic";
import { blindSheet, recommend, replayCase, summarize, type Reply } from "../lib/compare";
import { buildReport, localDate, type CaseRun, type EvalReport } from "../lib/eval-report";
import { caseGroup, evalHistory, type EvalCase } from "../lib/eval-score";
import { checksText } from "../lib/eval-v3";
import {
  checkDraft,
  checkGrade,
  DRAFT_SCHEMA,
  draftGate,
  draftSystem,
  draftUserMessage,
  GRADE_PROMPT,
  GRADE_SCHEMA,
  gradeUserMessage,
  type Draft,
  type Grade,
} from "../lib/gap-draft";
import { findGaps } from "../lib/gaps";
import { articles } from "../lib/help-centre";
import { DEMO_CONVERSATIONS } from "../lib/insights-data";
import { PROMPT } from "../lib/prompt";
import { needsAi } from "../lib/smalltalk";
import { checkTopic, labelGate, topicList, topicSchema, topicSystem, topicUserMessage, type TopicLabel } from "../lib/topics";

export const BUDGET_USD = 3;
/** The most requests the whole round may send. */
export const ROUND_CALL_CAP = 600;
/** Added to a request's size in the worst case: what the service puts around it. */
const OVERHEAD_TOKENS = 1000;
const POLL_MS = 30_000;
const DRAFTS = 5;
const SPEED_CASES = 10;

export type BatchItem = { id: string; step: AiStep; params: ReturnType<typeof buildRequest> };
export type ReplyMessage = { stop_reason: string | null; content: { type: string; text?: string }[]; usage: TokenUsage };
/** message is null when the request errored, expired or was cancelled (not billed); error says which. */
export type BatchOutcome = { id: string; message: ReplyMessage | null; error?: string };

export type BatchApi = {
  create(items: BatchItem[]): Promise<string>;
  ended(batchId: string): Promise<boolean>;
  results(batchId: string): Promise<BatchOutcome[]>;
};

export type Ledger = {
  spentUsd: number;
  calls: number;
  entries: { at: string; stage: string; model: string; calls: number; inputTokens: number; outputTokens: number; usd: number }[];
  /** Submitted and not yet counted. */
  pending: Record<string, { batchId: string; worstUsd: number }>;
};

/** The money rules of a run. Step 93 uses the two constants above; the held-out run (Step 96) has its own, tighter ones. */
export type Limits = { budgetUsd: number; callCap: number };

export type RunnerDeps = {
  api: BatchApi;
  /** JSON files by name, e.g. "spend" or "raw/topics". null when there is none. */
  store: { read(name: string): unknown; write(name: string, value: unknown): void };
  sleep: (ms: number) => Promise<void>;
  log: (line: string) => void;
  now: () => Date;
  commit?: string;
  /** Left out: $3 and 600 calls (Step 93). */
  limits?: Limits;
};

export class BudgetStop extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BudgetStop";
  }
}

/** The most these requests could cost: every byte a token, and every reply at max_tokens. */
export function worstCaseUsd(items: BatchItem[], { batch = true } = {}): number {
  const usd = items.reduce((sum, { params }) => {
    const price = ANTHROPIC_PRICES[params.model];
    const inputPrice = Array.isArray(params.system) ? price.cacheWrite : price.input;
    const input = Buffer.byteLength(JSON.stringify(params), "utf8") + OVERHEAD_TOKENS;
    return sum + (input * inputPrice + params.max_tokens * price.output) / 1_000_000;
  }, 0);
  return usd * (batch ? BATCH_FACTOR : 1);
}

const loadLedger = (deps: RunnerDeps): Ledger =>
  (deps.store.read("spend") as Ledger | null) ?? { spentUsd: 0, calls: 0, entries: [], pending: {} };

const limitsOf = (deps: RunnerDeps): Limits => deps.limits ?? { budgetUsd: BUDGET_USD, callCap: ROUND_CALL_CAP };

function checkMoney(deps: RunnerDeps, ledger: Ledger, worstUsd: number, calls: number) {
  const { budgetUsd, callCap } = limitsOf(deps);
  const reserved = Object.values(ledger.pending).reduce((sum, p) => sum + p.worstUsd, 0);
  if (ledger.spentUsd + reserved + worstUsd > budgetUsd) {
    throw new BudgetStop(
      `Stopped before spending: $${(ledger.spentUsd + reserved).toFixed(4)} spent or waiting, and this could add $${worstUsd.toFixed(4)}, over the $${budgetUsd} limit.`,
    );
  }
  if (ledger.calls + calls > callCap) throw new BudgetStop(`Stopped: the round's limit of ${callCap} calls.`);
}

/** Adds a stage's real cost, from the token counts of its replies. */
function count(deps: RunnerDeps, stage: string, items: BatchItem[], outcomes: BatchOutcome[]) {
  const ledger = loadLedger(deps);
  const byModel = new Map<AnthropicModel, Ledger["entries"][number]>();
  for (const { id, message, error } of outcomes) {
    const item = items.find((i) => i.id === id);
    if (!item) continue;
    const { model } = item.params;
    // The kind only: the reason in full stays in the saved replies.
    logCall(item.step, model, message?.usage ?? null, { batch: true, ...(message ? {} : { failed: error?.split(":")[0] ?? "no_result" }) });
    if (!message) continue;
    const usage = message.usage;
    const entry = byModel.get(model) ?? { at: deps.now().toISOString(), stage, model, calls: 0, inputTokens: 0, outputTokens: 0, usd: 0 };
    entry.calls += 1;
    entry.inputTokens += usage.input_tokens + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0);
    entry.outputTokens += usage.output_tokens;
    entry.usd += costUsd(model, usage, { batch: true });
    byModel.set(model, entry);
  }
  for (const entry of byModel.values()) {
    ledger.entries.push(entry);
    ledger.spentUsd += entry.usd;
  }
  delete ledger.pending[stage];
  deps.store.write("spend", ledger);
  deps.log(`  ${stage}: done. Spent so far $${ledger.spentUsd.toFixed(4)} of $${limitsOf(deps).budgetUsd}.`);
}

/** One batch, once: saved replies are reused, and a batch already submitted is waited for. */
async function submit(deps: RunnerDeps, stage: string, items: BatchItem[]): Promise<BatchOutcome[]> {
  const saved = deps.store.read(`raw/${stage}`) as { outcomes: BatchOutcome[] } | null;
  if (saved) {
    if (loadLedger(deps).pending[stage]) count(deps, stage, items, saved.outcomes);
    return saved.outcomes;
  }
  const ledger = loadLedger(deps);
  let batchId = ledger.pending[stage]?.batchId;
  if (!batchId) {
    const worstUsd = worstCaseUsd(items);
    checkMoney(deps, ledger, worstUsd, items.length);
    batchId = await deps.api.create(items);
    ledger.calls += items.length;
    ledger.pending[stage] = { batchId, worstUsd };
    deps.store.write("spend", ledger);
    deps.log(`  ${stage}: submitted ${items.length} requests (at most $${worstUsd.toFixed(4)}), batch ${batchId}`);
  }
  while (!(await deps.api.ended(batchId))) {
    deps.log(`  ${stage}: waiting for the batch`);
    await deps.sleep(POLL_MS);
  }
  const outcomes = await deps.api.results(batchId);
  deps.store.write(`raw/${stage}`, { batchId, outcomes });
  count(deps, stage, items, outcomes);
  return outcomes;
}

/** The replies by request id. A request with no result is sent once more. */
export async function runBatch(deps: RunnerDeps, stage: string, items: BatchItem[]): Promise<Map<string, ReplyMessage | null>> {
  const replies = new Map<string, ReplyMessage | null>(items.map((i) => [i.id, null]));
  for (const outcome of await submit(deps, stage, items)) replies.set(outcome.id, outcome.message);
  const failed = items.filter((i) => !replies.get(i.id));
  if (failed.length > 0) {
    for (const outcome of await submit(deps, `${stage}-again`, failed)) replies.set(outcome.id, outcome.message);
  }
  return replies;
}

const textOf = (message: ReplyMessage | null | undefined) => {
  if (!message) return null;
  try {
    return replyText(message);
  } catch {
    return null;
  }
};

// ---------------------------------------------------------------- topics

function topicItems() {
  const labels = topicList(articles);
  const system = topicSystem(articles);
  const list = DEMO_CONVERSATIONS.filter((c) => labelGate(c.question));
  const items: BatchItem[] = list.map((c) => ({
    id: `topic-${c.id}`,
    step: "topic_label",
    params: buildRequest("topic_label", { system, user: topicUserMessage(c.question, c.earlier), schema: topicSchema(labels) }),
  }));
  return { labels, list, items };
}

export async function runTopics(deps: RunnerDeps) {
  const { labels, list, items } = topicItems();
  const replies = await runBatch(deps, "topics", items);
  const out: Record<string, TopicLabel> = {};
  for (const c of list) {
    const text = textOf(replies.get(`topic-${c.id}`));
    const label = text === null ? null : checkTopic(text, c.question, c.earlier, labels);
    if (label) out[c.id] = label;
  }
  const { model, promptVersion } = AI_STEPS.topic_label;
  return { model, promptVersion, madeAt: deps.now().toISOString(), labels: out };
}

// ---------------------------------------------------------------- drafts

function draftGroups() {
  return findGaps(DEMO_CONVERSATIONS, articles)
    .map((gap) => ({ gapId: gap.id, questions: gap.questions.map((q) => q.question) }))
    .filter((g) => draftGate(g.questions))
    .slice(0, DRAFTS);
}

const draftItem = (gapId: string, questions: string[]): BatchItem => ({
  id: `draft-${gapId}`,
  step: "gap_draft",
  params: buildRequest("gap_draft", { system: draftSystem(articles), user: draftUserMessage(questions), schema: DRAFT_SCHEMA, cacheSystem: true }),
});

const gradeItem = (gapId: string, facts: Draft["facts"]): BatchItem => ({
  id: `grade-${gapId}`,
  step: "draft_check",
  params: buildRequest("draft_check", { system: GRADE_PROMPT, user: gradeUserMessage(facts), schema: GRADE_SCHEMA }),
});

export async function runDrafts(deps: RunnerDeps) {
  const groups = draftGroups();
  const replies = await runBatch(
    deps,
    "drafts",
    groups.map((g) => draftItem(g.gapId, g.questions)),
  );
  const drafts = groups.flatMap(({ gapId, questions }) => {
    const text = textOf(replies.get(`draft-${gapId}`));
    const draft = text === null ? null : checkDraft(text, questions, articles);
    return draft ? [{ gapId, ...draft }] : [];
  });
  const toGrade = drafts.filter((d) => d.facts.length > 0);
  const grades = toGrade.length
    ? await runBatch(
        deps,
        "grades",
        toGrade.map((d) => gradeItem(d.gapId, d.facts)),
      )
    : new Map<string, ReplyMessage | null>();
  const graded = drafts.map((d) => ({
    ...d,
    grade: (d.facts.length === 0
      ? { flagged: [], unchecked: [] }
      : checkGrade(textOf(grades.get(`grade-${d.gapId}`)) ?? "", d.facts.map((f) => f.sentence))) as Grade,
  }));
  const { model, promptVersion } = AI_STEPS.gap_draft;
  const noDraft = groups.map((g) => g.gapId).filter((id) => !drafts.some((d) => d.gapId === id));
  return { model, promptVersion, madeAt: deps.now().toISOString(), drafts: graded, noDraft };
}

/** The drafts as a page to read, for Chinmay's part of the pass bar. */
export function draftsMarkdown(file: Awaited<ReturnType<typeof runDrafts>>): string {
  const parts = [
    "# The drafts to read (Step 93)\n\nPass bar: 0 facts that are not in an existing article or in a customer's own words. Read every sentence against its source.",
  ];
  for (const d of file.drafts) {
    parts.push(
      [
        `## ${d.title} (${d.gapId})`,
        "",
        "Customers asked:",
        ...d.questions.map((q) => `- ${q}`),
        "",
        "Draft sentences, each with its source:",
        ...d.facts.map((f, i) => `${i + 1}. ${f.sentence}\n   - ${f.article_id}: "${f.quote}"`),
        "",
        "To fill in:",
        ...d.to_fill_in.map((q) => `- ${q}`),
        "",
        `Left out by code: ${d.removed.facts} sentences. Grader: ${d.grade.flagged.length} doubted${d.grade.flagged.map((f) => ` (sentence ${f.number}${f.words ? `: "${f.words}"` : ""})`).join("")}, ${d.grade.unchecked.length} not checked.`,
      ].join("\n"),
    );
  }
  if (file.noDraft.length) parts.push(`No draft for: ${file.noDraft.join(", ")} (the reply did not pass the code's checks).`);
  return `${parts.join("\n\n")}\n`;
}

// ---------------------------------------------------------------- the comparison

const short = (model: AnthropicModel) => (model === "claude-haiku-5-5" ? "haiku" : "sonnet");

export const answerItem = (c: EvalCase, request: { system: string; user: string }, model: AnthropicModel): BatchItem => ({
  id: `ans-${c.id}`,
  step: "answer",
  params: buildRequest("answer", { ...request, schema: ANSWER_SCHEMA, model }),
});

const toReply = (message: ReplyMessage | null | undefined): Reply => {
  if (!message) return { failed: true };
  const text = textOf(message);
  return text === null ? { invalid: true, usage: message.usage } : { text, usage: message.usage };
};

/** All cases on one model: a batch for the first calls, one for the retries, then the report. */
export async function runCompare(
  deps: RunnerDeps,
  model: AnthropicModel,
  cases: EvalCase[],
  /** Left out for Step 93's own cases; the held-out run (Step 96) names its own. */
  names: { label: string; casesFile: string } = { label: `step-93-${short(model)}`, casesFile: "evals/cases.json" },
): Promise<EvalReport> {
  const started = deps.now();
  const replies = new Map<string, Reply[]>();
  // The answer step makes at most two calls a question.
  for (let round = 1; round <= 2; round++) {
    const needs: { c: EvalCase; item: BatchItem }[] = [];
    for (const c of cases) {
      const r = await replayCase(c, articles, replies.get(c.id) ?? []);
      if ("need" in r) needs.push({ c, item: answerItem(c, r.need, model) });
    }
    if (needs.length === 0) break;
    const results = await runBatch(
      deps,
      `compare-${short(model)}-${round}`,
      needs.map((n) => n.item),
    );
    for (const { c, item } of needs) replies.set(c.id, [...(replies.get(c.id) ?? []), toReply(results.get(item.id))]);
  }

  const runs: CaseRun[] = [];
  for (const c of cases) {
    const r = await replayCase(c, articles, replies.get(c.id) ?? []);
    if ("need" in r) throw new Error(`${c.id} still waits for a reply after two rounds`);
    runs.push(r.run);
  }
  const meta = {
    date: localDate(started),
    startedAt: started.toISOString(),
    label: names.label,
    commit: deps.commit ?? "unknown",
    dirty: false,
    model,
    fingerprint: "Message Batches; the same instructions, search and checks as the counted runs",
    casesFile: names.casesFile,
    caseCount: cases.length,
  };
  return buildReport(meta, cases, runs, null, PROMPT, articles);
}

// ---------------------------------------------------------------- the speed check

const speedCases = (cases: EvalCase[]) =>
  cases
    .filter((c) => caseGroup(c.id) === "core" && c.expected === "answer" && needsAi(c.question, evalHistory(c)))
    .slice(0, SPEED_CASES);

export type LiveCall = (model: AnthropicModel, request: { system: string; user: string; signal: AbortSignal }) => Promise<{ text: string; usage: TokenUsage }>;
export type Speed = { model: string; seconds: number[]; medianSeconds: number };

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

/** How long a customer would wait: ten questions through the answer step, live, one at a time. */
export async function runLatency(deps: RunnerDeps, model: AnthropicModel, cases: EvalCase[], live: LiveCall): Promise<Speed> {
  const seconds: number[] = [];
  for (const c of speedCases(cases)) {
    const first = await replayCase(c, articles, []);
    if (!("need" in first)) continue;
    // Room for the call and its one retry, before either is made.
    const worst = worstCaseUsd([answerItem(c, first.need, model)], { batch: false });
    checkMoney(deps, loadLedger(deps), 2 * worst, 2);

    const used: (TokenUsage | "unknown")[] = [];
    const started = performance.now();
    await answerQuestion(c.question, {
      articles,
      aiEnabled: "true",
      history: evalHistory(c),
      callAi: async (request) => {
        try {
          const reply = await live(model, request);
          used.push(reply.usage);
          return reply.text;
        } catch (error) {
          // No usage to read. An error status is not billed; anything else may have been.
          if (!(typeof error === "object" && error !== null && "status" in error)) used.push("unknown");
          throw error;
        }
      },
    });
    seconds.push(Number(((performance.now() - started) / 1000).toFixed(2)));

    const ledger = loadLedger(deps);
    for (const usage of used) {
      const entry = {
        at: deps.now().toISOString(),
        stage: usage === "unknown" ? "speed (no reply: counted at its worst case)" : "speed",
        model,
        calls: 1,
        inputTokens: usage === "unknown" ? 0 : usage.input_tokens,
        outputTokens: usage === "unknown" ? 0 : usage.output_tokens,
        usd: usage === "unknown" ? worst : costUsd(model, usage),
      };
      ledger.entries.push(entry);
      ledger.spentUsd += entry.usd;
      ledger.calls += 1;
    }
    deps.store.write("spend", ledger);
  }
  return { model, seconds, medianSeconds: median(seconds) };
}

// ---------------------------------------------------------------- the write-up

const NAMES: Record<string, string> = { "claude-haiku-5-5": "Haiku 5.5", "claude-sonnet-5-5": "Sonnet 5.5" };

const wrongAnswers = (report: EvalReport) => report.rows.filter((x) => x.verdict === "wrong_answer");

const countedRun = (current: EvalReport[], label: string) => current.find((r) => r.meta.label === label)!;
/** A Claude model is judged against the 9 December run: at most its 2 wrong answers (DECISIONS 2026-12-11). */
const judged = (current: EvalReport[]) => countedRun(current, "v3-counted-1");
/** The published run (DECISIONS 2026-12-10), whose replies the reading sheet shows. */
const published = (current: EvalReport[]) => countedRun(current, "v3-counted-2");

export function comparisonMarkdown({
  current,
  claude,
  latency,
  ledger,
}: {
  /** The published counted runs of the current model. */
  current: EvalReport[];
  claude: Partial<Record<AnthropicModel, EvalReport>>;
  latency: Partial<Record<AnthropicModel, Speed>>;
  ledger: Ledger | null;
}): string {
  const columns = [
    ...current.map((report) => ({ model: "current", name: `Current, ${report.meta.date}`, report })),
    ...(Object.entries(claude) as [AnthropicModel, EvalReport][]).map(([model, report]) => ({ model, name: NAMES[model], report })),
  ];
  const verdict = (pass: boolean | null) => (pass === null ? "INCOMPLETE" : pass ? "PASS" : "FAIL");
  const olderBars = (r: EvalReport) => [...r.core.bars, ...(r.v2?.bars ?? [])];
  const usd = (model: string) =>
    (ledger?.entries ?? [])
      .filter((e) => e.model === model && e.stage.startsWith("compare-"))
      .reduce((sum, e) => sum + e.usd, 0);
  const summary = (model: string, report: EvalReport) =>
    summarize(model, report, latency[model as AnthropicModel]?.medianSeconds ?? null, usd(model));
  const summaries = columns.map((c) => summary(c.model, c.report));

  const row = (label: string, cells: string[]) => `| ${label} | ${cells.join(" | ")} |`;
  const first = columns[0].report;
  const table = [
    row("Bar", columns.map((c) => c.name)),
    row("---", columns.map(() => "---")),
    ...olderBars(first).map((bar) =>
      row(
        `${bar.label} (${bar.bar})`,
        columns.map(({ report }) => {
          const b = olderBars(report).find((x) => x.key === bar.key)!;
          return `${verdict(b.pass)} ${b.value} of ${b.of}`;
        }),
      ),
    ),
    ...(first.v3 ?? []).map((group) =>
      row(
        `${group.title} (${group.bar})`,
        columns.map(({ report }) => {
          const g = report.v3!.find((x) => x.title === group.title)!;
          return `${verdict(g.pass)} ${checksText(g.checks)}`;
        }),
      ),
    ),
    row("Wrong answers, all questions", summaries.map((s) => String(s.wrong))),
    row("Version 3 groups passed", summaries.map((s) => `${s.groupsPassed} of 9`)),
    row("Middle reply time, live", summaries.map((s) => (s.medianSeconds === null ? "not measured" : `${s.medianSeconds} s`))),
    row("Cost of this full run", summaries.map((s) => (s.model === "current" ? "free plan" : `$${s.usdPerRun.toFixed(4)}`))),
  ];

  const fails = columns.map(({ name, report }) => {
    const list = [
      ...olderBars(report).filter((b) => b.pass !== true).map((b) => `${b.label}: ${verdict(b.pass)} ${b.value} of ${b.of}`),
      ...(report.v3 ?? []).filter((g) => g.pass !== true).map((g) => `${g.title}: ${verdict(g.pass)} ${checksText(g.checks)}`),
    ];
    return [
      `### ${name}`,
      ...(list.length ? list.map((l) => `- ${l}`) : ["- nothing failed"]),
      `- Wrong answers: ${wrongAnswers(report).map((x) => x.id).join(", ") || "none"}`,
    ].join("\n");
  });

  const choice = recommend(
    summary("current", judged(current)),
    summaries.filter((s) => s.model !== "current"),
  );
  const recommendation =
    choice === "current"
      ? "Recommendation for the answer step: keep the current model (no Claude model meets all four conditions)."
      : `Recommendation for the answer step: ${NAMES[choice]}. Not switched: that needs Chinmay's ok.`;

  return (
    [
      "# Model comparison (Step 93)",
      `The current model's columns are its two counted runs; it was not run again. A Claude model may have at most as many wrong answers as the ${judged(current).meta.date} run (${wrongAnswers(judged(current)).length}); the published run is ${published(current).meta.date}. Bars and rules: docs/AI-UPGRADE.md.`,
      table.join("\n"),
      "## Every FAIL, as it came",
      ...fails,
      "## Recommendation",
      recommendation,
      ...(ledger ? [`Total spent in the round: $${ledger.spentUsd.toFixed(4)} (limit $${BUDGET_USD}).`] : []),
    ].join("\n\n") + "\n"
  );
}

/** The blind reading sheet: one reply per model, the current model's from its published run. */
export const comparisonSheet = (cases: EvalCase[], current: EvalReport[], claude: Partial<Record<AnthropicModel, EvalReport>>) =>
  blindSheet(cases, { current: published(current).rows, ...Object.fromEntries(Object.entries(claude).map(([m, r]) => [m, r.rows])) });

// ---------------------------------------------------------------- the plan (free)

// A rough guess at what each step will really use, for the estimate only.
const CHARS_PER_TOKEN = 3.5;
const WRAPPING_TOKENS = 400;
const REPLY_TOKENS: Record<AiStep, number> = { answer: 600, topic_label: 60, gap_draft: 1500, draft_check: 700 };
export const RETRY_SHARE = 0.1;

export function expectedUsd(items: BatchItem[], { batch = true } = {}) {
  return items.reduce((sum, { step, params }) => {
    const system = typeof params.system === "string" ? params.system : params.system.map((b) => b.text).join("");
    const input = Math.round((system.length + params.messages[0].content.length) / CHARS_PER_TOKEN) + WRAPPING_TOKENS;
    return sum + costUsd(params.model, { input_tokens: input, output_tokens: REPLY_TOKENS[step] }, { batch });
  }, 0);
}

export async function planRound(cases: EvalCase[]) {
  const first = async (list: EvalCase[], model: AnthropicModel) => {
    const items: BatchItem[] = [];
    for (const c of list) {
      const r = await replayCase(c, articles, []);
      if ("need" in r) items.push(answerItem(c, r.need, model));
    }
    return items;
  };
  const topics = topicItems().items;
  const groups = draftGroups();
  const drafts = groups.map((g) => draftItem(g.gapId, g.questions));
  // Stand-in sentences for the size of a grading request: six per draft.
  const sample = Array.from({ length: 6 }, () => ({ sentence: "x".repeat(150), article_id: "A00", quote: "x".repeat(150) }));
  const grades = groups.map((g) => gradeItem(g.gapId, sample));
  const haiku = await first(cases, "claude-haiku-5-5");
  const sonnet = await first(cases, "claude-sonnet-5-5");
  const speed = [...(await first(speedCases(cases), "claude-haiku-5-5")), ...(await first(speedCases(cases), "claude-sonnet-5-5"))];

  const row = (stage: string, items: BatchItem[], { retries = 0, batch = true } = {}) => ({
    stage,
    calls: items.length,
    expectedUsd: expectedUsd(items, { batch }) * (1 + retries),
    worstUsd: worstCaseUsd(items, { batch }),
  });
  const rows = [
    row("topics", topics),
    row("drafts", drafts),
    row("draft checks", grades),
    row("compare Haiku 5.5", haiku, { retries: RETRY_SHARE }),
    row("speed check", speed, { batch: false }),
    row("compare Sonnet 5.5", sonnet, { retries: RETRY_SHARE }),
  ];
  return { rows, expectedUsd: rows.reduce((sum, r) => sum + r.expectedUsd, 0) };
}

// ---------------------------------------------------------------- the service and the options

/** The Message Batches API. A 429 or 529 is tried again; nothing else is. */
export function anthropicBatchApi(apiKey: string): BatchApi {
  const batches = anthropicClient(apiKey).messages.batches;
  return {
    create: async (items) =>
      (await withRetries(() => batches.create({ requests: items.map((i) => ({ custom_id: i.id, params: i.params })) }))).id,
    ended: async (id) => (await withRetries(() => batches.retrieve(id))).processing_status === "ended",
    results: async (id) => {
      const outcomes: BatchOutcome[] = [];
      for await (const { custom_id, result } of await withRetries(() => batches.results(id))) {
        if (result.type === "succeeded") outcomes.push({ id: custom_id, message: result.message });
        else {
          const why = result.type === "errored" ? `${result.error.error.type}: ${result.error.error.message.slice(0, 300)}` : result.type;
          outcomes.push({ id: custom_id, message: null, error: why });
        }
      }
      return outcomes;
    },
  };
}

const FREE = ["plan", "report", "agreement"] as const;
const PAID = ["topics", "drafts", "compare", "latency", "all"] as const;
export type Stage = (typeof FREE)[number] | (typeof PAID)[number];

export function parseStepArgs(argv: string[]): { stage: Stage } | { error: string } {
  const [stage, flag, word] = argv;
  if ((FREE as readonly string[]).includes(stage)) return { stage: stage as Stage };
  if (!(PAID as readonly string[]).includes(stage)) return { error: `Say what to do: ${[...FREE, ...PAID].join(", ")}` };
  if (flag !== "--go" || word !== "STEP-93-B") {
    return { error: `"${stage}" makes paid calls. It runs only after Chinmay's go, as: ${stage} --go STEP-93-B` };
  }
  return { stage: stage as Stage };
}
