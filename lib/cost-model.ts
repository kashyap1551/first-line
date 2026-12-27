import { costUsd } from "./ai-config";

// Step 101: what the AI costs at real traffic, worked out from the token counts of a saved test run
// (docs/step-93/compare-sonnet.json). Plain code and arithmetic only: no AI call, no network.
// The assumptions are listed in docs/overnight/step-101.md and printed with the table.

type Model = Parameters<typeof costUsd>[0];

/** Fin's price, as its pricing page states it: per resolution (confirmed, or assumed when no more help is asked for within 48 hours). */
export const FIN_USD_PER_RESOLUTION = 0.99;
/** Not measured (there are no real customers yet): the demo's invented clicks, 6 Yes in every 10 answers. */
export const BASE_CONFIRM_RATE = 0.6;
export const CONFIRM_RATES = [0.4, BASE_CONFIRM_RATE, 0.8] as const;

export type SavedRow = { id: string; outcome: string; aiCalls: number };
export type SavedCall = { id: string; promptTokens: number; cachedTokens: number; completionTokens: number };

export type Path = "answered" | "handover" | "other";
export type PathStats = { questions: number; aiCalls: number; usd: number; mean: number };

export type Observed = {
  model: Model;
  questions: number;
  aiCalls: number;
  totalUsd: number;
  meanPerCall: number;
  /** Mean tokens in and out of one call. */
  meanInputTokens: number;
  meanOutputTokens: number;
  paths: Record<Path, PathStats>;
  /** Handovers decided by a hard rule in code: no AI call, no cost. */
  handedOverByCode: number;
};

/** What one call cost at the live price (input tokens that were cached are charged at the cached price). */
export function callUsd(model: Model, call: Pick<SavedCall, "promptTokens" | "cachedTokens" | "completionTokens">): number {
  return costUsd(model, {
    input_tokens: call.promptTokens - call.cachedTokens,
    output_tokens: call.completionTokens,
    cache_read_input_tokens: call.cachedTokens,
  });
}

const pathOf = (outcome: string): Path => (outcome === "answered" ? "answered" : outcome === "handover" ? "handover" : "other");

/** The saved run's questions and calls, grouped into the three kinds of conversation. */
export function observe(rows: SavedRow[], calls: (SavedCall & { call?: number })[], model: Model = "claude-sonnet-5-5"): Observed {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const paths: Record<Path, PathStats> = {
    answered: { questions: 0, aiCalls: 0, usd: 0, mean: 0 },
    handover: { questions: 0, aiCalls: 0, usd: 0, mean: 0 },
    other: { questions: 0, aiCalls: 0, usd: 0, mean: 0 },
  };
  for (const row of rows) paths[pathOf(row.outcome)].questions++;

  const called = new Set<string>();
  let totalUsd = 0;
  let inputTokens = 0;
  let outputTokens = 0;
  for (const call of calls) {
    const row = byId.get(call.id);
    if (!row) throw new Error("A call in the log belongs to no question in the run: the money cannot be placed.");
    const stats = paths[pathOf(row.outcome)];
    const usd = callUsd(model, call);
    stats.aiCalls++;
    stats.usd += usd;
    totalUsd += usd;
    inputTokens += call.promptTokens;
    outputTokens += call.completionTokens;
    called.add(call.id);
  }
  for (const stats of Object.values(paths)) stats.mean = stats.questions === 0 ? 0 : stats.usd / stats.questions;

  return {
    model,
    questions: rows.length,
    aiCalls: calls.length,
    totalUsd,
    meanPerCall: calls.length === 0 ? 0 : totalUsd / calls.length,
    meanInputTokens: calls.length === 0 ? 0 : inputTokens / calls.length,
    meanOutputTokens: calls.length === 0 ? 0 : outputTokens / calls.length,
    paths,
    handedOverByCode: rows.filter((row) => pathOf(row.outcome) === "handover" && !called.has(row.id)).length,
  };
}

