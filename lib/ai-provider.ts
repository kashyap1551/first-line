import { LIMITS } from "./ai-config";
import type { CallAi } from "./answer";
import { AiNotConfiguredError, anthropicAnswerCall, createAiGate } from "./anthropic";
import { callGroq } from "./groq";

// Who answers: the setting AI_PROVIDER (Step 93). Unset means the current provider, Groq.
// Server code only.

export type Provider = "groq" | "anthropic";

/** null for a value that is neither: the AI then stays off rather than guessing. */
export function readProvider(setting: string | undefined): Provider | null {
  if (setting === undefined || setting === "" || setting === "groq") return "groq";
  return setting === "anthropic" ? "anthropic" : null;
}

/** One gate for the whole server instance: two calls at once, and the daily cap. */
const gate = createAiGate({ maxParallel: LIMITS.maxParallel, dailyCalls: LIMITS.dailyCalls });
const claude = anthropicAnswerCall({ getKey: () => process.env.ANTHROPIC_API_KEY, gate });

const noProvider: CallAi = async () => {
  console.error("ai_not_configured AI_PROVIDER must be groq or anthropic: the AI is off");
  throw new AiNotConfiguredError();
};

/** The answer step's AI call for this setting. */
export function answerCall(setting: string | undefined): CallAi {
  const provider = readProvider(setting);
  if (provider === "groq") return callGroq;
  return provider === "anthropic" ? claude : noProvider;
}
