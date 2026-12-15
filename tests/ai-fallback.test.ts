import { inspect } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../app/api/answer/route";
import { cookieValue } from "../lib/access";
import { withFallback } from "../lib/ai-provider";
import { AiHttpError, AiInvalidOutputError } from "../lib/ai-errors";
import { AiCapError, AiNotConfiguredError, AiQuestionLimitError } from "../lib/anthropic";
import { answerQuestion, type AiRequest, type CallAi } from "../lib/answer";
import { articles } from "../lib/help-centre";
import { callGroq } from "../lib/groq";
import { fakeFetch, failing, message, ok } from "./anthropic-fake";
import { aiReplyJson } from "./ai-reply";

// Step 94: Claude Sonnet 5.5 answers; Groq (today's model) is the backup when Claude does not
// answer. Everything here is fake: no network, no key, no real AI call.

vi.mock("../lib/groq", () => ({ callGroq: vi.fn() }));
const fakeGroq = vi.mocked(callGroq);

const MARKER = "MARKER-7q2k";
const INVENTED_CODE = "invented-gate-code-for-fallback-tests";
// Hand count: "PayPal" is only in A04, which has the whole sentence "PayPal is not accepted."
const QUESTION = `${MARKER} do you accept PayPal`;
const REPLY = aiReplyJson({
  status: "answered",
  language: "en",
  answer: "No, PayPal is not accepted.",
  cited_ids: ["A04"],
  quote: "PayPal is not accepted.",
  handover_summary: "",
  unanswered: "",
  topic: "none",
});

const logged: string[] = [];
beforeEach(() => {
  logged.length = 0;
  vi.stubEnv("AI_ENABLED", "true");
  vi.stubEnv("DEMO_ACCESS_CODE", INVENTED_CODE);
  vi.stubEnv("AI_PROVIDER", undefined);
  vi.stubEnv("ANTHROPIC_API_KEY", undefined);
  for (const method of ["log", "info", "warn", "error", "debug", "trace"] as const) {
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      logged.push(args.map((a) => (typeof a === "string" ? a : inspect(a, { depth: null }))).join(" "));
    });
  }
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  fakeGroq.mockReset();
});

const request = (signal: AbortSignal = new AbortController().signal): AiRequest => ({
  system: `S ${MARKER}`,
  user: `U ${MARKER}`,
  signal,
});

