# Overnight report, 15 December 2026

All four steps are done. Everything is pushed to `ai-upgrade`; nothing is merged. The one paid run cost **$0.41** of its $3 limit.

| Step | Done | Commits | Cost |
|---|---|---|---|
| 1. Check and commit the label sheet, run STEP-93-B | Yes | `1672232`, `59dfb1b`, `71a1c93`, `0d1d1b5`, `07ea441`, `07714c8` | $0.41 |
| 2. Three pictures and a README section | Yes (words are a draft) | `b1b16ce` | $0 |
| 3. Accessibility scan and fixes | Yes | `7a096c5` | $0 |
| 4. This report | Yes | the commit that adds this file | $0 |

## 1. The paid run, against the bars written before it
Detail: [runs/step-93-phase-b.md](runs/step-93-phase-b.md).

- **Topic labels: PASS**, 38 of 40, against the reviewer's labels.
- **Article drafts: open.** Code and the grader found no unsupported fact; your reading of the five is still to do.
- **Answer model:** Sonnet 5.5 meets all four conditions (1 wrong answer of 125 where 2 were allowed, 8 of 9 new groups, 1.9 seconds). Haiku 5.5 does not (4 wrong; 23 of 27 answer cases). **Nothing was switched.**
- The sheet was clean before the run: 40 rows, only the label column filled, every label one of the nine.

## 2. Pictures and README
[desktop-hero.png](pictures/showcase/desktop-hero.png) (home page), [desktop-new.png](pictures/showcase/desktop-new.png) (Insights), [phone.png](pictures/showcase/phone.png) (customer chat). Local build, no AI call. The README has a new section, "What is new in this version", marked as draft words.

## 3. Accessibility
Every page and the main filled screens, light and dark, computer and phone, in Chrome's and Safari's engines. Two problems, both fixed:
- **How it works, on a phone:** the results table could not be scrolled with a keyboard (serious).
- **A mistyped address:** the built-in "not found" page had no main area (moderate). The site now has its own.

## What you need to decide
1. **Switch answering to Sonnet 5.5?** It passed your rule. My suggestion: not yet. Approve the privacy wording first, and run the held-out questions on it, because these results are one run on questions the search was tuned on. It costs about 0.7 US cents per AI question; today's model is free.
2. **Do the reviewer's labels count** for the topic bar? The bar says your own hand labels.
3. **Read the five drafts:** [step-93/drafts.md](step-93/drafts.md). Two are search misses, not missing articles (branding, subscription receipt).
4. **Approve or change the new words:** the README section (no automatic check stops it going live), the Insights page, "Page not found" with "Go to the start page", the table's screen-reader name "Table of test results".
5. **Privacy page (not changed).** Proposed sentence: *"If you click "This is wrong" on the Insights page and write a note, the note is kept only in this browser too, and "Clear demo data" deletes it."*
6. **Confirm my overnight choices:** the entries of 15 December in [DECISIONS.md](DECISIONS.md) marked "builder's overnight choice".

## Things to know
- **One browser test failed once.** In the first full run, Safari's engine found one script on `/insights` without its security tag (nonce). It then passed 30 of 30 times alone and in the second full run (226 of 226). I did not find the cause and did not change the test.
- **Your rules.** I did not open `.env` files or the held-out folder. Two of the project's own tools read them by themselves: the run script and the site's build load `.env.local`, and the check before each push compares files with the held-out questions. Neither prints what is in them. The access code was never typed; local tests use their invented one.
- Phase B ran in four parts so each could be checked and committed, and I prepared steps 2 and 3 while batches were waiting.
- On a phone the menu wraps and its second line starts with a "·". It shows in `phone.png`. Small fix if you want it.
- GitHub's own run of the checks on this branch: not looked at.

## Last checks
`npm run check` (1,903 tests, code style, types, build), `npm run e2e` (226, second run), `check:launch`, `check:merge` and `scan` pass.

## Answers (15 Dec, the reviewer, recorded in Step 95)
1. Switch to Sonnet 5.5: done in Step 94 (the privacy words were approved, the key is typed by Chinmay in Vercel).
2. **The reviewer's labels count** for the topic bar, with a note that they are the reviewer's, at Chinmay's request.
3. **The 5 drafts pass:** 0 facts that are not in an article.
4. **Approved by the reviewer:** the README section, the Insights words, "Page not found" with "Go to the start page", and the table's name "Table of test results". Their draft marks are cleared.
5. **The privacy sentence about the "This is wrong" note is approved** and is on the privacy page now.
6. **The builder's overnight choices are confirmed.**
