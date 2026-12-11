import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

// npm run scan (scripts/scan.mjs), driven against throwaway git repos. No network.

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), "..", "scripts", "scan.mjs");

// A key-shaped string, built from pieces so no file ever contains the literal text
// (the scan itself, and the pre-push hook, would otherwise find this file).
const FAKE_KEY = ["gsk", "_"].join("") + "Ab3".repeat(8);
// An invented held-out question, never one from the real held-out file.
const INVENTED_QUESTION = "Can my pet llama sign Tallyfox invoices on my behalf?";
// An invented question for the version 2 held-out file (Step 71), never a real one.
const INVENTED_QUESTION_V2 = "Will Tallyfox print my invoices on recycled moon paper?";
// An invented question for the version 3 held-out file (Step 86b), never a real one.
const INVENTED_QUESTION_V3 = "Can Tallyfox deliver my invoices by homing pigeon on Sundays?";
// An invented access code, never a real one (Step 37).
const INVENTED_CODE = "invented-scan-access-code-0001";

/** A .env.local in the test repo, kept out of git by .gitignore (like the real one). */
function writeEnvLocal(content: string) {
  commit({ ".gitignore": ".env.local\n" }, "ignore .env.local");
  writeFileSync(join(repo, ".env.local"), content);
}

let root: string;
let repo: string;
let heldout: string;
let heldoutV2: string;
let heldoutV3: string;

// Plain git, ignoring the user's own hooks and signing settings.
const git = (cwd: string, ...args: string[]) =>
  execFileSync(
    "git",
    ["-c", "core.hooksPath=/dev/null", "-c", "commit.gpgsign=false", "-c", "user.name=Test", "-c", "user.email=test@example.invalid", ...args],
    { cwd, encoding: "utf8", stdio: "pipe" },
  );

function commit(files: Record<string, string>, message = "change") {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(repo, path)), { recursive: true });
    writeFileSync(join(repo, path), content);
  }
  git(repo, "add", "-A");
  git(repo, "commit", "-q", "-m", message);
}

// All three held-out paths always point at invented files here, so a test never
// reads the real held-out files in the home folder.
function scan(heldoutFile = heldout, heldoutV2File = heldoutV2, extraEnv: Record<string, string | undefined> = {}) {
  const env: Record<string, string | undefined> = {
    ...process.env,
    FIRSTLINE_HELDOUT_FILE: heldoutFile,
    FIRSTLINE_HELDOUT_V2_FILE: heldoutV2File,
    FIRSTLINE_HELDOUT_V3_FILE: heldoutV3,
    ...extraEnv,
  };
  for (const [k, v] of Object.entries(env)) if (v === undefined) delete env[k];
  const result = spawnSync(process.execPath, [SCRIPT], {
    cwd: repo,
    encoding: "utf8",
    env: env as NodeJS.ProcessEnv,
  });
  return { code: result.status, out: `${result.stdout}${result.stderr}` };
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "firstline-scan-"));
  repo = join(root, "repo");
  mkdirSync(repo);
  git(repo, "init", "-q", "-b", "main");
  heldout = join(root, "heldout.json");
  writeFileSync(heldout, JSON.stringify({ cases: [{ id: "H99", question: INVENTED_QUESTION }] }));
  heldoutV2 = join(root, "heldout-v2.json");
  writeFileSync(heldoutV2, JSON.stringify({ cases: [{ id: "H98", question: INVENTED_QUESTION_V2 }] }));
  heldoutV3 = join(root, "heldout-v3.json");
  writeFileSync(heldoutV3, JSON.stringify({ cases: [{ id: "H96", question: INVENTED_QUESTION_V3 }] }));
  commit({ "README.md": "# Test repo\n", "lib/a.ts": "export const a = 1;\n" }, "start");
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("npm run scan", () => {
  it("scan: a clean repo passes", () => {
    const { code, out } = scan();
    expect(code).toBe(0);
    expect(out).toContain("key-shaped text: none");
    expect(out).toContain(".env files: none");
    expect(out).toContain("held-out text: none");
    expect(out).toContain("Scan passed.");
  });

  it("scan: a planted key-shaped string is found (file name only, never the text)", () => {
    commit({ "lib/config.ts": `export const k = "${FAKE_KEY}";\n` });
    const { code, out } = scan();
    expect(code).toBe(1);
    expect(out).toMatch(/key-shaped text: \d+ found in: lib\/config\.ts/);
    expect(out).toContain("Scan FAILED.");
    expect(out).not.toContain(FAKE_KEY);
  });

  it("scan: a planted Anthropic key-shaped string is found (file name only, never the text)", () => {
    // Built from pieces, like the one above.
    const fake = ["sk", "ant", "api03", "Ab3_-".repeat(6)].join("-");
    commit({ "lib/claude.ts": `export const k = "${fake}";\n` });
    const r = scan();
    expect(r.code).toBe(1);
    expect(r.out).toContain("key-shaped text: 1 found in: lib/claude.ts");
    expect(r.out).not.toContain(fake);
  });

  it("scan: a planted .env file is found", () => {
    commit({ ".env": "SOMETHING=1\n" });
    const { code, out } = scan();
    expect(code).toBe(1);
    expect(out).toContain(".env files: 1 found: .env");
    expect(out).toContain("Scan FAILED.");
    expect(out).not.toContain("SOMETHING=1");
  });

  it("scan: a planted held-out question is found (file name only, never the question)", () => {
    commit({ "docs/notes.md": `Notes.\n${INVENTED_QUESTION}\n` });
    const { code, out } = scan();
    expect(code).toBe(1);
    expect(out).toContain("held-out text: 1 found in: docs/notes.md");
    expect(out).toContain("Scan FAILED.");
    expect(out).not.toContain(INVENTED_QUESTION);
  });

  it("scan: no held-out file means the held-out check is skipped", () => {
    const { code, out } = scan(join(root, "missing.json"));
    expect(code).toBe(0);
    expect(out).toContain("held-out file not found: skipped");
  });

  it("scan: commits already on origin are not checked for keys", () => {
    // A key already pushed earlier (so outside the scan), then a clean new commit.
    const origin = join(root, "origin.git");
    git(root, "init", "-q", "--bare", origin);
    commit({ "old/pushed.ts": `export const k = "${FAKE_KEY}";\n` }, "already pushed");
    git(repo, "remote", "add", "origin", origin);
    git(repo, "push", "-q", "-u", "origin", "main");
    commit({ "lib/b.ts": "export const b = 2;\n" }, "new, not pushed");
    const { code, out } = scan();
    expect(out).toContain("1 commit not yet on origin/main");
    expect(out).toContain("key-shaped text: none");
    expect(code).toBe(0);
  });
});

