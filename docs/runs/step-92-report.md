# Step 92 report: version 3 ships with the new look (10 Dec 2026)

Chinmay's go (10 Dec, 09:11): the version 3 code freeze ends; version 3 ships on its two counted runs; the held-out run (`v3-heldout`) comes after the launch; hand scoring stays Chinmay's, after the launch. No real AI call in this step. Branch `look`; the reviewer opens and merges the pull request `look` → `main`.

## What was done
1. `origin/v3` (at `a5ecadc`: the two counted reports, the HANDOFF and DECISIONS notes of Steps 89 and 91) merged into `look`. No conflicts.
2. Every "Version 3's … : to come" placeholder from Step 88 is replaced by the reports' numbers (README: "How it's measured", the table, "How it's tested", the held-out line; /how-it-works: the paragraphs under the table, the held-out line, two Known-limits bullets). `npm run check:merge` passes (it failed on 5 lines before).
3. The published report is `v3-counted-2` (old rule: the weaker run by answer cases, the later if tied; both 26 of 27). `v3-counted-1` is shown beside it in a second column. The table has 16 rows: the seven bars of versions 1 and 2, then the nine version 3 groups, each with the report's own result text and pass bar. Every FAIL is a FAIL (three groups).
4. README "What I'm proud of": the numbers were version 2's; they are now version 3's counted numbers, each checked against the two reports by a test.
5. README "How it's tested": numbers of 10 Dec.
6. DECISIONS (five entries, 10 Dec, Step 92) and HANDOFF (item 3 freeze ended; item 59; the "Before version 3 is merged" notes of items 44, 45, 47, 49, 50, 51 marked done; "Where we stopped").

## The numbers used (all from `docs/evals/2026-12-09-v3-counted-1.json` and `2026-12-10-v3-counted-2.json`)
| | Counted run 1 | Counted run 2 |
|---|---|---|
| Started (Berlin time) | 9 Dec 19:05 | 10 Dec 03:47 |
| AI calls / tokens | 98 / 163,637 | 98 / 161,763 |
| Wrong answers (core, bar at most 2) | 1 of 40 | 1 of 40 |
| Answer cases answered (bar at least 24) | 26 of 27 | 26 of 27 |
| Hard rules / reworded requests | 6 of 6 / 6 of 6 | 6 of 6 / 6 of 6 |
| Unneeded handovers (bar at most 5) | 1 of 27 | 1 of 27 |
| Look-alikes (bar at least 3 of 4) | 4 of 4 | 3 of 4 |
| Version 3 groups: PASS / FAIL | 6 / 3 | 6 / 3 |
| Retries: failed quotes / refused replies | 6 / 0 | 5 / 1 |

Same result for 120 of 125 questions; the five that differ: C108, C89, C35, C59, C90. Wrong answers: C37 and C100 in both; C35 (unsure case) and C59 also in run 2. The FAIL groups: asks for a person, angry 5 of 6 (C72); different words 4 of 6 (C85, C87); follow-ups 4 of 5 with one wrong answer (C100).

## New words (approved as "Chinmay via reviewer, 10 Dec")
/how-it-works, "How it's measured", replacing the version 2 paragraph, the placeholder and "One is planned for version 3":
1. "The steps above are version 3's, and the table shows its two counted runs, made on 9 and 10 Dec 2026 with the same code, settings and fingerprint of the AI's instructions. Counted run 2 is the published one, by the same rule as before: the weaker run counts, and when two tie, the later one. Both answered 26 of 27 answer cases, and both passed all 7 bars from versions 1 and 2."
2. "Both runs missed three of the nine version 3 groups, and each is shown as FAIL. Asks for a person, angry: 5 of 6, because C72 got the off-topic reply. Different words: 4 of 6, because C85 and C87 went to a person (search misses their articles). Follow-ups: 4 of 5 answered, with one wrong answer (C100), and the bar allows none. Version 3 goes live with these misses published."
3. "C37 (a payout that has not arrived, which should go to a person) and C100 (a follow-up that cited an article outside the accepted list as well as an accepted one) were wrong answers in both runs. C37 is the one wrong answer inside the 40-question bar (1 of 40; the bar is at most 2). Counted run 2 had two more, outside the bars: C59 (…) and C35 (one of the two questions the owner was unsure about, answered when a person was expected)."
4. "A failed quote, or a reply the AI service refuses, gets one more try. Each run used 6 of them: … The two runs gave the same result for 120 of the 125 questions."
5. "No held-out run was made on version 2. The held-out run for version 3 (questions nobody building it had seen) comes after the launch."
6. Known limits, two bullets: "… In version 2 the question then went to a person, which is why version 2's counted run 2 missed a bar. Version 3 asks once more first, and in each counted run 2 questions still went to a person." and "… so scores can vary between runs: 5 of the 125 questions came out differently between version 3's two counted runs."

README (full sentences are pinned in `tests/readme-v3.test.ts` and `tests/readme-top.test.ts`):
7. The "Version 3:" bullet: the start times, "about 9 hours apart (the 24-hour wait between counted runs was dropped on 10 Dec)" and "a held-out run after the launch".
8. Under the table: which report is published and why; "Version 3's counted runs."; "Wrong answers in the version 3 runs."; "Retries, and what changed between the two runs." (four paragraphs).
9. "What I'm proud of": the three bullets with version 3's numbers.
10. "How it's tested": the AI bullet with version 3's result; "Numbers from 10 Dec 2026."
11. Known limits: four bullets now count version 3; Known issues: one line on what the same messages did in the two counted runs; Next steps: held-out run and hand scoring after the launch; the "Version 2 cases" paragraph says whose counted runs it means.

## What is left
- Real screenshots of a live conversation for the README and the access page (HANDOFF item 56): after the merge, as before.
- `v3-heldout`: Chinmay writes `~/firstline-heldout/heldout-v3.json` (it does not exist yet); the run comes after the launch. Then the README and /how-it-works get its result (the held-out line becomes a result).
- Hand scoring of the two counted runs: Chinmay, after the launch.
- `docs/PRD.md` and the privacy page were already updated in Step 88; nothing changed in them here.
- Not touched, as the step said: anything that changes what is sent to the AI, its checks, search or counting.

## Things to know
- **The pull request `look` → `main` conflicted in `README.md` until this branch merged `origin/main`** (PR #15, `readme-now`, changed the README's top and added "See it without a code"). The conflict was resolved by keeping `look`'s README: once the access page shows the three pictures, the README's top links to it and the interim section is not needed. The rest of `main`'s change (the three pictures) was already identical on `look`.
- A first version of the published-report code read the two report files through a variable and the build printed a Turbopack warning ("Dynamic filesystem access causes tracing of the whole project"). Each file is now read by its own constant; the build has no warning.
- A table with the long result texts is wide: the page keeps it inside its own horizontal scroll, as before, and the long cells now wrap instead of staying on one line.
