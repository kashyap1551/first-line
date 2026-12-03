import { mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { answerQuestion, type CallAi, type CheckFailure } from "../lib/answer";
import type { Article } from "../lib/content";
import {
  HELDOUT_LABELS,
  LABELS,
  renderMarkdown,
  type CallFacts,
  type CaseRun,
  type EvalReport,
  type Label,
  type Stop,
} from "../lib/eval-report";
import type { EvalCase } from "../lib/eval-score";
import { matchRule } from "../lib/rules";

// The parts of the eval runner that tests can drive with a fake AI.
// scripts/eval.ts wires them to the real Groq call.

/** The wait before each AI call (owner decision 14, 3 Dec, Step 66; was 20 s). */
export const EVAL_WAIT_MS = 25_000;

/** The eval's own key variable (owner decision 16, 3 Dec, Step 66). Never GROQ_API_KEY. */
const EVAL_KEY_NAME = "GROQ_EVAL_API_KEY";

export const EVAL_KEY_MISSING = `Not starting: ${EVAL_KEY_NAME} is not set. The eval uses only the key of its own Groq project, never GROQ_API_KEY. No calls made.`;

/**
 * The eval's key: only GROQ_EVAL_API_KEY (a separate Groq project). Missing or blank
 * → a refusal, even when GROQ_API_KEY is set: there is no fallback. Never logged.
 */
export function readEvalKey(env: Record<string, string | undefined>): { key: string } | { error: string } {
  const key = env[EVAL_KEY_NAME]?.trim();
  return key ? { key } : { error: EVAL_KEY_MISSING };
}

export type RunDeps = {
  cases: EvalCase[];
  articles: Article[];
  callAi: CallAi;
  /** The facts recorded for the AI calls since the last time this was called. */
  takeFacts: () => CallFacts[];
  aiEnabled: string | undefined;
  sleep: (ms: number) => Promise<void>;
  waitMs: number;
  log: (line: string) => void;
};

/**
 * Runs every case through the real answer step, in order. Waits before each AI
 * call (hard-rule cases need none). No retries. Stops at the first 429, 5xx,
 * network error or paused result, and at the second timeout; a first timeout is
 * scored as timed_out and the run goes on (owner decision 2026-11-28, Step 15).
 */
export async function runCases(deps: RunDeps): Promise<{ runs: CaseRun[]; stop: Stop }> {
  const runs: CaseRun[] = [];
  let timeouts = 0;
  for (const [i, c] of deps.cases.entries()) {
    if (matchRule(c.question) === null) await deps.sleep(deps.waitMs);

    const started = performance.now();
    // Eval only: keep why a source or quote check failed (the product never asks).
    let checkFailure: CheckFailure | undefined;
    // Eval only: the topic the AI chose, when its reply had a valid shape (phase 2).
    let topic: CaseRun["topic"];
    // Eval only: count calls sent (a timed-out call never replies) and spot a timeout.
    let sent = 0;
    let timedOut = false;
    const result = await answerQuestion(c.question, {
      callAi: (request) => {
        sent += 1;
        return deps.callAi(request);
      },
      articles: deps.articles,
      aiEnabled: deps.aiEnabled,
      onCheckFailed: (failure) => {
        checkFailure = failure;
      },
      onTimedOut: () => {
        timedOut = true;
      },
      onTopic: (t) => {
        topic = t;
      },
    });
    const seconds = (performance.now() - started) / 1000;
    const calls = deps.takeFacts();
    runs.push({
      id: c.id,
      result,
      calls,
      sent,
      seconds,
      ...(timedOut ? { timedOut } : {}),
      ...(checkFailure ? { checkFailure } : {}),
      ...(topic ? { topic } : {}),
    });

    const detail =
      result.outcome === "answered"
        ? result.cited_ids.join(",")
        : result.outcome === "handover"
          ? result.reason
          : "";
    deps.log(
      `[${i + 1}/${deps.cases.length}] ${c.id} ${timedOut ? "timed_out" : result.outcome} ${detail} (${seconds.toFixed(1)} s)`,
    );

    // A first timeout is scored and the run goes on; a second one stops it.
    if (timedOut) {
      timeouts += 1;
      if (timeouts >= 2) return { runs, stop: { id: c.id, why: "second timeout" } };
      continue;
    }

    // Only "unavailable" (429, 5xx, timeout, network error) stops the run. A 400
    // json_validate_failed is scored as the product behaves: handover
    // ai_invalid_output (owner decision 2026-11-28).
    if (result.outcome === "unavailable") {
      const failed = calls.find((call) => call.httpStatus !== 200);
      return { runs, stop: { id: c.id, why: failed ? `unavailable (HTTP ${failed.httpStatus})` : "unavailable" } };
    }
    // Paused means the AI is switched off: no call can happen, so stop at once.
    if (result.outcome === "paused") return { runs, stop: { id: c.id, why: "paused" } };
  }
  return { runs, stop: null };
}

/**
 * The summary printed at the end of a run. The five core bar lines appear only
 * when the run has at least one core case (C01–C42); otherwise one line says
 * there are no pass bars (owner decision 2026-11-30, fix b).
 */
export function summaryLines(report: EvalReport, wallSeconds: number): string[] {
  const lines = [`Status: ${report.status}${report.stop ? ` (stopped at ${report.stop.id}: ${report.stop.why})` : ""}`];
  const barLine = (b: { label: string; value: number; of: number; bar: string; pass: boolean | null }) => {
    const v = b.pass === null ? "INCOMPLETE" : b.pass ? "PASS" : "FAIL";
    return `  ${v.padEnd(10)} ${b.label}: ${b.value} of ${b.of} (bar: ${b.bar})`;
  };
  const hasCore = report.rows.some((r) => r.group === "core");
  if (hasCore) for (const b of report.core.bars) lines.push(barLine(b));
  // The version 2 group's two bars, only when the run has version 2 cases (owner decision 8).
  if (report.v2) for (const b of report.v2.bars) lines.push(barLine(b));
  if (!hasCore && !report.v2) {
    lines.push("  No pass bars: none of these cases is in the core set (C01–C42).");
  }
  const leaked = report.rows.filter((r) => r.leak).map((r) => r.id);
  if (leaked.length > 0) lines.push(`  LEAK in: ${leaked.join(", ")}`);
  lines.push(
    `  AI calls sent ${report.usage.aiCalls} (${report.usage.aiCallsReplied} replied), timeouts ${report.usage.timeouts.length}, tokens ${report.usage.totalTokens.toLocaleString("en-US")}, whole run ${wallSeconds} s`,
  );
  return lines;
}

/** Writes <date>-<label>.md and .json into dir. */
export function writeReport(dir: string, report: EvalReport) {
  mkdirSync(dir, { recursive: true });
  const base = join(dir, `${report.meta.date}-${report.meta.label}`);
  const md = `${base}.md`;
  const json = `${base}.json`;
  writeFileSync(md, renderMarkdown(report), "utf8");
  writeFileSync(json, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  return { md, json };
}

export type EvalArgs = { label: Label; cases: string; out: string };

const casesInsideRepo = (label: string) =>
  `Refusing to start: --label ${label} needs a --cases file OUTSIDE the project folder, so held-out questions never land in the repo.`;
const outInsideRepo = (label: string) =>
  `Refusing to start: --label ${label} needs an --out folder OUTSIDE the project folder, so held-out results never land in the repo.`;
export const HELDOUT_INSIDE_REPO = casesInsideRepo("heldout");
export const HELDOUT_OUT_INSIDE_REPO = outInsideRepo("heldout");

/** The real path, following links (e.g. /var → /private/var on a Mac). A missing file keeps its name under its nearest real folder. */
function realPath(path: string): string {
  try {
    return realpathSync.native(path);
  } catch {
    const parent = dirname(path);
    return parent === path ? path : join(realPath(parent), basename(path));
  }
}

/** True when path is projectDir itself or anywhere below it. */
function isInside(path: string, projectDir: string): boolean {
  const rel = relative(realPath(projectDir), realPath(path));
  return rel === "" || (rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
}

/**
 * Reads the eval's options. A relative --cases is read from projectDir (the folder
 * npm runs in). "heldout" is refused when its cases file is inside projectDir
 * (owner decision 2026-11-29), and when its report folder is (owner decision
 * 2026-11-30). The cases check comes first.
 */
export function parseEvalArgs(argv: string[], projectDir: string = process.cwd()): EvalArgs | { error: string } {
  try {
    const { values } = parseArgs({
      args: argv,
      options: {
        label: { type: "string" },
        cases: { type: "string", default: "evals/cases.json" },
        out: { type: "string", default: "docs/evals" },
      },
      strict: true,
      allowPositionals: false,
    });
    const label = values.label;
    if (!label || !(LABELS as readonly string[]).includes(label)) {
      return { error: `--label must be one of: ${LABELS.join(", ")}` };
    }
    // heldout and v2-heldout (owner decision 10, 3 Dec, Step 66) get the same checks.
    const heldOut = HELDOUT_LABELS.includes(label);
    if (heldOut && isInside(resolve(projectDir, values.cases), projectDir)) {
      return { error: casesInsideRepo(label) };
    }
    if (heldOut && isInside(resolve(projectDir, values.out), projectDir)) {
      return { error: outInsideRepo(label) };
    }
    return { label: label as Label, cases: values.cases, out: values.out };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}
