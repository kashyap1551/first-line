# Step 113: README after the front door, and a handoff (17 Dec 2026)

Free: no AI calls.

## What was asked

1. Update the README to match the front door as Step 112 leaves it: the three examples, the code box, the still-being-built line, and current screenshots.
2. Write one page of interview notes for Chinmay, in `private/` (git-ignored, not part of the commit).
3. Refresh `docs/HANDOFF.md`.
4. Run the checks, commit and push.

## Pass bars

Written before the tests and the changes.

1. **Top of the README.** The top picture's description names what is on the front door now, including the two buttons and the still-being-built line. The line itself is under the picture, word for word.
2. **What you can try.** The three examples under the front door's own headings (Answered, Handed over, Billing), with the month's two bills as the front door's code works them out (€18.00 and €26.50), then the code box with its sentence word for word, then the pages the code opens.
3. **The live-demo line** says where the access code is, in the front door's own words.
4. **Screenshots.** The four pictures in the README are taken again from a build of this branch. The phone picture shows Claude Sonnet 5.5's saved answer (run of 15 Dec, case C10), the one the front door shows, replayed from the report. Until now it replayed the earlier model's answer from 8 Dec.
5. **Interview notes.** `private/INTERVIEW-NOTES.md` fits on one A4 page and has the seven parts asked for. Every number in it is read from the file it names. The file is ignored by git and is not in the commit.
6. **Handoff.** `docs/HANDOFF.md` says where things stand after this step: what is merged, what is not, and what is waiting on whom.
7. **Checks:** `npm run check`, `npm run e2e`, `npm run check:launch`, `npm run check:merge` and `npm run scan` pass.

## Report

All seven pass bars are met. No AI call, nothing spent.

1. **Top of the README:** the picture's description names the headline, the two buttons, the three examples, the still-being-built line, the code box and the footer. The line is under the picture.
2. **What you can try:** first what opens without a code (Answered, Handed over, Billing with €18.00 and €26.50), then the code box's sentence and the four pages the code opens. A test works out the two bills with the front door's own code.
3. **Live-demo line:** "The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com."
4. **Screenshots:** all four taken again from a build of this branch. Three came out identical to the ones already saved. The phone picture changed: it showed the earlier model's answer and now shows Claude Sonnet 5.5's.
5. **Interview notes:** `private/INTERVIEW-NOTES.md`, checked by printing it to A4 (one page), ignored by git.
6. **Handoff:** rewritten for 17 Dec. It says Steps 112 and 113 are not merged, and that merging this branch brings both.
7. **Checks:** `npm run check` (2,315 tests), `npm run e2e` (462 passed), `npm run check:launch` and `npm run check:merge` pass. `npm run scan` runs before the push.

Deliberate breaks: taking the still-being-built line out of the README fails "title, one sentence, links, the picture, the line that everything is invented, and that it is still being built" (`tests/readme-top.test.ts`); pointing the phone picture back at the earlier model's reply fails "the README's phone picture is taken with that reply, not the earlier model's" (`tests/recorded-replies.test.ts`).

For the reviewer: the new README words (the picture's description, the live-demo line, "What you can try") are the builder's.