describe("withFallback: the backup is used only when Claude does not answer", () => {
  it("Claude answers: its text comes back and the backup is never called", async () => {
    const primary = vi.fn<CallAi>(async () => "from claude");
    const backup = vi.fn<CallAi>(async () => "from groq");
    expect(await withFallback(primary, backup)(request())).toBe("from claude");
    expect(backup).not.toHaveBeenCalled();
    expect(logged).toEqual([]);
  });

  it("Claude fails with a 500: the same question goes to the backup, and one line says why", async () => {
    const primary = vi.fn<CallAi>(async () => {
      throw new AiHttpError(500);
    });
    const backup = vi.fn<CallAi>(async () => "from groq");
    const asked = request();
    expect(await withFallback(primary, backup)(asked)).toBe("from groq");
    expect(backup).toHaveBeenCalledTimes(1);
    expect(backup.mock.calls[0][0]).toEqual(asked);
    expect(logged).toEqual(["ai_fallback from=anthropic to=groq reason=http_error:500"]);
  });

  // Each reason is worked out by hand from the error's kind; a line never holds any text of the error.
  it.each([
    ["a 429 that was still refused after the retries", new AiHttpError(429), "rate_limit:429"],
    ["a 529 (Anthropic overloaded)", new AiHttpError(529), "http_error:529"],
    ["a 401 (a wrong key)", new AiHttpError(401), "http_error:401"],
    ["no key set", new AiNotConfiguredError(), "not_configured"],
    ["the daily call limit used up", new AiCapError(200), "daily_limit"],
    ["the daily question limit used up", new AiQuestionLimitError(150), "daily_limit"],
    ["a timeout", Object.assign(new Error(`slow ${MARKER}`), { name: "TimeoutError" }), "timeout"],
    ["any other failure (no network)", new Error(`connection refused ${MARKER}`), "error"],
  ])("%s: the backup answers and the line gives the reason", async (_what, error, reason) => {
    const primary: CallAi = async () => {
      throw error;
    };
    const backup: CallAi = async () => "from groq";
    expect(await withFallback(primary, backup)(request())).toBe("from groq");
    expect(logged).toEqual([`ai_fallback from=anthropic to=groq reason=${reason}`]);
    expect(logged.join("\n")).not.toContain(MARKER);
  });

  it("Claude answered but the reply is unusable (a refusal or a cut-off reply): no backup, the answer step's own retry decides", async () => {
    const primary: CallAi = async () => {
      throw new AiInvalidOutputError();
    };
    const backup = vi.fn<CallAi>(async () => "from groq");
    await expect(withFallback(primary, backup)(request())).rejects.toBeInstanceOf(AiInvalidOutputError);
    expect(backup).not.toHaveBeenCalled();
    expect(logged).toEqual([]);
  });

  it("Claude gets only its share of the time; then the backup runs with the time that is left", async () => {
    const seen: AbortSignal[] = [];
    const primary: CallAi = ({ signal }) =>
      new Promise<string>((_resolve, reject) => {
        seen.push(signal);
        signal.addEventListener("abort", () => reject(signal.reason), { once: true });
      });
    const backup = vi.fn<CallAi>(async () => "from groq");
    const asked = request();
    expect(await withFallback(primary, backup, { primaryMs: 20 })(asked)).toBe("from groq");
    // Claude's own signal ended (20 ms); the signal the backup got is the caller's, still open.
    expect(seen[0].aborted).toBe(true);
    expect(seen[0]).not.toBe(asked.signal);
    expect(backup.mock.calls[0][0].signal).toBe(asked.signal);
    expect(asked.signal.aborted).toBe(false);
    expect(logged).toEqual(["ai_fallback from=anthropic to=groq reason=timeout"]);
  });

  it("the whole time is up (the caller cancelled): no backup is started", async () => {
    const controller = new AbortController();
    const primary: CallAi = ({ signal }) =>
      new Promise<string>((_resolve, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason), { once: true });
      });
    const backup = vi.fn<CallAi>(async () => "from groq");
    const pending = withFallback(primary, backup, { primaryMs: 10_000 })(request(controller.signal));
    controller.abort();
    await expect(pending).rejects.toBeDefined();
    expect(backup).not.toHaveBeenCalled();
    expect(logged).toEqual([]);
  });

  it("both fail: the backup's error is what the answer step sees", async () => {
    const primary: CallAi = async () => {
      throw new AiHttpError(500);
    };
    const backup: CallAi = async () => {
      throw new AiHttpError(503);
    };
    await expect(withFallback(primary, backup)(request())).rejects.toMatchObject({ status: 503 });
  });
});

describe("the answer step marks its second try", () => {
  const fakeAi = (...texts: string[]) => {
    let n = 0;
    return vi.fn<CallAi>(async () => texts[Math.min(n++, texts.length - 1)]);
  };
  const BAD_QUOTE = aiReplyJson({
    status: "answered",
    language: "en",
    answer: "No, PayPal is not accepted.",
    cited_ids: ["A04"],
    quote: "PayPal is welcome here.",
    handover_summary: "",
    unanswered: "",
    topic: "none",
  });

  it("the first call has no retry mark; the second, after a failed quote, has retry: true", async () => {
    const ai = fakeAi(BAD_QUOTE, REPLY);
    await answerQuestion("do you accept PayPal", { callAi: ai, articles, aiEnabled: "true" });
    const [first, second] = ai.mock.calls.map(([sent]) => sent);
    expect(first.retry).toBeUndefined();
    expect(second.retry).toBe(true);
    expect(ai).toHaveBeenCalledTimes(2);
  });

  it("a question that is answered at once makes one call, unmarked", async () => {
    const ai = fakeAi(REPLY);
    await answerQuestion("do you accept PayPal", { callAi: ai, articles, aiEnabled: "true" });
    expect(ai.mock.calls.map(([sent]) => sent.retry)).toEqual([undefined]);
  });
});

async function ask(question: string) {
  const response = await POST(
    new Request("http://localhost/api/answer", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: `firstline_access=${cookieValue(INVENTED_CODE)}` },
      body: JSON.stringify({ question }),
    }),
  );
  return (await response.json()) as { outcome: string; cited_ids?: string[]; reason?: string };
}

