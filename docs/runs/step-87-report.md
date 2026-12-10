# Step 87 report: a real design, a public preview, and a README like the other portfolio repos

Branch `look`, made from the tip of `v3` (`6dcd035`) in its own folder (`../first-line-look`), so `v3` stayed checked out and untouched. 9 Dec 2026. No real AI call was made. The request fingerprint is unchanged (`8cb888a6…41a8`, pinned by `tests/request.test.ts`, which still passes). Nothing under `lib/` that touches what is sent to the AI, its checks, search or counting was changed.

## What changed

**The look** (CSS variables in `app/globals.css`, mapped to Tailwind so every page uses the same colours)
- The eight colours from the step's table, light and dark. Apps follow the visitor's light/dark setting; the home page and the access page are always dark (a `theme-dark` wrapper).
- Instrument Sans for everything, Geist Mono only for article ids, prices and counts. Sentence case everywhere.
- Home: soft green glow, glass card, fade at the bottom of the hero, two columns on a wide window. Left: the approved headline and lines, "Try the demo" (accent fill, dark text) and the two links. Right: the hero card, a recorded conversation in the chat widget's style, with the receipt line and the small source line under it. The one motion (the Yes press, then the receipt line, 600 ms, once) is pure CSS and does not run with reduced motion.
- Apps (`/demo`, `/team`, `/team/billing`, `/how-it-works`, plus `/impressum` and `/privacy`): calm, same tokens and font, cards with a 10 px corner and a soft shadow in light mode only. The chat: the customer on the right in the surface colour, FirstLine on the left, quotes with an accent left border and the article id in mono. Handover cards in the team inbox have an indigo dot. Billing: the FirstLine column is outlined in the accent.
- A small dot and label on every answered or handed-over reply (and on each item of the billing page's unverified list): accent = Confirmed, amber = Unverified, indigo = Handed to the team. One shared piece (`app/components/status.tsx`) draws the three colours, and a test checks that no other file uses the indigo or amber tokens, apart from the amber line about chats nobody confirmed.

**The public preview.** The access page keeps the code box (in a glass card). Under it, "No code? Here is what it does": three pictures, each opening full size in a new tab, a caption each, then "Ask for the code: chinmay@chinmaykashyap.com" (mailto). `proxy.ts` now lets `/preview/…` through without the code (nothing else new is let through).

**The pictures.** `npm run pictures` (new, `playwright.pictures.config.ts` and `e2e/take.pictures.ts`) builds the site and starts it exactly as the E2E suite does (invented code, fake key), and takes the pictures in a real browser. The AI is replaced in the browser by replies copied from the committed report `docs/evals/2026-12-08-v3-practice-3` (a v3 practice run, not counted), word for word (`e2e/recorded-replies.ts`; a test compares them to the report). One question (the refund) is a hard rule, so the site's own code answers it and no AI is involved; any other question without a recorded reply stops the run. Files: `public/preview/` and `docs/pictures/` (the same three JPEGs: demo 108,105 bytes, team inbox 77,936, billing 81,051, each 1280 by 800, all under 150 KB) and `docs/pictures/look/before/` and `docs/pictures/look/after/` (12 each: the access page and home page at 1280×800 and 390×844; `/demo`, `/team`, `/team/billing`, `/how-it-works` in light and dark).

**The README.** The top is now in the shape of Pinquote's: title, the approved sentence, the two links, the picture and the alt text, "Tallyfox and every question are invented.", How it works (6 bullets), What I'm proud of (3 bullets), Built with; then a line; then everything that was there before, unchanged (only the duplicate `# FirstLine` heading is gone). The numbers in "What I'm proud of" are checked against the committed counted reports by `tests/readme-top.test.ts`.

## The new words (all approved as "Chinmay via reviewer, 9 Dec")

Access page
- "No code? Here is what it does"
- "The demo: a question answered, with its quote and the customer's Yes."
- "The team inbox: questions handed over, each with its reason."
- "Billing: the same month billed two ways, side by side."
- The three picture descriptions (alt texts), in `lib/site-copy.ts` (`PREVIEW`).
- "Ask for the code:" and the address `chinmay@chinmaykashyap.com`.

Home hero card
- "Example conversation" (the card's name for screen readers)
- "Billed: 1 confirmed answer · Not billed: 0 unverified"
- "A real reply from a test run, 8 Dec 2026"

Labels on replies and in the billing list
- "Confirmed", "Unverified", "Handed to the team"

An approved wording that was changed
- The title of `/how-it-works`: "HOW FIRSTLINE WORKS" became "How FirstLine works", because the step says "sentence case everywhere, no all-caps labels". The pinned test (`tests/how-it-works.test.tsx`) and the navigation E2E test were changed to match; **this is the one place an already-approved line changed, so Chinmay can say no and it goes back in one line.** The team inbox's all-caps style labels ("Customer's question", "Summary") are now plain sentence case in the style; their words did not change.

README (new)
- The six "How it works" bullets, the three "What I'm proud of" bullets, the "Built with" line, the alt text of the picture, "Tallyfox and every question are invented." and the links line ("Live demo (invite-only)", "See it without a code").

## Things I decided that the step did not spell out

- **Two colours that are not in the table:** `--on-accent` (text on a filled accent button: dark in dark mode, white in light mode) and `--danger` (errors, the "Urgent" badge, the wrong-code message). Without them the accent or amber would have had to mean something else. Both have their ratios in the contrast test.
- **The team-inbox picture shows the reason and the question, not a summary.** The reports do not keep the AI's handover summary, so I could not show a real one. The "AI was unsure" handover in the pictures (C85) uses the question as its summary, which is what the code itself does when the AI gives none. The caption says "each with its reason", not "with a summary".
- **The access page shows a mailto address**, while the Impressum decision (30 Nov, "d") says the legal pages carry no email. The legal pages are untouched and their test still passes; the address is only on the access page, as the step says.
- **JPEG, not WebP:** Playwright makes JPEG directly, so no new tool was added (the step allowed either).
- `HANDOFF.md` and `DECISIONS.md` were not edited on `look`, so they cannot clash with the notes `v3` still gets for the counted runs.

## Tests

- Written first (they failed before the build): `tests/design-tokens.test.ts` (colours, the contrast ratios worked out beforehand with the WCAG formula and checked for all 26 text pairs, fonts, no starter palette, one meaning per colour, sentence case, motion only inside `prefers-reduced-motion: no-preference`), `tests/home-hero.test.tsx`, `tests/preview.test.tsx` (the section, the pictures exist and are under 150 KB and identical in both folders, the gate lets `/preview/` through), `tests/status-label.test.ts`, `tests/recorded-replies.test.ts`, `tests/readme-top.test.ts`, and `e2e/look.e2e.ts` (the preview without the code in both browsers, no request to the AI or outside the site, always-dark pages, the font, the motion, the labels, and axe with no finding of any level on every page in a light and a dark browser).
- One existing test needed a change that is not an expected result: `tests/access-gate.test.tsx` compared the whole text of the gate page, so its `mainLines` helper now stops where the preview section starts (every expected line is unchanged; the preview has its own tests).
- Deliberate breaks, each restored: a colour value changed (2 named tests failed), an animation outside the reduced-motion block (2), `/preview/` no longer let through (3), a word changed in the hero answer (1), a preview picture missing (1), "unverified" shown as handed over (2), the title back in capitals (3), an old palette class put back (1).
- Final numbers are at the end of this report.

## Before and after

| Page | Before (`v3`) | After (`look`) |
|---|---|---|
| Access page | ![](../pictures/look/before/access-1280x800.jpg) | ![](../pictures/look/after/access-1280x800.jpg) |
| Home, 1280×800 | ![](../pictures/look/before/home-1280x800.jpg) | ![](../pictures/look/after/home-1280x800.jpg) |
| Home, 390×844 | ![](../pictures/look/before/home-390x844.jpg) | ![](../pictures/look/after/home-390x844.jpg) |
| Demo, light | ![](../pictures/look/before/demo-light.jpg) | ![](../pictures/look/after/demo-light.jpg) |
| Demo, dark | ![](../pictures/look/before/demo-dark.jpg) | ![](../pictures/look/after/demo-dark.jpg) |
| Team inbox, light | ![](../pictures/look/before/team-light.jpg) | ![](../pictures/look/after/team-light.jpg) |
| Team inbox, dark | ![](../pictures/look/before/team-dark.jpg) | ![](../pictures/look/after/team-dark.jpg) |
| Billing, light | ![](../pictures/look/before/billing-light.jpg) | ![](../pictures/look/after/billing-light.jpg) |
| Billing, dark | ![](../pictures/look/before/billing-dark.jpg) | ![](../pictures/look/after/billing-dark.jpg) |
| How it works, light | ![](../pictures/look/before/how-it-works-light.jpg) | ![](../pictures/look/after/how-it-works-light.jpg) |
| How it works, dark | ![](../pictures/look/before/how-it-works-dark.jpg) | ![](../pictures/look/after/how-it-works-dark.jpg) |

The old pages look the same in a light and a dark browser (their containers forced a light colour), so the two "before" pictures of a page are the same picture. The 390×844 access page is also in both folders (`access-390x844.jpg`).

## What I could not check

- **The live site.** Nothing is deployed from `look`. Still to look at after a deploy: that Google Fonts are fetched at build on Vercel (they were here), that `/preview/…` is served without the code in production, and the Content Security Policy in production.
- **Safari and iPhone by eye.** The whole E2E suite ran in WebKit (Safari's engine) and passed, axe included, but I only looked at pictures made in Chromium. How the glass blur looks in real Safari is not checked.
- **The motion by eye.** It is tested through the browser's own list of animations (two, 600 ms, once; none with reduced motion), but I did not watch it.
- **Phone layout of the app pages.** Only the home and access pages were pictured at 390×844, as the step asked.
- **GitHub's own check and e2e jobs on `look`.** I cannot see them from here (`gh` is not installed); they run after the push.
- **The README's "How it's tested" numbers** (956 tests, 61 browser tests…) are still the ones dated 7 Dec; I did not touch them (the step says to keep what is measured). They are out of date for version 3 and belong to the merge notes.

## One thing that would surprise a junior engineer

The three preview pictures on the access page are a plain `<img>`, not Next.js's `<Image>`, on purpose. `<Image>` writes an inline `style` attribute, and this site's Content Security Policy forbids inline styles, so the browser blocks it and the E2E error watcher fails the test. A comment in `app/access/gate-view.tsx` says so; the lint rule that dislikes `<img>` is switched off on that one line.

A related surprise: the first time `npm run pictures` makes the preview pictures, the running site does not yet serve them (a site started with `next start` only serves the `public/` files that existed when it started), so the access-page pictures from that first run show empty boxes. Run `npm run pictures` a second time, as was done here.

## Final numbers (9 Dec 2026, in the `look` folder)

- `npm run check` passes: 1,711 tests (1,612 on `v3` plus 99 new), lint with no warnings, types, build.
- `npm run e2e` passes: 182 tests, 91 in Chromium and 91 in WebKit (152 on `v3`; 15 new in each engine). Axe finds nothing of any level on every page, in a light and in a dark browser.
- `npm run scan` passes: no key-shaped text, no `.env` file, no held-out text in the tracked files.
- The request fingerprint test (`tests/request.test.ts`) passes unchanged: `8cb888a6…41a8`.
