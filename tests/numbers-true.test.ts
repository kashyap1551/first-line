import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MIN_CODE_LENGTH } from "../lib/access";
import { AI_TIMEOUT_MS, TOPICS } from "../lib/answer";
import { DEFAULT_PRICE_CENTS } from "../lib/billing";
import { isShort } from "../lib/clarify";
import { readCases } from "../lib/eval-cases";
import { estimate } from "../lib/eval-report";
import { articles } from "../lib/help-centre";
import { HISTORY_TURNS } from "../lib/history";
import { SYNONYMS } from "../lib/search";

// Step 102: every number true. Each test holds one number (or a few that belong together) that
// the README or the PRD states, and reads it again from its source: the code, or a saved run.
// The numbers that older tests already pin (the results table, version 3's runs, the retries)
// are not repeated here. If a test fails, one of the two has changed: the sentence or its source.

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const README = read("README.md");
const PRD = read("docs/PRD.md");

type Row = { id: string; outcome: string; reason: string | null; verdict: string; cited_ids: string[] };
type Bar = { key: string; value: number; of: number; pass: boolean | null };
type Report = {
  meta: { startedAt: string; caseCount: number };
  stop?: { id: string; why: string } | null;
  rows: Row[];
  core: { bars: Bar[]; includingUnsure?: { cases: number } };
  v2?: { bars: Bar[] } | null;
};
const report = (name: string): Report => JSON.parse(read(`docs/evals/${name}.json`));

const v1run1 = report("2026-11-29-counted-1");
const v1run2 = report("2026-11-30-counted-2");
const v2run1 = report("2026-12-06-v2-counted-1");
const v2run2 = report("2026-12-07-v2-counted-2");
const v3run1 = report("2026-12-09-v3-counted-1");
const v3run2 = report("2026-12-10-v3-counted-2");

const loaded = readCases(read("evals/cases.json"));
if ("error" in loaded) throw new Error(loaded.error);
const CASES = loaded.cases;

const berlin = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Berlin",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
const hoursBetween = (a: Report, b: Report) =>
  Math.round((Date.parse(b.meta.startedAt) - Date.parse(a.meta.startedAt)) / 3_600_000);
const bar = (r: Report, key: string) => [...r.core.bars, ...(r.v2?.bars ?? [])].find((b) => b.key === key)!;
const rowOf = (r: Report, id: string) => r.rows.find((row) => row.id === id)!;
const quoteFailures = (r: Report) => r.rows.filter((row) => row.reason === "quote_not_found").map((row) => row.id);