describe("/api/answer: Claude first, Groq as the backup", () => {
  it("with nothing set but the key, Claude Sonnet 5.5 answers and Groq is never asked", async () => {
    const api = fakeFetch(ok(REPLY));
    vi.stubGlobal("fetch", api.fetch);
    vi.stubEnv("ANTHROPIC_API_KEY", "fake-test-key-not-real");

    expect(await ask(QUESTION)).toMatchObject({ outcome: "answered", cited_ids: ["A04"] });
    expect(fakeGroq).not.toHaveBeenCalled();
    expect(api.sent).toHaveLength(1);
    expect(api.sent[0].url).toBe("https://api.anthropic.com/v1/messages");
    expect(api.sent[0].body.model).toBe("claude-sonnet-5-5");
    expect(logged.some((line) => line.startsWith("ai_call step=answer prompt=answer-v3 model=claude-sonnet-5-5 "))).toBe(true);
    expect(logged.join("\n")).not.toContain(MARKER);
  });

  it("AI_PROVIDER=groq is the one change back: Groq answers and Claude is never asked", async () => {
    const api = fakeFetch(ok(REPLY));
    vi.stubGlobal("fetch", api.fetch);
    vi.stubEnv("AI_PROVIDER", "groq");
    vi.stubEnv("ANTHROPIC_API_KEY", "fake-test-key-not-real");
    fakeGroq.mockResolvedValue(REPLY);

    expect(await ask(QUESTION)).toMatchObject({ outcome: "answered", cited_ids: ["A04"] });
    expect(fakeGroq).toHaveBeenCalledTimes(1);
    expect(api.sent).toHaveLength(0);
    expect(logged).toEqual([]);
  });

  it("Claude fails with a 500: Groq answers the same question, and the log says why without any text", async () => {
    const api = fakeFetch(failing(500));
    vi.stubGlobal("fetch", api.fetch);
    vi.stubEnv("ANTHROPIC_API_KEY", "fake-test-key-not-real");
    fakeGroq.mockResolvedValue(REPLY);

    expect(await ask(QUESTION)).toMatchObject({ outcome: "answered", cited_ids: ["A04"] });
    expect(api.sent).toHaveLength(1);
    expect(fakeGroq).toHaveBeenCalledTimes(1);
    expect(fakeGroq.mock.calls[0][0].user).toContain(MARKER);
    expect(logged).toContain("ai_fallback from=anthropic to=groq reason=http_error:500");
    expect(logged.join("\n")).not.toContain(MARKER);
  });

  it("no ANTHROPIC_API_KEY: Claude is never called, Groq answers, and the log has both the clear message and the fallback", async () => {
    const api = fakeFetch(ok(REPLY));
    vi.stubGlobal("fetch", api.fetch);
    fakeGroq.mockResolvedValue(REPLY);

    expect(await ask(QUESTION)).toMatchObject({ outcome: "answered", cited_ids: ["A04"] });
    expect(api.sent).toHaveLength(0);
    expect(fakeGroq).toHaveBeenCalledTimes(1);
    expect(logged).toContain("ai_not_configured ANTHROPIC_API_KEY is not set: the Anthropic AI steps are off");
    expect(logged).toContain("ai_fallback from=anthropic to=groq reason=not_configured");
  });

  it("Claude refuses twice: handed over as unusable output, and Groq is not asked (Claude did answer)", async () => {
    const refusal = () =>
      new Response(JSON.stringify(message("", { stop_reason: "refusal", content: [] })), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    const api = fakeFetch(refusal);
    vi.stubGlobal("fetch", api.fetch);
    vi.stubEnv("ANTHROPIC_API_KEY", "fake-test-key-not-real");

    expect(await ask(QUESTION)).toMatchObject({ outcome: "handover", reason: "ai_invalid_output" });
    expect(api.sent).toHaveLength(2);
    expect(fakeGroq).not.toHaveBeenCalled();
  });

  it("Claude and Groq both fail: the calm busy reply, and each failure is logged as a type and status only", async () => {
    const api = fakeFetch(failing(500));
    vi.stubGlobal("fetch", api.fetch);
    vi.stubEnv("ANTHROPIC_API_KEY", "fake-test-key-not-real");
    fakeGroq.mockRejectedValue(new AiHttpError(503));

    expect(await ask(QUESTION)).toMatchObject({ outcome: "unavailable" });
    expect(logged).toContain("ai_fallback from=anthropic to=groq reason=http_error:500");
    expect(logged.join("\n")).toContain("ai_call_failed { type: 'http_error', status: 503 }");
    expect(logged.join("\n")).not.toContain(MARKER);
  });

  it("a hard rule still reaches neither provider", async () => {
    const api = fakeFetch(ok(REPLY));
    vi.stubGlobal("fetch", api.fetch);
    vi.stubEnv("ANTHROPIC_API_KEY", "fake-test-key-not-real");

    expect(await ask("I want a refund")).toMatchObject({ outcome: "handover" });
    expect(api.sent).toHaveLength(0);
    expect(fakeGroq).not.toHaveBeenCalled();
  });
});