export type Projection = {
  handoverRate: number;
  confirmRate: number;
  /** AI cost of one conversation. */
  perQuestion: number;
  per1000: number;
  answered1000: number;
  confirmed1000: number;
  /** All the AI cost (handovers and small talk too) divided by the confirmed resolutions; null when there are none. */
  perConfirmed: number | null;
  /** Every answered conversation counted as a resolution, at Fin's price. */
  finBill1000: number;
  /** Our AI cost as a share of Fin's bill for the same 1,000; null when Fin would bill nothing. */
  shareOfFin: number | null;
};

const between0and1 = (value: number) => Number.isFinite(value) && value >= 0 && value <= 1;

/**
 * 1,000 conversations at a handover rate and a confirm rate. Of the conversations that are not handed over,
 * the split between answered and other stays as it was in the saved run.
 */
export function project(o: Observed, handoverRate: number, confirmRate: number): Projection {
  if (!between0and1(handoverRate) || !between0and1(confirmRate)) throw new Error("Rates must be between 0 and 1.");
  const { answered, handover, other } = o.paths;
  const notHandedOver = answered.questions + other.questions;
  const answeredShare = notHandedOver === 0 ? 0 : answered.questions / notHandedOver;
  const otherShare = 1 - answeredShare;
  const perQuestion = handoverRate * handover.mean + (1 - handoverRate) * (answeredShare * answered.mean + otherShare * other.mean);
  const per1000 = 1000 * perQuestion;
  const answered1000 = 1000 * (1 - handoverRate) * answeredShare;
  const confirmed1000 = answered1000 * confirmRate;
  const finBill1000 = answered1000 * FIN_USD_PER_RESOLUTION;
  return {
    handoverRate,
    confirmRate,
    perQuestion,
    per1000,
    answered1000,
    confirmed1000,
    perConfirmed: confirmed1000 > 0 ? per1000 / confirmed1000 : null,
    finBill1000,
    shareOfFin: finBill1000 > 0 ? per1000 / finBill1000 : null,
  };
}

const usd4 = (n: number) => `$${n.toFixed(4)}`;
const usd2 = (n: number) => `$${n.toFixed(2)}`;
const pct = (n: number) => `${Math.round(n * 100)}%`;
const pct1 = (n: number | null) => (n === null ? "none" : `${(n * 100).toFixed(1)}%`);
const cell = (n: number | null, format: (n: number) => string) => (n === null ? "none" : format(n));

/** The handover rates shown: a low one, the saved test set's own, and a high one. */
export const handoverRates = (o: Observed) => [0.2, o.paths.handover.questions / o.questions, 0.5];

