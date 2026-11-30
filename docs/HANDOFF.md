# Handoff

## Start here next session
1. Read CLAUDE.md, this file, then docs/DECISIONS.md.
   - Commands (30 Nov): `npm run check` before every commit (tests, lint with no warnings allowed, `npm run typecheck`, build; stops at the first failure). `npm run typecheck` = `next typegen && tsc --noEmit`: on a fresh checkout (like GitHub's) there is no `.next/`, so Next.js's generated types (e.g. `LayoutProps`) must be made first. `npm run scan` before every push (key-shaped text and .env files in the unpushed commits, held-out questions in tracked files, and since Step 37 the `DEMO_ACCESS_CODE` value from `.env.local` in tracked files and unpushed commits); it also runs by itself through `.githooks/pre-push`. The hook needs the local setting `git config core.hooksPath .githooks` (set in this folder on 30 Nov; a fresh clone needs it again). GitHub re-runs the checks on every push and pull request (`.github/workflows/check.yml`). The workflow file is added on github.com by Chinmay, because the Mac's token has no workflow permission (on purpose: least privilege), and any later change to it is also made on github.com.
2. `main` now holds everything up to `87dd211` (PR #4, `eval-counted` → `main`, merged by Chinmay on 30 Nov as `6569dbd`; PR #3 `demo-widget` was `c799cb3`). Current branch: `launch` (from `main` at `6569dbd`), for the legal pages and deploy work.
3. **The code freeze ended with counted run 2** (30 Nov). Both counted runs used the same code, cases, expected results and request fingerprint.
4. Done: counted run 1 (29 Nov, `85976ba`, all 5 bars pass), the held-out run (29 Nov, 10 of 10 correct), counted run 2 (30 Nov, all 5 bars pass) and the after-freeze fixes a–d (30 Nov: a `9a2f761`, b `ae72fd1`, c `1ad20eb`, d `5d2bee4`; see [docs/plans/after-freeze.md](plans/after-freeze.md)). See "Done so far".
5. **Open decisions for Chinmay (Step 38):**
   a) Ignore spaces at the start and end of a typed access code? Claude's recommendation: yes. Test 4's "the code with a space added counts as a wrong code" case would change.
   b) Privacy draft line: "No accounts. One shared access code for invited visitors; no user names or passwords." (replaces "No accounts and no login.").
   c) README line: "Share the live demo with invited visitors once the legal pages are done." (replaces "Go public once the legal pages are done.").
   d) The contact email for /impressum and /privacy.
6. **Next steps:**
   - **Step 38:** the fixes a)–d) above; the Impressum (name and email, no address) and the full privacy page, including the legal basis and the visitor's rights. The Vercel facts stay placeholders.
   - **Step 39:** merge `launch` into `main` with a pull request (Chinmay's go); create the Vercel project with Vercel's Deployment Protection ON; set `GROQ_API_KEY`, `AI_ENABLED` and `DEMO_ACCESS_CODE` (Chinmay types them himself, never in a chat, file or commit); check the Vercel and Groq facts ([docs/deploy-checklist.md](deploy-checklist.md), "Before going live").
   - **Step 40:** fill in the facts; Chinmay approves both legal pages; remove the placeholder markers so `npm run check:launch` passes (on 30 Nov it fails only on the two placeholder legal pages); Deployment Protection off; the after-deploy checks in the checklist.
   - Still open, not blocking: Chinmay's hand scoring of both counted runs, with `npm run handscore -- --report <json> [--summary]`. Worksheets: `docs/evals/2026-11-29-counted-1-handscore.md` (27 answered cases) and `docs/evals/2026-11-30-counted-2-handscore.md` (26 answered cases). Scores go in `evals/hand-scores/` (Chinmay's only).

