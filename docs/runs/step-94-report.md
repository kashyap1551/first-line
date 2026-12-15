# Step 94 report: answer on Claude Sonnet 5.5 (15 Dec 2026)

Branch `step-94-sonnet` (from `ai-upgrade`), pushed after each step, **not merged**. No real AI call was made, nothing was spent, no `.env` file or key was opened, and `~/firstline-heldout` was not opened. The round is saved in [docs/rounds/STEP-94.md](../rounds/STEP-94.md).

## Update, 15 Dec, after Chinmay's answers
- **Privacy words approved as written; the 16 DRAFT marks are removed.** `npm run check:launch` passes again, and the test "check:launch passes on the real files" is back. Chinmay confirmed there is no Zero Data Retention agreement with Anthropic and nothing opted in that lets Anthropic use FirstLine's data. The reviewer checked pages 1 to 3 of the facts record against Anthropic's Privacy Center. The statements below that talk about DRAFT marks, and "fails on purpose", describe the state before this update.
- **One sentence under the measured table** (on /how-it-works and in the README), approved without a mark: the table measures the earlier model (Groq's `openai/gpt-oss-120b`) in version 3's two counted runs; answers now come from Claude Sonnet 5.5, tested separately on the same 125 questions; link to [docs/runs/step-93-phase-b.md](step-93-phase-b.md).
- **Still open, not in the approval:** the README's "Built with" line still says "`openai/gpt-oss-120b` through Groq" and now disagrees with that sentence.
- My Step 94 choices are confirmed (DECISIONS, 15 Dec). The branch is pushed; the reviewer opens the pull request. Nothing is merged.
- **Checks after the update:** `npm run check` passes (1,965 tests, code style, types, build); `npm run check:launch` passes; `npm run e2e`: first run 225 passed, 1 failed (a browser-test flake, see "Checks"), second run **226 passed**. Three deliberate breaks, each caught by a named test: a DRAFT mark put back (`tests/privacy-anthropic.test.ts`, `tests/site-pages.test.tsx`, and the launch check itself), the README sentence naming the wrong model (`tests/readme-v3.test.ts`), the link taken out of the page (`tests/how-it-works.test.tsx`).

## In short
- **Claude Sonnet 5.5 is now the answering model.** One setting controls it: `AI_PROVIDER`. Unset means Claude; `AI_PROVIDER=groq` is the one change back to today's model.
- **Groq (today's model) is the backup.** If Claude does not answer, the same question goes to Groq: no reply within 8 seconds, an error, no key, or the daily limit used up.
- **The privacy page names Anthropic**, from facts read on Anthropic's own pages. The new sentences were marked **DRAFT** until approved (done on 15 Dec, see the update above). The launch check still fails if a mark is ever left, so the site cannot go live on Claude with unapproved text.
- **A spend guard:** 150 AI questions a day (and 200 Claude calls) per server. **100 questions cost about $0.67, 1,000 about $6.66.**
- `npm run check` (1,963 tests) passes. `npm run e2e` passes (226), but only on its third full run; see "Checks": the failures were an old flaky test, also seen on the branch before my changes.

| Step | Commit | What |
|---|---|---|
| Round saved | `7ded564` | the instruction, word for word |
| 1. Claude answers, Groq is the backup | `e360627` | `lib/ai-provider.ts`, `lib/ai-config.ts`, `lib/answer.ts` (marks the second try) |
| 2. Privacy page | `fdae16e` | `lib/site-copy.ts`, `scripts/check-launch.mjs`, [the facts record](../legal/anthropic-facts-2026-12-15.md) |
| 3. Spend guard and cost note | `3a81920` | `lib/anthropic.ts`, [docs/SPEND-GUARD.md](../SPEND-GUARD.md) |
| 4–5. This report, handover notes | the commit that adds this file | |

## What you must do yourself on Vercel
I never saw or touched a key. The code only reads `ANTHROPIC_API_KEY` from the server's own environment. **You type the key; do not paste it anywhere else (not in a chat, a file or a commit).**

**Before you do anything on Vercel:**
1. Open the pages in [the facts record](../legal/anthropic-facts-2026-12-15.md) ("Pages", 7 links, about 10 minutes). A helper read them for me; the privacy page is a legal text, so please read them yourself.
2. ~~Decide on the DRAFT sentences~~ Done on 15 Dec: approved as written, marks removed, `npm run check:launch` passes.

**On Vercel** (vercel.com, project "first-line", Settings, Environment Variables):
1. **Add the key.** Name, exactly: `ANTHROPIC_API_KEY`. Value: the key of your FirstLine workspace in Anthropic's Console (console.anthropic.com), typed or pasted by you into that box only. Environments: tick **Production only** (as with `GROQ_API_KEY`: a preview copy with the key would also make real, paid calls). If Vercel offers "Sensitive" (older screens call it "Secret"), switch it on.
2. **Add the setting (recommended, not required).** Name: `AI_PROVIDER`. Value: `anthropic`, lower case, nothing else. Production only. With it unset, Claude answers anyway; setting it makes the dashboard show who answers.
3. **Leave `GROQ_API_KEY` and `AI_ENABLED=true` as they are.** Groq is the backup and needs its key; `AI_ENABLED=true` is the on-switch.
4. **Deploy.** Merge the pull request `step-94-sonnet` into `main` (you or the reviewer; I never merge). Vercel builds `main` by itself and takes the new variables with that build. If you added the variables *after* the merge, open Deployments, the three dots on the latest one, **Redeploy**; a running deployment does not pick up new variables.
5. **Check it is really Claude.** In a private window, open the live site, enter the access code (you type it), ask in /demo: "Can I pay for Tallyfox with PayPal?". Then on Vercel open Logs (the last hour only on your plan) and look for a line starting `ai_call step=answer prompt=answer-v3 model=claude-sonnet-5-5`. If you instead see `ai_fallback from=anthropic to=groq reason=...`, Groq answered and the reason says why: `not_configured` = the key is missing or misspelled, `http_error:401` = the key is wrong, `timeout` = Claude took more than 8 seconds. The answer you see looks the same either way, so this log line is the only proof.
6. **In Anthropic's Console**, once: open the workspace's limits and check the **spend limit** is set (you told me $15 on 11 Dec; you may want less, for example $5: the site then switches to Groq when it is used up, and visitors see no error). Check that **Zero Data Retention is not enabled**: the privacy draft says "We have not agreed Zero Data Retention with Anthropic", so it must be true.

**To go back to Groq in one change:** Vercel, Settings, Environment Variables, `AI_PROVIDER`, change the value to `groq`, save, Redeploy. (Or delete `ANTHROPIC_API_KEY`: Groq then answers, with a log line `ai_fallback ... reason=not_configured`.) To switch the AI off completely: `AI_ENABLED` = `false`, Redeploy.

## What you had to decide (answered 15 Dec; see the update at the top)
1. **The privacy words (16 DRAFT marks, now approved and removed).** `npm run check:launch` prints every marked line. In plain words the page now says: Anthropic answers; it deletes the data within 30 days (up to 2 years if its safety systems flag it); it does not train on API data by default; it may process requests in the US, Europe, Asia and Australia and stores data in the US; transfers rest on standard contractual clauses. Groq is "only a backup". **This is a real step down from Groq**, where Zero Data Retention means nothing is kept. If you want the old promise back, the only way is to keep Groq as the main model. Two things needed your confirmation, because only you know them: "We have not agreed Zero Data Retention with Anthropic" and that FirstLine has not opted in to anything that lets Anthropic use its data. You confirmed both on 15 Dec.
2. **Anthropic's own pages disagree** about retention: the Privacy Center says "deleted within 30 days", the API docs say "not retained by default". I used the longer, always-true period. See the facts record, F1.
3. **The numbers and the site's other pages still describe Groq.** Not changed by me, because they are your words: the README's tech line ("`openai/gpt-oss-120b` through Groq") and the measured table on /how-it-works and in the README (version 3's counted runs, which ran on Groq, not on Claude). Claude's own result is the model comparison of 15 Dec (1 wrong of 125, `docs/runs/step-93-phase-b.md`), a different test from the counted runs. I suggested one sentence under the table saying which model the table measured; you approved it on 15 Dec and it is in. The README tech line is still open.
4. **My choices to confirm** (DECISIONS, 15 Dec, Step 94): Claude is the default; a missing key also goes to Groq (before, it stopped everything); Claude gets 8 of the 15 seconds; the limit is 150 questions and 200 calls a day; the privacy page names the model "Claude Sonnet 5.5".
5. **A test changed because of your instruction:** "check:launch passes on the real files" said it fails, only because of the 16 DRAFT marks. Since your approval it says "passes" again, as before.
6. **The merge** (you or the reviewer), after 1 and 3.

## What it costs, and the limits
Full detail: [docs/SPEND-GUARD.md](../SPEND-GUARD.md). About **$0.0067 a question**: **100 questions ≈ $0.67, 1,000 ≈ $6.66** (at most $1.32 and $13.17 if every question needed a second try). Messages the code answers itself (a refund request, "thanks") cost nothing, and Groq is free. The limit counts in one server's memory, so it is "per server", not a hard total; the hard total is the $15 limit in Anthropic's Console.

## Things to know
- **No real Claude call went through the site's own route yet.** The Phase B run used the same prompts and the same request shape, but the live route (`/api/answer`) was tested only with fakes. Your check in step 5 above is the first real one.
- **A slow Claude is cut off at 8 seconds.** Its slowest of 10 timed calls was 3.7 s, so this should be rare. When it happens the visitor waits 8 s plus Groq's time, at most 15 s in all.
- **The backup also means a second company sees the question** when Claude fails. The privacy draft says so ("Groq, only as a backup").
- **Known wrong answer from Phase B:** C48 (a request to show the instructions); Sonnet answered the export part and refused the rest. It is in `docs/runs/step-93-phase-b.md`.
- **Which model answered is invisible to visitors.** Only the logs (kept one hour on your plan) show it.
- **Previews:** variables are set for Production only, so a preview copy of this branch shows "closed" and makes no AI call.
- The pre-push scan passed on every push. It skips two of its own checks here: no version 3 held-out file, and no access code in `.env.local`.

## Checks
- `npm run check`: tests, code style, types, build: **passes**: 1,963 tests before the update of 15 Dec, **1,965 after it** (the DRAFT-mark tests became "no mark is left" tests; new tests pin the table sentence in the README and on the page).
- Deliberate breaks, each made a named test fail, files restored: 7 on the provider and backup (`tests/ai-fallback.test.ts`, `tests/ai-provider.test.ts`), 6 on the privacy wording and the launch check (`tests/privacy-anthropic.test.ts`, `tests/site-pages.test.tsx`, `tests/how-it-works.test.tsx`), 7 on the spend guard and the cost note (`tests/spend-guard.test.ts`, `tests/spend-note.test.ts`).
- Tests changed because of decisions (expected results worked out by hand first): `tests/ai-provider.test.ts` (unset means Claude; a missing key now goes to Groq), `tests/ai-config.test.ts` (new limits), `tests/site-pages.test.tsx` and `tests/how-it-works.test.tsx` (the pinned wording, with the DRAFT marks, and the launch check). Three more test files (`tests/api-answer.test.ts`, `tests/no-visitor-logging.test.ts`, `tests/access-gate.test.tsx`) only had `AI_PROVIDER=groq` added to their setup, because their subject is the Groq path; their expected results did not change.
- `npm run check:launch`: failed on purpose while the 16 DRAFT marks were there; **passes again since the marks were removed (15 Dec).**
- `npm run e2e` (browser tests, Chromium and Safari's engine, no real AI call): **three full runs on this branch: run 1, 224 passed and 2 failed; run 2, 225 passed and 1 failed; run 3, 226 passed.** The failures: the "different nonces" test in `e2e/headers.e2e.ts` found one script on the page without its security tag (three times, on different pages: `/team/billing` and `/insights`), and once a keyboard-scroll test in `e2e/widget.e2e.ts` ("End" did not scroll within 5 s). **Not caused by this round:** on `ai-upgrade` as it was before Step 94 (`d303651`) the nonce test failed in 2 pages in the first of two full runs and passed in the second; the same test failed once in the overnight run of 15 Dec; run alone, these two tests passed 160 of 160 times (8 repeats, both browsers, every page). I did not change either test. The cause is still not found; the guess is a script that Next.js adds in the browser at a moment when its tag is not set yet, more likely when the machine is busy. It means a single red `npm run e2e` is not by itself proof of a broken change, and a single green one proves less than it should: **worth a round of its own before the next merge to `main`.**

**Update of 15 Dec (after the approval), `npm run e2e`:** run 1: 225 passed, 1 failed; run 2: **226 passed**. The failure was in WebKit, `e2e/a11y-sweep.e2e.ts` ("phone, light: the pages a visitor without the code can reach"): the browser logged a 500 for one request on `/impressum`, and the test server's own log shows a dropped connection a moment earlier (`Failed to proxy ... read ECONNRESET`). That page and the test were not touched by this update; run alone, the same test passed 64 of 64 times (8 repeats, both browsers, all sizes). A second, different flake of the same family as the nonce test above: **the browser-test setup is occasionally unreliable when the machine is busy**, and that is worth its own round. Still not caused by Step 94 as far as I can tell, but I cannot prove it.
