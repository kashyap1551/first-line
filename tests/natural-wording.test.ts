import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { answerQuestion, type CallAi, type RetryKind } from "../lib/answer";
import { historyToSend, replyFor, shownUncovered } from "../lib/chat-messages";
import { passToTeam, type ChatEvent } from "../lib/chat-store";
import type { Article } from "../lib/content";
import { readCases } from "../lib/eval-cases";
import { answerRetriesText, type ReportRow } from "../lib/eval-report";
import { articles } from "../lib/help-centre";
import { articlesFor, search } from "../lib/search";

// Step 114: two questions the help articles answer went to a person, because search never
// gave the AI their article ("invoice" is in many titles and counted as much as "logo").
// Before such a question goes to a person, the AI now gets a second look.
// Expected results worked out by hand. No network, no AI call.

const LOGO = "Can I put my logo on invoices and change the colour?";
const EXPORT = "How do I get all my invoices out as a file for my accountant?";

const article = (id: string, title: string, body: string): Article => ({ id, title, category: "Test", body });
const ids = (question: string, set: Article[], previous?: string) =>
  articlesFor(question, set, previous).map((r) => r.id);

// A word's weight is ln(1 + (N - n + 0.5) / (n + 0.5)): N articles, n of them holding the word.
// A title match counts 2 and a body match 1, as before.
describe("the articles the AI is given: a rare word counts for more than a common one", () => {
  // "zebra" is in 6 of the 7 articles: weight ln(1 + 1.5/6.5) = 0.21, so T01–T06 score 3 × 0.21 = 0.62.
  // "mango" is in 1 of the 7: weight ln(1 + 6.5/1.5) = 1.67, so T07 scores 1.67 with one body match.
  const set = [
    ...["T01", "T02", "T03", "T04", "T05", "T06"].map((id) => article(id, "Zebra", "Zebra")),
    article("T07", "Other", "Mango"),
  ];

  it("the old count leaves the only article with the rare word out", () => {
    expect(search("zebra mango", set).map((r) => r.id)).toEqual(["T01", "T02", "T03", "T04", "T05"]);
  });

  it("weighted, that article comes first", () => {
    expect(ids("zebra mango", set)).toEqual(["T07", "T01", "T02", "T03", "T04"]);
  });

  it("a title match still counts double", () => {
    expect(ids("zebra", [article("T01", "Alpha", "Zebra"), article("T02", "Zebra", "Alpha")])).toEqual(["T02", "T01"]);
  });

  it("a word that is in every article still finds them", () => {
    expect(ids("zebra", [article("T01", "Other", "Zebra"), article("T02", "Zebra", "Nothing")])).toEqual(["T02", "T01"]);
  });

  it("never returns an article that matches nothing", () => {
    const two = [article("T01", "Other", "Nothing"), article("T02", "Other", "Zebra")];
    expect(ids("zebra", two)).toEqual(["T02"]);
    expect(ids("giraffe", two)).toEqual([]);
  });
});

describe("the articles the AI is given: parts and the previous question keep their place", () => {
  // kiwi and plum are in 5 of 6 (weight 0.24), lime in all 6 (weight 0.07).
  // "kiwi plum lime": T01–T05 score 4 × 0.24 + 0.07 = 1.04, T06 scores 2 × 0.07 = 0.15, so it is 6th.
  const set = [
    ...["T01", "T02", "T03", "T04", "T05"].map((id) => article(id, "Kiwi Plum", "Lime")),
    article("T06", "Lime", "Nothing"),
  ];

  it("without parts the 6th article is left out", () => {
    expect(ids("kiwi plum lime", set)).toEqual(["T01", "T02", "T03", "T04", "T05"]);
  });

  it("as a part of its own, its best article gets a place", () => {
    expect(ids("kiwi plum and lime", set)).toEqual(["T01", "T06", "T02", "T03", "T04"]);
  });

  it("the previous question counts as a part, also when its article shares no word with the new one", () => {
    expect(ids("kiwi plum", set, "lime")).toEqual(["T06", "T01", "T02", "T03", "T04"]);
  });
});

// The first AI call is exactly as before. Only when the AI says it can't answer does it get a
// second look, with the articles a search that weighs rare words finds. (Giving every question
// those articles was tried first: C104, answered correctly until then, got a wrong answer.)

const reply = (fields: Record<string, unknown>) =>
  JSON.stringify({ status: "answered", language: "en", topic: "none", answer: "", cited_ids: [], quotes: [], handover_summary: "", unanswered: "", ...fields });
