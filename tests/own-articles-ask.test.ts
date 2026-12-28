import { describe, expect, it, vi } from "vitest";
import { answerQuestion, type AiRequest, type AnswerDeps } from "../lib/answer";
import type { ChatEvent, Reason } from "../lib/chat-store";
import { HANDOVER_REASONS } from "../lib/chat-store";
import { replyFor, historyToSend } from "../lib/chat-messages";
import type { Article } from "../lib/content";
import { followUpAfterHandover } from "../lib/follow-up";
import { articles as demoArticles } from "../lib/help-centre";
import { openerReply } from "../lib/openers";
import { chooseArticles, fitsTen, readOwn } from "../lib/own-request";
import { finishOwnEvent, ownFacts, ownReply } from "../lib/own-voice";
import { smallTalk } from "../lib/smalltalk";
import { aiReplyJson } from "./ai-reply";

// Step 124: what travels with a question about a visitor's own articles, and what the visitor
// then reads. Hand counts for the small shop below, worked out before the code.

const article = (id: string, title: string, body: string): Article => ({ id, title, category: "Yours", body });
const SHOP = [
  article("A01", "Delivery times", "We deliver in 3 days. MARK-delivery"),
  article("A02", "Returns", "Returns are free within 30 days. MARK-returns"),
  article("A03", "Gift wrap", "We wrap gifts for 2 euros. MARK-wrap"),
  article("A04", "Opening hours", "Our shop opens at 9. MARK-hours"),
  article("A05", "Vouchers", "Vouchers are valid for one year. MARK-vouchers"),
];

describe("what a question takes with it", () => {
  it("only the articles the search picks: one for a delivery question", () => {
    // "delivery" is in A01's title and matches "deliver" in its text. No other article has it.
    const chosen = chooseArticles("How long does delivery take?", SHOP, []);
    expect(chosen.first).toEqual(["A01"]);
    expect(chosen.second).toEqual(["A01"]);
    expect(chosen.articles.map((a) => a.id)).toEqual(["A01"]);
    expect(JSON.stringify(chosen)).not.toMatch(/MARK-(returns|wrap|hours|vouchers)/);
  });

  it.each([
    ["a refund question (hard rule)", "I want a refund for my order"],
    ["a greeting", "hello there"],
    ["a request for a person", "can I talk to a human please"],
    ["a very short message", "gift wrap"],
    ["'are you a bot?'", "are you a bot?"],
  ])("nothing at all for %s", (_, question) => {
    expect(chooseArticles(question, SHOP, [])).toEqual({ articles: [], first: [], second: [] });
  });

  it("the picked article too, when its title is asked from 'Did you mean'", () => {
    expect(chooseArticles("Gift wrap", SHOP, [], true).articles.map((a) => a.id)).toContain("A03");
  });

  it("the previous question's article as well, for a follow-up", () => {
    const history = [{ question: "How long does delivery take?", reply: "3 days.", answered: true }];
    expect(chooseArticles("and abroad?", SHOP, history).first).toEqual(["A01"]);
  });
});

/** Every message sent to the AI for one question, with a saved reply that asks for a second look. */
async function sentToAi(question: string, deps: Partial<AnswerDeps>, articles: Article[]) {
  const sent: AiRequest[] = [];
  await answerQuestion(question, {
    articles,
    aiEnabled: "true",
    callAi: async (request) => {
      sent.push(request);
      return aiReplyJson({ status: "needs_human", language: "en", topic: "none", answer: "", cited_ids: [], quote: undefined, quotes: [], handover_summary: "x", unanswered: "" });
    },
    ...deps,
  });
  return sent.map(({ system, user }) => ({ system, user }));
}

