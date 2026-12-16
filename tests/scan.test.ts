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
// An invented access code, never a real one (Step 37).
const INVENTED_CODE = "invented-scan-access-code-0001";

/** A .env.local in the test repo, kept out of git by .gitignore (like the real one). */
function writeEnvLocal(content: string) {
  commit({ ".gitignore": ".env.local\n" }, "ignore .env.local");
  writeFileSync(join(repo, ".env.local"), content);
}

let root: string;
let repo: string;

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

// The scan never looks at held-out files (Step 105, tests/heldout-guard.test.ts). The made-up home
// folder is a second lock: nothing in the real one is within reach of these tests.
function scan(extraEnv: Record<string, string> = {}) {
  const result = spawnSync(process.execPath, [SCRIPT], {
    cwd: repo,
    encoding: "utf8",
    env: { ...process.env, HOME: root, ...extraEnv },
  });
  return { code: result.status, out: `${result.stdout}${result.stderr}` };
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "firstline-scan-"));
  repo = join(root, "repo");
  mkdirSync(repo);
  git(repo, "init", "-q", "-b", "main");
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

describe("npm run scan: nothing from .env.local is printed (Step 105)", () => {
  it("scan: when a git command fails, what git had printed is not shown (a diff can hold the access code)", () => {
    writeEnvLocal(`DEMO_ACCESS_CODE=${INVENTED_CODE}\n`);
    // A stand-in for git that works normally, except that "git show" prints a diff and then fails.
    const realGit = execFileSync("/bin/sh", ["-c", "command -v git"], { encoding: "utf8" }).trim();
    const bin = join(root, "bin");
    mkdirSync(bin);
    writeFileSync(
      join(bin, "git"),
      `#!/bin/sh\nif [ "$1" = "show" ]; then echo '+const code = "${INVENTED_CODE}";'; exit 1; fi\nexec "${realGit}" "$@"\n`,
      { mode: 0o755 },
    );
    const { code, out } = scan({ PATH: `${bin}:${process.env.PATH}` });
    expect(out).not.toContain(INVENTED_CODE);
    expect(out).toContain('Scan FAILED: "git show" did not work.');
    expect(code).toBe(1);
  });
});
