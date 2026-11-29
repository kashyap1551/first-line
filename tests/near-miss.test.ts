import { describe, expect, it } from "vitest";
import { articles } from "../lib/help-centre";
import { nearMiss, specialCharacters, visible } from "../lib/near-miss";

// Near-miss labels for a failed quote or source check (eval only, plain code).
// Every expected label and sentence below was worked out by hand from
// content/help-center.md. The sentences, split by hand:
//
// A09: S1 "You can edit a draft at any time."
//      S2 "You can edit a sent invoice until it is marked as paid; your client's link then shows the updated version."
//      S3 'To cancel a sent invoice, click "Void".'
//      S4 "It stays in your records, marked VOID."
//      S5 "Only drafts can be deleted."
// A07: S1 "Go to Invoices → New invoice."
//      S2 "Choose a client, add line items with a description, quantity and price, and set a due date."
//      S3 'Click "Send by email" to send it from invoices@tallyfox.example with a payment link, or click "Download PDF" to send it yourself.'
//      S4 "Unsent invoices are saved as drafts."
// A01: S1 "Create an account with your email address or with Google sign-in."
//      S4 "When your details are saved, go to Invoices → New invoice to create your first invoice."

const A09 = {
  S1: "You can edit a draft at any time.",
  S2: "You can edit a sent invoice until it is marked as paid; your client's link then shows the updated version.",
  S3: 'To cancel a sent invoice, click "Void".',
  S4: "It stays in your records, marked VOID.",
  S5: "Only drafts can be deleted.",
};
const A07_S1 = "Go to Invoices → New invoice.";
const A07_S2 = "Choose a client, add line items with a description, quantity and price, and set a due date.";
const A07_S4 = "Unsent invoices are saved as drafts.";
// A14: S1 "Go to Quotes → New quote."  S2 "Your client receives a link where they can accept or decline the quote online."
const A14_S1 = "Go to Quotes → New quote.";
const A14_S2 = "Your client receives a link where they can accept or decline the quote online.";
const A01_S1 = "Create an account with your email address or with Google sign-in.";
const A01_S4 = "When your details are saved, go to Invoices → New invoice to create your first invoice.";

const label = (quote: string, cited: string[]) => nearMiss(quote, cited, articles).label;
const at = (article_id: string, ...sentences: string[]) =>
  sentences.map((sentence) => ({ article_id, sentence }));

// Owner rule 28 Nov (Step 14): one whole sentence, or two back-to-back ones, passes.
const PASSES = "quote passes (one or two sentences)";

describe("near-miss label: no article cited and quote passes", () => {
  it.each([
    { name: "empty cited ids", cited: [] },
    { name: "an id that is not a help article", cited: ["A99"] },
  ])("$name → no article cited", ({ cited }) => {
    expect(nearMiss(A09.S5, cited, articles)).toEqual({ label: "no article cited", closest: [] });
  });

  it("a whole A09 sentence, cited A09 → quote passes (one or two sentences)", () => {
    expect(nearMiss(A09.S5, ["A09"], articles)).toEqual({ label: PASSES, closest: at("A09", A09.S5) });
  });

  it("two back-to-back A09 sentences (S3+S4) → quote passes, closest both", () => {
    expect(nearMiss(`${A09.S3} ${A09.S4}`, ["A09"], articles)).toEqual({
      label: PASSES,
      closest: at("A09", A09.S3, A09.S4),
    });
  });

  it("S3, a line break, then S4 without its final dot → quote passes", () => {
    expect(label(`${A09.S3}\n${A09.S4.slice(0, -1)}`, ["A09"])).toBe(PASSES);
  });

  it("an unknown id next to a real one is skipped", () => {
    expect(label(A09.S5, ["A99", "A09"])).toBe(PASSES);
  });
});

