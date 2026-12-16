import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import type { Article } from "../lib/content";
import { HELDOUT_REFUSED, isHeldoutPath } from "./heldout-runner";

// Hand scoring of "Adds unsupported detail?" (owner decisions 2026-11-28, Step 19).
// Plain code only, no AI. The worksheet and summary are written next to the
// report; the scores themselves are Chinmay's (evals/hand-scores/), never written here.

type Row = {
  id: string;
  outcome: string;
  answer: string | null;
  /** One per cited article since Step 84a; older reports have a single "quote". */
  quotes?: { article_id: string; quote: string }[];
  quote?: string | null;
  cited_ids: string[];
};
type Report = { meta: { casesFile: string }; rows: Row[] };
type Score = { adds_detail: boolean; note?: string };

export type HandscoreOptions = {
  reportPath: string;
  summary: boolean;
  /** Where Chinmay's scores live: <scoresDir>/<report base name>.json. */
  scoresDir: string;
  articles: Article[];
  /** Only for tests: the home folder that holds the held-out folder. */
  home?: string;
};

const fail = (message: string): never => {
  throw new Error(message);
};

const baseName = (reportPath: string) => basename(reportPath).replace(/\.json$/, "");

function loadReport(reportPath: string, home: string | undefined): { report: Report; questions: Map<string, string> } {
  if (isHeldoutPath(reportPath, home)) fail(HELDOUT_REFUSED);
  if (!existsSync(reportPath)) fail(`Report not found: ${reportPath}`);
  const report = JSON.parse(readFileSync(reportPath, "utf8")) as Report;
  const casesPath = isAbsolute(report.meta.casesFile) ? report.meta.casesFile : resolve(report.meta.casesFile);
  if (isHeldoutPath(casesPath, home)) fail(HELDOUT_REFUSED);
  if (!existsSync(casesPath)) fail(`The report's cases file was not found: ${report.meta.casesFile}`);
  const cases = JSON.parse(readFileSync(casesPath, "utf8")).cases as { id: string; question: string }[];
  return { report, questions: new Map(cases.map((c) => [c.id, c.question])) };
}

const answered = (report: Report) => report.rows.filter((r) => r.outcome === "answered");

function worksheet(name: string, report: Report, questions: Map<string, string>, articles: Article[]): string {
  const out = [`# Hand-score worksheet: ${name}`, ""];
  for (const row of answered(report)) {
    out.push(
      `## ${row.id}`,
      "",
      `- Question: ${questions.get(row.id) ?? fail(`${row.id} is not in the report's cases file`)}`,
      `- Answer: ${row.answer ?? ""}`,
      ...(row.quotes
        ? row.quotes.map((q) => `- Quote (${q.article_id}): ${q.quote}`)
        : [`- Quote: ${row.quote ?? ""}`]),
      "",
    );
    for (const id of row.cited_ids) {
      const article = articles.find((a) => a.id === id) ?? fail(`${row.id} cites ${id}, which is not a help article`);
      out.push(`Cited article ${id}: ${article.title}`, "", ...article.body.split("\n").map((line) => `> ${line}`.trimEnd()), "");
    }
    out.push("Adds unsupported detail? yes / no, and what:", "");
  }
  return out.join("\n");
}

const FIELDS = ["adds_detail", "note"];

/** Chinmay's scores, checked against the report. null if the file doesn't exist yet. */
function loadScores(path: string, report: Report): Map<string, Score> | null {
  if (!existsSync(path)) return null;
  const raw: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    fail(`${path} must be an object of case ids, e.g. { "C23": { "adds_detail": true, "note": "..." } }`);
  }
  const scores = new Map<string, Score>();
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    const row = report.rows.find((r) => r.id === id) ?? fail(`${id} is not a case in this report`);
    if (row.outcome !== "answered") {
      fail(`${id} was not answered in this report (outcome ${row.outcome}); only answered cases can be scored`);
    }
    if (typeof value !== "object" || value === null || Array.isArray(value)) fail(`${id} must be an object`);
    const score = value as Record<string, unknown>;
    for (const key of Object.keys(score)) {
      if (!FIELDS.includes(key)) fail(`${id} has an unknown field "${key}"; allowed fields: ${FIELDS.join(", ")}`);
    }
    if (typeof score.adds_detail !== "boolean") fail(`${id}: adds_detail must be true or false`);
    if (score.note !== undefined && typeof score.note !== "string") fail(`${id}: note must be text`);
    scores.set(id, { adds_detail: score.adds_detail as boolean, note: score.note as string | undefined });
  }
  return scores;
}

function summaryText(name: string, report: Report, scoresPath: string, scores: Map<string, Score> | null): string {
  const ids = answered(report).map((r) => r.id);
  const scored = ids.filter((id) => scores?.has(id));
  const withDetail = scored.filter((id) => scores!.get(id)!.adds_detail === true);
  const notScored = ids.filter((id) => !scores?.has(id));
  const list = (items: string[]) => (items.length === 0 ? "" : ` (${items.join(", ")})`);
  return [
    `# Hand-score summary: ${name}`,
    "",
    `- Scores file: ${scoresPath}${scores === null ? " (not found)" : ""}`,
    `- Answered cases: ${ids.length}`,
    `- Scored so far: ${scored.length}`,
    `- With an added detail: ${withDetail.length}${list(
      withDetail.map((id) => {
        const note = scores!.get(id)!.note;
        return note ? `${id}: ${note}` : id;
      }),
    )}`,
    `- Not scored yet: ${notScored.length}${list(notScored)}`,
    "",
  ].join("\n");
}

/** Writes the worksheet (or, with summary, the summary) next to the report. Throws a plain message on bad input. */
export function runHandscore(options: HandscoreOptions): { written: string; text: string } {
  const name = baseName(options.reportPath);
  const { report, questions } = loadReport(options.reportPath, options.home);
  const folder = dirname(options.reportPath);
  if (options.summary) {
    const scoresPath = join(options.scoresDir, `${name}.json`);
    const text = summaryText(name, report, scoresPath, loadScores(scoresPath, report));
    const written = join(folder, `${name}-handscore-summary.md`);
    writeFileSync(written, text, "utf8");
    return { written, text };
  }
  const text = worksheet(name, report, questions, options.articles);
  const written = join(folder, `${name}-handscore.md`);
  writeFileSync(written, text, "utf8");
  return { written, text };
}

export function parseHandscoreArgs(argv: string[]): { report: string; summary: boolean } | { error: string } {
  try {
    const { values } = parseArgs({
      args: argv,
      options: { report: { type: "string" }, summary: { type: "boolean", default: false } },
      strict: true,
      allowPositionals: false,
    });
    if (!values.report || !values.report.endsWith(".json")) {
      return { error: "--report must name an eval report .json file" };
    }
    return { report: values.report, summary: values.summary };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}
