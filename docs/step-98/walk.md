# Step 98: a support lead's walk (16 Dec 2026)

Written for Chinmay (and the reviewer). Plain words; screenshots are links in the tables.

## What was done

I walked four screens as a **support lead who is deciding whether to trust an AI agent**: the customer demo, Insights, How it works and Billing. On a computer (1440 × 900) and a phone (390 × 844), in light and in dark: 4 screens × 2 devices × 2 looks. Each screen was judged against Nielsen's ten usability heuristics (key below). Every issue has a screenshot, a heuristic and a severity.

The lead's session in the demo had seven questions, one of each kind of outcome: two answered (one confirmed with Yes, one left alone), one answered and then marked No, one the AI was unsure about, one security question (handed over by a hard rule, with the urgent steps), one off-topic, and one word ("invoice") that gets "Did you mean". Then Billing, Insights and How it works. Two failure states too: the AI is busy, and a mistyped price. The five AI-style replies come from the committed Claude Sonnet 5.5 test run of 15 Dec, word for word; the other two are answered by the site's own code. Everything else was refused by the script, so **no AI call was made and nothing was spent**. The script is `e2e/walk.pictures.ts`; the pictures are in [screens/](screens/) (36 full screens and views; close-ups of the spots cited below are in [screens/closeups/](screens/closeups/)); tap sizes are in [tap-targets.json](tap-targets.json).

**Honest limit:** this is one evaluator's walk (mine), not a test with real support leads. Nielsen advises three to five evaluators because one person misses things. Treat the severities as a first ranking for you to overrule.

## The key

**Nielsen's ten heuristics, in plain words**

| # | Heuristic | Plain meaning |
|---|---|---|
| 1 | Visibility of system status | The page tells you what is going on |
| 2 | Match between system and the real world | It speaks the reader's language, not the builder's |
| 3 | User control and freedom | You can undo, cancel, get out |
| 4 | Consistency and standards | The same thing has the same name and place everywhere |
| 5 | Error prevention | It makes mistakes hard to make |
| 6 | Recognition rather than recall | You see the answer; you don't have to remember it |
| 7 | Flexibility and efficiency of use | Shortcuts for people who know the page |
| 8 | Aesthetic and minimalist design | Nothing extra competes with what matters |
| 9 | Help users recognise, diagnose and recover from errors | Clear messages, a way forward |
| 10 | Help and documentation | Help is there when needed |

