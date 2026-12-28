# Handoff, 28 Dec 2026

FirstLine is a demo AI support agent. The owner, Chinmay, is a business student: report in plain words. Live site: https://first-line-sand.vercel.app, deployed from `main`. Read CLAUDE.md first.

## Branches
- **`main`** (`0bb4dea`): what is live. Nothing was added to it on 28 Dec.
- **`overnight-1227`**, pushed, not merged. Made from `main`. Steps 116 to 123: walk-throughs, attempts to break it, a comparison, repairs, a guided try without a code, a second walk. `docs/rounds/`, `docs/SCORECARD.md`.
- **Current: `week-1228`**, pushed, not merged. Made from `overnight-1227`, so merging it brings both. Steps 124 to 135.
- **Never check out or push `step-96-case-study`** (old, unmerged): its secret scan opens the held-out folder.

## Evening of 28 Dec (Steps 132 to 135; plan by the reviewer, an AI, not the owner)
- 132: the privacy page was held against the code sentence by sentence and repaired (`docs/rounds/STEP-132.md`). Its GitHub run was red (one old browser test); fixed in 133.
- 133: "Intercom" and "Fin" explained where first named, the results table fits a phone, angry messages get a kind reply from code (`docs/rounds/STEP-133.md`).
- 134: the 15 hardest interview questions, `private/HARD-QUESTIONS.md`.
- 135: `private/LOOK-1229.html`, live and new side by side, ending "Merge it? Yes or no". **The owner has not answered.**
- **Run the browser tests before every push of a change of words** (`npm run e2e`): the complete checks don't include them.

## "Try it with your own articles": built and switched off
`/own`. On only when `OWN_ARTICLES_ENABLED` is exactly `true`; it is not set anywhere but the second test server. The owner agreed to the feature, not to switching it on.

Done on 28 Dec (Steps 127 to 131; the plan and the yes to the wording are the reviewer's, an AI, not the owner's): its own AI instructions (the demo's unchanged), the menu's inbox and bill and the privacy page about the visitor, the small findings, the paid test brought up to date, a second walk and its repairs.

Before switching it on:
1. The paid test, only on the owner's go: `npm run own-test -- --go OWN-125` (cap $0.50, expected about $0.14; `docs/rounds/STEP-130.md`). `npm run own-test` alone is free.
2. The owner's decision, after reading `private/NOON-1228.md`.

How it works: the articles live in the tab's sessionStorage; the browser picks the articles for a question with the server's own search and sends only those, at most 10 (`lib/own-request.ts`); the server checks them (`readOwn`) and runs the usual answer step with `OWN_PROMPT`. The menu and the pages that change read the setting on each visit (`app/components/own-on.ts`). Walks: `docs/rounds/STEP-126.md` and `STEP-131.md`. New words: `docs/WORDS-1228.md`.

## Also changed on this branch, seen by every visitor once merged
"Waiting for your Yes or No" (chat) and "Waiting for a Yes or No" (company pages) in place of "Unverified", with four new README pictures. It replaces words the owner had approved.

## Open
- Proposals for the owner: `private/PROPOSALS-1228.md` (5: the demo's daily count; 4 is done on this branch), `private/PROPOSALS-1229.md` (8 to 11).
- Own articles answers in English only, from English articles. What the second walk rated 2 or less: `docs/rounds/STEP-131.md`.
- Four problems rated 3 or 4 remain from 27 Dec (taken-over account, no customer identity): the last section of `docs/rounds/STEP-122.md`.
- A saved chat ending in a long reply shows it after 2.7 s on a slow phone (bar 2.5 s).
- New words are DRAFT: `docs/WORDS-1227.md`, `docs/WORDS-1228.md`.
- Proposed hard-rule change (not made): `private/PROPOSALS-1227.md`.

## Held-out test: done
The owner ran it once on 16 Dec 2026, with Claude Sonnet 5.5: **10 of 10 right, 0 wrong, 3 handed over** (none unneeded), **$0.0596**. There is nothing to run.

The 10 questions were written by the reviewer (an AI), at the owner's request, and the builder has never seen them. Say so wherever the result appears; never "written by the owner". 10 questions is a small set: a first sign, not proof. Details: `docs/runs/step-109-heldout-report.md`.

## Waiting
**Owner**
- Read `private/MORNING-NEW-VERSION.md`, then decide whether to merge `overnight-1227`. `npm run e2e` first.
- Confirm `ANTHROPIC_API_KEY` is set in Vercel. No record that it is; without it Groq answers.
- Hand-score the two version 3 test runs.
- Send `private/user-test/1-recruiting-message.md`.
- The case study is online. If it still says "23-request", change that to "10-question".

**Reviewer**
- Approve `private/CASE-STUDY-SITE.md` (DRAFT).
- Decide three "written by hand" sentences: end of `docs/rounds/STEP-107.md`.
- New words for two lines the held-out run made out of date: How it works says the version 3 held-out run "comes after the launch" (`lib/site-copy.ts`), and README and How it works say "Latest test run: Claude Sonnet 5.5, 15 Dec 2026" (`lib/published-report.ts`).
- New words, if wanted, for two places that still call the whole site private, now that the front door is public: the browser tab "FirstLine: private demo", and the Impressum's "a private portfolio project ... shared by invitation" (both in `lib/site-copy.ts`).
- Read Step 113's new README words: the top picture's description, the "Live demo" line and "What you can try". They are the builder's and not marked DRAFT.

**Builder:** nothing assigned.

## Standing rules
- No paid AI calls without the owner's go word.
- Never read `.env` files or print their values.
- Never open, list or read `~/firstline-heldout`. Only the owner runs `npm run heldout`.
- New public words stay DRAFT until approved. Log the reviewer's approvals as the reviewer's (an AI), never as the owner's.
- Never edit `evals/cases.json` or `evals/hand-scores/`.
- Never log what a visitor types.
- Never commit `private/`; stage files by name.
- Commit as `257561071+kashyap1551@users.noreply.github.com`.
- `npm run check` before a commit, `npm run scan` before a push, `npm run e2e` before a merge.
- No push or merge without "go". No force-push, no deleting branches. `gh` is not installed.

## Next round
**Step 132.**

Older history: `git show 63ca4c2:docs/HANDOFF.md`. Decisions: `docs/DECISIONS.md`.
