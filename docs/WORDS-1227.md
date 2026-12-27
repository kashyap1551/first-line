# New and changed words for visitors, night of 27 December 2026

Every line here is **DRAFT**: written by the builder (an AI), not yet read by the reviewer or approved by the owner. The approved words from before are unchanged, except the four in the first table.

## Changed: Fin's rule (Fin's own pages changed)

| Where | Before | Now (DRAFT) |
|---|---|---|
| Front door, first paragraph | Intercom's Fin counts a customer who goes quiet for 24 hours as resolved | Intercom's Fin counts a customer who asks for no more help within 48 hours of its first answer as resolved |
| Bill, under "Silence counts too" | (the rule Intercom's Fin uses: a chat counts as resolved after 24 hours of silence) | (the rule Intercom's Fin uses: a chat counts as resolved if no more help is asked for within 48 hours) |
| Bill, under the rule switch | …doesn't ask for more help within 24 hours. | …doesn't ask for more help within 48 hours of Fin's first answer. |
| README and PRD | the quote with "24 hours" | the sentence the page has today, with "48 hours", and the date it was read |

## New: replies to things that are not a question yet (lib/openers.ts)

| When the customer writes | FirstLine replies |
|---|---|
| "is anyone there", "u there??" | Yes, I'm here. What do you need help with? |
| "are you a bot?", "what can you do?" | I'm an AI assistant for Tallyfox support, not a person. I answer from the Tallyfox help centre and pass the rest to the team. Type "human" at any time to reach them. |
| "i need help", "i have a question", "it doesn't work" | Of course. Tell me in a sentence what you were trying to do and what happened, for example "My invoice won't send." |
| "this is useless", "wtf" | I'm sorry, that's frustrating. Tell me what went wrong, or type "human" and a person will take it. |
| "and that?" | Which part do you mean? Say it in a few words, for example "the logo" or "the price". |

## New: after a handover

| Where | Words |
|---|---|
| Before the approved words, money | I'm sorry about that. This is about money, so a person checks it. I can't see your account or change a charge. |
| …personal data | This is a privacy request, so a person handles it. |
| …legal complaint | A complaint like this goes to a person. |
| …"are you a real person?" | No, I'm an AI assistant, not a person. |
| …account security | I can't lock the account from here. If you can't sign in or your email address was changed, the steps below may not help. The team has your message marked urgent. |
| Under the approved words | Reference FL-3F9A2C · expect a reply by Monday 28 December. |
| "how long", "HELLO??" after a handover | Your message is with the Tallyfox team (reference FL-…). You don't need to send it again. Expect a reply by … |
| Off-topic or unclear message after a handover | The team already has your earlier message. |

## New: the chat (lib/chat-states.ts)

| When | Words |
|---|---|
| Always, under each demo note | Demo only · See what the team sees |
| Empty chat | Type "human" at any time to reach a person. |
| 8 seconds without an answer | Still checking. This is taking longer than usual. |
| Offline | You're offline, so nothing was sent. Your question is still in the box: send it when you're back online. |
| Access code no longer valid | Your access has ended, so nothing was sent. Copy your question, reload the page and enter the code again. |
| Too many requests | Too many questions are coming in at once, so this one wasn't sent. It's still in the box: try again in a minute. |
| Over 500 characters | That's longer than 500 characters. Shorten it to send it. |
| Browser can't save | Your browser isn't saving this demo. The chat, inbox and bill are lost when you close or reload the page. |

## New: team inbox

Customer: · FirstLine: · Earlier in this chat · Written after this · Follows an urgent message · Charge or refund · Account security · Can't get into the account · Personal data · Complaint · Wants a person

## New: bill

Month · To pay so far · Nothing is billed yet. Ask a question in the customer view and choose Yes under the answer: it appears here. · Billed chats · The customer clicked Yes on these. They are all that FirstLine bills. · Handed over, not billed · These went to a person. They cost nothing.

## New: a shared link

Title: FirstLine: AI support that bills only when the customer says it helped. In the picture: the same headline, and "A portfolio demo. Tallyfox, the company in it, is invented."

## The guided try (Step 121), all DRAFT

