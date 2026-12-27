// Step 120 (break findings 43 and 44): /api/answer refuses a request that is too large and
// limits how many it takes. Numbers chosen by hand: the largest honest request is a
// 500-character question and two turns of 2 × 300 characters, far below 20,000 bytes.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../app/api/answer/route";
import { cookieValue } from "../lib/access";
import { callGroq } from "../lib/groq";

vi.mock("../lib/groq", () => ({ callGroq: vi.fn() }));
const fakeGroq = vi.mocked(callGroq);

const CODE = "invented-gate-code-for-limit-tests";

async function post(body: string, cookie = true) {
  const response = await POST(
    new Request("http://localhost/api/answer", {
      method: "POST",
      headers: { "content-type": "application/json", ...(cookie ? { cookie: `firstline_access=${cookieValue(CODE)}` } : {}) },
      body,
    }),
  );
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
}

// A hard rule: answered by code, no AI call.
const REFUND = JSON.stringify({ question: "I want a refund" });
/** Moves the clock on past any earlier requests of this file. */
let minute = 0;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(Date.UTC(2026, 11, 27, 10, (minute += 5))));
  vi.stubEnv("DEMO_ACCESS_CODE", CODE);
  vi.stubEnv("AI_ENABLED", "true");
  vi.stubEnv("AI_PROVIDER", "groq");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("size", () => {
  it("a request over 20,000 bytes is refused with 413 and never reaches the AI", async () => {
    const big = JSON.stringify({ question: "a".repeat(30_000) });
    expect(await post(big)).toEqual({ status: 413, body: { error: "request_too_large" } });
    expect(fakeGroq).not.toHaveBeenCalled();
  });

  it("the largest honest request is taken", async () => {
    const turn = { question: "ü".repeat(300), reply: "€".repeat(300), answered: true };
    const honest = JSON.stringify({ question: `I want a refund ${"é".repeat(480)}`, history: [turn, turn] });
    expect((await post(honest)).status).toBe(200);
  });

  it("501 characters are still the question's own refusal", async () => {
    expect((await post(JSON.stringify({ question: "a".repeat(501) }))).status).toBe(400);
  });
});

describe("number", () => {
  it("300 requests a minute are taken, the next is refused, and a minute later it works again", async () => {
    for (let i = 0; i < 300; i++) expect((await post(REFUND)).status).toBe(200);
    expect(await post(REFUND)).toEqual({ status: 429, body: { error: "too_many_requests" } });
    vi.advanceTimersByTime(60_001);
    expect((await post(REFUND)).status).toBe(200);
  });

  it("requests without the code don't count against the limit", async () => {
    for (let i = 0; i < 400; i++) expect((await post(REFUND, false)).status).toBe(401);
    expect((await post(REFUND)).status).toBe(200);
  });
});
