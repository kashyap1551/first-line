# Step 127: instructions for a visitor's own articles

28 December 2026. Built by the builder (an AI) from a plan written by the reviewer (an AI) while the owner slept. The reviewer said yes to the builder's six swaps (`private/PROPOSALS-1228.md`, 1). The owner has not switched the feature on.

## Pass bars (written before the code)

| What | Bar |
|---|---|
| A second text, only for a visitor's articles | Today's with exactly the six swaps; five lines differ, each written out in a test |
| Its own pinned fingerprint | A test fails on any change to it; a line in `docs/DECISIONS.md` |
| The demo's request | The same as before, byte for byte, to Groq and to Claude |
| "Tallyfox" | Never in a request about own articles: instructions, articles, earlier turns, reply shape |
| Orders written inside articles | The rules against obeying them still stand in the new text |

## What happened

- All bars met in the tests (`tests/own-articles-instructions.test.ts`, 13 tests).
- One older test changed its expectation on purpose, because the decision changed: with a visitor's articles the server no longer sends the demo's instructions (`tests/own-articles-route.test.ts`).
- Deliberate breaks, each caught by name: the route not passing the new text; one of the six swaps left out.
- The words are the builder's and approved by the reviewer (an AI). **No real AI has seen them**, so nobody knows yet whether it calls fewer good questions off-topic. That is what the paid test is for.
