import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { callUsd, FIN_USD_PER_RESOLUTION, observe, project, renderReport, type SavedCall, type SavedRow } from "../lib/cost-model";

// Step 101: the cost model, from the saved test logs. No AI call, no network: files only.
// Expected values are worked out by hand in the comments; none was copied from the code's output.

const SAVED = "docs/step-93/compare-sonnet.json";
const LEDGER = "docs/step-93/spend.json";
const REPORT = "docs/overnight/step-101-cost-model.md";
const saved = JSON.parse(readFileSync(SAVED, "utf8")) as { rows: SavedRow[]; usage: { calls: (SavedCall & { call: number })[] } };
const ledger = JSON.parse(readFileSync(LEDGER, "utf8")) as { entries: { stage: string; usd: number }[] };

// A 7-question fixture, Sonnet 5.5 at $2 in and $10 out per million tokens (live price). A call's cost:
//   1,000 in, 100 out:  (1,000 × 2 + 100 × 10) / 1,000,000 = 3,000 / 1,000,000 = $0.0030
//   1,200 in, 150 out:  (2,400 + 1,500) = 3,900 -> $0.0039
//     800 in,  50 out:  (1,600 + 500)   = 2,100 -> $0.0021
//   1,000 in,  20 out:  (2,000 + 200)   = 2,200 -> $0.0022
//     900 in,  10 out:  (1,800 + 100)   = 1,900 -> $0.0019
const ROWS: SavedRow[] = [
  { id: "a1", outcome: "answered", aiCalls: 1 }, //   $0.0030
  { id: "a2", outcome: "answered", aiCalls: 2 }, //   $0.0030 + $0.0039 = $0.0069 (a retry)
  { id: "a3", outcome: "answered", aiCalls: 1 }, //   $0.0021
  { id: "h1", outcome: "handover", aiCalls: 0 }, //   by a hard rule: $0
  { id: "h2", outcome: "handover", aiCalls: 1 }, //   $0.0022
  { id: "o1", outcome: "smalltalk", aiCalls: 0 }, //  $0
  { id: "o2", outcome: "declined", aiCalls: 1 }, //   $0.0019
];
const call = (id: string, n: number, promptTokens: number, completionTokens: number): SavedCall & { call: number } => ({ id, call: n, promptTokens, cachedTokens: 0, completionTokens });
const CALLS = [call("a1", 1, 1000, 100), call("a2", 1, 1000, 100), call("a2", 2, 1200, 150), call("a3", 1, 800, 50), call("h2", 1, 1000, 20), call("o2", 1, 900, 10)];
// By hand: answered 3 questions, 4 calls, $0.012, mean $0.004. Handover 2 questions, 1 call, $0.0022, mean $0.0011.
// Other 2 questions, 1 call, $0.0019, mean $0.00095. Total $0.0161 over 6 calls. One handover (h1) needed no AI.

describe("the cost of one call (pass bar 2, the arithmetic)", () => {
  it("1,000 tokens in and 100 out on Sonnet 5.5 cost $0.003; cached input is charged at the cheaper price", () => {
    expect(callUsd("claude-sonnet-5-5", { promptTokens: 1000, cachedTokens: 0, completionTokens: 100 })).toBeCloseTo(0.003, 12);
    // 1,000 in of which 600 cached: 400 × 2 + 600 × 0.1 + 100 × 10 = 800 + 60 + 1,000 = 1,860 -> $0.00186
    expect(callUsd("claude-sonnet-5-5", { promptTokens: 1000, cachedTokens: 600, completionTokens: 100 })).toBeCloseTo(0.00186, 12);
  });
});

describe("what was observed in the saved run, fixture worked out by hand (pass bar 2)", () => {
  const o = observe(ROWS, CALLS);
  it("answered: 3 questions, 4 calls, $0.012, mean $0.004", () => {
    expect(o.paths.answered).toMatchObject({ questions: 3, aiCalls: 4 });
    expect(o.paths.answered.usd).toBeCloseTo(0.012, 12);
    expect(o.paths.answered.mean).toBeCloseTo(0.004, 12);
  });
  it("handed over: 2 questions, 1 call, $0.0022, mean $0.0011, one of them by code alone", () => {
    expect(o.paths.handover).toMatchObject({ questions: 2, aiCalls: 1 });
    expect(o.paths.handover.mean).toBeCloseTo(0.0011, 12);
    expect(o.handedOverByCode).toBe(1);
  });
  it("other (small talk, Did you mean, off-topic): 2 questions, 1 call, mean $0.00095", () => {
    expect(o.paths.other).toMatchObject({ questions: 2, aiCalls: 1 });
    expect(o.paths.other.mean).toBeCloseTo(0.00095, 12);
  });
  it("in all 7 questions, 6 calls, $0.0161", () => {
    expect(o).toMatchObject({ questions: 7, aiCalls: 6 });
    expect(o.totalUsd).toBeCloseTo(0.0161, 12);
  });
  it("a call for a question that is not in the rows stops the model (it would be money nobody can place)", () => {
    expect(() => observe(ROWS, [...CALLS, call("zz", 1, 1, 1)])).toThrow();
  });
});

