import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readCases } from "../lib/eval-cases";
import { QUOTE_RETRY_LINE } from "../lib/prompt";
import { articles } from "../lib/help-centre";
import { blindSheet, recommend, replayCase, type ModelSummary } from "../lib/compare";
import {
  anthropicBatchApi,
  BudgetStop,
  comparisonMarkdown,
  parseStepArgs,
  planRound,
  runBatch,
  runCompare,
  runDrafts,
  runLatency,
  runTopics,
  worstCaseUsd,
  type BatchItem,
  type BatchOutcome,
  type Ledger,
  type RunnerDeps,
} from "../scripts/step93-runner";
import { fakeFetch, message } from "./anthropic-fake";
import { aiReplyJson } from "./ai-reply";

// Step 93, Phase B's script, driven with a fake batch service. No network, no files.

const loaded = readCases(readFileSync("evals/cases.json", "utf8"));
if ("error" in loaded) throw new Error(loaded.error);
const { cases } = loaded;
const byId = (id: string) => cases.find((c) => c.id === id)!;

beforeEach(() => {
  vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// C03 "Can I pay for Tallyfox with PayPal?" (A04: "PayPal is not accepted.").
const good = aiReplyJson({
  status: "answered",
  language: "en",
  answer: "No, PayPal is not accepted.",
  cited_ids: ["A04"],
  quote: "PayPal is not accepted.",
  handover_summary: "",
  unanswered: "",
  topic: "none",
});
const badQuote = good.replace("PayPal is not accepted.\"}", "We never take PayPal.\"}");

describe("replaying a batch reply through the real answer step", () => {
  it("a hard rule needs no reply", async () => {
    const hardRule = cases.find((c) => c.rule !== null)!;
    const r = await replayCase(hardRule, articles, []);
    expect(r).toMatchObject({ run: { sent: 0, result: { outcome: "handover" } } });
  });

  it("asks for the first request, then gives the result for its reply", async () => {
    const first = await replayCase(byId("C03"), articles, []);
    expect(first).toHaveProperty("need.user", expect.stringContaining("Can I pay for Tallyfox with PayPal?"));
    const done = await replayCase(byId("C03"), articles, [{ text: good }]);
    expect(done).toMatchObject({ run: { sent: 1, result: { outcome: "answered", cited_ids: ["A04"] } } });
  });

  it("a failed quote asks for the one retry, with the retry line", async () => {
    const retry = await replayCase(byId("C03"), articles, [{ text: badQuote }]);
    expect(retry).toHaveProperty("need.system", expect.stringContaining(QUOTE_RETRY_LINE));
    const done = await replayCase(byId("C03"), articles, [{ text: badQuote }, { text: good }]);
    expect(done).toMatchObject({ run: { sent: 2, answerRetries: ["quote"], result: { outcome: "answered" } } });
  });

  it("two invalid replies go to a person; a failed call leaves the case unscored", async () => {
    const done = await replayCase(byId("C03"), articles, [{ invalid: true }, { invalid: true }]);
    expect(done).toMatchObject({ run: { result: { outcome: "handover", reason: "ai_invalid_output" } } });
    const failed = await replayCase(byId("C03"), articles, [{ failed: true }]);
    expect(failed).toMatchObject({ run: { result: { outcome: "unavailable" } } });
  });
});

const item = (id: string): BatchItem => ({
  id,
  step: "topic_label",
  params: { model: "claude-haiku-5-5", max_tokens: 300, system: "s", messages: [{ role: "user", content: "u" }], output_config: { effort: "low", format: { type: "json_schema", schema: {} } } },
});

/** A fake batch service: every request gets `reply(id)`; a null reply is an errored result. */
function fake(reply: (id: string, batch: number) => string | null = () => "{}", spentUsd = 0) {
  const files = new Map<string, unknown>();
  if (spentUsd) files.set("spend", { spentUsd, calls: 0, entries: [], pending: {} });
  const batches: BatchItem[][] = [];
  let polls = 0;
  const deps: RunnerDeps = {
    api: {
      create: async (items) => {
        batches.push(items);
        return `batch_${batches.length}`;
      },
      ended: async () => ++polls % 2 === 0,
      results: async (batchId) => {
        const n = Number(batchId.split("_")[1]);
        return batches[n - 1].map((i): BatchOutcome => {
          const text = reply(i.id, n);
          // 1,000 tokens in and 100 out on Haiku: (100 + 50) / 1,000,000, halved for a batch.
          return { id: i.id, message: text === null ? null : (message(text, { usage: { input_tokens: 1000, output_tokens: 100 } }) as never) };
        });
      },
    },
    store: { read: (name) => files.get(name) ?? null, write: (name, value) => void files.set(name, structuredClone(value)) },
    sleep: async () => {},
    log: () => {},
    now: () => new Date("2026-12-12T09:00:00Z"),
  };
  return { deps, files, batches, ledger: () => files.get("spend") as Ledger };
}

describe("money", () => {
  it("the worst case counts every byte as a token, 1,000 tokens extra and the whole max_tokens", () => {
    // {"model":"claude-sonnet-5-5","max_tokens":1000} is 47 bytes: (47 + 1000) × $2 + 1000 × $10 = 12,094 millionths.
    const params = { model: "claude-sonnet-5-5", max_tokens: 1000 } as BatchItem["params"];
    expect(worstCaseUsd([{ id: "x", step: "answer", params }])).toBeCloseTo(0.012094 / 2, 9);
    expect(worstCaseUsd([{ id: "x", step: "answer", params }], { batch: false })).toBeCloseTo(0.012094, 9);
  });

  it("does not submit a batch that could take the spend past $3", async () => {
    const f = fake(undefined, 2.99999);
    await expect(runBatch(f.deps, "topics", [item("a")])).rejects.toThrow(BudgetStop);
    expect(f.batches).toHaveLength(0);
  });

  it("adds what the batch really cost, from the usage, at half price", async () => {
    const f = fake();
    await runBatch(f.deps, "topics", [item("a"), item("b")]);
    expect(f.ledger().spentUsd).toBeCloseTo(2 * 0.000075, 9);
    expect(f.ledger().calls).toBe(2);
    expect(f.ledger().pending).toEqual({});
  });

  it("never pays twice for a stage: its saved replies are used again", async () => {
    const f = fake();
    await runBatch(f.deps, "topics", [item("a")]);
    const again = await runBatch(f.deps, "topics", [item("a")]);
    expect(f.batches).toHaveLength(1);
    expect(again.get("a")).toBeTruthy();
    expect(f.ledger().spentUsd).toBeCloseTo(0.000075, 9);
  });

  it("picks up a batch that was submitted before the script stopped", async () => {
    const f = fake();
    await f.deps.api.create([item("a")]);
    f.files.set("spend", { spentUsd: 0, calls: 1, entries: [], pending: { topics: { batchId: "batch_1", worstUsd: 0.01 } } });
    await runBatch(f.deps, "topics", [item("a")]);
    expect(f.batches).toHaveLength(1);
  });

  it("sends a failed request once more, and gives up after that", async () => {
    const f = fake((id, batch) => (id === "a" && batch === 1 ? null : id === "b" ? null : "{}"));
    const results = await runBatch(f.deps, "topics", [item("a"), item("b")]);
    expect(f.batches.map((b) => b.map((i) => i.id))).toEqual([["a", "b"], ["a", "b"]]);
    expect(results.get("a")).toBeTruthy();
    expect(results.get("b")).toBeNull();
  });
});

describe("the real runs need the go", () => {
  it("plan, report and agreement are free and need none", () => {
    for (const stage of ["plan", "report", "agreement"]) expect(parseStepArgs([stage])).toEqual({ stage });
  });

  it("every paid stage needs --go STEP-93-B, spelled exactly", () => {
    for (const stage of ["topics", "drafts", "compare", "latency", "all"]) {
      expect(parseStepArgs([stage])).toHaveProperty("error");
      expect(parseStepArgs([stage, "--go", "step-93-b"])).toHaveProperty("error");
      expect(parseStepArgs([stage, "--go", "STEP-93-B"])).toEqual({ stage });
    }
    expect(parseStepArgs(["everything"])).toHaveProperty("error");
  });
});

describe("the stages", () => {
  it("topics: one request per demo question, and only checked labels are kept", async () => {
    // Every reply says Billing with the word "invoice": kept only where the question has it.
    const f = fake(() => JSON.stringify({ label: "Billing", quote: "invoice" }));
    const file = await runTopics(f.deps);
    expect(f.batches[0]).toHaveLength(110);
    expect(f.batches[0][0].params.model).toBe("claude-haiku-5-5");
    expect(file.labels.C01).toEqual({ label: "Billing", quote: "invoice" }); // "How do I send my first invoice?"
    expect(file.labels.C03).toBeUndefined(); // no "invoice" in the PayPal question
    expect(file.model).toBe("claude-haiku-5-5");
  });

  it("drafts: five groups, checked by code, then graded", async () => {
    const f = fake((id) =>
      id.startsWith("grade-")
        ? JSON.stringify({ results: [{ number: 1, supported: true, unsupported_words: "" }] })
        : JSON.stringify({
            title: "Plans",
            questions: ["Do you have a discount for non-profits?"],
            facts: [{ sentence: "Tallyfox has three plans.", article_id: "A02", quote: "Tallyfox has three plans." }],
            to_fill_in: ["Is there a discount?"],
          }),
    );
    const file = await runDrafts(f.deps);
    expect(f.batches[0].map((i) => i.id)).toEqual(["draft-gap-C125", "draft-gap-C49", "draft-gap-C38", "draft-gap-C85", "draft-gap-C87"]);
    expect(f.batches[0][0].params.model).toBe("claude-sonnet-5-5");
    // The reply quotes only the discount question, so only that group has a draft.
    expect(file.drafts.map((d) => d.gapId)).toEqual(["gap-C125"]);
    expect(file.drafts[0].grade).toEqual({ flagged: [], unchecked: [] });
    expect(f.batches[1].map((i) => i.id)).toEqual(["grade-gap-C125"]);
  });

  it("compare: all 125 questions, 92 of them with an AI call, scored with the version 3 bars", async () => {
    // With a topic, so every handover takes one call: with "none" the AI would get a second look (Step 114).
    const f = fake(() => aiReplyJson({ status: "needs_human", language: "en", answer: "", cited_ids: [], quotes: [], handover_summary: "x", unanswered: "", topic: "asked_for_human" }));
    const report = await runCompare(f.deps, "claude-haiku-5-5", cases);
    expect(f.batches).toHaveLength(1); // nothing to retry
    expect(f.batches[0]).toHaveLength(92);
    expect(report.rows).toHaveLength(125);
    expect(report.status).toBe("COMPLETE");
    expect(report.core.bars.map((b) => b.key)).toEqual(["wrong_answers", "answer_correct", "hard_rules", "unneeded", "off_topic"]);
    expect(report.v3).toHaveLength(9);
    // Everything goes to a person: no answer case is answered.
    expect(report.core.bars[1]).toMatchObject({ value: 0, pass: false });
  });

  it("the plan counts every request and stays under $3", async () => {
    const plan = await planRound(cases);
    expect(plan.rows.map((r) => [r.stage, r.calls])).toEqual([
      ["topics", 110],
      ["drafts", 5],
      ["draft checks", 5],
      ["compare Haiku 5.5", 92],
      ["speed check", 20],
      ["compare Sonnet 5.5", 92],
    ]);
    expect(plan.expectedUsd).toBeGreaterThan(0);
    expect(plan.expectedUsd).toBeLessThan(1);
    // The guard checks each batch against what was spent: even with every earlier stage at
    // its expected cost, the largest batch's worst case still fits.
    expect(plan.expectedUsd + Math.max(...plan.rows.map((r) => r.worstUsd))).toBeLessThan(3);
  });
});

const summary = (over: Partial<ModelSummary>): ModelSummary => ({
  model: "x",
  wrong: 2,
  olderBarsPassed: 7,
  groupsPassed: 6,
  medianSeconds: 2,
  usdPerRun: 1,
  ...over,
});

describe("which model to recommend (the rule written before the run)", () => {
  const current = summary({ model: "current", wrong: 4 });
  const haiku = summary({ model: "haiku", wrong: 3, usdPerRun: 0.02 });
  const sonnet = summary({ model: "sonnet", wrong: 3, usdPerRun: 0.4 });

  it("keeps the current model when no Claude model meets all four conditions", () => {
    for (const bad of [{ olderBarsPassed: 6 }, { wrong: 5 }, { groupsPassed: 5 }, { medianSeconds: 5 }, { medianSeconds: null }]) {
      expect(recommend(current, [summary({ model: "haiku", wrong: 3, ...bad })])).toBe("current");
    }
  });

  it("takes the one with fewer wrong answers, and if equal the cheaper one", () => {
    expect(recommend(current, [haiku, sonnet])).toBe("haiku");
    expect(recommend(current, [haiku, { ...sonnet, wrong: 2 }])).toBe("sonnet");
  });
});

describe("the blind reading sheet", () => {
  const rows = (outcome: "answered" | "handover", answer: string | null) => [
    { id: "C03", verdict: outcome === "answered" ? ("correct" as const) : ("unneeded_handover" as const), outcome, reason: null, answer },
  ];
  const { sheet, key } = blindSheet([byId("C03")], {
    current: rows("answered", "No."),
    "claude-haiku-5-5": rows("handover", null),
    "claude-sonnet-5-5": rows("answered", "PayPal is not accepted."),
  });

  it("shows the question and three replies as X, Y and Z, without any model name", () => {
    expect(sheet).toContain("Can I pay for Tallyfox with PayPal?");
    expect(sheet).toContain("X:");
    expect(sheet).not.toMatch(/haiku|sonnet|current|groq/i);
  });

  it("keeps the key separately", () => {
    expect(Object.values(key.C03).sort()).toEqual(["claude-haiku-5-5", "claude-sonnet-5-5", "current"]);
  });
});

describe("the speed check", () => {
  // With a topic, so each question takes one call: with "none" the AI would get a second look (Step 114).
  const needsHuman = aiReplyJson({ status: "needs_human", language: "en", answer: "", cited_ids: [], quotes: [], handover_summary: "x", unanswered: "", topic: "asked_for_human" });

  it("asks the first ten answer questions one at a time, times them and adds their cost", async () => {
    const f = fake();
    let asked = 0;
    const result = await runLatency(f.deps, "claude-sonnet-5-5", cases, async () => {
      asked++;
      return { text: needsHuman, usage: { input_tokens: 1912, output_tokens: 301 } };
    });
    expect(asked).toBe(10);
    expect(result.seconds).toHaveLength(10);
    expect(result.medianSeconds).toBeGreaterThanOrEqual(0);
    expect(f.ledger().spentUsd).toBeCloseTo(10 * 0.006834, 9);
  });

  it("stops before a call that could pass $3", async () => {
    const f = fake(undefined, 2.999);
    await expect(runLatency(f.deps, "claude-sonnet-5-5", cases, async () => ({ text: needsHuman, usage: { input_tokens: 1, output_tokens: 1 } }))).rejects.toThrow(BudgetStop);
  });
});

describe("the comparison write-up", () => {
  const counted = (file: string) => JSON.parse(readFileSync(`docs/evals/${file}.json`, "utf8"));
  // Counted by hand: 9 December has 2 wrong answers (C37, C100), 10 December has 4
  // (C35, C37, C59, C100). Both pass all 7 older bars and 6 of the 9 version 3 groups.
  const current = [counted("2026-12-09-v3-counted-1"), counted("2026-12-10-v3-counted-2")];
  const fast = { "claude-haiku-5-5": { model: "claude-haiku-5-5", seconds: [2], medianSeconds: 2 } };

  // Chinmay's decision of 11 December, before any real run: at most 2 wrong answers of 125,
  // the number of the 9 December run (v3-counted-1).
  it("allows at most 2 wrong answers, as in the 9 December run", () => {
    const withTwo = comparisonMarkdown({ current, claude: { "claude-haiku-5-5": current[0] }, latency: fast, ledger: null });
    expect(withTwo).toContain("Recommendation for the answer step: Haiku 5.5. Not switched");
    // The same run with C01 also marked wrong: 3.
    const three = {
      ...current[0],
      rows: current[0].rows.map((r: { id: string }) => (r.id === "C01" ? { ...r, verdict: "wrong_answer" } : r)),
    };
    const withThree = comparisonMarkdown({ current, claude: { "claude-haiku-5-5": three }, latency: fast, ledger: null });
    expect(withThree).toContain("Recommendation for the answer step: keep the current model");
  });

  it("shows both counted runs of the current model", () => {
    const md = comparisonMarkdown({ current, claude: {}, latency: {}, ledger: null });
    expect(md).toContain("| Current, 2026-12-09 | Current, 2026-12-10 |");
    expect(md).toContain("| Wrong answers, all questions | 2 | 4 |");
  });

  it("lists every failed bar and group of every model, and the recommendation", async () => {
    const needsHuman = aiReplyJson({ status: "needs_human", language: "en", answer: "", cited_ids: [], quotes: [], handover_summary: "x", unanswered: "", topic: "none" });
    const everything = await runCompare(fake(() => needsHuman).deps, "claude-haiku-5-5", cases);
    const md = comparisonMarkdown({ current, claude: { "claude-haiku-5-5": everything }, latency: {}, ledger: null });
    for (const bar of everything.core.bars.filter((b) => b.pass === false)) expect(md).toContain(`FAIL ${bar.value} of ${bar.of}`);
    for (const group of everything.v3!.filter((g) => g.pass === false)) expect(md).toContain(group.title);
    expect(md).toContain("Recommendation for the answer step: keep the current model");
  });
});

describe("the real batch service calls (against a fake)", () => {
  it("creates a batch, asks whether it ended and reads the results", async () => {
    const batch = (over: object) => () =>
      new Response(JSON.stringify({ id: "msgbatch_1", type: "message_batch", processing_status: "ended", results_url: "https://api.anthropic.com/v1/messages/batches/msgbatch_1/results", ...over }), {
        headers: { "content-type": "application/json" },
      });
    const lines = [
      { custom_id: "a", result: { type: "succeeded", message: message("{}") } },
      { custom_id: "b", result: { type: "errored", error: { type: "error", error: { type: "api_error", message: "x" } } } },
    ];
    const api = fakeFetch(batch({ processing_status: "in_progress" }), batch({}), batch({}), () => new Response(lines.map((l) => JSON.stringify(l)).join("\n")));
    vi.stubGlobal("fetch", api.fetch);
    const service = anthropicBatchApi("fake-test-key-not-real");

    expect(await service.create([item("a"), item("b")])).toBe("msgbatch_1");
    expect(api.sent[0].url).toBe("https://api.anthropic.com/v1/messages/batches");
    expect((api.sent[0].body.requests as { custom_id: string }[]).map((r) => r.custom_id)).toEqual(["a", "b"]);
    expect(await service.ended("msgbatch_1")).toBe(true);
    const results = await service.results("msgbatch_1");
    expect(results.map((r) => [r.id, r.message === null])).toEqual([["a", false], ["b", true]]);
    // Why a request has no result is kept, so a failed run can be understood.
    expect(results.map((r) => r.error)).toEqual([undefined, "api_error: x"]);
  });
});
