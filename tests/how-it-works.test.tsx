import { existsSync, readFileSync } from "node:fs";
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
import { V3_BLOCK } from "./v3-block";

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
This table measures the earlier AI model (Groq's openai/gpt-oss-120b) in version 3's two counted runs; answers now come from Claude Sonnet 5.5, tested separately on the same 125 questions (results: docs/runs/step-93-phase-b.md).
[the generated block, see 2]
The steps above are version 3's, and the table shows its two counted runs, made on 9 and 10 Dec 2026 with the same code, settings and fingerprint of the AI's instructions. Counted run 2 is the published one, by the same rule as before: the weaker run counts, and when two tie, the later one. Both answered 26 of 27 answer cases, and both passed all 7 bars from versions 1 and 2.
Both runs missed three of the nine version 3 groups, and each is shown as FAIL. Asks for a person, angry: 5 of 6, because C72 got the off-topic reply. Different words: 4 of 6, because C85 and C87 went to a person (search misses their articles). Follow-ups: 4 of 5 answered, with one wrong answer (C100), and the bar allows none. Version 3 goes live with these misses published.
C37 (a payout that has not arrived, which should go to a person) and C100 (a follow-up that cited an article outside the accepted list as well as an accepted one) were wrong answers in both runs. C37 is the one wrong answer inside the 40-question bar (1 of 40; the bar is at most 2). Counted run 2 had two more, outside the bars: C59 (cited an article outside the accepted list as well as an accepted one, so look-alikes fell from 4 of 4 to 3 of 4) and C35 (one of the two questions the owner was unsure about, answered when a person was expected).
A failed quote, or a reply the AI service refuses, gets one more try. Each run used 6 of them: counted run 1 had 6 failed quotes, counted run 2 had 5 failed quotes and 1 refused reply. In each run 4 of the 6 were then answered, and 2 went to a person because the quote failed again (C13 and C108 in run 1; C13 and C89 in run 2). The two runs gave the same result for 120 of the 125 questions.
No held-out run was made on version 2. The held-out run for version 3 (questions nobody building it had seen) comes after the launch.
The expected results were written by hand before testing. They are never changed to make the code pass.

Known limits
- English only. Other languages go to a person.
- Keyword search still misses some different wording ("branding" where the article says "logo") and long questions. These end up as handovers, not wrong answers.
- The AI sometimes quotes more than the rule allows (three sentences, or two that aren't next to each other). In version 2 the question then went to a person, which is why version 2's counted run 2 missed a bar. Version 3 asks once more first, and in each counted run 2 questions still went to a person.
- A question can go to the AI twice, so a slow answer can take up to about 30 seconds.
- The two-sentence quote rule was chosen after seeing test failures. It is still not checked on unseen questions.
- The AI doesn't give exactly the same reply every time, so scores can vary between runs: 5 of the 125 questions came out differently between version 3's two counted runs.

Privacy
- Don't type personal information. This is a demo.
- Your question, together with the last 2 turns of the same chat (each cut to 300 characters), is sent to Anthropic (the AI provider, with its model Claude Sonnet 5.5) to write the answer. Anthropic says it deletes this data within 30 days and doesn't use it to train its models by default; it may process requests outside the EU and stores data in the US. If Anthropic can't answer, the same request goes to Groq instead. Zero Data Retention is switched on for our Groq requests.
- Nothing is stored on our server. Your chat, the team inbox and the bill live only in your browser, until you click "Clear demo data".
- If an AI call fails, the server logs only the error type and status code, never your question.
- The site is hosted on Vercel, which may keep standard access logs.
- Our code adds no accounts, no tracking and no analytics.

Built by Chinmay Ramesh Kashyap as a product-management portfolio project.`;

const readReport = (path: string): EvalReport =>
  JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));

// Since 10 Dec (Step 92) the published block is version 3's two counted runs; its hand-worked
// lines are in tests/v3-block.ts (V3_BLOCK), imported here.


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
    const expected = howItWorksText(V3_BLOCK)
      .split("\n")
      .filter((line) => line !== "")
      .map((line) => line.replace(/^(\d+\. |- )/, "")); // list numbers and bullets come from the list itself
    expect(mainLines(renderToStaticMarkup(<HowItWorksPage />))).toEqual(expected);
  });

  it("the sentence under the table links to the Phase B report, a file that exists, and the link is the only new link (approved 15 Dec, Step 94)", () => {
    const html = renderToStaticMarkup(<HowItWorksPage />);
    const main = /<main[\s\S]*?<\/main>/.exec(html)![0];
    const anchors = [...main.matchAll(/<a [^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g)].map((m) => [m[1], m[2]]);
    expect(anchors).toEqual([["https://github.com/kashyap1551/first-line/blob/main/docs/runs/step-93-phase-b.md", "docs/runs/step-93-phase-b.md"]]);
    expect(existsSync(new URL("../docs/runs/step-93-phase-b.md", import.meta.url))).toBe(true);
    expect(html).not.toContain("DRAFT");
    // Step 98 (16 Dec, walk issue H1): it comes before the table, straight after the section's heading and
    // straight before "Latest measured run", so a reader learns which AI model the table is about first.
    // (Until then it came after the table's summary line.) The README keeps its own order.
    const lines = mainLines(html);
    const at = lines.findIndex((l) => l.startsWith("This table measures the earlier AI model"));
    expect(lines[at - 1]).toBe("How it's measured");
    expect(lines[at + 1]).toMatch(/^Latest measured run: counted run 2, version 3/);
    expect(lines.findIndex((l) => l.startsWith("Measure |"))).toBeGreaterThan(at);
  });

  it("the steps are a numbered list and the limits and privacy points are bullet lists", () => {
    const html = renderToStaticMarkup(<HowItWorksPage />);
    expect(html.match(/<ol[\s>]/g)).toHaveLength(1);
    expect(html.match(/<ul[\s>]/g)).toHaveLength(2);
    expect(HOW_IT_WORKS.title).toBe("How FirstLine works");
  });
});

describe("the generated 'How it's measured' block (read from one committed report)", () => {
  // Changed on 7 Dec (Step 78b, Chinmay's decision): the published report was
  // version 2's counted run 2, the weaker of the two version 2 counted runs.
  // Changed on 10 Dec (Step 92, Chinmay's decision): version 3 ships on its two counted
  // runs; the published report is version 3's counted run 2 (both 26 of 27, so the later
  // run), with counted run 1 beside it.
  it("the published report is version 3's counted run 2 (both runs 26 of 27, so the later one), with counted run 1 beside it", () => {
    expect(PUBLISHED_REPORT).toBe("docs/evals/2026-12-10-v3-counted-2.json");
  });

  it("block for the real v3-counted-1 and v3-counted-2 reports (16 rows, three FAIL), as worked out by hand", () => {
    expect(measuredLines(measuredBlock(loadPublishedReport()))).toEqual(V3_BLOCK);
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
