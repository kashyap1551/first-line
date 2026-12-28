import { describe, expect, it, vi } from "vitest";
import { answerQuestion, type CallAi } from "../lib/answer";
import { LIMITS } from "../lib/ai-config";
import { historyToSend } from "../lib/chat-messages";
import { addEvent, addReply, eventFromResponse, type ChatEvent } from "../lib/chat-store";
import { articles } from "../lib/help-centre";
import { openerReply } from "../lib/openers";
import { ownLine } from "../lib/own-voice";
import { privacyText } from "../lib/site-copy";
import { aiReplyJson } from "./ai-reply";

// Step 132: sentences of /privacy held against what the code really does. Each case states the
// sentence and then runs the code. The exact words are pinned in tests/site-pages.test.tsx.

const AT = "2026-12-28T10:00:00.000Z";
const page = privacyText();

/** An AI that always says it can't answer, and keeps what it was sent. */
function unsureAi() {
  const sent: string[] = [];
  const call = vi.fn<CallAi>(async ({ user }) => {
    sent.push(user);
    return aiReplyJson({ status: "needs_human", language: "en", answer: "", cited_ids: [], quote: "", handover_summary: "", unanswered: "", topic: "none" });
  });
  return { call, sent };
}

const ask = (question: string, callAi: CallAi, history?: unknown) =>
  answerQuestion(question, { callAi, articles, aiEnabled: "true", history });

/** The record the chat keeps for one question the server's code handles. */
async function recorded(question: string): Promise<ChatEvent> {
  const result = await ask(question, unsureAi().call);
  return eventFromResponse("id-1", AT, question, result);
}

describe('"A message answered by our code can still go to the AI later, as one of the last 2 turns"', () => {
  it.each(["I want a refund for last month", "Delete my personal data please", "thanks"])("%j: not at once, but with the next question", async (first) => {
    const ai = unsureAi();
    const event = await recorded(first);
    expect(ai.call).not.toHaveBeenCalled();

    await ask("How do I add my logo to an invoice?", ai.call, historyToSend([event], {}));
    expect(ai.sent[0]).toContain(first);
    expect(page).toContain("A message answered by our code can still go to the AI later, as one of the last 2 turns sent with your next question.");
  });
});

describe('"a message of one or two words" is answered by code "unless it follows an answer or is a help article\'s title you picked"', () => {
  it("on its own: no AI call", async () => {
    const ai = unsureAi();
    expect((await ask("credit notes", ai.call)).outcome).toBe("clarify");
    expect(ai.call).not.toHaveBeenCalled();
  });

  it("after an answer: it goes to the AI", async () => {
    const ai = unsureAi();
    await ask("credit notes", ai.call, [{ question: "How do I send an invoice?", reply: "Press Send.", answered: true }]);
    expect(ai.call).toHaveBeenCalled();
  });

  it("a picked title goes to the AI", async () => {
    const short = articles.find((a) => a.title.split(" ").length <= 2);
    const title = short?.title ?? "Two words";
    const list = short ? articles : [...articles, { id: "A99", title, category: "Test", body: "Two words." }];
    const ai = unsureAi();
    await answerQuestion(title, { callAi: ai.call, articles: list, aiEnabled: "true", fromTitle: true });
    expect(ai.call).toHaveBeenCalled();
  });

  it("is what the page says", () => {
    expect(page).toContain("so is a message of one or two words, unless it follows an answer or is a help article's title you picked.");
  });
});

describe('"if the AI isn\'t sure, your question is sent once more with other help articles. Only one of these happens"', () => {
  it("an unsure reply: two calls, the same question, other articles, and never a third", async () => {
    const ai = unsureAi();
    await ask("How do I change the colour and the currency on my invoices?", ai.call);
    expect(ai.sent).toHaveLength(2);
    const question = (user: string) => /<question>[\s\S]*?<\/question>/.exec(user)![0];
    const ids = (user: string) => [...user.matchAll(/<article id="(A\d+)">/g)].map((m) => m[1]);
    expect(question(ai.sent[1])).toBe(question(ai.sent[0]));
    expect(ids(ai.sent[1]).some((id) => !ids(ai.sent[0]).includes(id))).toBe(true);
    expect(page).toContain("if the AI isn't sure, your question is sent once more with other help articles. Only one of these happens for a question.");
  });
});

describe('"If the AI service is too busy to take a request, our server also tries that request again, up to two more times"', () => {
  it("two waits are set, so two more tries (tests/anthropic.test.ts runs them)", () => {
    expect(LIMITS.backoffMs).toHaveLength(2);
    expect(page).toContain("our server also tries that request again, up to two more times.");
  });
});

describe("what stays in your browser", () => {
  // Every field a record can hold, and the words on the page that tell the visitor about it. A new
  // field fails the type check until it is said here.
  const SAID: Record<keyof ChatEvent, string> = {
    id: "a random ID made in your browser",
    at: "the time of the reply",
    question: "the question and",
    outcome: "the reply:",
    reason: "the reason the question was passed to the team",
    answer: "the answer with the help articles it cites",
    cited_ids: "the help articles it cites",
    quotes: "the quoted sentences",
    quote: "the quoted sentences",
    summary: "with a short summary for them",
    article_ids: "the help articles offered for a very short message",
    offer_person: "for a question only partly answered",
    unanswered: "what the help articles didn't cover",
    message: "a short reply to a greeting",
    typedYes: "what you typed if you accepted an offer",
    urgent: "whether the message was marked urgent",
    safety_steps: "the help-article sentences shown with it",
    feedback: "whether you clicked Yes or No",
    done: "whether it is marked as done",
    takenBy: "which of the invented team has it",
    teamReply: "the reply written there",
  };

  it.each(Object.entries(SAID))("%s", (_field, words) => {
    expect(page).toContain(words);
  });

  it('"the rest of the record is never sent": what the team wrote back stays in the browser', async () => {
    const event = await recorded("I want a refund for last month");
    const answered = addReply(addEvent([], event), event.id, "Invented reply nobody else should see.", AT);
    expect(answered[0].teamReply).toBeDefined();
    expect(JSON.stringify(historyToSend(answered, {}))).not.toContain("nobody else should see");
  });
});

describe('the chat\'s own reply to "who can see this" says which questions reach the AI service', () => {
  // Every question meant for the AI goes there, also one it then can't answer.
  it.each([
    ["the demo's chat", openerReply("who can see this")!],
    ["the chat about your own articles", ownLine(openerReply("who can see this")!)],
  ])("%s", (_chat, reply) => {
    expect(reply).not.toContain("the AI answers");
    expect(reply).toContain("that go");
  });
});
