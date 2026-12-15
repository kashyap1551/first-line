// The held-out run on Claude Sonnet 5.5 (Step 96), wired to the Claude API and the files. The logic and
// its tests are in heldout-runner.ts. PREPARED, NOT RUN: it makes paid calls only after Chinmay types the go.
//
//   npm run ai:heldout -- plan --cases <your questions file> --out <report folder>
//        free: checks the file, shows the cost against the cap and the five bars with its numbers
//   npm run ai:heldout -- run --cases <your questions file> --out <report folder> --go STEP-96-HELDOUT
//        paid: sends the questions to Claude Sonnet 5.5, never more than $1 and 100 requests
//
// Both paths must be outside the project folder. Uses ANTHROPIC_API_KEY and never prints or writes it
// (it says only yes or no whether it is set). Prints counts and ids, never a question or an answer.
// A stopped run can be started again with the same command: saved replies are not paid for twice.

import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { requireKey } from "../lib/anthropic";
import { readCases } from "../lib/eval-cases";
import { localDate } from "../lib/eval-report";
import { anthropicBatchApi, BudgetStop, type Ledger, type RunnerDeps } from "./step93-runner";
import {
  checkHeldoutSet,
  fileFingerprint,
  folderConflict,
  HELDOUT_LABEL,
  HELDOUT_LIMITS,
  heldoutMarkdown,
  parseHeldoutArgs,
  planHeldout,
  runHeldout,
  summaryLines,
} from "./heldout-runner";

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function commit() {
  try {
    return execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
}

async function main() {
  const args = parseHeldoutArgs(process.argv.slice(1));
  if ("error" in args) fail(args.error);

  // The questions: read, checked, and never printed. An error names a field or a count, never a question.
  if (!existsSync(args.cases)) fail("The questions file was not found. No calls made.");
  const text = readFileSync(args.cases, "utf8");
  const loaded = readCases(text);
  if ("error" in loaded) fail(`${loaded.error} No calls made.`);
  const repo = readCases(readFileSync("evals/cases.json", "utf8"));
  if ("error" in repo) fail(`${repo.error} No calls made.`);
  const problem = checkHeldoutSet(loaded.cases, repo.cases);
  if (problem) fail(`${problem} No calls made.`);

  if (args.stage === "plan") {
    const plan = await planHeldout(loaded.cases);
    console.log("What the held-out run would send (nothing is sent now):\n");
    console.log(`  ${plan.questions} questions: ${plan.aiRequests} go to Claude Sonnet 5.5, ${plan.decidedByCode} are decided by plain code with no AI call.`);
    console.log(`  Cost: about $${plan.expectedUsd.toFixed(3)} (batch price, with a few retries). Worst case $${plan.worstUsd.toFixed(3)}.`);
    console.log(`  The hard cap: $${plan.capUsd} and ${plan.callCap} requests. The script sends nothing whose worst case could pass it.`);
    console.log(plan.fits ? "  This file fits under the cap." : "  This file does NOT fit under the cap: the run would refuse to start.");
    console.log("\n  The five pass bars for this file (written before the run, in docs/rounds/STEP-96.md):");
    for (const line of plan.bars) console.log(`    - ${line}`);
    return;
  }

  // From here on, calls are paid for. Yes or no only about the key, never its value.
  console.log(`  ANTHROPIC_API_KEY set: ${Boolean(process.env.ANTHROPIC_API_KEY?.trim())}`);
  const apiKey = requireKey(() => process.env.ANTHROPIC_API_KEY);

  const read = (name: string) => {
    const path = join(args.out, `${name}.json`);
    return existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as unknown) : null;
  };
  const write = (name: string, value: unknown) => {
    const path = join(args.out, `${name}.json`);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  };
  // A report folder belongs to one questions file: its saved replies are never paid for twice.
  const fingerprint = fileFingerprint(text);
  const saved = read("raw/file") as { fingerprint: string } | null;
  const conflict = folderConflict(saved?.fingerprint ?? null, fingerprint);
  if (conflict) fail(`${conflict} No calls made.`);
  write("raw/file", { fingerprint });

  const deps: RunnerDeps = {
    api: anthropicBatchApi(apiKey),
    store: { read, write },
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    log: (line) => console.log(line),
    now: () => new Date(),
    commit: commit(),
  };
  const { report, score } = await runHeldout(deps, loaded.cases);

  const date = localDate(new Date(report.meta.startedAt));
  const base = join(args.out, `${date}-${HELDOUT_LABEL}`);
  mkdirSync(args.out, { recursive: true });
  writeFileSync(`${base}.md`, heldoutMarkdown(report, score), "utf8");
  writeFileSync(`${base}.json`, `${JSON.stringify({ report, score }, null, 2)}\n`, "utf8");

  console.log("");
  for (const line of summaryLines(report, score)) console.log(line);
  const ledger = read("spend") as Ledger | null;
  console.log(`\n  Spent: $${(ledger?.spentUsd ?? 0).toFixed(4)} of the $${HELDOUT_LIMITS.budgetUsd} cap.`);
  console.log(`  The report is in ${args.out}. Keep it there, and do not paste it anywhere: share only the lines above.`);
}

try {
  await main();
} catch (error) {
  if (error instanceof BudgetStop) fail(`${error.message}\nWhat finished is kept; the same command carries on.`);
  // The name and status only: an error's message could repeat what was sent.
  const status = typeof error === "object" && error !== null && "status" in error ? ` ${String(error.status)}` : "";
  fail(`Stopped: ${error instanceof Error ? error.name : "unknown error"}${status}. Saved replies are kept; the same command carries on.`);
}
