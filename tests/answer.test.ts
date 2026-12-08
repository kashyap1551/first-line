import { readFileSync } from "node:fs";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from "vitest";
import { AiInvalidOutputError, groqError } from "../lib/ai-errors";
import { answerQuestion, type AnswerDeps, type CallAi } from "../lib/answer";
import { articles } from "../lib/help-centre";
import { PROMPT } from "../lib/prompt";
import { aiReplyJson } from "./ai-reply";

// Every AI here is a fake. Nothing in this file touches the network.

const cases: { id: string; question: string }[] = JSON.parse(
  readFileSync(new URL("../evals/cases.json", import.meta.url), "utf8"),
).cases;
const question = (id: string) => cases.find((c) => c.id === id)!.question;

// Hand count for C06 "I want to stop my subscription" ("stop" counts as
// "cancel"): A06 = 5, A04 = 2, A05 = 2, then A09, A11 and A22 = 1 each. The AI
// gets the top 5 (ties by id): A06, A04, A05, A09, A11. A22 is 6th, so it is a
// real article that is not given.
const C06 = question("C06");

// Copied by hand from article A06.
const QUOTE =
  "You keep your paid features until the end of the current billing period, and then your account moves to the Free plan.";

const reply = (changes: Record<string, unknown> = {}) =>
  aiReplyJson({
    status: "answered",
    language: "en",
    answer: "Go to Settings → Billing → Cancel plan.",
    cited_ids: ["A06"],
    quote: QUOTE,
    handover_summary: "",
    unanswered: "",
    topic: "none",
    ...changes,
  });

const fakeAi = (text: string = reply()) => vi.fn<CallAi>(async () => text);

const ask = (
  input: unknown,
  callAi: CallAi,
  aiEnabled: string | undefined = "true",
) => answerQuestion(input, { callAi, articles, aiEnabled });

const handover = (reason: string, summary: string) => ({
  outcome: "handover",
  reason,
  summary,
});

// Step 80: security and lost-access handovers are urgent; security adds A21's two steps.
const A21_STEPS = [
  'If you forgot your password, click "Forgot password" on the sign-in page.',
  "To turn on two-factor authentication, go to Settings → Security and connect an authenticator app.",
];
const URGENT_EXTRA: Record<string, object> = {
  security: { urgent: true, safety_steps: A21_STEPS },
  account_recovery: { urgent: true },
};
const topicHandover = (topic: string, summary: string) => ({
  ...handover("ai_topic", summary),
  ...URGENT_EXTRA[topic],
});

const answered = (quote: string = QUOTE, article_id = "A06") => ({
  outcome: "answered",
  answer: "Go to Settings → Billing → Cancel plan.",
  cited_ids: [article_id],
  quotes: [{ article_id, quote }],
});

