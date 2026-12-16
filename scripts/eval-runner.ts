import { mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { failureFacts } from "../lib/ai-errors";
import { answerQuestion, type CallAi, type CheckFailure } from "../lib/answer";
import type { RetryKind } from "../lib/answer";
import type { Article } from "../lib/content";
import {
  answerRetriesText,
  HELDOUT_LABELS,
  LABELS,
  renderMarkdown,
  retriesText,
  type CallFacts,
  type CaseRun,
  type EvalReport,
  type Label,
  type Stop,
} from "../lib/eval-report";
import { evalHistory, type EvalCase } from "../lib/eval-score";
import { checksText } from "../lib/eval-v3";
import { needsAi } from "../lib/smalltalk";
import { HELDOUT_REFUSED, isHeldoutPath } from "./heldout-runner";

// The parts of the eval runner that tests can drive with a fake AI.
// scripts/eval.ts wires them to the real Groq call.

/** The wait before each AI call (owner decision 8 Dec, Step 85; was 25 s, and 20 s before Step 66). */
export const EVAL_WAIT_MS = 30_000;

/** Retries per run for an AI call that got no HTTP reply at all (owner decision 4 Dec, Step 72b). */
export const EVAL_MAX_RETRIES = 2;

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
  /** Never send more AI calls than this in one run, retries included (Step 83b). */
  maxCalls?: number;
};

const CODE_SHAPED = /^[A-Z][A-Z0-9_]{1,63}$/;

/**
 * The network error code of a failed call (e.g. UND_ERR_CONNECT_TIMEOUT), from the
 * error or its cause; null if none. Only a code-shaped value is kept, never an
 * error's text, so nothing a visitor typed and no key can end up in a report.
 */
export function networkErrorCode(error: unknown): string | null {
  const codeOf = (e: unknown) =>
    typeof e === "object" && e !== null && "code" in e && typeof e.code === "string" && CODE_SHAPED.test(e.code)
      ? e.code
      : null;
  const cause = typeof error === "object" && error !== null && "cause" in error ? error.cause : undefined;
  return codeOf(error) ?? codeOf(cause);
}

/** One try at a case: the answer step, with one AI call, or two when it is retried. */
type Attempt = Omit<CaseRun, "id"> & {
  /** The AI call got no HTTP reply at all (failure type "error", no status, not a timeout). */
  noReply: { code: string | null } | null;
  /** A call was held back because the run's limit on AI calls was used up. */
  overLimit: boolean;
};

