import { describe, expect, it } from "vitest";
import { historyToSend, replyFor } from "../lib/chat-messages";
import { passToTeam, setFeedback, type ChatEvent } from "../lib/chat-store";
import { articles } from "../lib/help-centre";
import { priceNotesById, titlesById } from "../lib/help-page";

// Step 85 (owner decision 8 Dec): when an answer cites an article that contains the
// sentence "Prices exclude VAT." and its quote leaves it out, code shows that
// sentence too, under that article's quote, word for word.

const VAT = "Prices exclude VAT.";
// Sentences of content/help-center.md, copied by hand.
const SOLO =
  "Solo: €9 per month or €90 per year, with unlimited invoices, no Tallyfox branding, recurring invoices and payment reminders.";
const TEAM_AND_VAT =
  "Team: €29 per month or €290 per year, with everything in Solo plus up to 5 users, roles and expense tracking. Prices exclude VAT.";
const A03_SENTENCE = "Downgrades take effect at the end of the current billing period.";
const A05_SENTENCE = "You can change your billing address and VAT ID in the same place.";

const TITLES = titlesById(articles);
const NOTES = priceNotesById(articles);

const answered = (quotes: { article_id: string; quote: string }[], extra: Partial<ChatEvent> = {}): ChatEvent => ({
  id: "e1",
  at: "2026-12-08T10:00:00.000Z",
  question: "How much is Solo?",
  outcome: "answered",
  answer: "Solo is €9 per month.",
  cited_ids: quotes.map((q) => q.article_id),
  quotes,
  feedback: null,
  ...extra,
});

const shown = (event: ChatEvent) =>
  replyFor(event, TITLES, NOTES).evidence?.quotes.map((item) => ({ quote: item.quote, also: item.also }));

describe("the VAT sentence under a price quote", () => {
  it("only A02 in the help centre has the sentence", () => {
    expect(NOTES).toEqual({ A02: VAT });
  });

  it("an A02 quote that leaves it out is followed by it, word for word, with the article's title", () => {
    expect(replyFor(answered([{ article_id: "A02", quote: SOLO }]), TITLES, NOTES).evidence).toEqual({
      label: "From the help centre:",
      quotes: [{ quote: SOLO, also: VAT, sources: [{ id: "A02", title: "Plans and prices" }] }],
    });
  });

  it.each([
    ["two sentences that end with it", TEAM_AND_VAT],
    ["the same without the final full stop", TEAM_AND_VAT.slice(0, -1)],
    ["the sentence alone", VAT],
    ["the sentence with a line break in it", "Prices exclude\nVAT."],
  ])("a quote that already includes it is not followed by it: %s", (_, quote) => {
    expect(shown(answered([{ article_id: "A02", quote }]))).toEqual([{ quote, also: undefined }]);
  });

  it("with two cited articles it goes under A02's quote only", () => {
    const event = answered([
      { article_id: "A03", quote: A03_SENTENCE },
      { article_id: "A02", quote: SOLO },
    ]);
    expect(shown(event)).toEqual([
      { quote: A03_SENTENCE, also: undefined },
      { quote: SOLO, also: VAT },
    ]);
  });

  it("an answer from another article gets nothing, even one that mentions a VAT ID (A05)", () => {
    expect(shown(answered([{ article_id: "A05", quote: A05_SENTENCE }]))).toEqual([
      { quote: A05_SENTENCE, also: undefined },
    ]);
  });

  it("a record saved before Step 84a (one quote for all cited articles) shows it too", () => {
    const old = answered([], { quotes: undefined, quote: SOLO, cited_ids: ["A02", "A03"] });
    expect(shown(old)).toEqual([{ quote: SOLO, also: VAT }]);
  });

  it("it stays with the answer after Yes, after No and after passing the rest on", () => {
    const event = answered([{ article_id: "A02", quote: SOLO }], { offer_person: true, unanswered: "discounts" });
    for (const later of [
      setFeedback([event], "e1", "yes")[0],
      setFeedback([event], "e1", "no")[0],
      passToTeam([event], "e1")[0],
    ]) {
      expect(shown(later)).toEqual([{ quote: SOLO, also: VAT }]);
    }
  });

  it("the history sent with the next question does not carry it (quotes are left out)", () => {
    const [turn] = historyToSend([answered([{ article_id: "A02", quote: SOLO }])], TITLES);
    expect(turn.reply).toBe("Solo is €9 per month.");
  });
});
