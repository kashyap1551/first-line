# Step 88 report: the version 3 merge list, done ahead on `look` (9 Dec 2026)

Branch `look` (in `../first-line-look`), made from `v3` at `6dcd035`. `v3` was not touched by this step. No real AI call, no change to `lib/` except the page wording in `lib/site-copy.ts`; the request fingerprint is still `8cb888a6…41a8` (pinned in `tests/request.test.ts`, which passes). Not merged.

Final numbers: `npm run check` passes (1,738 tests, build included); `npm run e2e` passes from a clean build (182 = 91 in Chromium + 91 in WebKit); `npm run scan` passes before the push.

## The new words (all approved as "Chinmay via reviewer, 9 Dec")

**/how-it-works** (`lib/site-copy.ts`, pinned word for word in `tests/how-it-works.test.tsx`). The steps are now nine; steps 5, 6 and 9 are the old words, only renumbered.
1. Step 2, new: "Small talk and short messages (no AI). Greetings and thanks get a short reply from code. A message of one or two words gets "Did you mean" or "say a bit more", unless it follows an answer; the reply always offers a person."
2. Step 3, changed: "Search. Plain code picks the 5 most relevant help articles. If the question has two parts, each part gets a place, and the previous question counts too, so a follow-up can still find its article."
3. Step 4, changed: "One AI call. The AI may answer only from those 5 articles, and must copy its evidence word for word, one quote for each article it cites. It also sees the last 2 turns of the chat, to understand a follow-up. If the articles cover only part of the question, it answers that part and says what is left."
4. Step 7, changed: "Code checks the evidence. Each quote must be one or two whole sentences of its own article. If one isn't, or the AI service refuses the reply, the AI gets one more try for that question, never more. So a question can go to the AI twice. If the second try fails too, the question goes to a person."
5. Step 8, new: "No dead ends. If the AI is busy, slow, unreachable or switched off, the question goes to the team. If a question is off-topic, or only half answered, the customer is offered a person. None of these is billed."
6. New paragraph under the table: "The steps above are version 3's. Version 3's counted runs: to come." (the placeholder)
7. Known limits: the search bullet now says "Keyword search still misses some different wording ("branding" where the article says "logo") and long questions."; the quote bullet now ends "In version 2 the question then went to a person, which is why counted run 2 missed a bar. Version 3 asks once more first."; new bullet "A question can go to the AI twice, so a slow answer can take up to about 30 seconds."
8. Privacy bullet: "Your question, together with the last 2 turns of the same chat (each cut to 300 characters), is sent to Groq (the AI provider) to write the answer. …"

**Privacy page** (`tests/site-pages.test.tsx`):
1. New paragraph under "What this demo collects": "When you ask something after an earlier question, your browser also sends the last 2 turns of the same chat with it: your earlier question and the demo's reply, each cut to 300 characters. The demo uses them to understand a follow-up."
2. "Where it goes", Vercel: "Your question and the last 2 turns of the chat go to our server … they aren't saved in a database or a file."
3. "Where it goes", Groq: "…sends your question and the last 2 turns of the chat to Groq, together with up to 5 of the demo's help articles and fixed instructions. If the first reply is refused or its quote fails our check, the same request is sent once more."
4. "Where it goes", skipping the AI: added "Greetings, thanks and messages of one or two words are also answered by our code, without the AI."
5. "What stays in your browser", the list now reads: the question and the time; "the reply: the answer with the help articles it cites and the quoted sentences, a short reply to a greeting, or the reason the question was passed to the team"; "for a question only partly answered, what the help articles didn't cover"; "whether the message was marked urgent (a security or lost-access message), and the help-article sentences shown with it"; "whether you clicked Yes or No, and what you typed if you accepted an offer to pass the question on"; done in the team inbox; the random ID.
6. Closing line of that section: "Only your new question and the last 2 turns of the chat are sent to us; the rest of the record is never sent." (it said "The record itself is never sent to us.")
7. "Our code never logs your question or the earlier turns of your chat."; "Legal basis" and "Sending data outside the EU" now say "your question and the earlier turns of the chat".

