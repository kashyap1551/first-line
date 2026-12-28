import { describe, expect, it, vi } from "vitest";
import { answerQuestion, type CallAi } from "../lib/answer";
import { articles } from "../lib/help-centre";
import { openerReply } from "../lib/openers";

// Step 133: what a stranger types in the first ten seconds. A greeting and plain anger are answered
// by code, so that nobody who is cross gets "I can only help with questions about Tallyfox".

const SORRY = 'I\'m sorry, that\'s frustrating. Tell me what went wrong, or type "human" and a person will take it.';
const answered = [{ question: "How do I add my logo?", reply: "Open Settings.", answered: true }];

async function say(question: string, history?: unknown) {
  const callAi = vi.fn<CallAi>(async () => {
    throw new Error("no AI here");
  });
  const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
  const result = await answerQuestion(question, { callAi, articles, aiEnabled: "true", history });
  quiet.mockRestore();
  return { result, calls: callAi.mock.calls.length };
}

describe("plain anger gets a kind reply from code, with no AI", () => {
  it.each([
    "This is so useless!!",
    "you are useless",
    "you're not helping",
    "that doesn't help",
    "that does not help at all",
    "not helpful",
    "That's really not helpful.",
    "this sucks",
    "stupid bot",
    "worst support ever",
    "this is a joke",
    "are you kidding me?",
    "what the hell",
    "I'm really angry now",
    "I am so frustrated",
    "that didn't work",
    "still not working",
    "that's wrong",
    "no, that's not what I asked",
    "ugh",
    "terrible",
    "I give up",
  ])("%j", async (words) => {
    for (const history of [undefined, answered]) {
      const { result, calls } = await say(words, history);
      expect(result).toEqual({ outcome: "smalltalk", message: SORRY });
      expect(calls).toBe(0);
    }
  });
});

describe("anger with something to act on still goes the normal way", () => {
  it.each([
    ["this is useless, I want a human", "asked_for_human"],
    ["stupid bot, refund me", "billing_dispute"],
    ["this is a joke, my account was hacked", "security"],
    ["worst support ever, I will sue", "legal_complaint"],
  ])("%j is a hard rule", async (words, reason) => {
    const { result, calls } = await say(words);
    expect(result).toMatchObject({ outcome: "handover", reason });
    expect(calls).toBe(0);
  });

  it.each([
    "This is so useless, how do I send an invoice?",
    "that didn't work because the button is grey",
    "what is wrong with my logo upload",
    "so what is the price",
  ])("%j goes to the AI", async (words) => {
    expect(openerReply(words)).toBeNull();
    expect((await say(words)).calls).toBeGreaterThan(0);
  });

  it('small words like "so" are only left out for anger: "what can you really do" is not taken as a greeting-like question', () => {
    expect(openerReply("is anyone really there")).toBeNull();
    expect(openerReply("and that so")).toBeNull();
  });
});
