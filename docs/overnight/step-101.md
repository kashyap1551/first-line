# STEP-101: cost at real traffic (16 Dec 2026, overnight branch `overnight-1216`)

Written for Chinmay. Written **before** any code or test of the step. The report is at the end.

## What the owner asked for
From the token counts in our saved test logs, a cost model: cost per question, per confirmed resolution, and per 1,000 conversations at three handover rates, compared with Fin's $0.99 per resolution. A script plus a table. No AI calls.

## The data I use (saved files only; no network, no AI call)
- `docs/step-93/compare-sonnet.json`: the 15 Dec run of Claude Sonnet 5.5 on the 125 test questions: what each question ended as (answered, handed over, small talk, "Did you mean", off-topic) and the token counts of **each call** (`usage.calls`: input, cached, output tokens, with the question's id).
- `docs/step-93/spend.json`: the money ledger of that round, used only to check my arithmetic against what was actually charged.
- Prices: `lib/ai-config.ts` (Sonnet 5.5: $2 in, $10 out per million tokens), at the live price, not the Batch price (the site calls live; the saved run used the Batch service at half price, which does not change the token counts).

## The model (simple on purpose; every assumption is stated in the output)
1. One conversation = one customer question. (Follow-ups would add calls; the demo bills a chat, and most chats are one question.)
2. From the saved run, three kinds of conversation, each with its measured mean AI cost: **answered** (the AI answered), **handed over** (to a person; some by a hard rule in code at $0, some after an AI call), **other** (small talk, "Did you mean", off-topic; mostly $0).
3. The **handover rate** h is the lever. Of the conversations that are not handed over, the answered / other split stays as measured (60 : 20).
4. Cost of 1,000 conversations = 1,000 × [ h × mean cost of a handover + (1 − h) × (answered share × mean cost of an answer + other share × mean cost of an "other") ].
5. The **confirmed resolutions** = answered conversations × the confirm rate. The confirm rate is **not measured** (no real customers): the base case is 60%, the invented clicks of the demo's Insights page (6 Yes in 10 answers), with 40% and 80% shown.
6. **Cost per confirmed resolution** = the cost of *all* 1,000 conversations (handovers and small talk included) ÷ the confirmed resolutions. It is what it costs to produce one billable result.
7. **Fin's bill for the same 1,000 conversations** = every answered conversation counted as a resolution (confirmed, or assumed after a customer goes quiet) × $0.99. That is Fin's rule as its pricing page states it; it is an upper bound on what Fin would bill, because a handed-over conversation is not a resolution.
8. The **three handover rates**: 20%, 36% (the test set's own: 45 of 125) and 50%.
9. Only the answer step's AI cost. Not hosting, not development, not support. Fin's $0.99 pays for a whole product; the comparison is about the AI cost of producing a result, nothing more.

## Pass bars (each by a named test, `tests/cost-model.test.ts`)
1. **Reconciles with the ledger.** The sum of every call's cost at live prices equals twice what the ledger charged for the two Sonnet compare entries at Batch price ($0.302636 + $0.003523 = $0.306159, so $0.612318) to within a hundred-millionth of a dollar. (Same tokens, Batch is exactly half.)
2. **Hand-worked fixture.** A 7-question fixture whose per-path means, 1,000-conversation cost, confirmed resolutions, cost per confirmed resolution and Fin bill I worked out by hand before coding: answered mean $0.004, handover mean $0.0011, other mean $0.00095; at h = 50% and confirm rate 50%: $1.94 per 1,000, 150 confirmed, $0.012933 per confirmed, Fin $297.
3. **The real counts.** 125 questions: 60 answered, 45 handed over (18 in code with no AI call, 27 after an AI call), 20 other (8 small talk, 7 "Did you mean", 5 off-topic); 93 AI calls; the test set's handover rate is exactly 36%.
4. **The model's price agrees with the measured one.** The mean cost of an AI call in the saved run is within 3% of the $0.0067 the live speed check measured (docs/SPEND-GUARD.md).
5. **The table cannot drift.** The committed `docs/overnight/step-101-cost-model.md` equals what the script prints from the saved files.
6. **No AI call, no network.** The script and library import no AI client and call no `fetch`; the tests read only saved files.
7. `npm run check` green.

## Report (written after the work)

**What you get.** One command, `npm run cost-model`, prints the table below from the saved test logs. It is free: no AI call, no network. The full page, with every assumption, is [step-101-cost-model.md](step-101-cost-model.md).

**The answer in one line:** at these rates the AI costs about half a cent a question and 1.4 to 2.1 cents per confirmed resolution, against Fin's $0.99 per resolution.

| Handed over to a person | AI cost per question | AI cost per 1,000 conversations | Confirmed resolutions per 1,000 | AI cost per confirmed resolution | Fin's bill for the same 1,000 |
|---|---|---|---|---|---|
| 20% | $0.0052 | $5.19 | 360 | $0.0144 | $594.00 |
| 36% (our test set's own rate) | $0.0049 | $4.90 | 288 | $0.0170 | $475.20 |
| 50% | $0.0046 | $4.64 | 225 | $0.0206 | $371.25 |

**Pass bars**

| # | Bar | Result |
|---|---|---|
| 1 | Adds up to what was actually charged | Pass: $0.612318 at the live price, exactly twice the ledger's $0.306159 at the Batch price |
| 2 | My hand-worked 7-question example | Pass: every number matches |
| 3 | The real counts | Pass: 125 questions, 60 answered, 45 handed over, 20 other, 93 AI calls |
| 4 | Agrees with the measured price of a question | Pass: $0.00658 a call here, $0.0067 in the live speed check (1.7% apart) |
| 5 | The written table cannot drift | Pass: a test compares the file with what the script prints |
| 6 | No AI call, no network | Pass |
| 7 | `npm run check` green | Pass |

I also worked the table out a second time in a separate short script, outside this code: same numbers.

**Deliberate breaks** (each put in, seen to fail, then removed): Fin's price set to $0.89 (2 named tests failed); the answered share swapped for the other share (5 failed); the Batch price used instead of the live price (several failed, the first: "1,000 tokens in and 100 out on Sonnet 5.5 cost $0.003…"); one cent changed in the written table (the drift test failed).

**Read this before you quote a number**
- The share of answers a customer confirms is **not measured**. 60% is the invented clicks of the demo. At 40% the cost per confirmed resolution is 2.2 to 3.1 cents, at 80% it is 1.1 to 1.6 cents.
- It compares the **AI cost only** with Fin's price. Fin's $0.99 buys a whole product (hosting, integrations, support, margin). "We are 100 times cheaper than Fin" would be a false sentence; "the AI cost of a confirmed resolution is about 2 cents" is a fair one.
- Fin's bill in the table is the **most** Fin would charge (every answer counted as a resolution).
- It rests on one saved run of 125 questions, one question per conversation.
