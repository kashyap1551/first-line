# STEP-106: Words approved by the reviewer (16 Dec 2026, branch `step-106-words`)

No AI calls, nothing spent.

## Who approved
Chinmay delegated word approval to their reviewer, which is an AI. Every approval in this round is recorded as **approved by the reviewer (an AI), at the owner's request, 16 Dec 2026**. None of them is the owner's own approval.

## What was asked
1. Step 98's DRAFT sentence in `lib/site-copy.ts` ("In plain words: in each of version 3's two counted runs..."): approve as written and remove the "DRAFT: " mark. Then merge main into `step-98-walk`, fix the two notes-file conflicts, and get `check:launch` green.
2. The six points in `docs/overnight/step-102.md`: approve proposals 1, 2, 4 and 6 as written. Point 3: "Latest counted run: Claude Sonnet 5.5, 15 Dec 2026 (Step 93-B). The table below is version 3's counted run 2 (10 Dec 2026), with the earlier model." Point 5: replace "decide by 2 Dec" with "after the launch".
3. README: wherever it says Claude drafted 10 questions (C51 to C60), add that C61 to C125 (65 more) were also drafted by Claude, so 75 of 125 in total, as DECISIONS 3 Dec and 7 Dec say.

## Pass bars
1. `npm run check:launch` passes, with not one word of the approved summary changed.
2. `main` is merged into `step-98-walk`, and no line of either side's DECISIONS or HANDOFF is lost, apart from lines the merge itself makes untrue.
3. Each approved sentence is in place word for word, and a named test fails if it goes (except point 6, whose file is never committed).
4. "75 of 125" is checked against `evals/cases.json`, not only written down.
5. No other wording on the site, in the README or in the PRD changes.
6. `npm run check`, `npm run e2e` and `npm run scan` pass.

## Report

| Asked | Done |
|---|---|
| The summary on /how-it-works | DRAFT mark removed, sentence unchanged (`f0f9645`) |
| main into `step-98-walk` | Merged (`9a284f0`). The two conflicts were both sides appending notes in the same place: both kept, in date order. Two lines of Step 98's handover notes were updated |
| Point 1, README "What is new" | "**Claude Sonnet 5.5 writes the answers,** and Groq takes over if Claude doesn't reply." |
| Point 2, README "Built with" | "Claude Sonnet 5.5, with `openai/gpt-oss-120b` through Groq as the backup" |
| Point 3, README above the table | The two approved sentences, followed by the unchanged "Counted run 1, version 3 (9 Dec 2026) is shown beside it." The table itself is still generated and checked against the reports |
| Point 4, PRD Q7 | The two clauses about placeholders and `check:launch` are gone |
| Point 5, PRD Q3 to Q5 | "Decide by" now says "after the launch" |
| Point 6, case study | Changed in `private/CASE-STUDY-SITE.md`, on the owner's Mac only. Not committed, like the rest of `private/` |
| Item 3, README | Added to the one paragraph that says it: "C61 to C125 (65 more) were also drafted by Claude, so Claude drafted 75 of the 125 test questions in total." In `evals/cases.json` the why-lines agree: 0 of C01 to C50, 10 of C51 to C60, 65 of C61 to C125 |

Tests: new `tests/approvals-16-dec.test.ts`; changed `tests/how-it-works.test.tsx`, `tests/privacy-anthropic.test.ts`, `tests/site-pages.test.tsx`, `tests/readme.test.ts`, `tests/readme-top.test.ts`. They were changed first and failed, then passed.

Checks: `npm run check` (2,238 tests), `npm run e2e` (356 browser tests, first run), `npm run check:launch`, `npm run check:merge` and `npm run scan` all pass. Deliberate breaks (the DRAFT mark put back; 75 written as 70; "2 Dec" put back on Q4) each failed a named test.

## Left for the owner or the reviewer (not changed, because it was not in the approval)
1. **Step 93-B was not a counted run.** Its own file labels it `step-93-sonnet`, a comparison run "with the same instructions, search and checks as the counted runs", and the README says two lines under its table that Sonnet was "tested separately". The approved point 3 calls it the "Latest counted run". "Latest test run" would avoid that.
2. **The README still calls the questions hand-written** (line 138: "the 125 hand-written questions", and "the same 60 hand-written questions"), which now sits next to "Claude drafted 75 of the 125". Dropping "hand-written" in both places would fix it.
3. **/how-it-works still says "Latest measured run: counted run 2, version 3 (10 Dec 2026)."** Point 3 was about the README, so only the README changed.
