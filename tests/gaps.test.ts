import { describe, expect, it } from "vitest";
import { findGaps } from "../lib/gaps";
import { checkDraft, checkGrade, draftGate, draftUserMessage, missingFacts } from "../lib/gap-draft";
import { articles } from "../lib/help-centre";
import type { Conversation } from "../lib/insights";
import { DEMO_CONVERSATIONS } from "../lib/insights-data";

// Step 93: the knowledge-gap finder. Code finds and groups the gaps and checks the draft.

const gap = (id: string, question: string, over: Partial<Conversation> = {}): Conversation => ({
  id,
  question,
  outcome: "handover",
  reason: "ai_unsure",
  feedback: null,
  day: "2026-11-13",
  ...over,
});

describe("which questions are gaps", () => {
  it("only handovers where the AI found no article that answers; never hard rules, other failures or answers", () => {
    const list = [
      gap("C01", "Do you have a discount for non-profits?"),
      gap("C02", "I want a refund", { reason: "billing_dispute" }),
      gap("C03", "How do I record half a payment?", { reason: "quote_not_found" }),
      gap("C04", "Kann ich mit PayPal bezahlen?", { reason: "language_not_supported" }),
      gap("C05", "Do you accept PayPal?", { outcome: "answered", reason: undefined }),
    ];
    expect(findGaps(list, articles).map((g) => g.questions.map((q) => q.id))).toEqual([["C01"]]);
  });
});

describe("grouping by code", () => {
  // Words (search's own splitting): "discount non profit" and "charity non profit discount" share
  // 3 of 4 different words, so they are one group. The others share too little.
  const list = [
    gap("C01", "Can I charge twice a month?"),
    gap("C02", "Do you have a discount for non-profits?"),
    gap("C03", "Is there a charity or non-profit discount?"),
    gap("C04", "Why was my identity verification rejected?"),
  ];

  it("puts questions about the same thing together, biggest group first, then the weakest search match", () => {
    expect(findGaps(list, articles).map((g) => g.questions.map((q) => q.id))).toEqual([["C02", "C03"], ["C01"], ["C04"]]);
  });

  it("names each group by its first question, and shows each question's closest article", () => {
    const [discounts, twice] = findGaps(list, articles);
    expect(discounts.id).toBe("gap-C02");
    // No article has "discount", "non" or "profit": search finds nothing.
    expect(discounts.questions[0].closest).toBeNull();
    // Hand count: "charge", "twice", "month" each appear once in some article body; ties go by id.
    expect(twice.questions[0].closest).toBe("A02");
  });

  it("a long message does not pull unrelated short questions into its group", () => {
    const long = gap("C09", "Hi, I signed up last week and my client paid. Can I put my logo on invoices, and which file types?");
    const short = gap("C10", "Can I put my own domain on the client payment page?");
    expect(findGaps([long, short], articles)).toHaveLength(2);
  });

  it("the demo set has 8 gaps, and the five to draft first", () => {
    const groups = findGaps(DEMO_CONVERSATIONS, articles);
    expect(groups.flatMap((g) => g.questions)).toHaveLength(8);
    expect(groups.map((g) => g.id)).toEqual(["gap-C125", "gap-C49", "gap-C38", "gap-C85", "gap-C87", "gap-C18", "gap-C36", "gap-C44"]);
  });
});

describe("before a draft is paid for", () => {
  it("lets a normal group through", () => {
    expect(draftGate(["Do you have a discount for non-profits?"])).toBe(true);
  });

  it("stops an empty group, an empty or over-long question, a hard-rule question and a group of 11", () => {
    expect(draftGate([])).toBe(false);
    expect(draftGate(["  "])).toBe(false);
    expect(draftGate(["a".repeat(501)])).toBe(false);
    expect(draftGate(["I want a refund"])).toBe(false);
    expect(draftGate(Array.from({ length: 11 }, (_, i) => `question number ${i}`))).toBe(false);
  });

  it("sends the questions as data, with the angle brackets made harmless", () => {
    expect(draftUserMessage(["Is <b> allowed?"])).toBe("<question>Is &lt;b&gt; allowed?</question>");
  });
});

