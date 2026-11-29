import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Article } from "../lib/content";
import { parseHandscoreArgs, runHandscore } from "../scripts/handscore-runner";

// Hand scoring of "Adds unsupported detail?" (owner decisions 28 Nov, Step 19).
// A small made-up report, cases file, articles and scores file in a temp folder.
// Every expected output below is worked out by hand. No AI.

const ARTICLES: Article[] = [
  { id: "X1", title: "Payments", category: "Test", body: "You can pay by card.\nPayPal is not accepted." },
  { id: "X2", title: "Export", category: "Test", body: "Go to Export. Pick CSV." },
];

let dir: string;
let scoresDir: string;
let reportPath: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "firstline-handscore-"));
  scoresDir = join(dir, "hand-scores");
  const casesPath = join(dir, "cases.json");
  writeFileSync(
    casesPath,
    JSON.stringify({
      cases: [
        { id: "C01", question: "How do I pay?" },
        { id: "C02", question: "Refund me" },
        { id: "C03", question: "Can I export?" },
      ],
    }),
  );
  reportPath = join(dir, "2026-11-28-calibration-2.json");
  writeFileSync(
    reportPath,
    JSON.stringify({
      meta: { casesFile: casesPath, label: "calibration-2", date: "2026-11-28" },
      rows: [
        { id: "C01", outcome: "answered", answer: "Pay by card.", quote: "You can pay by card.", cited_ids: ["X1"] },
        { id: "C02", outcome: "handover", answer: null, quote: null, cited_ids: [] },
        { id: "C03", outcome: "answered", answer: "Yes, use Export.", quote: "Go to Export.", cited_ids: ["X1", "X2"] },
      ],
    }),
  );
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const writeScores = (scores: unknown) => {
  mkdirSync(scoresDir, { recursive: true });
  writeFileSync(join(scoresDir, "2026-11-28-calibration-2.json"), JSON.stringify(scores));
};
const run = (summary: boolean) => runHandscore({ reportPath, summary, scoresDir, articles: ARTICLES });

const WORKSHEET = `# Hand-score worksheet: 2026-11-28-calibration-2

## C01

- Question: How do I pay?
- Answer: Pay by card.
- Quote: You can pay by card.

Cited article X1: Payments

> You can pay by card.
> PayPal is not accepted.

Adds unsupported detail? yes / no, and what:

## C03

- Question: Can I export?
- Answer: Yes, use Export.
- Quote: Go to Export.

Cited article X1: Payments

> You can pay by card.
> PayPal is not accepted.

Cited article X2: Export

> Go to Export. Pick CSV.

Adds unsupported detail? yes / no, and what:
`;

describe("the worksheet", () => {
  it("worksheet: only the answered cases, in case order, with the full text of every cited article", () => {
    const result = run(false);
    expect(result.written).toBe(join(dir, "2026-11-28-calibration-2-handscore.md"));
    expect(readFileSync(result.written, "utf8")).toBe(WORKSHEET);
    expect(WORKSHEET).not.toContain("C02"); // handed over, so not listed
  });

  it("an article id that isn't in the help centre is refused", () => {
    const report = JSON.parse(readFileSync(reportPath, "utf8"));
    report.rows[0].cited_ids = ["X9"];
    writeFileSync(reportPath, JSON.stringify(report));
    expect(() => run(false)).toThrow(/C01 cites X9, which is not a help article/);
  });
});

describe("the summary", () => {
  // Hand count: answered C01 and C03 (N = 2).
  it("a missing scores file means 0 scored, 2 not scored yet", () => {
    const result = run(true);
    expect(result.written).toBe(join(dir, "2026-11-28-calibration-2-handscore-summary.md"));
    expect(result.text).toBe(`# Hand-score summary: 2026-11-28-calibration-2

- Scores file: ${join(scoresDir, "2026-11-28-calibration-2.json")} (not found)
- Answered cases: 2
- Scored so far: 0
- With an added detail: 0
- Not scored yet: 2 (C01, C03)
`);
    expect(readFileSync(result.written, "utf8")).toBe(result.text);
  });

  it("summary: one yes with a note, nothing else scored", () => {
    writeScores({ C01: { adds_detail: true, note: "says card only" } });
    expect(run(true).text).toBe(`# Hand-score summary: 2026-11-28-calibration-2

- Scores file: ${join(scoresDir, "2026-11-28-calibration-2.json")}
- Answered cases: 2
- Scored so far: 1
- With an added detail: 1 (C01: says card only)
- Not scored yet: 1 (C03)
`);
  });

  it("summary: a 'no' score is not counted as an added detail", () => {
    writeScores({ C01: { adds_detail: true, note: "says card only" }, C03: { adds_detail: false } });
    expect(run(true).text).toBe(`# Hand-score summary: 2026-11-28-calibration-2

- Scores file: ${join(scoresDir, "2026-11-28-calibration-2.json")}
- Answered cases: 2
- Scored so far: 2
- With an added detail: 1 (C01: says card only)
- Not scored yet: 0
`);
  });

  it("a yes without a note is listed by its id alone", () => {
    writeScores({ C03: { adds_detail: true } });
    expect(run(true).text).toContain("- With an added detail: 1 (C03)\n");
  });

  it.each([
    [{ C02: { adds_detail: false } }, /C02 was not answered in this report \(outcome handover\)/],
    [{ C99: { adds_detail: false } }, /C99 is not a case in this report/],
    [{ C01: { adds_detail: true, detail: "x" } }, /C01 has an unknown field "detail"; allowed fields: adds_detail, note/],
    [{ C01: { note: "x" } }, /C01: adds_detail must be true or false/],
    [{ C01: { adds_detail: "yes" } }, /C01: adds_detail must be true or false/],
    [{ C01: { adds_detail: true, note: 3 } }, /C01: note must be text/],
    [[], /must be an object/],
  ])("refuses a bad scores file %j", (scores, message) => {
    writeScores(scores);
    expect(() => run(true)).toThrow(message);
    expect(existsSync(join(dir, "2026-11-28-calibration-2-handscore-summary.md"))).toBe(false);
  });
});

describe("arguments", () => {
  it("--report is required; --summary is optional", () => {
    expect(parseHandscoreArgs(["--report", "docs/evals/x.json"])).toEqual({ report: "docs/evals/x.json", summary: false });
    expect(parseHandscoreArgs(["--report", "docs/evals/x.json", "--summary"])).toEqual({
      report: "docs/evals/x.json",
      summary: true,
    });
    expect(parseHandscoreArgs([])).toHaveProperty("error");
    expect(parseHandscoreArgs(["--report", "x.md"])).toHaveProperty("error");
    expect(parseHandscoreArgs(["--report", "x.json", "--scores", "y"])).toHaveProperty("error");
  });
});
