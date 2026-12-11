// npm run scan: the checks before every push (CLAUDE.md), in one place.
// Also run by .githooks/pre-push. Prints counts and file names only, never the
// matched text or a held-out question. Exits with 1 if anything is found.
//
// 1. Key-shaped text (the Groq key prefix followed by 20 or more letters or
//    digits, or the Anthropic key prefix followed by 20 or more of letters,
//    digits, - and _, since Step 93) in the commits not yet on origin for this
//    branch, and in the files those commits touch.
// 2. Any .env file in those commits.
// 3. Held-out text: any held-out question inside a tracked file, for each
//    held-out file that exists: the first (default ~/firstline-heldout/heldout.json;
//    FIRSTLINE_HELDOUT_FILE overrides it, for tests) and, since Step 71, the
//    version 2 one (default ~/firstline-heldout/heldout-v2.json;
//    FIRSTLINE_HELDOUT_V2_FILE overrides it) and, since Step 86b, the version 3
//    one (default ~/firstline-heldout/heldout-v3.json; FIRSTLINE_HELDOUT_V3_FILE).
// 4. The access code: if .env.local (in the repo's top folder) sets
//    DEMO_ACCESS_CODE, its value must be in no tracked file and in no commit not
//    yet on origin (owner decision 30 Nov, Step 37). The value is never printed.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";

// Built from pieces so this file never contains a key-shaped example itself.
const KEY_SHAPED = new RegExp(
  `${["gsk", "_"].join("")}[A-Za-z0-9]{20,}|${["sk", "ant", ""].join("-")}[A-Za-z0-9_-]{20,}`,
  "g",
);
const ENV_FILE = /^\.env(\..+)?$/;

const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 256 * 1024 * 1024 });
const tryGit = (...args) => {
  try {
    return git(...args);
  } catch {
    return null;
  }
};
const lines = (text) => text.split("\n").filter((line) => line !== "");
const count = (text) => (text.match(KEY_SHAPED) ?? []).length;
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

let failed = false;
const report = [];

if (tryGit("rev-parse", "--git-dir") === null) {
  console.error("Scan FAILED: not inside a git repository.");
  process.exit(1);
}

// Which commits are not pushed yet.
const upstream = tryGit("rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}")?.trim();
const range = upstream ? [`${upstream}..HEAD`] : ["HEAD", "--not", "--remotes"];
const commits = lines(git("rev-list", ...range));
report.push(
  upstream
    ? `Scan: ${plural(commits.length, "commit")} not yet on ${upstream}`
    : `Scan: ${plural(commits.length, "commit")} not yet on any remote (this branch has no upstream)`,
);

// 1. Key-shaped text: in the changes themselves and in the files they touch.
const keyHits = new Map(); // file -> matches
const note = (file, n) => {
  if (n > 0) keyHits.set(file, Math.max(keyHits.get(file) ?? 0, n));
};
for (const commit of commits) {
  const patchHits = new Map();
  let file = null;
  for (const line of git("show", "--format=", "--no-color", "-p", commit).split("\n")) {
    const header = /^diff --git a\/.* b\/(.*)$/.exec(line);
    if (header) {
      file = header[1];
      continue;
    }
    if (file && /^[+-]/.test(line) && !/^(\+\+\+|---) /.test(line)) {
      patchHits.set(file, (patchHits.get(file) ?? 0) + count(line));
    }
  }
  for (const [f, n] of patchHits) note(f, n);
  for (const f of lines(git("show", "--name-only", "--format=", commit))) {
    const content = tryGit("show", `${commit}:${f}`);
    if (content !== null) note(f, count(content));
  }
}
if (keyHits.size === 0) {
  report.push("  key-shaped text: none");
} else {
  failed = true;
  const total = [...keyHits.values()].reduce((a, b) => a + b, 0);
  report.push(`  key-shaped text: ${total} found in: ${[...keyHits.keys()].sort().join(", ")}`);
}

// 2. .env files in those commits.
const envFiles = commits.length === 0
  ? []
  : [...new Set(lines(git("log", "--name-only", "--format=", ...range)).filter((f) => ENV_FILE.test(basename(f))))].sort();