const answerFrom = (answer: string, quotes: [string, string][], unanswered = "") =>
  reply({ answer, cited_ids: quotes.map(([id]) => id), quotes: quotes.map(([article_id, quote]) => ({ article_id, quote })), unanswered });

const UNSURE = reply({ status: "needs_human", handover_summary: "First look." });
const HANDED_OVER = { outcome: "handover", reason: "ai_unsure", summary: "First look." };
const A01_LOGO: [string, string] = ["A01", "You can upload a logo (PNG or JPG, up to 2 MB), which appears on every invoice."];
const A08_NUMBERS: [string, string] = ["A08", "Tallyfox numbers invoices automatically in order."];
const A20_EXPORT: [string, string] = ["A20", "You can download your invoices, clients and payments as CSV files, and download all invoice PDFs as one ZIP file."];
const LOGO_ANSWER = answerFrom("Yes, you can upload a logo.", [A01_LOGO], "changing the colour");

/** A fake AI that gives these replies in turn. */
const fakeAi = (...replies: (string | Error)[]) => {
  let n = 0;
  return vi.fn<CallAi>(async () => {
    const next = replies[n++];
    if (next === undefined) throw new Error("more AI calls than expected");
    if (next instanceof Error) throw next;
    return next;
  });
};
const givenTo = (ai: ReturnType<typeof fakeAi>, call: number) =>
  [...ai.mock.calls[call][0].user.matchAll(/<article id="(A\d+)">/g)].map((m) => m[1]);
const ask = (question: string, ai: CallAi, deps: Partial<Parameters<typeof answerQuestion>[1]> = {}) =>
  answerQuestion(question, { callAi: ai, articles, aiEnabled: "true", ...deps });

describe("the first AI call is what it always was", () => {
  type Case = { id: string; question: string; history?: { question: string; reply: string }[] };
  const read = (file: string): Case[] => JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8")).cases;

  it.each([...read("../evals/cases.json"), ...read("../evals/natural-wording.json")])(
    "$id: the same articles as before this step",
    async (c) => {
      const ai = fakeAi("not json");
      const history = c.history?.map((turn) => ({ ...turn, answered: true }));
      await ask(c.question, ai, { history });
      // Hard rules, small talk and "Did you mean" never reach the AI.
      if (ai.mock.calls.length === 0) return;
      expect(givenTo(ai, 0)).toEqual(search(c.question, articles, c.history?.at(-1)?.question).map((r) => r.id));
    },
  );

  it("a question the AI answers first time is one call", async () => {
    const ai = fakeAi(answerFrom("Invoices are numbered automatically.", [A08_NUMBERS]));
    expect(await ask(LOGO, ai)).toMatchObject({ outcome: "answered", cited_ids: ["A08"] });
    expect(ai).toHaveBeenCalledTimes(1);
  });
});

describe("the two reported questions", () => {
  it.each([
    [LOGO, "A01"],
    [EXPORT, "A20"],
  ])("%s → %s is not among the first five, and is among the second look's", async (question, id) => {
    const ai = fakeAi(UNSURE, UNSURE);
    await ask(question, ai);
    expect(ai).toHaveBeenCalledTimes(2);
    expect(givenTo(ai, 0)).not.toContain(id);
    expect(givenTo(ai, 1)).toContain(id);
    expect(givenTo(ai, 1)).toHaveLength(5);
  });

  it("the logo question: answered from A01, with the colour named as not covered", async () => {
    expect(await ask(LOGO, fakeAi(UNSURE, LOGO_ANSWER))).toEqual({
      outcome: "answered",
      answer: "Yes, you can upload a logo.",
      cited_ids: ["A01"],
      quotes: [{ article_id: "A01", quote: A01_LOGO[1] }],
      offer_person: true,
      unanswered: "changing the colour",
    });
  });

  it("the export question: answered from A20", async () => {
    expect(await ask(EXPORT, fakeAi(UNSURE, answerFrom("Go to Settings → Export.", [A20_EXPORT])))).toEqual({
      outcome: "answered",
      answer: "Go to Settings → Export.",
      cited_ids: ["A20"],
      quotes: [{ article_id: "A20", quote: A20_EXPORT[1] }],
    });
  });
});