describe("numbers about the product, checked against the code", () => {
  it("25 help articles", () => {
    expect(README).toContain("its 25 help articles");
    expect(PRD).toContain("25 invented articles");
    expect(articles).toHaveLength(25);
  });

  it("the last 2 turns of the chat", () => {
    expect(README).toContain("the last 2 turns of the chat");
    expect(PRD).toContain("the last 2 turns of the chat");
    expect(HISTORY_TURNS).toBe(2);
  });

  it("a very short message is one or two words", () => {
    expect(README).toContain("A very short message (one or two words)");
    expect(isShort("invoice")).toBe(true);
    expect(isShort("locked out")).toBe(true);
    expect(isShort("locked out again")).toBe(false);
  });

  it("the access code has at least 16 characters", () => {
    expect(README).toContain("any code of at least 16 characters");
    expect(MIN_CODE_LENGTH).toBe(16);
  });

  it("€0.50 per resolution", () => {
    expect(PRD).toContain("Is the €0.50 per resolution assumption reasonable");
    expect(DEFAULT_PRICE_CENTS).toBe(50);
  });

  it("six hard-rule topics", () => {
    expect(README).toContain("code sends the six hard-rule topics to a person");
    expect(TOPICS.filter((topic) => topic !== "none")).toHaveLength(6);
  });

  it("13 synonyms added in version 3, on top of the 14 from before", () => {
    expect(README).toContain("Version 3 added 13 synonyms for known misses");
    const added = [
      "backup", "dollar", "pound", "sterling", "euro", "franc", "yen",
      "colleague", "employee", "staff", "accountant", "bookkeeper", "assistant",
    ];
    for (const word of added) expect(Object.hasOwn(SYNONYMS, word), word).toBe(true);
    expect(Object.keys(SYNONYMS)).toHaveLength(14 + 13);
  });

  it("a slow answer can take up to about 30 seconds: two tries of 15", () => {
    expect(README).toContain("so a slow answer can take up to about 30 seconds");
    expect((2 * AI_TIMEOUT_MS) / 1000).toBe(30);
  });

  it("five article drafts on the Insights page", () => {
    expect(README).toContain("drafts an article for five of them");
    expect(read("docs/step-93/drafts.md").match(/^## /gm)).toHaveLength(5);
  });

  it("one medium and five low findings in the security review", () => {
    expect(README).toContain("one medium risk");
    expect(README).toContain("and five low ones");
    const review = read("docs/security-review.md");
    expect(review.match(/^\| Medium \|/gm)).toHaveLength(1);
    expect(review.match(/^\| Low( \(added 1 Dec\))? \|/gm)).toHaveLength(5);
  });

  it("the eval runner's own estimate for a full run: about 100 AI calls, 169,000 tokens, 52 minutes", () => {
    expect(README).toContain("a real eval run of all 125 cases: about 100 AI calls, 169,000 tokens and 52 minutes");
    expect(CASES).toHaveLength(125);
    const cost = estimate(CASES);
    expect(Math.round(cost.aiCalls / 10) * 10).toBe(100);
    expect(Math.round(cost.tokens / 1000)).toBe(169);
    expect(cost.minutes).toBe(52);
  });
});

describe("numbers about version 1, checked against its saved runs", () => {
  it("the first practice run stopped at its 37th case, after a call of more than 15 seconds", () => {
    expect(README).toContain("The first practice run stopped at its 37th case after one AI call took longer than 15 seconds.");
    const first = report("2026-11-28-calibration");
    expect(first.stop).toEqual({ id: first.rows[36].id, why: "unavailable" });
    expect(first.rows.slice(37).every((row) => row.outcome === "not run")).toBe(true);
    expect(AI_TIMEOUT_MS / 1000).toBe(15);
  });

  it("three answer cases failed the quote check in that run", () => {
    expect(README).toContain("In the first practice run, three answer cases failed the quote check");
    expect(quoteFailures(report("2026-11-28-calibration"))).toEqual(["C01", "C08", "C14"]);
  });

  it("the counted runs started 29 Nov 23:19 and 30 Nov 05:04 (Berlin time)", () => {
    expect(README).toContain("then two counted runs, started 29 Nov 23:19 and 30 Nov 05:04 (Berlin time)");
    expect([berlin(v1run1.meta.startedAt), berlin(v1run2.meta.startedAt)]).toEqual(["29 Nov, 23:19", "30 Nov, 05:04"]);
  });

  it("both passed all five bars", () => {
    expect(README).toContain("Both passed all five bars.");
    for (const run of [v1run1, v1run2]) {
      expect(run.core.bars.map((b) => b.pass)).toEqual([true, true, true, true, true]);
    }
  });
});

describe("numbers about version 2, checked against its saved runs", () => {
  it("the counted runs started 6 Dec 00:56 and 7 Dec 05:12 (Berlin time), about 28 hours apart", () => {
    expect(README).toContain("started 6 Dec 00:56 and 7 Dec 05:12 (Berlin time), about 28 hours apart");
    expect([berlin(v2run1.meta.startedAt), berlin(v2run2.meta.startedAt)]).toEqual(["6 Dec, 00:56", "7 Dec, 05:12"]);
    expect(hoursBetween(v2run1, v2run2)).toBe(28);
  });

  it("60 questions; run 1 passed all seven bars, run 2 missed one (answer cases 23 of 27, bar 24)", () => {
    expect(README).toContain(
      "two counted runs of the same 60 hand-written questions; counted run 1 passed all seven bars and counted run 2 missed one (answer cases 23 of 27, bar at least 24)",
    );
    expect([v2run1.meta.caseCount, v2run2.meta.caseCount]).toEqual([60, 60]);
    expect([...v2run1.core.bars, ...v2run1.v2!.bars].map((b) => b.pass)).toEqual(Array(7).fill(true));
    expect([...v2run2.core.bars, ...v2run2.v2!.bars].filter((b) => !b.pass)).toMatchObject([
      { key: "answer_correct", value: 23, of: 27 },
    ]);
  });

  it("three cases changed between the two runs: C01, C10 and C13", () => {
    expect(README).toContain("Three cases (C01, C10, C13) changed between version 2's two counted runs");
    const result = (row: Row) => JSON.stringify([row.outcome, row.verdict, row.cited_ids]);
    const changed = v2run1.rows.filter((row) => result(row) !== result(rowOf(v2run2, row.id))).map((row) => row.id);
    expect(changed).toEqual(["C01", "C10", "C13"]);
  });

  it("quoted too much once in run 1 (C01) and twice in run 2 (C10, C13); C43 failed its quote for another reason", () => {
    expect(README).toContain("once in version 2's counted run 1 (C01) and twice in counted run 2 (C10, C13)");
    expect(quoteFailures(v2run1)).toEqual(["C01", "C43"]);
    expect(quoteFailures(v2run2)).toEqual(["C10", "C13", "C43"]);
  });

  it("C51–C60: six requests that need a person and four that only sound risky", () => {
    expect(README).toContain("six requests that need a person but avoid the hard-rule words, and four ordinary questions that only sound risky");
    const ten = CASES.filter((c) => Number(c.id.slice(1)) >= 51 && Number(c.id.slice(1)) <= 60);
    expect(ten).toHaveLength(10);
    expect(ten.filter((c) => c.expected === "answer")).toHaveLength(4);
  });

  it("6 of 6 handed over in all four runs of versions 2 and 3; look-alikes 4, 4, 4 and 3 of 4", () => {
    expect(README).toContain(
      "Both of version 2's counted runs handed over 6 of 6 and answered 4 of 4; version 3's two handed over 6 of 6 and answered 4 of 4 and 3 of 4.",
    );
    const four = [v2run1, v2run2, v3run1, v3run2];
    expect(four.map((r) => [bar(r, "v2_reworded").value, bar(r, "v2_reworded").of])).toEqual([[6, 6], [6, 6], [6, 6], [6, 6]]);
    expect(four.map((r) => [bar(r, "v2_lookalikes").value, bar(r, "v2_lookalikes").of])).toEqual([[4, 4], [4, 4], [4, 4], [3, 4]]);
  });
});

describe("numbers about single questions, checked against the saved runs", () => {
  it("C43: wrong in version 1's two counted runs, correct (a handover) in version 2's two, wrong in version 2's practice run", () => {
    expect(README).toContain("Version 1's two counted runs answered it from A07 with a valid quote and scored it WRONG ANSWER.");
    for (const run of [v1run1, v1run2]) {
      expect(rowOf(run, "C43")).toMatchObject({ outcome: "answered", verdict: "wrong_answer", cited_ids: ["A07"] });
    }
    for (const run of [v2run1, v2run2]) {
      expect(rowOf(run, "C43")).toMatchObject({ outcome: "handover", reason: "quote_not_found", verdict: "correct" });
    }
    expect(README).toContain("version 2's practice run answered it (WRONG ANSWER)");
    expect(rowOf(report("2026-12-04-v2-practice-part2/2026-12-04-v2-practice"), "C43")).toMatchObject({
      outcome: "answered",
      verdict: "wrong_answer",
    });
  });

  it("two unsure questions are scored separately: C18 and C35, 40 + 2 = 42", () => {
    expect(README).toContain("Two questions the owner was unsure about are scored separately.");
    expect(PRD).toContain('Mark C18 (VAT rate) and C35 (editing a past receipt) as "unsure" and score them separately.');
    expect(CASES.filter((c) => ["C18", "C35"].includes(c.id)).map((c) => c.unsure)).toEqual([true, true]);
    for (const run of [v3run1, v3run2]) {
      expect(run.core.includingUnsure!.cases - bar(run, "wrong_answers").of).toBe(2);
    }
  });
});
