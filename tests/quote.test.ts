import { describe, expect, it } from "vitest";
import { articles } from "../lib/help-centre";
import { isValidQuote, splitSentences } from "../lib/quote";

const body = (id: string) => articles.find((a) => a.id === id)!.body;

describe("splitting an article into sentences", () => {
  it("A12 is 5 sentences; '1.5%' and '€0.25' do not split", () => {
    // Counted by hand from content/help-center.md.
    expect(splitSentences(body("A12"))).toEqual([
      "Tallyfox Pay lets your clients pay an invoice by card from the invoice link.",
      "The fee is 1.5% + €0.25 per payment with an EU card.",
      "Money is paid out to your bank account 2 business days after the payment.",
      "Tallyfox Pay accepts payments in EUR and GBP only.",
      "To set it up, go to Settings → Payments; you will need to verify your identity before your first payout.",
    ]);
  });

  it("A07 is 4 sentences; 'invoices@tallyfox.example' does not split", () => {
    expect(splitSentences(body("A07"))).toEqual([
      "Go to Invoices → New invoice.",
      "Choose a client, add line items with a description, quantity and price, and set a due date.",
      'Click "Send by email" to send it from invoices@tallyfox.example with a payment link, or click "Download PDF" to send it yourself.',
      "Unsent invoices are saved as drafts.",
    ]);
  });

  it("splits after ! and ? too, and keeps a last sentence with no mark", () => {
    expect(splitSentences("Yes! Really?  Fine.\nNo mark")).toEqual([
      "Yes!",
      "Really?",
      "Fine.",
      "No mark",
    ]);
  });

  it("every help-centre sentence starts with a capital letter, digit or quote mark", () => {
    // Guards against a split in the middle of a sentence, such as after "e.g.".
    for (const article of articles) {
      for (const sentence of splitSentences(article.body)) {
        expect(sentence, `${article.id}: ${sentence}`).toMatch(/^[A-Z0-9"(]/);
      }
    }
  });
});

describe("a quote must be one whole sentence, or two back-to-back ones (owner rule, 28 Nov)", () => {
  const A04 = body("A04");
  const A06 = body("A06");
  const A07 = body("A07");
  const A09 = body("A09");
  const A14 = body("A14");

  // Split by hand from content/help-center.md.
  const A06_S = [
    "Go to Settings → Billing → Cancel plan.",
    "You keep your paid features until the end of the current billing period, and then your account moves to the Free plan.",
    "Your invoices, clients and data are kept.",
  ];
  const A07_S1 = "Go to Invoices → New invoice.";
  const A07_S2 = "Choose a client, add line items with a description, quantity and price, and set a due date.";
  const A07_S4 = "Unsent invoices are saved as drafts.";
  const A09_S1 = "You can edit a draft at any time.";
  const A09_S2 = "You can edit a sent invoice until it is marked as paid; your client's link then shows the updated version.";
  const A09_S3 = 'To cancel a sent invoice, click "Void".';
  const A09_S5 = "Only drafts can be deleted.";
  const A14_S1 = "Go to Quotes → New quote.";
  const A14_S2 = "Your client receives a link where they can accept or decline the quote online.";

  it("a whole sentence passes", () => {
    expect(isValidQuote("PayPal is not accepted.", A04)).toBe(true);
  });

  it("a whole sentence without its final full stop passes", () => {
    expect(isValidQuote("PayPal is not accepted", A04)).toBe(true);
  });

  it("a fragment of a sentence fails", () => {
    expect(isValidQuote("your account moves to the Free plan.", A06)).toBe(false);
  });

  it("two back-to-back A06 sentences now pass (owner changed the rule 28 Nov; they failed before)", () => {
    expect(isValidQuote(`${A06_S[0]} ${A06_S[1]}`, A06)).toBe(true);
  });

  it.each([
    { name: "C01: A07 S1+S2", quote: `${A07_S1} ${A07_S2}`, article: A07 },
    { name: "C08: A09 S1+S2", quote: `${A09_S1} ${A09_S2}`, article: A09 },
    { name: "C14: A14 S1+S2", quote: `${A14_S1} ${A14_S2}`, article: A14 },
  ])("the real re-run quote passes: $name", ({ quote, article }) => {
    expect(isValidQuote(quote, article)).toBe(true);
  });

  it("two back-to-back sentences with a line break between and no final full stop pass", () => {
    expect(isValidQuote(`${A14_S1}\n  ${A14_S2.slice(0, -1)}`, A14)).toBe(true);
  });

  it("three back-to-back A06 sentences fail", () => {
    expect(isValidQuote(A06_S.join(" "), A06)).toBe(false);
  });

  it.each([
    { name: "not next to each other (A09 S1+S3)", quote: `${A09_S1} ${A09_S3}` },
    { name: "in the wrong order (A09 S2+S1)", quote: `${A09_S2} ${A09_S1}` },
    { name: "the first one without its full stop (A09 S1+S2)", quote: `${A09_S1.slice(0, -1)} ${A09_S2}` },
    { name: "two sentences plus half of the next (A09 S1+S2 + 'To cancel')", quote: `${A09_S1} ${A09_S2} To cancel` },
    { name: "the same sentence twice (A09 S1+S1)", quote: `${A09_S1} ${A09_S1}` },
  ])("two sentences $name fail", ({ quote }) => {
    expect(isValidQuote(quote, A09)).toBe(false);
  });

  it("one sentence from each of two articles (A07 S4 + A09 S5) fails against either article", () => {
    const quote = `${A07_S4} ${A09_S5}`;
    expect(isValidQuote(quote, A07)).toBe(false);
    expect(isValidQuote(quote, A09)).toBe(false);
  });

  it("extra spaces and line breaks are ignored", () => {
    expect(isValidQuote("  PayPal  is\nnot accepted. ", A04)).toBe(true);
  });

  it("a different final mark fails", () => {
    expect(isValidQuote("PayPal is not accepted?", A04)).toBe(false);
  });

  it("an empty quote fails", () => {
    expect(isValidQuote("", A04)).toBe(false);
    expect(isValidQuote(" \n ", A04)).toBe(false);
  });
});
