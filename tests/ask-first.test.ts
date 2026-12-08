import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { groqError } from "../lib/ai-errors";
import { answerQuestion, type AnswerDeps, type CallAi } from "../lib/answer";
import { billingSummary } from "../lib/billing";
import { demoNote, replyFor } from "../lib/chat-messages";
import {
  createEventStore,
  eventFromResponse,
  passToTeam,
  questionsToday,
  setFeedback,
  yesToOffer,
  type ChatEvent,
  type StorageLike,
} from "../lib/chat-store";
import { isShort } from "../lib/clarify";
import { articles } from "../lib/help-centre";
import { PROMPT } from "../lib/prompt";
import { needsAi } from "../lib/smalltalk";
import { inbox, teamReason } from "../lib/team-inbox";
import { aiReplyJson } from "./ai-reply";

// Step 83 (owner decision 8 Dec): ask before handing over. "Did you mean" for very
// short messages (code only), one retry when the quote fails, and half answers.
// Every AI here is a fake. Wording is copied by hand from Chinmay's instruction.

const TEAM =
  "I've passed your question to the Tallyfox team. They reply Monday to Friday, 9:00–17:00 CET, within 1 business day.";
const DID_YOU_MEAN = "Did you mean one of these?";
const SAY_MORE = "Could you say a bit more about what you need? Or I can pass this to the team.";
const NONE_OF_THESE = "None of these: pass to the team";
const REST =
  "I couldn't find an answer to the rest of your question in the help centre. Want me to pass it to the team?";
const RETRY_LINE =
  "Your quotes did not pass the check. Give exactly one quote for each cited article: one whole sentence, or two back-to-back sentences, copied exactly from that article.";
const ASKED_NOTE = "You asked to pass this to the team, so this went to a person and won't be billed.";
const REST_ASKED_NOTE = "You asked to pass the rest to the team, so this went to a person and won't be billed.";
const PLAIN_YES_NOTE = "You clicked Yes, so this counts as resolved: the only thing FirstLine bills.";

// The words that count as a yes after an offer (Step 81b, Chinmay's list).
const YES_WORDS = ["ok", "okay", "yes", "yes please", "sure", "please do", "go ahead"];

const NOW = new Date(2026, 11, 8, 15, 0);
const AT = new Date(2026, 11, 8, 14, 0).toISOString();
const TITLES = Object.fromEntries(articles.map((a) => [a.id, a.title]));

// C06's question and a sentence copied by hand from A06, one of the articles it is given.
const QUESTION = "I want to stop my subscription";
const QUOTE =
  "You keep your paid features until the end of the current billing period, and then your account moves to the Free plan.";
const BAD_QUOTE = "You keep your paid features";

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
const BAD = aiJson({ quote: BAD_QUOTE });

/** A fake AI that gives these replies in turn. */
const fakeAi = (...replies: (string | Error)[]) => {
  let n = 0;
  return vi.fn<CallAi>(async () => {
    const next = replies[Math.min(n++, replies.length - 1)] ?? GOOD;
    if (next instanceof Error) throw next;
    return next;
  });
};
const ask = (question: string, callAi: CallAi, extra: Partial<AnswerDeps> = {}) =>
  answerQuestion(question, { callAi, articles, aiEnabled: "true", ...extra });
const clarify = (...article_ids: string[]) => ({ outcome: "clarify", article_ids });
const plainAnswer = {
  outcome: "answered",
  answer: "Go to Settings → Billing → Cancel plan.",
  cited_ids: ["A06"],
  quotes: [{ article_id: "A06", quote: QUOTE }],
};

const memoryStorage = (): StorageLike => {
  const saved = new Map<string, string>();
  return {
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => void saved.set(key, value),
    removeItem: (key) => void saved.delete(key),
  };
};
const reload = (events: ChatEvent[]) => {
  const storage = memoryStorage();
  createEventStore(() => storage).save(events);
  return createEventStore(() => storage).load();
};

