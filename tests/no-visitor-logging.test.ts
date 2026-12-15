import { inspect } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../app/api/answer/route";
import { cookieValue } from "../lib/access";
import { AiHttpError, AiInvalidOutputError } from "../lib/ai-errors";
import { callGroq } from "../lib/groq";
import { aiReplyJson } from "./ai-reply";

// Step 51 (1 Dec), CLAUDE.md rule: never log what a visitor types (the question
// or any part of the request body), on any path, including errors. The privacy
// page will say the host's logs don't contain the question; this keeps that true.
//
// The real /api/answer route with a fake AI (lib/groq is replaced), no network.
// Every console method is spied on; no call may contain the marker.

vi.mock("../lib/groq", () => ({ callGroq: vi.fn() }));
const fakeGroq = vi.mocked(callGroq);

const MARKER = "MARKER-7f3k";
const INVENTED_CODE = "invented-gate-code-for-log-tests";
const COOKIE = `firstline_access=${cookieValue(INVENTED_CODE)}`;

// Hand count: "PayPal" is only in A04, which has the whole sentence "PayPal is not accepted."
const PAYPAL = `${MARKER} do you accept PayPal`;
// Hand count: "refund" is a billing_dispute hard rule; no AI call.
const REFUND = `${MARKER} I want a refund`;

const aiReply = (fields: object) =>
  aiReplyJson({
    status: "answered",
    language: "en",
    answer: "No, PayPal is not accepted. You can pay by card or SEPA direct debit.",
    cited_ids: ["A04"],
    quote: "PayPal is not accepted.",
    handover_summary: "",
    unanswered: "",
    topic: "none",
    ...fields,
  });

async function postRaw(body: string, cookie: string | null = COOKIE) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (cookie) headers.cookie = cookie;
  const response = await POST(
    new Request("http://localhost/api/answer", { method: "POST", headers, body }),
  );
  return { status: response.status, json: await response.json() };
}
const post = (question: unknown) => postRaw(JSON.stringify({ question }));

// Every console method (log, info, warn, error, debug, trace, dir, table, ...).
const consoleCalls: { method: string; text: string }[] = [];
beforeEach(() => {
  consoleCalls.length = 0;
  vi.stubEnv("AI_ENABLED", "true");
  vi.stubEnv("DEMO_ACCESS_CODE", INVENTED_CODE);
  // These tests are about the answer step and its logging, with Groq replaced (Step 94: the
  // provider is pinned, so Claude's missing-key path and its log lines are not part of them).
  vi.stubEnv("AI_PROVIDER", "groq");
  for (const method of Object.keys(console) as (keyof Console)[]) {
    if (typeof console[method] !== "function") continue;
    vi.spyOn(console, method as "log").mockImplementation((...args: unknown[]) => {
      consoleCalls.push({
        method,
        text: args.map((a) => (typeof a === "string" ? a : inspect(a, { depth: null, showHidden: true }))).join(" "),
      });
    });
  }
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  fakeGroq.mockReset();
});

const expectMarkerNeverLogged = () => {
  for (const call of consoleCalls) expect(call.text, `console.${call.method}`).not.toContain(MARKER);
  expect(consoleCalls.map((c) => c.text).join("\n")).not.toContain("7f3k");
};

