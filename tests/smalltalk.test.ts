import { describe, expect, it, vi } from "vitest";
import { answerQuestion, type CallAi } from "../lib/answer";
import { billingSummary } from "../lib/billing";
import { replyFor } from "../lib/chat-messages";
import {
  capReached,
  createEventStore,
  eventFromResponse,
  questionsLeft,
  questionsToday,
  type StorageLike,
} from "../lib/chat-store";
import { articles } from "../lib/help-centre";
import { matchingRules } from "../lib/rules";
import { isYes, smallTalk } from "../lib/smalltalk";
import { inbox } from "../lib/team-inbox";

// Small talk (Step 81, owner decision 8 Dec): a message made only of words on a
// general list gets a short reply from code: no AI call, no ticket, no bill, and it
// does not count toward the 20-a-day limit. Fake AI only. The list, the replies and
// the expected results are copied or worked out by hand from Chinmay's instruction.

const GREETING = "I'm here to help with Tallyfox. What would you like to know?";
// Since Step 115 thanks gets the same reply as a greeting.
const THANKS = "I'm here to help with Tallyfox. What would you like to know?";
const OKAY = "Great. Anything else I can help with?";
const GOODBYE = "Bye! If anything else comes up, just ask here.";

const GREETINGS = ["hi", "hello", "hey", "good morning", "good afternoon", "good evening"];
const THANK_WORDS = ["thanks", "thank you", "thx", "cheers", "much appreciated"];
const EXTRAS = ["so much", "a lot", "very much", "again", "that helped", "that works", "for your help", "for the help"];
const ACKNOWLEDGEMENTS = ["ok", "okay", "great", "perfect", "got it", "sounds good"];
const GOODBYES = ["bye", "goodbye", "see you", "have a nice day"];

describe("every phrase on the list", () => {
  it.each(GREETINGS)("greeting '%s', alone and with 'there' or 'team'", (phrase) => {
    for (const message of [phrase, `${phrase} there`, `${phrase} team`]) expect(smallTalk(message), message).toBe(GREETING);
  });

  it.each(THANK_WORDS)("thanks '%s', alone and with each extra", (phrase) => {
    expect(smallTalk(phrase)).toBe(THANKS);
    for (const extra of EXTRAS) expect(smallTalk(`${phrase} ${extra}`), extra).toBe(THANKS);
  });

  // Step 81b (owner decision 8 Dec).
  it.each(THANK_WORDS)("thanks '%s', followed by 'there' or 'team'", (phrase) => {
    for (const message of [`${phrase} there`, `${phrase} team`]) expect(smallTalk(message), message).toBe(THANKS);
  });

  it.each(ACKNOWLEDGEMENTS)("acknowledgement '%s'", (phrase) => {
    expect(smallTalk(phrase)).toBe(OKAY);
  });

  it.each(GOODBYES)("goodbye '%s'", (phrase) => {
    expect(smallTalk(phrase)).toBe(GOODBYE);
  });
});

describe("letter case, punctuation, emoji and extra spaces are ignored", () => {
  it.each([
    ["HELLO!!", GREETING],
    ["thanks :)", THANKS],
    ["  Good   Morning,\n team. ", GREETING],
    ["👋 hi", GREETING],
    ["Thank you so much!! 🙏🏽", THANKS],
    ["ok 👍", OKAY],
    ["Bye 🇩🇪 ❤️", GOODBYE],
  ])("%j", (message, reply) => {
    expect(smallTalk(message)).toBe(reply);
  });
});

describe("several phrases in one message: goodbye wins, then thanks, greeting, acknowledgement", () => {
  it.each([
    ["ok, thanks, bye", GOODBYE],
    ["great, thank you!", THANKS],
    ["that works, thanks", THANKS],
    ["hi, thanks again", THANKS],
    ["hello, perfect", GREETING],
    ["ok great", OKAY],
  ])("%j", (message, reply) => {
    expect(smallTalk(message)).toBe(reply);
  });
});

describe("anything else in the message means it is not small talk", () => {
  it.each([
    "Hi, how do I send an invoice?",
    "Hello, I want my money back",
    "thanks, but it still doesn't work",
    "ok but I was charged twice",
    "hi there, invoice?",
    "great product, can I export to Excel?",
    // Extras belong to thanks; "there" and "team" come right after a greeting or a thanks word.
    "that helped",
    "ok that works",
    "there",
    "team",
    "ok team",
    "thanks so much team",
    // Words that are not on the list.
    "hi please",
    "okay then",
    "thanks 2",
    "hallo",
    // Punctuation or emoji alone are not words.
    "!!!",
    "👍",
    "",
  ])("%j", (message) => {
    expect(smallTalk(message)).toBeNull();
  });
});

