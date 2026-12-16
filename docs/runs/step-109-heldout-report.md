# Version 3's first held-out run (16 Dec 2026)

All 10 questions came out right, with no wrong answers. 10 questions is a small set: this is a first sign, not proof.

## The questions

They were written by the reviewer (an AI), at the owner's request, after checking them against `evals/cases.json` for near-duplicates. The builder (Claude Code, the AI that wrote the code) has never seen them. They are kept outside the repo.

## The result

Chinmay, the owner, ran `npm run heldout -- --go` on 16 Dec 2026. These are its totals, as Chinmay reported them.

| | |
|---|---|
| File | heldout-v3.json |
| AI model | Claude Sonnet 5.5 |
| Questions | 10 |
| Right | 10 |
| Wrong answers | 0 |
| Handed over to a person | 3 (none unneeded) |
| Other misses | 0 |
| AI calls | 9 |
| Cost | $0.0596 (cap $1.00) |

"Right" is decided by code, with the same scoring as the published test runs (`verdict()` in `lib/eval-score.ts`). The 3 handovers count among the 10 right. An unneeded one would have counted as a miss.

## What it doesn't show

- **How often FirstLine is wrong.** No wrong answers in 10 does not mean none in 100. It is also one run, and the AI doesn't reply the same way every time.
- **What was asked.** The runner prints totals only, so this doesn't say what mix of questions it was, or whether any answer needed a two-sentence quote.
- **Whether the answers read well.** The runner shows and saves no replies, so they haven't been read or hand-scored for added details.
- **How it does with questions from outside the project.** The reviewer also helped plan version 3 and drafted many of the 125 test questions. These 10 are unseen by the builder, but they don't come from a customer or an independent person.
- **How it compares with the results table in the README.** That table is the earlier AI model, on different questions.

With the questions outside the repo and no report file saved, this result can't be re-checked from here.
