# Step 117: the list of problems (night of 27 Dec 2026)

Found on `origin/main` at `0bb4dea`, before any repair. **Who judged:** AI (a fresh helper per person, from pictures only, and the builder). No real person. How bad: 4 stops the person, 3 big, 2 small, 1 cosmetic. Pictures are in `private/walk-1227/before/` (not committed), named `p<person>-<width>/<number>.png`. Where the helper and the builder rated differently, the builder's rating stands and the helper's is named.

"State" is filled in when the repairs are made.

## From the six walks (Part 2) and the by-hand checks

| # | Where | Picture | Person | Bad | What, and why it matters | State |
|---|---|---|---|---|---|---|
| 1 | Team inbox | p2 07, p3 05, p1 08 | P1, P2, P3 | 4 | A handover shows one sentence and nothing of the chat around it. The agent can't see what was said before or after, so they must ask again. | repaired: each card shows the three messages before and what was written after |
| 2 | Chat after a handover | p2 04–06, p3 04 | P2, P3 | 4 | The chat forgets the handover. "HELLO??" gets "What would you like to know?", "?????" gets "say a bit more", the offer "Pass to the team" comes again. The customer believes nobody has it. | repaired: asking after it is answered from the record; other off-topic or unclear messages say the team already has it. A few exact phrases only |
| 3 | Team inbox | p3 05 | P3 | 4 | The follow-up "i cant log in now" after an account takeover is not marked urgent and sits below "hello??". | repaired: within 30 minutes of an open urgent one, a message without a topic of its own is urgent too |
| 4 | Chat | p2 02, p1 06–07 | P1, P2 | 3 | Every handover gets the same words. A double charge and a colour question read alike: no word that the charge or the account is what was passed on. | repaired: a first sentence for money, personal data, legal, "are you real" and account security |
| 5 | Chat | p2 02, p3 02 | P1, P2, P3 | 3 | Nothing the customer can quote or point to: no reference, and "within 1 business day" doesn't say which day (the walk was on a Sunday night). | repaired: a reference and the day to expect a reply |
| 6 | Chat | p2 04 | P2 | 3 | "THIS IS USELESS" about a double charge gets "I can only help with questions about Tallyfox". (The reply was typed in for the walk; the saved run's C72 shows the live AI does the same.) | repaired for exact phrases ("this is useless"); other wordings need the AI's instructions (proposal 1) |
| 7 | Chat | p3 04, 60 messages | P2, P3 | 3 | "hello?? is anyone there", "are you a bot?", "what can you do?", "i need help", "I have a question" go to the AI, which can only answer from help articles: they end as a ticket or an off-topic reply. Of 60 things people type first, 30 get no kind, useful reply from code: "heyy", "hiya", "yo", "Hallo", "moin", "👍", "👋", "cool" all get "say a bit more, or I can pass this to the team". | repaired for the phrases in words of three or more; the one-word ones already get "say a bit more". "Hallo" left: an existing test says it is not small talk (proposal 5) |
| 8 | Chat | p3 02 | P3 | 3 | The two safety steps assume the customer can still sign in. Someone whose email was changed gets "Forgot password" and nothing about what to do if they can't get in. | partly: says the steps may not help and that the team has it urgent. The help centre has no step for a changed email, so none is invented |
| 9 | Chat | p4 03 | P4 | 3 | "and that?" goes straight to the team (helper: 4). No question back about which of the two things was meant. | repaired for five exact phrases: FirstLine asks which part |
| 10 | Chat, every reply | p4 02, p2 02 | P1, P2, P3, P4 | 3 | "How this was handled" reads as part of what the customer is told: "Hard rule", "no AI used", "Not billed" under a complaint about billing. A visitor can't tell it isn't meant for the customer. | repaired: a dashed box headed "Demo only" |
| 11 | Chat | p4 02 (1280), p4 04 (390) | P4 | 2 | After a long answer the view jumps to the end of it: the question and the start of the answer are cut off. | repaired: the newest question stays in view |
| 12 | Bill | p5 10–12 | P5 | 4 | The billed chats are listed nowhere. Only the free, unverified ones are. The payer can't check a single thing they pay for. | repaired: "Billed chats" lists each with its answer and quote |
| 13 | Bill, empty | p5 01–02, p1 10 | P1, P5 | 3 | Six zeros, "€0.00 of this bill (–)", and no word on how anything gets counted or where to go. | repaired: says how something gets billed, with a link |
| 14 | Bill | p5 10 | P5 | 2 | "Handed over" shows reasons, not which questions, and doesn't say they cost nothing. | repaired: "Handed over, not billed" lists them |
| 15 | Bill | p5 10 | P5 | 2 | "This month" names no month. "Not counted: Invalid input" is unexplained. | month repaired; "Invalid input" left as approved wording |
| 16 | Bill, phone | p5 01 (390) | P5 | 2 | The first screen on a phone is all counts: no amount of money until a screen further down. | repaired: the amount is the second line |
| 17 | Front door, no code | p6 04, 07 | P1, P6 | 4 | Without a code nothing can be tried. The "demo" is three still pictures with the Yes already pressed. The product (chat, inbox, bill) is never seen working. This is Part 6. | repaired in Step 121: a guided try at /try |
| 18 | Privacy and Impressum without a code | p6 08 | P6 | 2 | The menu offers "Customer view, Team inbox, Billing, Insights", which all lead back to the code box. | left: the menu is shared and pinned; hiding it needs the legal pages to check the code |
| 19 | Front door | p6 02–05 | P6 | 2 | "Still being built … more features are on the way" twice on one screen. (Approved wording and places, Step 112: left, and written for the owner.) | left: owner's approved words |
| 20 | Front door | p6 05 | P6 | 2 | What the candidate did is one small footer link. (Owner's words and layout: left, and written for the owner.) | left: owner's words and layout |
| 21 | Front door and home card | p6 02 (390), home | P1, P6 | 1 | In the example card the yellow dot breaks away from its label "Not billed: 0 unverified" onto the line above. | repaired |
| 22 | Front door | p6 02–04 | P6 | 2 | Two test-run dates (10 and 15 Dec) on one page, with nothing saying they are two different runs for two different things. | left: approved wording; written for the owner |
| 23 | Inbox | p1 08, p3 05 | P1, P3 | 2 | Reason lines are written for a builder: "Hard-rule topic marked by the AI (topic check)". An agent wants "Refund or charge", "Account takeover". | repaired: a plain topic line beside the reason |
| 24 | Inbox | p1 08 | P1, P2 | 2 | Nothing says by when the customer was promised a reply. | repaired: the card shows the day a reply is due |
| 25 | Chat on a phone, keyboard | by hand | keyboard and screen-reader users | 3 | The chat is drawn first, but Tab and a screen reader reach it only after all 25 help articles. | repaired |
| 26 | Bill, slow phone | by hand | everyone | 3 | The page jumps while loading (layout shift 0.948; the bar is 0.1). | repaired |
| 27 | Chat, slow phone | by hand | everyone | 3 | Largest content after 2.69 s (bar 2.5) and a jump of 0.153 (bar 0.1). | repaired; the numbers are in the scorecard (Part 7) |
| 28 | Chat, bill, privacy at 200% text | by hand, phone | people with poor sight | 2 | The page scrolls sideways (33, 21 and 13 px). | repaired |
| 29 | Chat, insights | by hand, phone | everyone | 2 | "Clear this chat" and the source links are 16 px high, a fold-out 20 px; Send, Yes, No and Mark done are under 44 px. | repaired |
| 30 | A shared link | by hand | P6 | 2 | No picture for a shared link, and the browser tab of the front door says "FirstLine: private demo" although the front door is public. | picture repaired; the tab title "FirstLine: private demo" is left to the owner |
| 31 | Browser tab | by hand | P6 | 2 | The icon is the framework's, not the product's. | repaired: a mark drawn for FirstLine, to be approved |
| 32 | Chat | p1 01 (chat empty), p3 01 | P3, P6 | 1 | The empty chat suggests only a PayPal question; nothing shows that a person can be asked for. | repaired: says "human" reaches a person |
| 33 | Insights | p1 11–13 | P1 | 1 | "Answered" leaves out the answers the customer refused, so how often the bot was wrong is hard to see. | left: the table's wording is approved |

## Found while comparing (checked at the source)

| # | Where | Bad | What, and why it matters | State |
|---|---|---|---|---|
| 47 | Front page, bill, How it works, README, PRD | 4 | FirstLine says Intercom's Fin counts a quiet customer as resolved after **24 hours**, and links to Fin's pricing page. That page and Intercom's help page, downloaded today (27 Dec 2026), both say **48 hours of Fin's first answer**; "24 hours" is on neither. A false statement about a real company, on the front page. (The builder's check of 16 Dec found the 24-hour sentence on the page then.) | repaired: 48 hours in the site, README, PRD and cost model (words DRAFT) |

## Seen, and not ours to change tonight

| What | Why |
|---|---|
| No reply box, assignment or customer account in the inbox; the customer is never asked for an email (P1, P2, P3) | The demo has no real team and no accounts, and the privacy page says no email is asked for. SPEC leaves replying from the team for later. Written under "what still doesn't work". |
| No way to lock an account, no out-of-hours line (P3) | Would be an invented promise about an invented company. |
| "1 logo" answer quoting a sentence that doesn't mention the logo (P4) | That reply was typed in by the builder for the walk. It does show a real limit: code proves a quote is real, not that it supports the answer. |
| The bill's price can be typed over, and only this browser's data is billed (P5) | It is a demo's "what if"; both are said on the page. |
| €0.50 and €1.00 side by side, and the demo counting silence at once (P5) | The comparison of the two rules is the product's point, and the page says both things (approved wording). |
| Invented Yes and No clicks behind the month's bill (P1, P6) | Said on the page. There are no real clicks. |
| The results table is for the earlier model (P1) | Approved wording, traced to its files. |

## From trying to break it (Part 3)

31 attempts on the production build in Chromium. **Who judged:** the builder. Answers from the AI were hand-written.

| # | Attempt | Bad | What happened, and why it matters | State |
|---|---|---|---|---|
| 34 | A question that never gets an answer | 3 | "Checking the help centre…" stays for good and nothing more can be asked. Nothing says what to do. | repaired: says it is slow after 8 s, gives up after 45 s |
| 35 | Connection lost | 3 | "The demo is busy right now. I've passed your question to the Tallyfox team." Neither is true: the person is offline. | repaired: nothing is sent or recorded, the question stays |
| 36 | Very long word without spaces | 2 | The page becomes 1516 px wider than the screen. | repaired |
| 37 | Answer takes 20 seconds | 2 | Nothing changes for 20 seconds: no word that it is slow. | repaired |
| 38 | Reload while waiting | 2 | The question comes back as a "demo is busy" ticket. No warning before leaving. | repaired: the browser asks before leaving |
| 39 | Unsent text, then reload | 2 | The typed text is gone without a warning. | repaired: the browser asks before leaving |
| 40 | Access code expired while the chat is open (401) | 2 | "The demo is busy", and nothing about entering the code again. | repaired |
| 41 | 50,000 characters | 2 | Send is grey and the counter says 50400/500, with no sentence saying why or what to do. | repaired |
| 42 | Storage full or switched off | 2 | The chat works, but nothing says the record is not kept: after a reload the inbox says "No handovers yet". | repaired |
| 43 | 30 MB sent to the server | 2 | The server reads all of it before refusing. Bar "limits on size": not met. | repaired: refused over 20,000 bytes |
| 44 | 80 requests in a row | 2 | All answered. Bar "limits on number of requests": not met. (The owner decided on 30 Nov against a limit; tonight's plan sets the bar.) | repaired for the AI route: 300 a minute per running copy, everyone together, nothing about a visitor kept. No limit on wrong access codes (owner's decision of 30 Nov stands: a shared limit would let a stranger lock visitors out) |
| 45 | An old or damaged saved record with a bad date | 1 | The inbox shows "Waiting NaN h · Invalid Date". | repaired: such a record is dropped |
| 46 | 2,000 saved records | 1 | Pages open in under half a second but are 234,000 px long. One browser can add 20 a day: left. | left |

**Held up:** nothing entered (Send stays grey); code and orders typed into the chat (shown as text, nothing runs); double click on Send, Yes and Mark done (one call, one record); two tabs (stay in step); leaving for another page and back while waiting (the answer arrives); empty, broken and refused answers (a ticket, never a blank); damaged or wrong-shaped saved state (starts empty); wrong addresses (the 404 page); access code of 50,000 characters ("didn't work").

## From comparing with three products (Part 4)

## Sixty first messages (the plan, section 4)

Looked at on 27 Dec, after the parts were finished: the builder had tested many of these phrases but had not collected sixty and read each reply until then. Each message was run as the first one of a chat through the real answer code, with a stand-in that only records whether the AI was asked. **Who judged:** the builder, an AI. Ratings are 1 cosmetic, 2 small.

| Message | What comes back | Judged |
|---|---|---|
| hi | greeting reply | fine |
| hello | greeting reply | fine |
| hey | greeting reply | fine |
| hi there | greeting reply | fine |
| good morning | greeting reply | fine |
| good evening | greeting reply | fine |
| hallo | "say a bit more", offers the team | 1: a greeting should get a hello |
| moin | "say a bit more", offers the team | 1: a greeting should get a hello |
| yo | "say a bit more", offers the team | 1: a greeting should get a hello |
| howdy | "say a bit more", offers the team | 1: a greeting should get a hello |
| are you a bot? | says what it is | fine |
| are you a real person? | handed to a person | fine |
| who are you? | says what it is | fine |
| is this a human | handed to a person | fine |
| what can you do? | says what it is | fine |
| can I talk to someone | handed to a person | fine |
| human | handed to a person | fine |
| agent please | handed to a person | fine |
| I want to speak to a person | sent to the AI (a person if it cannot help) | 1: reaches a person, but by the AI, not by the fixed rule |
| call me | "say a bit more", offers the team | fine |
| u there?? | "Yes, I'm here" | fine |
| is anyone there | "Yes, I'm here" | fine |
| hello?? | greeting reply | fine |
| ? | "say a bit more", offers the team | fine |
| ?? | "say a bit more", offers the team | fine |
| ... | "say a bit more", offers the team | fine |
| 👍 | "say a bit more", offers the team | 1: should read as "fine" |
| 👋 | "say a bit more", offers the team | 1: a greeting should get a hello |
| 🙂 | "say a bit more", offers the team | fine |
| 😡 | "say a bit more", offers the team | fine |
| ok | "Anything else?" | fine |
| okay | "Anything else?" | fine |
| yes | "say a bit more", offers the team | fine |
| no | "say a bit more", offers the team | fine |
| test | "say a bit more", offers the team | fine |
| testing 123 | "say a bit more", offers the team | fine |
| asdfgh | "say a bit more", offers the team | fine |
| help | "Did you mean" with article titles | fine |
| help me | "Did you mean" with article titles | fine |
| please help | "Did you mean" with article titles | fine |
| i need help | asks what happened | fine |
| hello I have a problem | asks what happened | fine |
| I have a question | asks what happened | fine |
| can you help me? | asks what happened | fine |
| it doesn't work | asks what happened | fine |
| something is wrong | asks what happened | fine |
| this is useless | says sorry, offers a person | fine |
| urgent!! | "say a bit more", offers the team | 2: should not have to say more (listed in the README's known limits) |
| locked out | "say a bit more", offers the team | 2: should not have to say more (listed in the README's known limits) |
| login | "Did you mean" with article titles | fine |
| invoice | "Did you mean" with article titles | fine |
| price | "Did you mean" with article titles | fine |
| thanks | greeting reply | 1: kind, but no "you're welcome" |
| thank you | greeting reply | 1: kind, but no "you're welcome" |
| danke | greeting reply | 1: kind, but no "you're welcome" |
| bye | says goodbye | fine |
| how are you? | greeting reply | fine |
| what's up | greeting reply | fine |
| nice | "say a bit more", offers the team | fine |
| Ich habe eine Frage | sent to the AI (a person if it cannot help) | 2: a German opening ends with the team (other languages go to a person, as published) |

60 messages: 47 fine, 10 rated 1, 3 rated 2, none 3 or 4. A ticket is opened at once only for the 5 that ask for a person; the others that reach the team go through the AI first. Nothing was changed; the ratings of 1 and 2 are left open.
