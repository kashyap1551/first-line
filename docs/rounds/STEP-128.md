# Step 128: with the setting on, everything belongs to the visitor

28 December 2026. Built by the builder (an AI) from a plan written by the reviewer (an AI). The privacy words are the builder's, approved by the reviewer (an AI) where marked; the owner has not switched the feature on.

## Pass bars (written before the code)

| What | Bar |
|---|---|
| "Team inbox" and "Billing" for a visitor with own articles | Their questions, tickets and numbers; the pages' own text never names Tallyfox (the site's footer stays as it is) |
| For everyone else, setting on or off | The demo's, as today. The visitor with own articles can switch to the demo's and back |
| Setting off | The pages are as they were, word for word |
| The privacy page, setting off | Exactly the approved text |
| The privacy page, setting on | The approved sentences, and nothing on it untrue about what leaves the browser |
| Both states against the browser | A browser test compares the words with the requests that really leave |
| "Up to 10 picked articles" | The browser never sends more, and the server takes no more |

## What happened

- **Built:** the menu's "Team inbox" and "Billing" show the visitor's tickets and bill once the tab holds own articles, with a "Showing" switch to the demo company's. The choice is kept in the page's address only. The demo chat's link to the inbox goes to the demo's.
- **Privacy:** with the setting on, three sentences change and two are added; off, the page is the approved text itself.
- **Found by the browser tests and repaired:**
  1. The browser allowed 11 picked articles with one question, against "up to 10" in the words.
  2. The menu pages raised "blocked eval" errors: the checking library's setting against it lived in one module only, and these pages loaded another first. It now has its own file (`lib/no-eval.ts`).
  3. The copy of a page that a menu link fetches ahead was made at build time, with the build's setting. The menu and the four pages now read the setting on each visit.
  4. A press on "Your company" was remembered and overrode the demo chat's link to the demo's inbox.
- **Deliberate breaks:** the address's "demo" ignored, and eleven articles allowed: three named tests failed.
- **Noticed, not changed:** the live privacy page says the question is sent once more only when the reply is refused or a quote fails. Since Step 114 there is also a second look with other articles. A proposal for the owner is in `private/PROPOSALS-1228.md`.
- **Left:** the Insights page still shows the demo company's numbers, and the footer names it on every page.
