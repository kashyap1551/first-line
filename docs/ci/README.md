# Browser tests on GitHub (Step 47): how to switch them on

`check.yml.proposed` in this folder is the complete new content for `.github/workflows/check.yml`. It is a copy for Chinmay to paste on github.com: the Mac's token has no workflow permission (on purpose), so workflow files are only changed there.

What changes: the existing job `check` stays exactly the same (`npm ci`, then `npm run check`). A second job, `e2e`, starts only after `check` has passed. It installs Chromium with the system libraries it needs on GitHub's Linux machines and runs `npm run e2e` (the 61 browser tests). Still read-only, still no secrets.

Why a second job and not the same job: on GitHub you see two separate results, so a red cross says straight away whether the unit tests or the browser tests broke; and the browser tests don't start at all when `npm run check` already failed. The price is that the second job installs the packages again (about a minute).

**Note:** each run of the browser tests sends one question to Groq with the fake key (`fake-e2e-key-not-real`, from `e2e/env.ts`), now from GitHub's servers. Groq refuses it (401), so no tokens are used and nothing is billed. It proves the server really runs with the fake key.

## Steps

1. On github.com, open the repo `first-line`, switch the branch selector to `go-live`, and open `docs/ci/check.yml.proposed`. Click the "Copy raw file" button (two overlapping squares, top right of the file).
2. Switch the branch selector to `main` and open `.github/workflows/check.yml`.
3. Click the pencil ("Edit this file").
4. Click into the editor, select everything (Cmd+A) and delete it. Paste (Cmd+V). The file now starts with `# Runs npm run check (tests, lint, typecheck, build) on every push and pull request,` and ends with `if-no-files-found: ignore`.
5. Click "Commit changes…". Keep "Commit directly to the `main` branch". Message, for example: `ci: run the browser tests (npm run e2e) after npm run check`. Click "Commit changes".
6. Open the "Actions" tab. A new run named "check" starts for that commit.

## What a green run looks like

- The run has two jobs, **check** and **e2e**, each with a green tick; the run itself has a green tick. `e2e` starts only after `check` is green.
- Click **e2e**, then the step `npm run e2e -- --reporter=list,html`: near the end it says `61 passed`.
- The step "Upload the Playwright report (only when the browser tests fail)" shows as skipped. That is correct.

## If e2e is red

- At the bottom of the run's summary page, under "Artifacts", there is `playwright-report` (kept 7 days). Download it, unzip it and open `index.html`: each failed test with its error. Send Claude the failing test names and errors; don't change the workflow by guessing.
- If the very first run fails at the upload step with a message that `actions/upload-artifact@v5` can't be found, change `@v5` to `@v4` on that line (this is the only line that is new compared to today's actions).

## Good to know

- After this commit, `main` has the new workflow but `go-live` doesn't yet, so pushes to `go-live` still run only `check`. The `go-live` pull request runs both jobs, because GitHub tests a pull request as if it were already merged into `main`.
- This is the first time the browser tests run on GitHub's machines; on this Mac and in a fresh clone (1 Dec) all 61 pass.