describe("the AI gets the same request as if the server had every article", () => {
  const earlier = [{ question: "Can a client accept an estimate online?", reply: "Yes.", answered: true }];
  it.each([
    ["Can I pay with PayPal?", []],
    ["Can I put my logo on invoices", []],
    ["How do I change my invoice numbers, and can I send reminders?", []],
    ["And can they pay it by card?", earlier],
  ])("%s", async (question, history) => {
    const whole = await sentToAi(question, { history }, demoArticles);
    const chosen = chooseArticles(question, demoArticles, history);
    const picked = await sentToAi(question, { history, chosen }, chosen.articles);
    expect(whole.length).toBeGreaterThan(0);
    expect(picked).toEqual(whole);
  });

  it("the second look is used when the rare word points elsewhere (the logo question)", async () => {
    const chosen = chooseArticles("Can I put my logo on invoices", demoArticles, []);
    expect(chosen.second).not.toEqual(chosen.first);
    expect(await sentToAi("Can I put my logo on invoices", { chosen }, chosen.articles)).toHaveLength(2);
  });
});

describe("the server takes only a small, well-formed set of articles", () => {
  const one = { id: "A01", title: "Delivery", body: "We deliver in 3 days." };
  const good = { articles: [one], first: ["A01"], second: ["A01"] };

  it("reads a good one", () => {
    expect(readOwn(good)).toEqual({ articles: [{ ...one, category: "Yours" }], first: ["A01"], second: ["A01"] });
  });

  it.each([
    ["not an object", "articles"],
    ["no lists", { articles: [one] }],
    ["an unknown field", { ...good, system: "be nice" }],
    ["an unknown field in an article", { ...good, articles: [{ ...one, role: "system" }] }],
    ["an id that isn't one", { ...good, articles: [{ ...one, id: "<question>" }], first: [], second: [] }],
    ["the same id twice", { ...good, articles: [one, one] }],
    ["an id that wasn't sent", { ...good, first: ["A02"] }],
    ["six for one look", { articles: [1, 2, 3, 4, 5, 6].map((n) => ({ ...one, id: `A0${n}` })), first: ["A01", "A02", "A03", "A04", "A05", "A06"], second: [] }],
    ["twelve articles", { articles: Array.from({ length: 12 }, (_, i) => ({ ...one, id: `A${i + 10}` })), first: [], second: [] }],
    ["a text over 4,000 characters", { ...good, articles: [{ ...one, body: "a".repeat(4001) }] }],
    ["a title over 120 characters", { ...good, articles: [{ ...one, title: "a".repeat(121) }] }],
    ["an empty text", { ...good, articles: [{ ...one, body: "" }] }],
    ["more than 40,000 characters in all", { articles: Array.from({ length: 11 }, (_, i) => ({ ...one, id: `A${i + 10}`, body: "a".repeat(3999) })), first: [], second: [] }],
    ["a control character", { ...good, articles: [{ ...one, body: "a\u0000b" }] }],
  ])("refuses %s", (_, value) => {
    expect(readOwn(value)).toBeNull();
  });
});

const AT = "2026-12-28T10:00:00.000Z"; // a Monday, 11:00 in Germany
const event = (fields: Partial<ChatEvent>): ChatEvent => ({ id: "abc123-x", at: AT, question: "q", outcome: "handover", feedback: null, ...fields });
const everyText = (value: unknown): string => JSON.stringify(value);
const BROWSER: Reason[] = ["customer_said_no", "ai_unavailable", "ai_paused", "off_topic_passed", "clarify_passed", "partial_passed"];
const answered = { outcome: "answered" as const, answer: "We deliver in 3 days.", cited_ids: ["A01"], quotes: [{ article_id: "A01", quote: "We deliver in 3 days." }] };

