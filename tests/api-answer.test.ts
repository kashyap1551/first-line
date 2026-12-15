import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { POST } from "../app/api/answer/route";
import { cookieValue } from "../lib/access";
import { callGroq } from "../lib/groq";
import { aiReplyJson } from "./ai-reply";

// The real /api/answer route with a fake AI (lib/groq is replaced), no network.
// It proves that the eval-only check-failure details never reach the browser
// and that nothing is logged for a failed quote or source check.

vi.mock("../lib/groq", () => ({ callGroq: vi.fn() }));
const fakeGroq = vi.mocked(callGroq);

const cases: { id: string; question: string }[] = JSON.parse(
  readFileSync(new URL("../evals/cases.json", import.meta.url), "utf8"),
).cases;
// C06 "I want to stop my subscription": A06, A04, A05, A09, A11 are given to the AI (hand count in answer.test.ts).
const C06 = cases.find((c) => c.id === "C06")!.question;

// A piece of an A06 sentence, with a line break and a curly quote: fails the quote check.
const FRAGMENT = "your account moves to the\n“Free plan”.";

const aiReply = (fields: object) =>
  aiReplyJson({
    status: "answered",
    language: "en",
    answer: "Go to Settings → Billing → Cancel plan.",
    cited_ids: ["A06"],
    quote: FRAGMENT,
    handover_summary: "",
    unanswered: "",
    topic: "none",
    ...fields,
  });

// These requests pass the access gate (Step 37) with an invented code; the gate
// itself is tested in tests/access-gate.test.tsx.
const INVENTED_CODE = "invented-gate-code-for-api-tests";

async function post(question: string) {
  const response = await POST(
    new Request("http://localhost/api/answer", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: `firstline_access=${cookieValue(INVENTED_CODE)}` },
      body: JSON.stringify({ question }),
    }),
  );
  return { status: response.status, text: await response.text() };
}

let errorLog: MockInstance<typeof console.error>;
let infoLogs: MockInstance[];
beforeEach(() => {
  vi.stubEnv("AI_ENABLED", "true");
  vi.stubEnv("DEMO_ACCESS_CODE", INVENTED_CODE);
  // These tests are about the answer step and its logging, with Groq replaced (Step 94: the
  // provider is pinned, so Claude's missing-key path and its log lines are not part of them).
  vi.stubEnv("AI_PROVIDER", "groq");
  errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
  infoLogs = (["log", "info", "warn", "debug"] as const).map((m) =>
    vi.spyOn(console, m).mockImplementation(() => {}),
  );
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  fakeGroq.mockReset();
});

describe("/api/answer never sends the check-failure details", () => {
  it("API: a quote failure sends only outcome, reason and summary", async () => {
    fakeGroq.mockResolvedValue(aiReply({}));
    const { status, text } = await post(C06);
    expect(fakeGroq).toHaveBeenCalledTimes(2); // one retry (Step 83)
    expect(status).toBe(200);
    expect(JSON.parse(text)).toEqual({ outcome: "handover", reason: "quote_not_found", summary: C06 });
    expect(Object.keys(JSON.parse(text)).sort()).toEqual(["outcome", "reason", "summary"]);
    for (const hidden of ["Free plan", "cited_ids", "given_ids", "quote\"", "quotes\"", "A06", "A04", "A05", "A09", "A11"]) {
      expect(text).not.toContain(hidden);
    }
  });

  it("API: a source failure sends only outcome, reason and summary", async () => {
    fakeGroq.mockResolvedValue(aiReply({ cited_ids: ["A22"] }));
    const { status, text } = await post(C06);
    expect(fakeGroq).toHaveBeenCalledTimes(1);
    expect(status).toBe(200);
    expect(JSON.parse(text)).toEqual({ outcome: "handover", reason: "no_valid_source", summary: C06 });
    expect(Object.keys(JSON.parse(text)).sort()).toEqual(["outcome", "reason", "summary"]);
    for (const hidden of ["Free plan", "cited_ids", "given_ids", "A22", "A06"]) {
      expect(text).not.toContain(hidden);
    }
  });

  it("API: nothing is logged for a failed quote or source check", async () => {
    fakeGroq.mockResolvedValueOnce(aiReply({}));
    fakeGroq.mockResolvedValueOnce(aiReply({ cited_ids: ["A22"] }));
    await post(C06);
    await post(C06);
    expect(errorLog).not.toHaveBeenCalled();
    for (const spy of infoLogs) expect(spy).not.toHaveBeenCalled();
  });

  it("API: a good answer sends the answer, cited ids and the quote of each", async () => {
    const quote =
      "You keep your paid features until the end of the current billing period, and then your account moves to the Free plan.";
    fakeGroq.mockResolvedValue(aiReply({ quote }));
    const { text } = await post(C06);
    expect(JSON.parse(text)).toEqual({
      outcome: "answered",
      answer: "Go to Settings → Billing → Cancel plan.",
      cited_ids: ["A06"],
      quotes: [{ article_id: "A06", quote }],
    });
  });
});

