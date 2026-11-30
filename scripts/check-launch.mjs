// npm run check:launch: fails (exit 1) while the site isn't ready to go public:
// a legal page is still a placeholder, the privacy text still has a "[" placeholder,
// or README.md is still a draft.
// Not part of npm test. Do not deploy publicly until this passes.
//   node scripts/check-launch.mjs        (default: the two legal pages, the privacy text in
//                                         lib/site-copy.ts and README.md)
//   node scripts/check-launch.mjs [--readme file] [--privacy-copy module] [page ...]
//                                        (only the files given; the module exports privacyText())
// npm run check:launch hides Node's one-line notice about loading a .ts file directly.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const PAGE_MARKER = "LEGAL_PLACEHOLDER";
const README_MARKER = "DRAFT:";
const DEFAULT_PAGES = ["app/impressum/page.tsx", "app/privacy/page.tsx"];
const DEFAULT_README = "README.md";
const DEFAULT_PRIVACY_COPY = "lib/site-copy.ts";
const PRIVACY_PAGE = "app/privacy/page.tsx";

const { values, positionals } = parseArgs({
  options: { readme: { type: "string" }, "privacy-copy": { type: "string" } },
  allowPositionals: true,
});
const anyArgs = process.argv.length > 2;
const pages = anyArgs ? positionals : DEFAULT_PAGES;
const readme = anyArgs ? values.readme : DEFAULT_README;
const privacyCopy = anyArgs ? values["privacy-copy"] : DEFAULT_PRIVACY_COPY;

/** Every "[...]" placeholder in the privacy text (a "[" with no "]" counts too). */
async function privacyPlaceholders(module) {
  const { privacyText } = await import(pathToFileURL(resolve(module)).href);
  return privacyText().match(/\[[^\]\n]*\]?/g) ?? [];
}
const placeholders = privacyCopy ? await privacyPlaceholders(privacyCopy) : [];

const problems = [
  ...pages
    .filter((file) => readFileSync(file, "utf8").includes(PAGE_MARKER))
    .map((file) => `${file} (legal page is still a placeholder)`),
  ...(placeholders.length > 0
    ? [
        `${PRIVACY_PAGE} (privacy text in ${privacyCopy} still has ${placeholders.length} placeholder${placeholders.length === 1 ? "" : "s"}):`,
        ...placeholders.map((p) => `    ${p}`),
      ]
    : []),
  ...(readme && readFileSync(readme, "utf8").includes(README_MARKER)
    ? [`${readme} (still marked "${README_MARKER}", wording not yet approved)`]
    : []),
];

if (problems.length > 0) {
  console.error("Not ready to launch:");
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log("Launch check passed: no placeholder legal page, no placeholder in the privacy text and no draft README.");
