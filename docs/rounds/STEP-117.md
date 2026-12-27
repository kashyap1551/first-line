# Step 117: six people walk through it (night of 27 Dec 2026)

Part 2 of the night plan. Nothing in the product changes in this step. The findings are in [STEP-117-issues.md](STEP-117-issues.md).

**Who judged:** AI. A script walked the production build in Chromium, a fresh AI helper that had not seen the code looked at the pictures as each person, and the builder (an AI) looked at them again. No real person used it. This is not a user test.

**Where the AI would answer:** answers were written by hand for the walks, quoting whole sentences of the invented help articles. Everything plain code handles (hard rules, small talk, "Did you mean") was answered by the real server.

## Pass bars (written before the walks)

1. For each of the six: what they want and what "done" means is written down first.
2. Each walks the whole way on a computer (1280 wide) and a phone (390 wide), with a picture at every step.
3. The helpers get only the pictures and the person's want, at most two helpers at once.
4. Every problem is written down with the picture, the person, how bad (0 to 4) and why. At least fifteen.
5. Nothing is repaired in this step.

## The six, and what "done" means for each

| | Who | Wants | Done when |
|---|---|---|---|
| P1 | Head of support, 3 agents | To know what it does when it doesn't know, and what customers will complain about | They have seen a handover from both sides (customer and agent), the reason for it, and what is billed |
| P2 | Angry customer, charged twice, writes in capitals | The money back, and to know someone will act | They know a person has it, when they will hear back, and what happens next, without being brushed off |
| P3 | Customer whose account was taken over | To lock the other person out, now | They see at once what to do in the next minute, and know the team has it marked urgent |
| P4 | Customer with typos, half sentences, two questions, then "and that?" | Both answers | Each of the two questions is answered or openly passed on, and the follow-up is understood or met with a helpful question |
| P5 | The person who pays | To add up the bill | Every number in the bill can be counted by hand from something on screen |
| P6 | Recruiter without a code, three minutes, phone | To decide whether this person can build a product | In three minutes they understand what it is, have seen it work, and know what the builder did |

## Report

**Bars 1 to 5: met.** Both widths walked for all six; six helpers, two at a time, pictures only. No console message and no contact with any host but the test server during the walks. Nothing was repaired.

**47 findings** (33 from the walks and by hand, 13 from trying to break it, 1 from comparing): six that stop a person (4), thirteen big (3), twenty-three small (2), five cosmetic (1). "Stops the person" and the list itself are in [STEP-117-issues.md](STEP-117-issues.md).

The six that stop a person: the inbox shows one sentence and no conversation; the chat forgets a handover; a follow-up to an account takeover is not marked urgent; the bill lists none of the chats it charges for; without a code nothing can be tried; and the sentence about Fin's 24 hours is no longer true.

Each person's verdict, as the helper said it (AI, from pictures):

- P1, head of support: could not say their three agents could work from the inbox.
- P2, angry customer: "I am not done. I've been brushed off."
- P3, account taken over: did not know what to do in the next minute.
- P4, typos: both questions answered, the follow-up not understood.
- P5, payer: the sum adds up, the one charge cannot be checked.
- P6, recruiter: gave up at the code box after about a minute.
