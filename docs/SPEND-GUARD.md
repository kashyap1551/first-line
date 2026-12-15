# Spend guard: what keeps Claude's cost small (Step 94)

Plain words first. Claude Sonnet 5.5 answers the visitors' questions and costs money for each one; Groq (the model that answered before) is free. This page lists every brake on that cost, what a question costs, and where the brakes are weak.

## What a question costs
A "question" here is a message that reaches the AI. Messages the code answers by itself (a refund request, "thanks", a one-word message, an empty one) never reach it and cost nothing. Of the 125 questions of the test set, 92 reach the AI.

| Questions | Cost on Claude Sonnet 5.5 | Most it could be (every question needing its second try) |
|---|---|---|
| 1 | about $0.0067 | about $0.0132 |
| 100 | **about $0.67** | $1.32 |
| 1,000 | **about $6.66** | $13.17 |

How it was worked out (no guess): Step 93's real run on 15 Dec sent the 92 questions to Claude once each, plus 1 second try for a failed quote: 93 calls, 239,144 tokens in and 13,403 tokens out (`docs/step-93/spend.json`). At Anthropic's prices, $2 per million tokens in and $10 per million out (`lib/ai-config.ts`), that is $0.612318 at the normal price (the run was a batch, which costs half; the live site pays the normal price). Divided by the 92 questions: $0.0066556 each. A second try, when a quote fails the check, is one more call: $0.0065841. `tests/spend-note.test.ts` checks these numbers against the recorded tokens, so they cannot drift from the data. They will move if the prompt gets longer, the model changes or Anthropic changes its prices.

Groq, the backup, is free on the plan the site uses: it adds no cost.

## The brakes, from the visitor's browser to Anthropic's account
| Brake | Where | Number | What happens at the limit |
|---|---|---|---|
| Questions per browser | the widget, in the visitor's browser | 20 a day | The widget stops sending. Only a soft cap: clearing the browser data or using another browser starts again. |
| **AI questions a day (new in Step 94)** | server, `LIMITS.dailyQuestions` in `lib/ai-config.ts` | **150 questions** per server instance | Claude is not asked. Groq answers the question instead. One log line: `ai_fallback from=anthropic to=groq reason=daily_limit`. Worst case: about $1.00 a day. |
| Claude calls a day | server, `LIMITS.dailyCalls` | 200 calls per server instance | Same as above. Counts every call, so a question's second try and retries after Anthropic's "busy" answers (429, 529) are included. Worst case: $1.32 a day. |
| Calls at once, retries | server | 2 at once; 2 retries, only after 429 or 529 | A third retry is never made. |
| Size of one request and of one reply | server | under 90,000 bytes in (about 22,000 tokens or less); at most 2,000 tokens out | A request that is too large is not sent. |
| Time | server | Claude gets 8 of the question's 15 seconds | After that Groq answers. |
| **Anthropic's spend limit on the workspace** | Anthropic Console, set by Chinmay | $15 (his number from 11 Dec) | Anthropic refuses further requests; any refusal makes the site use Groq. The only brake that holds however many servers run. |

## Where the daily limit is weak (honest)
- **It is counted in one server's memory.** The site has no database (SPEC: nothing is stored on a server). The count starts again when that server restarts, and if Vercel runs two servers at once each counts its own 150. So "150 a day" really means "150 a day per server instance". For a demo that few people use, there is usually one. Nothing shared can be added without a new service (and a new line on the privacy page).
- **The day is the UTC day**, which starts at 01:00 in Germany in winter.
- **So the real ceiling is Anthropic's workspace limit ($15).** If you want a smaller worst case than that, lower it in the Anthropic Console (for example to $5): the site then falls back to Groq when it is used up, and nobody sees an error.
- At the limit visitors do not see anything: Groq answers. Only the logs show which model answered: a Claude call logs `ai_call step=answer ... model=claude-sonnet-5-5 ... usd=0.0066`; the backup logs `ai_fallback`. (Vercel's logs on this plan keep the last hour.)

## Changing it
- The numbers: `LIMITS.dailyQuestions` and `LIMITS.dailyCalls` in `lib/ai-config.ts` (the test in `tests/ai-config.test.ts` pins them, so the change has to be made on purpose).
- Back to Groq in one change: set `AI_PROVIDER=groq` in Vercel and redeploy (or change `DEFAULT_PROVIDER` in `lib/ai-config.ts`). Then nothing costs anything.
- Claude off, nothing answers: `AI_ENABLED=false` (the demo says it is paused; hard rules still work).