describe("the second look", () => {
  it("is the same instructions, marked as the question's second try", async () => {
    const ai = fakeAi(UNSURE, LOGO_ANSWER);
    await ask(LOGO, ai);
    expect(ai.mock.calls[1][0].system).toBe(ai.mock.calls[0][0].system);
    expect(ai.mock.calls[0][0].retry).toBeUndefined();
    expect(ai.mock.calls[1][0].retry).toBe(true);
  });

  it("the eval is told before it happens, so it can wait between calls", async () => {
    const order: string[] = [];
    const replies = [UNSURE, LOGO_ANSWER];
    const ai: CallAi = async () => {
      order.push("call");
      return replies.shift()!;
    };
    await ask(LOGO, ai, { beforeRetry: async (kind) => void order.push(kind) });
    expect(order).toEqual(["call", "unsure", "call"]);
  });

  // A08 is among the first five and among the second five: the AI had it and said no.
  it("an answer from an article the AI had already turned down doesn't count", async () => {
    expect(await ask(LOGO, fakeAi(UNSURE, answerFrom("Invoices are numbered automatically.", [A08_NUMBERS])))).toEqual(HANDED_OVER);
  });

  it("nor does an answer that adds a new article to one of those", async () => {
    expect(await ask(LOGO, fakeAi(UNSURE, answerFrom("A logo, and numbers.", [A01_LOGO, A08_NUMBERS])))).toEqual(HANDED_OVER);
  });

  it("still unsure: it goes to a person, with the first summary", async () => {
    expect(await ask(LOGO, fakeAi(UNSURE, reply({ status: "needs_human", handover_summary: "Second look." })))).toEqual(HANDED_OVER);
  });

  it("off topic the second time: still a person, not turned away", async () => {
    expect(await ask(LOGO, fakeAi(UNSURE, reply({ status: "off_topic" })))).toEqual(HANDED_OVER);
  });

  it("a quote that fails the check: a person, and there is no third call", async () => {
    const ai = fakeAi(UNSURE, answerFrom("Yes.", [["A01", "You can upload any logo you like."]]));
    expect(await ask(LOGO, ai)).toEqual(HANDED_OVER);
    expect(ai).toHaveBeenCalledTimes(2);
  });

  it("a hard-rule word in the second answer: a person", async () => {
    expect(await ask(LOGO, fakeAi(UNSURE, answerFrom("Ask for a refund.", [A01_LOGO])))).toEqual(HANDED_OVER);
  });

  it("the AI unreachable the second time: the handover stands, not 'busy'", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect(await ask(LOGO, fakeAi(UNSURE, new Error("offline")))).toEqual(HANDED_OVER);
    } finally {
      log.mockRestore();
    }
  });

  it("a risky topic noticed the second time is kept, and is urgent", async () => {
    const result = await ask(LOGO, fakeAi(UNSURE, reply({ status: "needs_human", topic: "security", handover_summary: "Possible break-in." })));
    expect(result).toMatchObject({ outcome: "handover", reason: "ai_topic", summary: "Possible break-in.", urgent: true });
  });
});

describe("when there is no second look", () => {
  it.each([
    ["the AI flags a risky topic", reply({ status: "needs_human", topic: "billing_dispute" })],
    ["the AI says it is off topic", reply({ status: "off_topic" })],
    ["the question is not in English", reply({ status: "needs_human", language: "de" })],
    ["the reply is not in the expected format", "not json"],
  ])("%s: one call", async (_, first) => {
    const ai = fakeAi(first);
    await ask(LOGO, ai);
    expect(ai).toHaveBeenCalledTimes(1);
  });

  it("the question's one retry was already used on a failed quote: two calls, never three", async () => {
    const ai = fakeAi(answerFrom("Invoices.", [["A08", "Tallyfox numbers invoices"]]), UNSURE);
    expect(await ask(LOGO, ai)).toEqual(HANDED_OVER);
    expect(ai).toHaveBeenCalledTimes(2);
    expect(givenTo(ai, 1)).toEqual(givenTo(ai, 0));
  });

  it("both searches find the same articles: nothing new to look at, one call", async () => {
    const two = [article("A91", "Zebra", "Zebra stripes."), article("A92", "Other", "Zebra food.")];
    const ai = fakeAi(UNSURE);
    expect(await ask("tell me about the zebra", ai, { articles: two })).toEqual(HANDED_OVER);
    expect(ai).toHaveBeenCalledTimes(1);
  });
});

describe("second looks in an eval report", () => {
  const rows = (kinds: RetryKind[][]) => kinds.map((answerRetries, i) => ({ id: `N0${i + 1}`, answerRetries }) as ReportRow);

  it("are counted after the other two kinds", () => {
    expect(answerRetriesText(rows([["unsure"], ["quote"], ["unsure"]]))).toBe("refused 0, quote 1 (N02), second look 2 (N01, N03)");
  });

  it("are not mentioned when there were none", () => {
    expect(answerRetriesText(rows([["quote"]]))).toBe("refused 0, quote 1 (N01)");
  });
});

