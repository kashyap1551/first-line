import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Step 88: version 3's measured results are placeholders until its counted runs are done.
// `npm run check:merge` fails while one is left in the README or in the /how-it-works copy.
// Like `npm run check:launch` it is not part of `npm test` (that would block every commit
// until the runs exist), so it is tested here on temporary files. Run it before the merge.

const script = new URL("../scripts/check-merge.mjs", import.meta.url).pathname;
const run = (files: string[]) => {
  try {
    const out = execFileSync(process.execPath, [script, ...files], { encoding: "utf8", stdio: "pipe" });
    return { code: 0, out };
  } catch (error) {
    const e = error as { status: number; stdout: string; stderr: string };
    return { code: e.status, out: `${e.stdout}${e.stderr}` };
  }
};

/** Writes the given files into a temporary folder, runs `body` with their paths, then cleans up. */
function withFiles(files: Record<string, string>, body: (paths: Record<string, string>) => void) {
  const dir = mkdtempSync(join(tmpdir(), "firstline-merge-"));
  try {
    const paths: Record<string, string> = {};
    for (const [name, text] of Object.entries(files)) {
      paths[name] = join(dir, name);
      writeFileSync(paths[name], text);
    }
    body(paths);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("npm run check:merge (tested on temporary files)", () => {
  it("fails (exit 1), names the file and the line, while a counted-runs placeholder is left; passes without one", () => {
    withFiles(
      {
        "todo.md": "# Results\n\nVersion 3's counted runs: to come.\n",
        "done.md": "# Results\n\nVersion 3, counted run 1: 100 of 125 cases met.\n",
      },
      (p) => {
        const failing = run([p["done.md"], p["todo.md"]]);
        expect(failing.code).toBe(1);
        expect(failing.out).toContain(`${p["todo.md"]}:3`);
        expect(failing.out).toContain("Version 3's counted runs: to come.");
        expect(failing.out).not.toContain(p["done.md"]);
        expect(run([p["done.md"]]).code).toBe(0);
      },
    );
  });

  it("the held-out placeholder fails too, in any capitals, inside bold text or a quoted string", () => {
    withFiles(
      {
        "bold.md": "**version 3's HELD-OUT run: to come.**\n",
        "code.ts": 'text: "Version 3\'s counted runs: to come.",\n',
      },
      (p) => {
        expect(run([p["bold.md"]]).code).toBe(1);
        expect(run([p["code.ts"]]).code).toBe(1);
      },
    );
  });

  it('the old line "One is planned for version 3" fails: it must be replaced by the held-out result', () => {
    withFiles(
      {
        "old.ts": 'text: "No held-out run was made on version 2. One is planned for version 3.",\n',
        "new.ts": 'text: "No held-out run was made on version 2.",\n',
      },
      (p) => {
        const failing = run([p["old.ts"]]);
        expect(failing.code).toBe(1);
        expect(failing.out).toContain(`${p["old.ts"]}:1`);
        expect(run([p["new.ts"]]).code).toBe(0);
      },
    );
  });

  it("says each problem once, with the number of problems, and exits 1 for two files with problems", () => {
    withFiles(
      {
        "a.md": "Version 3's counted runs: to come.\nVersion 3's held-out run: to come.\n",
        "b.md": "Version 3's counted runs: to come.\n",
      },
      (p) => {
        const failing = run([p["a.md"], p["b.md"]]);
        expect(failing.code).toBe(1);
        expect(failing.out).toContain("3 places");
        expect(failing.out.match(/to come/g)).toHaveLength(3);
      },
    );
  });

  it("a file that does not exist fails (exit 1) instead of passing by accident", () => {
    const failing = run([join(tmpdir(), "firstline-merge-no-such-file.md")]);
    expect(failing.code).toBe(1);
    expect(failing.out).toContain("firstline-merge-no-such-file.md");
  });

  it("without arguments it checks README.md and lib/site-copy.ts (the /how-it-works copy)", () => {
    const source = readFileSync(script, "utf8");
    expect(source).toContain('["README.md", "lib/site-copy.ts"]');
  });

  it("is an npm script, and is not part of npm test, npm run check or the pre-push scan", () => {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { scripts: Record<string, string> };
    expect(pkg.scripts["check:merge"]).toContain("scripts/check-merge.mjs");
    for (const name of ["test", "check", "scan"]) expect(pkg.scripts[name] ?? "").not.toContain("check:merge");
    expect(readFileSync(new URL("../scripts/scan.mjs", import.meta.url), "utf8")).not.toContain("check-merge");
  });
});

describe("npm run check:merge on the real files (Step 92)", () => {
  it("passes: no version 3 result is a placeholder in the README or the /how-it-works copy any more", () => {
    const real = (file: string) => new URL(`../${file}`, import.meta.url).pathname;
    const result = run([real("README.md"), real("lib/site-copy.ts")]);
    expect(result.out).not.toContain("Not ready to merge");
    expect(result.code).toBe(0);
  });
});
