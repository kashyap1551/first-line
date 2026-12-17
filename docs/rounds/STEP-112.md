# Step 112: final polish before applications (17 Dec 2026)

Free: no AI calls. The two new sentences were approved by the reviewer (an AI), at the owner's request, 17 Dec 2026.

## What was asked

1. Add to the shared footer on every page, and once on the front door under the three examples: "Still being built: this is an early version, and more features are on the way."
2. Replace "This is a private portfolio demo, shared by invitation. Enter the access code you were given." with "To try FirstLine on your own questions, enter the access code." Keep the line under the field. List every other place the code is mentioned.
3. A first-time visitor must see in five seconds that the three examples are the demo, and that the code box runs the real product.
4. Open every page at desktop and phone width. Fix any dead end, missing back link, or page without the footer.
5. Run the checks and e2e, update only the baselines these lines change, and save before and after screenshots of the front door in `screenshots/step-112`.

## What was wrong before (measured on a production build of `main`, `2cd8e61`)

- The code box starts 1,059 px down the page on a computer (screen: 800 px) and 2,073 px down on a phone (screen: 844 px). Nothing on the first screen says it exists.
- The code box's heading says "FirstLine: private demo", so the page calls the real product the demo.
- Nothing labels the three examples as the demo.
- `/access/enter`, opened directly, is a blank page: no text, no footer, no links.
- `/access`, opened by someone who has already entered the code, shows the code box again and no link into the site.
- Every other page, at both widths, with and without the code, has the footer and a way out.

## Pass bars

Written before the tests and the code.

1. **Footer line.** The shared footer says the sentence word for word, on `/`, `/demo`, `/team`, `/team/billing`, `/insights`, `/how-it-works`, `/impressum`, `/privacy`, `/access` and the page for an address that does not exist.
2. **Front door line.** The same sentence is in the front door's own content exactly once, below the three examples and above the code box.
3. **Code box sentence.** The code box says "To try FirstLine on your own questions, enter the access code." The old sentence is nowhere in `app/` or `lib/`. The line under the field is unchanged.
4. **Five seconds.** Without the code and without scrolling, at 1280 x 800, at 390 x 844 and at 390 x 664 (a phone with the browser's bars showing), two links are fully on screen:
   - "The demo", with the examples' existing heading, which leads to the three examples;
   - "Access code", with the sentence from bar 3, which leads to the code box.

   The examples' section carries the label "The demo" too, and the code box's heading no longer says "private demo". While the site is closed, nothing invites anyone to enter a code.
5. **No new wording.** Every word added to the page is one of the two approved sentences or is already on the front door ("The demo", "Access code", "No code? Here is what it does", the three example headings).
6. **No dead ends.** `/access/enter` opened directly lands on the front door and sets no cookie. `/access` with a valid code cookie shows the site's menu; without one it does not. At both widths every page has the footer and a way out of it.
7. **Baselines.** Only pinned texts, locators and pictures that these changes alter are updated.
8. **Screenshots.** Before and after, desktop and phone, in `screenshots/step-112`.
9. **Checks:** `npm run check`, `npm run e2e`, `npm run check:launch`, `npm run check:merge` and `npm run scan` pass.

## Report

Branch `step-112-polish`, from `main` at `2cd8e61`. Not merged.

| | Before | After |
|---|---|---|
| Computer, first screen | ![](../../screenshots/step-112/before-desktop-first-screen.jpg) | ![](../../screenshots/step-112/after-desktop-first-screen.jpg) |
| Phone, first screen | ![](../../screenshots/step-112/before-phone-first-screen.jpg) | ![](../../screenshots/step-112/after-phone-first-screen.jpg) |

The whole page: [computer before](../../screenshots/step-112/before-desktop.jpg), [computer after](../../screenshots/step-112/after-desktop.jpg), [phone before](../../screenshots/step-112/before-phone.jpg), [phone after](../../screenshots/step-112/after-phone.jpg).

| Bar | Result |
|---|---|
| 1: footer line | Pass |
| 2: front door line | Pass |
| 3: code box sentence | Pass. It is the code box's heading now, in place of "FirstLine: private demo" |
| 4: five seconds | Pass at all three sizes, in Chromium and WebKit (`e2e/polish.e2e.ts`) |
| 5: no new wording | Pass |
| 6: no dead ends | Pass. Both fixed, and every page was opened again afterwards at both widths, with and without the code |
| 7: baselines | The pinned footer and gate texts in two unit tests; the browser tests' lookups for the code box's heading, and for its field (now by exact label, because the heading contains the words "access code"); `docs/pictures/front-door.jpg`; `docs/pictures/showcase/desktop-hero.png`, which has the footer in shot. The other two README pictures don't show a changed line and are untouched |
| 8: screenshots | Pass |
| 9: checks | `npm run check` (2,310 tests), `npm run e2e` (462 browser tests, with the accessibility scan), `npm run check:launch`, `npm run check:merge` and `npm run scan` pass. One earlier full e2e run had a single failure, a 502 from the tests' own proxy timing out on a busy computer (`ETIMEDOUT`); the whole suite was run again unchanged and passed |

Deliberate break, undone afterwards: the new line taken out of the footer. It failed "the shared footer: word for word, once" and the three tests beside it.

## Every place the access code is mentioned

What a visitor can read, after this step:

| Where | Words |
|---|---|
| Front door, under the headline | "Access code: To try FirstLine on your own questions, enter the access code." |
| Front door, code box heading | "To try FirstLine on your own questions, enter the access code." |
| Front door, the field's label | "Access code" |
| Front door, under the field | "The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com." |
| Front door, after a wrong code | "That code didn't work. Check it and try again." |
| Front door, over the examples | "No code? Here is what it does" |
| Privacy, "What this demo collects" | "When you enter the access code, the site checks it and then forgets it. It is never stored." |
| Privacy, "What we don't do" | "No accounts. One shared access code for invited visitors; no user names or passwords." |
| Privacy, "What we don't do" | "One cookie only: after you enter the access code, the site sets the cookie firstline_access for 30 days, so you don't have to type the code again; …" |
| Privacy, "Legal basis" | "…showing this portfolio demo to invited visitors…" and "The access cookie is strictly needed for the access you asked for…" |
| README, line 5 | "Live demo (invite-only)" and "See it without a code" |
| README, line 7 | The top picture's description: "…the access code box and the footer" |
| README, line 48 | "(invite-only; access code on request). The Impressum and Privacy pages open without the code. So does the access page." |
| README, line 135 | "…use the built site the way a visitor would: the access code, asking questions…" |
| README, line 137 | "…someone with the access code could use up the day's AI allowance; accepted for now…" |

Not about the code itself, but the same old framing: the front door's browser tab says "FirstLine: private demo" (also the box's heading while the site is closed), the Impressum says "a private portfolio project … shared by invitation", and the Privacy page opens with "FirstLine is a private portfolio demo." None of these was changed: they need approved words.