**Severity (Nielsen's scale):** 1 cosmetic, 2 minor (low priority), 3 major (important to fix), 4 catastrophe (must fix). 0 means not a problem. None here is a 4.

## The issues (24)

Screen names: **Demo** = customer view, **Bill** = Billing, **Ins** = Insights, **How** = How it works, **All** = every page. "New feature?" says whether the fix would need something the site doesn't have; "new words" means the fix needs new sentences (they must be DRAFT).

| ID | Screen | Heuristic | Sev | What a support lead sees | Screenshot | New feature? |
|---|---|---|---|---|---|---|
| **H1** | How | 1 | **3** | The table says "Latest measured run: counted run 2, version 3". Only a screen further down, after the last row and a summary line, does a sentence say the table measures the **earlier AI model (Groq)** and that answers now come from Claude Sonnet 5.5. A lead reads the evidence before learning it is about a different system. | [table start](screens/closeups/hiw-table-start-desktop-light.jpg), [the sentence](screens/closeups/hiw-caveat-and-case-numbers-desktop-light.jpg) | No (move the sentence) |
| **H3** | How | 1, 6 | **3** | On a phone the table is wider than the screen. Only "Measure" and part of the two run columns show. **"Pass bar" and "Verdict" (PASS/FAIL) are off the right edge**, so the one column that answers "did it pass?" is the one you can't see. | [phone table](screens/closeups/hiw-table-phone-light.jpg), [phone dark](screens/how-it-works-phone-dark.jpg) | No (column order) |
| **H4** | How | 2 | **3** | There is no plain-words answer to "how often is it wrong?". A lead must read a nine-row table and paragraphs full of builder words: bars, counted run, fingerprint, held-out, look-alikes. | [table](screens/closeups/hiw-table-start-desktop-light.jpg), [text](screens/closeups/hiw-caveat-and-case-numbers-desktop-light.jpg) | No (new words, DRAFT) |
| **B1** | Bill | 4 | **3** | The idea "the customer didn't confirm" has six names: "Unconfirmed (silent)" (tile), "Unverified chats" (heading), "Unverified" (label), "chats nobody confirmed" (bill line), "Unverified (no click)" (Insights), "goes quiet" (How it works). It is the idea the whole product's bill rests on. | [Billing](screens/billing-desktop-light.jpg), [Insights](screens/closeups/insights-funnel-desktop-light.jpg), [demo](screens/demo-chat-desktop-light.jpg) | No (one wording) |
| H2 | How | 1, 6 | 2 | PASS and FAIL look the same: same bold text, no colour, no symbol. The three FAIL rows (published on purpose) don't stand out. | [PASS and FAIL](screens/closeups/hiw-pass-fail-desktop-light.jpg) | No (styling) |
| I2 | Ins | 1 | 2 | Insights counts a **fixed demo set** (the 10 Dec test run); Billing counts **the lead's own chat**. After playing in the demo, the lead's seven questions are not on Insights, and nothing says so (only "demo data"). | [Insights top](screens/closeups/insights-funnel-desktop-light.jpg), [Billing](screens/billing-desktop-light.jpg) | No (new words, DRAFT) |
| I1 | Ins | 2, 6 | 2 | The funnel lists wholes and parts as equals. "Confirmed" (36) and "Unverified" (17) are the two halves of "Answered" (53), but "Handed over" (50) sits between them, and the percentages (48 + 33 + 45 + 15) add to 141. | [funnel](screens/closeups/insights-funnel-desktop-light.jpg), [phone](screens/insights-phone-light.jpg) | No (layout) |
| D2 | Demo | 5 | 2 | Small tap targets on the phone. **Yes and No**, the buttons that decide what is billed, are 49 × 30 and 44 × 30 px. "Clear demo data" is **91 × 16 px**, under the 24 × 24 px size that the accessibility rules (WCAG 2.2, 2.5.8) set for a target, unless it has free space around it (this one may qualify, so I do not call it a failure of the rule). It is small for a thumb either way. | [phone chat](screens/demo-chat-view-phone-light.jpg), [sizes](tap-targets.json) | No (padding) |
| D5 | Demo | 3 | 2 | A customer's Yes or No can't be taken back, and Yes is the click that bills. After the click the buttons turn into plain grey "Yes". | [chat](screens/demo-chat-desktop-light.jpg) | **Yes** (an undo) |
| B3 | Bill | 1, 6 | 2 | "Billing rule" is a switch, but both bills are always shown. It only moves a highlight ring. A lead expects it to change "the bill". | [Billing](screens/billing-desktop-light.jpg) | No (reword or remove) |
| B5 | Bill | 8 | 2 | On a phone, the bill (the thing a lead came for) is after six count tiles, about 1.7 screens down. | [top](screens/closeups/billing-phone-light-top.jpg), [bill](screens/closeups/billing-phone-light-bill.jpg) | No (order) |
| H5 | How | 2 | 2 | Test-question numbers (C72, C85, C100, C37 …) are used in the text and never explained. | [text](screens/closeups/hiw-caveat-and-case-numbers-desktop-light.jpg) | No (new words, DRAFT) |
| H6 | How | 7 | 2 | The page is six screens long on a computer and nine on a phone, with no jump links. | [phone page](screens/how-it-works-phone-light.jpg) | **Yes** (a jump list) |
| D1 | Demo | 4 | 1 | The help-centre columns are narrower than the header above them and don't line up with the menu; the other three pages do line up. | [demo](screens/demo-empty-desktop-light.jpg), [dark](screens/demo-full-desktop-dark.jpg) | No (one class) |
| D3 | Demo | 8 | 1 | The same three-line "Demo note" sits under every answer. | [chat](screens/demo-chat-desktop-light.jpg) | No |
| D4 | Demo | 2 | 1 | After a customer clicks No, the answer stays on screen under the label "Handed to the team". Accurate, but it reads as a contradiction. | [chat](screens/demo-chat-desktop-light.jpg) | No |
| B2 | Bill | 8 | 1 | The rule of Intercom's Fin is explained twice (under the switch and inside the second bill) and both say "24 hours". Step 97's check found the intercom.com help page does not say 24 hours (the fin.ai page does). Update, 16 Dec: Step 99 settled this: the fin.ai page does say 24 hours, so the wording is right; only the double explanation remains. | [Billing](screens/billing-desktop-light.jpg) | No |
| B4 | Bill | 2 | 1 | The tile "Not counted: 0, Invalid input" is builder language and is always there. | [Billing](screens/billing-desktop-light.jpg) | No |
| B6 | Bill | 8 | 1 | Tiles are different heights, with big empty areas. | [phone top](screens/closeups/billing-phone-light-top.jpg) | No |
| B7 | Bill | 4 | 1 | The time is American ("Dec 16, 2026, 12:48 AM") while the site speaks European (CET, 9:00 to 17:00). | [Billing](screens/billing-desktop-light.jpg) | No |
| I3 | Ins | 6 | 1 | On a phone the week labels of the long "Why chats went to a person" table scroll out of view. | [phone table](screens/closeups/insights-reasons-table-phone-light.jpg) | No (a sticky header) |
| I4 | Ins | 2, 10 | 1 | The button "This is wrong" doesn't say what it is about or what happens next. | [gaps](screens/closeups/insights-gaps-desktop-light.jpg) | No |
| I5 | Ins | 7 | 1 | Four sections, no jump links. | [Insights](screens/insights-desktop-light.jpg) | **Yes** |
| G1 | All | 2 | 1 | "About FirstLine" in the menu goes to the home page; the name doesn't say so. | [menu](screens/billing-desktop-light.jpg) | No |

By severity: **four major (3)**, nine minor (2), eleven cosmetic (1). Light and dark looked alike: no issue is only in one of them. The accessibility scan in the end-to-end tests already checks contrast in both.

## What works well

- **Honest evidence (heuristics 1 and 10).** How it works publishes its three FAIL rows and the wrong answers, with the reasons; Insights says its data is a demo and which run it came from.
- **Every outcome explains itself (1, 9).** Each reply has a status label (dot and words, not colour alone) and a "Demo note" saying what happened and whether it was billed.
- **Failures recover well (9).** When the AI is busy: "The demo is busy right now. I've passed your question to the Tallyfox team", with the opening hours. A mistyped price: a red, specific message that also says which price the bills still use ([busy](screens/demo-busy-view-phone-dark.jpg), [price](screens/billing-price-error-desktop-light.jpg)).
- **Risky requests (5).** A security question gets the urgent steps at once; "Clear demo data" asks first.
- **Light and dark match,** and the phone layouts hold, apart from the table (H3).

## The top five to fix (no new feature)

Ranked by severity first; ties by how directly the problem sits in the decision "can I trust this?".

1. **H1** (major): the "this table measures the earlier model" sentence now comes before the table. **Fixed**, `d44ee18`. [after](after-fix/hiw-top-of-measured-desktop-light.jpg)
2. **H3** (major): the Verdict column now sits straight after the Measure, so a phone shows PASS/FAIL. **Fixed**, `fcdb48e`. [phone](after-fix/hiw-table-phone-light-top.jpg)
3. **H4** (major): a short plain-words summary opens "How it's measured". **Fixed**, `d98e459`, as a **DRAFT** sentence: it blocks the launch check until you approve it. [after](after-fix/hiw-top-of-measured-desktop-light.jpg)
4. **B1** (major): Billing uses one name for "the customer didn't confirm": the tile "Unconfirmed (silent)" is now "Unverified (no click)", the words Insights uses, and the second bill's formula says "unverified". **Fixed**, `d33e486`. [after](after-fix/billing-desktop-light-top.jpg)
5. **H2** (minor): a FAIL is red with a cross, a PASS has a tick, and the words stay. **Fixed**, `2e05650`. [light](after-fix/hiw-table-phone-light-fail-rows.jpg), [dark](after-fix/hiw-table-phone-dark-fail-rows.jpg), [computer](after-fix/hiw-fail-row-desktop-light.jpg)

The "after" pictures were taken with the same script on the finished branch (no AI call). The pictures in `screens/` are the "before".

**Not fixed, and why:** I2, I1, D2, B3, B5, H5 are the next ones (minor, no new feature); D5, H6, I5 need a new feature (an undo, a jump list); B2: the "24 hours" question is settled by Step 99 (branch `step-99-fin-24h`: Fin's own pricing page does say 24 hours, so the Billing page is right and README/PRD say it again); what is left of B2 is only that the rule is explained twice on that page; the cosmetic ones are listed for later.
