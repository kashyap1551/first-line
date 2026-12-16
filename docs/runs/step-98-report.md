# Step 98 report: a support lead's walk (16 Dec 2026)

Written for Chinmay. Branch `step-98-walk` (from `origin/main` at `14e1e3e`, before PR #19), pushed after each step, **not merged**. No AI call was made and nothing was spent. No `.env` file or key was opened, the access code was never typed (the browser tests use an invented code and a fake key), and `~/firstline-heldout` was not opened. The round is saved in [docs/rounds/STEP-98.md](../rounds/STEP-98.md).

## In short
- **I walked four screens as a support lead who is deciding whether to trust an AI agent:** the customer demo, Insights, How it works and Billing, on a computer and a phone, in light and dark (36 screenshots). I judged each against Nielsen's ten usability rules. **24 issues: 4 major, 9 minor, 11 cosmetic.** Each has a screenshot, the rule it breaks and a severity: [docs/step-98/walk.md](../step-98/walk.md).
- **I fixed the top five that need no new feature**, each with tests written first, a deliberate break that made a named test fail, and a commit. Before and after pictures are in the walk file.
- **One fix needs your approval before the site can go live:** the new plain-words sentence on How it works (H4) is marked **DRAFT**.
- `npm run check` passes (2,157 tests). `npm run e2e`: **240 passed, 0 failed** (Chromium and WebKit; see "Checks" for the two earlier runs that timed out). `npm run scan` passes.

## The five fixes

| # | Issue | Severity | What a lead saw before | What changed | Commit |
|---|---|---|---|---|---|
| 1 | **H1** | major | "This table measures the *earlier* AI model (Groq)" sat *below* the table, after the last row. A lead could read the whole table as if it were today's model. | The sentence now comes before the table. It is the approved sentence, moved, not reworded. | `d44ee18` |
| 2 | **H3** | major | On a phone the table was wider than the screen. "Pass bar" and "Verdict" (PASS/FAIL) were off the right edge. | The Verdict column now sits straight after Measure, so PASS/FAIL shows without scrolling sideways. Only the order on the page changed; the words and the README table did not. | `fcdb48e` |
| 3 | **H4** | major | No plain-words answer to "how often is it wrong?": a nine-row table and paragraphs full of builder words. | A short summary opens "How it's measured". **New wording, marked DRAFT** (see below). | `d98e459` |
| 4 | **B1** | major | The idea "the customer didn't click Yes" had six names across the site. | On Billing the tile "Unconfirmed (silent)" is now **"Unverified (no click)"**, the words Insights already used, and the second bill's formula says "unverified" too. | `d33e486` |
| 5 | **H2** | minor | PASS and FAIL looked the same, so the three published FAIL rows did not stand out. | A FAIL is red with a cross, a PASS has a tick; the words stay, so colour is never the only sign. | `2e05650` |

Ranking: severity first (the four majors), then how directly the problem sits in the question "can I trust this?". H2 is a minor but it is the same table, and it was the cheapest of the minors to do properly. The next ones are in the walk file.

## What you need to decide or do
1. **The DRAFT sentence (H4).** It reads: *"In plain words: in each of version 3's two counted runs, the earlier AI model gave 1 wrong answer among 40 test questions (the most allowed was 2), answered 26 of the 27 questions that the help articles cover, citing the right article, and handed over all 6 requests that must go to a person. Three of the nine version 3 test groups missed their bar; they are marked FAIL in the table, not hidden."* Every number in it is checked by a test against the hand-worked table. **Until you approve it (or give new words), `npm run check:launch` and `npm run check:merge` fail on purpose, and the page shows the word "DRAFT:" in front of the sentence.** When you approve: remove "DRAFT: " from `lib/site-copy.ts`, and put two tests back to their normal form (the one in `tests/site-pages.test.tsx` that now expects the launch check to fail, and the one in `tests/privacy-anthropic.test.ts` that allows this one mark). I did the same in Step 94; nothing else is needed.
2. **B1 changed a label you approved on 28 Nov.** The Billing tile was "Unconfirmed (silent)"; it is now "Unverified (no click)", which Insights already says. I did **not** touch the two plain-words sentences that explain the idea ("…is for chats nobody confirmed" on Billing, "a customer who goes quiet" on How it works): they are sentences, not names. If you want one wording everywhere, that is a wording decision for you.
3. **The next group, if you want it:** I2 (Insights counts a fixed demo set, Billing counts the lead's own chat, and nothing says so; new words, so DRAFT), I1 (funnel layout), D2 (small tap targets: Yes and No are 49 × 30 and 44 × 30 px on a phone), B3 (the billing-rule switch only moves a ring), B5 (on a phone the bill is after six tiles), H5 (test-question numbers like C72 are never explained). None needs a new feature.
4. **Needs a new feature, so I did not do it:** D5 (an undo for Yes/No), H6 and I5 (jump links on the long pages).
5. **B2 (the rule of Intercom's Fin said twice on Billing, both with "24 hours") is settled by Step 99** (branch `step-99-fin-24h`): Fin's own pricing page says 24 hours, so the Billing wording is right. Only the double explanation is left, a cosmetic point.

## How each fix was proved
Every fix was written test-first: the new tests failed for the right reason, then the page change made them pass. Expected values were worked out by hand from the report's table (13 PASS and 3 FAIL, 16 rows), not copied from the code.

| Fix | New or changed tests | Deliberate break that made a named test fail |
|---|---|---|
| H1 | `tests/how-it-works.test.tsx` (position of the sentence; page text) | moved the sentence back under the table: 2 tests failed |
| H4 | `tests/how-it-works.test.tsx` (3 new tests: position, numbers against the table, "three of nine") | removed the DRAFT mark: 4 tests failed; changed "the most allowed was 2" to 3: 2 tests failed |
| H3 | `tests/how-it-works.test.tsx`, `tests/published-v2.test.tsx` (page rows, by hand), `e2e/phone.e2e.ts` (a phone shows PASS/FAIL next to the name; Chromium and WebKit) | put the verdict cell last again: 2 unit tests and the phone browser test failed |
| B1 | `tests/billing-page.test.tsx` (new: draws the Billing page from a hand-built session: tile text, formula "(1 resolved + 2 unverified) × €0.50", no "unconfirmed" anywhere), `tests/billing.test.ts`, three e2e files | old tile name back: 3 tests failed; old formula word back: 2 tests failed |
| H2 | `tests/how-it-works.test.tsx` (4 new tests), `e2e/look.e2e.ts` (the real browser draws the cross and tick and the red, light and dark, Chromium and WebKit, with the accessibility scan) | removed the FAIL style: 1 unit test and all 4 browser tests failed |

Other changes: `e2e/walk.pictures.ts` (the script that took the screens) can now write its pictures to another folder; `docs/manual-tests.md` says "Unverified (no click)" in step 22.

## Honest limits
- **One evaluator.** This is my walk, not a test with real support leads. Nielsen advises three to five evaluators; one misses things. The severities are a first ranking for you to overrule.
- **The cross and the tick are drawn by the style sheet**, not written into the text, so the page's words stay exactly the approved ones. Some screen readers read such symbols aloud ("multiplication x FAIL"). That is mild, and the word is always there.
- **The "after" pictures** are of the finished branch and were taken with the same script, with recorded replies only (no AI call). The whole 36-picture set was retaken to check nothing else moved; only six are kept (`docs/step-98/after-fix/`), the "before" set stays in `docs/step-98/screens/`.
- **This branch started before PR #19 (Step 97) was merged.** It does not have Step 97's README, PRD and hero changes. Step 98 touches neither README nor PRD. At merge time, `docs/DECISIONS.md` and `docs/HANDOFF.md` will need both sides kept (everyone appends at the end). Step 99 also edits those two files and README/PRD.

## Checks
- `npm run check` (tests, code style, types, build): passes, 2,157 tests (2,145 at the start of the round; 12 new tests: 3 for H4, 1 for H3, 4 for B1, 4 for H2).
- `npm run e2e`: **240 passed, 0 failed** on the last run (234 before, plus the 6 new browser tests: 2 for H3, 4 for H2). **It took three full runs, and I want you to know why.** The first run had 6 failures and the second 3, all `page.goto` or axe timeouts at the 30-second limit in the heaviest accessibility tests ("every page behind the code, empty", "axe finds nothing on any page"), none in anything I changed. The Mac was running other projects' browser tests and type checks at the same time (load average 20 to 36; pipefinch, rival-radar, pinquote and career-copilot were all busy; I did not touch them). The three test files rerun alone passed (100 of 100). The third full run, with the per-test limit raised on the command line to 120 seconds (`npx playwright test --timeout=120000`, no file changed), passed all 240. The tests that sit close to 30 seconds on a busy machine are a real weakness; Step 104 of tonight's queue looks at them.
- `npm run scan` (before every push): passed.
- `npm run check:launch`: **fails on purpose**, naming the one DRAFT sentence in `lib/site-copy.ts`.
- Nothing was merged; nothing was force-pushed; no branch was deleted.
