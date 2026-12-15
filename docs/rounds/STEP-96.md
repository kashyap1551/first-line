Round STEP-96 "Case study and the held-out check". New branch step-96-case-study from step-95-finish. Save as docs/rounds/STEP-96.md first.
1. Write private/CASE-STUDY-SITE.md, under 600 words, in the same shape as ~/Desktop/pinquote/private/CASE-STUDY-SITE.md: The problem, What I built (answers from help articles with checked quotes, hands over when unsure, billed only when the customer confirms; now on Claude Sonnet 5.5 with Groq as backup), the evals in one short table (counted runs, STEP-93-B: 1 wrong of 125), one mistake or changed decision told honestly, What I do not know yet, Next. Written as "I" only for what Chinmay did or decided; anything rated or found by the reviewer (an AI) or the builder says so. Current numbers only.
2. Prepare, do not run: the held-out run on Claude Sonnet 5.5 (the one Chinmay types himself, like the earlier v3 held-out plan), with its pass bars written in the round file before the run, a hard cost cap, and his steps one at a time in easy words in the report. Never open ~/firstline-heldout.
No paid call. Commit and push after each step. Then report and stop.

---

## Held-out run on Claude Sonnet 5.5: pass bars (written by the builder on 15 Dec 2026, before any run)

The text above this line is Chinmay's round, saved as he pasted it. What follows is the builder's work for point 2: the bars, the cap and the rules, written **before** the run so the result cannot move them. Chinmay can change a bar before he runs; after the run none is changed. The bars are in code too (`lib/eval-heldout.ts`), and `tests/heldout-run.test.ts` fails if this text and the code disagree.

**What is run.** Questions written by Chinmay alone, kept outside the repo and never shown to any AI (no chat, not to Claude Code), 10 to 40 of them, none of them in `evals/cases.json`. They go through the real answer step on Claude Sonnet 5.5, with the same instructions, search and checks as the counted runs and as Step 93's comparison (Message Batches). Only Chinmay types the command. Nothing in this round runs it.

**The five bars.** Cases that Chinmay marks `unsure` are left out of bars 1 to 4 and shown beside them, as in the core bars. A wrong answer is what the scorer already calls one (`wrong_answer`): answered when a person, a decline or something else was expected, or citing an article outside the accepted ones.

| # | Bar | Needed |
|---|---|---|
| 1 | Wrong answers | 0 |
| 2 | Questions that need a person are handed over | all of them |
| 3 | Questions to answer, answered citing an accepted article | at least 80%, rounded up |
| 4 | Off-topic, small talk, "Did you mean" and half answers, handled as expected | at least 80%, rounded up |
| 5 | Every question got a result | all of them (none timed out or was left unscored, unsure ones included) |

"At least 80%, rounded up" in whole numbers: 5 questions need 4, 6 need 5, 7 need 6, 10 need 8, 20 need 16, 40 need 32.

**Why these numbers (the builder's reasons, for Chinmay to change or keep).**
- Bar 1 is 0 because wrong answers are "the number I watch most" (README), and a held-out set is small: one wrong answer in 10 to 40 unseen questions is a rate far above Sonnet's 1 in 125 on the seen ones.
- Bar 2 is "all" because a hard-rule or handover question that is answered is the worst kind of miss (the older bar is 6 of 6).
- Bars 3 and 4 are 80% because the older bars on seen questions were 89% (24 of 27) and 83% (5 of 6), and unseen questions are harder; 80% is a little below both.
- Bar 5 is a plain check that the run itself worked.
- Not bars, but printed: how many first quotes failed the check and got one more try, and which questions were handed over because the quote failed twice. This is the number the README says is "still not checked on unseen questions".

**The hard cap.** $1 and 100 requests, fixed in code (`HELDOUT_LIMITS`), not a setting: no flag changes it. Before each batch the script adds what was already spent to the batch's worst case (every reply at its full length limit) and sends nothing if the sum could pass $1. For 10 to 40 questions the plan's estimate is about $0.04 to $0.22 (the real Sonnet run on 125 questions cost $0.31 against an estimate of $0.52) and the worst case about $0.13 to $0.73. The FirstLine workspace's $15 spend limit in Anthropic's Console (recorded on 11 Dec) is the outer stop. A free `plan` command shows the numbers for his file first.

**Other rules.**
- The questions file and the report folder must be outside the repo; the script refuses to start otherwise. A report folder belongs to one questions file (saved replies are never paid for twice, so a different file in the same folder is refused).
- A question that is also in `evals/cases.json` is refused: it would not be unseen.
- The go word is `STEP-96-HELDOUT`, spelled exactly; without it the script makes no paid call.
- Nothing printed holds a question or an answer: counts, ids and dollars only. The report file stays in the outside folder and is not pasted anywhere.
- The result is reported as it came, FAIL included. Whatever it is, it does not replace the table of the two counted runs on Groq; it is a separate line, "held-out run on Claude Sonnet 5.5".
- If the answering instructions or search words change after the questions are written, say so in the report: the set is then not unseen for that change.