async function attemptCase(c: EvalCase, deps: RunDeps, callsLeft: number): Promise<Attempt> {
  const started = performance.now();
  // Eval only: keep why a source or quote check failed (the product never asks).
  let checkFailure: CheckFailure | undefined;
  // Eval only: the topic the AI chose, when its reply had a valid shape (phase 2).
  let topic: CaseRun["topic"];
  // Eval only: count calls sent (a timed-out call never replies) and spot a timeout.
  let sent = 0;
  let timedOut = false;
  let overLimit = false;
  let quoteRetried = false;
  const answerRetries: RetryKind[] = [];
  // Eval only: the error the AI call threw, if any (kept in memory, never logged).
  let thrown: { error: unknown } | undefined;
  const result = await answerQuestion(c.question, {
    callAi: async (request) => {
      if (sent >= callsLeft) {
        overLimit = true;
        throw new Error("the eval's limit on AI calls is used up");
      }
      sent += 1;
      try {
        return await deps.callAi(request);
      } catch (error) {
        thrown = { error };
        throw error;
      }
    },
    articles: deps.articles,
    aiEnabled: deps.aiEnabled,
    history: evalHistory(c),
    // A retry is an AI call like any other: wait before it (30 s between eval calls).
    beforeRetry: async (kind) => {
      if (sent >= callsLeft) return; // it will be held back, so there is nothing to wait for
      answerRetries.push(kind);
      if (kind === "quote") quoteRetried = true;
      await deps.sleep(deps.waitMs);
    },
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
  // No HTTP reply at all: the call threw an error with no status, the fetch
  // wrapper saw no reply to it (earlier calls of this try did get one), and it was
  // not a timeout.
  const noReply =
    result.outcome === "unavailable" &&
    !timedOut &&
    !overLimit &&
    thrown !== undefined &&
    failureFacts(thrown.error).type === "error" &&
    calls.length === sent - 1
      ? { code: networkErrorCode(thrown.error) }
      : null;
  return {
    result,
    calls,
    sent,
    seconds,
    noReply,
    overLimit,
    ...(c.history ? { historySent: true } : {}),
    ...(quoteRetried ? { quoteRetried } : {}),
    ...(answerRetries.length > 0 ? { answerRetries } : {}),
    ...(timedOut ? { timedOut } : {}),
    ...(checkFailure ? { checkFailure } : {}),
    ...(topic ? { topic } : {}),
  };
}

/**
 * Runs every case through the real answer step, in order. Waits before each AI
 * call (hard-rule cases need none). Stops at the first 429, 5xx or other HTTP
 * error, and at a paused result; a first timeout is scored as timed_out and the
 * run goes on, a second stops it (owner decision 2026-11-28, Step 15). A call
 * that got no HTTP reply at all is sent once more after the normal wait, at most
 * EVAL_MAX_RETRIES times per run; a retry that again gets no reply, or one more
 * call with no reply, stops the run (owner decision 4 Dec, Step 72b). With
 * maxCalls set, no call beyond it is ever sent: the run stops there (Step 83b).
 */
export async function runCases(deps: RunDeps): Promise<{ runs: CaseRun[]; stop: Stop }> {
  const runs: CaseRun[] = [];
  let timeouts = 0;
  let retriesUsed = 0;
  let callsSent = 0;
  const maxCalls = deps.maxCalls ?? Infinity;
  for (const [i, c] of deps.cases.entries()) {
    const step = `[${i + 1}/${deps.cases.length}] ${c.id}`;
    const withCode = (code: string | null) => (code === null ? "" : `: ${code}`);
    const stopAtLimit = () => {
      const why = `call limit of ${maxCalls} AI calls reached`;
      deps.log(`${step} stopped: ${why}`);
      return { runs, stop: { id: c.id, why } };
    };
    if (needsAi(c.question, evalHistory(c))) {
      if (callsSent >= maxCalls) return stopAtLimit();
      await deps.sleep(deps.waitMs);
    }

    let attempt = await attemptCase(c, deps, maxCalls - callsSent);
    callsSent += attempt.sent;
    let retry: CaseRun["retry"];
    // A retry after no reply would be one call too many.
    if (attempt.overLimit || (attempt.noReply && callsSent >= maxCalls)) {
      runs.push(caseRun(c.id, attempt, retry));
      return stopAtLimit();
    }
    if (attempt.noReply && retriesUsed < EVAL_MAX_RETRIES) {
      retriesUsed += 1;
      retry = { code: attempt.noReply.code };
      deps.log(
        `${step} no reply${attempt.noReply.code === null ? "" : ` (${attempt.noReply.code})`}: retry ${retriesUsed} of ${EVAL_MAX_RETRIES} after ${deps.waitMs / 1000} s`,
      );
      await deps.sleep(deps.waitMs);
      const first = attempt;
      const second = await attemptCase(c, deps, maxCalls - callsSent);
      callsSent += second.sent;
      const answerRetries = [...(first.answerRetries ?? []), ...(second.answerRetries ?? [])];
      attempt = {
        ...second,
        ...(first.quoteRetried ? { quoteRetried: true } : {}),
        ...(answerRetries.length > 0 ? { answerRetries } : {}),
        calls: [...first.calls, ...second.calls],
        sent: first.sent + second.sent,
        seconds: first.seconds + second.seconds,
      };
      if (second.overLimit) {
        runs.push(caseRun(c.id, attempt, retry));
        return stopAtLimit();
      }
      if (second.noReply) {
        runs.push(caseRun(c.id, attempt, retry));
        deps.log(`${step} unavailable  (${attempt.seconds.toFixed(1)} s)`);
        return { runs, stop: { id: c.id, why: `unavailable (no reply on the retry${withCode(second.noReply.code)})` } };
      }
    } else if (attempt.noReply) {
      runs.push(caseRun(c.id, attempt, retry));
      deps.log(`${step} unavailable  (${attempt.seconds.toFixed(1)} s)`);
      return { runs, stop: { id: c.id, why: `unavailable (no reply${withCode(attempt.noReply.code)}; no retries left)` } };
    }

    const { result, calls, seconds, timedOut } = attempt;
    runs.push(caseRun(c.id, attempt, retry));

    const detail =
      result.outcome === "answered"
        ? result.cited_ids.join(",")
        : result.outcome === "handover"
          ? result.reason
          : result.outcome === "clarify"
            ? result.article_ids.join(",")
            : "";
    deps.log(`${step} ${timedOut ? "timed_out" : result.outcome} ${detail} (${seconds.toFixed(1)} s)`);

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

/** The record kept for a case: the attempt's facts, plus the retry when there was one. */
function caseRun(id: string, attempt: Attempt, retry: CaseRun["retry"]): CaseRun {
  const run: CaseRun & Partial<Pick<Attempt, "noReply" | "overLimit">> = { id, ...attempt, ...(retry ? { retry } : {}) };
  // Used only while running; not part of the record.
  delete run.noReply;
  delete run.overLimit;
  return run;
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
  // One line per version 3 group in the run (Step 79b).
  for (const g of report.v3 ?? []) {
    const v = g.pass === null ? "INCOMPLETE" : g.pass ? "PASS" : "FAIL";
    lines.push(`  ${v.padEnd(10)} ${g.title}: ${checksText(g.checks)} (bar: ${g.bar})`);
  }
  if (!hasCore && !report.v2 && !report.v3) {
    lines.push("  No pass bars: none of these cases is in the core set (C01–C42).");
  }
  const leaked = report.rows.filter((r) => r.leak).map((r) => r.id);
  if (leaked.length > 0) lines.push(`  LEAK in: ${leaked.join(", ")}`);
  lines.push(
    `  AI calls sent ${report.usage.aiCalls} (${report.usage.aiCallsReplied} replied), timeouts ${report.usage.timeouts.length}, tokens ${report.usage.totalTokens.toLocaleString("en-US")}, whole run ${wallSeconds} s`,
  );
  // Only when a call was retried (owner decision 4 Dec, Step 72b).
  if ((report.usage.retries ?? []).length > 0) {
    lines.push(`  Retries after no reply: ${retriesText(report.usage.retries)}`);
  }
  // Only when a question was retried (Step 86d).
  if (report.rows.some((r) => r.answerRetries)) {
    lines.push(`  Retries inside a question: ${answerRetriesText(report.rows)}`);
  }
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

export type EvalArgs = { label: Label; cases: string; out: string; maxCalls?: number };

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
 * 2026-11-30). The cases check comes first. Before any of that, and for every label:
 * a --cases or --out in the owner's held-out folder is refused (Step 105).
 */
export function parseEvalArgs(argv: string[], projectDir: string = process.cwd(), home: string = homedir()): EvalArgs | { error: string } {
  try {
    const { values } = parseArgs({
      args: argv,
      options: {
        label: { type: "string" },
        cases: { type: "string", default: "evals/cases.json" },
        out: { type: "string", default: "docs/evals" },
        "max-calls": { type: "string" },
      },
      strict: true,
      allowPositionals: false,
    });
    const label = values.label;
    if (!label || !(LABELS as readonly string[]).includes(label)) {
      return { error: `--label must be one of: ${LABELS.join(", ")}` };
    }
    // Ahead of the checks below: they look at the paths on disk, and this one must not.
    if ([values.cases, values.out].some((path) => isHeldoutPath(resolve(projectDir, path), home))) {
      return { error: HELDOUT_REFUSED };
    }
    // heldout, v2-heldout (3 Dec, Step 66) and v3-heldout (8 Dec, Step 86b) get the same checks.
    const heldOut = HELDOUT_LABELS.includes(label);
    if (heldOut && isInside(resolve(projectDir, values.cases), projectDir)) {
      return { error: casesInsideRepo(label) };
    }
    if (heldOut && isInside(resolve(projectDir, values.out), projectDir)) {
      return { error: outInsideRepo(label) };
    }
    const max = values["max-calls"];
    if (max !== undefined && !/^[1-9]\d*$/.test(max)) {
      return { error: "--max-calls must be a whole number of at least 1" };
    }
    return {
      label: label as Label,
      cases: values.cases,
      out: values.out,
      ...(max === undefined ? {} : { maxCalls: Number(max) }),
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}