**README** (`tests/readme-top.test.ts`, `tests/readme-v3.test.ts`):
1. Top "How it works": 7 bullets now. New bullet on small talk and "Did you mean"; "5 most relevant"; "One AI call reads those 5 articles and the last 2 turns of the chat…, with a quote … for each article it cites"; the check bullet now ends "A failed quote, or a reply the AI service refuses, gets one more try; after that, anything that fails goes to a person."
2. Live-demo line: "So does the access page, which shows three pictures of the demo: a question answered, the team inbox and the billing page." (point 2 of the step: the README now says the demo can be seen without the code.)
3. Key product decisions: "Up to two AI calls, answering only from 5 articles"; "Code checks each quote word for word"; the search-miss decision (now says version 3 added 13 synonyms for known misses, so those gains are not evidence about unseen questions, and that C85 and C87 stay as misses); new "No dead ends"; new "The chat is remembered, a little"; "In version 3 the AI gets one more try first." added to the quote-rule decision.
4. How it's measured: a "Version 3:" bullet (practice runs 8 Dec, two counted runs, one held-out run, 65 new cases so the key has 125); the placeholder paragraph "**Version 3's counted runs: to come.** The table above is version 2, the last version measured. No version 3 result is published yet."; "Version 2 had no held-out run. Version 3's held-out run: to come."
5. How it's tested: "Numbers from 9 Dec 2026." 1,738 automated tests; 91 browser tests, 182 runs; axe 16 screens (all 16 listed "none", in both engines, with `E2E_AXE_LIST=1`) plus the light and dark scan of every page; the AI bullet splits version 2 and "Version 3's counted runs: to come."; the old sentence about two expected test failures is gone (nothing is expected to fail any more).
6. Known limits: the search bullet (as on /how-it-works) and the two-AI-calls bullet.
7. Known issues: the last sentence "Fixes are planned for version 3." became a block "Version 3, checked on 9 Dec by running the same messages through the current code (no AI call):" with 5 bullets. Each is checked by a test against the code: the manager message (C118) is now a hard rule; the other-country login (C112) is now the security rule (urgent); the personal-data message (C120) still fires no hard rule; "dollars" (C16) and "accountant" (C122) find their article, "branding" (C85) still doesn't; a busy demo makes a ticket and urgent handovers are marked.
8. Next steps: the first bullet is "Measure version 3: two counted runs and a held-out set on the 125 questions. It is built (…) but not yet measured."; the two bullets about the retry and the held-out run were folded into it.
9. Run it locally: the example run now reads "`npm run eval -- --label v3-practice` … a real eval run of all 125 cases: about 100 AI calls, 169,000 tokens and 52 minutes" (the runner's own estimate); the label list has `v3-practice`, `v3-counted-1`, `v3-counted-2` and `v3-heldout`; the held-out refusal sentence names all three held-out labels (the runner refuses all three); `npm run check:merge` is listed.

**PRD 4.1** (`tests/readme-v3.test.ts`): point 3 "Keyword search that picks the top 5 articles."; point 4 "One AI call (and one more try if its reply is refused or its quote fails the check) that answers only from those 5 articles and the last 2 turns of the chat. It must return the article ID and an exact supporting line for each article it cites, and code checks each line word for word (see 4.5). …"

## The placeholder, and the check that stops a merge on it
`npm run check:merge` (`scripts/check-merge.mjs`) exits 1 while any line in `README.md` or `lib/site-copy.ts` matches "Version 3's … : to come" (counted runs or held-out run), or still says "planned for version 3". It names each file and line. It is not part of `npm test`, `npm run check` or the scan, because until the runs exist it fails on purpose and would block every commit; it is tested on temporary files (`tests/check-merge.test.ts`, 7 tests), like `npm run check:launch`. Today it fails on 5 lines (README: 3; `lib/site-copy.ts`: 2, one of them the old "planned" sentence).

## What is left for after the counted runs
1. Replace every placeholder with the real version 3 results: README "How it's measured" (and the generated table block, which `tests/readme.test.ts` and `tests/how-it-works.test.tsx` pin to a version 2 report), "How it's tested" (AI bullet), the held-out line, and the `/how-it-works` paragraph plus "One is planned for version 3." Then `npm run check:merge` must pass.
2. README "What I'm proud of" still quotes version 2 numbers (they are true and labelled); decide whether version 3 numbers join them. The Known-issues block says "checked on 9 Dec"; the Next-steps bullet "Measure version 3" must go once it is measured.
3. HANDOFF and DECISIONS were **not** edited on `look` (v3 has its own notes there; editing both would conflict). At the merge: close the "Before version 3 is merged" notes of items 44, 45, 47, 49, 50, 51, log the 9 Dec wording approval in DECISIONS, and put `npm run check:merge` into the merge routine.
4. Real screenshots of a live conversation for the README and the access page (HANDOFF item 56): after the merge, as before.
5. Not touched, as the step said: anything that changes what is sent to the AI, its checks, search or counting.

## Things to know
- `v3-counted-1` finished while this step was open (Step 89): its numbers are **not** in the README or the page. They go in after counted run 2 and the held-out run, as the step says.
- The README mentions the access-page preview; the live site shows it only once `look` is merged.
- The "13 synonyms" in the README is counted from the code (14 on `main`, 27 now).

## One surprise
A stale build hid a deliberate break. I changed the hero animation from 600 to 700 ms to check that its test fails; the browser test still passed, twice. The built CSS did contain 700 ms, but Next had reused an older build when the file changed by one digit within the same second, so the test ran against the old site. After deleting `.next` the same break failed the named test ("the hero card's one motion runs once in 600 ms…": 700 received, 600 expected). So for any browser-test break, delete `.next` first; the final runs of this step were made from a clean build.

Related: that same test (mine, from Step 87) failed once in a full run with an empty list of animations, and passed 40 of 40 in repeats afterwards. I added one wait (the hero card must be on the page before the animations are read); the expected values are unchanged. The cause is my best explanation (the page was still the gate when it was read), not a proven one.