describe("never logs what a visitor types", () => {
  it("never logs what a visitor types: normal AI answer", async () => {
    fakeGroq.mockResolvedValue(aiReply({}));
    const { status, json } = await post(PAYPAL);
    expect(status).toBe(200);
    expect(json.outcome).toBe("answered");
    expect(json.cited_ids).toEqual(["A04"]);
    expectMarkerNeverLogged();
  });

  it("never logs what a visitor types: small talk answered by code", async () => {
    const { status, json } = await post("hello there");
    expect(fakeGroq).not.toHaveBeenCalled();
    expect(status).toBe(200);
    expect(json.outcome).toBe("smalltalk");
    expect(consoleCalls).toEqual([]);
  });

  it("never logs what a visitor types: hard-rule handover", async () => {
    const { status, json } = await post(REFUND);
    expect(fakeGroq).not.toHaveBeenCalled();
    expect(status).toBe(200);
    expect(json).toEqual({ outcome: "handover", reason: "billing_dispute", summary: REFUND });
    expectMarkerNeverLogged();
  });

  it("never logs what a visitor types: reply re-check handover (rule_in_reply)", async () => {
    // The question has no hard-rule word; the AI's answer does ("refund"), with a valid quote.
    fakeGroq.mockResolvedValue(
      aiReply({ answer: `No, PayPal is not accepted, and a refund is handled by the team. ${MARKER}` }),
    );
    const { status, json } = await post(PAYPAL);
    expect(fakeGroq).toHaveBeenCalledTimes(1);
    expect(status).toBe(200);
    expect(json).toEqual({ outcome: "handover", reason: "rule_in_reply", summary: PAYPAL });
    expectMarkerNeverLogged();
  });

  it("never logs what a visitor types: topic check handover (ai_topic)", async () => {
    // The question has no hard-rule word; the AI labels it security, with no summary.
    fakeGroq.mockResolvedValue(aiReply({ topic: "security" }));
    // Step 80: a security handover is urgent and carries A21's two steps.
    const urgent = {
      urgent: true,
      safety_steps: [
        'If you forgot your password, click "Forgot password" on the sign-in page.',
        "To turn on two-factor authentication, go to Settings → Security and connect an authenticator app.",
      ],
    };
    const { status, json } = await post(PAYPAL);
    expect(fakeGroq).toHaveBeenCalledTimes(1);
    expect(status).toBe(200);
    expect(json).toEqual({ outcome: "handover", reason: "ai_topic", summary: PAYPAL, ...urgent });
    expectMarkerNeverLogged();
  });

  it("never logs what a visitor types: topic check handover with the AI's own summary (ai_topic)", async () => {
    fakeGroq.mockResolvedValue(
      aiReply({ status: "needs_human", topic: "billing_dispute", handover_summary: `Customer wants money back. ${MARKER}` }),
    );
    const { json } = await post(PAYPAL);
    expect(json).toEqual({ outcome: "handover", reason: "ai_topic", summary: `Customer wants money back. ${MARKER}` });
    expectMarkerNeverLogged();
  });

  it("never logs what a visitor types: a short message (Did you mean)", async () => {
    const { json } = await post(`${MARKER} invoices`);
    expect(json).toMatchObject({ outcome: "clarify" });
    expect(fakeGroq).not.toHaveBeenCalled();
    expectMarkerNeverLogged();
  });

  it("never logs what a visitor types: the quote retry", async () => {
    fakeGroq.mockResolvedValue(aiReply({ answer: MARKER, cited_ids: ["A04"], quote: MARKER }));
    const { json } = await post(PAYPAL);
    expect(json).toMatchObject({ reason: "quote_not_found" });
    expect(fakeGroq).toHaveBeenCalledTimes(2);
    expectMarkerNeverLogged();
  });

  it("never logs what a visitor types: the retry call fails, which logs type and status only", async () => {
    fakeGroq
      .mockResolvedValueOnce(aiReply({ cited_ids: ["A04"], quote: MARKER }))
      .mockRejectedValueOnce(new AiHttpError(500));
    const { json } = await post(PAYPAL);
    expect(json).toMatchObject({ outcome: "unavailable" });
    expect(consoleCalls.length).toBe(1);
    expectMarkerNeverLogged();
  });

  // Step 84: the earlier turns are part of the request body too.
  const history = [{ question: `${MARKER} earlier question`, reply: `${MARKER} earlier reply`, answered: true }];

  it("never logs what a visitor types: a follow-up with history", async () => {
    fakeGroq.mockResolvedValue(aiReply({}));
    const { json } = await postRaw(JSON.stringify({ question: PAYPAL, history }));
    expect(json.outcome).toBe("answered");
    expect(fakeGroq.mock.calls[0][0].user).toContain(`${MARKER} earlier question`);
    expectMarkerNeverLogged();
  });

  it("never logs what a visitor types: history refused as invalid", async () => {
    const { status, json } = await postRaw(JSON.stringify({ question: PAYPAL, history: [...history, ...history, ...history] }));
    expect(status).toBe(400);
    expect(json.outcome).toBe("rejected");
    expect(consoleCalls).toEqual([]);
  });

  it("never logs what a visitor types: AI error on a follow-up", async () => {
    fakeGroq.mockRejectedValue(new Error(`provider said: ${MARKER}`));
    const { json } = await postRaw(JSON.stringify({ question: PAYPAL, history }));
    expect(json).toMatchObject({ outcome: "unavailable" });
    expect(consoleCalls.length).toBeGreaterThan(0);
    expectMarkerNeverLogged();
  });

  it("never logs what a visitor types: kill switch off (AI_ENABLED=false, paused)", async () => {
    vi.stubEnv("AI_ENABLED", "false");
    const { status, json } = await post(PAYPAL);
    expect(fakeGroq).not.toHaveBeenCalled();
    expect(status).toBe(200);
    expect(json).toEqual({ outcome: "paused", message: "Demo paused" });
    expectMarkerNeverLogged();
  });

  it("never logs what a visitor types: AI error (HTTP 500), which is logged", async () => {
    fakeGroq.mockRejectedValue(new AiHttpError(500));
    const { json } = await post(PAYPAL);
    expect(json).toEqual({ outcome: "unavailable", message: "Demo busy, try later" });
    expect(consoleCalls.length).toBeGreaterThan(0); // the spies really see the error log
    expectMarkerNeverLogged();
  });

  it("never logs what a visitor types: AI error whose message contains the question", async () => {
    fakeGroq.mockRejectedValue(new Error(`provider said: ${PAYPAL}`));
    const { json } = await post(PAYPAL);
    expect(json).toEqual({ outcome: "unavailable", message: "Demo busy, try later" });
    expect(consoleCalls.length).toBeGreaterThan(0);
    expectMarkerNeverLogged();
  });

  it("never logs what a visitor types: AI invalid output (json_validate_failed)", async () => {
    fakeGroq.mockRejectedValue(new AiInvalidOutputError());
    const { json } = await post(PAYPAL);
    expect(json).toEqual({ outcome: "handover", reason: "ai_invalid_output", summary: PAYPAL });
    expect(consoleCalls.length).toBeGreaterThan(0);
    expectMarkerNeverLogged();
  });

  it("never logs what a visitor types: AI reply that isn't JSON and repeats the question", async () => {
    fakeGroq.mockResolvedValue(`not json ${PAYPAL}`);
    const { json } = await post(PAYPAL);
    expect(json).toEqual({ outcome: "handover", reason: "ai_invalid_output", summary: PAYPAL });
    expectMarkerNeverLogged();
  });

  it("never logs what a visitor types: AI timeout", async () => {
    vi.useFakeTimers();
    fakeGroq.mockImplementation(() => new Promise<string>(() => {}));
    const pending = post(PAYPAL);
    await vi.advanceTimersByTimeAsync(15_000);
    const { json } = await pending;
    expect(json).toEqual({ outcome: "unavailable", message: "Demo busy, try later" });
    expect(consoleCalls.length).toBeGreaterThan(0);
    expectMarkerNeverLogged();
  });

  it("never logs what a visitor types: question too long (501 characters)", async () => {
    const long = `${MARKER} ${"a".repeat(501 - MARKER.length - 1)}`;
    expect(long).toHaveLength(501);
    const { status, json } = await post(long);
    expect(fakeGroq).not.toHaveBeenCalled();
    expect(status).toBe(400);
    expect(json.outcome).toBe("rejected");
    expectMarkerNeverLogged();
  });

  it("never logs what a visitor types: invalid input (not JSON, wrong type, wrong field)", async () => {
    const bodies = [
      `${MARKER} not json {`,
      JSON.stringify({ question: { text: PAYPAL } }),
      JSON.stringify({ question: [PAYPAL] }),
      JSON.stringify({ wrongField: PAYPAL }),
    ];
    for (const body of bodies) {
      const { status, json } = await postRaw(body);
      expect(status).toBe(400);
      expect(json.outcome).toBe("rejected");
    }
    expect(fakeGroq).not.toHaveBeenCalled();
    expectMarkerNeverLogged();
  });

  it("never logs what a visitor types: no access cookie (401)", async () => {
    const { status } = await postRaw(JSON.stringify({ question: PAYPAL }), null);
    expect(status).toBe(401);
    expect(fakeGroq).not.toHaveBeenCalled();
    expectMarkerNeverLogged();
  });
});
