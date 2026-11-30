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

function scan(heldoutFile = heldout) {
  const result = spawnSync(process.execPath, [SCRIPT], {
    cwd: repo,
    encoding: "utf8",
    env: { ...process.env, FIRSTLINE_HELDOUT_FILE: heldoutFile },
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
