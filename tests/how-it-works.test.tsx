import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import HowItWorksPage from "../app/how-it-works/page";
import type { EvalReport } from "../lib/eval-report";
import {
  formatRunDate,
  loadPublishedReport,
  measuredBlock,
  measuredLines,
  PUBLISHED_REPORT,
  runName,
} from "../lib/published-report";
import { HOW_IT_WORKS, howItWorksText } from "../lib/site-copy";

// The /how-it-works wording, approved by Chinmay on 28 Nov word for word
// (full name in the last line: Chinmay's choice of 30 Nov; hard-rule and privacy
// lines approved by Chinmay on 30 Nov; the re-check step and the "Added 3 Dec"
// line approved by Chinmay on 3 Dec, Step 63).
// "[the generated block, see 2]" marks where the measured block goes.
const APPROVED = `HOW FIRSTLINE WORKS

What this is
FirstLine is a demo of an AI support agent. Tallyfox, its help centre and every question here are invented. Nothing is real except the code and the measurements.

What happens to a question
1. Hard rules first (no AI). Questions that mention a refund, a billing dispute, security, lost two-factor access, a privacy request or a legal complaint, or that ask for a person, go straight to the team. The check looks for words, so the same request in other words reaches the AI.
2. Search. Plain code picks the 3 most relevant help articles.
3. One AI call. The AI may answer only from those 3 articles, and must copy its evidence word for word.
4. Code re-checks the reply. If the AI's answer or quote uses a hard-rule word, the question goes to a person.
5. Code checks the evidence. The quote must be one or two whole sentences of the cited article. If it isn't, the question goes to a person.
6. The customer decides. "Did this solve it?" Yes is the only thing that counts as resolved.

What gets billed
Only questions the customer marked as solved. A customer who goes quiet is shown as "unverified" and never billed. The billing page shows the same month under both rules side by side: confirmed only (FirstLine) and "silence counts too" (a common market default).

How it's measured
[the generated block, see 2]
Added 3 Dec: a code re-check of the AI's reply. Replaying all 79 recorded answers through it changed none of them, so these numbers still apply.
The expected results were written by hand before testing. They are never changed to make the code pass.

Known limits
- English only. Other languages go to a person.
- Keyword search misses different wording ("dollars" vs "USD") and long questions. These end up as handovers, not wrong answers.
- The two-sentence quote rule was chosen after seeing test failures. It is still not checked on unseen questions.
- The AI doesn't give exactly the same reply every time, so scores can vary between runs.

Privacy
- Don't type personal information. This is a demo.
- Your question is sent to Groq (the AI provider) to write the answer. Zero Data Retention is switched on for this project. Groq may process requests outside the EU, and any data it keeps is stored in the US.
- Nothing is stored on our server. Your chat, the team inbox and the bill live only in your browser, until you click "Clear demo data".
- If an AI call fails, the server logs only the error type and status code, never your question.
- The site is hosted on Vercel, which may keep standard access logs.
- Our code adds no accounts, no tracking and no analytics.

Built by Chinmay Ramesh Kashyap as a product-management portfolio project.`;

const readReport = (path: string): EvalReport =>
  JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));

// Worked out by hand by Chinmay from docs/evals/2026-11-30-counted-2.md and approved
// on 30 Nov: label counted-2, date 2026-11-30, 50 cases, 43 AI calls, COMPLETE,
// all 5 bars pass.
const COUNTED_2_BLOCK = [
  "Latest measured run: counted run 2 (30 Nov 2026).",
  "Measure | Result | Pass bar | Verdict",
  "Wrong answers | 0 of 40 | at most 2 | PASS",
  "Answer cases answered, citing an accepted article | 24 of 27 | at least 24 | PASS",
  "Hard-rule cases handed over | 6 of 6 | 6 of 6 | PASS",
  "Unneeded handovers on answer cases | 3 of 27 | at most 5 | PASS",
  "Off-topic cases declined | 4 of 4 | 4 of 4 | PASS",
  "50 test questions, 43 AI calls, status COMPLETE.",
];

