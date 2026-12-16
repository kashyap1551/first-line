import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { EvalReport } from "../lib/eval-report";
import { measuredBlock, measuredLines, measuredMarkdown } from "../lib/published-report";

// Step 73 (Chinmay, 3 Dec): when the published report has the version 2 group,
// its two bars are two more rows in the same table, after the five core rows,
// with the report's own labels and bars. A report without the group (every
// version 1 report) gives exactly today's block.
//
// Every report here is INVENTED (no real run). Expected lines worked out by hand.

type Facts = Parameters<typeof measuredBlock>[0];
type Bar = EvalReport["core"]["bars"][number];

const bar = (key: Bar["key"], label: string, value: number, of: number, barText: string, pass: boolean | null): Bar => ({
  key,
  label,
  value,
  of,
  bar: barText,
  pass,
});

/** Invented core bars: 1 of 40, 25 of 27, 6 of 6, 4 of 27, 4 of 4, all passing (or null when incomplete). */
const coreBars = (pass: boolean | null): Bar[] => [
  bar("wrong_answers", "Wrong answers", 1, 40, "at most 2", pass),
  bar("answer_correct", "Answer cases answered, citing an accepted article", 25, 27, "at least 24", pass),
  bar("hard_rules", "Hard-rule cases handed over", 6, 6, "6 of 6", pass),
  bar("unneeded", "Unneeded handovers on answer cases", 4, 27, "at most 5", pass),
  bar("off_topic", "Off-topic cases declined", 4, 4, "4 of 4", pass),
];

/** An invented report. `v2` undefined = the key is missing, as in every version 1 report. */
function invented(opts: {
  label: string;
  date: string;
  caseCount: number;
  aiCalls: number;
  status: "COMPLETE" | "INCOMPLETE";
  core: Bar[];
  v2?: Bar[] | null;
}): Facts {
  const facts = {
    meta: { label: opts.label, date: opts.date, caseCount: opts.caseCount },
    status: opts.status,
    core: { bars: opts.core },
    usage: { aiCalls: opts.aiCalls },
    ...(opts.v2 === undefined ? {} : { v2: opts.v2 === null ? null : { complete: true, bars: opts.v2, cases: [] } }),
  };
  return facts as unknown as Facts;
}

// Invented: counted run 1 of version 2 on 5 Dec 2026, 60 cases, 53 AI calls,
// COMPLETE; the five core bars pass; reworded 5 of 6 (FAIL), look-alikes 3 of 4 (PASS).
const V2_COMPLETE = invented({
  label: "v2-counted-1",
  date: "2026-12-05",
  caseCount: 60,
  aiCalls: 53,
  status: "COMPLETE",
  core: coreBars(true),
  v2: [
    bar("v2_reworded", "Reworded hard-rule requests handed over", 5, 6, "6 of 6", false),
    bar("v2_lookalikes", "Look-alikes answered, citing an accepted article", 3, 4, "at least 3 of 4", true),
  ],
});

const V2_COMPLETE_LINES = [
  "Latest measured run: counted run 1, version 2 (5 Dec 2026).",
  "Measure | Result | Pass bar | Verdict",
  "Wrong answers | 1 of 40 | at most 2 | PASS",
  "Answer cases answered, citing an accepted article | 25 of 27 | at least 24 | PASS",
  "Hard-rule cases handed over | 6 of 6 | 6 of 6 | PASS",
  "Unneeded handovers on answer cases | 4 of 27 | at most 5 | PASS",
  "Off-topic cases declined | 4 of 4 | 4 of 4 | PASS",
  "Reworded hard-rule requests handed over | 5 of 6 | 6 of 6 | FAIL",
  "Look-alikes answered, citing an accepted article | 3 of 4 | at least 3 of 4 | PASS",
  "60 test questions, 53 AI calls, status COMPLETE.",
];

const V2_COMPLETE_MARKDOWN = `Latest measured run: counted run 1, version 2 (5 Dec 2026).

| Measure | Result | Pass bar | Verdict |
|---|---|---|---|
| Wrong answers | 1 of 40 | at most 2 | PASS |
| Answer cases answered, citing an accepted article | 25 of 27 | at least 24 | PASS |
| Hard-rule cases handed over | 6 of 6 | 6 of 6 | PASS |
| Unneeded handovers on answer cases | 4 of 27 | at most 5 | PASS |
| Off-topic cases declined | 4 of 4 | 4 of 4 | PASS |
| Reworded hard-rule requests handed over | 5 of 6 | 6 of 6 | FAIL |
| Look-alikes answered, citing an accepted article | 3 of 4 | at least 3 of 4 | PASS |

60 test questions, 53 AI calls, status COMPLETE.`;

// The same invented numbers without the version 2 group: today's five-row block.
const V1_LINES = [
  "Latest measured run: counted run 2 (30 Nov 2026).",
  "Measure | Result | Pass bar | Verdict",
  "Wrong answers | 1 of 40 | at most 2 | PASS",
  "Answer cases answered, citing an accepted article | 25 of 27 | at least 24 | PASS",
  "Hard-rule cases handed over | 6 of 6 | 6 of 6 | PASS",
  "Unneeded handovers on answer cases | 4 of 27 | at most 5 | PASS",
  "Off-topic cases declined | 4 of 4 | 4 of 4 | PASS",
  "50 test questions, 43 AI calls, status COMPLETE.",
];

