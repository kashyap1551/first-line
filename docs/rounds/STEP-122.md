# Step 122: the second walk (night of 27 Dec 2026)

Part 7 of the night plan: the same six people with fresh helpers, and two new ones.

**Who judged:** AI. A fresh AI helper per person, from pictures only, and the builder (an AI). No real person used it. This is not a user test. Where the AI of the product would answer, answers were written by hand; the test server has no AI, so anything else that needs one shows "The demo is busy".

## Pass bars (written before the walk)

1. P1 to P6 as in [STEP-117.md](STEP-117.md), plus:
   - **P7**, a freelancer who guards their privacy: can say what is kept, where, and how to get rid of it.
   - **P8**, keyboard only and text twice as large, no code: can always see where the keyboard is and what each press did.
2. Every finding rated 3 or 4 is repaired, or listed as open with the reason. No bar is moved.
3. Every repair of behaviour has a test.

## What they found, and what happened

The helper's rating is in "Bad"; where the builder rates it lower, both are shown with the reason.

| Who | Bad | What | What happened |
|---|---|---|---|
| P1, P2, P4, P7 | 4 | A reply is promised; nothing can send one, and nothing says where it would appear | Repaired: the team writes a reply in the inbox, it shows in the customer's chat, and the handover says so |
| P1 | 4 | The inbox has no reply box | Repaired (same) |
| P3 | 4 | No way to lock the account or reach someone now; the steps may not help; nobody asks which account (one problem, three findings) | **Open.** FirstLine has no lock, no accounts and no emergency line, and the help centre names none. It now says "I can't lock the account from here" instead of leaving it unsaid |
| P8 | 4 | After jumping to the bill, the next Tab leaves the demo for the footer | Repaired: a link back to the questions under the inbox and the bill |
| P1 | 3 | No "I've got this", no shared queue: three agents can't work from it | **Open.** Needs a server with accounts that stores customers' messages; the demo stores none. Also no name on a ticket, for the same reason |
| P3 | 3 | An urgent matter gets the same "within 1 business day" | **Open.** The promise is the owner's approved sentence; a faster one is the owner's decision |
| P2 | 3 | "How long" opens a second ticket and reference; later replies quote only one; the team's top card is "how long" | Repaired: answered from the record, naming every open reference |
| P2 | 3, builder 2 | Nothing on what happens next with the money | An apology and "a person checks it" are said, and where the reply appears. No source gives a refund time, so none is promised |
| P3 | 3 | "I can't log in now" after a takeover reads as routine | Repaired: "The team has this with your urgent message" |
| P3 | 3 | "hello??" doesn't say urgent or that nobody is there now | Repaired: says urgent and the office hours |
| P4 | 3 | "and that?" goes to the team without asking what is meant | Fault of the walk script (it answered for the server). The real server asks "Which part do you mean?" |
| P4 | 3 | The quote doesn't show where the logo goes | The hand-written answer of the walk, not the product |
| P4 | 3 | On a phone the answer starts above the screen | Repaired: the page brings the new question into view |
| P4 | 3, builder 2 | "Unverified" reads as "might be wrong" | Left: it is the product's central word, approved by the owner. Suggestion on the morning page |
| P1 | 3, builder 2 | "Hard-rule topic marked by the AI (topic check)" is jargon | Left: approved wording; the summary under it says what the matter is |
| P6 | 3 | Nothing near the top says who built it | Repaired: the footer's line and case-study link also under the doors |
| P6 | 3 | On a phone the inbox and the bill are far away, behind tiny links | Repaired: two clear buttons, and a link back |
| P6 | 3 | On the obvious path both bills show the same | Repaired: a sentence says how to make them differ |
| P7 | 3 | "Where do you keep what I write?" gets a ticket | Repaired for that and a few like phrases: answered by code |
| P7 | 3, builder 2 | "Delete all my personal data" got "demo is busy" and a ticket | The busy line is the test server without AI. The phrase is not one of the owner's hard-rule forms: proposed in `private/PROPOSALS-1227.md` |
| P8 | 3 | Enter on "The bill" shows no ring | Repaired: the panel takes the keyboard and is outlined |
| P8 | 3 | A menu link on the privacy page lands on the front page with no word why | Repaired: "That page needs the access code", with a link to the try |