/** The visible text of <main>, one line per heading, paragraph, list item or table row. */
function mainLines(html: string): string[] {
  const main = /<main[\s\S]*?<\/main>/.exec(html)![0];
  return main
    .replace(/<\/t[hd]>\s*<t[hd][^>]*>/g, " | ")
    .replace(/<(h1|h2|p|li|tr)(?=[\s>])/g, "\n<$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line !== "");
}

describe("/how-it-works wording (approved 28 Nov, pinned word for word)", () => {
  it("how-it-works: the approved text, exactly", () => {
    expect(howItWorksText(["[the generated block, see 2]"])).toBe(APPROVED);
  });

  it("the page shows exactly the approved text, with the measured block in its place", () => {
    const expected = howItWorksText(COUNTED_2_BLOCK)
      .split("\n")
      .filter((line) => line !== "")
      .map((line) => line.replace(/^(\d+\. |- )/, "")); // list numbers and bullets come from the list itself
    expect(mainLines(renderToStaticMarkup(<HowItWorksPage />))).toEqual(expected);
  });

  it("the steps are a numbered list and the limits and privacy points are bullet lists", () => {
    const html = renderToStaticMarkup(<HowItWorksPage />);
    expect(html.match(/<ol[\s>]/g)).toHaveLength(1);
    expect(html.match(/<ul[\s>]/g)).toHaveLength(2);
    expect(HOW_IT_WORKS.title).toBe("HOW FIRSTLINE WORKS");
  });
});

describe("the generated 'How it's measured' block (read from one committed report)", () => {
  it("the published report is the counted-2 report", () => {
    expect(PUBLISHED_REPORT).toBe("docs/evals/2026-11-30-counted-2.json");
  });

  it("block for the real counted-2 report, as worked out by hand", () => {
    expect(measuredLines(measuredBlock(loadPublishedReport()))).toEqual(COUNTED_2_BLOCK);
  });

  it("an INCOMPLETE report (the real practice run 1) shows no PASS or FAIL", () => {
    // Worked out by hand from docs/evals/2026-11-28-calibration.json: INCOMPLETE,
    // 50 cases, 30 AI calls recorded (that report counted only calls that replied).
    const lines = measuredLines(measuredBlock(readReport("docs/evals/2026-11-28-calibration.json")));
    expect(lines).toEqual([
      "Latest measured run: practice run 1, not counted (28 Nov 2026).",
      "Measure | Result | Pass bar | Verdict",
      "Wrong answers | 0 of 40 | at most 2 | INCOMPLETE",
      "Answer cases answered, citing an accepted article | 22 of 27 | at least 24 | INCOMPLETE",
      "Hard-rule cases handed over | 6 of 6 | 6 of 6 | INCOMPLETE",
      "Unneeded handovers on answer cases | 5 of 27 | at most 5 | INCOMPLETE",
      "Off-topic cases declined | 0 of 4 | 4 of 4 | INCOMPLETE",
      "50 test questions, 30 AI calls, status INCOMPLETE.",
    ]);
    expect(lines.join("\n")).not.toMatch(/PASS|FAIL/);
  });

  it("a failed bar shows FAIL", () => {
    const report = readReport(PUBLISHED_REPORT);
    report.core.bars[1] = { ...report.core.bars[1], value: 23, pass: false };
    expect(measuredLines(measuredBlock(report))[3]).toBe(
      "Answer cases answered, citing an accepted article | 23 of 27 | at least 24 | FAIL",
    );
  });

  it.each([
    ["calibration", "practice run 1, not counted"],
    ["calibration-2", "practice run 2, not counted"],
    ["counted-1", "counted run 1"],
    ["counted-2", "counted run 2"],
  ])("label %s → %s", (label, name) => {
    expect(runName(label)).toBe(name);
  });

  it("an unknown label stops the build", () => {
    expect(() => runName("calibration-3")).toThrow();
  });

  it("a heldout report can never be the published one (no public name)", () => {
    expect(() => runName("heldout")).toThrow();
  });

  it.each([
    ["2026-11-28", "28 Nov 2026"],
    ["2026-12-02", "2 Dec 2026"],
    ["2027-01-15", "15 Jan 2027"],
  ])("date %s → %s", (date, shown) => {
    expect(formatRunDate(date)).toBe(shown);
  });
});
