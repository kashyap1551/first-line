// A fake Claude API for tests: the replies the real SDK expects, with no network.

export const message = (text: string, extra: Record<string, unknown> = {}) => ({
  id: "msg_fake",
  type: "message",
  role: "assistant",
  model: "claude-sonnet-5-5",
  // A thinking block comes first, as on the real models: the text block is found by its type.
  content: [
    { type: "thinking", thinking: "", signature: "fake" },
    { type: "text", text },
  ],
  stop_reason: "end_turn",
  stop_sequence: null,
  usage: { input_tokens: 1912, output_tokens: 301 },
  ...extra,
});

const json = (body: unknown, status: number, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

export const ok = (text: string, extra: Record<string, unknown> = {}) => () => json(message(text, extra), 200);

export const failing = (status: number, headers: Record<string, string> = {}) => () =>
  json({ type: "error", error: { type: "api_error", message: "fake failure" } }, status, headers);

export type SentRequest = { url: string; headers: Record<string, string>; body: Record<string, unknown> };

/** A fetch that answers with the given replies in order (the last one repeats) and keeps what was sent. */
export function fakeFetch(...replies: (() => Response | Promise<Response>)[]) {
  const sent: SentRequest[] = [];
  const fetch = async (url: unknown, init?: RequestInit) => {
    sent.push({
      url: String(url),
      headers: Object.fromEntries(new Headers(init?.headers).entries()),
      body: init?.body ? JSON.parse(String(init.body)) : {},
    });
    return replies[Math.min(sent.length - 1, replies.length - 1)]();
  };
  return { fetch: fetch as typeof globalThis.fetch, sent };
}
