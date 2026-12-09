// npm run check:merge: fails (exit 1) while version 3's measured results are still placeholders
// ("Version 3's counted runs: to come." or "Version 3's held-out run: to come.") or the old line
// "One is planned for version 3" is still there. Run it before version 3 is merged (Step 88).
// Not part of npm test, npm run check or the pre-push scan: until the counted runs exist it
// would fail on purpose, and that must not block every commit. Tested on temporary files in
// tests/check-merge.test.ts, like npm run check:launch.
//   node scripts/check-merge.mjs            (default: README.md and lib/site-copy.ts, which holds
//                                            the /how-it-works copy)
//   node scripts/check-merge.mjs [file ...] (only the files given)

import { readFileSync } from "node:fs";

const DEFAULT_FILES = ["README.md", "lib/site-copy.ts"];
const MARKERS = [/version 3's [a-z -]+: to come/i, /planned for version 3/i];

const given = process.argv.slice(2);
const files = given.length > 0 ? given : DEFAULT_FILES;

const found = [];
const unreadable = [];
for (const file of files) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    unreadable.push(file);
    continue;
  }
  text.split("\n").forEach((line, i) => {
    if (MARKERS.some((marker) => marker.test(line))) found.push(`${file}:${i + 1}  ${line.trim()}`);
  });
}

if (unreadable.length > 0 || found.length > 0) {
  console.error("Not ready to merge version 3:");
  for (const file of unreadable) console.error(`  ${file} (cannot be read)`);
  if (found.length > 0) {
    console.error(`  ${found.length} place${found.length === 1 ? "" : "s"} still waiting for version 3's results:`);
    for (const line of found) console.error(`    ${line}`);
  }
  process.exit(1);
}
console.log("Merge check passed: no version 3 placeholder is left.");
