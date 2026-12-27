// Step 120 (night of 27 Dec, walk findings 7 and 9): the things people type first that are
// not a question yet get a helpful reply from plain code, instead of going to the AI and
// ending as a ticket or an off-topic refusal. Expected replies written by hand.
import { describe, expect, it, vi } from "vitest";
import { answerQuestion, type CallAi } from "../lib/answer";
import { articles } from "../lib/help-centre";
import { openerReply } from "../lib/openers";
import { matchingRules } from "../lib/rules";

const HERE = "Yes, I'm here. What do you need help with?";
const ABOUT =
  "I'm an AI assistant for Tallyfox support, not a person. I answer from the Tallyfox help centre and pass the rest to the team. Type \"human\" at any time to reach them.";
const TELL = "Of course. Tell me in a sentence what you were trying to do and what happened, for example \"My invoice won't send.\"";
const SORRY = "I'm sorry, that's frustrating. Tell me what went wrong, or type \"human\" and a person will take it.";
const WHICH = "Which part do you mean? Say it in a few words, for example \"the logo\" or \"the price\".";

const HERE_PHRASES = ["is anyone there", "is anybody there", "anyone there", "anyone?", "u there??", "are you there", "you there?", "hello?? is anyone there"];
const ABOUT_PHRASES = ["are you a bot?", "are you a robot", "are you an AI?", "is this a bot", "who are you?", "what are you", "what can you do?", "what can you help with"];
const TELL_PHRASES = [
  "i need help",
  "I need some help",
  "can you help me",
  "can you help me?",
  "i have a question",
  "I have a problem",
  "hello I have a problem",
  "hi, i need help",
  "something is wrong",
  "it doesn't work",
  "it's not working",
  "its not working",
];
const SORRY_PHRASES = ["this is useless", "THIS IS USELESS!!", "useless", "you're stupid", "youre useless", "wtf", "this is ridiculous"];
const WHICH_PHRASES = ["and that?", "and this?", "what about that?", "and that one?", "what about it"];

const ALL: [string, string][] = [
  ...HERE_PHRASES.map((p): [string, string] => [p, HERE]),
  ...ABOUT_PHRASES.map((p): [string, string] => [p, ABOUT]),
  ...TELL_PHRASES.map((p): [string, string] => [p, TELL]),
  ...SORRY_PHRASES.map((p): [string, string] => [p, SORRY]),
  ...WHICH_PHRASES.map((p): [string, string] => [p, WHICH]),
];

describe("openers answered by code", () => {
  it.each(ALL)("%j", (message, reply) => {
    expect(openerReply(message)).toBe(reply);
  });

  it.each([
    "I need help with my invoice",
    "can you help me change the VAT rate",
    "are you a real person?",
    "it doesn't work when I export",
    "and the Team plan?",
    "Your bot is useless.",
    "help",
    "hello",
    "how do I send an invoice?",
    "",
  ])("%j is left to the normal way", (message) => {
    expect(openerReply(message)).toBeNull();
  });

  it("no phrase can fire a hard rule", () => {
    for (const [message] of ALL) expect(matchingRules(message), message).toEqual([]);
  });

  it("no question in evals/cases.json that expects anything but small talk is caught", async () => {
    const { cases } = (await import("../evals/cases.json")).default as { cases: { id: string; question: string; expected: string }[] };
    expect(cases.length).toBeGreaterThan(100);
    expect(cases.filter((c) => c.expected !== "smalltalk" && openerReply(c.question) !== null).map((c) => c.id)).toEqual([]);
  });

  it("after an answer, \"it doesn't work\" is about that answer and goes the normal way", () => {
    expect(openerReply("it doesn't work", { followsAnswer: true })).toBeNull();
    expect(openerReply("and that?", { followsAnswer: true })).toBe(WHICH);
    expect(openerReply("this is useless", { followsAnswer: true })).toBe(SORRY);
  });
});

describe("in the answer step", () => {
  const deps = (callAi: CallAi, aiEnabled = "true", history?: unknown) => ({ callAi, articles, aiEnabled, history });

  it.each(["true", "false"])("no AI call, also while the AI is switched off (%s)", async (enabled) => {
    const ai = vi.fn<CallAi>();
    expect(await answerQuestion("are you a bot?", deps(ai, enabled))).toStrictEqual({ outcome: "smalltalk", message: ABOUT });
    expect(ai).not.toHaveBeenCalled();
  });

  it("\"and that?\" after an answer asks which part, without the AI", async () => {
    const ai = vi.fn<CallAi>();
    const history = [{ question: "What does Solo cost?", reply: "€9 per month.", answered: true }];
    expect(await answerQuestion("and that?", deps(ai, "true", history))).toStrictEqual({ outcome: "smalltalk", message: WHICH });
    expect(ai).not.toHaveBeenCalled();
  });

  it("a hard rule still wins", async () => {
    const ai = vi.fn<CallAi>();
    expect((await answerQuestion("I need help, I was charged twice", deps(ai))).outcome).toBe("handover");
    expect((await answerQuestion("are you a real person?", deps(ai))).outcome).toBe("handover");
  });
});
