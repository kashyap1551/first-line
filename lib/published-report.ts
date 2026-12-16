// The "How it's measured" block on /how-it-works and in the README. The table and its summary
// are read at build time from the committed eval reports named here; no result is typed by hand.
// The one typed line is PUBLISHED_LINE, above the table.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { EvalReport } from "./eval-report";
import { checksText } from "./eval-v3";

/** The one report the site shows. Change it only on purpose (and log it in DECISIONS). */
/**
 * Version 3's counted run 2 since 10 Dec (DECISIONS 2026-12-10, Step 92): by the old rule, the
 * weaker of the counted runs by answer cases, and the later one if they tie; both ran 26 of 27.
 * (Before: version 2's counted run 2 since 7 Dec, Step 78b, with its FAIL.)
 */
export const PUBLISHED_REPORT = "docs/evals/2026-12-10-v3-counted-2.json";

/** The report shown beside it, as a second column of results (Step 92). */
export const EARLIER_REPORT = "docs/evals/2026-12-09-v3-counted-1.json";

const RUN_NAMES: Record<string, string> = {
  calibration: "practice run 1, not counted",
  "calibration-2": "practice run 2, not counted",
  "counted-1": "counted run 1",
  "counted-2": "counted run 2",
  // Version 2 names, approved by Chinmay word for word (3 Dec, Step 73).
  // v2-heldout has no public name, like heldout.
  "v1-baseline": "baseline run, not counted",
  "v2-practice": "practice run, version 2, not counted",
  "v2-counted-1": "counted run 1, version 2",
  "v2-counted-2": "counted run 2, version 2",
  // Approved by Chinmay on 8 Dec (Step 83b).
  "v3-practice": "practice run, version 3, not counted",
  // Approved by Chinmay on 8 Dec (Step 86b). v3-heldout has no public name.
  "v3-counted-1": "counted run 1, version 3",
  "v3-counted-2": "counted run 2, version 3",
};

/** The run's name for visitors. An unknown label throws, so the build stops. */
export function runName(label: string): string {
  const name = RUN_NAMES[label];
  if (!name) throw new Error(`No public name for eval label "${label}"`);
  return name;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-11-28" → "28 Nov 2026". */
export function formatRunDate(date: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new Error(`Not a YYYY-MM-DD date: "${date}"`);
  return `${Number(match[3])} ${MONTHS[Number(match[2]) - 1]} ${match[1]}`;
}

/** One table row. `earlier` is the other run's result, only when a second run is shown beside it. */
export type MeasuredRow = { measure: string; result: string; bar: string; verdict: string; earlier?: string };

export type MeasuredBlock = {
  latest: string;
  header: string[];
  rows: MeasuredRow[];
  summary: string;
};

/** The facts of a report the block needs; `earlier` is a second run to show beside it. */
type ReportFacts = Pick<EvalReport, "meta" | "status" | "core" | "usage" | "v2" | "v3"> & { earlier?: ReportFacts };

const verdictOf = (pass: boolean | null) =>
  // As in the eval report: an incomplete run shows no PASS or FAIL.
  pass === null ? "INCOMPLETE" : pass ? "PASS" : "FAIL";

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * The five core bars, then, when the report has the version 2 group, its two bars
 * (Step 73), then, when it has the version 3 groups, one row per group (Step 92) with
 * the report's own result text and bar. A report without the groups (every version 1
 * report) gives exactly the five core rows.
 */
function rowsOf(report: ReportFacts): MeasuredRow[] {
  const bars = [...report.core.bars, ...(report.v2?.bars ?? [])].map((b) => ({
    measure: b.label,
    result: `${b.value} of ${b.of}`,
    bar: b.bar,
    verdict: verdictOf(b.pass),
  }));
  const groups = (report.v3 ?? []).map((g) => ({
    measure: `Version 3: ${g.title}`,
    result: checksText(g.checks),
    bar: g.bar,
    verdict: verdictOf(g.pass),
  }));
  return [...bars, ...groups];
}

const summaryOf = (report: ReportFacts) =>
  `${report.meta.caseCount} test questions, ${report.usage.aiCalls} AI calls, status ${report.status}.`;