describe("hard facts in a sentence must be in its source", () => {
  it("accepts what the source says", () => {
    expect(missingFacts("Go to Settings → Billing → Change plan.", "Go to Settings → Billing → Change plan.")).toEqual([]);
    expect(missingFacts('Solo costs €9 per month and removes the "Made with Tallyfox" line.', 'Solo: €9 per month. A small "Made with Tallyfox" line.')).toEqual([]);
  });

  it.each([
    ["Open Settings → Security.", "Go to Settings → Billing.", ["Settings → Security"]],
    ['Click "Refund".', 'Click "Void".', ["Refund"]],
    ["Email help@tallyfox.example.", "It is sent from invoices@tallyfox.example.", ["help@tallyfox.example"]],
    ["It costs €2.", "Team: €29 per month.", ["2"]],
    ["It costs $9.", "Solo: €9 per month.", ["$"]],
    ["Up to ten users.", "Up to 5 users.", ["ten"]],
    ["See https://tallyfox.example/help.", "Contact support.", ["https://tallyfox.example/help"]],
  ])("finds the invented part of %s", (sentence, source, missing) => {
    expect(missingFacts(sentence, source)).toEqual(missing);
  });
});

// A02's sentences, copied from content/help-center.md.
const SOLO = "Solo: €9 per month or €90 per year, with unlimited invoices, no Tallyfox branding, recurring invoices and payment reminders.";
const ASKED = "Do you have a discount for non-profits?";
const reply = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    title: "Discounts for non-profits",
    questions: [ASKED, "do you have discounts?"],
    facts: [
      { sentence: "Tallyfox has three plans.", article_id: "A02", quote: "Tallyfox has three plans." },
      { sentence: "The Solo plan costs €9 per month.", article_id: "A02", quote: SOLO },
      { sentence: "Non-profits get 20% off.", article_id: "A02", quote: "Prices exclude VAT." },
      { sentence: "Prices exclude VAT.", article_id: "A02", quote: "Prices include VAT." },
      { sentence: "Ask support.", article_id: "A99", quote: "Ask support." },
    ],
    to_fill_in: ["Is there a discount for non-profits?", "Non-profits get no discount."],
    ...over,
  });

describe("the draft is checked by code", () => {
  it("keeps only word-for-word questions, sentences with a real source and open questions", () => {
    expect(checkDraft(reply(), [ASKED], articles)).toEqual({
      title: "Discounts for non-profits",
      questions: [ASKED],
      facts: [
        { sentence: "Tallyfox has three plans.", article_id: "A02", quote: "Tallyfox has three plans." },
        { sentence: "The Solo plan costs €9 per month.", article_id: "A02", quote: SOLO },
      ],
      to_fill_in: ["Is there a discount for non-profits?"],
      removed: { facts: 3, questions: 1, open: 1 },
    });
  });

  it("replaces a title that carries an invented number", () => {
    expect(checkDraft(reply({ title: "The 20% discount" }), [ASKED], articles)?.title).toBe("Help article");
  });

  it("keeps no draft that quotes no customer, says nothing, or is not the right shape", () => {
    expect(checkDraft(reply({ questions: ["Something else?"] }), [ASKED], articles)).toBeNull();
    expect(checkDraft(reply({ facts: [], to_fill_in: [] }), [ASKED], articles)).toBeNull();
    expect(checkDraft("not json", [ASKED], articles)).toBeNull();
    expect(checkDraft('{"title":"x"}', [ASKED], articles)).toBeNull();
  });
});

describe("the narrow grader's reply is checked by code too", () => {
  const sentences = ["Tallyfox has three plans.", "The Solo plan costs €9 per month.", "Prices exclude VAT."];
  const raw = JSON.stringify({
    results: [
      { number: 1, supported: true, unsupported_words: "" },
      { number: 2, supported: false, unsupported_words: "per month" },
      { number: 9, supported: false, unsupported_words: "x" },
    ],
  });

  it("flags the sentences it calls unsupported, and lists those it skipped", () => {
    expect(checkGrade(raw, sentences)).toEqual({ flagged: [{ number: 2, words: "per month" }], unchecked: [3] });
  });

  it("keeps a flag whose words are not in the sentence, without the words", () => {
    const other = JSON.stringify({ results: [{ number: 1, supported: false, unsupported_words: "four plans" }] });
    expect(checkGrade(other, ["Tallyfox has three plans."])).toEqual({ flagged: [{ number: 1, words: null }], unchecked: [] });
  });

  it("a broken reply leaves every sentence unchecked", () => {
    expect(checkGrade("nope", sentences)).toEqual({ flagged: [], unchecked: [1, 2, 3] });
  });
});
