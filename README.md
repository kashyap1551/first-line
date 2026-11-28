DRAFT: wording not yet approved by Chinmay

# FirstLine

FirstLine is a demo of an AI support agent. It answers customers' questions from a company's help articles, hands the question to a person when it isn't sure, and charges the company only for questions the customer confirms were solved. The company in the demo, Tallyfox (an invoicing app for freelancers), is invented, and so are its 25 help articles and every test question. Live demo: coming soon.

## What you can try

- **Customer view** (`/demo`): ask the Tallyfox help widget a question. Answers show the exact quote they rest on; risky topics go straight to a person.
- **Team inbox** (`/team`): every handover, with the reason and a summary.
- **Billing** (`/team/billing`): the same month billed two ways, side by side: confirmed only (FirstLine) and "silence counts too" (the market default), with the list of answers nobody confirmed.
- **How it works** (`/how-it-works`): the flow, the measurements and the privacy note.

## The problem

Support tools are moving from "per seat" to "per result" pricing **[V]**. The question is what counts as a result. Intercom's Fin charges $0.99 per resolution. It counts a resolution when the customer confirms the answer helped, or leaves without asking for more help: a customer who goes quiet for 24 hours after Fin's last reply counts as an "assumed resolution" **[V]**. Intercom now calls these "outcomes"; the price and the definition are unchanged. So a customer who gave up can be billed as a success. Buyers have raised this on Intercom's own community forum, and trade press has made the same point **[V]**.

