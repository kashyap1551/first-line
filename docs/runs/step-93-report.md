# Step 93 report: AI upgrade, Phase A (11 Dec 2026)

Phase A is built and checked. **No AI was called and nothing was spent.** The branch `ai-upgrade` is pushed, not merged. Phase B waits for your `go STEP-93-B`.

## What was built
1. **Claude as a second provider** for the answer step. The setting `AI_PROVIDER` picks it; unset means Groq, so the live demo behaves as before. Without a Claude key the Claude steps stay off and say so. Every Claude call has a length limit and a size check, and writes one line with tokens, cost and time (never any text). Live calls are also limited to 2 at once and 200 a day, and a "too busy" reply is tried again twice. The Phase B batches are not under the daily limit: they have their own, 600 requests and $3 for the round.
2. **A new page, `/insights`**: asked → answered → confirmed Yes → handed over → unverified; top topics; why chats went to a person, week by week; gaps in the help articles; a "This is wrong" note on each item. The questions and replies come from the 10 December test run (110 asked, 53 answered, 36 confirmed, 50 handed over, 17 unverified, 7 off-topic). The days and clicks are invented, and the page says so.
3. **The gap finder**: code finds 8 questions that no help article answers. A draft will quote the customers word for word, take each fact from a real article sentence, and be marked "Draft, needs approval". There is no publish button.
4. **The Phase B script**, which refuses to run without your go.

**Topics and drafts are empty until Phase B**, and the page says so.

Pass bars, press release and cut order were written before any real run: [docs/AI-UPGRADE.md](../AI-UPGRADE.md). Nothing was cut.

## Your part before the go
1. **Label 40 questions** (about 15 minutes): [docs/step-93/topic-label-sheet.csv](../step-93/topic-label-sheet.csv), following [HOW-TO-LABEL.md](../step-93/HOW-TO-LABEL.md). Do it before the run, so your labels are your own.
2. **Claude API credit**: buy a small prepaid amount in the Anthropic Console and switch **auto-reload off** (your money rule of 7 Dec).
3. **The key**: add a line `ANTHROPIC_API_KEY=...` to `.env.local` yourself. I never open that file. Nothing goes into Vercel for Phase B.
4. **One choice, only if you want it stricter**: a Claude model may have no more wrong answers than your published run, `v3-counted-2` (4 of 125). The 9 December run had 2. If you want 2 as the limit, say so with the go.
5. Type **`go STEP-93-B`**.

## Phase B: what will run, and the cost
One command: `npm run ai:round -- all --go STEP-93-B`, in this order.

| Part | Requests | Expected cost | At most |
|---|---|---|---|
| Topic labels for the 110 questions (Haiku) | 110 | $0.006 | $0.023 |
| 5 help article drafts (Sonnet) | 5 | $0.054 | $0.176 |
| Check of the drafts (Haiku) | 5 | $0.001 | $0.004 |
| The 125 test questions on Haiku | 92 | $0.026 | $0.083 |
| Speed check, 10 questions on each model, live | 20 | $0.108 | $0.383 |
| The 125 test questions on Sonnet | 92 | $0.518 | $1.668 |
| **Total** | **324** | **about $0.71** | **$2.34** |

- 92 requests for 125 questions: code decides the other 33 without any AI.
- "At most" means every reply used its full length limit. A few retries come on top.
- **The $3 limit:** the script does not send anything that could take the total past $3.
- All but the speed check use Message Batches (half price). A batch usually finishes within an hour and can take up to 24.
- If the run stops, the same command carries on; saved replies are not paid for again. One gap: if the connection drops at the very moment a batch is being sent, it could be billed without the script knowing. Your prepaid credit is the hard stop.

**What you get back**
- `docs/step-93/comparison.md`: current model, Haiku and Sonnet against every bar, every FAIL, and a recommendation.
- `docs/step-93/blind-sheet.md`: the questions where they differ, without model names.
- `docs/step-93/drafts.md`: the 5 drafts for you to read against their sources.
- The topic score against your labels (`npm run ai:round -- agreement`, free).
- The exact cost, and `/insights` filled in.

Nothing switches by itself: the live model and `AI_PROVIDER` change only with your ok. The held-out run stays for later.

## Needs your approval before any merge
1. **Privacy page (not changed).** The new notes are stored in the visitor's browser, and the page does not mention them. Proposed sentence for "What stays in your browser": *"If you click "This is wrong" on the Insights page and write a note, the note is kept only in this browser too, and "Clear demo data" deletes it."*
2. **The new words on `/insights`** (all in `lib/insights-copy.ts`), and the new "Insights" menu link.
3. **README**: it does not mention `/insights` yet.
4. **Only if you later switch to Claude**: the privacy page and /how-it-works must first name Anthropic, say what it does with the data, and mention the per-call line.

## Left out on purpose
Recorded in [docs/DECISIONS.md](../DECISIONS.md) (11 Dec). The ones you might notice:
- `/insights` shows the demo set only, not the chats in your browser.
- "This is wrong" notes stay in that browser. Nobody else receives them.
- The 200-a-day cap counts separately on each running copy of the server, because the demo has no database.
- Only the Claude path has the new limits and the cost line. The Groq path is unchanged.

## Checks
- `npm run check`: 1,897 tests, code style, types and build pass (1,762 before this round).
- `npm run e2e`: 194 browser tests pass (Chrome's and Safari's engines).
- `check:launch`, `check:merge` and `scan` pass; no known vulnerabilities in the shipped packages. The scan now also catches Claude keys.
- Deliberate breaks: 25 (8 on the provider, 11 on the page, gaps, topics and notes, 6 on the Phase B script). Each made a named test fail, and each was undone.
- Tests cannot reach the network: any attempt fails the test.

## Things to know
- One expectation of mine was wrong and I corrected it: I expected the Claude library to send the key in a header named `x-api-key`; the installed version sends `Authorization: Bearer`, which its own code and Anthropic's upgrade notes confirm.
- No test from before this round changed its expected results. Existing browser tests gained the new page, and their setup gained invented values for the two new settings.
- Vercel will build a preview copy of this branch. It should show "The demo is closed right now."
- On a narrow phone the menu wraps and its second line starts with a "·". Cosmetic, left as is.