| Where | Words |
|---|---|
| Front door, new door | Try it without a code |
| Under it | Press an invented customer's questions and watch the team's inbox and the bill. |
| Page title | Try FirstLine without a code |
| Under it | Tallyfox is an invented company. Press a question as its customer. The answers were saved from a test run; no AI runs here, there is nowhere to type, and nothing is stored. |
| Link back | Back to FirstLine |
| Before the first press | Press a question below. You are the customer. |
| All pressed | That was all of them. |
| Button | Start again |
| Panels | Team inbox · Nothing for the team yet. · The bill · It changes only when you press Yes under an answer. |
| Under an answer | Saved answer from a test run with Claude Sonnet 5.5, 15 Dec 2026. / Decided by code, no AI. / In the test run this followed a question about what the Solo plan costs. |
| The thanks button | Thanks, that helped! |

## After the second walk (Step 122), all DRAFT

| Where | Words |
|---|---|
| Inbox, reply box | Reply to the customer · It appears in their chat in this browser. Nothing is sent. · Send reply · Your reply |
| Chat, the team's reply | Tallyfox team |
| Chat, after a handover | The team's reply will appear here, in this chat. |
| Chat, a handover after an urgent one | The team has this with your urgent message. |
| Status after a handover, several open | Your messages are with the Tallyfox team (references … and …). You don't need to send them again. |
| Status, urgent | …, marked urgent. … The team works Monday to Friday, 9:00 to 17:00 CET. |
| Status, once the team has replied | The team has replied above (reference …). |
| Before the status, to someone fed up | I'm sorry, that's frustrating. |
| Under a status (demo note) | Read from this chat's own record by code, no AI. Nothing new was sent to the team or billed. |
| Asking what is kept | This chat is kept in your browser, not on our server, until you click "Clear this chat". Questions the AI answers are sent to an AI service, which may keep them for a while. The Privacy page has the details. |
| Front door, after a locked page | That page needs the access code. Try it without a code instead |
| Guided try | N questions to press · Back to the questions · Leave an answer without Yes or No, and the two bills differ. |
| Inbox, under the title | Each handover shows why FirstLine passed it on, what was said around it and the day a reply is due. Write back here, and the customer sees your words in their chat. Mark it done when the matter is finished. |
| Bill, under the title | A chat is billed only when the customer chooses Yes under an answer. A handover is never billed, and an answer nobody reacted to is shown as unverified, not charged. The chats are listed below, so each figure can be checked by hand. |

## How it works, new section (Step 123), DRAFT

"What the customer and the team get": four points on the handover and the team's reply, asking afterwards, replies from code, and the guided try. The exact text is in lib/site-copy.ts.

## Back to Part 5 after the second walk, DRAFT

| Where | Words |
|---|---|
| Chat, urgent, sent outside office hours | You wrote outside office hours: the team is next in on [day] at 9:00 CET. |
| Chat, urgent, sent during office hours | You wrote during office hours (Monday to Friday, 9:00–17:00 CET). |
| Chat, once a ticket has a name | A person on the team has taken this. |
| Inbox | Who has it / Nobody yet / Agent 1, 2, 3 / Saved in this browser only. |
| Inbox, above the open list | 1 open ticket has nobody yet. / Every open ticket has someone. |

## After the third walk, DRAFT

| Where | Words |
|---|---|
| Chat, urgent security reply | If your email address was changed, a password reset link may go to the new address. |
| Chat, under a handover | It stays in this browser if you close the page. No email is sent. |
| Chat, asking after an urgent ticket | I can't do anything more from here: the team has to act. |
| Inbox, added to the line at the top | The demo keeps no name or email, so a ticket shows what was written, not who wrote it. |
| How it works | On the same 125 questions Claude Sonnet 5.5 gave 1 wrong answer (none among the 40 test questions), answered 27 of the 27 that the help articles cover and handed over all 6 requests that must go to a person. It missed one of the nine version 3 groups: different words, 4 of 6. |
| Inbox, under "Hard-rule topic marked by the AI (topic check)" | The AI saw a subject only a person may handle: a billing dispute, account security, a legal or personal-data matter, or a request for a person. |

## The walk of all eight on the final code, DRAFT

| Where | Words |
|---|---|
| Chat, asking again about an urgent matter | The two steps above are still what you can do yourself. |
| Chat, under a request to delete data | To remove what this browser holds, press "Clear this chat" under the chat. |
| Chat, before clearing | This removes the chat, the team's tickets, the bill and your notes from this browser. |
| Front door without a code | Chinmay Ramesh Kashyap set the product direction, made the decisions and directed an AI coding assistant (Claude Code); a separate AI reviewer looked at the work. |
| Impressum and Privacy, in the menu | Try it without a code |
| Chat, after "Clear this chat" | This chat was cleared. |
