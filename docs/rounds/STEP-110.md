# Step 110: a public front door, plus the shared footer (16 Dec 2026)

Free: no AI calls.

## What was asked

Today the first screen is only a code box, so a visitor without the code never learns the idea.

1. A public landing page before the code box: one headline and one plain line on the idea (FirstLine answers from help articles, hands hard cases to a person, and is billed only when the customer clicks Yes; Fin counts a customer who goes quiet for 24 hours as resolved, with the source link). Then a no-code demo built only from saved, real outputs already in the repo: one answered question with its checked quote and the Yes, one hard-rule handover with its reason, and the billing comparison for one month. No AI call on this page, no new invented numbers. Then the code box, for the live demo.
2. Footer on every page: "Built by Chinmay Kashyap · Read the case study", linking to https://chinmaykashyap.com/work/firstline/case-study.
3. Replace "Ask for the code: chinmay@chinmaykashyap.com" with "The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com."

The lines in 2 and 3 are approved by the reviewer (an AI), at the owner's request, 16 Dec 2026. Any other new words are DRAFT for the reviewer.

## Pass bars

Written before the code.

1. **The order.** Without the code, the front address shows, from top to bottom: the headline, the one line on the idea, the three examples, the code box, then the three pictures that were already there. A visitor arrives at the top of the page (the code box no longer grabs the cursor on arrival, which would scroll past everything).
2. **The line on the idea** says all four things, and the Fin claim links to Fin's own pricing help page, `https://fin.ai/help/en/articles/13975800` (the page checked in Step 99).
3. **The answered question** is case C10 from the saved Claude Sonnet 5.5 run of 15 Dec (`docs/step-93/compare-sonnet.json`): question, answer and quote word for word, the quote also found word for word in help article A10, and Yes shown pressed. The page says the Yes is invented, because a test run has no customer.
4. **The hard-rule handover** is case C29 from the same run, which the run records as: handed over, reason `billing_dispute`, 0 AI calls. The page shows the question word for word, the site's own reply to the customer and the site's own reason line.
5. **The month's bill** is counted by code from the saved month that /insights already shows. Worked out by hand first:
   - The saved run of 10 Dec has 125 messages: 59 answered, 44 handed over, 7 off-topic, 15 greetings or one-word messages (not counted).
   - The clicks already invented for /insights: in every 10 answers 6 Yes, 1 No, 3 silent. 59 answers are five tens and nine more, so **36 Yes, 6 No, 17 silent**.
   - At the price the billing page already uses, €0.50: confirmed only is 36 × €0.50 = **€18.00**; silence counts too is 53 × €0.50 = **€26.50**; the gap is 17 × €0.50 = **€8.50**, which is **32%** of the second bill.
   - The page says, in the sentence /insights already uses, that the days and the clicks are invented.
6. **No AI call.** Opening the page makes no request to `/api/answer` and none to any other site.
7. **The gate is as closed as before.** No new address opens without the code, `/api/answer` still answers 401, and the files anyone can download from `/_next/static` contain none of the example texts.
8. **The code box works as before:** the right code goes to the page that was asked for, a wrong code shows the message, and the message is on screen without scrolling, on a phone and on a computer.
9. **The footer line** is on every page, the page-not-found page included, with the link to the case study. The footer text that was there stays.
10. **The contact line** is word for word as approved, with a mail link to contact@chinmaykashyap.com. The old address is nowhere on the site.
11. **The three pictures stay** (the README says the access page shows them), and the README's link "See it without a code" (`/access#preview`) lands on the three examples.
12. **New words are marked `DRAFT:`** on the page, and `npm run check:launch` fails and lists them until the reviewer approves them. The two approved lines carry no mark.
13. **Accessibility:** axe finds nothing on the front door, with and without the wrong-code message, on a phone and a computer, light and dark. No sideways scrolling on a phone.
14. **Screenshots** before and after, phone and desktop, in `docs/pictures/step-110/`.
15. **Checks:** `npm run check`, `npm run e2e`, `npm run check:merge` and `npm run scan` pass. `npm run check:launch` fails on the DRAFT words and on nothing else.

## Report

Branch `step-110-front-door`, from `main` at `b84de0d`. Not merged.

### Before and after

