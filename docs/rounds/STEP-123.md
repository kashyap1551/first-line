# Step 123: make it easy to show

## Pass bars
- README, its pictures, the handoff and "How it works" say what this version does.
- Every new number is traced to a test, a file or a run.
- Interview notes updated; morning page of at most 45 lines.

## What happened
- README: the guided try, the team's reply, the follow-up answer, two new limits, tonight's test counts, a picture description with the new button. One test that pins that description was updated with it (a wording change, not a way round a failure). One README sentence about the market ("moving to per-result pricing") had no source and was reworded to claim less.
- "How it works": a new section, DRAFT, with its expected text added to the test first.
- Pictures: the front door and the phone picture were redrawn (`npm run pictures`). The older step pictures that the script also redraws were put back.

## Numbers and where they come from
| Number | Source |
|---|---|
| 2,810 automated tests | `npm run check`, 27 Dec |
| 287 browser tests, 574 runs, 573 pass, 1 skipped | `npx playwright test --list` and `npm run e2e`, 27 Dec |
| 1 wrong answer of 125, 27 of 27, 6 of 6, different words 4 of 6 | `docs/step-93/comparison.md` |
| 12 prepared questions, run of 15 Dec | `lib/guided-try.ts`, `docs/step-93/compare-sonnet.json` |
| Fin's 48 hours | its pricing help page, linked in the README, read 27 Dec |
| 18.00 and 26.50 euros | `tests/readme-top.test.ts` |

## Not done
- Nothing was merged, so the live site shows none of tonight's work.

## Added after the morning page was first written
- The sixty first messages from the plan were not yet collected and read one by one. Done now: `docs/rounds/STEP-117-issues.md`, last section. 47 fine, 10 rated 1, 3 rated 2, left open.
- One browser test ("Forget the code") failed once with two 404 lines in the console, with no code change. Alone it passed 32 of 32, and the next complete run passed: 569, 1 skipped. My guess, not proven: a page preload still running while the code is deleted.
- After the second round of repairs (STEP-122) the README, How it works, the scorecard, the handoff, the interview notes and the morning page were brought up to date again.