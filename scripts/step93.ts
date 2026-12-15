// Phase B of Step 93 (the paid runs), wired to the Claude API and the files. The logic and
// its tests are in step93-runner.ts.
//
//   npm run ai:round -- plan                    free: what would be sent, and the cost
//   npm run ai:round -- all --go STEP-93-B      the whole round (only after Chinmay's go)
//   npm run ai:round -- topics|drafts|compare|latency --go STEP-93-B      one part
//   npm run ai:round -- agreement               free: AI labels against the filled sheet
//   npm run ai:round -- report                  free: the write-up again from saved runs
//
// Uses ANTHROPIC_API_KEY and never prints or writes it. Writes under docs/step-93/ and
// content/insights/. A stopped run can be started again: saved replies are not paid for twice.

import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { LIMITS, type AnthropicModel } from "../lib/ai-config";
import { ANSWER_SCHEMA } from "../lib/ai-schemas";
import { createAiGate, requireKey, runStep } from "../lib/anthropic";
import { readCases } from "../lib/eval-cases";
import { renderMarkdown, type EvalReport } from "../lib/eval-report";
import { articles } from "../lib/help-centre";
import { agreement, parseSheet, TOPIC_PASS_BAR } from "../lib/topic-sheet";
import { topicList, type TopicLabel } from "../lib/topics";
import {
  anthropicBatchApi,
  BUDGET_USD,
  BudgetStop,
  comparisonMarkdown,
  comparisonSheet,
  draftsMarkdown,
  parseStepArgs,
  planRound,
  runCompare,
  runDrafts,
  runLatency,
  runTopics,
  type Ledger,
  type LiveCall,
  type RunnerDeps,
  type Speed,
} from "./step93-runner";

const OUT = "docs/step-93";
const LABELS_FILE = "content/insights/topic-labels.json";
const DRAFTS_FILE = "content/insights/gap-drafts.json";
const SHEET = `${OUT}/topic-label-sheet.csv`;
/** The current model's published counted runs. Not run again. */
const CURRENT = ["docs/evals/2026-12-09-v3-counted-1.json", "docs/evals/2026-12-10-v3-counted-2.json"];
const COMPARED = [
  { model: "claude-haiku-5-5", name: "haiku" },
  { model: "claude-sonnet-5-5", name: "sonnet" },
] as const;

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const readJson = <T>(path: string) => JSON.parse(readFileSync(path, "utf8")) as T;

function writeText(path: string, text: string) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text, "utf8");
}
const writeJson = (path: string, value: unknown) => writeText(path, `${JSON.stringify(value, null, 2)}\n`);

const store: RunnerDeps["store"] = {
  read: (name) => {
    const path = join(OUT, `${name}.json`);
    return existsSync(path) ? readJson<unknown>(path) : null;
  },
  write: (name, value) => writeJson(join(OUT, `${name}.json`), value),
};

function cases() {
  const loaded = readCases(readFileSync("evals/cases.json", "utf8"));
  if ("error" in loaded) fail(`${loaded.error} No calls made.`);
  return loaded.cases;
}

