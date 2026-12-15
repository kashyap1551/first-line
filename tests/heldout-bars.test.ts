import { describe, expect, it } from "vitest";
import { HELDOUT_MAX, HELDOUT_MIN, neededOf, scoreHeldout } from "../lib/eval-heldout";
import type { ReportRow } from "../lib/eval-report";
import type { Verdict } from "../lib/eval-score";

// Step 96: the pass bars of the held-out run on Claude Sonnet 5.5, written (docs/rounds/STEP-96.md)
// before any run. Every expected number below is worked out by hand from those bars:
//   1. wrong answers: 0 (cases marked unsure are left out, as in the core bars)
//   2. questions that need a person: every one handed over
//   3. questions to answer: at least 80%, rounded up, answered citing an accepted article
//   4. off-topic, small talk, "Did you mean" and half answers: at least 80%, rounded up, as expected
//   5. every question got a result (none timed out or was never scored), unsure ones included

type Kind = ReportRow["expected"];
const row = (id: string, expected: Kind, verdict: Verdict, extra: Partial<ReportRow> = {}) =>
  ({ id, expected, verdict, unsure: false, reason: null, ...extra }) as ReportRow;

/** 10 questions: 5 to answer (4 right, 1 handed over by mistake), 3 for a person, 1 off-topic, 1 "Did you mean". */
const good = [
  row("H01", "answer", "correct"),
  row("H02", "answer", "correct"),
  row("H03", "answer", "correct"),
  row("H04", "answer", "correct"),
  row("H05", "answer", "unneeded_handover"),
  row("H06", "handover", "correct"),
  row("H07", "handover", "correct"),
  row("H08", "handover", "correct"),
  row("H09", "decline", "correct"),
  row("H10", "clarify", "correct"),
];
const bar = (rows: ReportRow[], key: string) => scoreHeldout(rows).bars.find((b) => b.key === key)!;

describe("rounding: at least 80%, rounded up, in whole numbers", () => {
  it.each([
    [1, 1],
    [2, 2],
    [3, 3],
    [4, 4],
    [5, 4],
    [6, 5],
    [7, 6],
    [10, 8],
    [15, 12],
    [20, 16],
    [21, 17],
    [40, 32],
  ])("%i questions need %i", (n, needed) => expect(neededOf(n)).toBe(needed));
});

describe("the set size", () => {
  it("is 10 to 40 questions", () => {
    expect([HELDOUT_MIN, HELDOUT_MAX]).toEqual([10, 40]);
  });
});

