// npm run check:launch: fails (exit 1) while the site isn't ready to go public:
// a legal page is still a placeholder, or README.md is still a draft.
// Not part of npm test. Do not deploy publicly until this passes.
//   node scripts/check-launch.mjs                          (default: the two legal pages and README.md)
//   node scripts/check-launch.mjs [--readme file] [page ...]  (only the files given)

import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

const PAGE_MARKER = "LEGAL_PLACEHOLDER";
const README_MARKER = "DRAFT:";
const DEFAULT_PAGES = ["app/impressum/page.tsx", "app/privacy/page.tsx"];
const DEFAULT_README = "README.md";

const { values, positionals } = parseArgs({
  options: { readme: { type: "string" } },
  allowPositionals: true,
});
const anyArgs = process.argv.length > 2;
const pages = anyArgs ? positionals : DEFAULT_PAGES;
const readme = anyArgs ? values.readme : DEFAULT_README;

const problems = [
  ...pages
    .filter((file) => readFileSync(file, "utf8").includes(PAGE_MARKER))
    .map((file) => `${file} (legal page is still a placeholder)`),
  ...(readme && readFileSync(readme, "utf8").includes(README_MARKER)
    ? [`${readme} (still marked "${README_MARKER}", wording not yet approved)`]
    : []),
];

if (problems.length > 0) {
  console.error("Not ready to launch:");
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log("Launch check passed: no placeholder legal page and no draft README.");