describe("the projection, fixture worked out by hand (pass bar 2)", () => {
  // Of the conversations not handed over: answered 3 of 5 = 0.6, other 2 of 5 = 0.4.
  // At a handover rate of 50% and a confirm rate of 50%:
  //   cost of one conversation = 0.5 × 0.0011 + 0.5 × (0.6 × 0.004 + 0.4 × 0.00095)
  //                            = 0.00055 + 0.5 × (0.0024 + 0.00038) = 0.00055 + 0.00139 = $0.00194
  //   per 1,000 = $1.94; answered = 1,000 × 0.5 × 0.6 = 300; confirmed = 300 × 0.5 = 150
  //   per confirmed resolution = 1.94 / 150 = $0.0129333...; Fin: 300 × $0.99 = $297; ours = 1.94 / 297 = 0.653%
  const p = project(observe(ROWS, CALLS), 0.5, 0.5);
  it("$0.00194 a conversation, $1.94 per 1,000", () => {
    expect(p.perQuestion).toBeCloseTo(0.00194, 12);
    expect(p.per1000).toBeCloseTo(1.94, 9);
  });
  it("300 answered and 150 confirmed per 1,000", () => {
    expect(p.answered1000).toBeCloseTo(300, 9);
    expect(p.confirmed1000).toBeCloseTo(150, 9);
  });
  it("$0.012933 per confirmed resolution", () => {
    expect(p.perConfirmed).toBeCloseTo(0.0129333333, 9);
  });
  it("Fin would bill $297 for the same 1,000, and our AI cost is 0.653% of it", () => {
    expect(FIN_USD_PER_RESOLUTION).toBe(0.99);
    expect(p.finBill1000).toBeCloseTo(297, 9);
    expect(p.shareOfFin).toBeCloseTo(0.00653198653, 9);
  });
  it("with no confirmations there is no cost per confirmed resolution (not infinity)", () => {
    expect(project(observe(ROWS, CALLS), 0.5, 0).perConfirmed).toBeNull();
  });
  it("a handover rate or a confirm rate outside 0 to 1 is refused", () => {
    expect(() => project(observe(ROWS, CALLS), 1.5, 0.5)).toThrow();
    expect(() => project(observe(ROWS, CALLS), 0.5, -0.1)).toThrow();
  });
});

describe("the saved run itself (pass bars 1, 3 and 4)", () => {
  const o = observe(saved.rows, saved.usage.calls);

  it("125 questions: 60 answered, 45 handed over (18 by a rule in code, 27 after an AI call), 20 other; 93 AI calls (counted by hand from the file)", () => {
    expect(o.questions).toBe(125);
    expect(o.paths.answered.questions).toBe(60);
    expect(o.paths.handover.questions).toBe(45);
    expect(o.handedOverByCode).toBe(18);
    expect(o.paths.handover.aiCalls).toBe(27);
    expect(o.paths.other.questions).toBe(20); // 8 small talk + 7 Did you mean + 5 off-topic
    expect(o.paths.other.aiCalls).toBe(5);
    expect(o.aiCalls).toBe(93);
    expect(45 / 125).toBe(0.36); // the test set's own handover rate, the middle of the three
  });

  it("the cost of every call at live prices is exactly twice what the ledger charged at Batch price: $0.612318", () => {
    const batch = ledger.entries.filter((e) => e.stage.startsWith("compare-sonnet")).reduce((sum, e) => sum + e.usd, 0);
    expect(batch).toBeCloseTo(0.306159, 8); // 0.302636 + 0.003523
    expect(o.totalUsd).toBeCloseTo(2 * batch, 8);
    expect(o.totalUsd).toBeCloseTo(0.612318, 8);
  });

  it("the mean cost of an AI call, $0.006584, is within 3% of the $0.0067 measured live (docs/SPEND-GUARD.md)", () => {
    expect(o.meanPerCall).toBeCloseTo(0.612318 / 93, 8);
    expect(Math.abs(o.meanPerCall - 0.0067) / 0.0067).toBeLessThan(0.03);
  });
});

describe("the written table (pass bar 5) and the files (pass bar 6)", () => {
  it("docs/overnight/step-101-cost-model.md is exactly what the model prints from the saved files", () => {
    expect(readFileSync(REPORT, "utf8")).toBe(renderReport(observe(saved.rows, saved.usage.calls)));
  });

  it("the table has the three handover rates, 20%, 36% and 50%, and Fin's $0.99", () => {
    const text = readFileSync(REPORT, "utf8");
    for (const rate of ["20%", "36%", "50%"]) expect(text).toContain(`| ${rate} |`);
    expect(text).toContain("$0.99");
  });

  it("the library and the script import no AI client and make no network call", () => {
    for (const file of ["lib/cost-model.ts", "scripts/cost-model.ts"]) {
      const source = readFileSync(file, "utf8");
      expect(source, file).not.toMatch(/anthropic|groq|fetch\(|XMLHttpRequest|node:http|node:https/i);
    }
  });
});
