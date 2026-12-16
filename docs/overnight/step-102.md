# STEP-102: every number true (16 Dec 2026, overnight branch `overnight-1216`)

Written for Chinmay. Written **before** any test, check or fix of the step. The report is at the end.

## What the owner asked for
Trace every number in the README, the PRD and `private/CASE-STUDY-SITE.md` to its source. Fix any that differ. Table in the report.

## How
1. List every number in the three files (counts, percentages, prices, dates, times, durations).
2. For each, find the source, in this order: the saved run reports and data files in the repo; the code; `evals/cases.json`; git history (for "on 10 Dec there were…"); the decision log (for events that happened outside the repo); the public web page (for numbers about other companies or the law).
3. A number that code or a saved file can produce gets a test that reads the source and compares it with the sentence. The tests are written and run **before** any fix.
4. A number that was stated for a past date is checked against that date: I run the code as it was then.
5. A number that differs is fixed with the smallest change. Sentences without a wrong number are not reworded.

## What "true" means here
- **True:** equal to its source (rounded the way the sentence says: "about 9 hours").
- **True on its date:** the sentence names a date and the number was right on that date.
- **Recorded, can't be re-run:** it happened outside the repo (a held-out run, a test of the live site). The source is the decision log or a saved report of the time. I never open `~/firstline-heldout`.
- **Assumption:** the document itself says it is a guess or a choice (Lena's 40 chats). Listed, not traced.

## Pass bars
1. Every number in the three files is in the report's table, with its source and one of the verdicts above, or "differed, fixed".
2. No number that differs from its source is left unfixed. If a fix would need new wording the owner must approve, it goes to `docs/MORNING.md` instead, with the proposed sentence.
3. `tests/numbers-true.test.ts` pins the numbers that can drift without anyone noticing (the ones no existing test already pins). A deliberately changed number makes a named test fail.
4. No expected result of an existing test is changed to make this pass. `evals/cases.json` and `evals/hand-scores/` are not touched.
5. `private/CASE-STUDY-SITE.md` stays local: any fix there is made on disk and never staged.
6. `npm run check` green; `npm run scan` green.

## Not in scope
Sentences that may be out of date but contain no wrong number. They are listed in the report for the owner and not rewritten.

## Report (written after the work)

**In short:** every number in the README and in the PRD matches its source. One number in the case study was wrong and is fixed.

### The one fix
`private/CASE-STUDY-SITE.md` (on your Mac only, not committed):

- **Before:** Sonnet cost about 0.7 US cents per question in a 23-request speed check.
- **After:** Sonnet cost about 0.7 US cents per question in a 10-question speed check.
- **Why:** 23 requests was the speed check for both models together (13 Haiku, 10 Sonnet). Sonnet's 0.7 cents is $0.0684 over its 10 questions (`docs/step-93/spend.json`).

If you have already pasted the case study somewhere (your website), that copy still says 23.

### README

| Number | Source | Verdict |
|---|---|---|
| Search picks 5 articles; up to 2 AI calls; one more try | `lib/search.ts`, `lib/answer.ts`; older tests | True |
| The last 2 turns of the chat | `lib/history.ts`; new test | True |
| "One or two words" gets Did you mean | `lib/clarify.ts`; new test | True |
| 25 help articles | `content/help-center.md`; new test | True |
| Drafts for five gaps | `docs/step-93/drafts.md`; new test | True |
| 3 pictures on the access page | `lib/site-copy.ts`; older test | True |
| $0.99 per resolution; 24 hours | Fin's pricing help page, read on 16 Dec (Step 99) | True (the page now calls it "$0.99 per outcome") |
| destinationCRM, 14 Sep 2026 | The article itself, read on 16 Dec: dated September 14, 2026 | True |
| Questions Q3 to Q5 are open | PRD section 4.4 | True |
| 13 synonyms added in version 3 | `lib/search.ts` against the code before version 3; new test | True |
| Six hard-rule topics | `lib/answer.ts`; new test | True |
| Version 1: runs started 29 Nov 23:19 and 30 Nov 05:04; both passed five bars | `docs/evals/2026-11-29-counted-1.json`, `2026-11-30-counted-2.json`; new tests | True |
| First practice run stopped at case 37, call over 15 seconds; 3 quote failures | `docs/evals/2026-11-28-calibration.json`, `lib/answer.ts`; new tests | True |
| Version 2: 60 questions, runs 6 Dec 00:56 and 7 Dec 05:12, about 28 hours apart | `docs/evals/2026-12-06-v2-counted-1.json`, `2026-12-07-v2-counted-2.json`; new tests | True |
| Version 2: run 1 passed 7 bars, run 2 missed one (23 of 27, bar 24) | Same files; new test | True |
| Version 2: C01, C10, C13 changed between runs; quote too long once, then twice | Same files; new tests | True |
| Version 3: runs 9 Dec 19:05 and 10 Dec 03:47, about 9 hours apart | `docs/evals/2026-12-09-v3-counted-1.json`, `2026-12-10-v3-counted-2.json`; older test | True |
| The 24-hour wait was dropped on 10 Dec | DECISIONS, 10 Dec, Step 91 | True |
| 125 questions, 65 added for version 3 (C61 to C125) | `evals/cases.json`; older test | True |
| 2 unsure questions scored separately | SPEC, the saved runs (40 + 2 = 42); new test | True (four more, among the hard cases, are also marked unsure and sit outside the bars) |
| The whole results table, 98 AI calls per run | The two version 3 reports; the table is generated from them, older tests | True |
| 1 wrong of 40; 26 of 27; 1 of 27; 6 of 6; 6 of 6; 3 of 9 groups missed | Same; older tests | True |
| 11 failed quotes: 7 answered, 4 to a person | Same; older test | True |
| 1 wrong of 42, then 2 of 42 | Same; older test | True |
| 120 of 125 the same between runs, 5 differ; 6 retries per run | Same; older tests | True |
| C37: money arrives 2 business days after the payment | Help article A12 | True |
| C51 to C60: 6 need a person, 4 only sound risky; 3 reworded before any run | `evals/cases.json`, DECISIONS 3 Dec (C57, C59, C60); new test | True |
| Versions 2 and 3: 6 of 6 reworded; look-alikes 4, 4, 4, 3 of 4 | The four saved runs; new test | True |
| C43's history across versions 1, 2 and the practice run | Five saved runs, incl. `2026-12-04-v2-practice-part2/`; new test | True |
| Held-out, version 1: 10 of 10, 29 Nov | HANDOFF, 29 Nov entry (the report itself is outside the repo) | Recorded, can't be re-run. I did not open the held-out folder |
| Every quote in that held-out run was one sentence | HANDOFF as of 30 Nov (commit `65471f2`), written from the report | Recorded, can't be re-run |
| 1,762 automated tests | I ran the code as it was on 10 Dec (commit `38271a5`): 1,762 | True on its date. There are more today |
| 91 browser tests, 182 runs | Listed the browser tests as they were on 10 Dec: 182 in two browsers | True on its date. There are more today |
| Accessibility scan of 16 screens | Counted in `e2e/a11y.e2e.ts` as it was on 10 Dec: 16 | True on its date |
| 1 medium and 5 low security findings | `docs/security-review.md`; new test | True |
| Up to about 30 seconds for a slow answer | Two tries of 15 seconds, `lib/answer.ts`; new test | True |
| 6 Dec review: 20 questions, 3 of 9 went to a person | DECISIONS, 7 Dec, "Outside review, 6 Dec" | Recorded, can't be re-run |
| 7 Dec: four messages sent again, once each | DECISIONS, 7 Dec, "Live check on version 2" | Recorded, can't be re-run |
| What version 3 does with those messages (9 Dec, and in the runs) | The code and the two version 3 runs; older tests | True |
| Access code of at least 16 characters | `lib/access.ts`; new test | True |
| Full eval run: about 100 calls, 169,000 tokens, 52 minutes | The eval runner's own estimate; new test. The two real runs took 98 calls, 162,000 to 164,000 tokens, 50 minutes | True |

### PRD

| Number | Source | Verdict |
|---|---|---|
| Lena's Monday: 9:00, 20 people, 40 chats, half repeats, 3 to 5 minutes | The PRD says these are guesses | Assumption |
| "Per result" pricing mainstream in 2025–26 | The PRD's own [V] label; the research notes are not in the repo | Recorded, can't be re-checked from the repo |
| $0.99 per resolution; 24 hours | Fin's pricing help page, read on 16 Dec | True |
| destinationCRM, 14 Sep 2026 | The article itself, read on 16 Dec | True |
| Ask 3 people; count questions in 2–3 help centres | Plans | Assumption (a choice) |
| Buyer: 5–50 employees, 1–3 support staff, 20–100 articles; answer in under a minute | Definition of the first user | Assumption (a choice) |
| EU AI Act duty applies from 2 Aug 2026 | Article 113 and Article 50 on the European Commission's AI Act Service Desk, read on 16 Dec | True |
| 25 articles; top 5; last 2 turns; one more try | Content and code; new and older tests | True |
| Decided 26, 27, 28, 30 Nov (Q1, Q2, Q6, Q7, Q8) | DECISIONS entries of those dates | True |
| Zero Data Retention on since 27 Nov (Groq) | DECISIONS, 27 Nov | Recorded |
| €0.50 per resolution | `lib/billing.ts`; new test | True |
| Q3 to Q5 "decide by 2 Dec" | A deadline | Assumption (a plan; the date has passed, see below) |
| C18 and C35 unsure | `evals/cases.json`, SPEC; new test | True |
| Draft v0.2, 26 Nov 2026 | The document's own date | True |

### Case study (`private/CASE-STUDY-SITE.md`)

| Number | Source | Verdict |
|---|---|---|
| $0.99; 24 hours | Fin's pricing help page, read on 16 Dec | True |
| 5 articles; one more try; one or two sentences | `lib/search.ts`, `lib/answer.ts`, `lib/quote.ts` | True |
| 125 questions; Claude drafted 75 of them | `evals/cases.json`; DECISIONS 3 Dec (10 questions) and 7 Dec (65 questions) | True |
| Groq runs of 9 and 10 Dec: 7 bars both times, 2 and 4 wrong of 125, 6 of 9 groups | The two version 3 reports | True |
| Sonnet 5.5, 15 Dec: $0.31, 7 bars, 1 wrong of 125, 8 of 9 groups, 4 of 6 on "different words" | `docs/step-93/compare-sonnet.json`; `spend.json` ($0.306) | True |
| Haiku 5.5: $0.02, 23 of 27 (24 needed), 4 wrong of 125 | `docs/step-93/compare-haiku.json`; `spend.json` ($0.020) | True |
| Sonnet's one wrong answer is C48, and what it said | `evals/cases.json` C48 and its row in `compare-sonnet.json` | True |
| Three answers failed in the first practice run | `docs/evals/2026-11-28-calibration.json` | True |
| 1 wrong in 125 is one run; Groq went from 2 to 4 in two days | The same three runs | True |
| Topic labels: 38 of 40 | `docs/step-93/topic-agreement.md` | True |
| 0.7 US cents a question | `docs/step-93/spend.json`: $0.0684 over 10 Sonnet questions | True |
| "in a 23-request speed check" | Same file: Sonnet's part was 10 questions | **Differed, fixed** |

### Pass bars

| # | Bar | Result |
|---|---|---|
| 1 | Every number is in the table with a source | Pass |
| 2 | No differing number left unfixed | Pass (one, fixed) |
| 3 | New tests pin what nothing pinned before; a changed number fails one | Pass: 23 tests in `tests/numbers-true.test.ts`. Three deliberate breaks (13 synonyms written as 12; a start time changed by an hour; the code remembering 3 turns) each failed a named test |
| 4 | No existing expected result changed; answer key and hand scores untouched | Pass |
| 5 | The case study stays local | Pass |
| 6 | `npm run check` and `npm run scan` green | Pass |

### Not numbers, but no longer true. For you to decide; I changed none of them
These are sentences you or the reviewer approved, so I did not reword them at night.

1. **README, "What is new":** "Claude as a second AI provider, switched off by default." Since 15 Dec Claude answers and Groq is the backup. Proposed: "**Claude Sonnet 5.5 writes the answers,** and Groq takes over if Claude doesn't reply."
2. **README, "Built with":** "`openai/gpt-oss-120b` through Groq". Proposed: "Claude Sonnet 5.5, with `openai/gpt-oss-120b` through Groq as the backup".
3. **README, above the results table:** "Latest measured run: counted run 2, version 3 (10 Dec 2026)". The Sonnet run of 15 Dec is newer. Proposed: "Latest counted run: …".
4. **PRD, Q7:** "/impressum and /privacy … are still placeholders; `npm run check:launch` fails until they are done." Both pages were finished on 1 Dec. Proposed: delete those two clauses.
5. **PRD, Q3 to Q5:** "decide by 2 Dec" has passed and they are still open. Proposed: a new date, or "after the launch".
6. **Case study, "Hands over when unsure":** it says privacy requests and the other topics go to the team "with no AI call". That is true only when the message uses the rule's words; "Please delete all my personal data." goes to the AI first. Proposed: "Messages that name a refund, security, lost two-factor access, privacy, a legal complaint or ask for a person go to the team with no AI call; the same requests in other words are caught after the AI has read them."
