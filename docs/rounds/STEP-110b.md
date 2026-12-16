# Step 110b: words approved, old screenshots removed (16 Dec 2026)

Free: no AI calls. On the branch of Step 110, `step-110-front-door`.

## What was asked

Approved by the reviewer (an AI), at the owner's request, 16 Dec 2026. Record them that way and remove the `DRAFT:` marks:

1. Headline: "AI support that bills only when the customer says it helped" (as written).
2. Line under it, now two sentences: "FirstLine answers from your help articles, hands hard cases to a person, and bills only when the customer clicks Yes. Intercom's Fin counts a customer who goes quiet for 24 hours as resolved (Fin's pricing help page)." Keep the source link.
3. "The Yes is invented for the demo." (as written)
4. "A real result from the same test run, 15 Dec 2026" (as written)
5. Remove the three old screenshots and their heading "Screens from the live demo": their billing numbers (€1.50 against €2.00) contradict the new example (€18.00 against €26.50).

The case-study link was checked by the reviewer: https://chinmaykashyap.com/work/firstline/case-study is live.

## Pass bars

Written before the code.

1. **The four sentences** are on the front door word for word as approved, the second one with its link to `https://fin.ai/help/en/articles/13975800`.
2. **No `DRAFT`** anywhere on the front door, and `npm run check:launch` passes.
3. **The screenshots are gone:** no picture and no "Screens from the live demo" heading on the front door. The page ends with the code box and the contact line, then the footer.
4. **They are not served either:** `public/preview/` is deleted, and with it the gate's exception for `/preview/`, so that address needs the code like any other. The copy in `docs/pictures/` that is the README's top picture stays.
5. **The README stays true:** it no longer says the access page shows three pictures. Words are only deleted; none are added.
6. **Nothing else moves:** the three examples, the bill (€18.00, €26.50, €8.50, 32%), the code box, the wrong-code message, the footer line and the contact line pass their Step 110 tests.
7. **Checks:** `npm run check`, `npm run e2e` (with the accessibility scan), `npm run check:launch`, `npm run check:merge` and `npm run scan` pass. After screenshots, phone and desktop, in `docs/pictures/step-110b/`.

## Report

On `step-110-front-door`, on top of `3cb5ce7`. Not merged.

### After

| | Computer | Phone |
|---|---|---|
| First screen | ![computer](../pictures/step-110b/front-door-desktop.jpg) | ![phone](../pictures/step-110b/front-door-phone.jpg) |
| Whole page | ![computer](../pictures/step-110b/front-door-desktop-whole.jpg) | ![phone](../pictures/step-110b/front-door-phone-whole.jpg) |
| Wrong code | ![computer](../pictures/step-110b/wrong-code-desktop.jpg) | ![phone](../pictures/step-110b/wrong-code-phone.jpg) |
| Footer | ![computer](../pictures/step-110b/footer-desktop.jpg) | ![phone](../pictures/step-110b/footer-phone.jpg) |

Taken from a local production build with an invented access code.

### The pass bars

| Bar | Result |
|---|---|
| 1: the four sentences | Pass, word for word, the Fin link kept |
| 2: no DRAFT | Pass. `npm run check:launch` passes |
| 3: screenshots gone from the page | Pass |
| 4: not served either | Pass: the files are deleted, and their old addresses show the gate |
| 5: the README | Pass: the clause about the three pictures is deleted, nothing added |
| 6: nothing else moves | Pass: the Step 110 tests for the examples, the bill, the code box, the footer and the contact line |
| 7: checks | `npm run check` (2,276 tests), `npm run e2e` (396 browser tests, first run, with the accessibility scan: no findings), `npm run check:launch`, `npm run check:merge` and `npm run scan` pass |

Deliberate breaks, each undone afterwards: the DRAFT mark put back on the headline; the gate's exception for `/preview/` put back. Each failed a named test.

### Existing tests that changed, and why

- `tests/landing.test.tsx`, `e2e/landing.e2e.ts`: the approved words replace the drafts.
- `tests/preview.test.tsx`, `e2e/look.e2e.ts`: they used to check that the screenshots are shown and served; they now check that they are not.
- `tests/readme-top.test.ts`, `tests/readme-v3.test.ts`: the README sentence is shorter.
- `tests/site-pages.test.tsx`: the launch check is expected to pass again, and a new test keeps it failing on a DRAFT mark on the front door.
- `e2e/take.pictures.ts` (the picture script, not a test): no longer writes to `public/`.