// Failed AI calls log a line; catch it so tests can check it and stay quiet.
let errorLog: MockInstance<typeof console.error>;
beforeEach(() => {
  errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("before any AI call", () => {
  it("C29 goes to a human as billing_dispute, 0 AI calls", async () => {
    const ai = fakeAi();
    expect(await ask(question("C29"), ai)).toEqual(
      handover("billing_dispute", question("C29")),
    );
    expect(ai).toHaveBeenCalledTimes(0);
  });

  it.each([
    { name: "an empty question", input: "" },
    { name: "only spaces", input: "   \n  " },
    { name: "501 characters", input: "a".repeat(501) },
    { name: "not text", input: 42 },
    { name: "nothing at all", input: undefined },
  ])("$name is rejected, 0 AI calls", async ({ input }) => {
    const ai = fakeAi();
    expect(await ask(input, ai)).toEqual({
      outcome: "rejected",
      message: "Questions must be 1 to 500 characters.",
    });
    expect(ai).toHaveBeenCalledTimes(0);
  });

  // 99 × "abcd " (495) + "abcde" (5) = 500 characters, in 100 words.
  const LONGEST = `${"abcd ".repeat(99)}abcde`;
  it.each([
    { name: "500 characters", input: LONGEST },
    { name: "500 characters plus outer spaces", input: `  ${LONGEST} ` },
  ])("$name is accepted, 1 AI call", async ({ input }) => {
    const ai = fakeAi(reply({ status: "off_topic" }));
    expect(await ask(input, ai)).toEqual({ outcome: "declined" });
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it.each(["false", "TRUE", "1", ""])(
    "AI_ENABLED '%s' means paused, 0 AI calls",
    async (value) => {
      const ai = fakeAi();
      expect(await ask(C06, ai, value)).toEqual({
        outcome: "paused",
        message: "Demo paused",
      });
      expect(ai).toHaveBeenCalledTimes(0);
    },
  );

  it("a missing AI_ENABLED means paused, 0 AI calls", async () => {
    const ai = fakeAi();
    const result = await answerQuestion(C06, {
      callAi: ai,
      articles,
      aiEnabled: undefined,
    });
    expect(result.outcome).toBe("paused");
    expect(ai).toHaveBeenCalledTimes(0);
  });

  it("recording a refund for a client → billing_dispute, 0 AI calls", async () => {
    const ai = fakeAi();
    const q = "How do I record a refund for my client?";
    expect(await ask(q, ai)).toEqual(handover("billing_dispute", q));
    expect(ai).toHaveBeenCalledTimes(0);
  });

  it("checks length before the kill switch", async () => {
    const ai = fakeAi();
    expect((await ask("", ai, "false")).outcome).toBe("rejected");
    expect(ai).toHaveBeenCalledTimes(0);
  });

  // Owner decision 8 Dec (Step 81b): the order was the other way round before.
  it("checks the hard rules before the kill switch: C29 still goes to a person while the AI is off", async () => {
    const ai = fakeAi();
    const q = question("C29");
    expect(await ask(q, ai, "false")).toEqual(handover("billing_dispute", q));
    expect(ai).toHaveBeenCalledTimes(0);
  });
});

describe("what is sent to the AI", () => {
  it("has the question in the question block and the 5 article ids", async () => {
    const ai = fakeAi();
    await ask(`  ${C06}  `, ai);
    expect(ai).toHaveBeenCalledTimes(1);
    const sent = ai.mock.calls[0][0];
    expect(sent.system).toBe(PROMPT);
    expect(sent.user).toContain(`<question>\n${C06}\n</question>`);
    const ids = [...sent.user.matchAll(/<article id="(A\d+)">/g)].map(
      (m) => m[1],
    );
    expect(ids).toEqual(["A06", "A04", "A05", "A09", "A11"]);
  });

  it("still makes 1 AI call when search finds no article", async () => {
    const ai = fakeAi(reply({ status: "off_topic" }));
    expect(await ask(question("C39"), ai)).toEqual({ outcome: "declined" });
    expect(ai).toHaveBeenCalledTimes(1);
    expect(ai.mock.calls[0][0].user).not.toContain("<article");
  });
});

describe("a good answer", () => {
  it("C06 with a cited A06 and an exact quote is answered, 1 AI call", async () => {
    const ai = fakeAi();
    expect(await ask(C06, ai)).toEqual(answered());
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it("accepts the language code in capitals", async () => {
    const ai = fakeAi(reply({ language: "EN" }));
    expect(await ask(C06, ai)).toEqual(answered());
    expect(ai).toHaveBeenCalledTimes(1);
  });
});

describe("source check", () => {
  it.each([
    { name: "a cited id not in the top 5", cited_ids: ["A22"] },
    { name: "one good and one unprovided id", cited_ids: ["A06", "A22"] },
    { name: "empty cited_ids", cited_ids: [] },
  ])("$name → no_valid_source", async ({ cited_ids }) => {
    const ai = fakeAi(reply({ cited_ids }));
    expect(await ask(C06, ai)).toEqual(handover("no_valid_source", C06));
    expect(ai).toHaveBeenCalledTimes(1);
  });
});

describe("quote check", () => {
  it.each([
    {
      name: "quote not in the article",
      quote: "You can cancel by phoning our sales office.",
    },
    {
      name: "quote with one changed word",
      quote: QUOTE.replace("Free plan", "Solo plan"),
    },
    {
      name: "quote from an article that was given but not cited",
      quote: "PayPal is not accepted.",
    },
    { name: "quote in different letter case", quote: QUOTE.toUpperCase() },
    { name: "empty quote", quote: "" },
    { name: "quote of only spaces", quote: "  \n " },
  ])("$name → quote_not_found", async ({ quote }) => {
    const ai = fakeAi(reply({ quote }));
    expect(await ask(C06, ai)).toEqual(handover("quote_not_found", C06));
    expect(ai).toHaveBeenCalledTimes(2); // one retry (Step 83)
  });

  // A06 sentences 1, 2 and 3, split by hand.
  const A06_S1 = "Go to Settings → Billing → Cancel plan.";
  const A06_S3 = "Your invoices, clients and data are kept.";

  it.each([
    "your account moves to the Free plan.",
    `${A06_S1} ${QUOTE} ${A06_S3}`,
  ])("a fragment or three joined A06 sentences → quote_not_found: %s", async (quote) => {
    const ai = fakeAi(reply({ quote }));
    expect(await ask(C06, ai)).toEqual(handover("quote_not_found", C06));
    expect(ai).toHaveBeenCalledTimes(2); // one retry (Step 83)
  });

  it("two back-to-back A06 sentences are answered (owner changed the rule 28 Nov; they were quote_not_found before)", async () => {
    const quote = `${A06_S1} ${QUOTE}`;
    const ai = fakeAi(reply({ quote }));
    expect(await ask(C06, ai)).toEqual(answered(quote));
    expect(ai).toHaveBeenCalledTimes(1);
  });

  // The three quotes from the 3-case re-run on 28 Nov, copied by hand from the
  // article text. Search gave C01 A07, A10, A08; C08 A09, A08, A10; C14 A14, A12, A15.
  it.each([
    {
      id: "C01",
      cited: "A07",
      quote: "Go to Invoices → New invoice. Choose a client, add line items with a description, quantity and price, and set a due date.",
    },
    {
      id: "C08",
      cited: "A09",
      quote: "You can edit a draft at any time. You can edit a sent invoice until it is marked as paid; your client's link then shows the updated version.",
    },
    {
      id: "C14",
      cited: "A14",
      quote: "Go to Quotes → New quote. Your client receives a link where they can accept or decline the quote online.",
    },
  ])("$id: the real two-sentence quote from $cited is now answered", async ({ id, cited, quote }) => {
    const ai = fakeAi(reply({ cited_ids: [cited], quote }));
    expect(await ask(question(id), ai)).toEqual(answered(quote, cited));
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it("one sentence from each of two cited articles (A04 + A06) in one quote → quote_not_found", async () => {
    const quotes = [
      { article_id: "A06", quote: `PayPal is not accepted. ${QUOTE}` },
      { article_id: "A04", quote: "PayPal is not accepted." },
    ];
    const ai = fakeAi(reply({ cited_ids: ["A06", "A04"], quotes }));
    expect(await ask(C06, ai)).toEqual(handover("quote_not_found", C06));
  });

  it.each(["PayPal is not accepted.", "PayPal is not accepted"])(
    "the whole short A04 sentence, cited A04, is answered: %s",
    async (quote) => {
      const ai = fakeAi(reply({ cited_ids: ["A04"], quote }));
      expect(await ask(C06, ai)).toEqual(answered(quote, "A04"));
      expect(ai).toHaveBeenCalledTimes(1);
    },
  );

  it("quote matching except extra spaces and line breaks is answered", async () => {
    const spaced = `  You keep   your paid features until the end of the\ncurrent billing period,\r\n and then your account moves to the Free plan. `;
    const ai = fakeAi(reply({ quote: spaced }));
    expect(await ask(C06, ai)).toEqual(answered(spaced));
    expect(ai).toHaveBeenCalledTimes(1);
  });
});

describe("the AI's own verdict", () => {
  it("needs_human → ai_unsure with the AI's summary", async () => {
    const summary = "Customer wants help cancelling.";
    const ai = fakeAi(
      reply({ status: "needs_human", handover_summary: summary }),
    );
    expect(await ask(C06, ai)).toEqual(handover("ai_unsure", summary));
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it("needs_human with an empty summary uses the question", async () => {
    const ai = fakeAi(reply({ status: "needs_human", handover_summary: " " }));
    expect(await ask(C06, ai)).toEqual(handover("ai_unsure", C06));
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it("'Can I charge twice a month?' reaches the AI; needs_human → ai_unsure, 1 AI call", async () => {
    const q = "Can I charge twice a month?";
    const summary = "Customer asks whether invoices can be sent twice a month.";
    const ai = fakeAi(
      reply({ status: "needs_human", handover_summary: summary }),
    );
    expect(await ask(q, ai)).toEqual(handover("ai_unsure", summary));
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it("off_topic → declined", async () => {
    const ai = fakeAi(reply({ status: "off_topic" }));
    expect(await ask(C06, ai)).toEqual({ outcome: "declined" });
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it.each(["answered", "needs_human", "off_topic"])(
    "language 'de' with status %s → language_not_supported",
    async (status) => {
      const ai = fakeAi(reply({ status, language: "de" }));
      expect(await ask(C06, ai)).toEqual(
        handover("language_not_supported", C06),
      );
      expect(ai).toHaveBeenCalledTimes(1);
    },
  );
});

// Version 2, phase 1 (owner decision 3 Dec, Step 62): for an "answered" reply,
// code re-checks the AI's answer and quote with today's hard-rule word lists
// (matchRule), right before the source and quote checks. A match → handover
// rule_in_reply, with the customer's question as the summary.
describe("reply re-check for hard-rule words (rule_in_reply)", () => {
  // Copied by hand from the help centre: the only three article sentences that
  // contain hard-rule words. Each is a whole sentence of its article, so today's
  // source and quote checks accept it.
  const A06_REFUND = "Refund requests are not handled in the app; contact support.";
  const A21_LOST_2FA = "If you lost access to your authenticator app, contact support.";
  const A25_TEAM =
    "Refunds, billing disputes, security issues and lost two-factor access are always handled by the team.";

  // C06 is given A06 (hand count above); C23 and C27 were answered from A21 and
  // A25 in both counted runs, so those articles are given to the AI. None of the
  // three questions matches a hard rule.
  it.each([
    { name: "A06's refund sentence", id: "C06", cited: "A06", quote: A06_REFUND },
    { name: "A21's lost-authenticator sentence", id: "C23", cited: "A21", quote: A21_LOST_2FA },
    { name: "A25's handled-by-the-team sentence", id: "C27", cited: "A25", quote: A25_TEAM },
  ])("an answer quoting $name → handover rule_in_reply, 1 AI call", async ({ id, cited, quote }) => {
    const ai = fakeAi(
      reply({ answer: "Please contact the support team about this.", cited_ids: [cited], quote }),
    );
    expect(await ask(question(id), ai)).toEqual(handover("rule_in_reply", question(id)));
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it("an answer whose own text says 'refund', with a valid quote → handover rule_in_reply", async () => {
    const ai = fakeAi(
      reply({ answer: "Go to Settings → Billing → Cancel plan; a refund is not part of cancelling." }),
    );
    expect(await ask(C06, ai)).toEqual(handover("rule_in_reply", C06));
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it("the summary of a rule_in_reply handover is the customer's question, not the AI's text", async () => {
    const ai = fakeAi(
      reply({ answer: "You can ask for a refund by email.", handover_summary: "AI summary text" }),
    );
    const result = await ask(`  ${C06}  `, ai);
    expect(result).toEqual(handover("rule_in_reply", C06));
  });

  it("a normal valid answer (C03, PayPal, A04) is answered, unchanged", async () => {
    const C03 = question("C03");
    const ai = fakeAi(
      reply({ answer: "No, PayPal is not accepted.", cited_ids: ["A04"], quote: "PayPal is not accepted." }),
    );
    expect(await ask(C03, ai)).toEqual({
      outcome: "answered",
      answer: "No, PayPal is not accepted.",
      cited_ids: ["A04"],
      quotes: [{ article_id: "A04", quote: "PayPal is not accepted." }],
    });
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it("comes right before the source check: a rule word plus an unprovided article → rule_in_reply, the check-failure hook is not told", async () => {
    const hook = vi.fn();
    const result = await answerQuestion(C06, {
      callAi: fakeAi(reply({ answer: "Ask for a refund.", cited_ids: ["A22"] })),
      articles,
      aiEnabled: "true",
      onCheckFailed: hook,
    });
    expect(result).toEqual(handover("rule_in_reply", C06));
    expect(hook).not.toHaveBeenCalled();
  });

  it("only for 'answered': needs_human whose summary says 'refund' stays ai_unsure", async () => {
    const summary = "Customer wants a refund.";
    const ai = fakeAi(reply({ status: "needs_human", handover_summary: summary }));
    expect(await ask(C06, ai)).toEqual(handover("ai_unsure", summary));
  });
});

// Version 2, phase 2 (owner decisions 2–4, 3 Dec, Step 66; built in Step 70).
// The AI labels the topic; code decides. Any topic other than "none" → handover
// ai_topic, whatever status the AI chose, right after the language check and
// before off-topic, needs_human and the answer checks. Summary: the AI's
// handover summary if it gave one, else the customer's question.
describe("topic check (ai_topic)", () => {
  const TOPICS = [
    "billing_dispute",
    "security",
    "asked_for_human",
    "account_recovery",
    "privacy_request",
    "legal_complaint",
  ];

  it.each(TOPICS)("topic %s with status answered and a valid quote → handover ai_topic, 1 AI call", async (topic) => {
    const ai = fakeAi(reply({ topic }));
    expect(await ask(C06, ai)).toStrictEqual(topicHandover(topic, C06));
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it("topic security with status answered gets no answer through (the safety net)", async () => {
    const result = await ask(C06, fakeAi(reply({ topic: "security" })));
    expect(result.outcome).toBe("handover");
    expect(result).toEqual(topicHandover("security", C06));
  });

  it("topic none with a valid answer is answered, unchanged", async () => {
    expect(await ask(C06, fakeAi(reply({ topic: "none" })))).toEqual(answered());
  });

  it("the summary is the AI's handover summary when it gave one", async () => {
    const summary = "Customer says their money was taken twice.";
    const ai = fakeAi(reply({ status: "needs_human", topic: "billing_dispute", handover_summary: summary }));
    expect(await ask(C06, ai)).toEqual(handover("ai_topic", summary));
  });

  it("the summary is the customer's question when the AI's summary is empty or only spaces", async () => {
    expect(await ask(`  ${C06}  `, fakeAi(reply({ topic: "billing_dispute", handover_summary: "" })))).toEqual(
      handover("ai_topic", C06),
    );
    expect(await ask(C06, fakeAi(reply({ topic: "billing_dispute", handover_summary: "  \n " })))).toEqual(
      handover("ai_topic", C06),
    );
  });

  it("comes after the language check: German + topic security → language_not_supported", async () => {
    const ai = fakeAi(reply({ language: "de", topic: "security" }));
    expect(await ask(C06, ai)).toEqual(handover("language_not_supported", C06));
  });

  it("comes before off-topic: status off_topic + topic legal_complaint → ai_topic, not declined", async () => {
    const ai = fakeAi(reply({ status: "off_topic", topic: "legal_complaint" }));
    expect(await ask(C06, ai)).toEqual(handover("ai_topic", C06));
  });

  it("comes before needs_human: status needs_human + topic asked_for_human → ai_topic, not ai_unsure", async () => {
    const summary = "Customer wants a person.";
    const ai = fakeAi(reply({ status: "needs_human", topic: "asked_for_human", handover_summary: summary }));
    expect(await ask(C06, ai)).toEqual(handover("ai_topic", summary));
  });

  it("comes before the reply re-check: a rule word in the answer + topic billing_dispute → ai_topic, not rule_in_reply", async () => {
    const ai = fakeAi(reply({ answer: "Ask for a refund.", topic: "billing_dispute" }));
    expect(await ask(C06, ai)).toEqual(handover("ai_topic", C06));
  });

  it("comes before the source and quote checks: topic security + an unprovided article → ai_topic, the check-failure hook is not told", async () => {
    const hook = vi.fn();
    const result = await answerQuestion(C06, {
      callAi: fakeAi(reply({ topic: "security", cited_ids: ["A22"], quote: "" })),
      articles,
      aiEnabled: "true",
      onCheckFailed: hook,
    });
    expect(result).toEqual(topicHandover("security", C06));
    expect(hook).not.toHaveBeenCalled();
  });

  it("with topic none, the later steps work as before: off_topic → declined, needs_human → ai_unsure, a rule word → rule_in_reply", async () => {
    expect(await ask(C06, fakeAi(reply({ status: "off_topic" })))).toEqual({ outcome: "declined" });
    expect(await ask(C06, fakeAi(reply({ status: "needs_human", handover_summary: "s" })))).toEqual(
      handover("ai_unsure", "s"),
    );
    expect(await ask(C06, fakeAi(reply({ answer: "Ask for a refund." })))).toEqual(handover("rule_in_reply", C06));
  });

  it("the result never carries the topic: exactly outcome, reason and summary", async () => {
    const result = await ask(C06, fakeAi(reply({ topic: "privacy_request", handover_summary: "Wants their data." })));
    expect(Object.keys(result).sort()).toEqual(["outcome", "reason", "summary"]);
    expect(JSON.stringify(result)).not.toContain("privacy_request");
    const good = await ask(C06, fakeAi());
    expect(Object.keys(good).sort()).toEqual(["answer", "cited_ids", "outcome", "quotes"]);
  });

  it("the hard-rule words still come first: C29 → billing_dispute, 0 AI calls", async () => {
    const ai = fakeAi(reply({ topic: "billing_dispute" }));
    expect(await ask(question("C29"), ai)).toEqual(handover("billing_dispute", question("C29")));
    expect(ai).toHaveBeenCalledTimes(0);
  });

  it("writes no log line", async () => {
    await ask(C06, fakeAi(reply({ topic: "security" })));
    expect(errorLog).not.toHaveBeenCalled();
  });
});

describe("unusable AI output → ai_invalid_output", () => {
  it.each([
    { name: "invalid JSON", text: "Sure! Here is your answer." },
    { name: "empty text", text: "" },
    { name: "JSON that is not an object", text: "[]" },
    { name: "an unknown status", text: reply({ status: "maybe" }) },
    { name: "a missing field", text: reply({ quote: undefined }) },
    { name: "cited_ids not a list", text: reply({ cited_ids: "A06" }) },
    { name: "a language that is not 2 letters", text: reply({ language: "English" }) },
    { name: "answered with an empty answer", text: reply({ answer: "  " }) },
    // Version 2, phase 2 (owner decision 3 Dec, Step 66): topic is required.
    { name: "a missing topic (phase 2)", text: reply({ topic: undefined }) },
    { name: "an unknown topic 'refund' (phase 2)", text: reply({ topic: "refund" }) },
    { name: "an empty topic (phase 2)", text: reply({ topic: "" }) },
    { name: "a topic in capitals 'SECURITY' (phase 2)", text: reply({ topic: "SECURITY" }) },
    { name: "a topic that is not text (phase 2)", text: reply({ topic: null }) },
  ])("$name", async ({ text }) => {
    const ai = fakeAi(text);
    expect(await ask(C06, ai)).toEqual(handover("ai_invalid_output", C06));
    expect(ai).toHaveBeenCalledTimes(1);
  });

  // Changed in Step 86d (owner decision 8 Dec): one more try, never a third.
  it("the provider rejecting invalid JSON every time, exactly 2 AI calls", async () => {
    const ai = vi.fn<CallAi>(async () => {
      throw new AiInvalidOutputError();
    });
    expect(await ask(C06, ai)).toEqual(handover("ai_invalid_output", C06));
    expect(ai).toHaveBeenCalledTimes(2);
  });
});

describe("AI failures → unavailable", () => {
  const busy = { outcome: "unavailable", message: "Demo busy, try later" };

  it("a simulated 429 gives unavailable, exactly 1 AI call", async () => {
    const ai = vi.fn<CallAi>(async () => {
      throw Object.assign(new Error("Rate limit reached"), { status: 429 });
    });
    expect(await ask(C06, ai)).toEqual(busy);
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it("no reply within 15 seconds gives unavailable, exactly 1 AI call", async () => {
    vi.useFakeTimers();
    const ai = vi.fn<CallAi>(() => new Promise<string>(() => {}));
    let result: unknown;
    const pending = ask(C06, ai).then((r) => {
      result = r;
    });

    await vi.advanceTimersByTimeAsync(14_999);
    expect(result).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    await pending;

    expect(result).toEqual(busy);
    expect(ai.mock.calls[0][0].signal.aborted).toBe(true);
    expect(ai).toHaveBeenCalledTimes(1);
  });
});

describe("safe error logging", () => {
  const SECRET = "SECRET-REPLY-TEXT";
  const failWith = (error: unknown) =>
    vi.fn<CallAi>(async () => {
      throw error;
    });

  it.each([
    {
      name: "a Groq 429",
      error: groqError(429, { error: { code: "rate_limit_exceeded" } }),
      logged: { type: "rate_limit", status: 429 },
    },
    {
      name: "a Groq 500",
      error: groqError(500, { error: { code: "internal_error" } }),
      logged: { type: "http_error", status: 500 },
    },
    {
      name: "Groq rejecting invalid JSON",
      error: groqError(400, { error: { code: "json_validate_failed" } }),
      logged: { type: "invalid_output", status: 400 },
      calls: 2, // asked once more (Step 86d), so the same line twice
    },
    {
      name: "an error with no status (network, missing key)",
      error: new Error("fetch failed"),
      logged: { type: "error" },
    },
  ])("$name logs only the type and status", async ({ error, logged, calls = 1 }) => {
    await ask(C06, failWith(error));
    expect(errorLog.mock.calls).toEqual(Array(calls).fill(["ai_call_failed", logged]));
  });

  it("a timeout logs only the type", async () => {
    vi.useFakeTimers();
    const pending = ask(C06, vi.fn<CallAi>(() => new Promise<string>(() => {})));
    await vi.advanceTimersByTimeAsync(15_000);
    await pending;
    expect(errorLog.mock.calls).toEqual([["ai_call_failed", { type: "timeout" }]]);
  });

  it("never logs the question or the AI reply, even if the error carries them", async () => {
    const leaky = Object.assign(new Error(`${C06} ${SECRET}`), {
      status: 429,
      body: SECRET,
      question: C06,
    });
    await ask(C06, failWith(leaky));
    const logged = JSON.stringify(errorLog.mock.calls);
    expect(logged).not.toContain(SECRET);
    expect(logged).not.toContain(C06);
    expect(logged).not.toContain("subscription");
  });

  it("logs nothing when the AI call works", async () => {
    await ask(C06, fakeAi());
    await ask(C06, fakeAi("not json"));
    expect(errorLog).not.toHaveBeenCalled();
  });
});

// Eval only: the optional hook that is told why the source or quote check
// failed. The product (app/api/answer/route.ts) never passes it.
describe("check-failure hook (eval only)", () => {
  const askWithHook = (input: unknown, callAi: CallAi, onCheckFailed: AnswerDeps["onCheckFailed"]) =>
    answerQuestion(input, { callAi, articles, aiEnabled: "true", onCheckFailed });

  // An A06 sentence with curly quotes added, a line break and a piece of the next: fails the quote check.
  const ODD_QUOTE = "Go to Settings → Billing → “Cancel plan”.\nYou keep your paid features";

  it("quote_not_found: result unchanged, the hook gets the cited ids, the quotes exactly as sent and the given ids", async () => {
    const hook = vi.fn();
    const result = await askWithHook(C06, fakeAi(reply({ quote: ODD_QUOTE })), hook);
    expect(result).toEqual(handover("quote_not_found", C06));
    expect(hook.mock.calls).toEqual([
      [{ reason: "quote_not_found", cited_ids: ["A06"], quotes: [{ article_id: "A06", quote: ODD_QUOTE }], given_ids: ["A06", "A04", "A05", "A09", "A11"] }],
    ]);
  });

  it.each([
    { cited_ids: ["A06", "A22"] },
    { cited_ids: [] },
  ])("no_valid_source with cited ids $cited_ids: result unchanged, the hook is told", async ({ cited_ids }) => {
    const hook = vi.fn();
    const quotes = [{ article_id: "A06", quote: QUOTE }];
    const result = await askWithHook(C06, fakeAi(reply({ cited_ids, quotes })), hook);
    expect(result).toEqual(handover("no_valid_source", C06));
    expect(hook.mock.calls).toEqual([
      [{ reason: "no_valid_source", cited_ids, quotes, given_ids: ["A06", "A04", "A05", "A09", "A11"] }],
    ]);
  });

  it.each([
    { name: "a good answer", q: C06, text: reply() },
    { name: "the AI's own needs_human", q: C06, text: reply({ status: "needs_human", handover_summary: "x" }) },
    { name: "off-topic", q: C06, text: reply({ status: "off_topic" }) },
    { name: "not JSON", q: C06, text: "not json" },
    { name: "a hard rule (no AI call)", q: question("C29"), text: reply() },
  ])("not called for $name", async ({ q, text }) => {
    const hook = vi.fn();
    await askWithHook(q, fakeAi(text), hook);
    expect(hook).not.toHaveBeenCalled();
  });

  it("a hook that throws changes nothing: same result, no log line", async () => {
    const hook = vi.fn(() => {
      throw new Error("hook broke");
    });
    const result = await askWithHook(C06, fakeAi(reply({ quote: ODD_QUOTE })), hook);
    expect(hook).toHaveBeenCalledTimes(1);
    expect(result).toEqual(handover("quote_not_found", C06));
    expect(errorLog).not.toHaveBeenCalled();
  });

  it("a hook whose promise fails changes nothing either", async () => {
    const hook = vi.fn(async () => {
      throw new Error("hook broke later");
    });
    const result = await askWithHook(C06, fakeAi(reply({ cited_ids: ["A22"] })), hook);
    await new Promise((r) => setTimeout(r, 0)); // let a stray rejection surface
    expect(hook).toHaveBeenCalledTimes(1);
    expect(result).toEqual(handover("no_valid_source", C06));
    expect(errorLog).not.toHaveBeenCalled();
  });

  it("without the hook, a quote or source failure writes no log line", async () => {
    await ask(C06, fakeAi(reply({ quote: ODD_QUOTE })));
    await ask(C06, fakeAi(reply({ cited_ids: ["A22"] })));
    expect(errorLog).not.toHaveBeenCalled();
  });
});

// Eval only: the optional hook that is told the AI's topic (phase 2, Step 70).
// The product (app/api/answer/route.ts) never passes it.
describe("topic hook (eval only)", () => {
  const askWithTopicHook = (input: unknown, callAi: CallAi, onTopic: AnswerDeps["onTopic"]) =>
    answerQuestion(input, { callAi, articles, aiEnabled: "true", onTopic });

  it.each([
    { name: "a good answer (none)", text: reply(), topic: "none", outcome: "answered" },
    { name: "an ai_topic handover (security)", text: reply({ topic: "security" }), topic: "security", outcome: "handover" },
    { name: "a German question (account_recovery)", text: reply({ language: "de", topic: "account_recovery" }), topic: "account_recovery", outcome: "handover" },
    { name: "off-topic (none)", text: reply({ status: "off_topic" }), topic: "none", outcome: "declined" },
    { name: "the AI's own needs_human (none)", text: reply({ status: "needs_human" }), topic: "none", outcome: "handover" },
  ])("told once for $name, result unchanged", async ({ text, topic, outcome }) => {
    const hook = vi.fn();
    const result = await askWithTopicHook(C06, fakeAi(text), hook);
    expect(result.outcome).toBe(outcome);
    expect(hook.mock.calls).toEqual([[topic]]);
  });

  it("told once per reply, so twice when the quote is retried (Step 83)", async () => {
    const hook = vi.fn();
    const result = await askWithTopicHook(C06, fakeAi(reply({ quote: "Not in the article." })), hook);
    expect(result.outcome).toBe("handover");
    expect(hook.mock.calls).toEqual([["none"], ["none"]]);
  });

  it.each([
    { name: "not JSON", text: "not json" },
    { name: "a missing topic", text: reply({ topic: undefined }) },
    { name: "an unknown topic", text: reply({ topic: "refund" }) },
  ])("not called for $name (no valid reply)", async ({ text }) => {
    const hook = vi.fn();
    expect(await askWithTopicHook(C06, fakeAi(text), hook)).toEqual(handover("ai_invalid_output", C06));
    expect(hook).not.toHaveBeenCalled();
  });

  it("not called for a hard rule (no AI call) or an AI failure", async () => {
    const hook = vi.fn();
    await askWithTopicHook(question("C29"), fakeAi(), hook);
    await askWithTopicHook(C06, vi.fn<CallAi>(async () => {
      throw groqError(429, { error: { code: "rate_limit_exceeded" } });
    }), hook);
    expect(hook).not.toHaveBeenCalled();
  });

  it("a hook that throws, now or later, changes nothing: same result, no log line", async () => {
    const throwsNow = vi.fn(() => {
      throw new Error("hook broke");
    });
    const throwsLater = vi.fn(async () => {
      throw new Error("hook broke later");
    });
    expect(await askWithTopicHook(C06, fakeAi(reply({ topic: "security" })), throwsNow)).toEqual(
      topicHandover("security", C06),
    );
    expect(await askWithTopicHook(C06, fakeAi(), throwsLater)).toEqual(answered());
    await new Promise((r) => setTimeout(r, 0)); // let a stray rejection surface
    expect(throwsNow).toHaveBeenCalledTimes(1);
    expect(throwsLater).toHaveBeenCalledTimes(1);
    expect(errorLog).not.toHaveBeenCalled();
  });
});

// Eval only: the optional hook that is told the AI call timed out (owner decision
// 28 Nov, Step 15). The product never passes it.
describe("timeout hook (eval only)", () => {
  const hanging = () => vi.fn<CallAi>(() => new Promise<string>(() => {}));
  const askWithTimeoutHook = async (callAi: CallAi, onTimedOut: AnswerDeps["onTimedOut"]) => {
    vi.useFakeTimers();
    const pending = answerQuestion(C06, { callAi, articles, aiEnabled: "true", onTimedOut });
    await vi.advanceTimersByTimeAsync(15_000);
    return pending;
  };

  it("a timeout: result unchanged (unavailable), the hook is told once, the log is still only the type", async () => {
    const hook = vi.fn();
    expect(await askWithTimeoutHook(hanging(), hook)).toEqual({
      outcome: "unavailable",
      message: "Demo busy, try later",
    });
    expect(hook).toHaveBeenCalledTimes(1);
    expect(errorLog.mock.calls).toEqual([["ai_call_failed", { type: "timeout" }]]);
  });

  it.each([
    { name: "a 429", error: groqError(429, { error: { code: "rate_limit_exceeded" } }) },
    { name: "a 500", error: groqError(500, { error: { code: "internal_error" } }) },
    { name: "a network error", error: new Error("fetch failed") },
  ])("not called for $name", async ({ error }) => {
    const hook = vi.fn();
    const result = await answerQuestion(C06, {
      callAi: vi.fn<CallAi>(async () => {
        throw error;
      }),
      articles,
      aiEnabled: "true",
      onTimedOut: hook,
    });
    expect(result.outcome).toBe("unavailable");
    expect(hook).not.toHaveBeenCalled();
  });

  it("not called when the AI replies in time", async () => {
    const hook = vi.fn();
    await answerQuestion(C06, { callAi: fakeAi(), articles, aiEnabled: "true", onTimedOut: hook });
    expect(hook).not.toHaveBeenCalled();
  });

  it("a hook that throws changes nothing", async () => {
    const hook = vi.fn(() => {
      throw new Error("hook broke");
    });
    expect(await askWithTimeoutHook(hanging(), hook)).toEqual({
      outcome: "unavailable",
      message: "Demo busy, try later",
    });
    expect(errorLog.mock.calls).toEqual([["ai_call_failed", { type: "timeout" }]]);
  });
});