describe("near-miss label: punctuation or spacing only", () => {
  it.each([
    { name: "curly quotes around Void", quote: "To cancel a sent invoice, click “Void”.", cited: "A09", sentence: A09.S3 },
    { name: "a curly apostrophe", quote: A09.S2.replace("client's", "client’s"), cited: "A09", sentence: A09.S2 },
    { name: "-> instead of →", quote: "Go to Invoices -> New invoice.", cited: "A07", sentence: A07_S1 },
    { name: "=> instead of →", quote: "Go to Invoices => New invoice.", cited: "A07", sentence: A07_S1 },
    { name: "no spaces around → and no final dot", quote: "Go to Invoices→New invoice", cited: "A07", sentence: A07_S1 },
    { name: "a zero-width space", quote: "Only drafts​ can be deleted.", cited: "A09", sentence: A09.S5 },
    { name: "U+2011 non-breaking hyphen in sign-in", quote: A01_S1.replace("-", "‑"), cited: "A01", sentence: A01_S1 },
    { name: "an en dash in sign-in", quote: A01_S1.replace("-", "–"), cited: "A01", sentence: A01_S1 },
  ])("$name → punctuation or spacing only", ({ quote, cited, sentence }) => {
    expect(nearMiss(quote, [cited], articles)).toEqual({
      label: "punctuation or spacing only",
      closest: at(cited, sentence),
    });
  });

  it.each([
    {
      name: "curly quotes around Void in A09 S3+S4",
      quote: "To cancel a sent invoice, click “Void”. It stays in your records, marked VOID.",
      closest: at("A09", A09.S3, A09.S4),
    },
    {
      name: "-> instead of → in A07 S1+S2",
      quote: `Go to Invoices -> New invoice. ${A07_S2}`,
      closest: at("A07", A07_S1, A07_S2),
    },
  ])("a back-to-back pair with $name → punctuation or spacing only", ({ quote, closest }) => {
    const cited = closest[0].article_id;
    expect(nearMiss(quote, [cited], articles)).toEqual({ label: "punctuation or spacing only", closest });
  });

  it("a plain > is not an arrow (owner decision) → not punctuation or spacing only", () => {
    expect(label("Go to Invoices > New invoice.", ["A07"])).not.toBe("punctuation or spacing only");
  });
});

describe("near-miss label: letter case only", () => {
  it.each([
    { quote: "only drafts can be deleted.", cited: "A09", sentence: A09.S5 },
    { quote: "GO TO INVOICES -> NEW INVOICE", cited: "A07", sentence: A07_S1 },
  ])("$quote → letter case only", ({ quote, cited, sentence }) => {
    expect(nearMiss(quote, [cited], articles)).toEqual({
      label: "letter case only",
      closest: at(cited, sentence),
    });
  });

  it("A14 S1+S2 all in small letters → letter case only, closest both", () => {
    expect(nearMiss(`${A14_S1} ${A14_S2}`.toLowerCase(), ["A14"], articles)).toEqual({
      label: "letter case only",
      closest: at("A14", A14_S1, A14_S2),
    });
  });
});

describe("near-miss label: more than one sentence (3+, wrong order, not next to each other, two articles)", () => {
  it.each([
    { name: "three back-to-back (A09 S3+S4+S5)", quote: `${A09.S3} ${A09.S4} ${A09.S5}`, closest: at("A09", A09.S3, A09.S4, A09.S5) },
    {
      name: "three, line breaks between, no final dot",
      quote: `${A09.S3}\n${A09.S4}\n${A09.S5.slice(0, -1)}`,
      closest: at("A09", A09.S3, A09.S4, A09.S5),
    },
    {
      name: "three with curly quotes around Void",
      quote: `To cancel a sent invoice, click “Void”. ${A09.S4} ${A09.S5}`,
      closest: at("A09", A09.S3, A09.S4, A09.S5),
    },
    { name: "wrong order (A09 S4+S3)", quote: `${A09.S4} ${A09.S3}`, closest: at("A09", A09.S4, A09.S3) },
    { name: "not next to each other (A09 S1+S3)", quote: `${A09.S1} ${A09.S3}`, closest: at("A09", A09.S1, A09.S3) },
    { name: "the same sentence twice (A09 S1+S1)", quote: `${A09.S1} ${A09.S1}`, closest: at("A09", A09.S1, A09.S1) },
  ])("$name → more than one sentence, closest in the quote's order", ({ quote, closest }) => {
    expect(nearMiss(quote, ["A09"], articles)).toEqual({ label: "more than one sentence", closest });
  });

  it("one sentence from each of two cited articles (A07 S4 + A09 S5) → more than one sentence, both ids", () => {
    expect(nearMiss(`${A07_S4} ${A09.S5}`, ["A07", "A09"], articles)).toEqual({
      label: "more than one sentence",
      closest: [
        { article_id: "A07", sentence: A07_S4 },
        { article_id: "A09", sentence: A09.S5 },
      ],
    });
  });

  it("the first sentence without its full stop is not more than one sentence (A09 S1+S2)", () => {
    expect(label(`${A09.S1.slice(0, -1)} ${A09.S2}`, ["A09"])).not.toBe("more than one sentence");
  });
});

