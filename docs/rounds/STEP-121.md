# Step 121: a guided try without a code (night of 27 Dec 2026)

Part 6 of the night plan. Finding 17: without the code, nothing could be tried.

## Pass bars (written before building)

1. A visitor without the code gets from the front door to `/try` in one press.
2. Twelve prepared questions of an invented customer, worded as in `evals/cases.json` (the thanks aside): C10, C03, C02, C98 (a follow-up, offered after C02), C91 (two in one), C106 (half answered), C37 (not sure), C29 (a refund), C112 (a hacked account), C81 (personal data), C118 (angry), and a thanks.
3. Each answer is the saved one of the test run with Claude Sonnet 5.5 of 15 Dec 2026 (`docs/step-93/compare-sonnet.json`), unchanged, and says so with its date. What code decided says "no AI".
4. The visitor can press Yes or No and pass the rest on; a handover arrives in the inbox with its reason; the bill changes only after a Yes. By hand: two Yes, one No and one pass after all twelve give €1.00, seven for the team and two unverified.
5. The guard stays closed: no request reaches the AI route, there is nowhere to type, nothing is stored, and the AI route still answers 401 without the code. A test proves each.
6. axe finds nothing on a computer and a phone, light and dark; no sideways scroll, also at 200% text.
7. With the code, everything is as before.

## What was not used

The saved file has no summary for the team, so the card shows the customer's words. The follow-up's answer was given in the run after "What does the Solo plan cost?"; here it follows "What does the Solo plan cost per year?".

## Report

**Bars 1 to 7: met.** `npm run check` and `npm run e2e` (561 passed, 1 skipped) ended with exit code 0. `tests/guided-try.test.ts` and `e2e/try.e2e.ts` hold bars 1 to 6; the older tests, unchanged, hold bar 7.

**Changed while building, after looking at it (the builder, an AI, from screenshots):**
- The stack of twelve buttons was so tall that a reply appeared out of view. On a computer the chat now has its own height with the questions in a short box under it; on a phone the chat grows like any chat and the page goes to the new question.
- The new door on the front page pushed the two older doors off a small phone's first screen (an older test caught it). It sits under them, with a second link where "The demo" lands.

**Limits:** the saved run kept no summary for the team, so a card shows the customer's words. The try has no help articles to open, so article titles are plain text. Every new word is DRAFT.
