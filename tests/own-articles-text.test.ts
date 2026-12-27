import { describe, expect, it } from "vitest";
import { addArticles, articlesFromCsv, articlesFromFile, articlesFromText, LIMITS, size } from "../lib/own-articles";

// Step 124: how a visitor's text becomes articles. Every expected result here was worked out by
// hand from the rules in lib/own-articles.ts, before the code was written.

const titles = (text: string) => articlesFromText(text).articles.map((a) => a.title);
const bodies = (text: string) => articlesFromText(text).articles.map((a) => a.body);

describe("splitting a pasted text into articles", () => {
  it("splits at Markdown headings and drops the # marks", () => {
    const text = "# Delivery\nWe deliver in 3 days.\n\n## Returns\nReturns are free.";
    expect(articlesFromText(text).articles).toEqual([
      { title: "Delivery", body: "We deliver in 3 days." },
      { title: "Returns", body: "Returns are free." },
    ]);
  });

  it("splits a page of questions and answers, with or without blank lines", () => {
    const text = "How long does delivery take?\nIt takes 3 days.\nCan I collect my order?\nYes, from our shop.\n\nDo you ship abroad?\n\nNo, only inside Germany.";
    expect(articlesFromText(text).articles).toEqual([
      { title: "How long does delivery take?", body: "It takes 3 days." },
      { title: "Can I collect my order?", body: "Yes, from our shop." },
      { title: "Do you ship abroad?", body: "No, only inside Germany." },
    ]);
  });

  it("reads Q: and A: lines", () => {
    const text = "Q: Do you gift wrap?\nA: Yes, for 2 euros.\nQ: Do you sell vouchers?\nA: Yes, in the shop.";
    expect(articlesFromText(text).articles).toEqual([
      { title: "Do you gift wrap?", body: "Yes, for 2 euros." },
      { title: "Do you sell vouchers?", body: "Yes, in the shop." },
    ]);
  });

  it("takes a short line without a full stop, after a blank line, as a heading", () => {
    const text = "Delivery\nWe deliver in 3 days.\n\nReturns:\nReturns are free.";
    expect(titles(text)).toEqual(["Delivery", "Returns"]);
    expect(bodies(text)).toEqual(["We deliver in 3 days.", "Returns are free."]);
  });

  it("makes one article of a text without headings, named after its first words", () => {
    const { articles } = articlesFromText("We deliver in 3 days. Returns are free.");
    expect(articles).toEqual([{ title: "We deliver in 3 days.", body: "We deliver in 3 days. Returns are free." }]);
  });

  it("keeps text written before the first heading as its own article", () => {
    const text = "Welcome to our help pages.\n\n# Delivery\nWe deliver in 3 days.";
    expect(titles(text)).toEqual(["Welcome to our help pages.", "Delivery"]);
  });

  it("does not take a question inside a wrapped paragraph as a heading", () => {
    const text = "# Delivery\nPeople often ask us whether\nwe deliver on Sundays?\nWe do not.";
    expect(titles(text)).toEqual(["Delivery"]);
  });

  it("says when a heading has no text under it", () => {
    const { articles, problems } = articlesFromText("# Delivery\n\n# Returns\nReturns are free.");
    expect(articles.map((a) => a.title)).toEqual(["Returns"]);
    expect(problems).toEqual(['"Delivery" was not used: it has a title but no text.']);
  });
});

describe("tidying the text so a sentence can be quoted", () => {
  it("takes list markers away and ends each list line with a full stop", () => {
    expect(bodies("# Delivery\nWe deliver to:\n- Berlin\n* Hamburg\n• Munich")).toEqual(["We deliver to:\nBerlin.\nHamburg.\nMunich."]);
  });

  it("ends a paragraph that has no full stop, but not a line that goes on in the next one", () => {
    const text = "# Delivery\nWe deliver on every\nworking day\n\nSunday is not one";
    expect(bodies(text)).toEqual(["We deliver on every\nworking day.\n\nSunday is not one."]);
  });

  it("takes out Markdown bold and links, keeping the words", () => {
    expect(bodies("# Delivery\nWe **deliver** with [our own van](https://example.com/van).")).toEqual(["We deliver with our own van."]);
  });

  it("says that pictures can't be used", () => {
    const { articles, problems } = articlesFromText("# Delivery\n![map](https://example.com/map.png)\nWe deliver in 3 days.");
    expect(articles[0].body).toBe("We deliver in 3 days.");
    expect(problems).toEqual(["Pictures can't be used, so they were left out."]);
  });
});

