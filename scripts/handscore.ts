// Hand scoring of "Adds unsupported detail?" (no AI):
//
//   npm run handscore -- --report docs/evals/<date>-<label>.json             writes <same name>-handscore.md
//   npm run handscore -- --report docs/evals/<date>-<label>.json --summary   prints and writes <same name>-handscore-summary.md
//
// Scores are Chinmay's, in evals/hand-scores/<date>-<label>.json. This script only reads them.

import { relative, resolve } from "node:path";
import { articles } from "../lib/help-centre";
import { parseHandscoreArgs, runHandscore } from "./handscore-runner";

const argv = process.argv.slice(1);
const first = argv.findIndex((a) => a.startsWith("--"));
const args = parseHandscoreArgs(first === -1 ? [] : argv.slice(first));
if ("error" in args) {
  console.error(`${args.error}\nUsage: npm run handscore -- --report docs/evals/<date>-<label>.json [--summary]`);
  process.exit(1);
}

try {
  const result = runHandscore({
    reportPath: resolve(args.report),
    summary: args.summary,
    scoresDir: resolve("evals/hand-scores"),
    articles,
  });
  if (args.summary) console.log(result.text);
  console.log(`Wrote ${relative(process.cwd(), result.written)}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
