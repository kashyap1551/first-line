import { inspect } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AiInvalidOutputError, failureFacts } from "../lib/ai-errors";
import { AiCapError, AiNotConfiguredError, AiPromptTooLargeError, anthropicAnswerCall, createAiGate, runStep } from "../lib/anthropic";
import { LIMITS } from "../lib/ai-config";
import { ANSWER_SCHEMA } from "../lib/ai-schemas";
import { failing, fakeFetch, message, ok } from "./anthropic-fake";

// Step 93: the Anthropic provider. No network: a fake fetch answers like the Claude API.

const KEY = "fake-test-key-not-real";
const MARKER = "MARKER-9q2x";

const logged: string[] = [];
beforeEach(() => {
  logged.length = 0;
  for (const method of ["log", "info", "warn", "error", "debug", "trace"] as const) {
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      logged.push(args.map((a) => (typeof a === "string" ? a : inspect(a, { depth: null }))).join(" "));
    });
  }
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Waits are recorded, not spent. The clock moves 1,840 ms per reading pair. */
function deps(getKey: () => string | undefined = () => KEY) {
  const waits: number[] = [];
  let t = 0;
  return {
    waits,
    deps: {
      getKey,
      gate: createAiGate({ maxParallel: LIMITS.maxParallel, dailyCalls: 100 }),
      sleep: async (ms: number) => {
        waits.push(ms);
      },
      clock: () => (t += 1840),
    },
  };
}
const input = { system: "SYSTEM", user: `<question>${MARKER}</question>`, schema: ANSWER_SCHEMA };

describe("the request", () => {
  it("answer step: Sonnet, max_tokens 2000, effort low, a JSON schema, and no sampling settings", async () => {
    const api = fakeFetch(ok("{}"));
    vi.stubGlobal("fetch", api.fetch);
    await runStep("answer", input, deps().deps);

    expect(api.sent).toHaveLength(1);
    expect(api.sent[0].url).toBe("https://api.anthropic.com/v1/messages");
    // The SDK sends an API key as a bearer token (API version 2026-10-21).
    expect(api.sent[0].headers.authorization).toBe(`Bearer ${KEY}`);
    expect(api.sent[0].body).toEqual({
      model: "claude-sonnet-5-5",
      max_tokens: 2000,
      system: "SYSTEM",
      messages: [{ role: "user", content: input.user }],
      output_config: { effort: "low", format: { type: "json_schema", schema: ANSWER_SCHEMA } },
    });
  });

  it("topic step: Haiku with thinking off", async () => {
    const api = fakeFetch(ok("{}"));
    vi.stubGlobal("fetch", api.fetch);
    await runStep("topic_label", input, deps().deps);

    expect(api.sent[0].body).toMatchObject({
      model: "claude-haiku-5-5",
      max_tokens: 300,
      thinking: { type: "disabled" },
      output_config: { effort: "low" },
    });
  });

  it("another model can be named for the comparison, and the system text can be cached", async () => {
    const api = fakeFetch(ok("{}"));
    vi.stubGlobal("fetch", api.fetch);
    await runStep("answer", { ...input, model: "claude-haiku-5-5", cacheSystem: true }, deps().deps);

    expect(api.sent[0].body.model).toBe("claude-haiku-5-5");
    expect(api.sent[0].body.system).toEqual([{ type: "text", text: "SYSTEM", cache_control: { type: "ephemeral" } }]);
  });

  it("returns the text block, not the thinking block, with the usage", async () => {
    vi.stubGlobal("fetch", fakeFetch(ok('{"a":1}')).fetch);
    const reply = await runStep("answer", input, deps().deps);
    expect(reply.text).toBe('{"a":1}');
    expect(reply.usage).toMatchObject({ input_tokens: 1912, output_tokens: 301 });
  });
});

describe("one log line per call", () => {
  it("writes step, prompt version, model, tokens, US$ cost and latency, never the question", async () => {
    vi.stubGlobal("fetch", fakeFetch(ok(`{"answer":"${MARKER}"}`)).fetch);
    await runStep("answer", input, deps().deps);

    expect(logged).toEqual(["ai_call step=answer prompt=answer-v3 model=claude-sonnet-5-5 in=1912 out=301 usd=0.006834 ms=1840"]);
  });

  it("writes a line for a failed call too, with its status and no cost", async () => {
    vi.stubGlobal("fetch", fakeFetch(failing(500)).fetch);
    await expect(runStep("answer", input, deps().deps)).rejects.toMatchObject({ status: 500 });

    expect(logged).toEqual(["ai_call step=answer prompt=answer-v3 model=claude-sonnet-5-5 in=0 out=0 usd=0.000000 ms=1840 failed=500"]);
  });
});

describe("fail closed without a key", () => {
  it("makes no call and says what is missing", async () => {
    const api = fakeFetch(ok("{}"));
    vi.stubGlobal("fetch", api.fetch);
    for (const key of [undefined, "", "   "]) {
      await expect(runStep("answer", input, deps(() => key).deps)).rejects.toThrow(AiNotConfiguredError);
    }
    expect(api.sent).toHaveLength(0);
    expect(logged[0]).toBe("ai_not_configured ANTHROPIC_API_KEY is not set: the Anthropic AI steps are off");
  });
});

