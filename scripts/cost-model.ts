// Step 101: the cost model, from the saved test logs. Free: reads files, calls nothing.
//
//   npm run cost-model              prints the table
//   npm run cost-model -- --write   also writes docs/overnight/step-101-cost-model.md
//
// The arithmetic and its tests are in lib/cost-model.ts and tests/cost-model.test.ts.

import { readFileSync, writeFileSync } from "node:fs";
import { observe, renderReport, type SavedCall, type SavedRow } from "../lib/cost-model";

const SAVED = "docs/step-93/compare-sonnet.json";
const REPORT = "docs/overnight/step-101-cost-model.md";

const saved = JSON.parse(readFileSync(SAVED, "utf8")) as { rows: SavedRow[]; usage: { calls: SavedCall[] } };
const report = renderReport(observe(saved.rows, saved.usage.calls));
process.stdout.write(report);
if (process.argv.slice(1).includes("--write")) {
  writeFileSync(REPORT, report, "utf8");
  process.stdout.write(`\nWrote ${REPORT}\n`);
}