function commit() {
  try {
    return execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
}

async function plan() {
  const { rows, expectedUsd } = await planRound(cases());
  console.log("What Phase B would send (nothing is sent now):\n");
  for (const r of rows) {
    console.log(`  ${r.stage.padEnd(20)} ${String(r.calls).padStart(3)} requests   about $${r.expectedUsd.toFixed(3)}   at most $${r.worstUsd.toFixed(3)}`);
  }
  const calls = rows.reduce((sum, r) => sum + r.calls, 0);
  console.log(`\n  ${calls} requests, about $${expectedUsd.toFixed(2)} in all. The script stops before the spend passes $${BUDGET_USD}.`);
  console.log("  Retries add a few requests. 'At most' is what a part would cost if every reply used its full limit.");
}

/** The comparison table and, once both models have run, the blind reading sheet. */
function writeUp() {
  const current = CURRENT.map((path) => readJson<EvalReport>(path));
  const claude: Partial<Record<AnthropicModel, EvalReport>> = {};
  for (const { model, name } of COMPARED) {
    const report = store.read(`compare-${name}`) as EvalReport | null;
    if (report) claude[model] = report;
  }
  if (Object.keys(claude).length === 0) return console.log("No comparison run is saved yet.");
  const latency = (store.read("speed") ?? {}) as Partial<Record<AnthropicModel, Speed>>;
  writeText(`${OUT}/comparison.md`, comparisonMarkdown({ current, claude, latency, ledger: store.read("spend") as Ledger | null }));
  console.log(`Wrote ${OUT}/comparison.md`);

  // Never written over: it may hold notes.
  const sheetPath = `${OUT}/blind-sheet.md`;
  if (Object.keys(claude).length === COMPARED.length && !existsSync(sheetPath)) {
    const { sheet, key } = comparisonSheet(cases(), current, claude);
    writeText(sheetPath, sheet);
    writeJson(`${OUT}/blind-key.json`, key);
    console.log(`Wrote ${sheetPath} and its key`);
  }
}

function checkAgreement() {
  const file = readJson<{ model: string | null; labels: Partial<Record<string, TopicLabel>> }>(LABELS_FILE);
  if (!file.model) fail("No AI labels yet: the topic run has not happened.");
  const result = agreement(file.labels, parseSheet(readFileSync(SHEET, "utf8")), topicList(articles));
  if (result.notFilled.length === result.of) fail(`The sheet is not filled in yet: ${SHEET}`);
  const verdict = result.notFilled.length > 0 ? "INCOMPLETE" : result.agree >= TOPIC_PASS_BAR ? "PASS" : "FAIL";
  const lines = [
    "# Topic labels against the hand labels (Step 93)",
    "",
    `${verdict}: ${result.agree} of ${result.of} agree (the bar is at least ${TOPIC_PASS_BAR}). Model ${file.model}.`,
    "The sheet was labelled by the reviewer at Chinmay's request (13 Dec; docs/DECISIONS.md, 2026-12-15).",
    "",
    ...(result.notFilled.length ? [`Not filled in: ${result.notFilled.join(", ")}`] : []),
    ...(result.notInList.length ? [`Not one of the labels: ${result.notInList.join(", ")}`] : []),
    ...result.disagreements.map((d) => `- ${d.id}: by hand "${d.hand}", AI "${d.ai ?? "no label"}"`),
  ];
  writeText(`${OUT}/topic-agreement.md`, `${lines.join("\n")}\n`);
  console.log(lines.join("\n"));
}

async function main() {
  const args = parseStepArgs(process.argv.slice(1));
  if ("error" in args) fail(args.error);
  const { stage } = args;
  if (stage === "plan") return plan();
  if (stage === "report") return writeUp();
  if (stage === "agreement") return checkAgreement();

  // From here on, calls are paid for. Yes or no only about the key, never its value.
  console.log(`  ANTHROPIC_API_KEY set: ${Boolean(process.env.ANTHROPIC_API_KEY?.trim())}`);
  const apiKey = requireKey(() => process.env.ANTHROPIC_API_KEY);
  const deps: RunnerDeps = {
    api: anthropicBatchApi(apiKey),
    store,
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    log: (line) => console.log(line),
    now: () => new Date(),
    commit: commit(),
  };
  const all = cases();
  const wants = (part: string) => stage === "all" || stage === part;

  // The small parts first, the dearest last: if the money limit stops the round, it stops there.
  if (wants("topics")) {
    const file = await runTopics(deps);
    writeJson(LABELS_FILE, file);
    console.log(`Topics: ${Object.keys(file.labels).length} labelled`);
  }
  if (wants("drafts")) {
    const file = await runDrafts(deps);
    writeJson(DRAFTS_FILE, file);
    writeText(`${OUT}/drafts.md`, draftsMarkdown(file));
    console.log(`Drafts: ${file.drafts.length} written, ${file.noDraft.length} did not pass the checks`);
  }

  const compare = async ({ model, name }: (typeof COMPARED)[number]) => {
    const report = await runCompare(deps, model, all);
    store.write(`compare-${name}`, report);
    writeText(`${OUT}/compare-${name}.md`, renderMarkdown(report));
    console.log(`Compared ${model}`);
  };
  if (wants("compare")) await compare(COMPARED[0]);

  if (wants("latency")) {
    const gate = createAiGate({ maxParallel: LIMITS.maxParallel, dailyCalls: LIMITS.dailyCalls });
    const live: LiveCall = (model, { system, user, signal }) =>
      runStep("answer", { system, user, signal, model, schema: ANSWER_SCHEMA }, { getKey: () => apiKey, gate });
    const speed = (store.read("speed") ?? {}) as Partial<Record<AnthropicModel, Speed>>;
    for (const { model } of COMPARED) {
      if (speed[model]) continue;
      speed[model] = await runLatency(deps, model, all, live);
      store.write("speed", speed);
      console.log(`Speed ${model}: middle reply ${speed[model]!.medianSeconds} s`);
    }
  }

  if (wants("compare")) await compare(COMPARED[1]);

  writeUp();
  const ledger = store.read("spend") as Ledger | null;
  console.log(`Spent in all: $${(ledger?.spentUsd ?? 0).toFixed(4)} of $${BUDGET_USD}`);
}

try {
  await main();
} catch (error) {
  if (error instanceof BudgetStop) fail(`${error.message}\nWhat finished is kept. For the table of it: npm run ai:round -- report`);
  // The name and status only: an error's message could repeat what was sent.
  const status = typeof error === "object" && error !== null && "status" in error ? ` ${String(error.status)}` : "";
  fail(`Stopped: ${error instanceof Error ? error.name : "unknown error"}${status}. Saved replies are kept; the same command carries on.`);
}
