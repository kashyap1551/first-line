# STEP-103: user test kit (16 Dec 2026, overnight branch `overnight-1216`)

Written for Chinmay. Written **before** any part of the kit. The report is at the end.

## What the owner asked for
In `private/`: a 30-minute test for 5 support leads (tasks in the widget, the inbox and the billing page; the success measure: do they trust the "billed only on Yes" rule and the handover reasons), a recruiting message, and a results sheet.

## What I will make
In `private/user-test/`, on the owner's Mac only, never committed:
1. `1-recruiting-message.md`: a message to send, short and long version, plus a reply for when someone says yes.
2. `2-test-script.md`: what to say and do, minute by minute, with the exact questions to type and what should appear.
3. `3-results-sheet.csv`: one row per person, opens in Numbers or Google Sheets.

## Pass bars
1. **All three exist**, and the script's minutes add up to 30 or less.
2. **All three places are tested:** at least one task each in the widget, the team inbox and the billing page.
3. **The success measure can be counted.** Each of the two trust questions is asked in the same words to all five, on a 1 to 5 scale, and the line for "yes, they trust it" is written into the script now: **4 of 5 people give a 4 or 5.** For the billing rule there is also a check that they understood it: **4 of 5 can say which chats are billed, without help.** A high trust score from someone who misunderstood the rule does not count.
4. **No leading.** The participant is asked to guess how they would be billed before anyone tells them the rule. The script never says which answer we hope for.
5. **Nothing in the script is invented.** Every question they type either is decided by plain code (I check it by running the code) or is one of the 125 test questions with a known result in the saved 15 Dec run of Claude Sonnet 5.5 (I check the saved file). Every button or label the script names is found in the app's code as it is on `main`.
6. **Safe for the people in it.** Consent before any recording, no names in the results sheet (P1 to P5), and they are told not to type real customer data, because what they type goes to the AI provider.
7. **Nothing from `private/` is staged or pushed.** `npm run check` and `npm run scan` green.

## Tests first, for a step that is mostly words
There is no product code in this step. The "test" is pass bar 5: I write the list of things that must be true of the app, check them with code, and only then write them into the script.

## Report (written after the work)

The kit is on your Mac, in `private/user-test/`. It is not in git and not on GitHub.

1. `1-recruiting-message.md`: read it, put in your times, send it to support people.
2. `2-test-script.md`: print it or keep it on a second screen during the call.
3. `3-results-sheet.csv`: open it in Numbers or Google Sheets.

**How it works, in short:** before they see the demo you ask them how a vendor *should* decide that a question was solved. Then they type five messages, look at what reached the support team, and look at the bill. You ask two 1-to-5 questions (do you trust the handover reasons, do you trust the bill) and read them four chats to see whether they understood who pays for what.

| # | Pass bar | Result |
|---|---|---|
| 1 | All three exist, 30 minutes or less | Pass: the six parts of the call add up to 30 |
| 2 | Widget, inbox and billing page all tested | Pass |
| 3 | The success measure can be counted | Pass: 4 of 5 for each trust question, 4 of 5 for understanding the rule, written into the script before anyone is tested |
| 4 | No leading | Pass: their own definition of "solved" is asked before they get the link; the recruiting message doesn't mention how billing works; the four-chats check is read without feedback |
| 5 | Nothing invented | Pass: the five messages, the order of the inbox (urgent on top), the three reasons shown and the two bills (€0.50 and €1.00) were checked by running the app's own code; the three messages that need the AI came out as described in the 15 Dec Sonnet run; every button named exists on `main` |
| 6 | Safe for the people in it | Pass: consent before recording, P1 to P5 in the sheet, a warning not to type real data |
| 7 | Nothing from `private/` pushed; checks green | Pass |

**Honest limits**
- I have checked the script against the code and the saved runs. I have not run it with a human being. Do the first call with a friend, with a timer.
- Three of the five messages go through the AI, so on the day one may come out differently. The script says what to do then.
- Five people can show you what is broken or unclear. They cannot tell you how many buyers would trust this, so the script has you report "4 of 5" and never a percentage.
- Step 98 (not merged yet) renames one tile on the billing page from "Unconfirmed (silent)" to "Unverified (no click)". The script doesn't name that tile, so it works before and after.
