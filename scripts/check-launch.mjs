// npm run check:launch: fails (exit 1) while a legal page is still a placeholder.
// Not part of npm test. Do not deploy publicly until this passes.
//   node scripts/check-launch.mjs [file ...]   (default: the two legal pages)

import { readFileSync } from "node:fs";

const MARKER = "LEGAL_PLACEHOLDER";
const DEFAULT_FILES = ["app/impressum/page.tsx", "app/privacy/page.tsx"];

const files = process.argv.length > 2 ? process.argv.slice(2) : DEFAULT_FILES;
const placeholders = files.filter((file) => readFileSync(file, "utf8").includes(MARKER));

if (placeholders.length > 0) {
  console.error("Not ready to launch: these pages are still placeholders:");
  for (const file of placeholders) console.error(`  ${file}`);
  process.exit(1);
}
console.log("Launch check passed: no legal page is a placeholder.");
