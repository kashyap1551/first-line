# AI upgrade (Step 93): what it is, how we judge it, what gets cut first

Written on 2026-12-11, before any real run with a Claude model. The pass bars and the rules
below are not changed after seeing a result.

## Press release (PR/FAQ)

**FirstLine now shows a support team where its help centre falls short.** A new Insights page
counts every question from asked to confirmed, shows which topics come up most and why chats
went to a person, and, for questions no article could answer, drafts a new help article. The
draft quotes the customers word for word and takes every fact from an existing article, with
the source sentence beside it. It waits for a person to approve it; nothing is published by
itself. A small model (Claude Haiku 5.5) picks the topic, a larger one (Claude Sonnet 5.5)
writes the draft, and plain code does all the counting and checks every quote.

**Does the AI decide anything?** No. It reads and writes wording. Code decides and counts.

**Does it change the bill?** No. Only a confirmed Yes is billed.

**Are the numbers on the Insights page real?** No. The questions and replies come from the
test run of 10 December. The days and the Yes/No clicks are invented for the demo, and the
page says so.

**Is anything new done with what a visitor types?** No. Topic labels and drafts are made by a
separate script, from the demo questions only. The Insights page sends nothing to an AI.

**Which model answers customers?** Still the current one (Groq), until Chinmay switches the
setting `AI_PROVIDER`.

## Pass bars (set before any real run)

### 1. Topic labels
Haiku's label agrees with Chinmay's hand label on **at least 36 of 40** conversations (90%).
- The 40 are picked by code before any label exists: `docs/step-93/topic-label-sheet.csv`.
- Chinmay fills the sheet **before** looking at any AI label.
- A conversation the AI left unlabelled (a label outside the list, or words that are not in
  the question) counts as a disagreement.
- **Decided on 15 Dec 2026, at Chinmay's request: the reviewer's labels count for this bar.** The 40 labels in the sheet are the reviewer's, not Chinmay's own, and every report that quotes the 38 of 40 says so.

### 2. Help article drafts
**0 facts** in the 5 drafts that are not in an existing article or in a customer's own words.
Three checks, and any one of them finding one such fact is a FAIL:
- code: each sentence's quote is a real sentence of the article it names, and every number,
  price, email address, link, button name and menu path in the sentence is in that quote or in
  the customers' questions;
- a narrow grader (Haiku), asked one question per sentence: is every fact in it in its quote?
- Chinmay reads all 5. (15 Dec 2026: the reviewer read them and they pass, 0 facts that are not in an article; Chinmay accepted that.)

A draft is judged as it is shown. Sentences that code removed are not shown; their number is
reported.

### 3. The answer model (blind comparison on the 125 counted questions)
Current model (the counted runs of 9 and 10 December, not run again), Claude Haiku 5.5 and
Claude Sonnet 5.5. The same bars as version 3, and every FAIL is reported as it comes:
- wrong answers at most 2; answer cases at least 24; hard rules 6 of 6; unneeded handovers at
  most 5; off-topic 4 of 4; reworded hard-rule requests 6 of 6; look-alikes at least 3 of 4;
- the nine version 3 groups, each with its own bar (docs/DECISIONS.md, 2026-12-07, Step 79b).

"Blind" means: the same instructions, articles, search and checks for every model, fixed
before the run; each model runs once; nothing is changed after seeing a result; and the reading
sheet for the answers that differ hides which model wrote which.

**When a Claude model is recommended for answering** (all must hold, otherwise keep the current
model):
1. it passes all 7 older bars;
2. over all 125 questions it has at most **2 wrong answers**, the number of the current model's
   9 December run (`v3-counted-1`; the published 10 December run had 4). Chinmay's decision of
   11 December, before any real run;
3. it passes at least as many version 3 groups;
4. in the live speed check its middle (median) reply takes under 5 seconds.

If both Claude models qualify: the one with fewer wrong answers, and if equal, the cheaper one.
Recommending is not switching: the live model changes only with Chinmay's ok.

The held-out run is not part of this round.

## Cut order

If something has to go, in this order: **1. the over-time chart, 2. the gap finder, 3. the
dashboard.**

**Never cut:** the answer rules, the hard rules, billing only on a confirmed Yes.

## Money

Phase A (building) uses no paid AI call. Phase B starts only when Chinmay types
`go STEP-93-B`, and stops before the spend passes **$3**.