// Step 71 (3 Dec): the version 2 held-out file (~/firstline-heldout/heldout-v2.json,
// or FIRSTLINE_HELDOUT_V2_FILE) is checked the same way as the first one.
describe("npm run scan: the version 2 held-out file (Step 71)", () => {
  it("scan: a clean repo checks both held-out files", () => {
    const { code, out } = scan();
    expect(code).toBe(0);
    expect(out).toMatch(/\n  held-out text: none \(1 question checked in \d+ tracked files\)\n/);
    expect(out).toMatch(/\n  held-out text \(version 2 file\): none \(1 question checked in \d+ tracked files\)\n/);
    expect(out).toContain("Scan passed.");
  });

  it("scan: a planted question from the version 2 held-out file is found (file name only, never the question)", () => {
    commit({ "docs/v2-notes.md": `Notes.\n${INVENTED_QUESTION_V2}\n` });
    const { code, out } = scan();
    expect(code).toBe(1);
    expect(out).toContain("held-out text (version 2 file): 1 found in: docs/v2-notes.md");
    expect(out).toContain("held-out text: none"); // the first file's question is not there
    expect(out).toContain("Scan FAILED.");
    expect(out).not.toContain(INVENTED_QUESTION_V2);
  });

  it("scan: a version 2 question in other letter case is found too", () => {
    commit({ "lib/v2.ts": `// ${INVENTED_QUESTION_V2.toUpperCase()}\n` });
    const { code, out } = scan();
    expect(code).toBe(1);
    expect(out).toContain("held-out text (version 2 file): 1 found in: lib/v2.ts");
  });

  it("scan: questions from both files in tracked files are both found, each on its own line", () => {
    commit({ "docs/a.md": `${INVENTED_QUESTION}\n`, "docs/b.md": `${INVENTED_QUESTION_V2}\n` });
    const { code, out } = scan();
    expect(code).toBe(1);
    expect(out).toContain("held-out text: 1 found in: docs/a.md");
    expect(out).toContain("held-out text (version 2 file): 1 found in: docs/b.md");
    expect(out).not.toContain(INVENTED_QUESTION);
    expect(out).not.toContain(INVENTED_QUESTION_V2);
  });

  it("scan: no version 2 held-out file means its check is skipped, and the first file is still checked", () => {
    commit({ "docs/notes.md": `${INVENTED_QUESTION}\n` });
    const { code, out } = scan(heldout, join(root, "missing-v2.json"));
    expect(out).toContain("version 2 held-out file not found: skipped");
    expect(out).toContain("held-out text: 1 found in: docs/notes.md");
    expect(code).toBe(1);
  });

  it("scan: a version 2 held-out file that is not valid JSON fails the scan, without printing it", () => {
    writeFileSync(heldoutV2, `{ "cases": [ ${INVENTED_QUESTION_V2}`);
    const { code, out } = scan();
    expect(code).toBe(1);
    expect(out).toContain("held-out text (version 2 file): the held-out file could not be read");
    expect(out).toContain("Scan FAILED.");
    expect(out).not.toContain(INVENTED_QUESTION_V2);
  });

  it("scan: without FIRSTLINE_HELDOUT_V2_FILE, it reads ~/firstline-heldout/heldout-v2.json", () => {
    // A made-up home folder, so the real one is never read.
    const home = join(root, "home");
    mkdirSync(join(home, "firstline-heldout"), { recursive: true });
    writeFileSync(
      join(home, "firstline-heldout", "heldout-v2.json"),
      JSON.stringify({ cases: [{ id: "H97", question: INVENTED_QUESTION_V2 }] }),
    );
    commit({ "docs/home.md": `${INVENTED_QUESTION_V2}\n` });
    const { code, out } = scan(heldout, "", { FIRSTLINE_HELDOUT_V2_FILE: undefined, HOME: home });
    expect(code).toBe(1);
    expect(out).toContain("held-out text (version 2 file): 1 found in: docs/home.md");
    expect(out).not.toContain(INVENTED_QUESTION_V2);
  });

  it("scan: the output never names or prints the held-out files' contents", () => {
    commit({ "docs/notes.md": `${INVENTED_QUESTION}\n${INVENTED_QUESTION_V2}\n` });
    const { out } = scan();
    expect(out).not.toContain("llama");
    expect(out).not.toContain("moon paper");
    expect(out).not.toContain("H98");
    expect(out).not.toContain("H99");
  });
});

