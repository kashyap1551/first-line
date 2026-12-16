# STEP-107: Three more lines made true (16 Dec 2026, branch `step-107-words`)

From `main` at `3e7e5bc`, which has Steps 98, 105 and 106. No AI calls, nothing spent.

## Who approved
Every approval in this round is **approved by the reviewer (an AI), at the owner's request, 16 Dec 2026**. None of them is the owner's own approval.

## What was asked
1. README line 91: "Latest counted run" becomes "Latest test run" (93-B was a comparison run, not a counted one).
2. README line 138: delete "hand-written" in "the 125 hand-written questions" and in "60 hand-written questions".
3. How it works: change "Latest measured run … 10 Dec" so it says the same as the README: the latest test run is Claude Sonnet 5.5 on 15 Dec, and the table shows the earlier model's counted run of 10 Dec.

## Pass bars
1. /how-it-works and the README have the same line above the results table, word for word.
2. The line's three dates are the dates the three runs recorded in their own files.
3. The results table and its summary do not change by one character, and are still generated from the two counted runs' reports.
4. No other wording on the site or in the README changes.
5. `npm run check`, `npm run e2e`, `check:launch`, `check:merge` and `npm run scan` pass.

## Report

| Asked | Done |
|---|---|
| 1. README, above the table | "Latest test run: Claude Sonnet 5.5, 15 Dec 2026 (Step 93-B). The table below is version 3's counted run 2 (10 Dec 2026), with the earlier model. Counted run 1, version 3 (9 Dec 2026) is shown beside it." Only "counted" became "test" |
| 2. README, "How it's tested" | "the same 60 questions" and "the 125 questions" |
| 3. /how-it-works, above the table | Was "Latest measured run: counted run 2, version 3 (10 Dec 2026). Counted run 1, version 3 (9 Dec 2026) is shown beside it." Now the README's line, word for word. It is typed once, in `lib/published-report.ts` (`PUBLISHED_LINE`) |

Tests, changed first and seen failing: `tests/readme.test.ts`, `tests/readme-v3.test.ts`, `tests/numbers-true.test.ts`, `tests/how-it-works.test.tsx`, `tests/published-v3.test.tsx`, `tests/v3-block.ts`. Deliberate breaks, each failing a named test and then restored: "Latest counted run" put back in the README (3 tests); "hand-written" put back for the 125 questions (1); /how-it-works put back on the generated 10 Dec line (3).

## Left for the owner or the reviewer (not changed, because it was not in the approval)
Three lines still call the expected results hand-written, which is not true of the 75 questions Claude drafted:
1. README, "How it's measured": "The expected result for every test question was written by hand in evals/cases.json." Possible: "was set before testing, in evals/cases.json."
2. README, the file list: "the test questions and their hand-written expected results." Possible: "the test questions and their expected results."
3. /how-it-works, under the table: "The expected results were written by hand before testing." Possible: "The expected results were set before testing."
