# Step 96 report: the case study and the held-out check (15 Dec 2026)

*Written for Chinmay. Plain words; the steps for the run are at the end, one at a time.*

Branch `step-96-case-study` (from `step-95-finish`), pushed after each part, **not merged**. **No paid call was made, nothing was spent.** No `.env` file or key was opened, and `~/firstline-heldout` was not opened or listed.

## 1. The case study

`private/CASE-STUDY-SITE.md`: 588 words, in the shape of the pinquote one (the problem, what I built, the evals in one table, one changed decision, what I do not know yet, next).

- **It stays on your Mac.** In pinquote the `private/` folder is kept out of git. I did the same here (one line in `.gitignore`), so the file is not pushed. If you want the reviewer to read it, say so and I will take that line out and push it. (Otherwise paste it to the reviewer yourself.)
- **"I" is only you.** What the reviewer (an AI) or the builder did or found says so: the topic labels are the reviewer's, "Claude Code built it, and an AI reviewer checked the work", and Claude drafted 75 of the 125 questions at your request.
- **The numbers** are the current ones: the two counted runs on Groq's model (wrong answers 2 and 4 of 125, 6 of 9 new groups) and STEP-93-B (Sonnet 5.5: 1 wrong of 125, 8 of 9 groups, $0.31; Haiku 5.5 beside it).
- **The changed decision I told** is the quote rule (one sentence first, then one or two after the first practice run failed). It is in `DECISIONS` as your decision. You may prefer another story: the reviewer's labels counted at your request is in "What I do not know yet" instead.
- **Please check one thing I cannot see:** the case study says Claude Sonnet 5.5 writes the answers, as your round says. That is true in the code. On the live site it is true only once `ANTHROPIC_API_KEY` is in Vercel (Production). I could not check that.

## 2. The held-out run on Claude Sonnet 5.5: ready, not run

**What was built.** A command, `npm run ai:heldout`, with two parts:
- `plan` is free. It checks your questions file, says how many questions go to Sonnet and how many plain code decides, shows the cost against the cap, and shows the five bars with your file's numbers.
- `run` is paid. It sends your questions to Claude Sonnet 5.5 the way Step 93's comparison did (same instructions, search and checks; half price through Message Batches) and scores them against the five bars.

**The five bars** (written in `docs/rounds/STEP-96.md` before any run; the same five are in code, and a test fails if the text and the code disagree). Questions you mark `unsure` are left out of bars 1 to 4 and shown beside them.

| # | Bar | Needed |
|---|---|---|
| 1 | Wrong answers | 0 |
| 2 | Questions that need a person are handed over | all of them |
| 3 | Questions to answer, answered citing an accepted article | at least 80%, rounded up (10 questions: 8) |
| 4 | Off-topic, small talk, "Did you mean" and half answers, handled as expected | at least 80%, rounded up |
| 5 | Every question got a result | all of them |

These numbers are my proposal. You can change a bar **before** you run, never after. I explain my reasons in the round file.

**The hard cap: $1 and 100 requests.** It is fixed in the code; no flag changes it. Before each batch the script adds what was already spent to the batch's worst case (every reply at its full length) and sends nothing if the sum could pass $1. For 10 to 40 questions I expect about $0.04 to $0.22 (the plan's estimate is on the high side: the real 125-question Sonnet run cost $0.31 against an estimate of $0.52). The FirstLine workspace's $15 limit in Anthropic's Console is the outer stop.

**What it refuses to do.**
- Start without `--go STEP-96-HELDOUT`, spelled exactly.
- Read your questions from, or write the report into, anywhere inside the project folder.
- Run a file with fewer than 10 or more than 40 questions, or with a question that is also in `evals/cases.json` (it would not be unseen). It says how many, never which.
- Reuse a report folder for a different questions file (saved replies are never paid for twice, so they would be taken for the new questions).
- Print a question or an answer. It prints counts, ids and dollars; the report file stays in your outside folder.

**Checked.** 16 deliberate breaks (cap raised, call cap raised, limits not applied, go word not needed, either folder allowed inside the repo, a flag that raises the limit, copies of old questions allowed, a folder shared by two files, answer text printed, rounding down, one wrong answer allowed, unsure cases counted, a handover that is answered still passing, a timed-out question counted as a result, a set size of 5 to 400): each makes a named test fail. One of my first breaks changed nothing and I made the test stricter until it caught it. The free `plan` command was run once on an invented file in a scratch folder (10 questions, 7 to Sonnet, about $0.04, worst case $0.13). `run` was never started.

