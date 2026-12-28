# Step 132: the privacy page says everything

28 December 2026. Built by the builder (an AI). The part was chosen by the reviewer (an AI), not by the owner. The reviewer said yes, as a draft, to the sentence about the "second look" (proposal 4). **Every other new word is the builder's draft. The owner has read none of them.** Nothing is on the live site.

## What was wrong, and is repaired in the words

| # | The page said | What the code does | Now |
|---|---|---|---|
| 1 | "Only the question you type into the chat." | The last 2 turns of the chat go too, with the demo's replies (the page said so two paragraphs later) | Says both in the first sentence |
| 2 | A refused or failed reply means the request is sent once more | Also when the AI isn't sure: once more, with other help articles (Step 114) | Added |
| 3 | Nothing about a busy service | If Anthropic says it is too busy (429 or 529), the same request is tried up to two more times | Added |
| 4 | Messages of one or two words are answered without the AI | Not after an answer, and not a title picked from "Did you mean": those go to the AI | Said |
| 5 | Refund, hacking and data-protection messages "skip the AI" | At once, yes. But with the **next** question they go to the AI service as one of the last 2 turns | Added |
| 6 | The browser record lists what it holds | Missing: the team's written reply, who has the ticket, the short summary for the team, the articles offered | Added |
| 7 | Host logs are handled "to show this demo to invited visitors" | The front page, the guided try and this page open without the code, so anyone's visit is logged | "invited" removed |

The same check on the words that appear only with "your own articles" switched on: the articles go with any question **meant** for the AI (not only one it answers), and the paste box's text is kept in the tab too. Both said now. The chat's own reply to "do you store this?" now says "Questions that go to the AI" instead of "Questions the AI answers".

## Every sentence, against the code

"Outside" means: not something our code can show. It rests on the earlier records named; **not opened again today**.

### Top, "Who is responsible", "What this demo collects"

| Sentence (start) | Where in the code | True? |
|---|---|---|
| "FirstLine is a private portfolio demo. Tallyfox ... is invented." | `lib/help-centre.ts` | True if "private" means a personal project. The front page and the guided try are open to anyone. Left as it is, see proposals |
| "Chinmay Ramesh Kashyap, for this private portfolio project." | none | Outside |
| "Only what comes from the chat: the question you type ... last 2 turns" | `app/demo/chat-widget.tsx` (`submit`), `app/api/answer/route.ts` | Was not true (1), repaired |
| "We don't ask for your name, your email address or anything else." | the only fields are the chat box and the code box | True |
| "Like any website, the host also receives some technical details" | Vercel | Outside |
| "When you enter the access code, the site checks it and then forgets it." | `app/access/enter/route.ts`, `lib/access.ts` | True |
| "When you ask something after an earlier question ... each cut to 300 characters." | `lib/history.ts`, `historyToSend` | True |
| "Please don't type personal information" | none | A request |

### "Where it goes"

| Sentence (start) | Where in the code | True? |
|---|---|---|
| "Our server on Vercel ... aren't saved in a database or a file." | `app/api/answer/route.ts`: no database, no file write | True |
| "To write the answer, our server sends ... up to 5 of the demo's help articles and fixed instructions." | `lib/answer.ts`, `lib/anthropic.ts` (`buildRequest`) | True. The retry after a failed quote adds one fixed line to the instructions |
| "If the first reply is refused or its quote fails ... up to two more times." | `lib/answer.ts` (`retry`), `lib/anthropic.ts` (`withRetries`) | Was incomplete (2, 3), repaired |
| "We don't send your IP address, your browser details or any ID." | the request holds the model, limits, instructions and one message | True |
| Anthropic deletes within 30 days, up to 2 years if flagged, no training, no Zero Data Retention agreed, regions | `docs/legal/anthropic-facts-2026-12-15.md` | Outside |
| "Groq, only as a backup. If Anthropic can't answer in time, or our daily limit ... is used up" | `lib/ai-provider.ts` (`withFallback`): any failure except an unusable reply | True. It is only true while `AI_PROVIDER` is unset or `anthropic` |
| Groq's Zero Data Retention, usage records, place | `docs/legal/privacy-facts.md` | Outside (the owner's record) |
| "Some questions skip the AI ... that ask for a human." | `lib/rules.ts` | True |
| "The same question in other words still goes to the AI." | `lib/rules.ts` looks for words | True |
| "Greetings and thanks ... unless it follows an answer or is a title you picked." | `lib/smalltalk.ts`, `lib/clarify.ts`, `lib/answer.ts` | Was not true (4), repaired |
| "A message answered by our code can still go to the AI later" | `historyToSend` takes the last 2 records of any kind | New (5) |
| "A question that is empty or longer than 500 characters is turned away" | `lib/answer.ts` (`QuestionSchema`) | True |
| "While the demo is paused, no question goes to Anthropic or Groq." | `lib/answer.ts`: paused returns before any call | True |

