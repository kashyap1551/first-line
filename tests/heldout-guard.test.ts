import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseEvalArgs } from "../scripts/eval-runner";
import { runHandscore } from "../scripts/handscore-runner";

// Step 105: the owner's held-out folder stays closed to every tool. Only `npm run heldout`, typed by
// the owner in a terminal, reads it. Every test here uses a made-up home folder in a temporary
// directory, never the real one.

// Put together from two pieces, so this file does not name the folder itself.
const FOLDER = vi.hoisted(() => ["firstline", "heldout"].join("-"));

/** Every file call this process makes on a path that contains the folder's name. */
const touched = vi.hoisted(() => [] as string[]);

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<typeof import("node:fs")>();
  const watch = <T extends (...args: never[]) => unknown>(fn: T): T =>
    Object.assign((...args: Parameters<T>) => {
      if (String(args[0]).includes(FOLDER)) touched.push(String(args[0]));
      return fn(...args);
    }, fn) as unknown as T;
  const watched = {
    existsSync: watch(real.existsSync),
    lstatSync: watch(real.lstatSync),
    mkdirSync: watch(real.mkdirSync),
    readdirSync: watch(real.readdirSync),
    readFileSync: watch(real.readFileSync),
    realpathSync: Object.assign(watch(real.realpathSync), { native: watch(real.realpathSync.native) }),
    statSync: watch(real.statSync),
    writeFileSync: watch(real.writeFileSync),
  };
  return { ...real, ...watched, default: { ...real, ...watched } };
});

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const RUNNER = "scripts/heldout-runner.ts";
const REFUSED = "Refusing to start: that path is in your held-out folder. Only npm run heldout may read it.";

let temp: string;
let home: string;
let folder: string;

beforeEach(() => {
  temp = mkdtempSync(join(tmpdir(), "firstline-guard-"));
  home = join(temp, "home");
  folder = join(home, FOLDER);
  mkdirSync(folder, { recursive: true });
  writeFileSync(
    join(folder, "heldout-v3.json"),
    JSON.stringify({ cases: [{ id: "H01", question: "Can my pet llama sign invoices?", expected: "decline", accepted_ids: [], rule: null, why: "invented" }] }),
  );
  touched.length = 0;
});
afterEach(() => {
  rmSync(temp, { recursive: true, force: true });
});

describe("who may name the held-out folder", () => {
  it("no config, script or test except the held-out runner names the folder", () => {
    // Tracked files, and new ones that are not ignored. Not Markdown (docs may talk about the folder),
    // not private/ (the owner's own notes), and never an ignored file such as .env.local.
    const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", ".", ":!*.md", ":!private"], {
      cwd: ROOT,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    })
      .split("\0")
      .filter((f) => f !== "");
    // The search really covers configs, hooks, scripts and tests.
    for (const f of ["package.json", "next.config.ts", "eslint.config.mjs", "vitest.config.mts", ".gitignore", ".githooks/pre-push", ".github/workflows/check.yml", "scripts/scan.mjs", "tests/scan.test.ts", RUNNER]) {
      expect(files, f).toContain(f);
    }
    const naming = files.filter((f) => {
      const path = join(ROOT, f);
      // lstat: a link is not followed, wherever it points.
      if (!existsSync(path) || !lstatSync(path).isFile()) return false;
      return readFileSync(path, "utf8").toLowerCase().includes(FOLDER);
    });
    expect(naming).toEqual([RUNNER]);
  }, 30_000);

  it("no other npm script, git hook or CI job runs the held-out command", () => {
    const { scripts } = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { scripts: Record<string, string> };
    for (const [name, command] of Object.entries(scripts)) {
      if (name !== "heldout") expect(command, `the npm script "${name}"`).not.toMatch(/heldout/i);
    }
    expect(Object.keys(scripts).filter((name) => /^(pre|post)heldout$/.test(name))).toEqual([]);
    for (const dir of [".githooks", ".github/workflows"]) {
      for (const f of readdirSync(join(ROOT, dir))) {
        expect(readFileSync(join(ROOT, dir, f), "utf8"), `${dir}/${f}`).not.toMatch(/run heldout|scripts\/heldout/);
      }
    }
  });
});

