import { DEFAULT_PROVIDER, LIMITS, type Provider } from "./ai-config";
import { AiInvalidOutputError, failureFacts } from "./ai-errors";
import type { CallAi } from "./answer";
import {
  AiCapError,
  AiNotConfiguredError,
  AiQuestionLimitError,
  anthropicAnswerCall,
  createAiGate,
  createQuestionLimit,
  limitQuestions,
  type AiGate,
  type QuestionLimit,
} from "./anthropic";
import { callGroq } from "./groq";

// Who answers: the setting AI_PROVIDER (Step 93). Since Step 94 an unset setting means Claude
// (Sonnet 5.5), and Groq, the model that answered before, is the backup. Server code only.

export type { Provider };

/** null for a value that is neither: the AI then stays off rather than guessing. */
export function readProvider(setting: string | undefined): Provider | null {
  if (setting === undefined || setting === "") return DEFAULT_PROVIDER;
  return setting === "anthropic" || setting === "groq" ? setting : null;
}

const noProvider: CallAi = async () => {
  console.error("ai_not_configured AI_PROVIDER must be groq or anthropic: the AI is off");
  throw new AiNotConfiguredError();
};

/**
 * Why Claude did not answer, in a few plain words: the kind of failure and its HTTP status, never
 * any text of the error (it can hold the customer's question).
 */
function fallbackReason(error: unknown): string {
  if (error instanceof AiNotConfiguredError) return "not_configured";
  if (error instanceof AiCapError || error instanceof AiQuestionLimitError) return "daily_limit";
  const facts = failureFacts(error);
  return "status" in facts ? `${facts.type}:${facts.status}` : facts.type;
}

/**
 * Asks `primary` (Claude); if it does not answer, asks `backup` (Groq) with the same request.
 *  - Claude gets `primaryMs` of the question's time; the backup gets the caller's own signal, so
 *    it keeps whatever time is left.
 *  - An unusable reply (a refusal, a cut-off reply) is not "no answer": it is rethrown, and the
 *    answer step's own single retry and handover decide.
 *  - If the caller's time is already up, there is no backup try.
 *  - One log line, "ai_fallback from=anthropic to=groq reason=...", with no text in it.
 */
export function withFallback(primary: CallAi, backup: CallAi, { primaryMs = LIMITS.primaryMs } = {}): CallAi {
  return async (request) => {
    try {
      return await primary({ ...request, signal: AbortSignal.any([request.signal, AbortSignal.timeout(primaryMs)]) });
    } catch (error) {
      if (error instanceof AiInvalidOutputError || request.signal.aborted) throw error;
      console.warn(`ai_fallback from=anthropic to=groq reason=${fallbackReason(error)}`);
      return backup(request);
    }
  };
}

/**
 * Claude with its spend guards in front (the daily question limit, then the call gate: two at once and
 * the daily call cap) and `backup` behind it. Parts are passed in so a test can use small limits.
 */
export function makeAnswerCall({
  getKey,
  gate,
  limit,
  backup,
}: {
  getKey: () => string | undefined;
  gate: AiGate;
  limit: QuestionLimit;
  backup: CallAi;
}): CallAi {
  return withFallback(limitQuestions(anthropicAnswerCall({ getKey, gate }), limit), backup);
}

/** One gate and one question limit for the whole server instance. */
const gate = createAiGate({ maxParallel: LIMITS.maxParallel, dailyCalls: LIMITS.dailyCalls });
const limit = createQuestionLimit({ dailyQuestions: LIMITS.dailyQuestions });
const claudeWithBackup = makeAnswerCall({ getKey: () => process.env.ANTHROPIC_API_KEY, gate, limit, backup: callGroq });

/** The answer step's AI call for this setting. */
export function answerCall(setting: string | undefined): CallAi {
  const provider = readProvider(setting);
  if (provider === "groq") return callGroq;
  return provider === "anthropic" ? claudeWithBackup : noProvider;
}
