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