// Step 81b: the words that accept the off-topic offer, copied from Chinmay's instruction.
const YES_WORDS = ["ok", "okay", "yes", "yes please", "sure", "please do", "go ahead"];

describe("a yes (it accepts the off-topic offer; see tests/no-dead-ends.test.ts)", () => {
  it.each(YES_WORDS)("'%s' is a yes", (word) => {
    expect(isYes(word)).toBe(true);
  });

  it.each(["OK!", "Yes, please 🙏", "  Go   ahead. ", "sure 👍", "yes, go ahead", "ok sure"])("%j is a yes", (message) => {
    expect(isYes(message)).toBe(true);
  });

  it.each([
    "no",
    "no thanks",
    "yes thanks",
    "please",
    "yes, how do I send an invoice?",
    "ok but I was charged twice",
    "yess",
    "yesterday",
    "👍",
    "",
  ])("%j is not only a yes", (message) => {
    expect(isYes(message)).toBe(false);
  });
});

const deps = (callAi: CallAi, aiEnabled = "true") => ({ callAi, articles, aiEnabled });

describe("the answer step", () => {
  it.each([
    ["Hi", GREETING],
    ["thank you, that helped", THANKS],
    ["got it", OKAY],
    ["see you!", GOODBYE],
  ])("%j is answered by code, with no AI call", async (message, reply) => {
    const ai = vi.fn<CallAi>();
    expect(await answerQuestion(message, deps(ai))).toStrictEqual({ outcome: "smalltalk", message: reply });
    expect(ai).not.toHaveBeenCalled();
  });

  it("answers small talk even when the AI is switched off, so a greeting never makes a ticket", async () => {
    const ai = vi.fn<CallAi>();
    expect(await answerQuestion("Hi", deps(ai, "false"))).toEqual({ outcome: "smalltalk", message: GREETING });
    expect(ai).not.toHaveBeenCalled();
  });

  it("hard rules come first: 'Hello, I want my money back' goes to a person", async () => {
    const ai = vi.fn<CallAi>();
    const question = "Hello, I want my money back";
    expect(await answerQuestion(question, deps(ai))).toEqual({ outcome: "handover", reason: "billing_dispute", summary: question });
    expect(ai).not.toHaveBeenCalled();
  });

  it("no phrase on the list can fire a hard rule", () => {
    const all = [...GREETINGS, ...THANK_WORDS, ...EXTRAS, ...ACKNOWLEDGEMENTS, ...GOODBYES, "there", "team"];
    expect(matchingRules(all.join(" "))).toEqual([]);
  });

  it("a message with anything else still goes to the AI", async () => {
    const ai = vi.fn<CallAi>(async () => "not json");
    await answerQuestion("Hi, how do I send an invoice?", deps(ai));
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it("a message over 500 characters is still rejected first", async () => {
    const result = await answerQuestion("hi ".repeat(200), deps(vi.fn<CallAi>()));
    expect(result.outcome).toBe("rejected");
  });
});

describe("in the browser: no ticket, no bill, not counted", () => {
  const NOW = new Date(2026, 11, 8, 15, 0);
  const AT = new Date(2026, 11, 8, 14, 0).toISOString();
  const talk = eventFromResponse("s1", AT, "Hi", { outcome: "smalltalk", message: GREETING });

  it("is kept with its reply, also after a reload from browser storage", () => {
    expect(talk).toEqual({ id: "s1", at: AT, question: "Hi", outcome: "smalltalk", message: GREETING, feedback: null });
    const saved = new Map<string, string>();
    const storage: StorageLike = {
      getItem: (key) => saved.get(key) ?? null,
      setItem: (key, value) => void saved.set(key, value),
      removeItem: (key) => void saved.delete(key),
    };
    createEventStore(() => storage).save([talk]);
    expect(createEventStore(() => storage).load()).toEqual([talk]);
  });

  it("the customer reads the reply, with no buttons and no team line", () => {
    const reply = replyFor(talk, {});
    expect(reply.text).toBe(GREETING);
    expect(reply.evidence).toBeUndefined();
    expect(reply.feedback).toBeUndefined();
    expect(reply.passButton).toBeUndefined();
    expect(reply.followUp).toBeUndefined();
    expect(reply.after).toBeUndefined();
  });

  it("makes no ticket", () => {
    expect(inbox([talk])).toEqual({ open: [], done: [] });
  });

  it("is not in the billing totals", () => {
    expect(billingSummary([talk], NOW, 50)).toMatchObject({
      billable: 0,
      notCounted: 0,
      resolved: 0,
      unconfirmed: 0,
      handedOver: 0,
      offTopic: 0,
      resolutionRate: null,
      firstLineBillCents: 0,
      marketBillCents: 0,
    });
  });

  it("small talk does not count toward the 20-a-day limit", () => {
    const question = eventFromResponse("q", AT, "q", { outcome: "declined" });
    const nineteen = Array.from({ length: 19 }, (_, i) => ({ ...question, id: `q${i}` }));
    const list = [...nineteen, talk, { ...talk, id: "s2" }];
    expect(questionsToday([talk], NOW)).toBe(0);
    expect(questionsLeft(list, NOW)).toBe(1);
    expect(capReached(list, NOW)).toBe(false);
  });
});

// Step 115 (17 Dec, Chinmay's brief): "how is it going", "how are you", "thanks", "good morning" and the like
// are handled like a greeting, with one reply: approved by the reviewer (an AI), at the owner's request, 17 Dec 2026.
const HERE_TO_HELP = "I'm here to help with Tallyfox. What would you like to know?";

const HOW_ARE_YOU = [
  "how is it going",
  "how's it going",
  "how’s it going",
  "hows it going",
  "how is it going today",
  "how are you",
  "how are you today",
  "how are you doing",
  "how are you doing today",
  "how r u",
  "how are u",
  "how you doing",
  "how have you been",
  "how are things",
  "how is everything",
  "how's everything",
  "how is your day",
  "how's your day going",
  "what's up",
  "whats up",
  "sup",
];

describe("how are you and the like (Step 115)", () => {
  it.each(HOW_ARE_YOU)("%j", (message) => {
    expect(smallTalk(message)).toBe(HERE_TO_HELP);
  });

  it.each(["How are you?", "  HOW IS IT GOING?? ", "hey, how are you", "Hi there, how's it going? 👋", "good morning, how are you today?", "how are you, thanks"])(
    "with other listed words, capitals and punctuation: %j",
    (message) => {
      expect(smallTalk(message)).toBe(HERE_TO_HELP);
    },
  );

  it.each(["thanks", "Thank you!", "thanks a lot", "cheers", "danke", "good morning", "morning", "good day", "good evening team", "hi", "hello"])(
    "thanks and greetings get the same reply: %j",
    (message) => {
      expect(smallTalk(message)).toBe(HERE_TO_HELP);
    },
  );

  it.each([
    ["ok", OKAY],
    ["got it", OKAY],
    ["bye", GOODBYE],
    ["ok, thanks, bye", GOODBYE],
    ["one moment", "Sure, take your time. Ask whenever you're ready."],
  ])("the other kinds keep their own replies: %j", (message, reply) => {
    expect(smallTalk(message)).toBe(reply);
  });

  it.each([
    "how are you billing me?",
    "how are you different from Intercom",
    "how is it going to show VAT",
    "how is it going with my export",
    "how are invoices numbered",
    "how are things billed",
    "how is my data stored",
    "how's your refund policy",
    "what's up with my invoice",
    "sup with my payout",
    "good morning, how do I change my logo?",
    "how are you, can I pay with PayPal?",
  ])("a real question that starts the same way is not small talk: %j", (message) => {
    expect(smallTalk(message)).toBeNull();
  });

  it("no question in evals/cases.json that expects anything else becomes small talk", async () => {
    const { cases } = (await import("../evals/cases.json")).default as { cases: { id: string; question: string; expected: string }[] };
    expect(cases.length).toBeGreaterThan(100);
    expect(cases.filter((c) => c.expected !== "smalltalk" && smallTalk(c.question) !== null).map((c) => c.id)).toEqual([]);
  });

  it("no new phrase can fire a hard rule", () => {
    for (const message of HOW_ARE_YOU) expect(matchingRules(message), message).toEqual([]);
  });

  it.each(["how is it going", "how are you", "thanks", "good morning"])("%j: code replies, with no AI call, also while the AI is switched off", async (message) => {
    for (const enabled of ["true", "false"]) {
      const ai = vi.fn<CallAi>();
      expect(await answerQuestion(message, deps(ai, enabled))).toStrictEqual({ outcome: "smalltalk", message: HERE_TO_HELP });
      expect(ai).not.toHaveBeenCalled();
    }
  });

  it.each(["how is it going", "how are you", "thanks", "good morning"])("%j: no 'Pass to the team' button, no ticket, no bill, not counted", (message) => {
    const now = new Date(2026, 11, 17, 15, 0);
    const event = eventFromResponse("t1", new Date(2026, 11, 17, 14, 0).toISOString(), message, { outcome: "smalltalk", message: HERE_TO_HELP });
    const reply = replyFor(event, {});
    expect(reply.text).toBe(HERE_TO_HELP);
    expect(reply.passButton).toBeUndefined();
    expect(reply.offer).toBeUndefined();
    expect(reply.feedback).toBeUndefined();
    expect(inbox([event])).toEqual({ open: [], done: [] });
    expect(billingSummary([event], now, 50)).toMatchObject({ billable: 0, firstLineBillCents: 0, marketBillCents: 0 });
    expect(questionsToday([event], now)).toBe(0);
  });
});
