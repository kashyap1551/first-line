// The held-out run on Claude Sonnet 5.5 (Step 96), written so that tests can drive it with a fake
// service. scripts/heldout.ts wires it to the Claude API and to the files. PREPARED, NOT RUN:
// nothing here is paid for until Chinmay types the go himself.
//
// What it does: the held-out questions (written by Chinmay alone, kept outside the repo) go through the
// real answer step on Claude Sonnet 5.5, as Step 93's comparison did (Message Batches, the same instructions,
// search and checks), and are scored against the five bars in docs/rounds/STEP-96.md.
//
// Money rules: the cap is $1 and 100 requests, fixed here and not a setting: nothing is submitted whose
// worst case could take the total past $1, and what a batch really cost is added from the reply's token
// counts. Privacy rules: the questions file and the report folder must be outside the repo, and nothing
// printed holds a question or an answer, only counts, ids and dollars.

import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import type { AnthropicModel } from "../lib/ai-config";
import { replayCase } from "../lib/compare";
import { HELDOUT_MAX, HELDOUT_MIN, scoreHeldout, type HeldoutScore } from "../lib/eval-heldout";
import { renderMarkdown, type EvalReport, type ReportRow } from "../lib/eval-report";
import type { EvalCase } from "../lib/eval-score";
import { articles } from "../lib/help-centre";
import { isInside } from "./eval-runner";
import { answerItem, expectedUsd, RETRY_SHARE, runCompare, worstCaseUsd, type BatchItem, type Limits, type RunnerDeps } from "./step93-runner";

export const HELDOUT_GO = "STEP-96-HELDOUT";
/** The hard cap. Not a setting: no command-line flag changes it. */
export const HELDOUT_LIMITS: Limits = { budgetUsd: 1, callCap: 100 };
export const HELDOUT_MODEL: AnthropicModel = "claude-sonnet-5-5";
export const HELDOUT_LABEL = "v3-heldout-sonnet";

export type HeldoutArgs = { stage: "plan" | "run"; cases: string; out: string };

const USAGE = `Usage: plan|run --cases <your questions file> --out <report folder> [--go ${HELDOUT_GO}]  (both paths outside the project folder; "run" needs the go)`;
const outsideOnly = (flag: string, what: string) =>
  `Refusing to start: ${flag} needs ${what} OUTSIDE the project folder, so held-out ${flag === "--cases" ? "questions" : "results"} never land in the repo.`;

/** The command line of `npm run ai:heldout`. Errors name the problem, never the content of a file. */
export function parseHeldoutArgs(argv: string[], projectDir: string = process.cwd()): HeldoutArgs | { error: string } {
  try {
    const { values, positionals } = parseArgs({
      args: argv,
      options: { cases: { type: "string" }, out: { type: "string" }, go: { type: "string" } },
      strict: true,
      allowPositionals: true,
    });
    const [stage, ...extra] = positionals;
    if ((stage !== "plan" && stage !== "run") || extra.length > 0) return { error: `Say plan (free) or run (paid). ${USAGE}` };
    if (!values.cases) return { error: `--cases is needed: the file with your questions. ${USAGE}` };
    if (!values.out) return { error: `--out is needed: the folder for the report. ${USAGE}` };
    if (isInside(resolve(projectDir, values.cases), projectDir)) return { error: outsideOnly("--cases", "a questions file") };
    if (isInside(resolve(projectDir, values.out), projectDir)) return { error: outsideOnly("--out", "a report folder") };
    if (stage === "run" && values.go !== HELDOUT_GO) {
      return { error: `"run" makes paid calls. It runs only after Chinmay's go, as: run --cases <file> --out <folder> --go ${HELDOUT_GO}` };
    }
    return { stage, cases: values.cases, out: values.out };
  } catch (error) {
    return { error: `${error instanceof Error ? error.message : "Not understood."} ${USAGE}` };
  }
}

/** A short fingerprint of the questions file's text. It says whether two runs used the same file; it shows nothing of it. */
export const fileFingerprint = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 16);

/**
 * A report folder keeps the saved replies of a run, and a saved reply is never paid for twice. So a folder
 * must never be used for a different questions file: the old replies would be taken for the new questions.
 */
export function folderConflict(saved: string | null, fingerprint: string): string | null {
  if (saved === null || saved === fingerprint) return null;
  return "This report folder already holds the replies to a different questions file. Use a new, empty folder: the saved replies would otherwise be taken for the new questions.";
}

const norm = (question: string) => question.trim().toLowerCase().replace(/\s+/g, " ");