// Step 86b (8 Dec): the version 3 held-out file (~/firstline-heldout/heldout-v3.json,
// or FIRSTLINE_HELDOUT_V3_FILE) is checked the same way as the version 2 one.
describe("npm run scan: the version 3 held-out file (Step 86b)", () => {
  it("scan: a clean repo checks the version 3 file too", () => {
    const { code, out } = scan();
    expect(code).toBe(0);
    expect(out).toMatch(/\n  held-out text \(version 3 file\): none \(1 question checked in \d+ tracked files\)\n/);
  });

  it("scan: a planted question from the version 3 held-out file is found (file name only, never the question)", () => {
    commit({ "docs/v3-notes.md": `Notes.\n${INVENTED_QUESTION_V3.toUpperCase()}\n` });
    const { code, out } = scan();
    expect(code).toBe(1);
    expect(out).toContain("held-out text (version 3 file): 1 found in: docs/v3-notes.md");
    expect(out).toContain("Scan FAILED.");
    expect(out.toLowerCase()).not.toContain("pigeon");
    expect(out).not.toContain("H96");
  });

  it("scan: no version 3 held-out file means its check is skipped, and the others are still checked", () => {
    commit({ "docs/notes.md": `${INVENTED_QUESTION_V2}\n` });
    const { code, out } = scan(heldout, heldoutV2, { FIRSTLINE_HELDOUT_V3_FILE: join(root, "missing-v3.json") });
    expect(out).toContain("version 3 held-out file not found: skipped");
    expect(out).toContain("held-out text (version 2 file): 1 found in: docs/notes.md");
    expect(code).toBe(1);
  });

  it("scan: a version 3 held-out file that is not valid JSON fails the scan, without printing it", () => {
    writeFileSync(heldoutV3, `{ "cases": [ ${INVENTED_QUESTION_V3}`);
    const { code, out } = scan();
    expect(code).toBe(1);
    expect(out).toContain("held-out text (version 3 file): the held-out file could not be read");
    expect(out).not.toContain(INVENTED_QUESTION_V3);
  });

  it("scan: without FIRSTLINE_HELDOUT_V3_FILE, it reads ~/firstline-heldout/heldout-v3.json", () => {
    // A made-up home folder, so the real one is never read.
    const home = join(root, "home");
    mkdirSync(join(home, "firstline-heldout"), { recursive: true });
    writeFileSync(
      join(home, "firstline-heldout", "heldout-v3.json"),
      JSON.stringify({ cases: [{ id: "H95", question: INVENTED_QUESTION_V3 }] }),
    );
    commit({ "docs/home.md": `${INVENTED_QUESTION_V3}\n` });
    const { code, out } = scan(heldout, heldoutV2, { FIRSTLINE_HELDOUT_V3_FILE: undefined, HOME: home });
    expect(code).toBe(1);
    expect(out).toContain("held-out text (version 3 file): 1 found in: docs/home.md");
    expect(out).not.toContain(INVENTED_QUESTION_V3);
  });
});

