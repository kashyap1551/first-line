import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { answerQuestion, type CallAi } from "../lib/answer";
import { historyToSend, replyFor, shownUncovered } from "../lib/chat-messages";
import { passToTeam, type ChatEvent } from "../lib/chat-store";
import type { Article } from "../lib/content";
import { readCases } from "../lib/eval-cases";
import { articles } from "../lib/help-centre";
import { articlesFor, search } from "../lib/search";

// Step 114: two questions the help articles answer went to a person, because search never
// gave the AI their article ("invoice" is in many titles and counted as much as "logo").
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

describe("the two reported questions", () => {
  it.each([
    [LOGO, "A01"],
    [EXPORT, "A20"],
  ])("%s → %s was not among the five", (question, id) => {
    expect(search(question, articles).map((r) => r.id)).not.toContain(id);
  });

  it.each([
    [LOGO, "A01"],
    [EXPORT, "A20"],
  ])("%s → %s is now among the five the AI is sent", async (question, id) => {
    const callAi = vi.fn<CallAi>(async () => "not json");
    await answerQuestion(question, { callAi, articles, aiEnabled: "true" });
    const sent = callAi.mock.calls[0][0].user;
    const given = [...sent.matchAll(/<article id="(A\d+)">/g)].map((m) => m[1]);
    expect(given).toHaveLength(5);
    expect(given).toContain(id);
  });
});

describe("nothing that was found is lost", () => {
  type Case = { id: string; question: string; expected: string; accepted_ids: string[]; parts?: string[][]; history?: { question: string }[] };
  const cases: Case[] = JSON.parse(readFileSync(new URL("../evals/cases.json", import.meta.url), "utf8")).cases;
  const found = (c: Case, given: { id: string }[]) =>
    (c.parts ?? [c.accepted_ids]).every((part) => given.some((r) => part.includes(r.id)));
  const before = cases.filter((c) => {
    if (c.expected !== "answer" && c.expected !== "partial") return false;
    return found(c, search(c.question, articles, c.history?.at(-1)?.question));
  });

  it("there are questions to compare", () => {
    expect(before.length).toBeGreaterThanOrEqual(55);
  });

  it.each(before)("$id: its article is still among the five", (c) => {
    expect(found(c, articlesFor(c.question, articles, c.history?.at(-1)?.question))).toBe(true);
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
