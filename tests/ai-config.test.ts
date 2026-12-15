import { describe, expect, it } from "vitest";
import { AI_STEPS, ANTHROPIC_PRICES, BATCH_FACTOR, GROQ_MODEL, LIMITS, costUsd } from "../lib/ai-config";
import { TOPICS } from "../lib/answer";
import { ANSWER_SCHEMA } from "../lib/ai-schemas";

// Step 93: every model choice sits in one config file, one entry per AI step.
// The prices were copied by hand from Chinmay's message and the live pricing page
// (platform.claude.com, 11 Dec): US$ per million tokens.

describe("the one config file", () => {
  it("has one entry per AI step, each with its model, effort, max_tokens and prompt version", () => {
    expect(AI_STEPS).toEqual({
      answer: { model: "claude-sonnet-5-5", effort: "low", maxTokens: 2000, promptVersion: "answer-v3" },
      topic_label: { model: "claude-haiku-5-5", effort: "low", maxTokens: 300, promptVersion: "topic-v1", thinking: "off" },
      gap_draft: { model: "claude-sonnet-5-5", effort: "medium", maxTokens: 4000, promptVersion: "gap-v1" },
      draft_check: { model: "claude-haiku-5-5", effort: "low", maxTokens: 2000, promptVersion: "check-v1" },
    });
  });

  it("keeps the current provider's model as it was", () => {
    expect(GROQ_MODEL).toBe("openai/gpt-oss-120b");
  });

  it("holds the price table: Haiku $0.10/$0.50 and Sonnet $2/$10 per million tokens", () => {
    expect(ANTHROPIC_PRICES).toEqual({
      "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01 },
      "claude-sonnet-5-5": { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 },
    });
    expect(BATCH_FACTOR).toBe(0.5);
  });

  it("holds the cost limits: prompt size, two at once, two retries, a daily cap", () => {
    expect(LIMITS).toEqual({
      maxPromptBytes: 90_000,
      maxParallel: 2,
      backoffMs: [1000, 2000],
      maxRetryAfterMs: 10_000,
      dailyCalls: 200,
      // Step 94: 150 AI questions a day (about $1.00 on Claude, docs/SPEND-GUARD.md).
      dailyQuestions: 150,
      // Step 94: Claude gets 8 of the answer step's 15 seconds; the backup gets the rest.
      primaryMs: 8_000,
    });
  });
});

describe("cost of a call", () => {
  it("Sonnet: 1,912 tokens in and 301 out cost $0.006834", () => {
    // 1912 × 2 = 3824, 301 × 10 = 3010, together 6834 millionths of a dollar.
    expect(costUsd("claude-sonnet-5-5", { input_tokens: 1912, output_tokens: 301 })).toBeCloseTo(0.006834, 9);
  });

  it("Haiku: 600 tokens in and 40 out cost $0.00008", () => {
    // 600 × 0.1 = 60, 40 × 0.5 = 20.
    expect(costUsd("claude-haiku-5-5", { input_tokens: 600, output_tokens: 40 })).toBeCloseTo(0.00008, 9);
  });

  it("counts cache writes and reads at their own prices", () => {
    // 100 × 2 + 3000 × 2.5 + 2000 × 0.1 + 1000 × 10 = 200 + 7500 + 200 + 10000 = 17900.
    const usage = { input_tokens: 100, cache_creation_input_tokens: 3000, cache_read_input_tokens: 2000, output_tokens: 1000 };
    expect(costUsd("claude-sonnet-5-5", usage)).toBeCloseTo(0.0179, 9);
  });

  it("a batch costs half", () => {
    expect(costUsd("claude-sonnet-5-5", { input_tokens: 1912, output_tokens: 301 }, { batch: true })).toBeCloseTo(0.003417, 9);
  });
});

describe("the answer reply's schema for Claude", () => {
  it("asks for the same eight fields the answer step checks, with the same topics", () => {
    expect(ANSWER_SCHEMA.required).toEqual(["status", "language", "answer", "cited_ids", "quotes", "handover_summary", "topic", "unanswered"]);
    expect(Object.keys(ANSWER_SCHEMA.properties)).toEqual(ANSWER_SCHEMA.required);
    expect(ANSWER_SCHEMA.properties.status.enum).toEqual(["answered", "needs_human", "off_topic"]);
    expect(ANSWER_SCHEMA.properties.topic.enum).toEqual([...TOPICS]);
    expect(ANSWER_SCHEMA.additionalProperties).toBe(false);
    expect(ANSWER_SCHEMA.properties.quotes.items.additionalProperties).toBe(false);
    expect(ANSWER_SCHEMA.properties.quotes.items.required).toEqual(["article_id", "quote"]);
  });
});