describe("text that can't be used", () => {
  const nothing = (text: string, why: string) => expect(articlesFromText(text)).toEqual({ articles: [], problems: [why] });

  it("says so for nothing at all", () => nothing("   \n\n ", "There is no text to use."));
  it("says so for signs without words", () => nothing("*** ??? --- !!! 12345", "There are no words in this text."));
  it("says so for a PDF pasted as text", () =>
    nothing("%PDF-1.7\n1 0 obj << /Type /Catalog >>", "This doesn't look like text. It may be a picture, a PDF or a Word file: copy the words on the page instead."));
  it("says so for a picture's bytes", () =>
    nothing("\u0089PNG\u0000\u0000\u0000\u000d\u0001\u0002\u0003\u0004IHDR", "This doesn't look like text. It may be a picture, a PDF or a Word file: copy the words on the page instead."));
  it("says so for a web page's code", () =>
    nothing("<!DOCTYPE html><html><body><p>Hello</p></body></html>", "This looks like a web page's code. Copy the text you see on the page instead."));
});

describe("long articles are split", () => {
  it("splits at paragraphs into parts no longer than 4,000 characters", () => {
    // Three paragraphs of 1,800 characters: two fit in one part (3,602 with the blank line), three do not.
    const paragraph = (letter: string) => `${letter.repeat(1799)}.`;
    const { articles } = articlesFromText(`# Long\n${paragraph("a")}\n\n${paragraph("b")}\n\n${paragraph("c")}`);
    expect(articles.map((a) => a.title)).toEqual(["Long (part 1)", "Long (part 2)"]);
    expect(articles.map((a) => a.body.length)).toEqual([3602, 1800]);
  });

  it("splits one long paragraph at sentence ends", () => {
    // 100 sentences of 50 characters with a space between: 80 of them make 4,079, so 78 fit in 3,977.
    const sentence = `${"x".repeat(49)}.`;
    const { articles } = articlesFromText(`# Long\n${Array(100).fill(sentence).join(" ")}`);
    expect(articles.map((a) => a.body.length)).toEqual([3977, 1121]);
  });

  it("cuts a very long title", () => {
    const { articles } = articlesFromText(`# ${"t".repeat(300)}\nSome words here.`);
    expect(articles[0].title).toBe(`${"t".repeat(119)}…`);
  });
});

describe("CSV files", () => {
  it("uses the title and text columns, with quoted commas and line breaks", () => {
    const csv = 'title,text\nDelivery,"We deliver in 3 days, not on Sundays."\n"Returns","Returns are free.\nSend them back."';
    expect(articlesFromCsv(csv).articles).toEqual([
      { title: "Delivery", body: "We deliver in 3 days, not on Sundays." },
      { title: "Returns", body: "Returns are free.\nSend them back." },
    ]);
  });

  it("reads question,answer columns in any order, and semicolons", () => {
    const csv = "answer;question\nYes, for 2 euros.;Do you gift wrap?";
    expect(articlesFromCsv(csv).articles).toEqual([{ title: "Do you gift wrap?", body: "Yes, for 2 euros." }]);
  });

  it("takes the first two columns when the first row is not a heading row", () => {
    expect(articlesFromCsv("Delivery,We deliver in 3 days.").articles).toEqual([{ title: "Delivery", body: "We deliver in 3 days." }]);
  });

  it("names a row that has no text", () => {
    const { articles, problems } = articlesFromCsv("title,text\nDelivery,\nReturns,Returns are free.");
    expect(articles.map((a) => a.title)).toEqual(["Returns"]);
    expect(problems).toEqual(["Row 2 was not used: it needs a title and a text."]);
  });
});

describe("files", () => {
  const bytes = (text: string) => new TextEncoder().encode(text);

  it("reads a text or Markdown file, and names an article after the file when it has no heading", () => {
    expect(articlesFromFile("delivery-times.txt", bytes("We deliver in 3 days.")).articles).toEqual([
      { title: "delivery times", body: "We deliver in 3 days." },
    ]);
    expect(articlesFromFile("help.md", bytes("# Returns\nReturns are free.")).articles).toEqual([{ title: "Returns", body: "Returns are free." }]);
  });

  it("reads an older Windows file with German letters", () => {
    // "Grüße sind kostenlos." in Windows-1252: ü is 0xFC, ß is 0xDF.
    const file = new Uint8Array([0x47, 0x72, 0xfc, 0xdf, 0x65, 0x20, 0x73, 0x69, 0x6e, 0x64, 0x2e]);
    expect(articlesFromFile("a.txt", file).articles).toEqual([{ title: "a", body: "Grüße sind." }]);
  });

  it("refuses other kinds, empty files and very big ones, naming the file", () => {
    const why = (name: string, data: Uint8Array) => articlesFromFile(name, data).problems;
    expect(why("prices.pdf", bytes("x"))).toEqual(['"prices.pdf" was not used: only .txt, .md and .csv files can be read.']);
    expect(why("empty.txt", new Uint8Array())).toEqual(['"empty.txt" was not used: it is empty.']);
    expect(why("big.txt", new Uint8Array(200_001))).toEqual(['"big.txt" was not used: it is bigger than 200 KB.']);
  });

  it("names the file in any other reason", () => {
    expect(articlesFromFile("marks.txt", bytes("*** ---")).problems).toEqual(['"marks.txt": There are no words in this text.']);
  });
});