let errorLog: MockInstance;
beforeEach(() => {
  errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------- Did you mean

describe("a message of at most 2 words", () => {
  it.each(["password", "invoice?", "can't login", "two-factor authentication", "  my   invoices !! ", "???", "👍"])(
    "%j is short",
    (message) => {
      expect(isShort(message)).toBe(true);
    },
  );

  it.each(["how send invoices", "I can't login", "two factor authentication"])("%j (3 words) is not", (message) => {
    expect(isShort(message)).toBe(false);
  });
});

describe("Did you mean: code only", () => {
  // By hand: "invoice" is in the title and text of A07, A08, A09 (and later ones); ties by id.
  it("offers the top 3 articles, with 0 AI calls", async () => {
    const ai = fakeAi();
    expect(await ask("invoices", ai)).toStrictEqual(clarify("A07", "A08", "A09"));
    expect(ai).not.toHaveBeenCalled();
  });

  it("offers nothing when search finds nothing", async () => {
    const ai = fakeAi();
    expect(await ask("xylophone", ai)).toStrictEqual(clarify());
    expect(await ask("???", ai)).toStrictEqual(clarify());
    expect(ai).not.toHaveBeenCalled();
  });

  it("3 words go to the AI", async () => {
    const ai = fakeAi();
    await ask("how send invoices", ai);
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it("hard rules come first", async () => {
    expect(await ask("refund", fakeAi())).toMatchObject({ outcome: "handover", reason: "billing_dispute" });
    expect(await ask("account hacked", fakeAi())).toMatchObject({ outcome: "handover", reason: "security", urgent: true });
  });

  it("small talk comes first", async () => {
    expect(await ask("thanks", fakeAi())).toMatchObject({ outcome: "smalltalk" });
  });

  it("works while the AI is switched off", async () => {
    expect(await ask("invoices", fakeAi(), { aiEnabled: "false" })).toStrictEqual(clarify("A07", "A08", "A09"));
  });

  it("a title picked from the list is a normal question, even when it is 2 words", async () => {
    const ai = fakeAi();
    await ask("Invoice numbering", ai, { fromTitle: true });
    expect(ai).toHaveBeenCalledTimes(1);
    expect(ai.mock.calls[0][0].user).toContain("<question>\nInvoice numbering\n</question>");
  });

  it("the same words typed by hand still get Did you mean", async () => {
    const ai = fakeAi();
    expect(await ask("Invoice numbering", ai)).toMatchObject({ outcome: "clarify" });
    expect(ai).not.toHaveBeenCalled();
  });

  it("the picked-title mark only counts for an article's own title", async () => {
    const ai = fakeAi();
    expect(await ask("password", ai, { fromTitle: true })).toMatchObject({ outcome: "clarify" });
    expect(ai).not.toHaveBeenCalled();
  });

  it("needs no AI call (the eval's wait and cost)", () => {
    expect(needsAi("password")).toBe(false);
    expect(needsAi("how send invoices")).toBe(true);
  });

  // What a typed yes does afterwards: an ordinary short message.
  it("a typed yes afterwards is just another short message; ok stays small talk", async () => {
    expect(await ask("yes", fakeAi())).toStrictEqual(clarify());
    expect(await ask("yes please", fakeAi())).toStrictEqual(clarify());
    expect(await ask("ok", fakeAi())).toMatchObject({ outcome: "smalltalk" });
  });
});

describe("Did you mean in the browser", () => {
  const found = eventFromResponse("c1", AT, "invoices", clarify("A07", "A08", "A09"));
  const nothing = eventFromResponse("c2", AT, "xylophone", clarify());

  it("is kept with its articles, also after a reload", () => {
    expect(found).toEqual({
      id: "c1",
      at: AT,
      question: "invoices",
      outcome: "clarify",
      article_ids: ["A07", "A08", "A09"],
      feedback: null,
    });
    expect(reload([found])).toEqual([found]);
  });

  it("shows the question, the 3 titles as buttons and 'None of these'", () => {
    const shown = replyFor(found, TITLES);
    expect(shown.text).toBe(DID_YOU_MEAN);
    expect(shown.options).toEqual([
      { id: "A07", title: "Create and send an invoice" },
      { id: "A08", title: "Invoice numbering" },
      { id: "A09", title: "Edit, void or delete an invoice" },
    ]);
    expect(shown.passButton).toBe(NONE_OF_THESE);
    expect(shown.feedback).toBeUndefined();
    expect(shown.followUp).toBeUndefined();
  });

  it("with nothing found: asks for more, with the pass-on button", () => {
    const shown = replyFor(nothing, TITLES);
    expect(shown.text).toBe(SAY_MORE);
    expect(shown.options).toBeUndefined();
    expect(shown.passButton).toBe("Pass to the team");
  });

  it("makes no ticket, is in no billing total and is not counted toward the 20 a day", () => {
    expect(inbox([found, nothing])).toEqual({ open: [], done: [] });
    expect(billingSummary([found, nothing], NOW, 50)).toMatchObject({
      billable: 0,
      notCounted: 0,
      handedOver: 0,
      offTopic: 0,
      firstLineBillCents: 0,
      marketBillCents: 0,
    });
    expect(questionsToday([found, nothing], NOW)).toBe(0);
  });

  it("'None of these' makes a ticket (clarify_passed) that is never billed", () => {
    const [passed] = passToTeam([found], "c1");
    expect(passed).toEqual({ ...found, outcome: "handover", reason: "clarify_passed", summary: "invoices" });
    expect(inbox([passed]).open).toEqual([passed]);
    expect(billingSummary([passed], NOW, 50)).toMatchObject({ handedOver: 1, firstLineBillCents: 0, marketBillCents: 0 });
    expect(teamReason("clarify_passed")).toBe("Short message: customer asked to pass it on");
  });

  it("passing it on does not count it as a question afterwards either", () => {
    expect(questionsToday(passToTeam([found], "c1"), NOW)).toBe(0);
  });

  it("after passing on: the same reply without the pass button, then the team line", () => {
    const shown = replyFor(passToTeam([found], "c1")[0], TITLES);
    expect(shown.text).toBe(DID_YOU_MEAN);
    expect(shown.options).toHaveLength(3);
    expect(shown.passButton).toBeUndefined();
    expect(shown.followUp).toEqual({ text: TEAM, note: ASKED_NOTE });
  });

  it.each(YES_WORDS)("a typed %j does NOT pass it on", (word) => {
    expect(yesToOffer([found], word)).toBeNull();
    expect(yesToOffer([nothing], word)).toBeNull();
  });
});

// ---------------------------------------------------------------- the quote retry

describe("one retry when the quote fails the check", () => {
  it("a good first reply: 1 call", async () => {
    const ai = fakeAi(GOOD);
    expect(await ask(QUESTION, ai)).toStrictEqual(plainAnswer);
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it("a bad quote, then a good one: answered, 2 calls", async () => {
    const ai = fakeAi(BAD, GOOD);
    expect(await ask(QUESTION, ai)).toStrictEqual(plainAnswer);
    expect(ai).toHaveBeenCalledTimes(2);
  });

  it("the second request is the first one plus the one line naming the rule", async () => {
    const ai = fakeAi(BAD, GOOD);
    await ask(QUESTION, ai);
    const [first, second] = ai.mock.calls.map(([request]) => request);
    expect(first.system).toBe(PROMPT);
    expect(second.system).toBe(`${PROMPT}\n\n${RETRY_LINE}`);
    expect(second.user).toBe(first.user);
  });

  it("two bad quotes: handover quote_not_found, and no third call", async () => {
    const ai = fakeAi(BAD, BAD, GOOD);
    expect(await ask(QUESTION, ai)).toEqual({ outcome: "handover", reason: "quote_not_found", summary: QUESTION });
    expect(ai).toHaveBeenCalledTimes(2);
  });

  it("the eval hears about the failure once, with the second quote", async () => {
    const hook = vi.fn();
    await ask(QUESTION, fakeAi(BAD, aiJson({ quote: "Another wrong quote" })), { onCheckFailed: hook });
    expect(hook).toHaveBeenCalledTimes(1);
    expect(hook.mock.calls[0][0]).toMatchObject({ reason: "quote_not_found", quotes: [{ article_id: "A06", quote: "Another wrong quote" }] });
  });

  it("a rescued quote is not reported as a failure", async () => {
    const hook = vi.fn();
    await ask(QUESTION, fakeAi(BAD, GOOD), { onCheckFailed: hook });
    expect(hook).not.toHaveBeenCalled();
  });

  it.each([
    ["no valid source", aiJson({ cited_ids: ["A22"] })],
    ["a hard-rule word in the reply", aiJson({ answer: "Ask for a refund." })],
    ["needs_human", aiJson({ status: "needs_human" })],
    ["a reply that isn't JSON", "not json"],
  ])("no retry for %s", async (_name, reply) => {
    const ai = fakeAi(reply, GOOD);
    expect(await ask(QUESTION, ai)).toMatchObject({ outcome: "handover" });
    expect(ai).toHaveBeenCalledTimes(1);
  });

  // The second reply goes through every check, like a first one.
  it.each([
    ["needs_human", aiJson({ status: "needs_human" }), { outcome: "handover", reason: "ai_unsure" }],
    ["a security topic", aiJson({ topic: "security" }), { outcome: "handover", reason: "ai_topic", urgent: true }],
    ["not JSON", "not json", { outcome: "handover", reason: "ai_invalid_output" }],
    ["a provider error", groqError(429, {}), { outcome: "unavailable" }],
  ])("a second reply that is %s", async (_name, reply, expected) => {
    const ai = fakeAi(BAD, reply);
    expect(await ask(QUESTION, ai)).toMatchObject(expected);
    expect(ai).toHaveBeenCalledTimes(2);
  });

  it("a second call that hangs is cut off after 15 s", async () => {
    vi.useFakeTimers();
    let n = 0;
    const ai = vi.fn<CallAi>(() => (n++ === 0 ? Promise.resolve(BAD) : new Promise<string>(() => {})));
    const pending = ask(QUESTION, ai);
    await vi.advanceTimersByTimeAsync(15_000);
    expect(await pending).toMatchObject({ outcome: "unavailable" });
  });

  it("logs nothing when it retries", async () => {
    await ask(QUESTION, fakeAi(BAD, GOOD));
    await ask(QUESTION, fakeAi(BAD, BAD));
    expect(errorLog).not.toHaveBeenCalled();
  });

  // Eval only: the runner waits before the second call. The product never passes this.
  it("waits for the eval's pause before the second call only, and ignores its failure", async () => {
    const order: string[] = [];
    let n = 0;
    const ai = vi.fn<CallAi>(async () => {
      order.push("call");
      return n++ === 0 ? BAD : GOOD;
    });
    const beforeRetry = async () => {
      order.push("pause");
      throw new Error("ignored");
    };
    expect(await ask(QUESTION, ai, { beforeRetry })).toStrictEqual(plainAnswer);
    expect(order).toEqual(["call", "pause", "call"]);
  });
});

// ---------------------------------------------------------------- half answers

const MISSING = "Whether there is a discount for students.";
const halfResult = { ...plainAnswer, offer_person: true, unanswered: MISSING };

describe("half answers: the AI names what the articles don't cover", () => {
  it("answered, with a person offered and the uncovered part kept", async () => {
    expect(await ask(QUESTION, fakeAi(aiJson({ unanswered: `  ${MISSING} ` })))).toStrictEqual(halfResult);
  });

  it.each(["", "   "])("%j means everything was answered", async (unanswered) => {
    expect(await ask(QUESTION, fakeAi(aiJson({ unanswered })))).toStrictEqual(plainAnswer);
  });

  it("a reply without the field is not in the expected format", async () => {
    const reply = JSON.parse(GOOD) as Record<string, unknown>;
    delete reply.unanswered;
    expect(await ask(QUESTION, fakeAi(JSON.stringify(reply)))).toMatchObject({ reason: "ai_invalid_output" });
  });

  it.each(["The customer also wants a refund.", "Whether their account was hacked."])(
    "a hard-rule word in it hands the whole question over: %j",
    async (unanswered) => {
      expect(await ask(QUESTION, fakeAi(aiJson({ unanswered })))).toEqual({
        outcome: "handover",
        reason: "rule_in_reply",
        summary: QUESTION,
      });
    },
  );

  it("is ignored when the AI did not answer", async () => {
    const result = await ask(QUESTION, fakeAi(aiJson({ status: "needs_human", unanswered: MISSING })));
    expect(result).toEqual({ outcome: "handover", reason: "ai_unsure", summary: QUESTION });
  });
});

describe("half answers in the browser", () => {
  const half = eventFromResponse("h1", AT, QUESTION, halfResult);
  const full = eventFromResponse("h2", AT, QUESTION, plainAnswer);
  const bill = (events: ChatEvent[]) => billingSummary(events, NOW, 50);
  const NEVER_BILLED = { resolved: 0, unconfirmed: 0, handedOver: 1, firstLineBillCents: 0, marketBillCents: 0 };
  const everythingShown = (event: ChatEvent) => {
    const r = replyFor(event, TITLES);
    return JSON.stringify([r.text, r.offer, r.followUp, r.passed, r.note]);
  };

  it("keeps the offer and the uncovered part, also after a reload", () => {
    expect(half).toMatchObject({ outcome: "answered", offer_person: true, unanswered: MISSING, feedback: null });
    expect(reload([half])).toEqual([half]);
  });

  it("shows the answer and quote, then the offer with its button, and 'Did this solve it?'", () => {
    const shown = replyFor(half, TITLES);
    expect(shown.text).toBe("Go to Settings → Billing → Cancel plan.");
    expect(shown.evidence?.quotes.map((x) => x.quote)).toEqual([QUOTE]);
    expect(shown.offer).toEqual({ text: REST, button: "Pass to the team" });
    expect(shown.feedback).toEqual({ question: "Did this solve it?", given: null });
  });

  it("a full answer has no offer", () => {
    expect(replyFor(full, TITLES).offer).toBeUndefined();
    expect(passToTeam([full], "h2")).toEqual([full]);
  });

  it("never shows the uncovered part or repeats the customer's words", () => {
    const [passed] = passToTeam([half], "h1");
    for (const event of [half, passed]) {
      expect(everythingShown(event)).not.toContain("discount");
      expect(everythingShown(event)).not.toContain(QUESTION);
    }
  });

  it("passing it on makes a ticket (partial_passed) whose summary is the uncovered part", () => {
    const [passed] = passToTeam([half], "h1");
    expect(passed).toEqual({ ...half, outcome: "handover", reason: "partial_passed", summary: MISSING });
    expect(inbox([passed]).open).toEqual([passed]);
    expect(teamReason("partial_passed")).toBe("Half answered: customer passed on the rest");
    expect(passToTeam([passed], "h1")).toEqual([passed]);
  });

  it("control: Yes without passing on is resolved and billed", () => {
    expect(bill(setFeedback([half], "h1", "yes"))).toMatchObject({ resolved: 1, firstLineBillCents: 50 });
  });

  // Owner rule, 7 Dec: a conversation that went to a person is never billed.
  it("Yes, then pass on: not billed", () => {
    const events = passToTeam(setFeedback([half], "h1", "yes"), "h1");
    expect(events[0]).toMatchObject({ outcome: "handover", reason: "partial_passed", feedback: "yes" });
    expect(bill(events)).toMatchObject(NEVER_BILLED);
  });

  it("pass on, then Yes: not billed", () => {
    const events = setFeedback(passToTeam([half], "h1"), "h1", "yes");
    expect(events[0]).toMatchObject({ outcome: "handover", reason: "partial_passed", feedback: "yes" });
    expect(bill(events)).toMatchObject(NEVER_BILLED);
  });

  it("after both, in either order: the team line, 'glad that helped', and notes that say nothing is billed", () => {
    for (const events of [
      passToTeam(setFeedback([half], "h1", "yes"), "h1"),
      setFeedback(passToTeam([half], "h1"), "h1", "yes"),
    ]) {
      const shown = replyFor(events[0], TITLES);
      expect(shown.offer).toEqual({ text: REST });
      expect(shown.passed).toEqual({ text: TEAM, note: REST_ASKED_NOTE });
      expect(shown.followUp?.text).toBe("Great, glad that helped.");
      expect(shown.followUp?.note).toBe("You clicked Yes, but this also went to a person, so nothing is billed.");
      expect(shown.followUp?.note).not.toBe(PLAIN_YES_NOTE);
    }
  });

  it("No instead: the whole question goes to the team as usual, and the offer is gone", () => {
    const events = setFeedback([half], "h1", "no");
    expect(events[0]).toMatchObject({ reason: "customer_said_no", summary: QUESTION });
    const shown = replyFor(events[0], TITLES);
    expect(shown.offer).toBeUndefined();
    expect(shown.passed).toBeUndefined();
    expect(bill(events)).toMatchObject(NEVER_BILLED);
  });

  it("pass on, then No: one ticket for the whole question, not billed", () => {
    const events = setFeedback(passToTeam([half], "h1"), "h1", "no");
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ reason: "customer_said_no", summary: QUESTION });
    expect(replyFor(events[0], TITLES).passed).toBeUndefined();
    expect(bill(events)).toMatchObject(NEVER_BILLED);
  });

  // Step 83b (owner decision 8 Dec): a typed yes now does what the button does.
  // (Until then it passed nothing on.)
  const [clicked] = passToTeam([half], "h1");

  it.each(YES_WORDS)("a typed %j passes the rest on, exactly like the button", (word) => {
    const after = yesToOffer([half], word);
    expect(after).toEqual([{ ...clicked, typedYes: word }]);
    expect(inbox(after!).open).toEqual(after);
    expect(bill(after!)).toMatchObject(NEVER_BILLED);
    expect(questionsToday(after!, NOW)).toBe(1);
  });

  it("shows what was typed, between the offer and the team line", () => {
    const [event] = yesToOffer([half], "  Yes, please! ")!;
    const shown = replyFor(event, TITLES);
    expect(shown.offer).toEqual({ text: REST });
    expect(shown.passed).toEqual({ text: TEAM, note: REST_ASKED_NOTE, typed: "Yes, please!" });
    expect(reload([event])).toEqual([event]);
    // A click types nothing.
    expect(replyFor(clicked, TITLES).passed).toEqual({ text: TEAM, note: REST_ASKED_NOTE });
  });

  const later = eventFromResponse("h3", AT, "Hi", { outcome: "smalltalk", message: "m" });
  it.each([
    // After Yes the chat says "Great, glad that helped.", so the offer is no longer the last reply.
    ["Yes was already clicked", setFeedback([half], "h1", "yes")],
    ["No was clicked", setFeedback([half], "h1", "no")],
    ["the rest was already passed on", [clicked]],
    ["another message came after the offer", [half, later]],
    ["the answer was a full one", [full]],
  ] as [string, ChatEvent[]][])("'ok' is sent as usual when %s", (_name, events) => {
    expect(yesToOffer(events, "ok")).toBeNull();
  });

  it.each(["no", "yes, how do I send an invoice?", "thanks"])("%j after the offer is sent as usual", (message) => {
    expect(yesToOffer([half], message)).toBeNull();
  });

  // Step 83b: once passed on, nothing may still say it can be billed.
  it("before passing on, the first demo note is the usual one", () => {
    expect(replyFor(half, TITLES).note).toBe(demoNote("answered"));
    expect(replyFor(half, TITLES).note).toContain("billed only if the customer clicks Yes");
  });

  it.each([
    ["a click", [clicked]],
    ["a typed yes", yesToOffer([half], "yes")!],
    ["Yes, then a click", passToTeam(setFeedback([half], "h1", "yes"), "h1")],
    ["a click, then Yes", setFeedback([clicked], "h1", "yes")],
  ] as [string, ChatEvent[]][])("passed on by %s: no first demo note, only notes that say nothing is billed", (_name, events) => {
    const shown = replyFor(events[0], TITLES);
    expect(shown.note).toBeUndefined();
    expect(shown.passed?.note).toBe(REST_ASKED_NOTE);
    expect(everythingShown(events[0])).not.toContain("billed only if");
  });
});