// Version 2, phase 2 (Step 70): which topic the AI chose is never sent to the
// browser; the API sends only outcome, reason and summary, as before.
describe("/api/answer never sends the AI's topic", () => {
  const GOOD_QUOTE =
    "You keep your paid features until the end of the current billing period, and then your account moves to the Free plan.";

  it.each([
    "billing_dispute",
    "asked_for_human",
    "privacy_request",
    "legal_complaint",
  ])("API: a reply with topic %s sends only outcome, reason ai_topic and summary", async (topic) => {
    fakeGroq.mockResolvedValue(aiReply({ topic, quote: GOOD_QUOTE, handover_summary: "Customer needs the team." }));
    const { status, text } = await post(C06);
    expect(status).toBe(200);
    expect(JSON.parse(text)).toEqual({ outcome: "handover", reason: "ai_topic", summary: "Customer needs the team." });
    expect(Object.keys(JSON.parse(text)).sort()).toEqual(["outcome", "reason", "summary"]);
    expect(text).not.toContain(topic);
    expect(text).not.toContain('"topic"');
  });

  // Step 80: these two are urgent, so the browser gets that (and A21's steps), never the topic's name.
  it.each([
    ["security", ["outcome", "reason", "safety_steps", "summary", "urgent"]],
    ["account_recovery", ["outcome", "reason", "summary", "urgent"]],
  ])("API: a reply with topic %s adds urgent, and still never the topic", async (topic, keys) => {
    fakeGroq.mockResolvedValue(aiReply({ topic, quote: GOOD_QUOTE, handover_summary: "Customer needs the team." }));
    const { status, text } = await post(C06);
    expect(status).toBe(200);
    expect(JSON.parse(text)).toMatchObject({ outcome: "handover", reason: "ai_topic", urgent: true });
    expect(Object.keys(JSON.parse(text)).sort()).toEqual(keys);
    expect(text).not.toContain(topic);
    expect(text).not.toContain('"topic"');
  });

  it("API: a good answer (topic none) sends no topic field", async () => {
    fakeGroq.mockResolvedValue(aiReply({ quote: GOOD_QUOTE }));
    const { text } = await post(C06);
    expect(Object.keys(JSON.parse(text)).sort()).toEqual(["answer", "cited_ids", "outcome", "quotes"]);
    expect(text).not.toContain("topic");
    expect(text).not.toContain("none");
  });

  it("API: nothing is logged for an ai_topic handover", async () => {
    fakeGroq.mockResolvedValue(aiReply({ topic: "security", quote: GOOD_QUOTE }));
    await post(C06);
    expect(errorLog).not.toHaveBeenCalled();
    for (const spy of infoLogs) expect(spy).not.toHaveBeenCalled();
  });
});

describe("/api/answer on a timeout (Step 15: eval-only change)", () => {
  it("API: a timeout sends the same unavailable message, with no extra field", async () => {
    vi.useFakeTimers();
    try {
      fakeGroq.mockImplementation(() => new Promise<string>(() => {}));
      const pending = post(C06);
      await vi.advanceTimersByTimeAsync(15_000);
      const { status, text } = await pending;
      expect(status).toBe(200);
      expect(JSON.parse(text)).toEqual({ outcome: "unavailable", message: "Demo busy, try later" });
      expect(Object.keys(JSON.parse(text)).sort()).toEqual(["message", "outcome"]);
      expect(text).not.toContain("timed");
      expect(errorLog.mock.calls).toEqual([["ai_call_failed", { type: "timeout" }]]);
    } finally {
      vi.useRealTimers();
    }
  });
});

// Step 83: a title picked from "Did you mean" is sent with from_title.
describe("/api/answer and a picked title", () => {
  const send = async (body: object) => {
    const response = await POST(
      new Request("http://localhost/api/answer", {
        method: "POST",
        headers: { "content-type": "application/json", cookie: `firstline_access=${cookieValue(INVENTED_CODE)}` },
        body: JSON.stringify(body),
      }),
    );
    return response.json();
  };
  const GOOD_NUMBERING = "Tallyfox numbers invoices automatically in order."; // A08

  it("is a normal question: the AI is asked", async () => {
    fakeGroq.mockResolvedValue(aiReply({ status: "needs_human" }));
    expect(await send({ question: "Invoice numbering", from_title: true })).toMatchObject({ reason: "ai_unsure" });
    expect(fakeGroq).toHaveBeenCalledTimes(1);
  });

  it.each([{}, { from_title: "true" }, { from_title: false }])("without the mark (%j) it is Did you mean", async (extra) => {
    expect(await send({ question: "Invoice numbering", ...extra })).toMatchObject({ outcome: "clarify" });
    expect(fakeGroq).not.toHaveBeenCalled();
  });

  it("a half answer reaches the browser with the offer and the uncovered part", async () => {
    fakeGroq.mockResolvedValue(aiReply({ cited_ids: ["A08"], quote: GOOD_NUMBERING, unanswered: "Something else." }));
    expect(await send({ question: "Invoice numbering", from_title: true })).toMatchObject({
      outcome: "answered",
      offer_person: true,
      unanswered: "Something else.",
    });
  });
});