describe("npm run scan: the access code (Step 37)", () => {
  it("scan: the access code from .env.local in a tracked file is found (file name only, never the code)", () => {
    writeEnvLocal(`GROQ_API_KEY=not-a-real-key\nDEMO_ACCESS_CODE=${INVENTED_CODE}\nAI_ENABLED=true\n`);
    commit({ "docs/notes.md": `The code is ${INVENTED_CODE} for now.\n` });
    const { code, out } = scan();
    expect(code).toBe(1);
    expect(out).toContain("access code: found in: docs/notes.md");
    expect(out).toContain("Scan FAILED.");
    expect(out).not.toContain(INVENTED_CODE);
  });

  it("scan: the access code in an unpushed commit is found even after a later commit removed it", () => {
    writeEnvLocal(`DEMO_ACCESS_CODE=${INVENTED_CODE}\n`);
    commit({ "lib/c.ts": `export const c = "${INVENTED_CODE}";\n` }, "add");
    commit({ "lib/c.ts": "export const c = \"\";\n" }, "remove again");
    const { code, out } = scan();
    expect(code).toBe(1);
    expect(out).toContain("access code: found in: lib/c.ts");
    expect(out).not.toContain(INVENTED_CODE);
  });

  it("scan: a quoted access code in .env.local is found too", () => {
    writeEnvLocal(`export DEMO_ACCESS_CODE="${INVENTED_CODE}"\n`);
    commit({ "README.md": `# Test repo\n${INVENTED_CODE}\n` });
    const { code, out } = scan();
    expect(code).toBe(1);
    expect(out).toContain("access code: found in: README.md");
    expect(out).not.toContain(INVENTED_CODE);
  });

  it("scan: an access code with stray spaces or a tab inside its quotes in .env.local is still found (Step 43)", () => {
    // lib/access.ts trims the code at both ends, so the scan must look for the trimmed code.
    writeEnvLocal(`DEMO_ACCESS_CODE=" ${INVENTED_CODE}\t "\n`);
    commit({ "docs/notes.md": `The code is ${INVENTED_CODE} for now.\n` });
    const { code, out } = scan();
    expect(code).toBe(1);
    expect(out).toContain("access code: found in: docs/notes.md");
    expect(out).not.toContain(INVENTED_CODE);
  });

  it("scan: an access code of only spaces in .env.local means the check is skipped", () => {
    writeEnvLocal(`DEMO_ACCESS_CODE="    "\n`);
    const { code, out } = scan();
    expect(code).toBe(0);
    expect(out).toContain("access code: not in .env.local: skipped");
  });

  it("scan: the access code in no tracked file and no unpushed commit passes", () => {
    writeEnvLocal(`DEMO_ACCESS_CODE=${INVENTED_CODE}\n`);
    const { code, out } = scan();
    expect(code).toBe(0);
    expect(out).toMatch(/access code: none \(checked in \d+ tracked files and \d+ commits\)/);
    expect(out).toContain("Scan passed.");
    expect(out).not.toContain(INVENTED_CODE);
  });

  it("scan: no DEMO_ACCESS_CODE in .env.local means the access-code check is skipped", () => {
    writeEnvLocal("GROQ_API_KEY=not-a-real-key\n");
    const { code, out } = scan();
    expect(code).toBe(0);
    expect(out).toContain("access code: not in .env.local: skipped");
  });

  it("scan: no .env.local at all means the access-code check is skipped", () => {
    const { code, out } = scan();
    expect(code).toBe(0);
    expect(out).toContain("access code: not in .env.local: skipped");
  });
});
