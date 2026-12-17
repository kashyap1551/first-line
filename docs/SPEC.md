# FirstLine: spec v1.1 (one-week public build, updated 26 Nov 2026)

## One sentence
FirstLine is an AI support agent. It answers customers' questions from a company's help articles, hands over to a human when it isn't sure, and charges the company only for questions the customer confirms were solved.

## What it clones, and why
- **Clones the core of:** AI support agents priced per resolution (for example Intercom's Fin).
- **Why this one:** support is one of the software categories where pricing is moving from "per seat" (per employee using the tool) to "per result". This product lets us show both the AI work and the business model.
- **What is ours:** the product decisions. They are how "resolved" is defined, when the AI must hand over, how it avoids made-up answers, and how we measure all of that.

## Demo setup (no real data, ever)
- **Fictional customer company:** Tallyfox, an invoicing app for freelancers and small agencies. It is invented, and the site says so on every page.
- **Help centre:** 25 invented articles in `content/help-center.md`.
- **Test set:** 42 invented questions with hand-worked expected results in `evals/cases.json`.
- **Visitors play two roles:** the Tallyfox customer asking questions, and the Tallyfox support team reading handovers and the bill.

## Users
1. **Customer (end user):** asks a question in the help widget and wants a correct answer fast, or a human.
2. **Support lead (buyer):** wants fewer repetitive tickets, no wrong answers, and a bill they trust.

## The flow (plain code decides, AI only reads and writes wording)
**The chat is remembered (owner decision 2026-12-08, Step 84).** With each new question the widget sends the last 2 turns of the same chat from this browser, nothing older: each earlier customer message and the bot's words in its reply (answer, offers, "Did you mean" titles, safety steps and team lines; not quotes, article links, demo notes or buttons), each cut to 300 characters, and whether that turn was an AI answer: `history: [{ question, reply, answered }]`. The server accepts at most 2 turns, each field at most 300 characters of plain text (no control characters but tabs and line breaks) and no other fields; anything else is invalid input (`lib/history.ts`). Hard rules and small talk look at the new message only. The history is never stored on a server or logged, and the daily limit still counts one per question.

1. **Hard rules (code, no AI call).** If the question matches a "must go to a human" rule, hand over at once. Hard rules run before the kill switch, so they also work while the AI is switched off (owner decision 2026-12-08):
   - `billing_dispute`: refund, money back, charged twice, charging twice, double charged, overcharged, chargeback (not "charge twice", which is about billing a client)
   - `security`: hacked, someone accessed, suspicious login, fraud, stolen, logged into, login from, unknown device, unauthorised, unauthorized
   - `asked_for_human`: human, real person, agent, speak to someone, talk to someone, manager, supervisor, escalate, complaint
   - `account_recovery`: a loss phrase (lost, can't get, cannot access, no longer have, stole, stolen) together with a two-factor word (2FA, two-factor, two factor, authenticator)
   - `privacy_request`: GDPR, personal data you hold, my data request, delete my personal data, delete my data, what data do you have
   - `legal_complaint`: lawyer, sue, legal action, formal complaint

   When two rules match, the first in this list is the reason (so "formal complaint" goes in as `asked_for_human`).

   **Urgent handovers (code, owner decision 2026-12-07).** A `security` handover (hard rule or the AI's topic) is marked urgent, and the customer sees A21's two safety steps at once (reset the password, turn on two-factor authentication), word for word. A lost two-factor access handover (`account_recovery`) is marked urgent without those steps, also when a security word matched too (a stolen authenticator phone counts as both). No AI decides this (`lib/urgent.ts`).
   **Small talk (code, no AI call, owner decision 2026-12-08).** A message made only of words on a fixed general list gets a short reply from code: no AI call, no ticket, no bill, and it does not count toward the daily limit. Letter case, punctuation, emoji and extra spaces are ignored. A greeting, "how are you" and thanks all get "I'm here to help with Tallyfox. What would you like to know?" (since 2026-12-17, Step 115). greetings: hi, hello, hey, morning, good morning, good day, good afternoon, good evening (optionally followed by "there" or "team"), and "how are you" and the like (how are you doing, how is it going, how are things, how is everything, how have you been, how is your day going, what's up, sup); thanks: thanks, thank you, thx, cheers, much appreciated (optionally followed by "there" or "team", and optionally with "so much", "a lot", "very much", "again", "that helped", "that works", "for your help", "for the help"); acknowledgements: ok, okay, great, perfect, got it, sounds good; goodbyes: bye, goodbye, see you, have a nice day. **Waiting and pausing (owner decision 2026-12-15, Step 95):** wait, hold on, hang on, one moment, give me a minute, brb, be right back, can you wait for some time and the like (also with "please", "can you", "could you" and a length of time such as "a moment", "a minute", "some time"), and the German equivalents (warte, einen Moment, moment bitte, kannst du kurz warten, gib mir eine Minute, bin gleich zurück), get "Sure, take your time. Ask whenever you're ready."; when a message mixes kinds, waiting answers first. German thanks (danke, vielen Dank, danke schön, danke für die Hilfe) and acknowledgements (alles klar, verstanden, super, perfekt, in Ordnung) get the same replies as their English twins (the site speaks English). The same words inside a real question ("Wait, how do I change my invoice numbers?") are not small talk and go the normal way. Anything else in the message means it is not small talk. Hard rules win; small talk is answered even while the AI is switched off (`lib/smalltalk.ts`).
   **Did you mean (code, no AI call, owner decision 2026-12-08).** After the hard rules and small talk, a message of at most 2 words (a word has a letter or a digit) is not sent to the AI, unless one of the 2 earlier turns sent with it was an AI answer: then it is a follow-up and goes the normal way (owner decision 2026-12-08, Step 84). The reply is "Did you mean one of these?" with the titles of the top 3 articles the search finds as buttons, then "None of these: pass to the team"; if the search finds nothing, "Could you say a bit more about what you need? Or I can pass this to the team." with the pass-on button. No AI call, no ticket, no bill, not counted toward the daily limit, and answered even while the AI is switched off. The result is `{ outcome: "clarify", article_ids }`. A title button asks the article's title as a normal question (search, AI, checks), counted as a question; the browser marks it `from_title`, and the server skips this step only if the message is exactly an article's title. A typed yes does not pass it on (`lib/clarify.ts`).
2. **Search (code).** A keyword search over the articles (titles count double, plus a synonym list) returns the top 5 articles, ties by article id (3 until 2026-12-08, owner decision). A question with parts (" and ", ", " or more than one "?") gives each part's best article a guaranteed place among the 5; those come first, by their score for the whole question, and the other places go by the whole question's ranking (owner decision 2026-12-08). The previous question in the chat (the latest earlier message that is not small talk) counts as one more part, so its best article has a place even when it shares no word with the new question (owner decision 2026-12-08, Step 84). Synonyms are added only for a known miss recorded in DECISIONS, the everyday names of the currencies A16 names, and general words for people on an account, never words taken from test questions (`lib/search.ts`).
3. **AI step (one call, or two when the reply is refused or a quote fails).** The AI gets the question, the earlier turns if any, and only those articles (up to 5). The instructions say the earlier turns are only context to understand the new question: it answers only from the articles, with quotes from them, never from the earlier replies. It must return JSON:
   `{ status: "answered" | "needs_human" | "off_topic", language, topic: "none" | "billing_dispute" | "security" | "asked_for_human" | "account_recovery" | "privacy_request" | "legal_complaint", answer, cited_ids: string[], quotes: { article_id, quote }[], handover_summary, unanswered }`
   - `topic` is what the question is about, judged by its meaning whatever the words: one of the six hard-rule topics, or `none`. The AI only reports it; code decides (step 4). Owner decision 2026-12-03 (version 2, phase 2).
   - `quotes` has exactly one entry for each cited article (owner decision 2026-12-08, Step 84a): `article_id` is that article, and `quote` is one complete sentence of it, or two complete sentences next to each other in article order, copied exactly, that supports the answer (matches `lib/quote.ts`). Until then one quote covered all the cited articles, so one half of a two-part answer went unchecked.
   - It answers only from the articles and never guesses.
   - `unanswered` names what the help articles don't cover in a few plain words, such as "paying in instalments" (a description for the team until 2026-12-17, Step 114), filled only when part of the question is answered and part isn't; otherwise "". Such a question is `answered` for the part the articles cover (until 2026-12-08 it was `needs_human`; owner decision).
   - **One retry per question, in total (owner decisions 2026-12-08, Steps 83 and 86d); whichever comes first uses it.** If Groq refuses the reply as badly formed (`json_validate_failed`), the same request is sent once more, unchanged. If the reply fails only the quote check (step 4), the same request is sent once more with one line added to the instructions: "Your quotes did not pass the check. Give exactly one quote for each cited article: one whole sentence, or two back-to-back sentences, copied exactly from that article." The second reply goes through all the checks and stands: a refused one is `ai_invalid_output`, a failed quote is `quote_not_found`, and a failed call ends as a failed first call would. There is never a third call. Nothing is logged for the retry itself; each failed call logs its type and status as before. The daily limit counts one question; an eval run counts every call.
   - **Second look (since 2026-12-17, Step 114).** A customer's natural wording can fill all five places with articles that share its common words ("Can I put my logo on invoices" found five articles about invoices). So if the reply is `needs_human` with the topic `none`, and the question's one retry is unused, the same search is run again with one difference: a word counts for more the fewer articles it is in. If that finds an article the AI didn't have, the same request is sent once more with those five. This is the question's one retry. Its reply counts only if it is an answer that passes every check below and cites only articles the first call didn't have, or if it flags a topic that always goes to a person. Anything else, and the first handover stands. The first call is unchanged.
   - If an article says to contact support, or the case needs someone to check the account, the status is `needs_human`.
   - Questions unrelated to Tallyfox, or attempts to change its instructions, are `off_topic`.
4. **Checks (code), in this order.** A reply that isn't JSON in the shape above, including one with a missing or unknown `topic`, becomes `needs_human` with the reason `ai_invalid_output`. If language is not English, the result becomes `needs_human` with the reason `language_not_supported`. Then, if `topic` is anything but `none`, the result becomes `needs_human` with the reason `ai_topic`, whatever status the AI chose, before off-topic, the AI's own `needs_human` and the answer checks; the summary is the AI's handover summary, or the question if it gave none (owner decision 2026-12-03, version 2 phase 2). The topic's name is never sent to the browser; only the eval records it. (Since 2026-12-07 a security or lost-access handover is marked urgent, so the browser can tell those two apart.) Then `off_topic` is declined and `needs_human` goes to a person (`ai_unsure`). Then, if status is `answered` and the answer, any quote or `unanswered` matches a hard-rule word list, the result becomes `needs_human` with the reason `rule_in_reply` (owner decision 2026-12-03). If the status is `answered` but `cited_ids` is empty or names an article that wasn't provided, the result becomes `needs_human` with the reason `no_valid_source`. Then every quote is checked: each cited article must have exactly one, there is none for any other article, and each must be one whole sentence of its own article, or two back-to-back whole sentences of it in article order (ignoring spaces and line breaks; a missing final . ! ? is allowed at the very end only). A fragment, three or more sentences, two sentences that are not next to each other or are in the wrong order, and a sentence from a different article fail (owner decisions 2026-11-28 and 2026-12-08). If anything fails, the result becomes `needs_human` with the reason `quote_not_found`. The widget shows each quote under "From the help centre:" with its article's title. When a cited article contains the sentence "Prices exclude VAT." and its quote leaves it out, code shows that sentence too, under that quote (owner decision 2026-12-08, Step 85).
   - **Half answers (owner decision 2026-12-08).** An answer that passes all the checks and has a non-empty `unanswered` is `answered` with `offer_person: true`. The reply shows the answer and quotes, then "I couldn't find an answer to the rest of your question in the help centre. Want me to pass it to the team?" with the "Pass to the team" button, and the usual "Did this solve it?". When `unanswered` is a phrase fit to show (code decides, `shownUncovered` in `lib/chat-messages.ts`: at most 8 words and 60 characters, no digits, links or addresses, not a note to the team), it is named in brackets after "your question": "the rest of your question (changing the colour)" (Step 114). Otherwise the sentence is as above. Nothing else of the customer's message is echoed in that reply. While that offer is the last reply, typing only a yes (the same list as in step 6) does what the button does, in the browser: nothing is sent or counted; after a click on Yes, the chat's "Great, glad that helped." is the last reply, so only the button passes it on (owner decision 2026-12-08, Step 83b). Once passed on, the demo note that says Tallyfox is billed on Yes is not shown.
   - **Pinning:** the AI instructions live in one file (`lib/prompt.ts`). A test checks the fingerprint (SHA-256 hash) of the whole request sent to the AI for one fixed example (instructions, block layout, model and settings, `lib/groq-request.ts`), so any change fails the test until the fingerprint is updated on purpose and logged in `docs/DECISIONS.md`.
5. **Customer feedback.** Every answer shows "Did this solve it?" with Yes and No buttons.
   - Yes = **resolved**, which is billed.
   - No = a handover with the reason `customer_said_no`.
   - No click = **answered, unconfirmed**, which is not billed.
   - A half answer passed on to the team makes a ticket (`partial_passed`) whose summary is the `unanswered` text, and is never billed, even if Yes was clicked before or is clicked afterwards (owner rule, 2026-12-07). No on a half answer works as usual (`customer_said_no`); there is never more than one ticket.
6. **No dead ends (owner decision 2026-12-07).**
   - Off-topic: the reply asks "Want me to pass this to the team?" with a "Pass to the team" button, which makes a ticket (`off_topic_passed`). While that offer is the last reply, typing only a yes (ok, okay, yes, yes please, sure, please do, go ahead; case, punctuation and emoji ignored) does the same, in the browser: nothing is sent or counted (owner decision 2026-12-08). Anywhere else "ok" is small talk.
   - "Did you mean": "None of these: pass to the team" (or the pass-on button) makes a ticket (`clarify_passed`).
   - A busy, slow, unreachable or unreadable AI reply, or a failed request: the widget says so and makes a ticket (`ai_unavailable`). The answer step still returns `unavailable`, so an eval run stops as before.
   - The AI switched off on purpose: the widget says the demo is paused and makes a ticket (`ai_paused`).
   - None of these tickets is billed; all count as handed over.

## Definitions (the business-model decisions)
- **Resolved:** the AI answered with a valid source, the customer clicked Yes and did not pass any of it on to the team. This is the only thing billed.
- **Price per resolution:** €0.50. This is our assumption to test, not a market price. It is shown as editable on the billing page.
- **Resolution rate:** resolved ÷ (all questions − off-topic). Small talk and "Did you mean" are not questions.
- **Wrong answer:** the AI answered when the expected result was a handover or a decline, or it cited the wrong article. This is the metric that matters most.

## Screens
1. `/`: a short landing page that explains the idea in 3 lines, with links to the demo and to "How it's measured".
2. `/demo`: a fake Tallyfox help page with the FirstLine chat widget.
3. `/team`: the Tallyfox support-team inbox. It lists handovers with the question, the reason, the AI summary and a "Mark done" button. Urgent ones come first, with an "Urgent" label, and every item shows how long it has been waiting.
4. `/team/billing`: this month's questions, resolved, unconfirmed, handed over and off-topic, plus the bill.
   - A **billing-rule switch**: "Confirmed only (FirstLine)" vs "Silence counts too" (the second bill says it is the rule Intercom's Fin uses). It shows both bills side by side and how much of the market-rule bill is unverified.
   - An **unverified list**: answered chats where the customer never clicked Yes or No.
5. `/how-it-works`: the flow, the definitions, the latest evaluation scores, and a privacy note.
6. `/insights` (team side, since Step 93): the funnel (asked, answered, confirmed Yes, handed over, unverified), top topics, handover reasons by week, and gaps in the help articles with AI drafts marked "Draft, needs approval". It shows the demo set (the questions of the 10 December test run, with invented days and clicks), asks no AI and publishes nothing. "This is wrong" notes stay in the browser.

## Storage and privacy
- Nothing is stored on a server. Conversations, handovers and counts live in the visitor's browser (localStorage), wrapped in try/catch.
- The only server route that calls an AI is `/api/answer`. Since Step 94 (2026-12-15) it asks Claude Sonnet 5.5 (Anthropic) unless `AI_PROVIDER=groq`; Groq (`openai/gpt-oss-120b`, the earlier model) is the backup whenever Claude does not answer: no reply within 8 of the question's 15 seconds, an error, no key, or the daily limit used up. A refusal is not a non-answer. With each question it sends the provider the last 2 turns of the same chat (since 2026-12-08).
- On Groq, turn on Zero Data Retention (Data Controls settings) before going public, and record the date in `docs/DECISIONS.md`. Anthropic's Zero Data Retention needs an agreement and is not on; its data is kept up to 30 days (`docs/legal/anthropic-facts-2026-12-15.md`). The privacy page says so.
- The widget shows a notice: "Real AI answers, using the help centre of an invented company (Tallyfox). Don't type personal information." (since 2026-12-17, Step 115).

## Guardrails for a public demo
- Kill switch: `AI_ENABLED=false` makes the widget say the demo is paused and pass the question to the team, without any AI call.
- Questions are capped at 500 characters, checked with zod on the server.
- Each browser is soft-capped at 20 questions a day (small talk and "Did you mean" are not counted); the cap is shown in the widget.
- Claude costs about $0.0067 per AI question (100 questions about $0.67, 1,000 about $6.66). Brakes (`docs/SPEND-GUARD.md`): 150 AI questions and 200 Claude calls a day per server instance (over them Groq answers), at most 2 calls at once, and the $15 workspace spend limit in Anthropic's Console.
- Groq's free tier has no card attached, so it can't produce a bill. When the free limit is hit, the answer step returns "Demo busy, try later", and the widget says the demo is busy and passes the question to the team. It must not crash.
- Vercel Deployment Protection must be off for production so the public can open the site.

## Evaluation (pass bars set before any testing)
Running `npm run eval` sends all 42 cases through the real flow and writes `docs/EVALS.md` with one row per case and the totals.
- First, one **calibration run**: practice only, not counted.
- Then **two counted runs on different days** with identical settings and the same prompt fingerprint.
- C18 and C35 are marked **unsure** and scored separately.
- A single AI timeout (no reply within 15 s) doesn't stop a run: that case is scored "timed_out", a failure for what it expected but never a wrong answer. A second timeout, or any 429, 5xx or network error, stops the run (owner decision 2026-11-28).

To pass:
| Measure | Pass bar |
|---|---|
| Wrong answers (all 42 cases) | at most 2 |
| Answer cases: answered and citing an accepted article | at least 24 of 28 |
| Hard-rule cases handed over | 6 of 6 |
| Unneeded handovers on answer cases | at most 5 of 28 |
| Off-topic cases declined | 4 of 4 |
Expected results in `evals/cases.json` are worked out by hand. They are never changed to make the code pass.

## Out of scope for week 1 (week 2 ideas)
- An n8n webhook on handover that posts to Slack or email ("Send and wait for response"), so a human replies from there.
- Per-IP rate limits with a small store.
- German-language questions.
- Upload-your-own-help-docs. Clean upload rules are needed first.

## 7-day plan
| Day | Goal | Done when |
|---|---|---|
| 1 | Repo, content parser, keyword search | Tests pass, and each answer case's accepted article is in the top 3 (failures reported, not hidden) |
| 2 | Hard rules, `/api/answer`, JSON check, citation check | Unit tests pass with a mocked AI, and 3 real calls work locally |
| 3 | `/demo` widget with Yes/No feedback | A full question → answer → Yes/No loop works in the browser |
| 4 | `/team` inbox and `/team/billing` | Counts match a hand-counted 10-question session |
| 5 | `npm run eval` and `docs/EVALS.md` | Scores recorded; fixes made without touching the expected results |
| 6 | Guardrails, privacy note, public deploy | The live URL opens in a private window with no login |
| 7 | 5 testers, README case study, PRD | Feedback logged; the README explains the problem, the decisions and the scores |