describe("npm run scan stays out of the folder", () => {
  // Loaded into the child process before anything else: notes down every file call on a path
  // that contains the folder's name, and writes the list out when the process ends.
  const tripwire = (log: string) => `
    const fs = require("node:fs");
    const seen = [];
    const write = fs.writeFileSync;
    const wrap = (owner) => {
      for (const key of Object.keys(owner)) {
        const real = owner[key];
        if (typeof real !== "function" || !/^[a-z]/.test(key)) continue;
        owner[key] = Object.assign(function (...args) {
          if (String(args[0]).includes(${JSON.stringify(FOLDER)})) seen.push(key);
          return real.apply(this, args);
        }, real);
      }
    };
    wrap(fs);
    wrap(fs.promises);
    require("node:module").syncBuiltinESMExports();
    process.on("exit", () => write(${JSON.stringify(log)}, JSON.stringify(seen)));
  `;

  function runWatched(script: string, cwd: string) {
    const log = join(temp, "calls.json");
    const preload = join(temp, "tripwire.cjs");
    writeFileSync(preload, tripwire(log));
    const env: NodeJS.ProcessEnv = { ...process.env, HOME: home, GIT_CONFIG_NOSYSTEM: "1" };
    for (const key of Object.keys(env)) if (/^FIRSTLINE_HELDOUT/.test(key)) delete env[key];
    const result = spawnSync(process.execPath, ["--require", preload, script], { cwd, env, encoding: "utf8" });
    return { code: result.status, out: `${result.stdout}${result.stderr}`, calls: JSON.parse(readFileSync(log, "utf8")) as string[] };
  }

  it("the tripwire itself notices a look into the folder", () => {
    const probe = join(temp, "probe.mjs");
    writeFileSync(probe, `import { existsSync } from "node:fs";\nexistsSync(${JSON.stringify(join(folder, "heldout-v3.json"))});\n`);
    expect(runWatched(probe, temp).calls).toEqual(["existsSync"]);
  });

  it("the scan does not open, list, read or even check for anything in the folder", () => {
    const repo = join(temp, "repo");
    mkdirSync(repo);
    const git = (...args: string[]) =>
      execFileSync("git", ["-c", "core.hooksPath=/dev/null", "-c", "commit.gpgsign=false", "-c", "user.name=Test", "-c", "user.email=test@example.invalid", ...args], { cwd: repo, stdio: "pipe" });
    git("init", "-q", "-b", "main");
    writeFileSync(join(repo, "README.md"), "# Test repo\n");
    git("add", "-A");
    git("commit", "-q", "-m", "start");

    const { code, out, calls } = runWatched(join(ROOT, "scripts", "scan.mjs"), repo);
    expect(calls).toEqual([]);
    expect(out).not.toMatch(/held-out/i);
    expect(code).toBe(0);
  });
});

describe("npm run eval stays out of the folder", () => {
  const project = () => join(temp, "project");
  const outside = () => join(temp, "elsewhere");

  it.each(["v3-heldout", "v2-heldout", "heldout", "calibration", "v3-practice"])("--label %s with --cases in the folder is refused, with no file call on it", (label) => {
    const args = ["--label", label, "--cases", join(folder, "heldout-v3.json"), "--out", outside()];
    expect(parseEvalArgs(args, project(), home)).toEqual({ error: REFUSED });
    expect(touched).toEqual([]);
  });

  it("--out in the folder is refused, with no file call on it (the eval lists its --out folder)", () => {
    const args = ["--label", "v3-heldout", "--cases", join(outside(), "q.json"), "--out", folder];
    expect(parseEvalArgs(args, project(), home)).toEqual({ error: REFUSED });
    expect(touched).toEqual([]);
  });

  it.each([
    ["through ..", () => join(temp, "elsewhere", "..", "home", FOLDER, "q.json")],
    ["in other capitals (a Mac's disk ignores them)", () => join(home, FOLDER.toUpperCase(), "q.json")],
    ["in a folder inside it", () => join(folder, "older", "q.json")],
  ])("a path %s is refused too", (_how, path) => {
    expect(parseEvalArgs(["--label", "calibration", "--cases", path()], project(), home)).toEqual({ error: REFUSED });
  });

  it("a folder whose name only starts the same is not the held-out folder", () => {
    const cases = join(home, `${FOLDER}-notes`, "q.json");
    expect(parseEvalArgs(["--label", "calibration", "--cases", cases], project(), home)).toMatchObject({ cases });
  });
});

describe("npm run handscore stays out of the folder", () => {
  const run = (reportPath: string) => runHandscore({ reportPath, summary: false, scoresDir: join(temp, "scores"), articles: [], home });

  it("a report in the folder is refused, with no file call on it", () => {
    expect(() => run(join(folder, "2026-12-20-v3-heldout.json"))).toThrow(REFUSED);
    expect(touched).toEqual([]);
  });

  it("a report elsewhere whose questions file is in the folder is refused, with no file call on the folder", () => {
    const report = join(temp, "2026-12-20-v3-heldout.json");
    writeFileSync(report, JSON.stringify({ meta: { casesFile: join(folder, "heldout-v3.json") }, rows: [] }));
    touched.length = 0;
    expect(() => run(report)).toThrow(REFUSED);
    expect(touched).toEqual([]);
  });
});

describe("npm run heldout runs only for someone at a terminal", () => {
  it("with no terminal (a script, a test, CI, an agent) it reads nothing and says why", () => {
    // The real command, minus .env.local, with the made-up home folder. It has a valid file to find.
    const run = spawnSync(
      process.execPath,
      ["-e", "import('vite').then(v => v.runnerImport('./scripts/heldout.ts', { configFile: false, logLevel: 'error' }))", "--"],
      { cwd: ROOT, env: { ...process.env, HOME: home }, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 60_000 },
    );
    expect(run.stdout).toBe("This reads your held-out questions, so it only runs when you type it yourself in a terminal. Nothing was read.\n");
    expect(run.status).toBe(1);
  }, 90_000);
});
