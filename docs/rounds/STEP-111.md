# Step 111: the README's top picture is the public front door (17 Dec 2026)

Free: no AI calls.

## What was asked

Retake the README hero image from the new public front door (headline, the three examples, the code box, the footer) at desktop width, light theme. Replace the old image and check that the README text matches it.

## Pass bars

Written before the code.

1. **The picture** is `docs/pictures/front-door.jpg`: a JPEG 1280 pixels wide, taken from a production build of `main`, the whole front door from the headline to the footer.
2. **Light theme.** The front door is always dark on the site, so the dark class is taken off in the browser for the picture and the site's own light colours apply. Nothing on the site changes.
3. **It replaces the old picture:** the README points at the new file, `docs/pictures/preview-demo.jpg` is deleted, and the picture script no longer writes it.
4. **The README's text matches:** the picture's description says what is in the new picture. No other line of the README changes.
5. **It can be retaken** with one command: `npm run pictures -- readme-hero`.
6. **Checks:** `npm run check`, `npm run e2e`, `npm run check:launch`, `npm run check:merge` and `npm run scan` pass.

## Report

Branch `step-111-readme`, from `main` at `4b96ed8`. Not merged.

![The new picture](../pictures/front-door.jpg)

| Bar | Result |
|---|---|
| 1: the picture | Pass: 1280 wide, headline to footer |
| 2: light theme | Pass; the site itself is unchanged |
| 3: it replaces the old one | Pass |
| 4: the README's text | Pass: line 7 only, the picture and its description. "Tallyfox and every question are invented." under it is still true |
| 5: retake with one command | Pass: that command took this picture (`e2e/readme-hero.pictures.ts`) |
| 6: checks | `npm run check` (2,291 tests), `npm run e2e` (396 browser tests, first run, with the accessibility scan), `npm run check:launch`, `npm run check:merge` and `npm run scan` pass |

Deliberate break, undone afterwards: the README pointed back at the old picture. It failed the named test for the top of the README.

For the reviewer, the new description of the picture: "FirstLine's front door on a computer: the headline "AI support that bills only when the customer says it helped", three examples (an answered question, a question handed to a person, and one month billed two ways), the access code box and the footer".
