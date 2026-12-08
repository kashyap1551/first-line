import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseArticles, type Article } from "../lib/content";
import { questionParts, search, SYNONYMS, tokenize } from "../lib/search";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");

const article = (id: string, title: string, body: string): Article => ({
  id,
  title,
  category: "Test",
  body,
});

describe("how text is split into words", () => {
  it("lowercases and strips punctuation", () => {
    expect(tokenize("Invoice, SENT!")).toEqual(["invoice", "sent"]);
  });

  it("drops stopwords", () => {
    expect(tokenize("What is the fee?")).toEqual(["fee"]);
  });

  it("strips a trailing s only on words longer than 3 letters", () => {
    expect(tokenize("clients pays gas")).toEqual(["client", "pay", "gas"]);
  });

  it("maps a synonym to the help centre word", () => {
    expect(tokenize("estimates")).toEqual(["quote"]);
  });

  // The exact list (Step 82, owner decision 8 Dec; DECISIONS has the rule behind it).
  // It replaces day 1's "at most 20 pairs": the approved list has 27.
  it("is exactly the approved synonym list", () => {
    expect(SYNONYMS).toEqual({
      estimate: "quote",
      spreadsheet: "csv",
      bill: "invoice",
      customer: "client",
      remove: "delete",
      erase: "delete",
      stop: "cancel",
      price: "cost",
      fix: "edit",
      modify: "edit",
      login: "sign",
      teammate: "member",
      application: "app",
      phone: "mobile",
      // Step 82: a known miss, the currencies A16 names, and general words for people on an account.
      backup: "export",
      dollar: "usd",
      pound: "gbp",
      sterling: "gbp",
      euro: "eur",
      franc: "chf",
      yen: "jpy",
      colleague: "user",
      employee: "user",
      staff: "user",
      accountant: "user",
      bookkeeper: "user",
      assistant: "user",
    });
  });
});

// Step 82: each new synonym, copied from Chinmay's instruction. The search results are
// counted by hand in the help centre (title 2, body 1; ties by article id):
//   USD, CHF, JPY: only A16's body. GBP, EUR: A12's and A16's bodies.
//   "export": A20 title and body (3), A22's and A24's bodies (1 each).
//   "user": A19 title and body (3), A02's body and A25's body (1 each; A25 says "assistant").
const ONLY_A16 = [{ id: "A16", score: 1 }];
const A12_AND_A16 = [{ id: "A12", score: 1 }, { id: "A16", score: 1 }];
const EXPORT = [{ id: "A20", score: 3 }, { id: "A22", score: 1 }, { id: "A24", score: 1 }];
const USER = [{ id: "A19", score: 3 }, { id: "A02", score: 1 }, { id: "A25", score: 1 }];

describe("the new synonyms (Step 82)", () => {
  const articles = parseArticles(read("../content/help-center.md"));

  it.each([
    ["dollar", "usd", ONLY_A16],
    ["backup", "export", EXPORT],
    ["pound", "gbp", A12_AND_A16],
    ["sterling", "gbp", A12_AND_A16],
    ["euro", "eur", A12_AND_A16],
    ["franc", "chf", ONLY_A16],
    ["yen", "jpy", ONLY_A16],
    ["colleague", "user", USER],
    ["employee", "user", USER],
    ["staff", "user", USER],
    ["accountant", "user", USER],
    ["bookkeeper", "user", USER],
    ["assistant", "user", USER],
  ])("'%s' counts as '%s'", (word, target, found) => {
    expect(tokenize(`${word} ${word}s`)).toEqual([target, target]);
    expect(search(word, articles)).toEqual(found);
  });
});

describe("ranking", () => {
  it("a title match counts double", () => {
    const articles = [
      article("T01", "Alpha", "Zebra"),
      article("T02", "Zebra", "Alpha"),
    ];
    const [first, second] = search("zebra", articles);
    expect(first.id).toBe("T02");
    expect(second.id).toBe("T01");
    expect(first.score).toBe(2 * second.score);
  });

  it("matches related word forms that share their first 6 letters", () => {
    const articles = [
      article("T01", "Reminders", "Nothing"),
      article("T02", "Other", "Integration"),
    ];
    expect(search("remind", articles)).toEqual([{ id: "T01", score: 2 }]);
    expect(search("integrate", articles)).toEqual([{ id: "T02", score: 1 }]);
  });

  it("does not match words that only share a shorter start", () => {
    const articles = [article("T01", "Contain", "Planet")];
    // "contact" and "contain" share 5 letters; "plan" is under 6 letters.
    expect(search("contact plan", articles)).toEqual([]);
  });

  // 5 since Step 82 (3 before). By hand: T04 = 3, T03 = 2, T02, T05, T06, T07 = 1 each.
  it("returns at most 5 articles, best first, ties by id", () => {
    const articles = [
      article("T07", "Other", "Zebra"),
      article("T01", "Other", "Nothing"),
      article("T02", "Other", "Zebra"),
      article("T03", "Zebra", "Nothing"),
      article("T04", "Zebra", "Zebra"),
      article("T05", "Other", "Zebra"),
      article("T06", "Other", "Zebra"),
    ];
    expect(search("zebra", articles).map((r) => r.id)).toEqual([
      "T04",
      "T03",
      "T02",
      "T05",
      "T06",
    ]);
  });

  it("never returns an article that matches nothing", () => {
    const articles = [
      article("T01", "Other", "Nothing"),
      article("T02", "Other", "Zebra"),
    ];
    expect(search("zebra", articles).map((r) => r.id)).toEqual(["T02"]);
    expect(search("giraffe", articles)).toEqual([]);
  });
});