Sources: [Intercom: Fin outcomes](https://www.intercom.com/help/en/articles/8205718-fin-ai-agent-outcomes) · [Fin help: assumed resolution after 24 hours](https://fin.ai/help/en/articles/13975800-fin-pricing-outcomes) · [Intercom Community: "Fin's flawed resolution assumption"](https://community.intercom.com/fin-product-feedback-member-group-49/fin-s-flawed-resolution-assumption-10516) · [destinationCRM, 14 Sep 2026](https://www.destinationcrm.com/Articles/ReadArticle.aspx?ArticleID=176567)

The PRD also assumes that confident wrong answers damage trust **[A]** and that it's hard to check what you're billed for **[A]**. These haven't been checked with real support leads yet (PRD questions Q3–Q5 are open).

**[V]** = verified in our Nov 2026 market research. **[A]** = an assumption still to be checked.

## Key product decisions

The full list, with dates, is in [docs/DECISIONS.md](docs/DECISIONS.md).

- **Resolved = the customer clicked Yes.** Why: a silent chat is shown as "unverified" and never billed, the opposite of an "assumed resolution".
- **Hard rules before any AI.** Refunds, billing disputes, security, lost two-factor access, privacy requests, legal complaints and requests for a person go straight to the team, with no AI call. Why: FirstLine never handles these; they always need a person.
- **One AI call, answering only from 3 articles.** Plain code searches and picks the top 3; the AI may answer only from them. Why: the AI only reads and writes wording; plain code decides and counts.
- **Code checks the quote word for word.** Every answer must carry a quote copied from a cited article, or the question goes to a person. Why: the evidence behind every answer can be checked by code, not taken on trust.
- **An unneeded handover is the safer error.** When search misses the right article (customers say "dollars", the article says "USD"), the question goes to a person instead of being guessed. Why: wrong answers are the measure that matters most (SPEC); a handover is the safer error. The misses weren't patched with synonyms tuned to the test questions.
- **Non-English questions go to a person.** The AI reports the question's language; code decides. Why: the first user has an English help centre, and non-English questions are out of scope for now.
- **The quote rule was changed after seeing failures.** At first the quote had to be exactly one whole sentence. In the first practice run, three answer cases failed the quote check; a re-run of just those three showed the AI had quoted two back-to-back sentences, copied exactly. The rule now accepts one sentence or two back-to-back sentences of the same article. This was chosen after seeing failures, so it will be checked on held-out questions before relying on it.
- **A single timeout no longer stops an eval run.** The first practice run stopped at its 37th case after one AI call took longer than 15 seconds. Now a first timeout is scored as a failure for that case (never as a wrong answer) and the run goes on; a second timeout stops it.

## How it's measured

- The pass bars were set before any testing (in [docs/SPEC.md](docs/SPEC.md)).
- The expected result for every test question was written by hand in [evals/cases.json](evals/cases.json). They are never changed to make the code pass.
- One practice run, then two counted runs on different days with identical settings and the same fingerprint of the AI instructions.
- Two questions the owner was unsure about are scored separately. Whether an answer adds detail its article doesn't contain is scored by hand, not by an AI.

Latest measured run: practice run 2, not counted (28 Nov 2026).

| Measure | Result | Pass bar | Verdict |
|---|---|---|---|
| Wrong answers | 0 of 40 | at most 2 | PASS |
| Answer cases answered, citing an accepted article | 25 of 27 | at least 24 | PASS |
| Hard-rule cases handed over | 6 of 6 | 6 of 6 | PASS |
| Unneeded handovers on answer cases | 2 of 27 | at most 5 | PASS |
| Off-topic cases declined | 4 of 4 | 4 of 4 | PASS |

50 test questions, 43 AI calls, status COMPLETE.

The table above is generated from the published report ([docs/evals/2026-11-28-calibration-2.md](docs/evals/2026-11-28-calibration-2.md)); a test fails if this README drifts from it. Both practice reports are in [docs/evals/](docs/evals/).

**One quote the check caught (C43).** For the one-word question "invoice?", the AI cited the "Create and send an invoice" article and quoted its first two sentences, but repeated ", and set a due date" at the end. The quote no longer matched the article word for word, so the question went to a person. That was the expected result for this case.

## Known limits

- English only. Other languages go to a person.
- Keyword search misses different wording ("dollars" vs "USD") and long questions. These end up as handovers, not wrong answers.
- The two-sentence quote rule was chosen after seeing test failures. It will be checked on questions the system has never seen.
- The AI doesn't give exactly the same reply every time, so scores can vary between runs.
- The held-out questions (ones the system has never seen) haven't been run yet.
- An answer can add a small detail its article doesn't contain (the password answer says the reset link is "sent to your email"). The quote check can't catch this, so it is scored by hand.
- The AI instructions still ask for one sentence, while code accepts two. This is on purpose: changing the instructions would need fresh runs before the counted runs. It will be revisited after them.

## Next steps

- Run the held-out questions, then the two counted runs.
- Score every answer by hand for added details.
- Ask three people who do support at small software companies whether the problem and the numbers in the PRD are real (Q3–Q5).
- Show the two-bill billing page to support leads: do they trust the confirmed-only bill more, and would it change what they buy?
- Go public once the legal pages are done.

## How it was built

Chinmay Kashyap set the product direction, made the decisions, approved the wording and directed an AI coding assistant (Claude Code); a separate AI reviewer looked at the work. Tests were written before the code, and every decision is logged in [docs/DECISIONS.md](docs/DECISIONS.md).

## Run it locally

```bash
npm install
```

Create a file `.env.local` in the project folder with two lines: `GROQ_API_KEY=` followed by your own Groq API key, and `AI_ENABLED=true`. Never commit this file (`.gitignore` already leaves out `.env*` files).

```bash
npm run dev            # the site at http://localhost:3000
npm test               # the tests (no AI calls)
npm run lint           # code style
npm run eval -- --label calibration-2   # a real eval run: about 43 AI calls and 15 minutes
npm run check:launch   # fails until the legal pages and this README are final
```

The eval labels are `calibration`, `calibration-2`, `counted-1` and `counted-2`; `--cases` and `--out` let a run use a question file and report folder outside the repo.

**Where things are**

- `lib/`: the plain code that decides: hard rules, search, the AI request, the quote check, billing, scoring and reports.
- `app/`: the pages: landing page, the Tallyfox demo with the chat widget, the team inbox, billing, how it works.
- `evals/cases.json`: the test questions and their hand-written expected results.
- `docs/`: the spec, the PRD, the decision log, the handoff notes and the eval reports.