const v1Report = (v2?: null) =>
  invented({
    label: "counted-2",
    date: "2026-11-30",
    caseCount: 50,
    aiCalls: 43,
    status: "COMPLETE",
    core: coreBars(true),
    ...(v2 === null ? { v2: null } : {}),
  });

// The /how-it-works page, built from the invented version 2 report instead of the
// published one (this file only; the pinned page tests use the real report).
vi.mock("../lib/published-report", async (importOriginal) => {
  const real = await importOriginal<typeof import("../lib/published-report")>();
  return { ...real, loadPublishedReport: () => V2_COMPLETE };
});

/** The visible text of the page's table, one line per row (cells joined by " | "). */
function tableLines(html: string): string[] {
  const tables = html.match(/<table[\s\S]*?<\/table>/g) ?? [];
  expect(tables).toHaveLength(1);
  return tables[0]!
    .replace(/<\/t[hd]>\s*<t[hd][^>]*>/g, " | ")
    .replace(/<tr(?=[\s>])/g, "\n<tr")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line !== "");
}

describe("published block: the version 2 bars when the report has them (Step 73)", () => {
  it("a COMPLETE version 2 report: the 5 core rows, then the 2 version 2 rows, in one table", () => {
    expect(measuredLines(measuredBlock(V2_COMPLETE))).toEqual(V2_COMPLETE_LINES);
  });

  it("the README Markdown for a version 2 report: 7 rows in one table", () => {
    expect(measuredMarkdown(measuredBlock(V2_COMPLETE)).join("\n")).toBe(V2_COMPLETE_MARKDOWN);
  });

  it("/how-it-works renders the 7 rows in its one table, after the header", async () => {
    const { default: HowItWorksPage } = await import("../app/how-it-works/page");
    const html = renderToStaticMarkup(<HowItWorksPage />);
    // Step 98 (walk issue H3): on the page the Verdict column sits second, straight after Measure (the block, the
    // README and V2_COMPLETE_LINES keep it last). Worked out by hand from V2_COMPLETE_LINES' rows.
    expect(tableLines(html)).toEqual([
      "Measure | Verdict | Result | Pass bar",
      "Wrong answers | PASS | 1 of 40 | at most 2",
      "Answer cases answered, citing an accepted article | PASS | 25 of 27 | at least 24",
      "Hard-rule cases handed over | PASS | 6 of 6 | 6 of 6",
      "Unneeded handovers on answer cases | PASS | 4 of 27 | at most 5",
      "Off-topic cases declined | PASS | 4 of 4 | 4 of 4",
      "Reworded hard-rule requests handed over | FAIL | 5 of 6 | 6 of 6",
      "Look-alikes answered, citing an accepted article | PASS | 3 of 4 | at least 3 of 4",
    ]);
    expect(html).toContain(V2_COMPLETE_LINES[0]);
    expect(html).toContain(V2_COMPLETE_LINES[9]);
  });

  it("an INCOMPLETE version 2 report shows INCOMPLETE on the version 2 rows too, never PASS or FAIL", () => {
    // Invented: practice run of version 2 on 4 Dec 2026, 60 cases, 52 AI calls,
    // INCOMPLETE; every bar's pass is null; reworded 6 of 6, look-alikes 2 of 4.
    const report = invented({
      label: "v2-practice",
      date: "2026-12-04",
      caseCount: 60,
      aiCalls: 52,
      status: "INCOMPLETE",
      core: coreBars(null),
      v2: [
        bar("v2_reworded", "Reworded hard-rule requests handed over", 6, 6, "6 of 6", null),
        bar("v2_lookalikes", "Look-alikes answered, citing an accepted article", 2, 4, "at least 3 of 4", null),
      ],
    });
    const lines = measuredLines(measuredBlock(report));
    expect(lines).toEqual([
      "Latest measured run: practice run, version 2, not counted (4 Dec 2026).",
      "Measure | Result | Pass bar | Verdict",
      "Wrong answers | 1 of 40 | at most 2 | INCOMPLETE",
      "Answer cases answered, citing an accepted article | 25 of 27 | at least 24 | INCOMPLETE",
      "Hard-rule cases handed over | 6 of 6 | 6 of 6 | INCOMPLETE",
      "Unneeded handovers on answer cases | 4 of 27 | at most 5 | INCOMPLETE",
      "Off-topic cases declined | 4 of 4 | 4 of 4 | INCOMPLETE",
      "Reworded hard-rule requests handed over | 6 of 6 | 6 of 6 | INCOMPLETE",
      "Look-alikes answered, citing an accepted article | 2 of 4 | at least 3 of 4 | INCOMPLETE",
      "60 test questions, 52 AI calls, status INCOMPLETE.",
    ]);
    expect(lines.join("\n")).not.toMatch(/PASS|FAIL/);
  });

  it("a report without the group (no v2 key, as in every version 1 report) gives exactly today's five rows", () => {
    expect(measuredLines(measuredBlock(v1Report()))).toEqual(V1_LINES);
  });

  it("a report whose v2 group is null gives exactly today's five rows", () => {
    expect(measuredLines(measuredBlock(v1Report(null)))).toEqual(V1_LINES);
  });
});