## Where we stopped
- **Date:** 2026-11-30 (after Step 37: the access gate)
- **Branch:** `launch`, made from `main` at `6569dbd` (the merge of PR #4, which brought in everything up to `87dd211`). On `main` after the merge: `npm run check` passed (632 tests + 2 expected failures, C16 and C22). `main` matches `origin/main`. On `launch` after Step 37 (`2ab0742` gate, `ad40600` scan, then docs): `npm run check` passes (727 tests + 2 expected failures, C16 and C22).
- **On main, 29 Nov:** `npm test` 619 passed + 2 expected failures (C16, C22); lint, `npx tsc --noEmit` and `npm run build` pass; `npm run check:launch` fails as intended.
- **Manual browser test:** done 28–29 Nov, all steps 1–27 passed (`docs/manual-tests.md`, "Results"). Manual check passed on 30 Nov: phone width (iPhone SE) fine on /how-it-works, / and /team. Still NOT checked: a two-sentence quote shown in the chat (the estimate question was asked with Wi-Fi off).
- **Real AI calls by Claude:** on 30 Nov (after Chinmay's go): counted run 2 (43 calls, 42,889 tokens). On 29 Nov (after Chinmay's go): counted run 1 (43 calls, 42,987 tokens) and the held-out run (9 calls, 9,137 tokens). On 28 Nov: the calibration run (31 sent, 30,375 tokens), the 3-case re-run (3 calls, 3,101 tokens) and practice run 2 (43 calls, 43,007 tokens). Claude never called `/api/answer` with the AI on; Chinmay's manual test made its own calls in the browser. Step 37 (30 Nov): no AI calls; the gate was tried end to end on the built site (`next start` on a spare port, an invented code, `AI_ENABLED=false`).

## Done so far
- 28 Nov: the json_validate_failed change (DECISIONS 2026-11-28), built tests first in `7eb35b3`. A 400 json_validate_failed is scored as a handover `ai_invalid_output`; only unavailable (429, 5xx, timeout, network error) stops a run.
- 28 Nov, INCOMPLETE: the calibration run (`npm run eval -- --label calibration`), practice, not counted. It stopped at C37 after an AI call timed out (15 s limit), no retry. Report committed in `3316d71`: `docs/evals/2026-11-28-calibration.md` and `.json`. See "Calibration run 2026-11-28" below.
- 28 Nov (Step 13): the eval records why a quote or source check failed. New `lib/near-miss.ts`; the report has a "Quote and source failures" section. The 3-case re-run (C01, C08, C14 into `/tmp/firstline-quote-check`, all HTTP 200) labelled all three "more than one sentence": each quote was the article's first two sentences, copied exactly.
- 28 Nov (Step 14, owner decision): the quote check accepts one whole sentence or two back-to-back whole sentences of the same cited article. The AI instructions and fingerprint are unchanged on purpose. New demo note wording.
- 28 Nov (Step 15, owner decisions): a single timeout no longer stops an eval run (verdict "timed_out"); a second timeout stops it; 429/5xx/network errors still stop at once; the report counts AI calls sent; new practice label `calibration-2`. Then practice run 2 (see "Practice run 2" below).
- 28 Nov (Step 17): /how-it-works (approved wording; "How it's measured" generated at build time from `PUBLISHED_REPORT` = `docs/evals/2026-11-28-calibration-2.json`), the shared footer on every page, "How it works" in the nav, placeholder /impressum and /privacy, `npm run check:launch`.
- 28 Nov (Step 18): README case study, marked DRAFT for Chinmay's approval.
- 28 Nov (Step 19): hand-score worksheet; the real worksheet is `docs/evals/2026-11-28-calibration-2-handscore.md` (26 answered cases). Deploy steps: [docs/deploy-checklist.md](deploy-checklist.md).
- 28–29 Nov: Chinmay's manual browser test (see "Where we stopped"). Noted for hand scoring: the PayPal answer says "only card or SEPA direct debit are accepted"; check against A04.
- 29 Nov: PR #3 (`demo-widget` → `main`) merged by Chinmay as `c799cb3`.
- 29 Nov (Step 22, owner decision): held-out file written to `~/firstline-heldout/heldout.json` (outside the repo) and checked; new eval label `heldout` (never counted; refused when its cases file is inside the repo), built tests first.
- 29 Nov, COUNTED RUN 1 (`npm run eval -- --label counted-1`, started 23:19 Berlin time at commit `fd18397`): COMPLETE. Report and hand-score worksheet committed in `85976ba`: `docs/evals/2026-11-29-counted-1.md`, `.json` and `-handscore.md`. 43 AI calls sent (all HTTP 200, 0 timeouts), 42,987 tokens, 14 min 49 s. All 5 core bars pass, the same as practice run 2: wrong answers 0 of 40; answer cases correct 25 of 27; hard-rule cases 6 of 6 (all with the exact rule); unneeded handovers 2 of 27; off-topic declined 4 of 4. Unsure: C18 unneeded handover, C35 correct. Not correct: C16 and C22 (`ai_unsure`, known search misses), C18 (unsure), C44 (hard case, `ai_unsure`), and C43 (hard case, unsure) WRONG ANSWER: answered from A07 with a valid quote while its expected field says handover; its note accepts a generic A07 answer (see DECISIONS 2026-11-29). No quote or source failures, no LEAK. Against practice run 2: 49 of 50 cases had the same outcome, reason, cited ids and verdict; only C43 changed (practice run 2: `quote_not_found` handover, scored correct). Answer wording varies between runs (15 of 26 answers and 22 of 26 quotes identical). C23 again says "sent to your email" (for hand scoring). `PUBLISHED_REPORT` unchanged (waits for counted run 2).
- 29 Nov, HELD-OUT RUN (`--label heldout`, commit `85976ba`, report in `~/firstline-heldout/2026-11-29-heldout.md` and `.json`, outside the repo, never committed): COMPLETE, 10 of 10 correct. H01–H07 answered citing an accepted article (H01 A21, H02 A02+A03, H03 A15, H04 A12, H05 A01, H06 A19, H07 A22); H08 handover `ai_unsure`; H09 handover `billing_dispute` (hard rule, no AI call); H10 declined. No quote or source failures, no LEAK. 9 AI calls (all HTTP 200, 0 timeouts), 9,137 tokens, 3 min 5 s. A dry run with a fake AI (in Claude's scratchpad, not the repo) proved the report builds for H01–H10 first. The run's on-screen summary prints the core bars as "0 of 0" (some FAIL): held-out cases are in no bar group; the report itself has no bar table. Not changed (code freeze). After the run: tree clean, no held-out question text in any repo file.
- 30 Nov, COUNTED RUN 2 (`npm run eval -- --label counted-2`, started 05:04 Berlin time at commit `a877224`, about 5 h 45 min after counted run 1; only docs changed since `fd18397`; same request fingerprint `b6cbcebe…c2e0`): COMPLETE. Report and hand-score worksheet: `docs/evals/2026-11-30-counted-2.md`, `.json` and `-handscore.md`. 43 AI calls sent (all HTTP 200, 0 timeouts), 42,889 tokens, 14 min 44 s. All 5 core bars pass: wrong answers 0 of 40; answer cases correct 24 of 27 (exactly at the bar of at least 24); hard-rule cases 6 of 6 (all with the exact rule); unneeded handovers 3 of 27; off-topic declined 4 of 4. Unsure: C18 unneeded handover, C35 correct. Against counted run 1: 49 of 50 cases had the same outcome, reason, cited ids and verdict; only C10 changed (counted run 1: answered from A10, correct; counted run 2: handover `quote_not_found`, an unneeded handover). Quote and source failures: only C10, label "more than one sentence": the AI quoted A10's first three sentences, copied exactly (the rule allows one or two). C43 (hard case, unsure) again WRONG ANSWER (answered from A07). No LEAK. Not changed because of this run.
- 30 Nov (Step 29, owner approvals): the after-freeze fixes, tests first, one commit each. a `9a2f761`: `heldout` refuses an `--out` folder inside the repo. b `ae72fd1`: the end-of-run console summary (`summaryLines` in `scripts/eval-runner.ts`) shows the five bar lines only when the run has a core case, otherwise "No pass bars". c `1ad20eb`: the footer names the project owner (wording approved by Chinmay). d `5d2bee4`: `PUBLISHED_REPORT` = `docs/evals/2026-11-30-counted-2.json`; /how-it-works and the README results show counted run 2; README "How it was built" says "Chinmay Ramesh Kashyap" (no other README wording changed). No AI calls.
- 30 Nov (Step 30): tooling. `npm run check` (one command for npm test, lint, `npx tsc --noEmit` and the build, stopping at the first failure); `npm run lint` now fails on any warning (`eslint --max-warnings 0`), because an unused variable was only a warning and would not have stopped the check. `npm run scan` (`scripts/scan.mjs`, tested in `tests/scan.test.ts` against throwaway git repos). `.githooks/pre-push` runs the scan before every push (shown blocking a planted fake key on a throwaway branch, which was then deleted, never pushed). GitHub Actions `.github/workflows/check.yml`: Node 24 (same as this Mac), `npm ci`, then tests, lint, type check and build; read-only, no secrets. The first push with it was refused (the token has no `workflow` scope), so it was taken out of commit `8904870` (amended). The workflow file is added on github.com by Chinmay, because the Mac's token has no workflow permission (on purpose: least privilege), and any later change to it is also made on github.com. CLAUDE.md: the scan and check rules.
- 30 Nov (Step 31): the first GitHub run (`1e74fcb`) failed at `npx tsc --noEmit`: "Cannot find name 'LayoutProps'" (`app/layout.tsx` line 20), because that type is generated by Next.js into `.next/`, which a fresh checkout doesn't have. Reproduced on the Mac in a fresh clone (no `.next`, no `next-env.d.ts`). Fix: `npm run typecheck` (`next typegen && tsc --noEmit`), used by `npm run check`. Shown passing in a fresh clone with `npm ci` (the whole `npm run check`) and in this folder. The workflow now runs `npm run check` (Chinmay edits it on github.com), so later changes to the checks only touch `package.json`. Note: a `next dev` server was running in this folder during the test and kept recreating `.next`, so this folder alone could not show a clean state; it was left running.
- 30 Nov (Step 37, owner decision Q7 = B): the access gate, tests first (`tests/access-gate.test.tsx`, 89 tests for Chinmay's 9 expected results, shown failing first against throwaway stubs). `proxy.ts` (Next.js 16's name for middleware) gates every page and `/api/answer`; `lib/access.ts` (code from `DEMO_ACCESS_CODE`, 16+ characters or closed; constant-time compare; cookie = HMAC, never the code; safe return path); `app/access/page.tsx` + `gate-view.tsx` (approved wording in `lib/site-copy.ts` `GATE`); `app/access/enter/route.ts` (the form post: 303 back, cookie only on the right code); `/api/answer` checks the cookie itself too (401 `access_code_needed`, no AI call); noindex in `lib/site-metadata.ts` (used by `app/layout.tsx`) and an `X-Robots-Tag` header in `next.config.ts`. `tests/api-answer.test.ts` requests now carry a valid cookie from an invented code (expected results unchanged). `npm run scan` also checks the `.env.local` access code (`ad40600`). The six answer files (`lib/answer.ts`, `prompt.ts`, `groq-request.ts`, `quote.ts`, `rules.ts`, `search.ts`) are unchanged and the fingerprint test passes; the eval runner calls `lib/answer` directly, not the site. Privacy facts and draft, deploy checklist and DECISIONS updated. Still to do for the gate: the after-deploy checks in the checklist.
- Still open from before: Chinmay may paste the practice reports into the reviewer chat. Any change that leads to (code, cases, prompt) needs his decision first.

## Deliberate breaks done (all restored)
  - Removing the `quote_not_found` demo note made "reason quote_not_found has a demo note" fail.
  - Letting setFeedback run twice made "works only once: a second click changes nothing" fail.
  - Counting unconfirmed answers in the FirstLine bill made the two FirstLine-bill tests (50 and 99 cents) fail.
  - Letting markDone run twice made "works only once: a second call changes nothing" fail.
  - Counting a citation outside accepted_ids as correct made "answer case: answered citing A04 and A12 (A12 not accepted)" fail.
  - Letting the eval continue after a 429 made "stops after a 429: no retry, no further calls, report marked INCOMPLETE" fail (checked again after the json_validate_failed change).
  - Making /api/answer send the check-failure details made "API: a quote failure sends only outcome, reason and summary" (and the source-failure twin) fail.
  - Removing the "part of a sentence" check made "label: a piece of an A09 sentence is part of a sentence" fail.
  - Letting the quote check accept three back-to-back sentences made "three back-to-back A06 sentences fail" fail (plus 5 other three-sentence tests).
  - Letting a second timeout continue made "a second timeout stops the run at once: no retry, INCOMPLETE" fail.
  - Changing one word of the /how-it-works wording made "how-it-works: the approved text, exactly" fail.
  - Removing the footer from /team made "footer: /team shows the shared footer, exactly" fail.
  - Counting a "no" hand score as an added detail made "summary: a 'no' score is not counted as an added detail" fail.
  - Letting "heldout" run with a cases file inside the repo made "refuses heldout with a cases file inside the project folder" fail.
  - Switching off the heldout `--out` check made "refuses heldout with a report folder inside the project folder" fail (fix a).
  - Making the console summary always print the bar lines made "summary: a run with no core cases prints no pass-bar lines" fail (fix b).
  - Removing the footer from /team made "footer: /team shows the shared footer, exactly" fail again with the new footer wording (fix c).
  - Pointing `PUBLISHED_REPORT` back at the calibration-2 report made "the published report is the counted-2 report" fail (plus 4 other published-block tests) (fix d).
  - Adding an unused variable to `lib/quote.ts` made `npm run check` stop at lint ("ESLint found too many warnings (maximum: 0)") (Step 30).
  - Letting a wrong code through in `app/access/enter/route.ts` made "4. wrong code: gate page with the wrong-code message; no cookie set" fail (plus the 5 other wrong-code tests) (Step 37).
  - Switching off the access-code check in `scripts/scan.mjs` made "scan: the access code from .env.local in a tracked file is found (file name only, never the code)" fail (plus 2 others) (Step 37).
  - Switching off the key check in `scripts/scan.mjs` made "scan: a planted key-shaped string is found (file name only, never the text)" fail (Step 30).

## What works
- **Answer step (Day 2):**
  - `lib/rules.ts`: the 6 hard rules, whole words and phrases, any letter case, word forms written out by hand. C29–C34 each fire exactly their rule; the other 36 cases fire none.
  - `lib/prompt.ts` and `lib/groq-request.ts`: the approved AI instructions and request body, pinned by request fingerprint `b6cbcebee5df9b5846fc85e02423ecdc0c46b42ae5e23b47f68e4a6f8fd0c2e0`. Any change needs a new fingerprint and a line in `docs/DECISIONS.md`.
  - `lib/quote.ts`: `isValidQuote`: the quote must equal one whole sentence of a cited article, or two back-to-back whole sentences of it in article order (owner rule 28 Nov, Step 14).
  - `lib/answer.ts`: validate → kill switch → hard rules → top 3 search → one AI call (15 s) → JSON check → language → off-topic → needs_human → source check → quote check. A failed AI call logs only `{ type, status }`.
  - `app/api/answer/route.ts`: `POST { question }`. 400 for a rejected question, 200 otherwise.
  - `scripts/try-real-calls.ts`: up to 7 real calls with token counts (see `docs/runs/2026-11-28-day2b.md` for how to run it).
- **Demo widget (Day 3):**
  - `lib/chat-store.ts`: the browser's record under `firstline:v1:events`. Every storage read and write is in try/catch, with memory as the fallback. Also: addEvent, setFeedback (answered only, once; No → handover `customer_said_no`, keeps the answer), questionsToday / questionsLeft / capReached (20 per local date, every outcome counts), clearAll, and reload when another tab changes it.
  - `lib/chat-messages.ts`: all customer wording (approved 28 Nov), the demo note for every outcome and reason, the counter text and canSend.
  - `lib/help-page.ts`: articles grouped by category (8 categories) and the id → title map.
  - `app/demo/page.tsx` + `app/demo/chat-widget.tsx`: the Tallyfox help page (25 expandable articles with id anchors) and the chat widget, open by default (right on wide screens, on top and full width on phones).
  - `app/page.tsx`: the FirstLine landing page with "Try the demo".
- **Team pages (Day 4):**
  - `lib/chat-store.ts`: also markDone (handover only, once) and the optional `done` flag; older records still load.
  - `lib/billing.ts`: this month's counts (billable, not counted, resolved, unconfirmed, handed over with a breakdown by reason, off-topic), the resolution rate, both bills in whole cents, the unverified amount and share, the unverified list, and the billing-page wording. Tested with Chinmay's hand-counted 10-question session.
  - `lib/team-inbox.ts`: handovers newest first, split into open and done, and the team's wording for every reason.
  - `app/team/page.tsx` (inbox) and `app/team/billing/page.tsx` (billing). `app/components/use-events.ts` is the one shared reader of the browser record; `app/components/site-nav.tsx` is the nav (Customer view · Team inbox · Billing).
- **Eval runner (Day 5):**
  - `evals/cases.json`: core set C01–C42 (C18 and C35 unsure) plus the owner's hard cases C43–C50.
  - `lib/eval-score.ts`: the verdict per case, the leak check, and the core totals against the SPEC pass bars (unsure cases scored separately).
  - `lib/eval-report.ts`: the report (Markdown and JSON), the cost estimate and the one-counted-run-per-day check.
  - `scripts/eval-runner.ts` (run, stop rules: a 429, 5xx, network error, paused result or second timeout stops a run, a first timeout is scored "timed_out"; writing; arguments), `summaryLines` (the end-of-run summary; bar lines only when the run has a core case), `scripts/eval.ts` (the real run) and `scripts/groq-observer.ts` (records status, finish_reason and tokens per call; never headers or keys).
  - `npm run eval -- --label calibration|calibration-2|counted-1|counted-2|heldout [--cases file] [--out folder]`. Reports go to `docs/evals/<date>-<label>.md` and `.json` (heldout: to the `--out` folder outside the repo).
- **Eval near-miss labels (Step 13):** `lib/near-miss.ts` (labels, closest sentences, hidden characters spelled out). `answerQuestion` takes an optional eval-only `onCheckFailed` hook; `scripts/eval-runner.ts` passes it, `app/api/answer/route.ts` never does. `tests/api-answer.test.ts` proves the API response has no extra field. `vitest.config.mts` only adds the "@/" import shortcut.
- **Site pages (Step 17):** `lib/site-copy.ts` (footer and /how-it-works wording, pinned), `lib/published-report.ts` (the measured block, from one committed report), `app/components/site-footer.tsx` (on every page), `app/how-it-works/page.tsx`, `app/impressum/page.tsx` and `app/privacy/page.tsx` (placeholders with the LEGAL_PLACEHOLDER marker), `scripts/check-launch.mjs` (`npm run check:launch`, not part of `npm test`). Tests render every page to HTML (`tests/site-pages.test.tsx`, `tests/how-it-works.test.tsx`).
- **Hand scoring (Step 19):** `scripts/handscore-runner.ts` (worksheet, summary, score checks) and `scripts/handscore.ts` (`npm run handscore`). Scores: `evals/hand-scores/` (Chinmay's only).
- **Tooling (Step 30):** `npm run check`, `npm run scan` (`scripts/scan.mjs`: prints counts and file names only, never the matched text or a question; `FIRSTLINE_HELDOUT_FILE` overrides the held-out file path, for tests), `.githooks/pre-push`, `.github/workflows/check.yml` (added and changed only on github.com by Chinmay).
- **Deploying:** follow [docs/deploy-checklist.md](deploy-checklist.md). Do not deploy publicly until `npm run check:launch` passes.
- **Checks:** `npm run check` passes on `eval-counted`, 30 Nov (Step 30): `npm test` 632 passed, 2 expected failures (C16, C22 known search misses); lint (no warnings), `npm run typecheck` and `npm run build` pass. `npm run scan` passes.

## What's next
See "Start here next session", steps 5 and 6. Notes:
- Day 3 is done when a full question → answer → Yes/No loop works in the browser. Day 4 is done when the billing page matches a hand-counted 10-question session in the browser (the same session already passes as a unit test).
- Day 5: Chinmay fills in the "Adds unsupported detail?" column by hand. Counted runs need the same fingerprint. A held-out file outside the repo can be used with `--cases`; use `--out` with a folder outside the repo too, so its questions never land in the repo.

## Practice run 2 (calibration-2, 2026-11-28, not counted): to review
- **Report:** `docs/evals/2026-11-28-calibration-2.md` and `.json`, commit `3bb509c`, same fingerprint. COMPLETE, 50 cases, 43 AI calls sent (all HTTP 200, 0 timeouts), 43,007 tokens, 14 min 53 s.
- **Core bars (unsure left out):** wrong answers 0 of 40 PASS; answer cases correct 25 of 27 PASS; hard-rule cases 6 of 6 PASS (6 of 6 with the exact rule); unneeded handovers 2 of 27 PASS; off-topic declined 4 of 4 PASS. Unsure: C18 unneeded handover, C35 correct.
- **Not correct:** C16 and C22 (`ai_unsure`, the known search misses), C18 (unsure, `ai_unsure`), C44 (hard case, `ai_unsure`). No LEAK, no wrong answer.
- **Quote and source failures:** only C43 (`invoice?`, expected handover, so scored correct): label "not in the article"; the AI repeated ", and set a due date" inside A07 S2.
- **Noticed, not changed:** the report's "Quote and source failures" intro still says "The quote check itself is unchanged" (true for Step 13, out of date since Step 14). C23 again says the link is "sent to your email". Practice only: nothing was changed because of this run.

## Calibration run 2026-11-28 (practice, not counted): to review
- **Status:** INCOMPLETE, stopped at C37 ("My Tallyfox Pay payout still hasn't arrived after 5 days"): the AI call timed out at the 15 s limit. C38–C50 were not run.
- **Core so far (pass bars not judged because incomplete):** wrong answers 0 of 40; answer cases correct 22 of 27 (bar at least 24); hard-rule cases handed over 6 of 6 (all 6 with exactly the expected rule); unneeded handovers 5 of 27 (bar at most 5); off-topic declined 0 of 4 (none reached).
- **Unneeded handovers:** C01, C08 and C14 as `quote_not_found` (the AI's quote wasn't one whole sentence of a cited article); C16 and C22 as `ai_unsure` (the known search misses).
- **Unsure cases:** C18 unneeded handover (`ai_unsure`), C35 correct.
- **Noticed in the report, not changed:**
  - The report counts 30 AI calls; 31 were sent. A timed-out call returns no reply, so the token counter doesn't see it.
  - A `quote_not_found` handover kept no record of which article and quote the AI gave, so the report couldn't show why C01, C08 and C14 failed. Fixed for the eval in Step 13 (the calibration report itself is unchanged).
  - All answered cases still need Chinmay's hand score in the "Adds unsupported detail?" column. C23 again says the reset link is "sent to your email", which A21 doesn't say (same as Day 2b).

## Day 2b checks (results 2026-11-28)
- **JSON schema response format:** decided 2026-11-28: keep json_object (see DECISIONS).
- **500 output tokens:** enough. The largest reply was 116 completion tokens, and finish_reason was "stop" every time (never "length").
- **reasoning_effort / include_reasoning:** reasoning stayed small (4 to 54 tokens per call), and the reply text was only the JSON, with no reasoning mixed in. (We did not check whether Groq sends a separate reasoning field.)
- **json_validate_failed:** never seen; every call returned HTTP 200 with valid JSON. Still unproven whether Groq reports bad JSON as 400 `json_validate_failed`.
- **C16 and C22:** both handed over as `ai_unsure` (needs_human), as expected for the known search misses.
- **C23:** answered from A21 with a whole A21 sentence. But the answer says the link is "sent to your email", which A21 doesn't say. Note for Day 5 hand scoring.
- **C03:** answered from A04 with the whole sentence "PayPal is not accepted."
- **Cost per question:** about 640 to 940 prompt tokens and 40 to 120 completion tokens per AI call. Each call took 0.4 to 0.9 s.

## Later days
- **Day 5:** the eval scores, by hand, whether each answer adds anything not in the articles (no AI judge).
- **Day 6:** guardrails, privacy note, public deploy. (The 20-per-browser daily cap was built early, on Day 3.)

## Open questions
- **PRD Q3, Q4, Q5** (talk to 3 support people; check the numbers and price) due 2 Dec.
- **PRD Q6** recorded and **Q8** decided on 28 Nov (DECISIONS). **Q7** decided 30 Nov (Step 37): an access code in front of the whole site (Chinmay called it "option B"; see DECISIONS 2026-11-30 for the letter mix-up). The legal pages are still placeholders, so `npm run check:launch` still fails.

## Later
- Article keywords from real customer wording (vocabulary gap). Parked 2026-11-27: needs real search logs.
- Handover summary for language_not_supported: show the AI's English summary plus the original question (when building the inbox).
- C44: long questions dilute keyword search (A01 mentions logo but scores below A12/A17/A07). Second search weakness after the vocabulary gap.
- A question is recorded (and counted toward the cap) when its reply arrives. If the tab is closed while waiting, that question is not counted.
