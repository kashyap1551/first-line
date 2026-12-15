// Every model choice, one entry per AI step, and every cost limit (Step 93).
// Change a model here and nowhere else.

/** The previous provider's model for the answer step (the same as Career Co-pilot). Since Step 94 it is the backup. */
export const GROQ_MODEL = "openai/gpt-oss-120b";

export type Provider = "groq" | "anthropic";

/**
 * Who answers when AI_PROVIDER is not set (Step 94, Chinmay, 15 Dec: Claude Sonnet 5.5, the model of
 * AI_STEPS.answer). To go back to Groq in one change: set AI_PROVIDER=groq, or change this one word.
 * Groq is also the backup whenever Claude does not answer (lib/ai-provider.ts).
 */
export const DEFAULT_PROVIDER: Provider = "anthropic";

export type AnthropicModel = "claude-haiku-5-5" | "claude-sonnet-5-5";
export type AiStep = "answer" | "topic_label" | "gap_draft" | "draft_check";

export type StepConfig = {
  model: AnthropicModel;
  effort: "low" | "medium" | "high";
  /** The most the reply may be, thinking included. Sent on every call. */
  maxTokens: number;
  /** Written to the log line, so a cost can be traced to the wording that caused it. */
  promptVersion: string;
  /** Haiku only: Sonnet 5.5 refuses a request that disables thinking. */
  thinking?: "off";
};

/**
 * Haiku reads and sorts (tagging, checking); Sonnet reasons and drafts. "answer" is used
 * only when AI_PROVIDER is "anthropic"; the default provider still answers with GROQ_MODEL.
 */
export const AI_STEPS: Record<AiStep, StepConfig> = {
  answer: { model: "claude-sonnet-5-5", effort: "low", maxTokens: 2000, promptVersion: "answer-v3" },
  topic_label: { model: "claude-haiku-5-5", effort: "low", maxTokens: 300, promptVersion: "topic-v1", thinking: "off" },
  gap_draft: { model: "claude-sonnet-5-5", effort: "medium", maxTokens: 4000, promptVersion: "gap-v1" },
  draft_check: { model: "claude-haiku-5-5", effort: "low", maxTokens: 2000, promptVersion: "check-v1" },
};

/** US$ per million tokens (platform.claude.com pricing, 11 Dec). Haiku: prompts up to 100,000 tokens. */
export const ANTHROPIC_PRICES: Record<AnthropicModel, { input: number; output: number; cacheWrite: number; cacheRead: number }> = {
  "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 },
};
/** A Message Batches request costs this share of the normal price. */
export const BATCH_FACTOR = 0.5;

export const LIMITS = {
  /**
   * Prompt, system text and reply schema together, in bytes. A token is at least one byte,
   * so a request under this is under 100,000 tokens.
   */
  maxPromptBytes: 90_000,
  maxParallel: 2,
  /** The waits before the two retries of a 429 or 529. */
  backoffMs: [1000, 2000],
  /** A longer "retry-after" than this ends the try instead. */
  maxRetryAfterMs: 10_000,
  /** The live server's calls a day. Counted per server instance (there is no shared store). */
  dailyCalls: 200,
  /**
   * The live server's AI questions a day on Claude (Step 94): a message that reaches the AI, its second try
   * included. Over it, Claude is not asked and the backup answers. Counted per server instance, like
   * dailyCalls. At the measured $0.0067 a question that is about $1.00 a day (docs/SPEND-GUARD.md).
   */
  dailyQuestions: 150,
  /**
   * How long Claude may take before the backup is asked (Step 94). The answer step gives the
   * whole question 15 seconds (AI_TIMEOUT_MS); Claude's median is 1.9 s and its slowest of 10
   * timed calls was 3.7 s (docs/step-93/speed.json), so the backup keeps about 7 seconds.
   */
  primaryMs: 8_000,
};

export type TokenUsage = {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
};

/** What a call cost, in US$. */
export function costUsd(model: AnthropicModel, usage: TokenUsage, { batch = false } = {}): number {
  const price = ANTHROPIC_PRICES[model];
  const millionths =
    usage.input_tokens * price.input +
    (usage.cache_creation_input_tokens ?? 0) * price.cacheWrite +
    (usage.cache_read_input_tokens ?? 0) * price.cacheRead +
    usage.output_tokens * price.output;
  return (millionths / 1_000_000) * (batch ? BATCH_FACTOR : 1);
}
