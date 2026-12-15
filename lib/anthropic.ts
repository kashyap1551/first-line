import Anthropic from "@anthropic-ai/sdk";
import { AI_STEPS, costUsd, LIMITS, type AiStep, type AnthropicModel, type TokenUsage } from "./ai-config";
import { AiInvalidOutputError, failureFacts } from "./ai-errors";
import { ANSWER_SCHEMA } from "./ai-schemas";
import { AI_TIMEOUT_MS, type CallAi } from "./answer";

// The Anthropic provider (Step 93). Server code only: it reads the key through getKey.
// Every call has max_tokens, a size check before it is sent, a daily cap, at most two at
// once, retries on 429 and 529 only, and one log line that never holds any text.

export const KEY_MISSING = "ai_not_configured ANTHROPIC_API_KEY is not set: the Anthropic AI steps are off";

export class AiNotConfiguredError extends Error {
  constructor() {
    super("The AI is not configured");
    this.name = "AiNotConfiguredError";
  }
}

export class AiCapError extends Error {
  constructor(cap: number) {
    super(`The daily limit of ${cap} AI calls is used up`);
    this.name = "AiCapError";
  }
}

export class AiQuestionLimitError extends Error {
  constructor(cap: number) {
    super(`The daily limit of ${cap} AI questions is used up`);
    this.name = "AiQuestionLimitError";
  }
}

export class AiPromptTooLargeError extends Error {
  constructor() {
    super("The request is too large to send");
    this.name = "AiPromptTooLargeError";
  }
}

/** Lets a call through only when fewer than maxParallel are running and today's cap allows it. */
export function createAiGate({ maxParallel, dailyCalls, now = () => new Date() }: { maxParallel: number; dailyCalls: number; now?: () => Date }) {
  let active = 0;
  let day = "";
  let used = 0;
  const queue: (() => void)[] = [];
  return {
    async run<T>(work: () => Promise<T>, signal?: AbortSignal): Promise<T> {
      // A finishing call hands its place straight to the next one waiting.
      if (active >= maxParallel) await new Promise<void>((resolve) => queue.push(resolve));
      else active++;
      try {
        signal?.throwIfAborted();
        const today = now().toISOString().slice(0, 10);
        if (today !== day) {
          day = today;
          used = 0;
        }
        if (used >= dailyCalls) throw new AiCapError(dailyCalls);
        used++;
        return await work();
      } finally {
        const next = queue.shift();
        if (next) next();
        else active--;
      }
    },
  };
}
export type AiGate = ReturnType<typeof createAiGate>;

/**
 * The daily limit of AI questions (Step 94), the spend guard people can read in plain numbers.
 * A question is counted once, on its first try; its second try is let through while the limit is
 * not used up and never counted. The day is the UTC day. The count lives in this server instance's
 * memory (the site has no database), so it starts again when the instance does.
 */
export function createQuestionLimit({ dailyQuestions, now = () => new Date() }: { dailyQuestions: number; now?: () => Date }) {
  let day = "";
  let used = 0;
  const today = () => {
    const current = now().toISOString().slice(0, 10);
    if (current !== day) {
      day = current;
      used = 0;
    }
  };
  return {
    /** The first try of a question: counted. Throws when today's limit is used up. */
    begin() {
      today();
      if (used >= dailyQuestions) throw new AiQuestionLimitError(dailyQuestions);
      used++;
    },
    /** The second try of a question: not counted again, but not let through once the limit is used up. */
    again() {
      today();
      if (used >= dailyQuestions) throw new AiQuestionLimitError(dailyQuestions);
    },
    get used() {
      today();
      return used;
    },
  };
}
export type QuestionLimit = ReturnType<typeof createQuestionLimit>;

/** Puts the daily question limit in front of an AI call: over the limit, `call` is never made. */
export const limitQuestions =
  (call: CallAi, limit: QuestionLimit): CallAi =>
  async (request) => {
    if (request.retry) limit.again();
    else limit.begin();
    return call(request);
  };

export type AnthropicDeps = {
  getKey: () => string | undefined;
  gate: AiGate;
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  /** Milliseconds, for the latency in the log line. */
  clock?: () => number;
};

export type StepInput = {
  system: string;
  user: string;
  schema: Record<string, unknown>;
  /** Only for the model comparison; otherwise the step's model from the config. */
  model?: AnthropicModel;
  /** Mark the system text for prompt caching (it must be the same from call to call). */
  cacheSystem?: boolean;
  signal?: AbortSignal;
  timeoutMs?: number;
};

export type StepReply = { text: string; usage: TokenUsage };