**Small ones repaired on the way:** a status reply is no longer called small talk; a fed-up message is answered with sorry first; bill lines carry the customer's reference; the guided try counts the questions left; "these steps" became "the steps below".

**Small ones left:** newest ticket first; drafts of help articles can't be edited; the accuracy table is of the model it names; "Not counted: Invalid input"; no time zone on bill times; "Send" can sit below a phone's screen after a long answer; the "Demo only" boxes take room; "Are you sure?" doesn't say what goes; the privacy page is long; faint button outlines; two dates of test runs; "Still being built" twice.

## Open after this walk

**The bar "0 problems rated 3 or 4" is not met: 3 are open** (one rated 4, two rated 3): no emergency route for a taken-over account; no shared queue for a team; no faster promise for urgent matters. None of them can be repaired by plain code without a decision, accounts or a new promise.

## Measured after the repairs (one computer, so a comparison, not a promise)

- Slow phone, middle of 5: largest content 1.50 to 1.56 s, layout jumps 0.011 or less, slowest reaction 48 ms or less, on all seven pages measured. Before tonight the bill jumped 0.948 and the chat 0.153.
- Accessibility scan: 0 findings. Keyboard walk: every stop shows a focus ring and is in view. Nothing sticks out at 320 to 1920 or at 200% text.
- Found by trying to break it again: with 2,000 saved messages the team inbox took 43 seconds to open. Step 120's "show everything written after" caused it. A ticket now shows the five messages after it: 2 seconds.
- Found while re-reading the reply flow: a team reply sat under the old ticket, out of sight if more had been written since. It now appears at the time it was written, with its reference.
- All of the above was judged by AI helpers and scripts. No person has used it.

## Checks

`npm run check` and `npm run e2e` after the last change of code: in STEP-123.

## Back to Part 5, then Part 7 again (27 Dec, later the same day)

The plan says a 3 or 4 goes back to Part 5. The first time, the three open ones were only listed. Now:

**Repaired:** a ticket can be taken ("Who has it") and the customer is told; an urgent message says whether the team is in, and if not when it is next; after a changed email address the reset link is flagged as risky; a follow-up says there is nothing more to do from here; the chat says it stays after closing the page and that no email is sent; How it works gives the figures for the model that answers today.

**Walked again** by the two people who raised them (head of support, account taken over), fresh helpers, pictures only, two rounds. The second round found that on a phone "A person on the team has taken this" was out of sight: repaired, with a browser test that failed first. The same round also found the office hours and the reset warning below the visible part of the first urgent answer, the warning after the step it warns about: both moved above the steps, with a browser test that failed first. These last two repairs and the follow-up lines were checked by tests and by the builder looking at the pictures, **not by another helper**. The other six people were not walked a third time.

## Open after that round: 6 (replaced by the last section below)

| Bad | What | Why it stays |
|---|---|---|
| 4 | Nothing can lock a taken-over account, and there is no emergency contact | No such thing exists in the demo or its help centre; a button that locks nothing would mislead |
| 4 | An urgent matter waits for office hours like any other | Help article A25 promises 1 business day, and the AI quotes it. A faster promise is the owner's (`private/PROPOSALS-1227.md`) |
| 3 | Nobody is asked who they are; a ticket has no customer | The demo keeps no name or email, as its privacy page says; identity comes with sign-in |
| 3 | A reply appears only in this chat, in this browser | No email address is kept and nothing sends email |
| 3 | Three agents on three computers can't share the inbox | Needs a server that stores customers' messages |
| 3 (builder: 2) | The reason "Hard-rule topic marked by the AI (topic check)" is jargon | Approved wording; the summary under it says what the matter is |

