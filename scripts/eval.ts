// The eval run: every case through the real answer step with the real AI.
//
//   npm run eval -- --label calibration|calibration-2
//   npm run eval -- --label counted-1 [--cases /path/held-out.json] [--out /path/folder]
//   npm run eval -- --label heldout --cases <file outside the repo> --out <folder outside the repo> (both refused inside the repo)
//   npm run eval -- --label v1-baseline|v2-practice|v2-counted-1|v2-counted-2
//   npm run eval -- --label v2-heldout --cases <file outside the repo> --out <folder outside the repo>
//   npm run eval -- --label v3-practice|v3-counted-1|v3-counted-2
//   npm run eval -- --label v3-heldout --cases <file outside the repo> --out <folder outside the repo>
//   Any run can add --max-calls N: no AI call beyond N is ever sent, and the run stops there.
//
// Uses only GROQ_EVAL_API_KEY (its own Groq project), never GROQ_API_KEY (owner
// decision 16, 3 Dec). Waits 30 s before each AI call, stops when the AI is
// unavailable and writes <out>/<date>-<label>.md and .json. The one exception: a
// call that got no HTTP reply at all is sent once more after the wait, at most 2
// times per run (owner decision 4 Dec, Step 72b). Never prints or writes the key.

import { execSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import {
  COUNTED_LABELS,
  countedConflict,
  buildReport,
  estimate,
  fingerprintConflict,
  LABELS,
  localDate,
  type RunMeta,
} from "../lib/eval-report";
import { readCases } from "../lib/eval-cases";
import { groqCall } from "../lib/groq";
import { GROQ_MODEL, REQUEST_FINGERPRINT } from "../lib/groq-request";
import { articles } from "../lib/help-centre";
import { PROMPT } from "../lib/prompt";
import { EVAL_WAIT_MS, parseEvalArgs, readEvalKey, runCases, summaryLines, writeReport } from "./eval-runner";
import { observeGroqCalls } from "./groq-observer";

function git(command: string): string {
  try {
    return execSync(`git ${command}`, { encoding: "utf8" }).trim();
  } catch {
    return "";
  }
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

async function main() {
  const argv = process.argv.slice(1);
  const first = argv.findIndex((a) => a.startsWith("--"));
  const args = parseEvalArgs(first === -1 ? [] : argv.slice(first));
  if ("error" in args) {
    fail(`${args.error}\nUsage: npm run eval -- --label ${LABELS.join("|")} [--cases file] [--out folder] [--max-calls N]`);
  }

  const casesPath = resolve(args.cases);
  if (!existsSync(casesPath)) fail(`Cases file not found: ${args.cases}`);
  // An unknown field or value stops here, before any AI call (Step 79b).
  const loaded = readCases(readFileSync(casesPath, "utf8"));
  if ("error" in loaded) fail(`${loaded.error} No calls made.`);
  const { cases } = loaded;

  const now = new Date();
  const meta: RunMeta = {
    date: localDate(now),
    startedAt: now.toISOString(),
    label: args.label,
    commit: git("rev-parse --short HEAD") || "unknown",
    dirty: git("status --porcelain") !== "",
    model: GROQ_MODEL,
    fingerprint: REQUEST_FINGERPRINT,
    casesFile: relative(process.cwd(), casesPath).startsWith("..") ? casesPath : relative(process.cwd(), casesPath),
    caseCount: cases.length,
  };

  console.log(`Eval run: ${meta.label}`);
  console.log(`  date ${meta.date}, commit ${meta.commit}${meta.dirty ? " (uncommitted changes)" : ""}`);
  console.log(`  model ${meta.model}, request fingerprint ${meta.fingerprint}`);
  console.log(`  ${meta.caseCount} cases from ${meta.casesFile}`);
  const cost = estimate(cases);
  console.log(
    `  expected cost: about ${cost.aiCalls} AI calls (${cost.questions} questions and about ${cost.retries} retries), about ${cost.tokens.toLocaleString("en-US")} tokens, about ${cost.minutes} minutes`,
  );

  if (args.maxCalls !== undefined) console.log(`  limit: no more than ${args.maxCalls} AI calls are sent`);

  const outDir = resolve(args.out);
  const existing = existsSync(outDir) ? readdirSync(outDir) : [];
  const conflict = countedConflict(existing, meta.date, meta.label);
  if (conflict) fail(conflict);
  // The counted runs of a version share one fingerprint, not an earlier version's.
  const countedReports = existing
    .filter((f) => COUNTED_LABELS.some((l) => f.endsWith(`-${l}.json`)))
    .map((file) => {
      const m = (JSON.parse(readFileSync(resolve(outDir, file), "utf8")) as { meta: RunMeta }).meta;
      return { file, label: m.label, fingerprint: m.fingerprint };
    });
  const fingerprintClash = fingerprintConflict(countedReports, meta.label, meta.fingerprint);
  if (fingerprintClash) fail(fingerprintClash);
  if (existing.includes(`${meta.date}-${meta.label}.json`)) {
    console.log(`  note: this replaces the existing ${meta.date}-${meta.label} report`);
  }

  // Yes/no only. Never the values.
  const evalKey = readEvalKey(process.env);
  console.log(`  eval key set: ${"key" in evalKey}, AI_ENABLED is exactly true: ${process.env.AI_ENABLED === "true"}`);
  if ("error" in evalKey) fail(evalKey.error);
  if (process.env.AI_ENABLED !== "true") {
    fail("Not starting: the AI is not switched on. No calls made.");
  }
  const callAi = groqCall(() => evalKey.key);

  const observer = observeGroqCalls();
  const started = performance.now();
  let result;
  try {
    result = await runCases({
      cases,
      articles,
      callAi,
      takeFacts: observer.takeFacts,
      aiEnabled: process.env.AI_ENABLED,
      sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
      waitMs: EVAL_WAIT_MS,
      log: (line) => console.log(line),
      maxCalls: args.maxCalls,
    });
  } finally {
    observer.restore();
  }
  meta.wallSeconds = Number(((performance.now() - started) / 1000).toFixed(1));

  const report = buildReport(meta, cases, result.runs, result.stop, PROMPT, articles);
  const paths = writeReport(outDir, report);

  console.log("");
  for (const line of summaryLines(report, meta.wallSeconds)) console.log(line);
  console.log(`Wrote ${relative(process.cwd(), paths.md)} and ${relative(process.cwd(), paths.json)}`);
}

await main();