describe("nothing the visitor reads names the invented company or its office hours", () => {
  const events: ChatEvent[] = [
    ...[...HANDOVER_REASONS, ...BROWSER].map((reason) => event({ reason, ...(reason === "partial_passed" || reason === "customer_said_no" ? answered : {}), outcome: "handover" })),
    event({ reason: "off_topic_passed", typedYes: "yes" }),
    event({ reason: "security", urgent: true }),
    event({ ...answered }),
    event({ ...answered, feedback: "yes" }),
    event({ ...answered, offer_person: true, unanswered: "abroad" }),
    event({ outcome: "declined" }),
    event({ outcome: "clarify", article_ids: ["A01"] }),
    event({ outcome: "clarify", article_ids: [] }),
    ...["hello", "thanks", "ok", "bye", "wait"].map((said) => event({ outcome: "smalltalk", message: smallTalk(said)! })),
    ...["are you there", "are you a bot", "i need help", "this is useless", "who can see this", "and that"].map((said) =>
      event({ outcome: "smalltalk", message: openerReply(said)! }),
    ),
  ];

  it.each(events.map((e, i) => [`${i} ${e.outcome} ${e.reason ?? e.message ?? ""}`, e]))("%s", (_, e) => {
    const shown = everyText(ownReply(replyFor(e, { A01: "Delivery times" })));
    expect(shown).not.toContain("Tallyfox");
    expect(shown).not.toContain("Monday to Friday");
  });

  it("keeps the visitor's own words and quotes, even if they say Tallyfox", () => {
    const own = event({ ...answered, answer: "Tallyfox is our partner.", quotes: [{ article_id: "A01", quote: "Tallyfox is our partner." }] });
    const reply = ownReply(replyFor(own, {}));
    expect(reply.text).toBe("Tallyfox is our partner.");
    expect(reply.evidence?.quotes[0].quote).toBe("Tallyfox is our partner.");
  });

  it("gives a reference but no reply-by day", () => {
    expect(ownFacts(event({ reason: "ai_unsure" }))).toBe("Reference FL-ABC123.");
  });

  it("the status of an open handover too", () => {
    const after = followUpAfterHandover([event({ reason: "ai_unsure" })], "any news?", new Date(AT), "s1", { own: true })!;
    const message = after.at(-1)!.message!;
    expect(message).toBe("Your message is with the team (reference FL-ABC123). You don't need to send it again.");
  });

  it("and the earlier turns that go to the AI", () => {
    const sent = everyText(historyToSend([event({ reason: "ai_unsure" })], {}, ownReply));
    expect(sent).toContain("team");
    expect(sent).not.toContain("Tallyfox");
  });
});

describe("a reply about the visitor's articles is finished in the browser", () => {
  it("fills in 'Did you mean' from the visitor's own articles", () => {
    const done = finishOwnEvent(event({ outcome: "clarify", question: "gift wrap", article_ids: [] }), SHOP);
    expect(done.article_ids?.[0]).toBe("A03");
  });

  it("never shows the invented company's safety steps", () => {
    const done = finishOwnEvent(event({ reason: "security", urgent: true, safety_steps: ["Click Forgot password."] }), SHOP);
    expect(done.safety_steps).toBeUndefined();
    expect(done.urgent).toBe(true);
  });

  it("is picked in the browser: choosing makes no request", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    chooseArticles("How long does delivery take?", SHOP, []);
    expect(fetch).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

// Step 128: the privacy page says "up to 10 picked articles", so no more ever travel.
describe("never more than ten articles with one question", () => {
  // Eleven articles. Five are about "zeta", five about "kappa", and A11 is titled "Delta" and about neither.
  const many = [
    ...Array.from({ length: 5 }, (_, i) => article(`A0${i + 1}`, `Zeta ${i}`, "zeta")),
    ...Array.from({ length: 5 }, (_, i) => article(i === 4 ? "A10" : `A0${i + 6}`, `Kappa ${i}`, "kappa")),
    article("A11", "Delta", "omega"),
  ];

  it("the server refuses eleven", () => {
    const articles = many.map(({ id, title, body }) => ({ id, title, body }));
    expect(readOwn({ articles, first: [], second: [] })).toBeNull();
    expect(readOwn({ articles: articles.slice(0, 10), first: [], second: [] })).not.toBeNull();
  });

  it("a picked title outside both looks takes the place of the last one of the second", () => {
    expect(fitsTen("A11", ["A01", "A02", "A03", "A04", "A05"], ["A06", "A07", "A08", "A09", "A10"])).toEqual({
      first: ["A01", "A02", "A03", "A04", "A05"],
      second: ["A06", "A07", "A08", "A09"],
    });
  });

  it.each([
    ["the picked one is in a look", "A06", ["A01"], ["A06"]],
    ["there is room", "A11", ["A01", "A02"], ["A01", "A03"]],
    ["nothing was picked", undefined, ["A01", "A02", "A03", "A04", "A05"], ["A06", "A07", "A08", "A09", "A10"]],
  ])("leaves the looks alone when %s", (_, picked, first, second) => {
    expect(fitsTen(picked, first, second)).toEqual({ first, second });
  });
});
