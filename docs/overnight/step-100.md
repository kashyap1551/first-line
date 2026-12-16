# STEP-100: the held-out run, ready to go (16 Dec 2026, overnight branch `overnight-1216`)

Written for Chinmay. This file was written **before** any code or test of the step. The report is at the end.

## What the owner asked for
A runner for his held-out questions. He types one command; it reads his folder at run time; it prints only totals (right, wrong, handed over, cost), never the text of a question. A cap and a dry run (what it would cost) are included. It is tested only on a fake folder made in a temporary directory. The command goes in `docs/MORNING.md`.

## Rules I keep (they are from the round and CLAUDE.md)
- I never open, list or read `~/firstline-heldout`. The runner reads it when the owner runs it, not me and not the tests.
- No paid AI call tonight: every test uses a fake AI. No `.env` file is opened.
- Never log what a visitor types: the runner prints totals only, on every path including errors.
- AI only reads text and writes wording; plain code decides and counts. So "right", "wrong" and "handed over" come from the same code the published runs use (`verdict()` in `lib/eval-score.ts`, the real answer step, the real quote check), not from the AI.

## The design (decisions I made, to be confirmed)
- **Command:** `npm run heldout` is the dry run (free, needs no key, sends nothing). `npm run heldout -- --go` is the real run (paid, Claude Sonnet 5.5, the model the site answers with).
- **Where it reads:** `--folder <path>` (default `~/firstline-heldout`) and `--file <name>` (default `heldout-v3.json`, the newest held-out file the project already knows). The file has the same format as `evals/cases.json` and goes through the same checks (`readCases`), whose messages never repeat a question or a value. A folder inside the repo is refused (a held-out file must never sit in the repo).
- **Prints only totals:** the file name, how many questions, right, wrong answers, handed over (and how many of those were unneeded), other misses, AI calls, cost, the cap. No question, answer, quote, article, case number or file content, on any path.
- **Right / wrong / handed over mean what they mean in the published runs:** right = the outcome the answer key expects; wrong = an answer when something else was expected, or an answer citing an article outside the accepted ones; handed over = the product passed the question to a person (right or not); other misses = everything else that is not right (missed, unneeded handover, timed out, no AI reply).
- **Cap:** `--max-usd` (default 1.00). Before every AI call the runner works out the most that call could cost (the request's size, every byte counted as a token, plus 1,000 for what the service adds, and the reply at the step's maximum of 2,000 tokens, at Sonnet's prices); if what is already spent plus that is over the cap, it stops, prints the totals so far, says it stopped at the cap, and exits with code 2.
- **Dry run:** counts the questions the code answers by itself (hard rules, small talk, "Did you mean": no AI call), the ones that need the AI, and prints the most the whole run could cost (every AI question using a call and its one retry, at the worst case above) next to the cap, and says so if the cap is lower than that.
- **Nothing is written to disk.** The runner prints and exits.

## Pass bars (all must hold, each by a named test)
1. **Totals worked out by hand.** On a fake folder of 8 invented questions covering every outcome, the printed right, wrong, handed over, unneeded and other counts equal the counts I wrote down before coding, and the cost equals the hand-worked sum of the fake replies' token counts at Sonnet prices.
2. **Never a question's text.** With a unique marker word in every fake question, the whole printed output (normal run, dry run, cap stop, invalid file, invalid JSON, a failing AI whose error message contains a question, a missing key) contains none of them, nor any reply, article or case number. One exception, decided while building: when a file breaks the case checks, the message names the case number and the field (for example `H12: unknown field "x"`), because the owner needs that to fix his file; it never contains the question or a value.
3. **The cap holds.** With a cap that allows exactly N calls, exactly N calls are made, the totals so far are printed, the exit code is 2 and the message says it stopped at the cap. A cap of 0 or below, or one that is not a number, is refused before anything is read.
4. **The dry run sends nothing and needs no key.** The fake AI throws if it is called; the dry run still prints the counts and the at-most cost; the at-most cost equals the hand-worked formula for a request of known size (3,000 bytes, 500-token maximum reply, Sonnet: (3,000 + 1,000) × $2 + 500 × $10 per million = $0.013).
5. **No run without `--go`.** Without it nothing is sent even if a key is set. With `--go` and no key: a clear message, no call, exit code 1.
6. **The folder rules.** A folder inside the repo, a missing file, a file that is not valid JSON and a file that breaks the case checks each end with a short message that has no question in it and no call made.
7. **Nothing written.** The fake folder and the repo are byte-for-byte the same after a run.
8. `npm run check` is green; no paid call; nothing from the owner's real folder touched.

## Report (written after the work)

**Done. All eight pass bars hold. `npm run check` passes (2,171 tests: 25 new). No AI call, nothing spent, no `.env` file opened, nothing from `~/firstline-heldout` touched.**

| Pass bar | Result | The named tests (`tests/heldout-runner.test.ts`) |
|---|---|---|
| 1 Totals by hand | held: right 5, wrong 1, handed over 2 (1 unneeded), other misses 2, 5 AI calls (1 without a reply), $0.0120 | "the held-out run: totals worked out by hand" |
| 2 Never a question's text | held on the normal run, a run where every call fails with an error that quotes the question, the dry run, a cap stop, a missing key, bad JSON and a folder inside the repo | "the output never contains a question, a reply, an article or a case number" (4 tests) |
| 3 The cap | held: with room for exactly two calls, exactly two were made, exit code 2; a little more room and a third was made; caps of 0, -1, abc, empty and NaN refused | "the cap" (7 tests) |
| 4 Dry run | held: sends nothing, needs no key; at-most = 2 × the worst case of each AI question's first request; the worst case of one call by hand is $0.013 | "the dry run sends nothing and needs no key" (4 tests) |
| 5 No run without `--go` | held; `--go` with no key (or only spaces) says so and sends nothing | "no run without --go" (3 tests) |
| 6 Folder rules | held: inside the repo, missing file, not JSON, breaks the case checks, default folder and file, unknown option | "the folder rules" (5 tests) |
| 7 Nothing written | held: the fake folder is identical after a run, and the source has no file-writing call | "nothing is written" |
| 8 Check green | held | `npm run check` |

**Deliberate breaks, each failed named tests, then restored:** the dry run printing the first question (3 tests failed); the cap check removed (1); the dry run falling through to a real run (5); a file-writing import added (1).

**Also tried by hand, on a fake folder in a temporary directory (never the owner's):** the real command path (`scripts/heldout.ts` through the same `node -e` wrapper as `npm run eval`, without loading `.env.local`): the dry run printed its lines; `--go` without a key refused with exit 1; a folder inside the repo was refused.

### What was added
- `scripts/heldout-runner.ts`: the logic (all outside access goes through `HeldoutIo`).
- `scripts/heldout.ts`: the thin wiring to the real folder, the real key and the Claude API. Any unexpected error prints one fixed sentence (never the error's own text, which could hold a question).
- `package.json`: `npm run heldout`.
- `tests/heldout-runner.test.ts`: 25 tests.

### Choices I made (also in DECISIONS), for the owner to confirm
1. The default file is `heldout-v3.json` (the newest held-out file the scan script already knows). Another name: `--file`.
2. The file is read in the same format and with the same checks as `evals/cases.json`. I did not open a real held-out file, so if his file has any other shape the run will stop with a "not valid" message and send nothing.
3. A file that breaks the case checks gets a message with the case number and the field (so he can fix it), never the question.
4. Default cap $1.00. The "most it could cost" is deliberately pessimistic (every byte a token, every reply at the 2,000-token maximum, every question retried): for a set where 85 questions need the AI it would show about $6, while the measured cost is $0.0067 a question, about $0.57. The run only stops if what is already spent plus the worst case of the *next* call is over the cap, so a $1.00 cap lets such a run finish.
5. Live calls, one at a time, not the Batch service: a few minutes for 100 or so questions, and one command with no waiting for a batch to finish. (Batch would halve the price; it is not worth the extra moving parts for a run this small.)
6. Cases run in the order of the file; if it stops at the cap, the totals are for the questions run so far and say so.

### What I could not check
The paid path has never run (no paid calls tonight). It uses the same request body as the batch runs and the live site, so I expect it to work, but the first real run is the real test. The dry run is the cheap way to see the numbers first.