// Step 82b (owner decision 8 Dec): in a question with several parts, each part's best
// article gets a guaranteed place among the 5. Invented words and articles only.
describe("the parts of a question", () => {
  it.each([
    ["apple pie and zebra", ["apple pie", "zebra"]],
    ["apple pie AND zebra", ["apple pie", "zebra"]],
    ["apple pie, zebra", ["apple pie", "zebra"]],
    ["apple pie? zebra?", ["apple pie", "zebra"]],
    ["apple, pie and zebra", ["apple", "pie", "zebra"]],
  ])("%j", (question, parts) => {
    expect(questionParts(question)).toEqual(parts);
  });

  it.each(["apple pie", "apple pie?", "apple pie? zebra", "apple sandals zebra", "apple,zebra", "and zebra", ""])(
    "%j has no parts",
    (question) => {
      expect(questionParts(question)).toEqual([]);
    },
  );
});

describe("each part's best article gets a place", () => {
  // By hand for the words apple, pie, zebra (title 2, body 1):
  // T01 = 5, T02 = 4, T03 = 3, T04 = 2, T05 = 2, T06 = 1, T07 = 1.
  const fruit = [
    article("T01", "Apple Pie", "Apple"),
    article("T02", "Apple Pie", "Nothing"),
    article("T03", "Apple", "Pie"),
    article("T04", "Apple", "Nothing"),
    article("T05", "Apple", "Nothing"),
    article("T06", "Other", "Pie"),
    article("T07", "Other", "Zebra"),
  ];
  const ids = (question: string) => search(question, fruit).map((r) => r.id);
  const WITH_ZEBRA = ["T01", "T07", "T02", "T03", "T04"];

  it("without parts the 7th-best article is left out", () => {
    expect(ids("apple pie zebra")).toEqual(["T01", "T02", "T03", "T04", "T05"]);
    expect(ids("apple pie zebra?")).toEqual(["T01", "T02", "T03", "T04", "T05"]);
  });

  it.each(["apple pie and zebra", "apple pie, zebra", "apple pie? zebra?", "zebra and apple pie"])(
    "%j: the second part's best article gets a place; guaranteed ones first, by score",
    (question) => {
      expect(ids(question)).toEqual(WITH_ZEBRA);
    },
  );

  it("keeps each article's score for the whole question", () => {
    expect(search("apple pie and zebra", fruit).slice(0, 2)).toEqual([
      { id: "T01", score: 5 },
      { id: "T07", score: 1 },
    ]);
  });

  it("gives no place to a part that finds nothing", () => {
    expect(ids("apple pie and giraffe")).toEqual(["T01", "T02", "T03", "T04", "T05"]);
  });

  it("two parts with the same best article take one place", () => {
    expect(ids("apple and pie")).toEqual(["T01", "T02", "T03", "T04", "T05"]);
  });

  // Six parts, six best articles, five places: the highest scores keep them, ties by id.
  // "mango" is in T06's text (1) and T07's title (2), so T07 is that part's best.
  // T08 (2: kiwi and plum) is nobody's best, so it gets no place when parts fill all five.
  it("with more parts than places, the highest-scoring best articles get them", () => {
    const many = [
      article("T01", "Other", "kiwi"),
      article("T02", "Other", "plum"),
      article("T03", "Other", "pear"),
      article("T04", "Other", "lime"),
      article("T05", "Other", "date"),
      article("T06", "Other", "mango"),
      article("T07", "Mango", "Nothing"),
      article("T08", "Other", "kiwi plum"),
    ];
    expect(search("kiwi, plum, pear, lime, date and mango", many).map((r) => r.id)).toEqual([
      "T07",
      "T01",
      "T02",
      "T03",
      "T04",
    ]);
  });
});

describe("answer cases from evals/cases.json", () => {
  type Case = {
    id: string;
    question: string;
    expected: string;
    accepted_ids: string[];
  };
  const articles = parseArticles(read("../content/help-center.md"));
  // Core set C01–C42 only. C44 and C45 are reported by the eval, not tuned for.
  const cases: Case[] = JSON.parse(read("../evals/cases.json")).cases.filter(
    (c: Case) => Number(c.id.slice(1)) <= 42,
  );
  const answerCases = cases.filter((c) => c.expected === "answer");

  // C16 (dollars → USD) and C22 (backup → export) were known misses until Step 82's synonyms
  // (owner decision 8 Dec): fixed on purpose, so not evidence about unseen questions.
  const expectAcceptedInTop5 = ({ question, accepted_ids }: Case) => {
    const top = search(question, articles);
    const found = top.some((r) => accepted_ids.includes(r.id));
    const got = top.map((r) => `${r.id}=${r.score}`).join(", ");
    expect(found, `wanted ${accepted_ids.join("/")}, got ${got}`).toBe(true);
  };

  it("there are 28 answer cases", () => {
    expect(answerCases).toHaveLength(28);
  });

  it.each(answerCases)("$id: an accepted article is in the top 5", expectAcceptedInTop5);
});