/** The request body, for a normal call or one entry of a batch. Throws if it is too large. */
export function buildRequest(step: AiStep, input: StepInput) {
  const config = AI_STEPS[step];
  const model = input.model ?? config.model;
  const bytes = Buffer.byteLength(input.system + input.user + JSON.stringify(input.schema), "utf8");
  if (bytes > LIMITS.maxPromptBytes) throw new AiPromptTooLargeError();
  return {
    model,
    max_tokens: config.maxTokens,
    system: input.cacheSystem
      ? [{ type: "text" as const, text: input.system, cache_control: { type: "ephemeral" as const } }]
      : input.system,
    messages: [{ role: "user" as const, content: input.user }],
    output_config: { effort: config.effort, format: { type: "json_schema" as const, schema: input.schema } },
    ...(config.thinking === "off" && model === "claude-haiku-5-5" ? { thinking: { type: "disabled" as const } } : {}),
  };
}

/**
 * The reply's text. A refusal, a reply cut off at max_tokens or one with no text is invalid
 * output: the answer step tries once more and then hands the question to a person.
 */
export function replyText(message: { stop_reason: string | null; content: { type: string; text?: string }[] }): string {
  if (message.stop_reason === "refusal" || message.stop_reason === "max_tokens") throw new AiInvalidOutputError();
  const text = message.content.find((block) => block.type === "text")?.text;
  if (!text) throw new AiInvalidOutputError();
  return text;
}

/** One line per call: numbers and names only, never the request, the reply or a key. */
export function logCall(
  step: AiStep,
  model: AnthropicModel,
  usage: TokenUsage | null,
  { ms, failed, batch = false }: { ms?: number; failed?: string | number; batch?: boolean },
) {
  const tokensIn = usage
    ? usage.input_tokens + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0)
    : 0;
  const usd = usage ? costUsd(model, usage, { batch }) : 0;
  console.log(
    `ai_call step=${step} prompt=${AI_STEPS[step].promptVersion} model=${model} in=${tokensIn} out=${usage?.output_tokens ?? 0}` +
      ` usd=${usd.toFixed(6)} ms=${ms === undefined ? "batch" : Math.round(ms)}${failed === undefined ? "" : ` failed=${failed}`}`,
  );
}

/** How long to wait before trying again, or null when this error is not tried again. */
function retryWait(error: unknown, attempt: number): number | null {
  if (!(error instanceof Anthropic.APIError) || (error.status !== 429 && error.status !== 529)) return null;
  const backoff = LIMITS.backoffMs[attempt];
  if (backoff === undefined) return null;
  const asked = Number(error.headers?.get("retry-after") ?? 0) * 1000;
  if (asked > LIMITS.maxRetryAfterMs) return null;
  return Number.isFinite(asked) ? Math.max(backoff, asked) : backoff;
}

const pause = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });

/** Runs the work, trying again after a 429 or 529 with a growing wait. */
export async function withRetries<T>(work: () => Promise<T>, sleep = pause, signal?: AbortSignal): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await work();
    } catch (error) {
      const wait = retryWait(error, attempt);
      if (wait === null) throw error;
      await sleep(wait, signal);
    }
  }
}

/**
 * The SDK client. Only this key (never one from the environment or a profile), only the
 * official address, no retries of its own (they are done and counted here) and no SDK
 * logging, which at its debug level would print the request.
 */
export const anthropicClient = (apiKey: string) =>
  new Anthropic({
    apiKey,
    baseURL: "https://api.anthropic.com",
    maxRetries: 0,
    logLevel: "off",
    fetch: (url, init) => globalThis.fetch(url, init),
  });

/** The key, or a clear message and an error when it is missing. */
export function requireKey(getKey: () => string | undefined): string {
  const key = getKey()?.trim();
  if (!key) {
    console.error(KEY_MISSING);
    throw new AiNotConfiguredError();
  }
  return key;
}

/** Runs one AI step. */
export async function runStep(step: AiStep, input: StepInput, deps: AnthropicDeps): Promise<StepReply> {
  const client = anthropicClient(requireKey(deps.getKey));
  const body = buildRequest(step, input);
  const clock = deps.clock ?? (() => performance.now());

  // Each try goes through the gate on its own, so it counts against the cap and gets a log line.
  const attempt = () =>
    deps.gate.run(async () => {
      const started = clock();
      try {
        const reply = await client.messages.create(body, { signal: input.signal, timeout: input.timeoutMs ?? AI_TIMEOUT_MS });
        logCall(step, body.model, reply.usage, { ms: clock() - started });
        return reply;
      } catch (error) {
        const facts = failureFacts(error);
        logCall(step, body.model, null, { ms: clock() - started, failed: "status" in facts ? facts.status : facts.type });
        throw error;
      }
    }, input.signal);

  const message = await withRetries(attempt, deps.sleep, input.signal);
  return { text: replyText(message), usage: message.usage };
}

/** The answer step's AI call (lib/answer.ts), on Claude. */
export const anthropicAnswerCall =
  (deps: AnthropicDeps, model?: AnthropicModel): CallAi =>
  async ({ system, user, signal }) =>
    (await runStep("answer", { system, user, signal, schema: ANSWER_SCHEMA, model }, deps)).text;