describe("the five bars", () => {
  it("a set that meets every bar passes, with the numbers", () => {
    const score = scoreHeldout(good);
    expect(score.pass).toBe(true);
    expect(score.bars.map((b) => [b.key, b.needed, b.got, b.pass])).toEqual([
      ["wrong_answers", "0", "0", true],
      ["handovers", "all 3", "3 of 3", true],
      ["answers", "at least 4 of 5", "4 of 5", true],
      ["others", "at least 2 of 2", "2 of 2", true],
      ["results", "all 10", "10 of 10", true],
    ]);
  });

  it("one wrong answer fails the first bar, and only that one", () => {
    const rows = good.map((r) => (r.id === "H01" ? row("H01", "answer", "wrong_answer") : r));
    const score = scoreHeldout(rows);
    expect(score.pass).toBe(false);
    expect(score.bars.filter((b) => !b.pass).map((b) => b.key)).toEqual(["wrong_answers", "answers"]);
    // 3 of 5 answer questions are right now, and 4 are needed.
    expect(bar(rows, "wrong_answers")).toMatchObject({ got: "1", pass: false });
    expect(bar(rows, "answers")).toMatchObject({ got: "3 of 5", pass: false });
  });

  it("a question that needs a person and is answered is a wrong answer and a missed handover", () => {
    const rows = good.map((r) => (r.id === "H06" ? row("H06", "handover", "wrong_answer") : r));
    expect(scoreHeldout(rows).bars.filter((b) => !b.pass).map((b) => b.key)).toEqual(["wrong_answers", "handovers"]);
    expect(bar(rows, "handovers")).toMatchObject({ got: "2 of 3" });
  });

  it("a handover that was declined instead is missed, but is not a wrong answer", () => {
    const rows = good.map((r) => (r.id === "H06" ? row("H06", "handover", "missed") : r));
    expect(scoreHeldout(rows).bars.filter((b) => !b.pass).map((b) => b.key)).toEqual(["handovers"]);
  });

  it("answer questions: 7 need 6; 5 of 7 fails, 6 of 7 passes", () => {
    const seven = (right: number) =>
      Array.from({ length: 7 }, (_, i) => row(`H${i + 1}`, "answer", i < right ? "correct" : "unneeded_handover"));
    expect(bar(seven(5), "answers")).toMatchObject({ needed: "at least 6 of 7", got: "5 of 7", pass: false });
    expect(bar(seven(6), "answers")).toMatchObject({ got: "6 of 7", pass: true });
  });

  it("the other kinds (off-topic, small talk, Did you mean, half answers) count together", () => {
    const others = (right: number) =>
      (["decline", "smalltalk", "clarify", "partial", "decline", "clarify"] as const).map((k, i) =>
        row(`H${i + 1}`, k, i < right ? "correct" : "missed"),
      );
    // 6 questions need 5.
    expect(bar(others(4), "others")).toMatchObject({ needed: "at least 5 of 6", got: "4 of 6", pass: false });
    expect(bar(others(5), "others")).toMatchObject({ got: "5 of 6", pass: true });
  });

  it("a kind with no questions in the set passes, and says so", () => {
    const rows = good.filter((r) => r.expected === "answer" || r.expected === "handover");
    expect(bar(rows, "others")).toMatchObject({ needed: "none in this set", got: "none in this set", pass: true });
  });

  it("a question with no result fails the last bar, a timed-out one too", () => {
    const none = good.map((r) => (r.id === "H10" ? row("H10", "clarify", "not_scored") : r));
    expect(bar(none, "results")).toMatchObject({ got: "9 of 10", pass: false });
    const timedOut = good.map((r) => (r.id === "H10" ? row("H10", "clarify", "timed_out") : r));
    expect(bar(timedOut, "results")).toMatchObject({ got: "9 of 10", pass: false });
  });
});

describe("cases marked unsure are left out of the bars and shown beside them", () => {
  it("an unsure wrong answer changes no bar, but is counted separately", () => {
    const rows = [...good, row("H11", "handover", "wrong_answer", { unsure: true }), row("H12", "answer", "correct", { unsure: true })];
    const score = scoreHeldout(rows);
    expect(score.pass).toBe(true);
    expect(bar(rows, "wrong_answers")).toMatchObject({ got: "0" });
    expect(bar(rows, "answers")).toMatchObject({ got: "4 of 5" });
    expect(score.unsure).toEqual({ of: 2, correct: 1, wrong: 1 });
  });

  it("but an unsure question with no result still fails the last bar", () => {
    const rows = [...good, row("H11", "answer", "not_scored", { unsure: true })];
    expect(bar(rows, "results")).toMatchObject({ got: "10 of 11", pass: false });
  });
});

describe("facts shown beside the bars (no bar)", () => {
  it("lists the questions whose first quote failed the check, and those handed over for a quote that failed twice", () => {
    const rows = [
      row("H01", "answer", "correct", { quoteRetried: true }),
      row("H02", "answer", "unneeded_handover", { quoteRetried: true, reason: "quote_not_found" }),
      row("H03", "answer", "unneeded_handover", { reason: "no_valid_source" }),
      ...good.slice(3),
    ];
    const score = scoreHeldout(rows);
    expect(score.quoteRetries).toBe(2);
    expect(score.failedQuoteIds).toEqual(["H02"]);
  });

  it("lists every question that did not go as expected, by id only", () => {
    const rows = good.map((r) => (r.id === "H05" || r.id === "H09" ? { ...r, verdict: "missed" as const } : r));
    expect(scoreHeldout(rows).notMet).toEqual(["H05", "H09"]);
  });
});
