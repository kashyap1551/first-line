// The "How it's measured" block on /how-it-works. It is read at build time from
// ONE committed eval report, named here; no number is typed by hand.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { EvalReport } from "./eval-report";

/** The one report the site shows. Change it only on purpose (and log it in DECISIONS). */
/** Version 2's counted run 2 since 7 Dec (DECISIONS 2026-12-07, Step 78b): the weaker of the two version 2 counted runs, with its FAIL. */
export const PUBLISHED_REPORT = "docs/evals/2026-12-07-v2-counted-2.json";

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

export type MeasuredBlock = {
  latest: string;
  header: [string, string, string, string];
  rows: { measure: string; result: string; bar: string; verdict: "PASS" | "FAIL" | "INCOMPLETE" }[];
  summary: string;
};

type ReportFacts = Pick<EvalReport, "meta" | "status" | "core" | "usage" | "v2">;

export function measuredBlock(report: ReportFacts): MeasuredBlock {
  // The five core bars, then, when the report has the version 2 group, its two
  // bars as two more rows of the same table (Step 73). A report without the
  // group (every version 1 report) gives exactly the five core rows.
  const bars = [...report.core.bars, ...(report.v2?.bars ?? [])];
  return {
    latest: `Latest measured run: ${runName(report.meta.label)} (${formatRunDate(report.meta.date)}).`,
    header: ["Measure", "Result", "Pass bar", "Verdict"],
    rows: bars.map((b) => ({
      measure: b.label,
      result: `${b.value} of ${b.of}`,
      bar: b.bar,
      // As in the eval report: an incomplete run shows no PASS or FAIL.
      verdict: b.pass === null ? "INCOMPLETE" : b.pass ? "PASS" : "FAIL",
    })),
    summary: `${report.meta.caseCount} test questions, ${report.usage.aiCalls} AI calls, status ${report.status}.`,
  };
}

/** The block as plain lines (table cells joined by " | "). */
export function measuredLines(block: MeasuredBlock): string[] {
  return [
    block.latest,
    block.header.join(" | "),
    ...block.rows.map((r) => [r.measure, r.result, r.bar, r.verdict].join(" | ")),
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
    "|---|---|---|---|",
    ...block.rows.map((r) => row([r.measure, r.result, r.bar, r.verdict])),
    "",
    block.summary,
  ];
}

/** Reads PUBLISHED_REPORT. Used only while the page is built (it is a static page). */
export function loadPublishedReport(): ReportFacts {
  return JSON.parse(readFileSync(join(process.cwd(), PUBLISHED_REPORT), "utf8"));
}
