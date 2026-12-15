import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { costUsd, LIMITS } from "../lib/ai-config";

// Step 94: docs/SPEND-GUARD.md says what 100 and 1,000 AI questions cost on Claude Sonnet 5.5. Its numbers
// come from the tokens recorded in Step 93's real run (docs/step-93/spend.json) and the price table in
// lib/ai-config.ts, never typed from memory. The hand count is below; the test checks the note against it.

const note = readFileSync(new URL("../docs/SPEND-GUARD.md", import.meta.url), "utf8");
const spend: { entries: { stage: string; model: string; calls: number; inputTokens: number; outputTokens: number }[] } = JSON.parse(
  readFileSync(new URL("../docs/step-93/spend.json", import.meta.url), "utf8"),
);

// The answers of the 125 counted questions on Sonnet 5.5: one first try for each of the 92 that reach the AI
// (compare-sonnet-1) and 1 second try (compare-sonnet-2), sent as a batch (half price).
const answers = spend.entries.filter((e) => e.stage === "compare-sonnet-1" || e.stage === "compare-sonnet-2");
const calls = answers.reduce((sum, e) => sum + e.calls, 0);
const tokensIn = answers.reduce((sum, e) => sum + e.inputTokens, 0);
const tokensOut = answers.reduce((sum, e) => sum + e.outputTokens, 0);

describe("what the recorded run says", () => {
  it("93 calls for 92 questions, 239,144 tokens in and 13,403 out (236,451 + 2,693 and 13,237 + 166)", () => {
    expect(answers.map((e) => e.model)).toEqual(["claude-sonnet-5-5", "claude-sonnet-5-5"]);
    expect(calls).toBe(93);
    expect(answers.find((e) => e.stage === "compare-sonnet-1")!.calls).toBe(92);
    expect(tokensIn).toBe(239_144);
    expect(tokensOut).toBe(13_403);
  });

  // 239,144 × $2 + 13,403 × $10 per million = 478,288 + 134,030 = 612,318 millionths of a dollar, at the live price.
  it("at the live price (a batch is half) that is $0.612318 for the 92 questions", () => {
    expect(costUsd("claude-sonnet-5-5", { input_tokens: tokensIn, output_tokens: tokensOut })).toBeCloseTo(0.612318, 6);
  });
});

describe("the cost of 100 and 1,000 questions (by hand: $0.612318 ÷ 92 = $0.0066556 a question)", () => {
  const perQuestion = 0.612318 / 92;
  // A call: 0.612318 ÷ 93 = $0.0065841. A question that needs its second try costs two calls.
  const perCall = 0.612318 / 93;

  it("the note gives about $0.67 for 100 questions and $6.66 for 1,000", () => {
    expect((perQuestion * 100).toFixed(2)).toBe("0.67");
    expect((perQuestion * 1000).toFixed(2)).toBe("6.66");
    expect(note).toContain("$0.67");
    expect(note).toContain("$6.66");
  });

  it("and the most it could be if every question needed its second try: $1.32 and $13.17", () => {
    expect((perCall * 2 * 100).toFixed(2)).toBe("1.32");
    expect((perCall * 2 * 1000).toFixed(2)).toBe("13.17");
    expect(note).toContain("$1.32");
    expect(note).toContain("$13.17");
  });

  it("the daily limit's own worst case: 150 questions are about $1.00, 200 calls at most $1.32", () => {
    expect((perQuestion * LIMITS.dailyQuestions).toFixed(2)).toBe("1.00");
    expect((perCall * LIMITS.dailyCalls).toFixed(2)).toBe("1.32");
    expect(note).toContain("150 questions");
    expect(note).toContain("about $1.00");
    expect(note).toContain("200 calls");
  });
});

describe("the note is honest about what the limit can and cannot do", () => {
  it("says the limit lives in one server instance's memory, so the real ceiling is Anthropic's workspace limit", () => {
    expect(note).toContain("per server instance");
    expect(note).toContain("$15");
    expect(note).toContain("spend limit");
  });

  it("says what happens over the limit: Groq answers, nothing is lost, and the log says why", () => {
    expect(note).toContain("ai_fallback from=anthropic to=groq reason=daily_limit");
  });

  it("says where to change the numbers and the one change back to Groq", () => {
    expect(note).toContain("lib/ai-config.ts");
    expect(note).toContain("AI_PROVIDER=groq");
  });

  it("names the source of the token counts and of the prices", () => {
    expect(note).toContain("docs/step-93/spend.json");
    expect(note).toContain("$2");
    expect(note).toContain("$10");
  });
});