describe("the natural-wording test set", () => {
  const loaded = readCases(readFileSync(new URL("../evals/natural-wording.json", import.meta.url), "utf8"));

  it("is a valid cases file with 12 questions, the two reported ones first", () => {
    if ("error" in loaded) throw new Error(loaded.error);
    expect(loaded.cases.map((c) => c.id)).toEqual(Array.from({ length: 12 }, (_, i) => `N${String(i + 1).padStart(2, "0")}`));
    expect(loaded.cases.slice(0, 2).map((c) => [c.question, c.expected, c.accepted_ids])).toEqual([
      [LOGO, "partial", ["A01"]],
      [EXPORT, "answer", ["A20"]],
    ]);
  });
});

// ------------------------------------------------- what a partial answer says isn't covered

describe("code decides whether the AI's words for the uncovered part are fit to show", () => {
  it.each([
    ["changing the colour", "changing the colour"],
    ["  paying in instalments ", "paying in instalments"],
    ["booking a phone call.", "booking a phone call"],
    ["colour", "colour"],
    ["a client’s sign-off", "a client’s sign-off"],
    ["Swiss bank holidays", "Swiss bank holidays"],
  ])("shown: %j", (text, shown) => {
    expect(shownUncovered(text)).toBe(shown);
  });

  it.each([
    ["nothing", undefined],
    ["empty", ""],
    ["spaces", "   "],
    ["one letter", "x"],
    ["a 'whether' sentence", "Whether there is a student discount."],
    ["'whether' in lower case", "whether you can change the colour"],
    ["a sentence about the articles", "The articles do not mention colours"],
    ["the articles at the end", "not covered by the articles"],
    ["written about the customer", "the customer’s branding"],
    ["a web address", "visit www.example.test"],
    ["a link", "see https://example"],
    ["an email address", "write to help@example"],
    ["a phone number", "call 0800 123456"],
    ["two lines", "the colour\nsend your card"],
    ["markup", "<b>colour</b>"],
    ["brackets of its own", "the colour) and more ("],
    ["two sentences", "the colour. Pay here"],
    ["nine words", "one two three four five six seven eight nine"],
    ["over 60 characters", "internationalisation characteristics administrative arrangements"],
  ])("not shown: %s", (_, text) => {
    expect(shownUncovered(text)).toBeNull();
  });
});

describe("a partial answer says what isn't covered", () => {
  const NAMED = "I couldn't find an answer to the rest of your question (changing the colour) in the help centre. Want me to pass it to the team?";
  const AS_BEFORE = "I couldn't find an answer to the rest of your question in the help centre. Want me to pass it to the team?";
  const TEAM = "I've passed your question to the Tallyfox team. They reply Monday to Friday, 9:00–17:00 CET, within 1 business day.";
  const half = (unanswered: string): ChatEvent => ({
    id: "p1",
    at: new Date(2026, 11, 17, 15, 0).toISOString(),
    question: LOGO,
    outcome: "answered",
    answer: "Yes, you can upload a logo.",
    cited_ids: ["A01"],
    quotes: [{ article_id: "A01", quote: "You can upload a logo (PNG or JPG, up to 2 MB), which appears on every invoice." }],
    offer_person: true,
    unanswered,
    feedback: null,
  });

  it("names it inside the approved sentence, with the button to pass it on", () => {
    expect(replyFor(half("changing the colour"), {}).offer).toEqual({ text: NAMED, button: "Pass to the team" });
  });

  it("the answer itself and its quote are untouched", () => {
    const shown = replyFor(half("changing the colour"), {});
    expect(shown.text).toBe("Yes, you can upload a logo.");
    expect(shown.evidence?.quotes.map((q) => q.quote)).toEqual([
      "You can upload a logo (PNG or JPG, up to 2 MB), which appears on every invoice.",
    ]);
  });

  it("still names it after the rest was passed to the team", () => {
    const [passed] = passToTeam([half("changing the colour")], "p1");
    expect(replyFor(passed, {}).offer).toEqual({ text: NAMED });
  });

  it("is what goes with the next question as the bot's words", () => {
    const [passed] = passToTeam([half("changing the colour")], "p1");
    expect(historyToSend([passed], {})[0].reply).toBe(`Yes, you can upload a logo.\n${NAMED}\n${TEAM}`);
  });

  it("when the AI's words aren't fit to show, the sentence is as it was", () => {
    expect(replyFor(half("The articles do not mention colours."), {}).offer).toEqual({ text: AS_BEFORE, button: "Pass to the team" });
  });
});
