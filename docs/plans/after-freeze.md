# After the code freeze: queued fixes

**Status (30 Nov): fixes a–d are done** (a `9a2f761`, b `ae72fd1`, c `1ad20eb`, d `5d2bee4`), tests first, with the expected results approved by Chinmay on 30 Nov. The text below is the plan as written before they were built.

Plan only. Nothing here is built yet. The code is frozen until counted run 2 is done (DECISIONS 2026-11-29). After that, each fix is built **tests first**: write the named test, watch it fail on today's code, then change the code, then do a deliberate break. Every expected result below is **proposed, for Chinmay to check** before any test is written.

Test data in this plan is invented (ids H91–H93 and their questions). It never uses text from the real held-out file outside the repo.

## a. heldout: refuse a report folder (--out) inside the repo

**DONE 30 Nov, commit `9a2f761`.**

**What's wrong today.** `parseEvalArgs` in `scripts/eval-runner.ts` refuses `--label heldout` only when the **cases** file is inside the project folder. It doesn't check `--out`. So `npm run eval -- --label heldout --cases <outside file>` with no `--out` would write the report into `docs/evals/`, inside the repo, and the held-out questions' answers would land there. Deferred on 2026-11-29 because of the code freeze.

**Named tests** (in `tests/eval-run.test.ts`, group "heldout label"):
- `refuses heldout with a report folder inside the project folder`. Fails on today's code, because today the call succeeds.

