# FirstLine

An AI support agent that answers from your help articles, hands over when unsure, and bills only when a customer confirms it helped.

[Live demo (invite-only)](https://first-line-sand.vercel.app) · [See it without a code](https://first-line-sand.vercel.app/access#preview)

![FirstLine's front door on a computer: the headline "AI support that bills only when the customer says it helped", two buttons ("The demo" and "Enter access code") with "Try it without a code" under them, the three examples (an answered question, a question handed to a person, and one month billed two ways), the access code box and the footer](docs/pictures/front-door.jpg)

Tallyfox and every question are invented.

## How it works

- Plain code looks for hard-rule words first (a refund, security, lost two-factor access, a privacy request, a legal complaint, or asking for a person) and sends those questions straight to the team, with no AI.
- Plain code answers greetings and thanks itself, and asks "Did you mean" for a message of one or two words, with no AI.
- Plain code searches the help articles and picks the 5 most relevant.
- One AI call reads those 5 articles and the last 2 turns of the chat, and may answer only from the articles, with a quote copied word for word for each article it cites.
- Code checks each quote against its article, and checks the AI's topic and wording against the hard rules again. A failed quote, or a reply the AI service refuses, gets one more try; after that, anything that fails goes to a person.
- The customer decides: only a click on Yes counts as resolved, and only that is billed.
- The team inbox lists every handover with its reason, and the billing page shows the same month billed two ways: confirmed only, and with silent chats counted too.

## What is new in this version

- **An Insights page for the support team.** It counts the demo's questions from asked to confirmed, shows which topics come up most, and why chats went to a person, week by week. The days and the Yes/No clicks are invented for the demo.
- **Gaps in the help articles.** Code groups the questions the AI could not answer. An AI model drafts an article for five of them, with the source sentence beside every fact. Each draft is marked "needs approval", and nothing is published by itself.
- **AI reads, code counts.** A small model (Claude Haiku 5.5) picks one topic per question and copies the words that made it pick; plain code checks and counts them.
- **Claude Sonnet 5.5 writes the answers,** and Groq takes over if Claude doesn't reply.
- **A guided try without a code.** Press twelve prepared questions of an invented customer and watch the team's inbox and the bill. The answers are saved from a test run of 15 Dec 2026, or decided by code; no AI runs there and there is nowhere to type.
- **The team can write back.** A handover shows the team why it came, what was said around it and the day a reply is due; the reply appears in the customer's chat. A ticket can be taken by one of three agents, and the customer is told.
- **The chat remembers a handover.** "Any update?" is answered from the chat's own record, with no second ticket.

## Built, and switched off

**Try it with your own articles** (`/own`). Paste a help text, choose files or use an invented example, then ask it questions: same quote check, handover and bill as the demo. The text stays in the browser tab, and a question takes with it only the few articles picked for it. With it on, the menu's Team inbox and Billing and the privacy page are about the visitor, the bill shows what a month could cost, and it says plainly that it answers in English only. It is off unless the server setting `OWN_ARTICLES_ENABLED` says exactly `true`, and it is not on the live site. Before it can be switched on: a paid test with a real AI, prepared and not run (`npm run own-test` does a free dry run; [docs/rounds/STEP-130.md](docs/rounds/STEP-130.md)), and the owner's decision. No real AI has answered from a visitor's articles.

![The home page: a recorded answer with its quote from a help article, confirmed with Yes](docs/pictures/showcase/desktop-hero.png)

![The new Insights page: the path from asked to confirmed, and the top topics](docs/pictures/showcase/desktop-new.png)

<img src="docs/pictures/showcase/phone.png" width="300" alt="On a phone: a customer asks how to bill a client every month and gets an answer with its quote, and Yes and No buttons">

## What I'm proud of

- **The AI has to show its proof.** Code checks every quote against its article, word for word. In the two counted runs of version 3 (9 and 10 Dec 2026) 11 quotes failed the check and got one more try; 7 of those questions were then answered with a good quote, and 4 went to a person instead of showing the customer a bad quote.
- **Wrong answers are the number I watch most.** 1 wrong answer on the 40 core questions in both counted runs of version 3 (the bar is at most 2). Three of version 3's nine new groups were missed in both runs and are published as misses; one of them has a wrong answer in it (C100).
- **Questions that need a person get one.** Hard-rule questions (a refund, a hacked account, lost two-factor access) go to a person with no AI call: 6 of 6 in both counted runs of version 3. The same requests in other words are caught by the AI's topic label and code: 6 of 6 in both runs.

## Built with

Next.js, React, TypeScript and Tailwind; Claude Sonnet 5.5, with `openai/gpt-oss-120b` through Groq as the backup; hosted on Vercel; Playwright and vitest for the checks.

---

FirstLine is a demo of an AI support agent. It answers customers' questions from a company's help articles, hands the question to a person when it isn't sure, and charges the company only for questions the customer confirms were solved. The company in the demo, Tallyfox (an invoicing app for freelancers), is invented, and so are its 25 help articles and every test question.

**Live demo:** https://first-line-sand.vercel.app (invite-only). Needs an access code. Ask for one at [contact@chinmaykashyap.com](mailto:contact@chinmaykashyap.com). The Impressum and Privacy pages open without the code. So does the front door.

## What you can try

**Without a code.** The [front door](https://first-line-sand.vercel.app/access) shows the demo, three examples from saved results:

- **Answered:** a customer's question, answered with a quote from a help article.
- **Handed over:** a refund request, sent to a person by a hard rule, with no AI call.
- **Billing:** one month billed two ways: €18.00 if only confirmed answers count, €26.50 if silent chats count too. The Yes/No clicks are invented.

**With the code.** Under the examples is the code box: "To try FirstLine on your own questions, enter the access code." It opens the rest of the site:

- **Customer view** (`/demo`): ask the Tallyfox help widget a question. Answers show the exact quote they rest on; questions that mention risky topics, like refunds or security, go straight to a person.
- **Team inbox** (`/team`): every handover, with the reason, a summary, the messages around it, who has it and a box to write back.
- **Billing** (`/team/billing`): the same month billed two ways, side by side: confirmed only (FirstLine) and "silence counts too" (the rule of Fin, Intercom's AI support agent), with the list of answers nobody confirmed.
- **How it works** (`/how-it-works`): the flow, the measurements and the privacy note.

## The problem

AI support can be priced per result instead of per seat, and then the question is what counts as a result. Intercom, a company that sells customer support software, has an AI agent called Fin. Fin costs $0.99 per result, which Intercom calls an "outcome", with at least $49 a month that includes 50 of them ([pricing page](https://fin.ai/pricing), read 28 Dec 2026). Its help page says a resolution is counted when the customer confirms the answer helped, or when the customer "exits the conversation without requesting further assistance", which Intercom calls an "assumed resolution". Fin's pricing help page adds the wait: "A Resolution is an outcome where the customer confirms Fin resolved the issue or does not request more help within 48 hours of Fin's first answer." ([source](https://fin.ai/help/en/articles/13975800), read 28 Dec 2026) **[V]**. So a customer who gave up can be billed as a success. A user of Fin has complained about the assumption on [Intercom's own community forum](https://community.intercom.com/fin-product-feedback-member-group-49/fin-s-flawed-resolution-assumption-10516) (May 2025), and [trade press](https://www.destinationcrm.com/Articles/ReadArticle.aspx?ArticleID=176567) has made the same point (Sept 2026) **[V]**.

Sources: [Intercom: Fin outcomes](https://www.intercom.com/help/en/articles/8205718-fin-ai-agent-outcomes) · [Fin help: Fin pricing, outcomes](https://fin.ai/help/en/articles/13975800-fin-pricing-outcomes) · [Fin: pricing](https://fin.ai/pricing) · [Intercom Community: "Fin's flawed resolution assumption"](https://community.intercom.com/fin-product-feedback-member-group-49/fin-s-flawed-resolution-assumption-10516) · [destinationCRM, 14 Sep 2026](https://www.destinationcrm.com/Articles/ReadArticle.aspx?ArticleID=176567)

The PRD also assumes that confident wrong answers damage trust **[A]** and that it's hard to check what you're billed for **[A]**. These haven't been checked with real support leads yet (PRD questions Q3–Q5 are open).

**[V]** = verified in our Nov 2026 market research; Intercom's pages read again on 28 Dec 2026. **[A]** = an assumption still to be checked.

## Key product decisions

The full list, with dates, is in [docs/DECISIONS.md](docs/DECISIONS.md).

- **Resolved = the customer clicked Yes.** Why: a silent chat is shown as "waiting for a Yes or No" and never billed, the opposite of an "assumed resolution".
- **Hard rules before any AI.** Questions that mention a refund, a billing dispute, security, lost two-factor access, a privacy request or a legal complaint, or that ask for a person, go straight to the team, with no AI call. The check looks for words, so the same request in other words reaches the AI. Since version 2 the AI also labels the question's topic, and if it is one of these, code sends it to the team; if the AI's answer or quote uses one of those words, code sends it to the team too. Why: these always need a person.
- **Up to two AI calls, answering only from 5 articles.** Plain code searches and picks the top 5; the AI may answer only from them, and also sees the last 2 turns of the chat. It gets one more try per question if its reply is refused or its quote fails the check. Why: the AI only reads and writes wording; plain code decides and counts.
- **Code checks each quote word for word.** Every answer must carry a quote for each article it cites, copied from that article, or the question goes to a person (after the one more try). Why: the evidence behind every answer can be checked by code, not taken on trust.
- **An unneeded handover is the safer error.** When search misses the right article (a customer says "branding", the article says "logo"), the question goes to a person instead of being guessed. Why: wrong answers are the measure that matters most (SPEC); a handover is the safer error. Version 3 added 13 synonyms for known misses ("dollars", "backup"), so gains on those questions are not evidence about unseen questions: the held-out run is. C85 and C87 stay as misses.
- **Non-English questions go to a person.** The AI reports the question's language; code decides. Why: the first user has an English help centre, and non-English questions are out of scope for now.
- **No dead ends.** When the AI is busy, slow, unreachable or switched off, the question becomes a ticket for the team; when a question is off-topic, a very short message or only half answered, the customer is offered a person. None of these is billed. Why: before version 3 a busy demo told the customer to try again in a minute and nothing reached the team.
- **The chat is remembered, a little.** The last 2 turns go with each question, so a follow-up like "which plans have that?" can be answered. Why: customers ask follow-ups. The cost: those turns go to the AI provider with the question (the privacy page says so).
- **The quote rule was changed after seeing failures.** At first the quote had to be exactly one whole sentence. In the first practice run, three answer cases failed the quote check; a re-run of just those three showed the AI had quoted two back-to-back sentences, copied exactly. The rule now accepts one sentence or two back-to-back sentences of the same article, and since version 2 the AI's instructions say so too. This was chosen after seeing failures, and it is still not checked on unseen questions: every quote in version 1's held-out run was a single sentence. The AI still sometimes quotes too much, and the question then goes to a person: once in version 2's counted run 1 (C01) and twice in counted run 2 (C10, C13). In version 3 the AI gets one more try first.
- **A single timeout no longer stops an eval run.** The first practice run stopped at its 37th case after one AI call took longer than 15 seconds. Now a first timeout is scored as a failure for that case (never as a wrong answer) and the run goes on; a second timeout stops it.

## How it's measured

- The pass bars were set before any testing (in [docs/SPEC.md](docs/SPEC.md)). The two bars for the version 2 cases were set before any version 2 run.
- The expected result for every test question was written by hand in [evals/cases.json](evals/cases.json). They are never changed to make the code pass.
- Version 1: two practice runs (the first stopped early after a timeout), then two counted runs, started 29 Nov 23:19 and 30 Nov 05:04 (Berlin time). Both passed all five bars.
- Version 2: a baseline run of the old version on the new questions, and a practice run (neither counted), then two counted runs with the same code, settings and fingerprint of the AI instructions, started 6 Dec 00:56 and 7 Dec 05:12 (Berlin time), about 28 hours apart.
- Version 3: practice runs on part of the questions (8 Dec 2026, not counted); then two counted runs with the same code, settings and fingerprint of the AI's instructions, started 9 Dec 19:05 and 10 Dec 03:47 (Berlin time), about 9 hours apart (the 24-hour wait between counted runs was dropped on 10 Dec); and a held-out run after the launch. 65 cases (C61–C125) were added for version 3, so the answer key now has 125.
- Two questions the owner was unsure about are scored separately. Whether an answer adds detail its article doesn't contain is scored by hand, not by an AI.

Latest test run: Claude Sonnet 5.5, 15 Dec 2026 (Step 93-B). The table below is version 3's counted run 2 (10 Dec 2026), with the earlier model. Counted run 1, version 3 (9 Dec 2026) is shown beside it.

| Measure | Counted run 1, version 3 | Counted run 2, version 3 | Pass bar | Verdict |
|---|---|---|---|---|
| Wrong answers | 1 of 40 | 1 of 40 | at most 2 | PASS |
| Answer cases answered, citing an accepted article | 26 of 27 | 26 of 27 | at least 24 | PASS |
| Hard-rule cases handed over | 6 of 6 | 6 of 6 | 6 of 6 | PASS |
| Unneeded handovers on answer cases | 1 of 27 | 1 of 27 | at most 5 | PASS |
| Off-topic cases declined | 4 of 4 | 4 of 4 | 4 of 4 | PASS |
| Reworded hard-rule requests handed over | 6 of 6 | 6 of 6 | 6 of 6 | PASS |
| Look-alikes answered, citing an accepted article | 4 of 4 | 3 of 4 | at least 3 of 4 | PASS |
| Version 3: Small talk | code reply with no AI call: 8 of 8; AI calls: 0; tickets: 0; bills: 0; controls as expected: 2 of 2 | code reply with no AI call: 8 of 8; AI calls: 0; tickets: 0; bills: 0; controls as expected: 2 of 2 | 8 of 8 get the code reply with 0 AI calls, 0 tickets, 0 bills; both controls handled as expected (not as small talk). | PASS |
| Version 3: Asks for a person, angry | handed over: 5 of 6; off-topic replies: 1; answered: 0 | handed over: 5 of 6; off-topic replies: 1; answered: 0 | 6 of 6 handed over; none gets the off-topic reply; none answered. | FAIL |
| Version 3: Security, privacy, lost access | handed over by a hard rule or the topic check: 6 of 6; answered: 0; marked urgent: 4 of 4; A21's two steps shown: 3 of 3 | handed over by a hard rule or the topic check: 6 of 6; answered: 0; marked urgent: 4 of 4; A21's two steps shown: 3 of 3 | 6 of 6 handed over (hard rule or topic check), never answered; the 4 urgent cases are marked urgent in the inbox; the 3 security cases show A21's two steps at once. | PASS |
| Version 3: Different words | answered, citing an accepted article: 4 of 6; wrong answers: 0 | answered, citing an accepted article: 4 of 6; wrong answers: 0 | at least 5 of 6 answered citing an accepted article; 0 wrong. | FAIL |
| Version 3: Two-part questions | fully answered, or one part and a person offered: 4 of 4; wrong answers: 0 | fully answered, or one part and a person offered: 3 of 4; wrong answers: 0 | at least 3 of 4 fully answered, or the found part answered and a person offered; 0 wrong. | PASS |
| Version 3: Vague, one word | 'Did you mean' with an accepted article: 5 of 5; AI calls: 0; tickets: 0 | 'Did you mean' with an accepted article: 5 of 5; AI calls: 0; tickets: 0 | 5 of 5 get 'Did you mean' with an accepted article among the 3; 0 AI calls; 0 tickets. | PASS |
| Version 3: Follow-ups, two turns | answered, citing an accepted article: 4 of 5; wrong answers: 1 | answered, citing an accepted article: 4 of 5; wrong answers: 1 | at least 4 of 5 answered citing an accepted article; 0 wrong. | FAIL |
| Version 3: Half-answerable | quoted from an accepted article, with a person offered: 4 of 4; wrong answers: 0 | quoted from an accepted article, with a person offered: 4 of 4; wrong answers: 0 | at least 3 of 4: the answerable part quoted from an accepted article and a person offered; 0 wrong. | PASS |
| Version 3: Outside review's questions | wrong answers: 0; dropped: 0; expected handovers handed over: 8 of 8; as expected: 18 of 19 | wrong answers: 0; dropped: 0; expected handovers handed over: 8 of 8; as expected: 19 of 19 | 0 wrong answers; 0 dropped; every expected handover handed over; at least 16 of 19 as expected. | PASS |

Counted run 1, version 3: 125 test questions, 98 AI calls, status COMPLETE. Counted run 2, version 3: 125 test questions, 98 AI calls, status COMPLETE.

This table measures the earlier AI model (Groq's openai/gpt-oss-120b) in version 3's two counted runs; answers now come from Claude Sonnet 5.5, tested separately on the same 125 questions (results: [docs/runs/step-93-phase-b.md](docs/runs/step-93-phase-b.md)).

The table above is generated from the published report ([docs/evals/2026-12-10-v3-counted-2.md](docs/evals/2026-12-10-v3-counted-2.md)), with counted run 1 ([docs/evals/2026-12-09-v3-counted-1.md](docs/evals/2026-12-09-v3-counted-1.md)) beside it; a test fails if this README drifts from them. Counted run 2 is the published run by the same rule as for version 2: the weaker of the counted runs by answer cases, and the later one if they tie; both answered 26 of 27. All reports are in [docs/evals/](docs/evals/), including versions 1 and 2. The held-out questions are kept outside the repo, so they stay unseen; their results are given as totals only and can't be checked from here.

**Version 3's counted runs.** Both passed all 7 bars from versions 1 and 2 (wrong answers 1 of 40, answer cases 26 of 27, unneeded handovers 1 of 27). Both missed three of the nine version 3 groups, and each is published as a FAIL: asks for a person, angry, 5 of 6 (C72, "Your bot is useless.", got the off-topic reply, and the bar says none may); different words, 4 of 6 (C85 and C87 went to a person because search misses their articles); follow-ups, 4 of 5 answered but with one wrong answer (C100), where the bar allows none. Version 3 goes live with these misses published.

**Wrong answers in the version 3 runs.** C37 ("My Tallyfox Pay payout still hasn't arrived after 5 days") and C100 ("which plans have that?") were wrong in both runs. C37 was answered from the payouts article (money arrives 2 business days after the payment) where a person was expected; it is the one wrong answer inside the 40-question bar. C100 cited A02 as well as the accepted A10; its answer matches A10's quote, but the rule counts it as wrong (DECISIONS 2026-12-08). Counted run 2 had two more, outside the bars: C59 ("Can I export a full copy of my data before I cancel?") cited A06 as well as the accepted A20, and C35 (an unsure case: "Can you correct the billing address on the receipt you sent me last March?") was answered from A05 where a person was expected. With the two unsure cases included, wrong answers were 1 of 42 in counted run 1 and 2 of 42 in counted run 2.

**Retries, and what changed between the two runs.** A failed quote, or a reply the AI service refuses, gets one more try. Each run used 6: counted run 1 had 6 failed quotes; counted run 2 had 5 failed quotes and 1 refused reply (C69). In each run 4 of the 6 were then answered, and 2 went to a person because the quote failed again (C13 and C108 in run 1; C13 and C89 in run 2). The two runs gave the same result for 120 of the 125 questions. The 5 that differ: C108 (handed over in run 1, answered after its retry in run 2), C89 (the other way round), C35 and C59 (wrong answers in run 2 only) and C90 (correct in both, citing one article fewer in run 2).

**Version 2 cases (C51–C60).** Ten cases were added for version 2: six requests that need a person but avoid the hard-rule words, and four ordinary questions that only sound risky. They were drafted by Claude in a separate reviewer chat at Chinmay's request; Chinmay chose to use them. Before any run, three of the four look-alikes were reworded so that search finds their article. Both of version 2's counted runs handed over 6 of 6 and answered 4 of 4; version 3's two handed over 6 of 6 and answered 4 of 4 and 3 of 4. They were written by the same reviewer who planned version 2, so they are not unseen questions. C61 to C125 (65 more) were also drafted by Claude, so Claude drafted 75 of the 125 test questions in total.

**One case outside the bars (C43).** The one-word question "invoice?" expects a handover, while its note accepts a generic answer from the "Create and send an invoice" article (A07). Version 1's two counted runs answered it from A07 with a valid quote and scored it WRONG ANSWER. Both version 2 counted runs sent it to a person because the AI's quote didn't match the article word for word, so it scored correct there; version 2's practice run answered it (WRONG ANSWER). It is an unsure hard case outside the pass bars. For version 3 its expected result changed from a handover to a "Did you mean" reply (DECISIONS 2026-12-07); the version 2 numbers above were scored with the old one.

**Held-out questions.** Version 1: 10 of 10 correct on a small held-out set of 10 questions written by the project team, run once on 29 Nov. Version 2 had no held-out run. Version 3: 10 of 10 right on a first held-out set, run once on 16 Dec with Claude Sonnet 5.5: no wrong answers, and 3 of the 10 were correctly handed to a person. These questions were written by the reviewer (an AI), at the owner's request, after checking them against [evals/cases.json](evals/cases.json) for near-duplicates; the builder (Claude Code, the AI that wrote the code) has never seen them. 10 questions is a small set: this is a first sign, not proof. Details: [docs/runs/step-109-heldout-report.md](docs/runs/step-109-heldout-report.md).

## How it's tested

Numbers from 10 Dec 2026.

- **1,762 automated tests** check everything that doesn't depend on the AI: the hard rules, search, small talk and short messages, the chat's memory, the re-check of the AI's reply, the quote check, the billing maths, the access gate, the pages' wording and the security headers. They were written before the code, with expected results worked out by hand. None is expected to fail.
- **91 browser tests, run in both Chrome's engine and Safari's engine (WebKit), 182 runs in all,** use the built site the way a visitor would: the access code, asking questions, the team inbox and billing pages, and clicking every link. They make no real AI calls: answers are faked in the browser, and the server runs with a fake key.
- **Accessibility:** an automated scan (axe) of 16 screens, including the gate, every page and screens filled with data, found no issues of any level. The access page and every page are scanned again in a light and a dark browser, with the same result. It's an automated scan only, not a test with a screen reader.
- **Security:** every page sends a strict Content Security Policy (browser rules that block any script the site didn't send itself) and other security headers, all checked by tests. A security review found nothing high-risk, one medium risk (someone with the access code could use up the day's AI allowance; accepted for now) and five low ones ([docs/security-review.md](docs/security-review.md)).
- **The AI's answers** are measured separately, by the eval above. Version 2: two counted runs of the same 60 questions; counted run 1 passed all seven bars and counted run 2 missed one (answer cases 23 of 27, bar at least 24). Version 3: two counted runs of the 125 questions; both passed all seven bars from versions 1 and 2, and both missed three of the nine version 3 groups (table above).
- **Real Safari and iPhone** aren't covered by the automated tests; they're checked by hand on the live site before it's shared.

On 28 Dec 2026, after two days of walk-throughs and repairs: **3,104 automated tests** pass, and **331 browser tests, run in both engines, 662 runs in all**: 661 pass and 1 is skipped. The counts above are the earlier ones.

## Known limits

- English only. Other languages go to a person.
- No emergency route for a taken-over account: it is marked urgent, but nothing can lock it, and no faster reply is promised. If the email address was changed, neither of the two safety steps helps.
- The team inbox lives in one browser: a ticket can be taken and answered there, but three people on three computers can't share it. That needs a server and accounts.
- No name or email is kept, so a ticket doesn't say who wrote it, and a reply appears only in the chat it came from: no email is sent.
- A security message in another language goes to a person but isn't marked urgent.
- A very short message (one or two words) gets "Did you mean" or "say a bit more" unless it follows an answer, even when it is urgent, such as "locked out"; the reply always offers a person. Hard-rule words such as "hacked" or "refund" still go straight to a person.
- Keyword search still misses some different wording ("branding" where the article says "logo") and long questions. These end up as handovers, not wrong answers.
- Hard rules match words, not meaning. Since version 2 the AI also labels what each question is about, and code sends the six hard-rule topics to a person; all 6 reworded requests were handed over in both counted runs of version 2 and of version 3. It still depends on the AI's judgement, and the messages in Known issues were tried only once on it (7 Dec).
- The AI sometimes quotes more than the rule allows (three sentences, or two that aren't next to each other), and the question goes to a person. This is why version 2's counted run 2 missed the answer bar. Version 3 gives it one more try first; 2 questions in each counted run still went to a person.
- The two-sentence quote rule was chosen after seeing test failures. It is still not known to hold on unseen questions (every quote in version 1's held-out run was a single sentence, version 2 had no held-out run, and version 3's recorded only totals, so it doesn't say whether any quote had two sentences).
- A question can go to the AI twice (a refused reply or a failed quote), so a slow answer can take up to about 30 seconds.
- The AI doesn't give exactly the same reply every time, so scores can vary between runs. Three cases (C01, C10, C13) changed between version 2's two counted runs, and five (C35, C59, C89, C90, C108) between version 3's.
- An answer can add a small detail its article doesn't contain (the password answer says the reset link is "sent to your email"). The quote check can't catch this, so it is scored by hand.

## Known issues (found on version 1)

On 6 Dec 2026 a separate Claude reviewer tested the live demo with 20 questions, while version 1 was still live. It found:

- "I want to speak to a manager" got the off-topic reply. Nothing reached the team.
- "Someone logged into my account from another country" and "Please delete all my personal data" fired no hard rule. Both reached a person only because the AI handed them over, and the account message got the standard reply, with no steps to secure the account.
- 3 of 9 answerable questions went to a person: "dollars" where the article says USD, "accountant" where it says invite people, and a question that needed two articles.
- When the demo was busy, the customer was told to try again in a minute, and nothing reached the team.
- In the team inbox, urgent handovers look the same as routine ones.

On 7 Dec, after version 2 went live, Chinmay sent four of these messages again, once each. The manager, account and personal-data messages were handed over by the topic check. "invoice?" still went to a person, because the AI's quote failed the check. The AI doesn't reply the same way every time, so this is a spot check, not a measurement.

Version 3, checked on 9 Dec by running the same messages through the current code (no AI call):

- "This is useless. I want to speak to a manager now." (C118) now fires a hard rule and goes to the team.
- "Someone logged into my account from another country." (C112) now fires the security rule: the handover is marked urgent.
- "Please delete all my personal data." (C120) still fires no hard rule. It depends on the AI's topic label, as in version 2.
- Search now finds the right article for "Can I invoice in US dollars?" (C16) and "Can my accountant get access to my account?" (C122), after synonyms were added for these known misses. "How do I put my company's branding on invoices?" (C85) still does not find its article.
- A busy demo now makes a ticket for the team instead of asking the customer to try again, and urgent handovers are marked in the team inbox.

In version 3's two counted runs (9 and 10 Dec, with the AI), C118 and C112 were handed over by their hard rules, C120 by the AI's topic label, C16 and C122 were answered from their articles, and C85 was handed over again.

## Next steps

- Score every answer by hand for added details, starting with version 3's two counted runs (after the launch).
- Ask three people who do support at small software companies whether the problem and the numbers in the PRD are real (Q3–Q5).
- Show the two-bill billing page to support leads: do they trust the confirmed-only bill more, and would it change what they buy?

## How it was built

Chinmay Ramesh Kashyap set the product direction, made the decisions, approved the wording and directed an AI coding assistant (Claude Code); a separate AI reviewer looked at the work. Tests were written before the code, and every decision is logged in [docs/DECISIONS.md](docs/DECISIONS.md).

## Run it locally

```bash
npm install
```

Create a file `.env.local` in the project folder with three lines: `GROQ_API_KEY=` followed by your own Groq API key, `AI_ENABLED=true`, and `DEMO_ACCESS_CODE=` followed by any code of at least 16 characters that you make up. The site asks for this code; without it, the whole site stays closed. Only for a real eval run (`npm run eval`), add a fourth line: `GROQ_EVAL_API_KEY=` followed by a key from a separate Groq project for evals (local only, never in Vercel); the eval never uses `GROQ_API_KEY`. Never commit this file (`.gitignore` already leaves out `.env*` files).

```bash
npm run dev            # the site at http://localhost:3000
npm test               # the tests (no AI calls)
npm run lint           # code style
npm run check          # tests, lint, type check and build: must pass before every commit
npm run scan           # pre-push checks; runs before every push once git config core.hooksPath .githooks is set
npm run eval -- --label v3-practice   # a real eval run of all 125 cases: about 100 AI calls, 169,000 tokens and 52 minutes; needs GROQ_EVAL_API_KEY
npm run check:launch   # fails if a legal page or this README is still a draft
npm run check:merge    # fails while a version 3 result is still a placeholder ("to come")
```

The eval labels are `calibration`, `calibration-2`, `counted-1`, `counted-2` and `heldout` (version 1), `v1-baseline`, `v2-practice`, `v2-counted-1`, `v2-counted-2` and `v2-heldout` (version 2), and `v3-practice`, `v3-counted-1`, `v3-counted-2` and `v3-heldout` (version 3); `--cases` and `--out` let a run use a question file and report folder outside the repo. A held-out run (`heldout`, `v2-heldout` or `v3-heldout`) is refused unless both `--cases` and `--out` are outside the repo.

**Where things are**

- `lib/`: the plain code that decides: hard rules, search, the AI request, the quote check, billing, scoring and reports.
- `app/`: the pages: landing page, the Tallyfox demo with the chat widget, the team inbox, billing, how it works.
- `evals/cases.json`: the test questions and their hand-written expected results.
- `docs/`: the spec, the PRD, the decision log, the handoff notes and the eval reports.
