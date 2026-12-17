# Step 115: access-code wording, real vs demo, small talk (17 Dec 2026)

## What was asked

Two briefs from Chinmay on the same branch: UX-1 (the same hero and wording round in all five products) and then the fuller Step 115 for FirstLine. Words approved by the reviewer (an AI), at the owner's request, 17 Dec 2026.

1. Remove every mention of Chinmay's CV (front door, code box, footer, help text, README). Wherever the site says where to get the code, use exactly: "Needs an access code. Ask for one at contact@chinmaykashyap.com." (mailto link on the address). The nav item that opens the code box is labelled "Enter access code" (UX-1). Keep the front-door layout as it is.
2. When the access code is already saved, the front door says so: "Access code entered: your questions get real AI answers." under the headline, the main button becomes "Ask your own questions", and a small "Forget the code" link clears it and shows the code box again. Without a code, nothing changes.
3. With the code, the chat header reads "Real AI answers, using the help centre of an invented company (Tallyfox). Don't type personal information."; the counter reads "19 of 20 questions left today"; "Clear demo data" becomes "Clear this chat"; the note label is "How this was handled:" ("Demo note:" stays only on the no-code examples).
4. Small talk ("how is it going", "how are you", "thanks", "good morning" and the like) is handled like a greeting: code replies "I'm here to help with Tallyfox. What would you like to know?", no AI call, not billed, no "Pass to the team" button. Add the phrases to the small-talk test set.
5. "Still being built: this is an early version, and more features are on the way." once on the front door and once in the footer, nowhere else.

Push to branch `step-115-hero`, no PR.

## Pass bars

Written before the changes they describe.

1. **No CV.** The word "CV" is not on the front door in any of its states (arriving, after a wrong code, with the code, closed), not in `README.md`, and not anywhere in `app/` or `lib/`. A test fails if it comes back.
2. **The one sentence.** The line under the code box is exactly "Needs an access code. Ask for one at contact@chinmaykashyap.com." wherever the code box is shown, with the address as a mailto link. The README's live-demo line says the same, with the same link. The button under the headline that opens the box says "Enter access code"; the field inside stays "Access code".
3. **The front door with the code.** Directly under the headline: "Access code entered: your questions get real AI answers." The main button says "Ask your own questions" and opens `/demo`. There is no code box. "Forget the code" deletes the cookie and lands on the code box, and the gated pages are closed again. Without the code none of these words are on the page.
4. **Another site can't use "Forget the code".** Only a request that carries the cookie (which is `SameSite=Lax`) gets it deleted. Opening the address deletes nothing.
5. **The chat with the code** shows the new header line, "N of 20 questions left today", "Clear this chat" and "How this was handled:". "Demo note:" is still on the front door's examples. The privacy page and How it works name the button by its new name.
6. **Small talk.** The four phrases named, and others like them, get "I'm here to help with Tallyfox. What would you like to know?" from code: no AI call, no ticket, no bill, not counted, no button. "ok", "bye" and "one moment" keep their own replies. A real question that starts the same way ("how are you billing me?") still goes the normal way, and no question in `evals/cases.json` becomes small talk.
7. **Still being built, twice.** Once on the front door, where it already is (under the three examples), and once in the footer. Not in the README.
8. **The layout stays** for a visitor without the code: same parts, same order.
9. **The README's top picture is retaken,** because the old one shows the CV sentence.
10. **Pictures** at desktop and phone width in `private/review/` (not committed).
11. **Checks.** Browser tests for the code and no-code states. `npm run check`, `npm run e2e`, `npm run check:launch`, `npm run check:merge` and `npm run scan` pass. `evals/cases.json` is not edited. No AI call.

## Report

All five points are done. Every pass bar above is met.

### What changed

1. **The CV is gone** from the site and the README. Under the code box: "Needs an access code. Ask for one at contact@chinmaykashyap.com." The button under the headline says "Enter access code". The README's top picture is retaken.
2. **With the code saved,** `/access` says "Access code entered: your questions get real AI answers.", the green button says "Ask your own questions" and opens the chat, and "Forget the code" takes the visitor back to the code box.
3. **The chat** has the new header line, "19 of 20 questions left today", "Clear this chat" and "How this was handled:". The privacy page and How it works name the button by its new name. The README's phone picture is retaken.
4. **Small talk.** "how is it going", "how are you", "thanks", "good morning" and the like get "I'm here to help with Tallyfox. What would you like to know?" from code. This replaces the two earlier replies for greetings and for thanks. "ok", goodbyes and waiting messages keep theirs.
5. **"Still being built"** is once on the front door, where it was, and once in the footer. It came out of the README.

### Tests

- New: `tests/hero-wording.test.tsx`, `tests/front-door-states.test.tsx`, a Step 115 block in `tests/smalltalk.test.ts`, and `e2e/real-vs-demo.e2e.ts` (with and without the code, at desktop and phone width, in Chromium and WebKit).
- Changed: tests and picture scripts that pinned the old sentence, the old chat words or the two replaced replies, each to the words in the brief.
- Deliberate breaks, each caught by a named test: putting the CV sentence back ("the front door as a visitor arrives, with its menu and footer: no 'CV'"), and removing the cookie check from `/access/forget` ("no cookie at all (what a form on another site sends): deletes nothing").
- On the first full browser run two tests hit a 502 from the local test server while the machine was running four other projects' tests; both passed when run again.

### To know

- "Clear this chat" deletes what "Clear demo data" deleted: the chat, and also the team inbox, the bill and the Insights notes. Only the name changed.
- The new front door is at `/access`. With the code saved, the bare address still opens the inside home page, as before.
- The message at the daily limit still says "20 demo questions". It was not in the brief.
- The pictures for review are in `private/review/`, which is not committed.