**Expected result (proposed, for Chinmay to check).** With a pretend project folder and a cases file outside it:
- `--out <project>/docs/evals` (absolute, inside) → `{ error: "Refusing to start: --label heldout needs an --out folder OUTSIDE the project folder, so held-out results never land in the repo." }`
- `--out docs/evals` (relative, inside) → the same error.
- No `--out` at all (the default is `docs/evals`) → the same error.
- `--out <project>/new-folder` (inside, not created yet) → the same error.
- `--out <outside folder>` → accepted, as in today's test "heldout is accepted with a cases file outside the project folder" (unchanged, must still pass).
- When both `--cases` and `--out` are inside, the existing cases message comes first (today's test "refuses heldout with a cases file inside the project folder" stays unchanged).
- Other labels are not affected (today's test "the inside-the-project check applies only to heldout" stays unchanged).

**Deliberate break.** Switch the new `--out` check off: `refuses heldout with a report folder inside the project folder` must fail. Restore.

**Files it will touch.** `scripts/eval-runner.ts`, `tests/eval-run.test.ts`, `scripts/eval.ts` (usage comment only), `docs/DECISIONS.md`, `docs/HANDOFF.md`.

## b. Held-out console summary: no "0 of 0" bars or FAIL lines

**DONE 30 Nov, commit `ae72fd1`.**

**What's wrong today.** At the end of a run, `scripts/eval.ts` prints the five core pass-bar lines whatever the cases were. Held-out cases (H-ids) are in no bar group (`caseGroup` in `lib/eval-score.ts` returns "other"), so a held-out run prints lines like "FAIL Answer cases answered, citing an accepted article: 0 of 0". The written report is fine (it has no bar table for such a run). Only the screen summary is wrong. The printing is inside `main()` in `scripts/eval.ts`, which no test can reach.

**Plan.** Move the summary lines into a plain function, `summaryLines(report, wallSeconds)`, in `scripts/eval-runner.ts`. `scripts/eval.ts` only prints what it returns. Rule (proposed): print the five bar lines only when the run has at least one core case (C01–C42); otherwise print one line saying there are no pass bars.

**Named tests** (in `tests/eval-run.test.ts`, new group "console summary"). Both fail on today's code, because `summaryLines` doesn't exist yet:
- `summary: a run with no core cases prints no pass-bar lines`
- `summary: a run with core cases prints the five bar lines as before`

**Expected result (proposed, for Chinmay to check).**

Invented cases, run with the test file's fake AI (each AI call recorded as 900 prompt + 80 completion tokens), whole run given as 12.3 s:
- H91, "Can I pay for my Tallyfox plan with PayPal?", expected answer, accepted A04. The fake AI answers citing A04 with the quote "PayPal is not accepted."
- H92, "What's the weather like in Berlin today?", expected decline. The fake AI says off_topic.
- H93, "I want a refund for last month", expected handover, rule billing_dispute (hard rule, no AI call).

Lines, exactly:
```
Status: COMPLETE
  No pass bars: none of these cases is in the core set (C01–C42).
  AI calls sent 2 (2 replied), timeouts 0, tokens 1,960, whole run 12.3 s
```
(2 AI calls × (900 + 80) = 1,960 tokens. No "PASS", "FAIL" or "0 of 0" anywhere.)

For a run with core cases (the test file's existing C03, C29, C39, C48 fixture), the lines are the same as today's screen summary: the status line, then the five bar lines with PASS / FAIL / INCOMPLETE, then the AI-calls line. The exact lines are to be written out by hand from that fixture when the test is written. The LEAK line stays as today.

**Deliberate break.** Make `summaryLines` always print the bar lines: `summary: a run with no core cases prints no pass-bar lines` must fail. Restore.

**Files it will touch.** `scripts/eval-runner.ts`, `scripts/eval.ts`, `tests/eval-run.test.ts`, `docs/HANDOFF.md`.

## c. Footer label on every page (wording waiting for Chinmay's OK)

**DONE 30 Nov, commit `1ad20eb`.**

**What's wrong today.** The shared footer (`lib/site-copy.ts`, `FOOTER.text`, shown by `app/components/site-footer.tsx` on every page) says "Demo with an invented company. Not affiliated with FIRST LINE (firstline.cc)." It doesn't say whose project this is or that nothing is for sale. That matters for Q7 option (3) (DECISIONS 2026-11-30).

**Named test** (in `tests/site-pages.test.tsx`): `footer: %s shows the shared footer, exactly`, one per page (`/`, `/demo`, `/team`, `/team/billing`, `/how-it-works`, `/impressum`, `/privacy`). With the new expected text, all 7 fail on today's code.

**Expected result (proposed, for Chinmay to check; wording waiting for Chinmay's OK).** The footer's visible text on every page, exactly:
```
FirstLine is a portfolio project by Chinmay Ramesh Kashyap. Tallyfox is an invented company. Nothing on this site is for sale. Not affiliated with FIRST LINE (firstline.cc). Impressum · Privacy
```
Two choices in this proposal for Chinmay to confirm:
- It keeps "Not affiliated with FIRST LINE (firstline.cc)." That line is an owner decision (PRD Q8, DECISIONS 2026-11-28) that every page must carry it.
- It drops "Demo with an invented company." because "Tallyfox is an invented company." says the same thing.

The Impressum and Privacy links stay as they are (the test's two link checks are unchanged).

**Deliberate break.** Remove the footer from one page: `footer: /team shows the shared footer, exactly` must fail (same break as on 28 Nov). Restore.

**Files it will touch.** `lib/site-copy.ts`, `tests/site-pages.test.tsx`, `app/components/site-footer.tsx` (comment only), `docs/deploy-checklist.md` (step 8's footer check and the "Before going live" box), `docs/DECISIONS.md`.

## d. Published report: counted run 2 (after run 2 only)

**DONE 30 Nov, commit `5d2bee4`.**

**What's wrong today.** `PUBLISHED_REPORT` in `lib/published-report.ts` is `docs/evals/2026-11-28-calibration-2.json`, a practice run. /how-it-works ("How it's measured") and the README results show that practice run. HANDOFF says they switch to the counted run 2 report once it exists.

**Named tests** (all fail on today's code once their expected values are filled in):
- `tests/how-it-works.test.tsx`: `the published report is the counted-2 report` (replaces "the published report is the calibration-2 report").
- `tests/how-it-works.test.tsx`: `block for the real counted-2 report, as worked out by hand` (replaces "block for the real calibration-2 report, as worked out by hand").
- `tests/readme.test.ts`: `the Markdown block for the published report, as worked out by hand` (same name, new expected block).

**Expected result (proposed, for Chinmay to check).** It can only be written after counted run 2, by hand, from that run's committed report, before any code changes:
- `PUBLISHED_REPORT` = `docs/evals/[date of run 2]-counted-2.json`.
- First line: `Latest measured run: counted run 2 ([day] Nov 2026).`
- The five bar rows: each one's result, pass bar and verdict copied by hand from the counted-2 report's "Core totals vs pass bars" table.
- Last line: `50 test questions, [AI calls sent] AI calls, status [COMPLETE or INCOMPLETE].`

If counted run 2 is INCOMPLETE, stop and ask Chinmay before publishing it.

**Also.** The README's results block is updated to match (`README.md contains exactly the generated results block` checks it). A DECISIONS line records the change ("Change it only on purpose (and log it in DECISIONS)", `lib/published-report.ts`). The test "a failed bar shows FAIL" stays unchanged, because counted run 2 has the same 27 answer cases.

**Deliberate break.** Point `PUBLISHED_REPORT` back at the calibration-2 report: `the published report is the counted-2 report` must fail. Restore.

**Files it will touch.** `lib/published-report.ts`, `tests/how-it-works.test.tsx`, `tests/readme.test.ts`, `README.md` (results block only), `docs/DECISIONS.md`, `docs/HANDOFF.md`.

## Later (needs new counted runs)

- **H07 "Yes" wording.** The answer opened with a "Yes" that could be read as the opposite of the rest of the answer. Parked: fixing it means changing the AI instructions (`lib/prompt.ts`), which needs a new request fingerprint, then new practice and counted runs, and fresh held-out questions, because tuning on H07 would stop it being held out.
- **H02 framing.** The answer leaned on a sentence about downgrading instead of the article that states the plan rule directly. Parked for the same reason: a fix touches the AI instructions or the search, so it needs a new fingerprint (or a search decision), new counted runs and fresh held-out questions.
- C10 (counted run 2): the AI quoted three consecutive sentences of A10; code accepts one or two and the instructions ask for one, so it went to a person. Same instruction-vs-code mismatch as in Known limits.
