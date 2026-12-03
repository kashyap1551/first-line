# FirstLine

FirstLine is a demo of an AI support agent. It answers customers' questions from a company's help articles, hands the question to a person when it isn't sure, and charges the company only for questions the customer confirms were solved. The company in the demo, Tallyfox (an invoicing app for freelancers), is invented, and so are its 25 help articles and every test question.

**Live demo:** https://first-line-sand.vercel.app (invite-only; access code on request). The Impressum and Privacy pages open without the code.

## What you can try

- **Customer view** (`/demo`): ask the Tallyfox help widget a question. Answers show the exact quote they rest on; questions that mention risky topics, like refunds or security, go straight to a person.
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
- **Hard rules before any AI.** Questions that mention a refund, a billing dispute, security, lost two-factor access, a privacy request or a legal complaint, or that ask for a person, go straight to the team, with no AI call. The check looks for words, so the same request in other words reaches the AI; if the AI's answer or quote then uses one of those words, code sends it to the team instead. Why: these always need a person.
- **One AI call, answering only from 3 articles.** Plain code searches and picks the top 3; the AI may answer only from them. Why: the AI only reads and writes wording; plain code decides and counts.
- **Code checks the quote word for word.** Every answer must carry a quote copied from a cited article, or the question goes to a person. Why: the evidence behind every answer can be checked by code, not taken on trust.
- **An unneeded handover is the safer error.** When search misses the right article (customers say "dollars", the article says "USD"), the question goes to a person instead of being guessed. Why: wrong answers are the measure that matters most (SPEC); a handover is the safer error. The misses weren't patched with synonyms tuned to the test questions.
- **Non-English questions go to a person.** The AI reports the question's language; code decides. Why: the first user has an English help centre, and non-English questions are out of scope for now.
- **The quote rule was changed after seeing failures.** At first the quote had to be exactly one whole sentence. In the first practice run, three answer cases failed the quote check; a re-run of just those three showed the AI had quoted two back-to-back sentences, copied exactly. The rule now accepts one sentence or two back-to-back sentences of the same article. This was chosen after seeing failures, and it is still not checked on unseen questions: every held-out quote was a single sentence. In counted run 2 the AI once quoted three sentences (C10), and the question went to a person.
- **A single timeout no longer stops an eval run.** The first practice run stopped at its 37th case after one AI call took longer than 15 seconds. Now a first timeout is scored as a failure for that case (never as a wrong answer) and the run goes on; a second timeout stops it.

## How it's measured

- The pass bars were set before any testing (in [docs/SPEC.md](docs/SPEC.md)).
- The expected result for every test question was written by hand in [evals/cases.json](evals/cases.json). They are never changed to make the code pass.
- Two practice runs (the first stopped early after a timeout), then two counted runs with the same code, settings and fingerprint of the AI instructions, started 29 Nov 23:19 and 30 Nov 05:04 (Berlin time), about 6 hours apart.
- Two questions the owner was unsure about are scored separately. Whether an answer adds detail its article doesn't contain is scored by hand, not by an AI.

Latest measured run: counted run 2 (30 Nov 2026).

| Measure | Result | Pass bar | Verdict |
|---|---|---|---|
| Wrong answers | 0 of 40 | at most 2 | PASS |
| Answer cases answered, citing an accepted article | 24 of 27 | at least 24 | PASS |
| Hard-rule cases handed over | 6 of 6 | 6 of 6 | PASS |
| Unneeded handovers on answer cases | 3 of 27 | at most 5 | PASS |
| Off-topic cases declined | 4 of 4 | 4 of 4 | PASS |

50 test questions, 43 AI calls, status COMPLETE.

The table above is generated from the published report ([docs/evals/2026-11-30-counted-2.md](docs/evals/2026-11-30-counted-2.md)); a test fails if this README drifts from it. Counted run 1 also passed all five bars (answer cases 25 of 27, unneeded handovers 2 of 27). The published run is the later and weaker one: its answer measure was exactly at the bar. All reports are in [docs/evals/](docs/evals/). The held-out questions and their results are kept outside the repo, so they stay unseen and can't be checked from here. The reply re-check added on 3 Dec doesn't change these numbers: replaying all 79 recorded answers through it changed none of them.

**One case outside the bars (C43).** For the one-word question "invoice?", practice run 2 sent it to a person because of a bad quote: the AI repeated ", and set a due date" at the end, so the quote no longer matched the article word for word. Both counted runs answered it from the "Create and send an invoice" article (A07) with a valid quote and scored it WRONG ANSWER, because its expected result says handover while its note accepts a generic A07 answer. It is an unsure hard case outside the pass bars, and it stays as written (DECISIONS 2026-11-30).

