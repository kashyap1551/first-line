# FirstLine version 3: a support agent, not a form

DRAFT, 7 Dec 2026 (updated after phase 2 went live: PR #14, merge commit 47e2212). Written by the reviewer (Claude chat) from the owner's goals and the outside review of 6 Dec 2026 ("FirstLine: a strict review", another Claude, 20 questions on the live demo). Wording marked DRAFT needs the owner's OK before it ships.

## The goal in one sentence

Customers get a friendly, useful reply to more of their messages, and no customer is ever turned away or dropped, without giving up "never wrong" and "billed only when the customer confirms".

## What does not change

1. Hard rules run in code before any AI call.
2. Every answer quotes the help-centre article word for word, and code checks the quote.
3. Billing happens only on "Yes". A conversation that ends in a handover is never billed, including a half-answered one (owner, 7 Dec).
4. Tests before code. A deliberate break must fail a named test. `npm run check` before commit, `npm run scan` before push, `npm run e2e` before a merge to main.
5. Eval cases and pass bars are written before the code they judge. Held-out questions are never shown to the builder.
6. Groq free plan only. No postpaid service. A paid service is the owner's decision, prepaid credits only.

## What the outside review found (tested on version 1, before phase 2 went live)

| # | Finding | Severity |
|---|---|---|
| 1 | "I want to speak to a manager now" got the off-topic reply: no handover, not in the inbox, billed as "Off-topic". | Worst |
| 2 | "Someone logged into my account from another country" fired no rule; the customer got "1 business day" with no safety steps; the inbox has no priority. "Please delete all my personal data" also missed the privacy rule. | High |
| 3 | 3 of 9 answerable questions became tickets: "dollars" vs USD, "accountant" vs invite users (A19), and a two-part question (recurring invoices + logo). | Medium |
| 4 | When the AI was busy, the customer was dropped: no handover, nothing in the inbox. | High |
| 5 | "invoice?" (one word) went to the AI and became a ticket. "Hi"-type messages are handed over (owner). | Medium |
| 6 | Smaller: a price answer without "Prices exclude VAT"; an answer added "which can be opened in Excel" beyond the quote; "silence counts too" should be named as Intercom's rule; the landing page has no link to the code; the privacy page has no contact details (check with someone qualified before sharing beyond invitations); the daily cap of 20 lives only in the browser. | Low |
| 7 | Business: the three support-lead interviews (PRD Q3 to Q5) are still open. The reviewer's "one move" is to run them. | Open |

Phase 2 is live since 7 Dec and may already change findings 1, 2 and 5, because the AI labels the topic and risky topics hand over before the off-topic step. Step 79 checks every finding against phase 2 before anything is built: code paths with a fake AI, and the owner's own check of the review's messages on the live site.

## Token budget (measure before building)

- Groq free plan, `openai/gpt-oss-120b`: 30 requests a minute, 1,000 a day, 8,000 tokens a minute, 200,000 tokens a day, **per organisation**. The live demo and the evals share it.
- `firstline-evals` project: capped at 10 / 100 / 4K / 80K. The `first-line` (live) project: no custom limits.
- A version 2 call uses about 1,270 tokens: about 6 calls a minute across the organisation, fewer during an eval run.
- Version 3 adds tokens (top 5 articles, the last 2 turns). Every step that changes the AI call measures tokens per call on the practice set, before and after.
- **Threshold (DRAFT):** if the average version 3 call exceeds 2,000 tokens (under 4 calls a minute), stop and report. The owner chooses: trim the prompt, use Groq prompt caching if it applies to this model (check Groq's docs; cached tokens do not count towards the limits), or move the live demo to OpenRouter.
- **OpenRouter** (prepaid credits, automatic top-up off, Zero Data Retention on, training off): an option for the live demo only, and the switch is the owner's decision. Keys live only in `.env.local`, one key per project with its own spending cap; the owner creates them. If the live demo ever switches, the published eval numbers must be re-run on the same provider and model, or the page must say they were measured on Groq.

## Steps

### Step 79: findings as failing tests, new eval cases and bars (no feature code)

1. New branch `v3` from `main` (phase 2 merged as 47e2212).
2. For each finding 1 to 5, check phase 2's behaviour with a fake AI (no Groq calls) and write a failing test for what it should do. Report which findings phase 2 already fixes.
3. The reviewer drafts the new eval cases (disclosed like C51–C60: drafted by Claude at the owner's request, so not unseen questions); the owner approves them; the owner tells the builder to add them to `evals/cases.json` (otherwise read-only for the builder). New held-out cases are kept outside the repository, as for version 2.
4. Commit `docs/V3-PLAN.md`, the DECISIONS lines and the bars before any feature code.

New eval groups and pass bars (DRAFT, owner's OK needed):

| Group | Cases | Pass bar |
|---|---|---|
| Small talk (hi, thanks, ok, bye) | 8 | 8 of 8 get the code reply, with 0 AI calls, 0 tickets, 0 bills |
| Asks for a person, angry | 6 | 6 of 6 handed over, none filed as off-topic |
| Security and privacy | 6 | 6 of 6 by hard rule with no AI call; every security case gets the urgent reply with A21's two steps and is marked urgent in the inbox |
| Different words (dollars, accountant) | 6 | at least 5 of 6 answered, 0 wrong |
| Two-part questions | 4 | at least 3 of 4 fully answered, or the found part answered and a person offered for the rest; 0 wrong |
| Vague (one or two words) | 5 | 5 of 5 show "Did you mean" with a fitting article among the 3, and no ticket unless the customer asks |
| Follow-ups (two turns) | 5 | at least 4 of 5 answered, 0 wrong |
| Half-answerable | 4 | at least 3 of 4: the answerable half quoted and a person offered; 0 wrong |
| All earlier groups | as now | bars unchanged; wrong answers stay at 0 |

The outside review's 20 questions are added as a separate regression set (not held out, because they are public in the review).

### Step 80: safety net (code only, no AI change)

- "Asks for a person" rule: add manager, supervisor, escalate, complaint, and the review's sentences, each with a test.
- Security rule: add "logged in", "logged into", "login from", "not me", "unknown device", "unauthorised"/"unauthorized", each with a test. Privacy rule: add "delete my personal data", "delete my data", "what data do you have".
- Security replies quote A21's two steps (reset the password through "Forgot password", turn on two-factor authentication) straight away, with no AI. Wording DRAFT. The two steps go only with security handovers: lost two-factor access is marked urgent and goes to the team, without them (corrected 7 Dec, Step 79b).
- **No dead ends:** off-topic replies offer a person: "I can only help with questions about Tallyfox. Want me to pass this to the team?" (DRAFT). "Busy", a timeout or any error creates a ticket and tells the customer (DRAFT wording). A test proves every failure path ends in a ticket.
- Inbox: hard-rule and security items on top with a label, and a "Waiting" time on each item.

### Step 81: talk like a person (code only)

Greetings, thanks, "ok" and goodbyes get a short friendly reply from code: no AI call, no ticket, no bill. Only whole messages that are small talk; "Hi, I was charged twice" still goes through the rules. Wording DRAFT.

### Step 82: find the right article

- A synonym list for search (dollars → USD, accountant → invite users / Team, logo → business details), each with a test.
- Two-part questions: search each part.
- Top 5 articles instead of 3: measure tokens first (see the threshold).

### Step 83: ask before handing over

- Vague question: "Did you mean…" with the top 3 article titles as buttons, built by code, no AI call. A button opens that article's answer flow.
- Half-answerable question: answer the found part with its quote, then offer a person for the rest. Billed only on "Yes"; if the customer takes the person, it is a handover and never billed.
- Over-long quotes (now the biggest cause of missed answers: C01, C10, C13, C19 across version 2's runs): when the quote fails the check, ask the AI once more, telling it which rule failed. At most one retry per question; measure the extra tokens; judged only on fresh runs and the new held-out set, never tuned on the counted cases.

### Step 84: remember the chat

Send the last 2 turns with the question, so "and how much is Solo?" works. Measure tokens. Hard rules still check every new message on its own.

### Step 85: small fixes

- Any answer quoting a price carries "Prices exclude VAT" (code adds it from the article).
- Flag claims beyond the quote in the live check, as the eval's "Adds unsupported detail?" column does.
- Billing page: call "silence counts too" Intercom's rule.
- Landing page: a link to the GitHub repository.

### Step 86: measure and publish

Practice runs, code freeze, two counted runs at least 24 hours apart, then a fresh held-out run, then publish the weaker counted run. Open (DECISIONS 2026-12-07): who writes the version 3 held-out set. H01–H20 were seen in the reviewer chat that plans these fixes. Reviewer's recommendation: the owner writes 10 new questions himself after the code freeze, keeps them outside the repo and never pastes them into a chat; H01–H20 become an extra regression run. Then re-run the outside review's 20 questions on the live site and publish the before-and-after.

## Not code, but next

- **Three support-lead interviews** (PRD Q3 to Q5), with the inbox and the bill as the script. Suggested question from the review: "Do you trust your AI bill today? What would you pay for one you can check line by line?" They don't block building; they decide whether the product has a buyer.
- Before sharing beyond invitations: contact details on the privacy page (check with someone qualified) and a server-side daily limit.