export function measuredBlock(report: ReportFacts): MeasuredBlock {
  const rows = rowsOf(report);
  const latest = `Latest measured run: ${runName(report.meta.label)} (${formatRunDate(report.meta.date)}).`;
  const earlier = report.earlier;
  if (!earlier) return { latest, header: ["Measure", "Result", "Pass bar", "Verdict"], rows, summary: summaryOf(report) };

  // Two runs: the earlier one's result in its own column; the verdict is the published
  // run's, with a note when the earlier run's verdict was different. A row the earlier
  // run does not have shows a dash.
  const before = new Map(rowsOf(earlier).map((row) => [row.measure, row]));
  const earlierName = runName(earlier.meta.label);
  return {
    latest: `${latest} ${capital(earlierName)} (${formatRunDate(earlier.meta.date)}) is shown beside it.`,
    header: ["Measure", capital(earlierName), capital(runName(report.meta.label)), "Pass bar", "Verdict"],
    rows: rows.map((row) => {
      const was = before.get(row.measure);
      return {
        ...row,
        earlier: was?.result ?? "–",
        verdict: was && was.verdict !== row.verdict ? `${row.verdict} (${earlierName.split(",")[0]}: ${was.verdict})` : row.verdict,
      };
    }),
    summary: `${capital(earlierName)}: ${summaryOf(earlier)} ${capital(runName(report.meta.label))}: ${summaryOf(report)}`,
  };
}

/**
 * The line above the published table, the same words on /how-it-works and in the README (Step 107; approved by the
 * reviewer (an AI), at the owner's request, 16 Dec 2026). Typed, not generated: the newest test run, Claude Sonnet 5.5
 * on 15 Dec, was a comparison run and is not in the table. A test checks its three dates against the three runs' own
 * files.
 */
export const PUBLISHED_LINE =
  "Latest test run: Claude Sonnet 5.5, 15 Dec 2026 (Step 93-B). The table below is version 3's counted run 2 (10 Dec 2026), with the earlier model. Counted run 1, version 3 (9 Dec 2026) is shown beside it.";

/**
 * The block as /how-it-works and the README show it. PUBLISHED_LINE names both runs in the table, so it goes above
 * version 3's two counted runs and nothing else: if another report is published, the generated line comes back.
 */
export function publishedBlock(report: ReportFacts): MeasuredBlock {
  const block = measuredBlock(report);
  const described = report.meta.label === "v3-counted-2" && report.earlier?.meta.label === "v3-counted-1";
  return described ? { ...block, latest: PUBLISHED_LINE } : block;
}

const cells = (r: MeasuredRow) => [r.measure, ...(r.earlier === undefined ? [] : [r.earlier]), r.result, r.bar, r.verdict];

/** The block as plain lines (table cells joined by " | "). */
export function measuredLines(block: MeasuredBlock): string[] {
  return [
    block.latest,
    block.header.join(" | "),
    ...block.rows.map((r) => cells(r).join(" | ")),
    block.summary,
  ];
}

/** The block as Markdown lines, for README.md (tests/readme.test.ts keeps the README in step). */
export function measuredMarkdown(block: MeasuredBlock): string[] {
  const row = (cells: string[]) => `| ${cells.join(" | ")} |`;
  return [
    block.latest,
    "",
    row(block.header),
    `|${block.header.map(() => "---").join("|")}|`,
    ...block.rows.map((r) => row(cells(r))),
    "",
    block.summary,
  ];
}

/**
 * Reads PUBLISHED_REPORT, with EARLIER_REPORT beside it. Used on the server only. Each file is
 * read by its own constant: a path passed through a variable makes the build trace the whole
 * project (a Turbopack warning).
 */
export function loadPublishedReport(): ReportFacts {
  const published: ReportFacts = JSON.parse(readFileSync(join(process.cwd(), PUBLISHED_REPORT), "utf8"));
  const earlier: ReportFacts = JSON.parse(readFileSync(join(process.cwd(), EARLIER_REPORT), "utf8"));
  return { ...published, earlier };
}