### "What stays in your browser"

| Sentence (start) | Where in the code | True? |
|---|---|---|
| "The demo keeps a record in ... localStorage ... 20 demo questions per day." | `lib/chat-store.ts`, `app/components/use-events.ts` | True |
| The list of what one record holds | `ChatEvent` in `lib/chat-store.ts` | Was incomplete (6), repaired. A new field now fails the type check until the page names it |
| "The record stays until you click "Clear this chat" ..." | `clearAll` | True |
| "Only your new question and the last 2 turns ... never sent." | `historyToSend`: quotes and the team's reply are left out | True |
| The "This is wrong" notes stay in the browser and are deleted by "Clear this chat" | `lib/insight-notes.ts`, `clearAll` | True |

### "What we don't do", "Logs kept by the host"

| Sentence (start) | Where in the code | True? |
|---|---|---|
| "No accounts. One shared access code" | `lib/access.ts` | True |
| "One cookie only ... 30 days ... a check value made from the code" | `lib/access.ts` (`accessCookieHeader`) | True |
| "No analytics or tracking. The pages load no outside scripts." | no such package; `lib/security-headers.ts` allows only the site itself | True |
| "Our code never logs your question or the earlier turns" | `tests/no-visitor-logging.test.ts` | True |
| Vercel logs each request, kept 1 hour | `docs/legal/privacy-facts.md` (checked 1 Dec) | Outside |
| "For each call to Anthropic, our server adds one line ... never your question or the answer." | `lib/anthropic.ts` (`logCall`), `lib/answer.ts` (`logFailure`), `lib/ai-provider.ts` | True |

### "Legal basis", "Sending data outside the EU", "Your rights"

| Sentence (start) | Where in the code | True? |
|---|---|---|
| "We handle your question ... showing this portfolio demo to visitors ..." | open pages in `lib/access.ts` (`OPEN_PATHS`) | Was narrow (7), repaired. Whether the legal basis is right is a legal judgement, not checked |
| "The access cookie is strictly needed" | legal judgement | Outside |
| "The server code that answers your question runs in Frankfurt" | `vercel.json` (`fra1`) | True |
| Vercel, Anthropic and Groq transfer rules | the two records | Outside |
| "Our server stores nothing about you and can't tell visitors apart" | only counts in memory, none per visitor | True |
| ""Clear this chat" deletes it" | `clearAll` | True |

## Not checked, and worth knowing

- **Which AI really answers on the live site is not something the code can show.** If `ANTHROPIC_API_KEY` is not set in Vercel, every question goes to Groq and the Anthropic paragraph describes something that doesn't happen. The owner has to look once.
- The facts about Anthropic, Groq and Vercel were not opened again today.
- "How it works" lists one reason for a second try too few (the unsure one). Its steps describe version 3 as it was measured, so it was not changed; see proposals.

## Checks

- Tests first: the new wording was written into the tests and failed (18 failures) before any word on the page changed.
- New: `tests/privacy-matches-code.test.tsx` runs the code for the sentences above.
- Deliberate break (no second look; the team's reply sent with the history): the two named tests failed; restored.
- **GitHub's run for this step was red.** One browser test still expected an old sentence of the privacy page. The complete checks don't run the browser tests, and the builder didn't run them before the push. Fixed in Step 133, where the whole browser suite passed here before the push.
