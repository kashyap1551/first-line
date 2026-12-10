import type { CallFacts, Refusal } from "../lib/eval-report";

type GroqReply = {
  choices?: { finish_reason?: unknown }[];
  usage?: {
    prompt_tokens?: unknown;
    prompt_tokens_details?: { cached_tokens?: unknown };
    completion_tokens?: unknown;
    completion_tokens_details?: { reasoning_tokens?: unknown };
  };
  error?: { code?: unknown; message?: unknown; failed_generation?: unknown };
};

const asNumber = (v: unknown) => (typeof v === "number" ? v : undefined);
const asString = (v: unknown) => (typeof v === "string" ? v : undefined);

/** The longest piece of Groq's error message that is kept. */
const MESSAGE_LIMIT = 300;
/** A message sharing this many characters in a row with the refused reply repeats it. */
const REPEAT_RUN = 20;

/** True when the text stops with a quote, brace or list still open. */
function endsInsideJson(text: string): boolean {
  let inString = false;
  let escaped = false;
  let open = 0;
  for (const ch of text) {
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
    } else if (ch === '"') inString = true;
    else if (ch === "{" || ch === "[") open += 1;
    else if (ch === "}" || ch === "]") open -= 1;
  }
  return inString || open > 0;
}

function repeats(message: string, output: string): boolean {
  const run = Math.min(REPEAT_RUN, output.length);
  if (run === 0) return false;
  for (let i = 0; i + run <= output.length; i += 1) {
    if (message.includes(output.slice(i, i + run))) return true;
  }
  return false;
}

/**
 * What is kept when Groq refuses a reply as badly formed (Step 86c). Of the
 * refused reply itself only two facts leave this function: its length and whether
 * it stops inside the JSON.
 */
function refusalFacts(error: GroqReply["error"]): Refusal | undefined {
  if (error?.code !== "json_validate_failed") return undefined;
  const output = asString(error.failed_generation);
  const message = asString(error.message);
  return {
    code: error.code,
    message:
      message === undefined
        ? null
        : output !== undefined && repeats(message, output)
          ? "(not kept: it repeats the refused reply)"
          : message.slice(0, MESSAGE_LIMIT),
    output: output === undefined ? null : { characters: output.length, endsInsideJson: endsInsideJson(output) },
  };
}

/**
 * Wraps fetch so every AI call's HTTP status, finish_reason and token counts are
 * recorded. It reads only the reply body; it never looks at the request headers
 * (where the key is) and never keeps the reply text.
 */
export function observeGroqCalls() {
  let facts: CallFacts[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const response = await realFetch(input, init);
    const body = (await response
      .clone()
      .json()
      .catch(() => null)) as GroqReply | null;
    const refusal = refusalFacts(body?.error);
    facts.push({
      ...(refusal ? { refusal } : {}),
      httpStatus: response.status,
      errorCode: asString(body?.error?.code),
      finishReason: asString(body?.choices?.[0]?.finish_reason),
      promptTokens: asNumber(body?.usage?.prompt_tokens),
      // Input read from Groq's cache (part of the prompt tokens); 0 when it says nothing.
      cachedTokens: asNumber(body?.usage?.prompt_tokens_details?.cached_tokens) ?? 0,
      completionTokens: asNumber(body?.usage?.completion_tokens),
      reasoningTokens: asNumber(body?.usage?.completion_tokens_details?.reasoning_tokens),
    });
    return response;
  };
  return {
    takeFacts() {
      const out = facts;
      facts = [];
      return out;
    },
    restore() {
      globalThis.fetch = realFetch;
    },
  };
}
