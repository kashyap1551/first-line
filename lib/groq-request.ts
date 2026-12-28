// The exact request body sent to Groq. Pinned: tests/request.test.ts checks the
// SHA-256 of this body for one fixed example against REQUEST_FINGERPRINT. Any
// change to the model, settings, block layout or AI instructions fails that test
// until the fingerprint is updated on purpose and logged in docs/DECISIONS.md.

import { GROQ_MODEL } from "./ai-config";

// The model is chosen in lib/ai-config.ts, with every other model (Step 93).
export { GROQ_MODEL };
/** Fixed so eval runs can be repeated. Groq treats it as best effort. */
export const GROQ_SEED = 20261127;

export const REQUEST_FINGERPRINT =
  "8bd56995ff5de92a48c55eaec2e01a3df763a6cef2639347f47d4a7e79723e63";

/** The same example with the instructions for a visitor's own articles (OWN_PROMPT, Step 127). */
export const OWN_REQUEST_FINGERPRINT = "065f88071ef241b1c734aa863a6f687254a7b5c9883e882c7146e18aab8500c7";

export function buildGroqRequest(system: string, user: string) {
  return {
    model: GROQ_MODEL,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    response_format: { type: "json_object" },
    temperature: 0,
    max_completion_tokens: 500,
    seed: GROQ_SEED,
    // Keeps hidden reasoning short so it can't use up the 500 tokens.
    reasoning_effort: "low",
    include_reasoning: false,
  };
}