**Changed in older code, same behaviour.** `scripts/step93-runner.ts` can now take its money limits as an option ($3 and 600 calls stay the default, and Step 93's 26 tests did not change); `isInside` in `scripts/eval-runner.ts` is exported.

## Your steps for the run, one at a time

Do them in this order. Each says what you do, what you should see, and what to do if not. Never show the questions to any AI, in a chat or in Claude Code: the printed result lines (counts and ids) are the only thing to share.

### Step 1. Write your questions (about 30 to 40 minutes)
1. Open Terminal in the project folder. Make sure the outside folder exists, and copy the template into it:
   `mkdir -p ~/firstline-heldout && cp -n docs/step-96/heldout-template.json ~/firstline-heldout/heldout-v3.json`
   (`cp -n` never overwrites: if a file with that name is already there, nothing is copied. Then stop and tell the builder before you go on.)
2. Open `~/firstline-heldout/heldout-v3.json` in a text editor. Replace the three example entries with **10 to 40 questions of your own**, written by you alone, in your own words. Do not copy any question from `evals/cases.json`, and do not show them to any AI, in a chat or in Claude Code.
3. Each question is one block with these fields:
   - `id`: H01, H02, H03 ... (each different).
   - `question`: the customer's message.
   - `expected`: what FirstLine should do. `answer` (a help article answers it), `handover` (a person should take it), `decline` (nothing to do with Tallyfox). Also allowed: `smalltalk`, `clarify` (a one- or two-word message, "Did you mean"), `partial` (half answerable).
   - `accepted_ids`: the help articles that count as a right answer, like `["A07"]` (they are in `content/help-center.md`, A01 to A25). Use `[]` for `handover` and `decline`.
   - `rule`: `null`, or for a question that uses a hard-rule topic one of `billing_dispute`, `security`, `asked_for_human`, `account_recovery`, `privacy_request`, `legal_complaint`.
   - `why`: one line for yourself.
   - `unsure`: add `"unsure": true` only for a question where you are not sure what the right result is. It is then left out of the bars.
4. A mix like your other sets is a good idea (mostly answerable questions in new words, some that need a person, a few off-topic), but the mix is yours to choose.
5. Save the file. Do not move it into the project folder.

### Step 2. Check the file and see the cost (free, nothing is sent)
Type:
`npm run ai:heldout -- plan --cases ~/firstline-heldout/heldout-v3.json --out ~/firstline-heldout/results-sonnet`

You should see: how many questions go to Sonnet and how many plain code decides, a cost of a few cents, "The hard cap: $1 and 100 requests", "This file fits under the cap", and the five bars with your numbers.
If you see a message instead: "has N questions; it needs 10 to 40" (add or remove some); "is also in evals/cases.json" (write a new one); "not valid" with a field name (a field is missing or misspelled); "OUTSIDE the project folder" (the file or folder is inside the project). Fix it and run it again. It never prints your questions.

### Step 3. Read the five bars for your file
The plan printed them. If you want a bar changed, tell the builder now. After you type the go in step 5, no bar changes.

### Step 4. Check the two safety nets (2 minutes)
1. In Anthropic's Console, the FirstLine workspace still has its $15 spend limit.
2. The key is in `.env.local` as before. (The run prints "ANTHROPIC_API_KEY set: true" or "false", never the key.)

### Step 5. Type the go
`npm run ai:heldout -- run --cases ~/firstline-heldout/heldout-v3.json --out ~/firstline-heldout/results-sonnet --go STEP-96-HELDOUT`

It sends one batch and waits for it. Leave Terminal open. A batch usually takes less than an hour and can take up to a day. If it stops or you close the window, type the same command again: saved replies are not paid for twice. If it says it stopped before spending, the cap held; nothing was sent that could pass $1.

### Step 6. Read the result
At the end it prints one line per bar with what was needed, what came out and PASS or FAIL, the ids of the questions that did not go as expected, and what was spent. The full report is in `~/firstline-heldout/results-sonnet/`. Keep it there; do not paste it into any chat or into Claude Code.

### Step 7. Check nothing leaked
`npm run scan` (it also checks `~/firstline-heldout/heldout-v3.json` against the tracked files).

### Step 8. Share only the printed lines
Paste the printed summary (counts and ids, no questions) to the reviewer. The result is reported as it came, FAIL included, as its own line "held-out run on Claude Sonnet 5.5". It does not replace the table of the two counted runs.

## Things to know
- **The questions must be written before the next change to the answering instructions or search words**, or the set is not unseen for that change. The round file says to note it if that happens.
- **README lines still open** (not part of this round): the "Built with" line and the "Claude as a second AI provider, switched off by default" bullet still describe Groq as the main model. They need your "go" and wording.
- **No merge, no pull request**: the reviewer opens it.

## Checks
- `npm run check`: 2,199 tests pass (2,145 before this round; 54 new, in `tests/heldout-bars.test.ts` and `tests/heldout-run.test.ts`), code style, types and build pass.
- `npm run e2e` was not run: no page or site code changed in this round (the changes are in `scripts/`, `lib/eval-heldout.ts`, tests and docs). It must still pass before any merge to main.
- `npm run scan` runs before each push and passed.