/** What is wrong with the questions file as a held-out set, or null. Says how many, never which. */
export function checkHeldoutSet(cases: EvalCase[], repoCases: EvalCase[]): string | null {
  if (cases.length < HELDOUT_MIN || cases.length > HELDOUT_MAX) {
    return `The questions file has ${cases.length} questions; it needs ${HELDOUT_MIN} to ${HELDOUT_MAX}.`;
  }
  const seen = new Set(repoCases.map((c) => norm(c.question)));
  const copies = cases.filter((c) => seen.has(norm(c.question))).length;
  if (copies === 1) return "1 question is also in evals/cases.json, so it is not unseen. Write a new one.";
  if (copies > 1) return `${copies} questions are also in evals/cases.json, so they are not unseen. Write new ones.`;
  return null;
}

/** The five bars with this file's numbers, as they will be judged. */
const plannedBars = (cases: EvalCase[]) =>
  scoreHeldout(
    cases.map((c) => ({ id: c.id, expected: c.expected, unsure: c.unsure === true, verdict: "correct", reason: null }) as ReportRow),
  ).bars.map((b) => `${b.label}: ${b.needed}`);

/** Free: what the run would send and cost. Replays nothing through the AI; searches and applies the hard rules only. */
export async function planHeldout(cases: EvalCase[]) {
  const items: BatchItem[] = [];
  for (const c of cases) {
    const r = await replayCase(c, articles, []);
    if ("need" in r) items.push(answerItem(c, r.need, HELDOUT_MODEL));
  }
  const worstUsd = worstCaseUsd(items);
  return {
    questions: cases.length,
    aiRequests: items.length,
    decidedByCode: cases.length - items.length,
    expectedUsd: expectedUsd(items) * (1 + RETRY_SHARE),
    worstUsd,
    capUsd: HELDOUT_LIMITS.budgetUsd,
    callCap: HELDOUT_LIMITS.callCap,
    fits: worstUsd <= HELDOUT_LIMITS.budgetUsd && items.length <= HELDOUT_LIMITS.callCap,
    bars: plannedBars(cases),
  };
}

/** Paid. The cap is set here, over whatever the caller passed. */
export async function runHeldout(deps: RunnerDeps, cases: EvalCase[]): Promise<{ report: EvalReport; score: HeldoutScore }> {
  const report = await runCompare({ ...deps, limits: HELDOUT_LIMITS }, HELDOUT_MODEL, cases, {
    label: HELDOUT_LABEL,
    casesFile: "outside the repo",
  });
  return { report, score: scoreHeldout(report.rows) };
}

const verdictWord = (pass: boolean) => (pass ? "PASS" : "FAIL");

/** What is printed at the end: counts and ids. Never a question or an answer. */
export function summaryLines(report: EvalReport, score: HeldoutScore): string[] {
  return [
    `Held-out run on Claude Sonnet 5.5: ${verdictWord(score.pass)}`,
    ...score.bars.map((b) => `  ${b.label}: needed ${b.needed}, got ${b.got}: ${verdictWord(b.pass)}`),
    `  Not as expected: ${score.notMet.length ? score.notMet.join(", ") : "none"}`,
    `  Cases marked unsure (left out of the bars): ${score.unsure.of}, ${score.unsure.correct} as expected, ${score.unsure.wrong} wrong`,
    `  First quote failed the check, one more try: ${score.quoteRetries}. Handed over after a second failed quote: ${score.failedQuoteIds.length ? score.failedQuoteIds.join(", ") : "none"}`,
    ...(report.status === "COMPLETE" ? [] : ["  The run is INCOMPLETE: some questions have no result."]),
  ];
}

/** The report file, for a folder outside the repo: the bars first, then the run's own report. */
export function heldoutMarkdown(report: EvalReport, score: HeldoutScore): string {
  return [
    "# Held-out run on Claude Sonnet 5.5",
    "",
    `Run on ${report.meta.date}, ${report.meta.caseCount} questions written by Chinmay alone. **Keep this file outside the repo.** It holds answers to questions nobody building the site has seen. Do not paste it into a chat or into Claude Code; the printed summary (counts and ids only) is the part to share.`,
    "",
    "## Pass bars",
    "",
    "Written in docs/rounds/STEP-96.md before the run.",
    "",
    "| Bar | Needed | Got | Verdict |",
    "|---|---|---|---|",
    ...score.bars.map((b) => `| ${b.label} | ${b.needed} | ${b.got} | ${verdictWord(b.pass)} |`),
    "",
    `**Overall: ${verdictWord(score.pass)}.**`,
    "",
    ...summaryLines(report, score).slice(1 + score.bars.length),
    "",
    "---",
    "",
    renderMarkdown(report),
  ].join("\n");
}
