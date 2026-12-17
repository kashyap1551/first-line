# Handoff, 17 Dec 2026

FirstLine is a demo AI support agent. The owner, Chinmay, is a business student: report in plain words. Live site: https://first-line-sand.vercel.app, deployed from `main`. Read CLAUDE.md first.

## Branches
- **`main`** (`2cd8e61`): everything through Step 111. This is what is live, so the live site does not show Step 112 yet.
- **`step-112-polish`** (`e0c0790`): Step 112, pushed, not merged.
- **Current: `step-113-docs`**, pushed, not merged. It was made from `step-112-polish`, so it contains Step 112: merging this one branch brings both.
- **Never check out or push `step-96-case-study`** (old, unmerged): its secret scan opens the held-out folder.

## Done on 16 Dec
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
- 109: held-out result recorded (PR #26)
- 110: public front door and the case-study link in the footer (PR #25)

## Done on 17 Dec
- 111: the README's top picture is the public front door (PR #28)
- 112: final polish before applications: the "Still being built" line, the new sentence on the code box, two buttons under the headline ("The demo" and "Access code"), dead ends fixed. `docs/rounds/STEP-112.md`
- 113: the README describes the front door as Step 112 leaves it, the phone picture shows Claude Sonnet 5.5's answer, one page of interview notes in `private/INTERVIEW-NOTES.md`, this file. `docs/rounds/STEP-113.md`

## Held-out test: done
The owner ran it once on 16 Dec 2026, with Claude Sonnet 5.5: **10 of 10 right, 0 wrong, 3 handed over** (none unneeded), **$0.0596**. There is nothing to run.

The 10 questions were written by the reviewer (an AI), at the owner's request, and the builder has never seen them. Say so wherever the result appears; never "written by the owner". 10 questions is a small set: a first sign, not proof. Details: `docs/runs/step-109-heldout-report.md`.

## Waiting
**Owner**
- Merge `step-113-docs` (Steps 112 and 113 together). `npm run e2e` first.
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

**Builder:** nothing assigned. Noticed: the README's "How it's tested" gives the counts of 10 Dec (1,762 tests, 182 browser runs). On 17 Dec it is 2,315 and 462.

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
**Step 114.**

Older history: `git show 63ca4c2:docs/HANDOFF.md`. Decisions: `docs/DECISIONS.md`.
