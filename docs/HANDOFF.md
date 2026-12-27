# Handoff, night of 27 to 28 Dec 2026

FirstLine is a demo AI support agent. The owner, Chinmay, is a business student: report in plain words. Live site: https://first-line-sand.vercel.app, deployed from `main`. Read CLAUDE.md first.

## Branches
- **`main`** (`0bb4dea`): what is live.
- **`overnight-1227`**, pushed, not merged. Made from `main`. Steps 116 to 123: walk-throughs, attempts to break it, a comparison, repairs, a guided try without a code, a second walk. `docs/rounds/`, `docs/SCORECARD.md`.
- **Current: `week-1228`**, pushed, not merged. Made from `overnight-1227`, so merging it brings both. Steps 124 to 126.
- **Never check out or push `step-96-case-study`** (old, unmerged): its secret scan opens the held-out folder.

## "Try it with your own articles": built and switched off
`/own`. On only when `OWN_ARTICLES_ENABLED` is exactly `true`; it is not set anywhere but the second test server. The owner agreed to the feature, not to switching it on. Before that, in this order:
1. The owner decides on the AI's instructions, which name Tallyfox (`private/PROPOSALS-1228.md`, 1).
2. The paid test, only on the owner's go: `npm run own-test -- --go OWN-125` (cap $0.50; `docs/rounds/STEP-125.md`). `npm run own-test` alone is free.
3. The privacy page's new words (`private/PROPOSALS-1228.md`, 2).

How it works: the articles live in the tab's sessionStorage; the browser picks the articles for a question with the server's own search and sends only those (`lib/own-request.ts`); the server checks them (`readOwn`) and runs the usual answer step. Walks: `docs/rounds/STEP-126.md`. New words: `docs/WORDS-1228.md`.

## Open after the night of 27 Dec
- Four problems rated 3 or 4 remain (taken-over account, no customer identity): the last section of `docs/rounds/STEP-122.md`.
- A saved chat ending in a long reply shows it after 2.7 s on a slow phone (bar 2.5 s).
- New words are DRAFT: `docs/WORDS-1227.md`.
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
**Step 127.**

Older history: `git show 63ca4c2:docs/HANDOFF.md`. Decisions: `docs/DECISIONS.md`.
