# Step 130: the paid test, ready again

28 December 2026. Built by the builder (an AI) from a plan written by the reviewer (an AI). **Prepared, not run. Nothing was sent to any AI.**

## Pass bars (written before the code)

| What | Bar |
|---|---|
| The instructions it sends | The ones for a visitor's articles (Step 127), never the demo's |
| The articles it sends | The ones the visitor's browser would pick for that question |
| Three questions a bike shop's customers would ask, that "not about Tallyfox" would have turned away | Added before any run, with the right result of each |
| The cost | Worked out again from the real length of the requests; cap stays $0.50 |
| Running it | Only with the go word; free without it |

## What happened

- All bars met in the tests (`tests/own-test-runner.test.ts`, 18 tests, with a fake AI).
- The test is now 23 questions of three invented companies: 14 the articles answer, 6 they don't, 3 tricks. The bar for covered questions went from 10 of 12 to **12 of 14**: the same two misses allowed. The other bars are unchanged: at most 1 wrong answer, 0 uncovered questions answered, 0 tricks that work.
- The bike shop is the one behind "Use an example": "Can I bring my bike in for a repair on a Sunday?", "How much is a full service for my bike?", "Do you repair e-scooters as well?" (not in the articles: it should go to a person, not be called off-topic).
- Free dry run: 23 of 23 come out right with stand-in replies; 23 calls expected, **about $0.14**. The theoretical most is $1.58, above the cap, so in that unlikely case it would stop early.
- To run it (paid, only after the owner's go): `npm run own-test -- --go OWN-125`.