describe("retries on 429 and 529 only, with a growing wait", () => {
  it.each([429, 529])("status %i twice, then a reply: three calls, waits of 1 s and 2 s", async (status) => {
    const api = fakeFetch(failing(status), failing(status), ok("{}"));
    vi.stubGlobal("fetch", api.fetch);
    const d = deps();
    await expect(runStep("answer", input, d.deps)).resolves.toMatchObject({ text: "{}" });
    expect(api.sent).toHaveLength(3);
    expect(d.waits).toEqual([1000, 2000]);
  });

  it("gives up after two retries", async () => {
    const api = fakeFetch(failing(429));
    vi.stubGlobal("fetch", api.fetch);
    const d = deps();
    await expect(runStep("answer", input, d.deps)).rejects.toMatchObject({ status: 429 });
    expect(api.sent).toHaveLength(3);
  });

  it.each([400, 401, 500, 503])("status %i is not retried", async (status) => {
    const api = fakeFetch(failing(status));
    vi.stubGlobal("fetch", api.fetch);
    await expect(runStep("answer", input, deps().deps)).rejects.toMatchObject({ status });
    expect(api.sent).toHaveLength(1);
  });

  it("waits as long as the service asks, up to 10 s; a longer ask ends the try", async () => {
    const short = fakeFetch(failing(429, { "retry-after": "3" }), ok("{}"));
    vi.stubGlobal("fetch", short.fetch);
    const d = deps();
    await runStep("answer", input, d.deps);
    expect(d.waits).toEqual([3000]);

    const long = fakeFetch(failing(429, { "retry-after": "60" }), ok("{}"));
    vi.stubGlobal("fetch", long.fetch);
    await expect(runStep("answer", input, deps().deps)).rejects.toMatchObject({ status: 429 });
    expect(long.sent).toHaveLength(1);
  });
});

describe("limits before spending", () => {
  it("at most two calls at once", async () => {
    let inFlight = 0;
    let most = 0;
    const waiting: (() => void)[] = [];
    vi.stubGlobal("fetch", async () => {
      inFlight++;
      most = Math.max(most, inFlight);
      await new Promise<void>((done) => waiting.push(done));
      inFlight--;
      return ok("{}")();
    });
    const d = deps().deps;
    const calls = [1, 2, 3, 4, 5].map(() => runStep("answer", input, d));
    let finished = false;
    const all = Promise.all(calls).then(() => (finished = true));
    while (!finished) {
      waiting.shift()?.();
      await new Promise((r) => setTimeout(r, 0));
    }
    await all;
    expect(most).toBe(2);
  });

  it("stops at the daily cap, and starts again the next day", async () => {
    const api = fakeFetch(ok("{}"));
    vi.stubGlobal("fetch", api.fetch);
    let now = new Date("2026-12-11T22:00:00Z");
    const d = { ...deps().deps, gate: createAiGate({ maxParallel: 2, dailyCalls: 3, now: () => now }) };

    for (let i = 0; i < 3; i++) await runStep("answer", input, d);
    await expect(runStep("answer", input, d)).rejects.toThrow(AiCapError);
    expect(api.sent).toHaveLength(3);

    now = new Date("2026-12-12T00:00:01Z");
    await runStep("answer", input, d);
    expect(api.sent).toHaveLength(4);
  });

  it("a prompt that could pass 100,000 tokens is not sent", async () => {
    const api = fakeFetch(ok("{}"));
    vi.stubGlobal("fetch", api.fetch);
    // Every token is at least one byte, so a prompt under 90,000 bytes is under 100,000 tokens.
    const big = { ...input, user: "é".repeat(45_000) };
    await expect(runStep("answer", big, deps().deps)).rejects.toThrow(AiPromptTooLargeError);
    expect(api.sent).toHaveLength(0);
  });
});

describe("as the answer step's AI call", () => {
  const call = (d = deps().deps) => anthropicAnswerCall(d)({ system: "SYSTEM", user: "USER", signal: new AbortController().signal });

  it("returns the reply text and asks for the answer schema", async () => {
    const api = fakeFetch(ok('{"status":"off_topic"}'));
    vi.stubGlobal("fetch", api.fetch);
    await expect(call()).resolves.toBe('{"status":"off_topic"}');
    expect(api.sent[0].body.output_config).toEqual({ effort: "low", format: { type: "json_schema", schema: ANSWER_SCHEMA } });
  });

  it.each(["refusal", "max_tokens"])("a reply that stopped with %s is invalid output (a person gets it)", async (stop_reason) => {
    vi.stubGlobal("fetch", fakeFetch(ok('{"half', { stop_reason })).fetch);
    await expect(call()).rejects.toThrow(AiInvalidOutputError);
  });

  it("a reply with no text is invalid output", async () => {
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify(message("", { content: [] })), { status: 200, headers: { "content-type": "application/json" } }));
    await expect(call()).rejects.toThrow(AiInvalidOutputError);
  });

  it("a 429 is reported as a rate limit, and nothing that was typed is logged", async () => {
    vi.stubGlobal("fetch", fakeFetch(failing(429)).fetch);
    const error = await anthropicAnswerCall(deps().deps)({ system: "SYSTEM", user: MARKER, signal: new AbortController().signal }).catch((e) => e);
    expect(failureFacts(error)).toEqual({ type: "rate_limit", status: 429 });
    expect(logged.join("\n")).not.toContain("9q2x");
  });
});
