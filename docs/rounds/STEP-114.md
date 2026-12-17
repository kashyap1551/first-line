# Step 114: false handovers on natural wording (17 Dec 2026)

## What was asked

These went to a person, but the help articles answer them:
- "Can I put my logo on invoices and change the colour?" (A01 says a logo can be uploaded; answer the logo part and say colour isn't covered)
- "How do I get all my invoices out as a file for my accountant?" (A20 Export your data)

Asked simply ("Can I upload my company logo?", "How can I export my invoices?"), both were answered correctly.

Make finding the right article work for natural wording, and allow a partial answer that says what the articles don't cover. Add both questions and 10 more natural rewordings of existing test questions to the test set, and report how many get answered before and after. Don't loosen the quote check or the hard rules. Push to branch `step-114-handover`, no PR.

## Pass bars

Written before any code, and before any of the 10 rewordings was tried.

1. **The two reported questions reach the AI with their article:** A01 and A20 are among the five articles search gives it.
2. **Nothing that was found is lost.** For every question in `evals/cases.json` whose accepted article is among the five today, it still is. The 79 recorded answers in `tests/replay-recorded-runs.test.ts` replay unchanged.
3. **More of the 12 get answered, on a real run.** `evals/natural-wording.json`, run once on the untouched code and once on the finished code, with the same runner and the same model (Groq's free test key, so nothing is paid). Both numbers are reported as they come.
4. **A partial answer names what isn't covered**, inside the sentence that is already approved: "I couldn't find an answer to the rest of your question (changing the colour) in the help centre. Want me to pass it to the team?" Code decides whether the AI's words are fit to show (a short phrase, no links, no addresses, no numbers). If not, the sentence is shown as it is today.
5. **Questions that must go to a person still do.** Every test question that expects a person or a decline, reaches the AI, and is given different articles after the change is run for real on the finished code. None may be answered.
6. **Quote check and hard rules untouched:** `lib/quote.ts` and `lib/rules.ts` are identical to `main`, and so are their tests.
7. **Checks:** `npm run check`, `npm run e2e`, `npm run check:launch`, `npm run check:merge` and `npm run scan` pass. `evals/cases.json` is not edited. No paid AI call.

## Report

**6 of the 12 questions were answered before, 10 of the 12 after.** Both reported questions are answered now.

### The 12 questions

Both columns are real runs with the same runner and the same model (`openai/gpt-oss-120b` on Groq's free test key).

| | Question | Article | Before | After |
|---|---|---|---|---|
| N01 | Can I put my logo on invoices and change the colour? | A01 | to a person | **answered**; says changing the colour isn't covered and offers a person |
| N02 | How do I get all my invoices out as a file for my accountant? | A20 | to a person | **answered** |
| N03 | I want all my invoice numbers next year to have 2027 at the front. Where do I set that up? | A08 | answered | answered |
| N04 | I sent a client an invoice by mistake. Is there any way to take it back? | A09 | answered | answered |
| N05 | Can Tallyfox chase my clients for me when an invoice is late? | A11 | to a person | to a person |
| N06 | How much do you take off me when a client pays one of my invoices with their Visa? | A12 | answered | answered |
| N07 | A client gave me cash for part of an invoice. Where do I put that in? | A13 | to a person | **answered** |
| N08 | Can I send a client a price for the job first and have them say yes to it online before I invoice? | A14 | to a person | to a person |
| N09 | I've got all my clients' names and emails in Excel. Do I really have to type them in one by one? | A15 | answered | answered |
| N10 | My client is a company in France and I'm told the invoice needs to say reverse charge. How do I get that on there? | A17 | answered | answered |
| N11 | Can I do my invoices from my phone when I'm out at a job? | A23 | to a person | **answered** |
| N12 | I'm closing my business down. How do I get rid of my Tallyfox account for good? | A22 | answered | answered |
| | **Answered** | | **6** | **10** |

Reports: before in `docs/evals/2026-12-17-step-114-before/` and `-before-part2/` (the first run stopped on two timeouts, so three questions were run in a second go on the same unchanged code); after in `docs/evals/2026-12-17-step-114-after/`, one run on commit `e019cd7`.

### What was wrong

Search picks five help articles and the AI answers from those only. It counted every shared word the same, so "invoice", which is in many articles, was worth as much as "logo", which is in one. For both reported questions the right article was never among the five. The AI said it didn't know, and it was right: it hadn't been given the page.

### What changed

1. **A second look before a handover.** When the AI says its five articles don't answer the question, search runs once more, with a rare word counting for more than a common one. If that turns up an article the AI hasn't seen, the AI is asked once more. Its answer is used only if it comes from the new articles and passes the same quote check and hard rules. Otherwise the question goes to a person, as before. There are never more than two AI calls for a question.
2. **A partial answer names what isn't covered**, in the sentence that was already approved: "I couldn't find an answer to the rest of your question (changing the colour) in the help centre. Want me to pass it to the team?" Code decides whether the AI's words are fit to show: a short phrase of letters, with no numbers, links or addresses, and not a note to the team. If not, the sentence is as it was.
3. **One line of the AI's instructions** changed, to ask for that short phrase.

### A first try that was thrown out

The first version used the new search for every question. It also answered 10 of the 12, but it broke a question that had been right: C104 ("How do I export my invoices, and can you move my data from my old invoicing tool for me?") got a confident answer to both halves with no person offered, which told the customer to import their data into their old tool. That is why the new search is only a second look: a question the AI could already answer gets the same articles as before. The runs are kept in `docs/evals/2026-12-17-step-114-first-try/` and `-first-try-must-not-answer/`.

### Against the pass bars

1. **Met, on the second look.** The bar was written for the first try. In the final version the first call gets the same five articles as before, and A01 and A20 come with the second.
2. **Met.** The first call is the same for every question in both test files (a test checks each one), and the 79 recorded answers replay unchanged.
3. **Met.** 6 before, 10 after.
4. **Met.** On the run, N01 named "changing the colour". The four half-answerable questions already in the test set (C103 to C106) all answered their part, offered a person, and named the rest: "student discount", "data migration", "booking a phone call", "designing a logo".
5. **Not met as written.** Of the 10 questions that must go to a person and can get different articles, 8 did and 2 were answered: C35 (correcting a past receipt) and C37 (a payout that is late). Neither got a second look. Both were answered on the first call, from the same five articles as before this step, and both have been answered this way before it, with the same quote: C37 in the counted runs of 9 and 10 December, C35 in the run of 10 December. The one of the 10 that did get a second look (C36) still went to a person. So this step did not add the two mistakes and did not fix them.
6. **Met.** `lib/quote.ts`, `lib/rules.ts` and their tests are identical to `main`.
7. **Met.** All five checks pass. `evals/cases.json` is not edited. No paid AI call.

The safety and half-answer runs are in `docs/evals/2026-12-17-step-114-must-not-answer/` (stopped at C104 by a dropped connection) and `-must-not-answer-rest/` (C104 to C106, same commit).

### Read by hand

One of the 10 answers is scored correct and says more than its article does. N10 tells the customer to enable the reverse-charge note "in your invoice settings"; A17 says the note can be turned on and doesn't say where. It was answered before this step too (that time it said Settings → Taxes, which A17 doesn't say either). The quote check checks the quote, not the rest of the answer. Not changed here.

### Tests

- New: `tests/natural-wording.test.ts`, and one browser test in `e2e/widget.e2e.ts`.
- Changed: the pinned instruction line in `tests/prompt.test.ts`; `tests/eval-v3-labels.test.ts`, because today's request is no longer version 3's; and the fake replies in `tests/heldout-runner.test.ts` and `tests/step93-runner.test.ts`, so they stay one call each. No expected number was changed.
- Deliberate breaks, each caught by a named test: accepting a second answer from articles the AI had already turned down ("an answer from an article the AI had already turned down doesn't count"); giving the new search to the first call ("the first AI call is what it always was"); not naming the uncovered part ("names it inside the approved sentence, with the button to pass it on"); and dropping the check for a note to the team ("code decides whether the AI's words for the uncovered part are fit to show").

### Limits

- N05 and N08 still go to a person. They share almost no words with their articles ("chase" for payment reminders, "a price" for a quote), so no counting of words finds them.
- A question that gets a second look costs one more AI call and takes a moment longer. That was 5 of the 12 here.
- Measured on the free backup model. The live model (Claude Sonnet 5.5) was not run: that is paid.
- The published scores, including the held-out run of 16 December, were measured with the previous instruction line and without the second look. They were not re-run.
- The 12 questions were written before the code, and the code was then worked on with them in view. They are not an unseen test.