describe("near-miss label: crosses a sentence boundary", () => {
  it('click "Void". It stays in your records → crosses a sentence boundary (A09 S3 + S4)', () => {
    expect(nearMiss('click "Void". It stays in your records', ["A09"], articles)).toEqual({
      label: "crosses a sentence boundary",
      closest: at("A09", A09.S3, A09.S4),
    });
  });

  it("a whole sentence plus half of the next → crosses a sentence boundary", () => {
    expect(nearMiss(`${A09.S4} Only drafts`, ["A09"], articles)).toEqual({
      label: "crosses a sentence boundary",
      closest: at("A09", A09.S4, A09.S5),
    });
  });
});

describe("near-miss label: part of a sentence", () => {
  it("label: a piece of an A09 sentence is part of a sentence", () => {
    expect(nearMiss("until it is marked as paid", ["A09"], articles)).toEqual({
      label: "part of a sentence",
      closest: at("A09", A09.S2),
    });
  });

  it("with a curly apostrophe it is still part of a sentence", () => {
    expect(label("your client’s link then shows the updated version.", ["A09"])).toBe("part of a sentence");
  });

  it("cited A07 and A01: the piece is found in A01 (A07 has 'Go' with a capital)", () => {
    expect(
      nearMiss("go to Invoices → New invoice to create your first invoice", ["A07", "A01"], articles),
    ).toEqual({ label: "part of a sentence", closest: at("A01", A01_S4) });
  });

  it("the quote is looked up in the second cited article too (not in A09, whole in A07)", () => {
    expect(nearMiss(A07_S4, ["A09", "A07"], articles)).toEqual({
      label: PASSES,
      closest: at("A07", A07_S4),
    });
  });

  it("a better label in the second cited article beats a worse one in the first", () => {
    // Two made-up articles: in X the quote is part of a sentence, in Y it is a whole one.
    const made = [
      { id: "X", title: "X", category: "Test", body: "Go to Settings and then Export now." },
      { id: "Y", title: "Y", category: "Test", body: "Some text. Go to Settings and then Export." },
    ];
    expect(nearMiss("Go to Settings and then Export", ["X", "Y"], made)).toEqual({
      label: PASSES,
      closest: at("Y", "Go to Settings and then Export."),
    });
  });
});

describe("near-miss label: not in the article", () => {
  it("a made-up sentence → not in the article, closest A09 S2 sharing 7 of 10 words", () => {
    // Quote words (10): you, can, change, an, invoice, until, your, client, pays, it.
    // Shared by hand: S1 2 (you, can), S2 7 (you, can, invoice, until, your,
    // client, it), S3 1 (invoice), S4 2 (it, your), S5 1 (can).
    expect(nearMiss("You can change an invoice until your client pays it.", ["A09"], articles)).toEqual({
      label: "not in the article",
      closest: at("A09", A09.S2),
      shared_words: { shared: 7, of: 10 },
    });
  });

  it("three sentences in the wrong letter case are not matched (case is only ignored for one or two)", () => {
    expect(label(`${A09.S3} ${A09.S4} ${A09.S5}`.toUpperCase(), ["A09"])).toBe("not in the article");
  });

  it.each(["", "  \n "])("an empty quote %j → not in the article, no closest sentence", (quote) => {
    expect(nearMiss(quote, ["A09"], articles)).toEqual({
      label: "not in the article",
      closest: [],
      shared_words: { shared: 0, of: 0 },
    });
  });

  it("no shared word at all → no closest sentence", () => {
    expect(nearMiss("Zebras gallop.", ["A09"], articles)).toEqual({
      label: "not in the article",
      closest: [],
      shared_words: { shared: 0, of: 2 },
    });
  });
});

describe("hidden characters made visible", () => {
  it("line breaks, tabs, non-breaking and zero-width spaces are spelled out", () => {
    expect(visible("one\ntwo\r\nthree\tfour five​six")).toBe(
      "one[line break]two[line break]three[tab]four[non-breaking space]five[zero-width space]six",
    );
  });

  it("curly quotes, arrows and U+2011 stay as they are", () => {
    expect(visible("click “Void” → sign‑in")).toBe("click “Void” → sign‑in");
  });

  it("special characters are listed by name, in order of first appearance, with counts", () => {
    expect(specialCharacters("sign‑in “Void” → x y z\n")).toEqual([
      "‑ U+2011 non-breaking hyphen",
      "“ U+201C left double quotation mark",
      "” U+201D right double quotation mark",
      "→ U+2192 rightwards arrow",
      "U+00A0 non-breaking space × 2",
      "U+000A line break",
    ]);
  });

  it("plain ASCII has no special characters", () => {
    expect(specialCharacters('To cancel a sent invoice, click "Void".')).toEqual([]);
  });

  it("an unnamed character is listed by its code", () => {
    expect(specialCharacters("ß")).toEqual(["ß U+00DF"]);
  });
});