The count rose from 3 to 6 because the fresh helpers were stricter and saw more, not because something broke. **Who judged:** AI. No real person.

**One unexplained browser-test stall.** `on a phone, what the team did is in view when the customer comes back` timed out in the Safari engine (webkit) twice: in one full run and in one repeat of its file. It stalled between the first and second question, with no line saying on which action. It then passed in several hundred repeats, alone and in company, and in the next full run. A suspected product fault (typing lost when a late answer arrives) was tested on its own and does not happen. The test was not changed. If it comes back, look here.

## All eight walked again on the final code (27 Dec, last round)

The rounds above walked only two of the eight after repairing. The plan asks for the same six with fresh helpers plus two new ones, so all eight were walked again, more than once, until a fresh helper had judged each person on the final code.

**Who judged:** AI. A fresh helper per person, from pictures only; the builder (an AI) sorted the findings. No real person.

**Found and repaired in the last round** (each repair of behaviour has a browser test in `e2e/walk-three.e2e.ts` or `e2e/walk-two.e2e.ts`, seen failing first; a styling change to the keyboard outline has none):

| Who | Bad | What | Repair |
|---|---|---|---|
| P3 | 3 | On a phone the two safety steps were out of sight | The chat grows while a new urgent answer is open |
| P3 | 3 | "what do i do" got no action | It says the two steps above still stand |
| P6 | 3 | Can't tell what the builder did | One sentence under "Built by" (DRAFT) |
| P7 | 3 | A request to delete data got no way to do it | It says how to remove what this browser holds |
| P7 | 3 | "Are you sure?" did not say what goes | It says so, comes into view, and the clearing is confirmed |
| P8 | 3 | No way from the Impressum or privacy page back to the demo | "Try it without a code" in their menu |
| P8 | 3 | With large text the focused question was off screen, and an answer had a few lines of room | The two-column layout is now used only when there is room for the text |
| P8 | 3 | After a press the keyboard sat on the next question, or fell back to the page | It goes to the new reply |

**Two findings were faults of the walk script, not of the product:** a hand-written answer replaced the real answer to "Where do you keep what I write here?", and a fixed number of Tab presses never reached a question.

## Open now: the bar "0 problems rated 3 or 4" is not met, 4 are open

| Bad | Who | What | Why it stays |
|---|---|---|---|
| 4 | P3 | Nothing locks a taken-over account; no emergency or out-of-hours route, so it waits for office hours | No such thing exists in the demo or its help centre. A button that locks nothing would mislead. A faster promise is the owner's (`private/PROPOSALS-1227.md`) |
| 3 | P3 | If the email address was changed, neither safety step helps | The help centre has no step for that, and none is invented |
| 3 | P3 | Asking "what do i do" again gives nothing new | Same reason |
| 3 | P1, P3 | Nobody is asked who they are; a ticket has no customer and no email is sent | The demo keeps no name or email, as its privacy page says; accounts and email are non-goals in the PRD |

P2, P4, P5, P6, P7 and P8: nothing rated 3 or 4 in the last round.

**The earlier count of 6 is not 6 minus repairs.** Three of them were rated 2 or lower by the last helpers: replies only in the chat, no inbox shared between computers, and the label "topic check". The label got a plain line under it. For the other two nothing changed, so read that as a different helper, not a repair; both stay unrepaired.

**One speed bar is met only in part.** With a saved chat that ends in a long reply, that reply is the largest thing on screen and appears after 2.7 s on the slow phone (bar 2.5 s), before tonight and now alike: it is kept in the browser and can't be drawn before the script loads.

**Against the plan's order.** The plan says to build the guided try (Part 6) only when no 3 or 4 is open. It was built in Step 121 while finding 8 of STEP-117 (rated 3) was only partly repaired, and the second walk had not happened yet. That can't be undone. The plan was also not re-read before every part on the first pass.
