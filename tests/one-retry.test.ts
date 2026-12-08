import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AiHttpError, AiInvalidOutputError, groqError } from "../lib/ai-errors";
import { answerQuestion, type AnswerDeps, type CallAi } from "../lib/answer";
import { buildReport, renderMarkdown, type CallFacts, type RunMeta } from "../lib/eval-report";
import type { EvalCase } from "../lib/eval-score";
import { articles } from "../lib/help-centre";
import { PROMPT } from "../lib/prompt";
import { EVAL_WAIT_MS, runCases, summaryLines } from "../scripts/eval-runner";
import { aiReplyJson } from "./ai-reply";

// Step 86d (owner decision 8 Dec): when Groq refuses a reply (json_validate_failed),
// the same request is sent once more. A question gets at most ONE retry of either
// kind, refused reply or failed quote: whichever comes first uses it.
// Every AI here is a fake: no request leaves this machine.

// C06's question and a sentence copied by hand from A06, one of the articles it is given.
const QUESTION = "I want to stop my subscription";
const QUOTE =
  "You keep your paid features until the end of the current billing period, and then your account moves to the Free plan.";

const aiJson = (changes: Record<string, unknown> = {}) =>
  aiReplyJson({
    status: "answered",
    language: "en",
    answer: "Go to Settings → Billing → Cancel plan.",
    cited_ids: ["A06"],
    quote: QUOTE,
    handover_summary: "",
    topic: "none",
    unanswered: "",
    ...changes,
  });
const GOOD = aiJson();
const BAD = aiJson({ quote: "You keep your paid features" });
const REFUSED = () => groqError(400, { error: { code: "json_validate_failed" } });
const LOG_LINE = ["ai_call_failed", { type: "invalid_output", status: 400 }];

const answered = {
  outcome: "answered",
  answer: "Go to Settings → Billing → Cancel plan.",
  cited_ids: ["A06"],
  quotes: [{ article_id: "A06", quote: QUOTE }],
};
const handover = (reason: string) => ({ outcome: "handover", reason, summary: QUESTION });

/** A fake AI that gives these replies in turn; a call beyond them would be answered well. */
const fakeAi = (...replies: (string | Error)[]) => {
  let n = 0;
  return vi.fn<CallAi>(async () => {
    const next = replies[n++] ?? GOOD;
    if (next instanceof Error) throw next;
    return next;
  });
};
const ask = (callAi: CallAi, extra: Partial<AnswerDeps> = {}) =>
  answerQuestion(QUESTION, { callAi, articles, aiEnabled: "true", ...extra });

