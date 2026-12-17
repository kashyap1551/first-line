import { describe, expect, it, vi } from "vitest";
import { answerQuestion, type CallAi } from "../lib/answer";
import { billingSummary } from "../lib/billing";
import { replyFor } from "../lib/chat-messages";
import { eventFromResponse, questionsToday } from "../lib/chat-store";
import { articles } from "../lib/help-centre";
import { matchingRules } from "../lib/rules";
import { isYes, smallTalk } from "../lib/smalltalk";
import { inbox } from "../lib/team-inbox";

// Step 95, point 1 (Chinmay's instruction, 15 Dec). On the live site "can you wait for some time" was
// treated as off-topic and offered "Pass to the team". Waiting and pausing messages ("wait",
// "one moment", "hold on", "give me a minute", "brb", in English and German), and thanks-type
// messages in German, now get a short reply from code: no AI, not counted, not billed, no handover.
// The reply is Chinmay's own wording. Every phrase and expected result below is written out by
// hand from his instruction; none is read from the code. Fake AI only.

const WAIT = "Sure, take your time. Ask whenever you're ready.";
// Since Step 115 thanks gets the same reply as a greeting.
const THANKS = "I'm here to help with Tallyfox. What would you like to know?";
const OKAY = "Great. Anything else I can help with?";
const GOODBYE = "Bye! If anything else comes up, just ask here.";

const ENGLISH_WAITING = [
  "wait",
  "wait a moment",
  "wait a minute",
  "wait a sec",
  "wait please",
  "please wait",
  "hold on",
  "hold on a sec",
  "hold on please",
  "hang on",
  "one moment",
  "one moment please",
  "one minute",
  "one sec",
  "one second",
  "just a moment",
  "just a second",
  "give me a minute",
  "give me a moment",
  "give me some time",
  "brb",
  "be right back",
  "can you wait",
  "can you wait for some time", // the message Chinmay found on the live site, 15 Dec
  "can you wait a moment",
  "could you wait for a minute",
  "can you please wait a bit",
  "could you please hold on a second",
  "can you hold on",
];

const GERMAN_WAITING = [
  "warte",
  "warte mal",
  "warte kurz",
  "warte bitte",
  "warten",
  "bitte warten",
  "moment",
  "moment mal",
  "moment bitte",
  "einen moment",
  "einen moment bitte",
  "einen augenblick",
  "eine sekunde",
  "eine minute",
  "gib mir eine minute",
  "gib mir einen moment",
  "gib mir etwas zeit",
  "kannst du warten",
  "kannst du kurz warten",
  "kannst du bitte einen moment warten",
  "können sie warten",
  "können sie bitte kurz warten",
  "könnten sie einen moment warten",
  "bin gleich zurück",
  "bin gleich wieder da",
];

// The thanks-type words of the instruction ("ok", "got it", "thanks") already had replies in English
// (Step 81, 8 Dec). They stay as they are; German gets the same replies.
const ENGLISH_THANKS_TYPE: [string, string][] = [
  ["ok", OKAY],
  ["okay", OKAY],
  ["got it", OKAY],
  ["thanks", THANKS],
  ["thank you", THANKS],
];

const GERMAN_THANKS: string[] = [
  "danke",
  "danke schön",
  "dankeschön",
  "danke schoen",
  "danke sehr",
  "danke dir",
  "danke euch",
  "vielen dank",
  "vielen dank für die hilfe",
  "danke für die hilfe",
  "besten dank",
  "herzlichen dank",
];

const GERMAN_ACKNOWLEDGEMENTS: string[] = ["alles klar", "verstanden", "super", "perfekt", "prima", "in ordnung"];

describe("waiting and pausing, in English", () => {
  it.each(ENGLISH_WAITING)("%j gets the waiting reply", (message) => {
    expect(smallTalk(message)).toBe(WAIT);
  });
});

describe("waiting and pausing, in German", () => {
  it.each(GERMAN_WAITING)("%j gets the waiting reply", (message) => {
    expect(smallTalk(message)).toBe(WAIT);
  });
});

