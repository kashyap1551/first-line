import { inspect } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../app/api/answer/route";
import { cookieValue } from "../lib/access";
import { readProvider } from "../lib/ai-provider";
import { callGroq } from "../lib/groq";
import { E2E_SERVER_ENV } from "../e2e/env";
import { fakeFetch, ok } from "./anthropic-fake";
import { aiReplyJson } from "./ai-reply";

// Step 93: AI_PROVIDER picks who answers. The default stays the current provider.
// The real /api/answer route, with Groq replaced and a fake Claude API. No network.

vi.mock("../lib/groq", () => ({ callGroq: vi.fn() }));
const fakeGroq = vi.mocked(callGroq);

const INVENTED_CODE = "invented-gate-code-for-provider-tests";
const MARKER = "MARKER-3m8d";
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

async function ask(question: string) {
  const response = await POST(
    new Request("http://localhost/api/answer", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: `firstline_access=${cookieValue(INVENTED_CODE)}` },
      body: JSON.stringify({ question }),
    }),
  );
  return (await response.json()) as { outcome: string; cited_ids?: string[] };
}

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

describe("the AI_PROVIDER setting", () => {
  it("unset, empty or groq means the current provider", () => {
    for (const value of [undefined, "", "groq"]) expect(readProvider(value)).toBe("groq");
  });

  it("only the exact word anthropic switches", () => {
    expect(readProvider("anthropic")).toBe("anthropic");
  });

  it("anything else picks nothing", () => {
    for (const value of ["Anthropic", " anthropic", "claude", "openai", "true"]) expect(readProvider(value)).toBeNull();
  });
});

describe("/api/answer", () => {
  it("by default asks Groq and never Anthropic", async () => {
    const api = fakeFetch(ok(REPLY));
    vi.stubGlobal("fetch", api.fetch);
    vi.stubEnv("ANTHROPIC_API_KEY", "fake-test-key-not-real");
    fakeGroq.mockResolvedValue(REPLY);

    expect(await ask(QUESTION)).toMatchObject({ outcome: "answered", cited_ids: ["A04"] });
    expect(fakeGroq).toHaveBeenCalledTimes(1);
    expect(api.sent).toHaveLength(0);
  });

  it("with AI_PROVIDER=anthropic asks Claude and never Groq, under the same checks", async () => {
    const api = fakeFetch(ok(REPLY));
    vi.stubGlobal("fetch", api.fetch);
    vi.stubEnv("AI_PROVIDER", "anthropic");
    vi.stubEnv("ANTHROPIC_API_KEY", "fake-test-key-not-real");

    expect(await ask(QUESTION)).toMatchObject({ outcome: "answered", cited_ids: ["A04"] });
    expect(fakeGroq).not.toHaveBeenCalled();
    expect(api.sent[0].url).toBe("https://api.anthropic.com/v1/messages");
    expect(logged.join("\n")).not.toContain("3m8d");
  });

  it("a hard rule still never reaches Claude", async () => {
    const api = fakeFetch(ok(REPLY));
    vi.stubGlobal("fetch", api.fetch);
    vi.stubEnv("AI_PROVIDER", "anthropic");
    vi.stubEnv("ANTHROPIC_API_KEY", "fake-test-key-not-real");

    expect(await ask("I want a refund")).toMatchObject({ outcome: "handover" });
    expect(api.sent).toHaveLength(0);
  });

  it("without ANTHROPIC_API_KEY fails closed: no call, a calm reply and a clear log line", async () => {
    const api = fakeFetch(ok(REPLY));
    vi.stubGlobal("fetch", api.fetch);
    vi.stubEnv("AI_PROVIDER", "anthropic");

    expect(await ask(QUESTION)).toMatchObject({ outcome: "unavailable" });
    expect(api.sent).toHaveLength(0);
    expect(fakeGroq).not.toHaveBeenCalled();
    expect(logged).toContain("ai_not_configured ANTHROPIC_API_KEY is not set: the Anthropic AI steps are off");
    expect(logged.join("\n")).not.toContain("3m8d");
  });

  it("an unknown AI_PROVIDER fails closed too", async () => {
    const api = fakeFetch(ok(REPLY));
    vi.stubGlobal("fetch", api.fetch);
    vi.stubEnv("AI_PROVIDER", "claude");

    expect(await ask(QUESTION)).toMatchObject({ outcome: "unavailable" });
    expect(api.sent).toHaveLength(0);
    expect(fakeGroq).not.toHaveBeenCalled();
    expect(logged).toContain("ai_not_configured AI_PROVIDER must be groq or anthropic: the AI is off");
  });
});

describe("tests never reach a paid service", () => {
  it("a test that forgets to fake the network fails", async () => {
    await expect(fetch("https://api.anthropic.com/v1/messages")).rejects.toThrow("No network in tests");
  });

  it("the browser tests' server pins the provider and uses a fake Claude key", () => {
    expect(E2E_SERVER_ENV).toMatchObject({ AI_PROVIDER: "groq", ANTHROPIC_API_KEY: "fake-e2e-key-not-real" });
  });
});