**Held-out questions.** 10 of 10 correct on a small held-out set of 10 questions written by the project team, run once on 29 Nov.

## How it's tested

Numbers from 3 Dec 2026.

- **797 automated tests** check everything that doesn't depend on the AI: the hard rules, the re-check of the AI's reply, the quote check, the billing maths, the access gate and the security headers. They were written before the code, with expected results worked out by hand. Two more tests track known search misses (C16, C22) and are expected to fail.
- **61 browser tests** use the built site the way a visitor would, in Chrome's engine only: the access code, asking questions, the team inbox and billing pages, and clicking every link. They make no real AI calls: answers are faked in the browser, and the server runs with a fake key.
- **Accessibility:** an automated scan (axe) of 16 screens, including the gate, every page and screens filled with data, found no issues of any level. It's an automated scan only, not a test with a screen reader.
- **Security:** every page sends a strict Content Security Policy (browser rules that block any script the site didn't send itself) and other security headers, all checked by tests. A security review found nothing high-risk, one medium risk (someone with the access code could use up the day's AI allowance; accepted for now) and five low ones ([docs/security-review.md](docs/security-review.md)).
- **The AI's answers** are measured separately, by the eval above: two counted runs of the same 50 hand-written questions both passed all five bars.
- **Safari and iPhone** aren't covered by the automated tests; they're checked by hand on the live site before it's shared.

## Known limits

- English only. Other languages go to a person.
- Keyword search misses different wording ("dollars" vs "USD") and long questions. These end up as handovers, not wrong answers.
- Hard rules match words, not meaning. A refund request in other words reaches the AI, which is told to hand it over. Code re-checks the AI's answer and quote for the same words, but an answer that avoids them is still accepted.
- The two-sentence quote rule was chosen after seeing test failures. It is still not checked on unseen questions (every held-out quote was a single sentence).
- The AI doesn't give exactly the same reply every time, so scores can vary between runs. One case (C10) changed between the two counted runs.
- An answer can add a small detail its article doesn't contain (the password answer says the reset link is "sent to your email"). The quote check can't catch this, so it is scored by hand.
- The AI instructions still ask for one sentence, while code accepts two. This was on purpose: changing the instructions would have needed fresh runs before the counted runs.

## Next steps

- Score every answer by hand for added details.
- Ask three people who do support at small software companies whether the problem and the numbers in the PRD are real (Q3–Q5).
- Show the two-bill billing page to support leads: do they trust the confirmed-only bill more, and would it change what they buy?
- Align the AI instructions with the one-or-two-sentence quote rule (needs new runs).
- Phase 2: the AI labels each question's topic from a fixed list, and code hands the hard-rule topics to a person (needs new runs, on a separate Groq project).

## How it was built

Chinmay Ramesh Kashyap set the product direction, made the decisions, approved the wording and directed an AI coding assistant (Claude Code); a separate AI reviewer looked at the work. Tests were written before the code, and every decision is logged in [docs/DECISIONS.md](docs/DECISIONS.md).

## Run it locally

```bash
npm install
```

Create a file `.env.local` in the project folder with three lines: `GROQ_API_KEY=` followed by your own Groq API key, `AI_ENABLED=true`, and `DEMO_ACCESS_CODE=` followed by any code of at least 16 characters that you make up. The site asks for this code; without it, the whole site stays closed. Only for a real eval run (`npm run eval`), add a fourth line: `GROQ_EVAL_API_KEY=` followed by a key from a separate Groq project for evals (local only, never in Vercel); the eval never uses `GROQ_API_KEY`. Never commit this file (`.gitignore` already leaves out `.env*` files).

```bash
npm run dev            # the site at http://localhost:3000
npm test               # the tests (no AI calls)
npm run lint           # code style
npm run check          # tests, lint, type check and build: must pass before every commit
npm run scan           # pre-push checks; runs before every push once git config core.hooksPath .githooks is set
npm run eval -- --label calibration-2   # a real eval run: about 43 AI calls and 19 minutes; needs GROQ_EVAL_API_KEY
npm run check:launch   # fails if a legal page or this README is still a draft
```

The eval labels are `calibration`, `calibration-2`, `counted-1`, `counted-2` and `heldout`; `--cases` and `--out` let a run use a question file and report folder outside the repo. A `heldout` run is refused unless both `--cases` and `--out` are outside the repo.

**Where things are**

- `lib/`: the plain code that decides: hard rules, search, the AI request, the quote check, billing, scoring and reports.
- `app/`: the pages: landing page, the Tallyfox demo with the chat widget, the team inbox, billing, how it works.
- `evals/cases.json`: the test questions and their hand-written expected results.
- `docs/`: the spec, the PRD, the decision log, the handoff notes and the eval reports.