const logged: unknown[][] = [];
beforeEach(() => {
  logged.length = 0;
  for (const name of ["log", "info", "warn", "error", "debug"] as const) {
    vi.spyOn(console, name).mockImplementation((...args: unknown[]) => void logged.push(args));
  }
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("one retry per question, of either kind", () => {
  it("refused then answered: answered, 2 calls", async () => {
    const ai = fakeAi(REFUSED());
    expect(await ask(ai)).toStrictEqual(answered);
    expect(ai).toHaveBeenCalledTimes(2);
  });

  it("after a refused reply the very same request is sent again", async () => {
    const ai = fakeAi(REFUSED());
    await ask(ai);
    const [first, second] = ai.mock.calls.map(([request]) => request);
    expect(first.system).toBe(PROMPT);
    expect(second.system).toBe(PROMPT);
    expect(second.user).toBe(first.user);
  });

  it("refused twice: handover ai_invalid_output, 2 calls, no third", async () => {
    const ai = fakeAi(REFUSED(), REFUSED());
    expect(await ask(ai)).toEqual(handover("ai_invalid_output"));
    expect(ai).toHaveBeenCalledTimes(2);
  });

  it("refused then a bad quote: handover quote_not_found, no third call", async () => {
    const ai = fakeAi(REFUSED(), BAD);
    expect(await ask(ai)).toEqual(handover("quote_not_found"));
    expect(ai).toHaveBeenCalledTimes(2);
  });

  it("a bad quote then refused: handover ai_invalid_output, no third call", async () => {
    const ai = fakeAi(BAD, REFUSED());
    expect(await ask(ai)).toEqual(handover("ai_invalid_output"));
    expect(ai).toHaveBeenCalledTimes(2);
  });

  it("a bad quote then a good one: answered, 2 calls, as before", async () => {
    const ai = fakeAi(BAD);
    expect(await ask(ai)).toStrictEqual(answered);
    expect(ai).toHaveBeenCalledTimes(2);
  });

  it("refused then rate limited: unavailable, as a 429 is, and no third call", async () => {
    const ai = fakeAi(REFUSED(), new AiHttpError(429));
    expect(await ask(ai)).toMatchObject({ outcome: "unavailable" });
    expect(ai).toHaveBeenCalledTimes(2);
  });

  it("only Groq's refusal is retried: another 400 is not", async () => {
    const ai = fakeAi(groqError(400, { error: { code: "invalid_request_error" } }));
    expect(await ask(ai)).toMatchObject({ outcome: "unavailable" });
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it("the eval is told which kind of retry it is, before the second call", async () => {
    const order: string[] = [];
    const note = (callAi: CallAi): CallAi => (request) => {
      order.push("call");
      return callAi(request);
    };
    const beforeRetry = async (kind: string) => void order.push(kind);
    await ask(note(fakeAi(REFUSED())), { beforeRetry });
    await ask(note(fakeAi(BAD)), { beforeRetry });
    expect(order).toEqual(["call", "refused", "call", "call", "quote", "call"]);
  });

  it("logs nothing new: one line per refused call, type and status only", async () => {
    await ask(fakeAi(REFUSED()));
    expect(logged).toEqual([LOG_LINE]);
    logged.length = 0;
    await ask(fakeAi(REFUSED(), REFUSED()));
    expect(logged).toEqual([LOG_LINE, LOG_LINE]);
    logged.length = 0;
    await ask(fakeAi(BAD));
    expect(logged).toEqual([]);
  });
});

// ---------------------------------------------------------------- the eval's record

const allCases: EvalCase[] = JSON.parse(readFileSync(new URL("../evals/cases.json", import.meta.url), "utf8")).cases;
const pick = (...ids: string[]) => ids.map((id) => allCases.find((c) => c.id === id)!);
const [{ question: C03 }, { question: C06 }] = pick("C03", "C06");

const REPLIES: Record<string, string> = {
  // A04 and A06 sentences, copied by hand.
  [C03]: aiJson({ answer: "No, PayPal is not accepted.", cited_ids: ["A04"], quote: "PayPal is not accepted." }),
  [C06]: aiJson({ cited_ids: ["A06"], quote: "Go to Settings → Billing → Cancel plan." }),
};

type Step = "ok" | "refused" | "bad-quote" | "no-reply";

/** A fake AI that follows a plan per question, and records facts like the real fetch wrapper. */
function plannedAi(plan: Record<string, Step[]>) {
  let facts: CallFacts[] = [];
  const left = Object.fromEntries(Object.entries(plan).map(([q, steps]) => [q, [...steps]]));
  const callAi: CallAi = async ({ user }) => {
    const question = /<question>\n([\s\S]*?)\n<\/question>/.exec(user)![1];
    const step = left[question]?.shift() ?? "ok";
    if (step === "no-reply") throw new TypeError("fetch failed"); // no HTTP reply: no facts
    if (step === "refused") {
      facts.push({ httpStatus: 400, errorCode: "json_validate_failed" });
      throw new AiInvalidOutputError();
    }
    facts.push({ httpStatus: 200, finishReason: "stop", promptTokens: 900, completionTokens: 80 });
    return step === "bad-quote" ? aiJson({ cited_ids: ["A06"], quote: "Go to Settings" }) : REPLIES[question];
  };
  return { callAi, takeFacts: () => [facts, (facts = [])][0] };
}

const META: RunMeta = {
  date: "2026-12-08",
  startedAt: "2026-12-08T12:00:00.000Z",
  label: "v3-practice",
  commit: "abc1234",
  dirty: false,
  model: "openai/gpt-oss-120b",
  fingerprint: "0".repeat(64),
  casesFile: "evals/cases.json",
  caseCount: 2,
};

async function run(plan: Record<string, Step[]>, cases = pick("C03", "C06"), maxCalls?: number) {
  const ai = plannedAi(plan);
  const sleep = vi.fn(async (ms: number) => void ms);
  const { runs, stop } = await runCases({
    cases,
    articles,
    callAi: ai.callAi,
    takeFacts: ai.takeFacts,
    aiEnabled: "true",
    sleep,
    waitMs: EVAL_WAIT_MS,
    log: () => {},
    maxCalls,
  });
  const report = buildReport({ ...META, caseCount: cases.length }, cases, runs, stop, PROMPT, articles);
  return { stop, report, sleep, md: renderMarkdown(report), summary: summaryLines(report, 1) };
}

describe("the eval records each retry and its kind", () => {
  const BOTH: Record<string, Step[]> = { [C03]: ["refused"], [C06]: ["bad-quote"] };

  it("counts every call and waits before each retry", async () => {
    const { report, sleep } = await run(BOTH);
    // 2 questions, each with one retry = 4 calls; one 30 s wait before each call.
    expect(report.usage.aiCalls).toBe(4);
    expect(sleep.mock.calls).toEqual([[30_000], [30_000], [30_000], [30_000]]);
  });

  it("keeps the kind per case", async () => {
    const { report } = await run(BOTH);
    expect(report.rows.map((r) => [r.id, r.outcome, r.answerRetries])).toEqual([
      ["C03", "answered", ["refused"]],
      ["C06", "answered", ["quote"]],
    ]);
  });

  it("shows the counts in the report and in the console summary", async () => {
    const { md, summary } = await run(BOTH);
    expect(md).toContain("\n- Retries inside a question: refused 1 (C03), quote 1 (C06)\n");
    expect(summary).toContain("  Retries inside a question: refused 1 (C03), quote 1 (C06)");
    // The quote table does not call a reply that needed a second try "first time".
    expect(md).toContain("| C03 | passed, after a refused reply | no | – |");
    expect(md).toContain("| C06 | passed after the retry | no | – |");
  });

  it("says 0 and 0 in the report when nothing was retried, and nothing in the console", async () => {
    const { md, summary, report } = await run({});
    expect(md).toContain("\n- Retries inside a question: refused 0, quote 0\n");
    expect(summary.join("\n")).not.toContain("Retries inside a question");
    expect(report.rows.every((r) => r.answerRetries === undefined)).toBe(true);
  });

  it("a question refused twice is one retry, and is handed over", async () => {
    const { report } = await run({ [C03]: ["refused", "refused"] }, pick("C03"));
    expect(report.rows[0]).toMatchObject({ reason: "ai_invalid_output", answerRetries: ["refused"] });
    expect(report.usage).toMatchObject({ aiCalls: 2, jsonValidateFailed: 2 });
  });

  it("a retry over the call limit is not sent, not waited for and not recorded", async () => {
    const { stop, report, sleep } = await run({ [C03]: ["refused"] }, pick("C03"), 1);
    expect(stop).toEqual({ id: "C03", why: "call limit of 1 AI calls reached" });
    expect(report.usage.aiCalls).toBe(1);
    expect(sleep).toHaveBeenCalledTimes(1);
    expect(report.rows[0].answerRetries).toBeUndefined();
  });

  it("keeps the kind when the eval has to ask the question again after no reply", async () => {
    const { report } = await run({ [C03]: ["refused", "no-reply"] }, pick("C03"));
    expect(report.rows[0]).toMatchObject({ outcome: "answered", answerRetries: ["refused"] });
    expect(report.usage.aiCalls).toBe(3);
  });
});
