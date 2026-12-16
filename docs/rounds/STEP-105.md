# STEP-105: Keep the held-out folder out of every tool

Branch `step-105-heldout-guard`, from `origin/main` (`38eeb94`), 16 Dec 2026.

## The round, as Chinmay pasted it

> STEP-105: Keep the held-out folder out of every tool (free, no AI calls)
>
> Your morning note says the secret scan reads ~/firstline-heldout. No script, scan, test or build may read, list or open that folder. Only npm run heldout may read it, and only when the owner runs it.
> 1. Find every tool that touches that path (secret scan, lint, tests, build config, .gitignore checks) and exclude it. Don't open the folder to check.
> 2. Add a test that fails if any config or script except the held-out runner names that path.
> 3. Don't change .env handling except to make sure nothing prints its values.
> Commit with 257561071+kashyap1551@users.noreply.github.com on a new branch step-105-heldout-guard, push, report every file changed, stop.

## Pass bars, written before any change

1. `npm run scan` makes no file call on a path in the folder. Checked with a made-up home folder and a tripwire on every file call. Its other checks (keys, .env files, access code) behave as before.
2. `npm run eval` and `npm run handscore` refuse a path in the folder before any file call on it. That includes a report whose questions file is in the folder.
3. `npm run heldout` reads nothing when nobody is at a terminal. When the owner types it in a terminal, it works as before.
4. One test fails if any file that isn't Markdown, other than `scripts/heldout-runner.ts`, names the folder.
5. No other npm script, git hook or CI job runs the held-out command.
6. When a git command fails inside the scan, the scan prints nothing that git had printed (a diff can contain the access code). No other change to .env handling.
7. `npm run check` passes with the real folder blocked by macOS's sandbox, and no file call on it is even attempted.

While building this, the real folder is never opened, listed or looked at: every command runs with it blocked (`sandbox-exec`, tried on a fake folder first), and every test uses a made-up home folder.

## Report

No AI calls, nothing spent. All seven pass bars hold.

**What could reach the folder, and what was done**

| Tool | Before | Now |
|---|---|---|
| `npm run scan`, and so every push (pre-push hook) | Opened all three held-out files | Never looks at the folder |
| `npm run eval` | Read a `--cases` file and listed an `--out` folder wherever they pointed, the held-out folder included | Refuses both, before any file call |
| `npm run handscore` | Read a `--report` wherever it pointed, and the questions file named inside the report | Refuses both, before any file call |
| `npm run heldout` | Ran for anyone or anything that called it | Runs only with a terminal (someone typing it) |
| Tests | Already used made-up folders; two test files named the folder | Still made-up folders; neither names it |
| Lint, typecheck, build, browser tests, CI, `.gitignore` | Never touched it, never named it | Nothing to change |

The guard: `tests/heldout-guard.test.ts`. It searches every file that isn't Markdown for the folder's name, and it also runs the scan with a tripwire on every file call, so a script that builds the name from pieces is caught too.

**.env:** one change. When a git command failed inside the scan, Node printed that command's output with the error, and that output is a diff. With an invented access code in the diff, the old scan printed the code twice. It now prints only `Scan FAILED: "git show" did not work.` Nothing else about .env changed.

**Given up:** the scan used to check that no held-out question had been copied into a tracked file. That check needs the questions, so it is gone.

**Checks**

- Against the old code, 15 of the new tests failed; after the change they pass.
- Six deliberate breaks, each caught by a named test: the name added to `next.config.ts`; the scan reading the folder with the name split in two; the eval's refusal removed; handscore's check on the questions file removed; the terminal check switched off; the held-out command added to `npm run check`.
- `npm run check`: passes (2,220 tests in 81 files, lint, typecheck, build), run with the real folder blocked by macOS's sandbox and a tripwire in all 141 Node processes: 0 attempts to touch the folder.
- `npm run heldout` in a real pseudo-terminal, on a fake folder: the dry run prints as before. Without a terminal: it refuses.

**Other branches:** `step-98-walk` and `step-96-case-study` were made before this and still have the old scan. A push from either opens the folder until `main`, with this step, is merged into it. `step-96-case-study` also names the folder in `tests/heldout-run.test.ts` and `docs/step-96/heldout-template.json`, so the guard will fail there until those two are changed.