describe("thanks-type messages", () => {
  it.each(ENGLISH_THANKS_TYPE)("English %j keeps its approved reply", (message, reply) => {
    expect(smallTalk(message)).toBe(reply);
  });

  it.each(GERMAN_THANKS)("German thanks %j gets the thanks reply", (message) => {
    expect(smallTalk(message)).toBe(THANKS);
  });

  it.each(GERMAN_ACKNOWLEDGEMENTS)("German %j gets the acknowledgement reply", (message) => {
    expect(smallTalk(message)).toBe(OKAY);
  });

  it("German 'ok' and 'okay' are the same words as in English", () => {
    expect(smallTalk("ok")).toBe(OKAY);
    expect(smallTalk("okay")).toBe(OKAY);
  });
});

describe("letter case, punctuation, emoji and extra spaces are ignored", () => {
  it.each([
    ["Can you wait for some time?", WAIT],
    ["  CAN   YOU WAIT for some time?? ", WAIT],
    ["Wait!", WAIT],
    ["hold on... ⏳", WAIT],
    ["One moment, please.", WAIT],
    ["brb 🙏", WAIT],
    ["Moment bitte!", WAIT],
    ["Einen Moment, bitte.", WAIT],
    ["Kannst du kurz warten?", WAIT],
    ["Danke!", THANKS],
    ["Vielen Dank 🙏", THANKS],
    ["Alles klar 👍", OKAY],
  ])("%j", (message, reply) => {
    expect(smallTalk(message)).toBe(reply);
  });
});

describe("German letters: ö, ü, ä and ß may be written out, and a letter typed as o plus a combining mark counts too", () => {
  it.each([
    ["koennen sie warten", WAIT],
    ["können sie warten", WAIT],
    ["KÖNNEN SIE WARTEN", WAIT],
    ["ko\u0308nnen sie warten", WAIT], // o + combining dots, as some keyboards type it
    ["bin gleich zurueck", WAIT],
    ["bin gleich zurück", WAIT],
    ["danke schoen", THANKS],
    ["Danke schön!", THANKS],
    ["vielen dank fuer die hilfe", THANKS],
    ["Vielen Dank für die Hilfe", THANKS],
  ])("%j", (message, reply) => {
    expect(smallTalk(message)).toBe(reply);
  });
});

describe("a long message is checked quickly and still needs every word on the list", () => {
  it("a message of waiting words only, up to the 500-character limit, is waiting", () => {
    expect(smallTalk("wait ".repeat(99).trim())).toBe(WAIT);
  });

  it("the same with one other word at the end is not small talk", () => {
    expect(smallTalk(`${"wait ".repeat(98)}invoices`)).toBeNull();
  });
});

describe("several phrases in one message: waiting wins, then goodbye, thanks, greeting, acknowledgement", () => {
  it.each([
    ["ok, one moment", WAIT],
    ["thanks, brb", WAIT],
    ["one moment, thanks", WAIT],
    ["bye, brb", WAIT],
    ["wait, ok", WAIT],
    ["danke, einen moment", WAIT],
    ["ok, thanks, bye", GOODBYE],
    ["danke, alles klar", THANKS],
  ])("%j", (message, reply) => {
    expect(smallTalk(message)).toBe(reply);
  });
});

describe("the same words inside a real question are not small talk", () => {
  it.each([
    "Wait, how do I change my invoice numbers?",
    "Hold on, can I pay with PayPal?",
    "One moment, how do I export my data?",
    "Give me a minute to think about how invoice numbers work",
    "Can you wait for a client to accept an estimate before it is sent?",
    "How long does a payout wait?",
    "Please wait for the payment, then how do I send a reminder?",
    "Thanks, but how do I export my data?",
    "Moment, wie ändere ich meine Rechnungsnummer?",
    "Warte, wie exportiere ich meine Daten?",
    "Danke, wie exportiere ich meine Daten?",
    "Kannst du warten bis ich mein Logo hochgeladen habe?",
    // Words that are not on the list stay out, also next to a waiting word.
    "wait for it",
    "one moment of silence",
    "brb coffee",
    "danke aber",
    "moment mal, was?",
    "hold",
    "give me",
    "can you",
    "einen",
  ])("%j", (message) => {
    expect(smallTalk(message)).toBeNull();
  });

  it("no waiting or German thanks phrase can fire a hard rule", () => {
    const all = [...ENGLISH_WAITING, ...GERMAN_WAITING, ...GERMAN_THANKS, ...GERMAN_ACKNOWLEDGEMENTS];
    for (const message of all) expect(matchingRules(message), message).toEqual([]);
  });
});

const deps = (callAi: CallAi, aiEnabled = "true") => ({ callAi, articles, aiEnabled });

