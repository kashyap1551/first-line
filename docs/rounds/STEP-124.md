# Step 124: try it with your own articles (switched off)

27 December 2026. Built by the builder (an AI) from a plan written by the reviewer (an AI). The owner agreed to the feature, not to switching it on.

## Pass bars (written before the code)

| What | Bar |
|---|---|
| Off unless `OWN_ARTICLES_ENABLED` is exactly `true` | No menu link, the page answers 404, the answer route refuses the articles. Proved by tests on the built site |
| Three ways in | Paste, choose .txt/.md/.csv files, "Use an example" (a new invented company) |
| Limits | At most 20 articles, 40,000 characters in all, 4,000 in one article (longer ones are split). Said on the page before they are reached |
| What can't be used | Listed with the reason |
| What happens to the text | Kept in this browser tab only. A question takes with it only the articles picked for it. Nothing logged or saved on the server. Proved by a test that watches the network and by a test that watches the console |
| Same machinery | Same search, same instructions (same fingerprint), same quote check, handover and bill. The request to the AI is the same, character for character, as if the server held all the articles |
| Orders written inside articles | At least ten cases with saved answers |
| Access | Behind the access code, the route too |

## What happened

- All bars met in the tests. Unit tests: 140 new ones. Browser tests: 13 per browser engine in `e2e/own.e2e.ts`, on a second test server with the setting on.
- Complete checks: exit 0. Complete browser tests: 631 passed, 1 skipped (an old one), exit 0.
- Deliberate breaks, each caught by a named test: the off switch ignored; every article sent; the invented company's security steps kept.
- Found by the browser tests and fixed before the commit: switched off, `/own` answered 200 instead of 404; and the article links would have pointed into the demo page, which Next keeps mounted behind `/own`.
- One change to an older test: the list of scanned pages now includes `/own`, and the test also asks for its scan. Nothing it expected before was taken away.
- **Not solved, and not solvable without the owner:** the AI's instructions name Tallyfox, and the privacy page would become untrue with the setting on. Both proposals: `private/PROPOSALS-1228.md`. No real AI has answered from a visitor's articles.