if (envFiles.length === 0) {
  report.push("  .env files: none");
} else {
  failed = true;
  report.push(`  .env files: ${envFiles.length} found: ${envFiles.join(", ")}`);
}

// 3. Held-out questions in tracked files, from each held-out file that exists:
//    the first one and the versions 2 and 3 ones. Printed: counts and the
//    names of tracked files with a match, never a question.
const tracked = git("ls-files", "-z").split("\0").filter((f) => f !== "");
function checkHeldout(path, label, missingLine) {
  if (!existsSync(path)) {
    report.push(missingLine);
    return;
  }
  let questions = null;
  try {
    const cases = JSON.parse(readFileSync(path, "utf8")).cases;
    questions = cases.map((c) => String(c.question ?? "").toLowerCase()).filter((q) => q !== "");
  } catch {
    questions = null;
  }
  if (questions === null) {
    failed = true;
    report.push(`  ${label}: the held-out file could not be read`);
    return;
  }
  const hits = new Map(); // file -> questions found
  for (const f of tracked) {
    let text;
    try {
      if (!statSync(f).isFile()) continue;
      text = readFileSync(f, "utf8").toLowerCase();
    } catch {
      continue;
    }
    const n = questions.filter((q) => text.includes(q)).length;
    if (n > 0) hits.set(f, n);
  }
  if (hits.size === 0) {
    report.push(`  ${label}: none (${plural(questions.length, "question")} checked in ${plural(tracked.length, "tracked file")})`);
  } else {
    failed = true;
    const total = [...hits.values()].reduce((a, b) => a + b, 0);
    report.push(`  ${label}: ${total} found in: ${[...hits.keys()].sort().join(", ")}`);
  }
}
checkHeldout(
  process.env.FIRSTLINE_HELDOUT_FILE || join(homedir(), "firstline-heldout", "heldout.json"),
  "held-out text",
  "  held-out file not found: skipped",
);
checkHeldout(
  process.env.FIRSTLINE_HELDOUT_V2_FILE || join(homedir(), "firstline-heldout", "heldout-v2.json"),
  "held-out text (version 2 file)",
  "  version 2 held-out file not found: skipped",
);
checkHeldout(
  process.env.FIRSTLINE_HELDOUT_V3_FILE || join(homedir(), "firstline-heldout", "heldout-v3.json"),
  "held-out text (version 3 file)",
  "  version 3 held-out file not found: skipped",
);

// 4. The access code from .env.local.
const accessCode = (() => {
  const top = tryGit("rev-parse", "--show-toplevel")?.trim();
  const envPath = top ? join(top, ".env.local") : null;
  if (!envPath || !existsSync(envPath)) return null;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?DEMO_ACCESS_CODE\s*=\s*(.*?)\s*$/.exec(line);
    if (!m) continue;
    // Trimmed at both ends, the same way lib/access.ts trims it (Step 43).
    const value = m[1].replace(/^(["'])(.*)\1$/, "$2").trim();
    return value === "" ? null : value;
  }
  return null;
})();
if (accessCode === null) {
  report.push("  access code: not in .env.local: skipped");
} else {
  const found = new Set();
  for (const f of tracked) {
    try {
      if (statSync(f).isFile() && readFileSync(f, "utf8").includes(accessCode)) found.add(f);
    } catch {
      // unreadable or deleted in the working tree: nothing to check
    }
  }
  for (const commit of commits) {
    if (git("log", "-1", "--format=%B", commit).includes(accessCode)) found.add(`commit message ${commit.slice(0, 7)}`);
    let file = null;
    for (const line of git("show", "--format=", "--no-color", "-p", commit).split("\n")) {
      const header = /^diff --git a\/.* b\/(.*)$/.exec(line);
      if (header) file = header[1];
      else if (file && /^[+-]/.test(line) && line.includes(accessCode)) found.add(file);
    }
  }
  if (found.size === 0) {
    report.push(`  access code: none (checked in ${plural(tracked.length, "tracked file")} and ${plural(commits.length, "commit")})`);
  } else {
    failed = true;
    report.push(`  access code: found in: ${[...found].sort().join(", ")}`);
  }
}

report.push(failed ? "Scan FAILED." : "Scan passed.");
console.log(report.join("\n"));
process.exit(failed ? 1 : 0);