describe("the answer step", () => {
  it.each([
    "can you wait for some time",
    "Can you wait for some time?",
    "wait",
    "one moment",
    "hold on",
    "give me a minute",
    "brb",
    "Moment bitte",
    "Bin gleich zurück",
  ])("%j is answered by code, with no AI call", async (message) => {
    const ai = vi.fn<CallAi>();
    expect(await answerQuestion(message, deps(ai))).toStrictEqual({ outcome: "smalltalk", message: WAIT });
    expect(ai).not.toHaveBeenCalled();
  });

  it.each([
    ["Danke", THANKS],
    ["Vielen Dank für die Hilfe", THANKS],
    ["alles klar", OKAY],
    ["ok", OKAY],
    ["got it", OKAY],
    ["thanks", THANKS],
  ])("%j is answered by code, with no AI call", async (message, reply) => {
    const ai = vi.fn<CallAi>();
    expect(await answerQuestion(message, deps(ai))).toStrictEqual({ outcome: "smalltalk", message: reply });
    expect(ai).not.toHaveBeenCalled();
  });

  it("answers a waiting message even while the AI is switched off, so it never makes a ticket", async () => {
    const ai = vi.fn<CallAi>();
    expect(await answerQuestion("can you wait for some time", deps(ai, "false"))).toEqual({ outcome: "smalltalk", message: WAIT });
    expect(ai).not.toHaveBeenCalled();
  });

  it("answers a waiting message that follows an AI answer too (it is not a follow-up question)", async () => {
    const ai = vi.fn<CallAi>();
    const history = [{ question: "Can I pay with PayPal?", reply: "Yes.", answered: true }];
    expect(await answerQuestion("hold on", { ...deps(ai), history })).toEqual({ outcome: "smalltalk", message: WAIT });
    expect(ai).not.toHaveBeenCalled();
  });

  it.each([
    ["wait, I want my money back", "billing_dispute"],
    ["hold on, I was hacked", "security"],
    ["one moment, let me speak to a human", "asked_for_human"],
  ])("hard rules come first: %j goes to a person", async (question, reason) => {
    const ai = vi.fn<CallAi>();
    expect(await answerQuestion(question, deps(ai))).toMatchObject({ outcome: "handover", reason, summary: question });
    expect(ai).not.toHaveBeenCalled();
  });

  it.each([
    "Wait, how do I change my invoice numbers?",
    "Hold on, can I pay with PayPal?",
    "Thanks, but how do I export my data?",
    "Danke, wie exportiere ich meine Daten?",
  ])("the same words inside a real question: %j still goes to the AI", async (question) => {
    const ai = vi.fn<CallAi>(async () => "not json");
    await answerQuestion(question, deps(ai));
    expect(ai).toHaveBeenCalledTimes(1);
  });
});

describe("in the browser: no ticket, no bill, not counted, no offer to pass it on", () => {
  const NOW = new Date(2026, 11, 15, 15, 0);
  const AT = new Date(2026, 11, 15, 14, 0).toISOString();
  const wait = eventFromResponse("w1", AT, "can you wait for some time", { outcome: "smalltalk", message: WAIT });

  it("the customer reads the reply, with no buttons and no team line", () => {
    const reply = replyFor(wait, {});
    expect(reply.text).toBe(WAIT);
    expect(reply.evidence).toBeUndefined();
    expect(reply.feedback).toBeUndefined();
    expect(reply.passButton).toBeUndefined();
    expect(reply.followUp).toBeUndefined();
    expect(reply.after).toBeUndefined();
  });

  it("makes no ticket", () => {
    expect(inbox([wait])).toEqual({ open: [], done: [] });
  });

  it("is not in the billing totals and does not count toward the 20-a-day limit", () => {
    expect(billingSummary([wait], NOW, 50)).toMatchObject({
      billable: 0,
      notCounted: 0,
      resolved: 0,
      unconfirmed: 0,
      handedOver: 0,
      offTopic: 0,
      firstLineBillCents: 0,
      marketBillCents: 0,
    });
    expect(questionsToday([wait], NOW)).toBe(0);
  });

  it("while an offer to pass it on is open, a waiting message is not a yes, so nothing is passed on", () => {
    for (const message of ["can you wait for some time", "one moment", "hold on", "brb", "danke", "moment bitte", "alles klar"]) {
      expect(isYes(message), message).toBe(false);
    }
  });
});