| | Before | After |
|---|---|---|
| First screen, computer | ![before](../pictures/step-110/before/front-door-desktop.jpg) | ![after](../pictures/step-110/after/front-door-desktop.jpg) |
| First screen, phone | ![before](../pictures/step-110/before/front-door-phone.jpg) | ![after](../pictures/step-110/after/front-door-phone.jpg) |
| Whole page, computer | ![before](../pictures/step-110/before/front-door-desktop-whole.jpg) | ![after](../pictures/step-110/after/front-door-desktop-whole.jpg) |
| Whole page, phone | ![before](../pictures/step-110/before/front-door-phone-whole.jpg) | ![after](../pictures/step-110/after/front-door-phone-whole.jpg) |
| Wrong code, computer | ![before](../pictures/step-110/before/wrong-code-desktop.jpg) | ![after](../pictures/step-110/after/wrong-code-desktop.jpg) |
| Wrong code, phone | ![before](../pictures/step-110/before/wrong-code-phone.jpg) | ![after](../pictures/step-110/after/wrong-code-phone.jpg) |
| Footer, computer | ![before](../pictures/step-110/before/footer-desktop.jpg) | ![after](../pictures/step-110/after/footer-desktop.jpg) |
| Footer, phone | ![before](../pictures/step-110/before/footer-phone.jpg) | ![after](../pictures/step-110/after/footer-phone.jpg) |

Taken from a local production build with an invented access code.

### For the reviewer: the five DRAFT sentences

All in `LANDING` in `lib/site-copy.ts`. Every other word on the page is either one of the two approved lines or wording the site already used.

1. Headline: "AI support that bills only when the customer says it helped"
2. The line on the idea: "FirstLine answers from help articles, hands hard cases to a person, and is billed only when the customer clicks Yes; Intercom's Fin counts a customer who goes quiet for 24 hours as resolved (Fin's pricing help page)."
3. Under the answered example: "The Yes is invented for the demo."
4. Under the handover example: "A real result from the same test run, 15 Dec 2026"
5. Heading over the three old pictures: "Screens from the live demo"

To approve: remove the `DRAFT: ` marks, take the marks out of the expected texts in `tests/landing.test.tsx` and `e2e/landing.e2e.ts`, and set the launch-check test in `tests/site-pages.test.tsx` back to "passes".

### The pass bars

| Bar | Result |
|---|---|
| 1 to 4: order, the line on the idea, the two saved examples | Pass (`tests/landing.test.tsx`, `e2e/landing.e2e.ts`) |
| 5: the month's bill | Pass: €18.00, €26.50, €8.50, 32%, as worked out by hand. Counted by the billing page's own function |
| 6: no AI call, no request to another site | Pass, in both browser engines |
| 7: the gate as closed as before | Pass: the existing gate tests, and a new test that searches `.next/static` for the example texts |
| 8: the code box | Pass, on a phone and a computer. The box takes the cursor only after a wrong code |
| 9 and 10: footer line, contact line | Pass, word for word; the footer line on all pages, the page-not-found page included |
| 11: the pictures and the README link | Pass |
| 12: DRAFT marks | Pass: five marks, `check:launch` lists those five and nothing else |
| 13: accessibility | Pass: the existing axe sweep covers the front door and the wrong-code message on a phone and a computer, light and dark |
| 14: screenshots | Above |
| 15: checks | `npm run check` (2,281 tests), `npm run e2e` (396 browser tests, first run), `npm run check:merge` and `npm run scan` pass; `npm run check:launch` fails on the five DRAFT sentences only |

Deliberate breaks, each undone afterwards: the code box grabbing the cursor on arrival again; the month billed at 99 cents; the footer linking to another address. Each failed a named test.

### Existing tests that changed, and why

- `tests/access-gate.test.tsx`, `tests/site-pages.test.tsx`: the footer has a second line; the gate's text is read from the code box's section and ends with the new contact line; the launch check is expected to fail while the DRAFT marks are there (as in Step 98).
- `tests/preview.test.tsx`, `e2e/look.e2e.ts`: the pictures moved under the code box, and the contact line is new.

### Noticed, not changed

- The old billing picture at the bottom of the page shows a different month (€1.50 against €2.00, from a handful of questions on 9 Dec) than the new billing example above it (€18.00 against €26.50), and the old demo picture shows the earlier model's answer to the question the first example answers with Sonnet. The three pictures could now go, or be retaken. The README says the access page shows them.