describe("the limits when articles are added", () => {
  const one = (title: string, length: number) => ({ title, body: "a".repeat(length) });

  it("are 20 articles, 40,000 characters in all and 4,000 in one", () => {
    expect(LIMITS).toEqual({ articles: 20, characters: 40_000, article: 4_000, title: 120, fileBytes: 200_000 });
  });

  it("counts title and text", () => {
    expect(size([{ title: "abc", body: "defgh" }])).toBe(8);
  });

  it("gives each new article a number that is never used twice", () => {
    const first = addArticles({ next: 1, articles: [] }, [one("A", 5), one("B", 5)]);
    expect(first.set.articles.map((a) => a.id)).toEqual(["A01", "A02"]);
    const afterRemoving = { ...first.set, articles: first.set.articles.slice(0, 1) };
    expect(addArticles(afterRemoving, [one("C", 5)]).set.articles.map((a) => a.id)).toEqual(["A01", "A03"]);
  });

  it("adds up to 20 and names what was left out", () => {
    const many = Array.from({ length: 22 }, (_, i) => one(`Article ${i + 1}`, 10));
    const { set, added, problems } = addArticles({ next: 1, articles: [] }, many);
    expect([set.articles.length, added]).toEqual([20, 20]);
    expect(problems).toEqual(['2 articles were not added: there is room for 20 in all. The first one left out is "Article 21".']);
  });

  it("names an article that does not fit the characters left", () => {
    // Ten of 4,000 (a title of 1 letter and a text of 3,999) use all 40,000.
    const full = addArticles({ next: 1, articles: [] }, Array.from({ length: 10 }, (_, i) => one(`${i}`, 3999)));
    expect(size(full.set.articles)).toBe(40_000);
    const { added, problems } = addArticles(full.set, [one("More", 6)]);
    expect(added).toBe(0);
    expect(problems).toEqual(['"More" was not added: it has 10 characters and only 0 are left of 40,000.']);
  });

  it("does not add the same article twice", () => {
    const first = addArticles({ next: 1, articles: [] }, [one("A", 5)]);
    const again = addArticles(first.set, [one("A", 5)]);
    expect(again.added).toBe(0);
    expect(again.problems).toEqual(['"A" is already in your list.']);
  });
});

// Step 126, from the walks. Expected results worked out by hand before the code.
describe("a page copied whole, with its menu and footer", () => {
  const page = "Home | Shop | Basket (0) | Log in\nFrequently asked questions\n\nHow long does delivery take?\nIt takes 3 days.\n\n© 2026 Sallowby Tea · Imprint · Privacy";

  it("leaves out the menu at the top and the footer at the bottom, and says so", () => {
    expect(articlesFromText(page)).toEqual({
      articles: [{ title: "How long does delivery take?", body: "It takes 3 days." }],
      problems: [
        'Left out as a page\'s menu or footer: "Home | Shop | Basket (0) | Log in", "© 2026 Sallowby Tea · Imprint · Privacy".',
        '"Frequently asked questions" was not used: it has a title but no text.',
      ],
    });
  });

  it("keeps such a line in the middle, and a table", () => {
    expect(bodies("# Plans\nWe have three.\nFree | Team | Business\nAsk us.")).toEqual(["We have three.\nFree | Team | Business\nAsk us."]);
    expect(bodies("# Plans\n| Plan | Price |\n| Free | 0 |")).toEqual(["| Plan | Price |\n| Free | 0 |."]);
  });

  it("does not touch the rows of a table file", () => {
    expect(articlesFromCsv("title,text\nHow can I pay?,Card · PayPal · Transfer").articles).toEqual([{ title: "How can I pay?", body: "Card · PayPal · Transfer." }]);
  });
});

describe("a split article that only partly fits", () => {
  it("stops at the first part that does not fit, so that none is missing from the middle", () => {
    const one = (title: string, length: number) => ({ title, body: "a".repeat(length) });
    // Nine of 4,000 (a title of 1 letter and a text of 3,999) leave 4,000.
    const nine = addArticles({ next: 1, articles: [] }, Array.from({ length: 9 }, (_, i) => one(`${i}`, 3999)));
    // Part 1 takes 3,013 and leaves 987. Part 2 does not fit. Part 3 would, but stays out. "Other" fits.
    const { set, problems } = addArticles(nine.set, [one("Long (part 1)", 3000), one("Long (part 2)", 3000), one("Long (part 3)", 100), one("Other", 100)]);
    expect(set.articles.slice(9).map((a) => a.title)).toEqual(["Long (part 1)", "Other"]);
    expect(problems).toEqual(['"Long" is cut off: part 2 and the parts after it were not added, because there is no room left for them.']);
  });
});