/** The whole write-up (docs/overnight/step-101-cost-model.md), a pure function of the saved run. */
export function renderReport(o: Observed): string {
  const { answered, handover, other } = o.paths;
  const rates = handoverRates(o);
  const base = BASE_CONFIRM_RATE;
  const lines: string[] = [];
  const add = (...text: string[]) => lines.push(...text);

  add(
    "# Step 101: what the AI costs at real traffic (a model from the saved test logs)",
    "",
    `Generated by \`npm run cost-model -- --write\` from \`docs/step-93/compare-sonnet.json\` (Claude Sonnet 5.5, 15 Dec 2026, ${o.questions} test questions, ${o.aiCalls} AI calls). Prices at the live rate ($2 in and $10 out per million tokens, \`lib/ai-config.ts\`). No AI call was made to produce it. The plan, the pass bars and the report are in \`docs/overnight/step-101.md\`.`,
    "",
    "## What the saved run measured",
    "",
    "| Kind of conversation | Questions in the saved run | AI calls | Mean AI cost per question |",
    "|---|---|---|---|",
    `| Answered | ${answered.questions} | ${answered.aiCalls} | ${usd4(answered.mean)} |`,
    `| Handed over to a person | ${handover.questions} (${o.handedOverByCode} by a rule in code, no AI call; ${handover.questions - o.handedOverByCode} after an AI call) | ${handover.aiCalls} | ${usd4(handover.mean)} |`,
    `| Other (small talk, "Did you mean", off-topic) | ${other.questions} | ${other.aiCalls} | ${usd4(other.mean)} |`,
    `| All | ${o.questions} | ${o.aiCalls} | ${usd4(o.totalUsd / o.questions)} |`,
    "",
    `One AI call costs on average ${usd4(o.meanPerCall)} (${Math.round(o.meanInputTokens).toLocaleString("en-US")} tokens in, ${Math.round(o.meanOutputTokens)} out). The live speed check on 15 Dec measured $0.0067 (\`docs/SPEND-GUARD.md\`). The whole saved run costs ${usd4(o.totalUsd)} at the live price, exactly twice the ${usd4(o.totalUsd / 2)} the Batch service charged.`,
    "",
    `## The table: the AI cost of 1,000 conversations (confirm rate ${pct(base)})`,
    "",
    "| Handover rate | AI cost per question | AI cost per 1,000 conversations | Answered per 1,000 | Confirmed per 1,000 | AI cost per confirmed resolution | Fin's bill for the same 1,000 (at $0.99) | Our AI cost as a share of Fin's bill |",
    "|---|---|---|---|---|---|---|---|",
  );
  for (const rate of rates) {
    const p = project(o, rate, base);
    add(
      `| ${pct(rate)} | ${usd4(p.perQuestion)} | ${usd2(p.per1000)} | ${Math.round(p.answered1000)} | ${Math.round(p.confirmed1000)} | ${cell(p.perConfirmed, usd4)} | ${usd2(p.finBill1000)} | ${pct1(p.shareOfFin)} |`,
    );
  }
  add(
    "",
    `The middle rate, ${pct(rates[1])}, is the saved test set's own (${handover.questions} of ${o.questions}); the test set is hard on purpose, so real traffic may hand over less.`,
    "",
    "## AI cost per confirmed resolution at other confirm rates",
    "",
    `| Handover rate | ${CONFIRM_RATES.map((c) => `${pct(c)} of answers confirmed`).join(" | ")} |`,
    `|---|${CONFIRM_RATES.map(() => "---").join("|")}|`,
  );
  for (const rate of rates) add(`| ${pct(rate)} | ${CONFIRM_RATES.map((c) => cell(project(o, rate, c).perConfirmed, usd4)).join(" | ")} |`);
  add(
    "",
    "For comparison, Fin charges $0.99 per resolution.",
    "",
    "## How it is worked out, and what it leaves out",
    "",
    "1. **One conversation is one customer question.** Follow-ups would add calls.",
    "2. **Three kinds of conversation**, each with the mean AI cost the saved run measured: answered, handed over, other. A handover costs less than an answer because some are decided by a hard rule in code (no AI call).",
    `3. **The handover rate is the lever.** Of the conversations not handed over, the split stays as measured: ${answered.questions} answered to ${other.questions} other. Cost of one conversation = rate × mean cost of a handover + (1 − rate) × (answered share × mean cost of an answer + other share × mean cost of an "other").`,
    `4. **The confirm rate is an assumption, not a measurement.** There are no real customers. The base case, ${pct(base)}, is the invented clicks of the demo's Insights page (6 Yes in every 10 answers).`,
    "5. **Cost per confirmed resolution** divides the AI cost of *all* the conversations (handovers and small talk included) by the confirmed resolutions: what it costs to produce one billable result.",
    "6. **Fin's bill** counts every answered conversation as a resolution (confirmed, or assumed when a customer asks for no more help within 48 hours), at $0.99. It is an upper bound: a handed-over conversation is not a resolution.",
    "7. **Only the answer step's AI cost.** Not hosting, not development, not support, not the Insights labels (run once on saved data). Fin's $0.99 pays for a whole product; this table compares the AI cost of producing a result, nothing more.",
    "8. **Not modelled:** prompt caching (the saved run had none; the instructions are the same every call, so it could lower the input cost), the cheaper Haiku 5.5 (it failed one bar in the 15 Dec comparison), and price changes.",
    "9. **One saved run of 125 questions** is the whole basis. The mix of real questions will differ.",
    "",
  );
  return lines.join("\n");
}
