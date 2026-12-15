import { inspect } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LIMITS } from "../lib/ai-config";
import { makeAnswerCall } from "../lib/ai-provider";
import { AiQuestionLimitError, createAiGate, createQuestionLimit, limitQuestions } from "../lib/anthropic";
import { answerQuestion, type CallAi } from "../lib/answer";
import { articles } from "../lib/help-centre";
import { fakeFetch, ok } from "./anthropic-fake";
import { aiReplyJson } from "./ai-reply";

// Step 94, the spend guard: a daily limit of AI questions in code. A question is a message that
// reaches the AI; its second try is part of it. Over the limit, Claude is not asked and the backup
// (Groq, free) answers. Everything here is fake: no network, no key, no real AI call.

const MARKER = "MARKER-5h9w";
const GOOD = aiReplyJson({
  status: "answered",
  language: "en",
  answer: "No, PayPal is not accepted.",
  cited_ids: ["A04"],
  quote: "PayPal is not accepted.",
  handover_summary: "",
  unanswered: "",
  topic: "none",
});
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
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the limit's numbers", () => {
  it("150 questions and 200 calls a day for one server instance", () => {
    expect(LIMITS.dailyQuestions).toBe(150);
    expect(LIMITS.dailyCalls).toBe(200);
  });
});

describe("createQuestionLimit", () => {
  const at = (iso: string) => () => new Date(iso);

  it("lets 3 questions through and stops the 4th, with a message that has no text of a question", () => {
    const limit = createQuestionLimit({ dailyQuestions: 3, now: at("2026-12-15T10:00:00Z") });
    limit.begin();
    limit.begin();
    limit.begin();
    expect(limit.used).toBe(3);
    expect(() => limit.begin()).toThrow(AiQuestionLimitError);
    expect(() => limit.begin()).toThrow("The daily limit of 3 AI questions is used up");
    expect(limit.used).toBe(3);
  });

  it("a second try is not a new question: it is let through while the limit is not used up, and never counted", () => {
    const limit = createQuestionLimit({ dailyQuestions: 3, now: at("2026-12-15T10:00:00Z") });
    limit.begin(); // question 1
    limit.again(); // its second try
    limit.again();
    expect(limit.used).toBe(1);
    limit.begin(); // question 2
    limit.begin(); // question 3
    expect(limit.used).toBe(3);
    // The day's last question's own second try is not let through either: the limit is used up.
    expect(() => limit.again()).toThrow(AiQuestionLimitError);
    expect(limit.used).toBe(3);
  });

  it("starts again at 0 on the next UTC day", () => {
    let clock = new Date("2026-12-15T23:59:59Z");
    const limit = createQuestionLimit({ dailyQuestions: 2, now: () => clock });
    limit.begin();
    limit.begin();
    expect(() => limit.begin()).toThrow(AiQuestionLimitError);
    clock = new Date("2026-12-16T00:00:01Z");
    expect(limit.used).toBe(0);
    limit.begin();
    expect(limit.used).toBe(1);
  });
});

describe("limitQuestions: the first try is counted, the second is not", () => {
  it("calls Claude while the limit allows, marks the question by the request's retry flag, and never calls it over the limit", async () => {
    const claude = vi.fn<CallAi>(async () => "from claude");
    const limit = createQuestionLimit({ dailyQuestions: 1, now: () => new Date("2026-12-15T10:00:00Z") });
    const call = limitQuestions(claude, limit);
    const signal = new AbortController().signal;

    expect(await call({ system: "s", user: "u", signal })).toBe("from claude");
    expect(limit.used).toBe(1);
    // The limit is now used up: neither a new question nor a second try reaches Claude.
    await expect(call({ system: "s", user: "u2", signal })).rejects.toBeInstanceOf(AiQuestionLimitError);
    await expect(call({ system: "s", user: "u", signal, retry: true })).rejects.toBeInstanceOf(AiQuestionLimitError);
    expect(claude).toHaveBeenCalledTimes(1);
  });
});

describe("the whole answer step, with a limit of 2 questions", () => {
  const groq = vi.fn<CallAi>(async () => GOOD);
  const build = () =>
    makeAnswerCall({
      getKey: () => "fake-test-key-not-real",
      gate: createAiGate({ maxParallel: 2, dailyCalls: 100, now: () => new Date("2026-12-15T10:00:00Z") }),
      limit: createQuestionLimit({ dailyQuestions: 2, now: () => new Date("2026-12-15T10:00:00Z") }),
      backup: groq,
    });
  const ask = (callAi: CallAi) => answerQuestion(`${MARKER} do you accept PayPal`, { callAi, articles, aiEnabled: "true" });

  beforeEach(() => groq.mockClear());

  it("questions 1 and 2 go to Claude; question 3 goes to Groq, with one log line saying why", async () => {
    const api = fakeFetch(ok(GOOD));
    vi.stubGlobal("fetch", api.fetch);
    const call = build();

    expect(await ask(call)).toMatchObject({ outcome: "answered" });
    expect(await ask(call)).toMatchObject({ outcome: "answered" });
    expect(api.sent).toHaveLength(2);
    expect(groq).not.toHaveBeenCalled();

    expect(await ask(call)).toMatchObject({ outcome: "answered", cited_ids: ["A04"] });
    expect(api.sent).toHaveLength(2); // Claude was not asked again
    expect(groq).toHaveBeenCalledTimes(1);
    expect(logged).toContain("ai_fallback from=anthropic to=groq reason=daily_limit");
    expect(logged.join("\n")).not.toContain(MARKER);
  });

  it("a question whose quote fails and is asked again counts once: 2 Claude calls, 1 question", async () => {
    const api = fakeFetch(ok(BAD_QUOTE), ok(GOOD), ok(GOOD), ok(GOOD));
    vi.stubGlobal("fetch", api.fetch);
    const call = build();

    expect(await ask(call)).toMatchObject({ outcome: "answered" }); // question 1: 2 calls
    expect(api.sent).toHaveLength(2);
    expect(await ask(call)).toMatchObject({ outcome: "answered" }); // question 2: 1 call
    expect(api.sent).toHaveLength(3);
    expect(groq).not.toHaveBeenCalled();

    expect(await ask(call)).toMatchObject({ outcome: "answered" }); // question 3: over the limit
    expect(api.sent).toHaveLength(3);
    expect(groq).toHaveBeenCalledTimes(1);
  });

  it("questions that never reach the AI are not counted: hard rules, small talk, Did you mean, empty", async () => {
    const api = fakeFetch(ok(GOOD));
    vi.stubGlobal("fetch", api.fetch);
    const call = build();
    for (const question of ["I want a refund", "thanks", "invoice", "   "]) {
      await answerQuestion(question, { callAi: call, articles, aiEnabled: "true" });
    }
    expect(api.sent).toHaveLength(0);
    // Both questions of the limit are still there.
    expect(await ask(call)).toMatchObject({ outcome: "answered" });
    expect(await ask(call)).toMatchObject({ outcome: "answered" });
    expect(api.sent).toHaveLength(2);
    expect(groq).not.toHaveBeenCalled();
  });

});
