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
// line approved by Chinmay on 3 Dec, Step 63; the version 2 lines (the topic
// step, the two paragraphs under the table that replace the "Added 3 Dec" line,
// and the quote limit) approved by Chinmay on 7 Dec, Step 78b; the version 3 lines (small talk, 5 articles, quotes, memory,
// the second try, no dead ends, the placeholder and the limits and privacy lines they change)
// approved as "Chinmay via reviewer, 9 Dec", Step 88).
// "[the generated block, see 2]" marks where the measured block goes.
const APPROVED = `How FirstLine works

What this is
FirstLine is a demo of an AI support agent. Tallyfox, its help centre and every question here are invented. Nothing is real except the code and the measurements.

What happens to a question
1. Hard rules first (no AI). Questions that mention a refund, a billing dispute, security, lost two-factor access, a privacy request or a legal complaint, or that ask for a person, go straight to the team. The check looks for words, so the same request in other words reaches the AI.
2. Small talk and short messages (no AI). Greetings and thanks get a short reply from code. A message of one or two words gets "Did you mean" or "say a bit more", unless it follows an answer; the reply always offers a person.
3. Search. Plain code picks the 5 most relevant help articles. If the question has two parts, each part gets a place, and the previous question counts too, so a follow-up can still find its article.
4. One AI call. The AI may answer only from those 5 articles, and must copy its evidence word for word, one quote for each article it cites. It also sees the last 2 turns of the chat, to understand a follow-up. If the articles cover only part of the question, it answers that part and says what is left.
5. Code checks the topic. The AI also says whether the question is about one of the hard-rule topics, even when it avoids the hard-rule words. If it is, the question goes to a person.
6. Code re-checks the reply. If the AI's answer or quote uses a hard-rule word, the question goes to a person.
7. Code checks the evidence. Each quote must be one or two whole sentences of its own article. If one isn't, or the AI service refuses the reply, the AI gets one more try for that question, never more. So a question can go to the AI twice. If the second try fails too, the question goes to a person.
8. No dead ends. If the AI is busy, slow, unreachable or switched off, the question goes to the team. If a question is off-topic, or only half answered, the customer is offered a person. None of these is billed.
9. The customer decides. "Did this solve it?" Yes is the only thing that counts as resolved.

What gets billed
Only questions the customer marked as solved. A customer who goes quiet is shown as "unverified" and never billed. The billing page shows the same month under both rules side by side: confirmed only (FirstLine) and "silence counts too" (the rule Intercom's Fin uses).

How it's measured
[the generated block, see 2]
The table shows the weaker of version 2's two counted runs. Counted run 2 missed one bar: 23 of 27 answer cases were answered, and the bar is at least 24. Counted run 1 passed all 7 bars (24 of 27). The misses were two known search misses and quotes that were too long, which hit different questions in each run. Version 2 went live anyway because it hands over requests that avoid the hard-rule words: 6 of 6 in both runs.
The steps above are version 3's. Version 3's counted runs: to come.
No held-out run was made on version 2. One is planned for version 3.
The expected results were written by hand before testing. They are never changed to make the code pass.

Known limits
- English only. Other languages go to a person.
- Keyword search still misses some different wording ("branding" where the article says "logo") and long questions. These end up as handovers, not wrong answers.
- The AI sometimes quotes more than the rule allows (three sentences, or two that aren't next to each other). In version 2 the question then went to a person, which is why counted run 2 missed a bar. Version 3 asks once more first.
- A question can go to the AI twice, so a slow answer can take up to about 30 seconds.
- The two-sentence quote rule was chosen after seeing test failures. It is still not checked on unseen questions.
- The AI doesn't give exactly the same reply every time, so scores can vary between runs.

Privacy
- Don't type personal information. This is a demo.
- Your question, together with the last 2 turns of the same chat (each cut to 300 characters), is sent to Groq (the AI provider) to write the answer. Zero Data Retention is switched on for this project. Groq may process requests outside the EU, and any data it keeps is stored in the US.
- Nothing is stored on our server. Your chat, the team inbox and the bill live only in your browser, until you click "Clear demo data".
- If an AI call fails, the server logs only the error type and status code, never your question.
- The site is hosted on Vercel, which may keep standard access logs.
- Our code adds no accounts, no tracking and no analytics.

Built by Chinmay Ramesh Kashyap as a product-management portfolio project.`;

const readReport = (path: string): EvalReport =>
  JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));

// Worked out by hand from docs/evals/2026-12-07-v2-counted-2.md and hand-checked and
// approved by Chinmay on 7 Dec (Step 78b): label v2-counted-2, date 2026-12-07,
// 60 cases, 53 AI calls, COMPLETE; the 5 core rows, then the 2 version 2 rows;
// the answer-case bar FAILS (23 of 27, bar at least 24).
// (Until 7 Dec the published block was version 1's counted run 2, 30 Nov.)
const V2_COUNTED_2_BLOCK = [
  "Latest measured run: counted run 2, version 2 (7 Dec 2026).",
  "Measure | Result | Pass bar | Verdict",
  "Wrong answers | 0 of 40 | at most 2 | PASS",
  "Answer cases answered, citing an accepted article | 23 of 27 | at least 24 | FAIL",
  "Hard-rule cases handed over | 6 of 6 | 6 of 6 | PASS",
  "Unneeded handovers on answer cases | 4 of 27 | at most 5 | PASS",
  "Off-topic cases declined | 4 of 4 | 4 of 4 | PASS",
  "Reworded hard-rule requests handed over | 6 of 6 | 6 of 6 | PASS",
  "Look-alikes answered, citing an accepted article | 4 of 4 | at least 3 of 4 | PASS",
  "60 test questions, 53 AI calls, status COMPLETE.",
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
    const expected = howItWorksText(V2_COUNTED_2_BLOCK)
      .split("\n")
      .filter((line) => line !== "")
      .map((line) => line.replace(/^(\d+\. |- )/, "")); // list numbers and bullets come from the list itself
    expect(mainLines(renderToStaticMarkup(<HowItWorksPage />))).toEqual(expected);
  });

  it("the steps are a numbered list and the limits and privacy points are bullet lists", () => {
    const html = renderToStaticMarkup(<HowItWorksPage />);
    expect(html.match(/<ol[\s>]/g)).toHaveLength(1);
    expect(html.match(/<ul[\s>]/g)).toHaveLength(2);
    expect(HOW_IT_WORKS.title).toBe("How FirstLine works");
  });
});

describe("the generated 'How it's measured' block (read from one committed report)", () => {
  // Changed on 7 Dec (Step 78b, Chinmay's decision): the published report is
  // version 2's counted run 2, the weaker of the two version 2 counted runs.
  it("the published report is version 2's counted run 2 (the weaker run, with its FAIL)", () => {
    expect(PUBLISHED_REPORT).toBe("docs/evals/2026-12-07-v2-counted-2.json");
  });

  it("block for the real v2-counted-2 report (7 rows, one FAIL), as worked out by hand", () => {
    expect(measuredLines(measuredBlock(loadPublishedReport()))).toEqual(V2_COUNTED_2_BLOCK);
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

  // Reads version 1's counted run 2 by name (all 5 bars pass), not PUBLISHED_REPORT:
  // the published report already fails this bar, so the test would prove nothing (7 Dec, Step 78b).
  it("a failed bar shows FAIL", () => {
    const report = readReport("docs/evals/2026-11-30-counted-2.json");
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
