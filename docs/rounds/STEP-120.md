# Step 120: repair (night of 27 Dec 2026)

Part 5 of the night plan. The findings are numbered in [STEP-117-issues.md](STEP-117-issues.md).

**Who judged:** the builder (an AI) and the tests. No real person.

## Pass bars (written before the repairs)

1. Every finding rated 4 or 3 is repaired, except 17 (no way to try without a code), which is Part 6 itself.
2. The findings rated 2 are repaired where the repair needs no new promise, no new data about a visitor and no change to the AI's instructions; each one left says why.
3. Every repair of behaviour has a test that was run before the repair and failed.
4. No approved wording changes, except where it has become untrue. Every new word for a visitor is in [../WORDS-1227.md](../WORDS-1227.md) as DRAFT.
5. The AI's instructions, the models and every pinned hash stay as they are. No AI call.
6. `npm run check` and `npm run e2e` end with exit code 0.

## Report

**Bars 1 to 6: met**, with three limits said below. `npm run check`: exit 0, 2,758 tests. `npm run e2e`: exit 0, 533 passed, 1 skipped (the jump measurement, which only Chromium reports). What happened to each finding is the last column of [STEP-117-issues.md](STEP-117-issues.md).

**Seen failing before the repair:** the new unit tests failed before the code existed; `e2e/repairs.e2e.ts` was run against the code of Step 116 in a throwaway copy, and 18 of its 19 tests failed. The one that passed (no key in the browser's files) was already true.

**Limits:**
- Findings 6, 7 and 9 are repaired for exact phrases. Other wordings go to the AI as before; what would need its instructions is in `private/PROPOSALS-1227.md`.
- Finding 8 is only partly repaired: the help centre has no step for a changed email address, and none was invented.
- Findings 18, 19, 20, 22 and 46 are left, and the tab title of finding 30.

**Test expectations changed** (only for finding 47, where the source itself changed): the words with "24 hours" in `tests/billing`, `landing`, `hero-wording`, `polish` and `e2e/billing`, `journey`, `landing`, `real-vs-demo` now say 48 hours. They were changed first and seen failing. `docs/overnight/step-101-cost-model.md` has the same one line changed. No other existing test was changed; three times an existing test showed a repair was wrong (inbox card count, keyboard order in the chat, a refund after a hacked account), and the repair was changed.

**Removed:** `app/favicon.ico`, the framework's own icon.

**Assumptions made:**
- A false statement about a real company is corrected at once, with DRAFT words, rather than left for approval.
- A reply is due 8 office hours after a message (the approved line says 1 business day); public holidays are not counted.
- A follow-up counts as part of an urgent matter for 30 minutes, unless it is about money, personal data or a complaint.
- 300 requests a minute and 20,000 bytes are the limits.
- The chat stops waiting after 45 s (the server stops after at most 30 s).
