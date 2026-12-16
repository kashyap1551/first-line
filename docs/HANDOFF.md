# Handoff, 16 Dec 2026

FirstLine is a demo AI support agent. The owner, Chinmay, is a business student: report in plain words. Live site: https://first-line-sand.vercel.app, deployed from `main`. Read CLAUDE.md first.

## Branches
- **Current: `handoff-1216`**, pushed, not merged: `main` plus this file and one `.gitignore` line. Merge it, or branch from it.
- **`main`** (`63ca4c2`): everything through Step 107.
- **Never check out or push `step-96-case-study`** (old, unmerged): its secret scan opens the held-out folder.

## Done today
- 97: home-page card shows a Claude reply
- 98: walked the site, fixed the top 5 problems
- 99: Fin's 24-hour fact, with its source
- 100: held-out runner built
- 101: AI cost model
- 102: every README and PRD number traced
- 103: user-test kit
- 104: flaky tests fixed
- 105: held-out folder closed to every other tool
- 106: reviewer-approved wording
- 107: "Latest test run" on README and How it works
- 108: case study updated; interview script also written (both in `private/`)

## Waiting
**Reviewer**
- Approve `private/CASE-STUDY-SITE.md` (DRAFT).
- Decide three "written by hand" sentences: end of `docs/rounds/STEP-107.md`.

**Owner**
- Confirm `ANTHROPIC_API_KEY` is set in Vercel. No record that it is; without it Groq answers.
- Hand-score the two version 3 test runs.
- Send `private/user-test/1-recruiting-message.md`.
- If the case study is already online, change "23-request" to "10-question" there.
- Held-out test, not run yet. Write `~/firstline-heldout/heldout-v3.json`, have `ANTHROPIC_API_KEY` in `.env.local`, then type:

```
cd ~/Desktop/first-line
npm run heldout            # free dry run
npm run heldout -- --go    # paid: about $0.50, stops at $1
```

**Builder:** nothing.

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
**Step 109.**

Older history: `git show 63ca4c2:docs/HANDOFF.md`. Decisions: `docs/DECISIONS.md`.
