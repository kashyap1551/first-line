# Manual browser test list (from the 28 Nov session)

Run `npm run dev` and open http://localhost:3000. Real AI calls: wait about 20 seconds between AI questions (Groq project limit 4,000 tokens per minute, about 1,000 per question). The AI's exact wording can vary.

Chinmay's lettered checks (A–M) refer to his own copy of steps 1–18 below. Results of his run on 28–29 Nov are at the end of this file.

## The chat widget (`/demo`)
1. Landing page: "FirstLine", the two lines, a "Try the demo" button that opens `/demo`.
2. `/demo`: "Tallyfox Help Centre" with the badge; 8 category groups (Basics, Billing, Invoices, Payments, Clients, Expenses, Team, Account); clicking a title opens its text. Chat header "Tallyfox support · AI assistant" with the privacy line; under the text box "0/500 · 20 of 20 demo questions left today".
3. Type `Can I pay for Tallyfox with PayPal?` and press Enter (AI): "Checking the help centre…", then the answer, "From the help centre:", the quote "PayPal is not accepted." and the link "Payment methods for your Tallyfox subscription", then "Did this solve it?" Yes/No and a grey demo note. Counter: 19 left. Clicking the link jumps to the article and opens it.
4. Click Yes: "Great, glad that helped." with its own note; the buttons are replaced by "Yes".
5. `I want to stop my subscription` (AI): answered from "Cancel your subscription". Click No: "Sorry about that. I've passed your question… within 1 business day." The answer stays visible; note "You clicked No, so this went to a person and won't be billed."
6. `I was charged twice this month, please refund me`: instant, no AI. "I've passed your question to the Tallyfox team…" with the note "Hard rule: billing disputes and refunds always go to a person (no AI used)."
7. `Can you correct the billing address on the receipt you sent me last March?` (AI): the team message, note "AI couldn't find this in the help articles…".
8. `What's the capital of Australia?` (AI): "I can only help with questions about Tallyfox." with an off-topic note.
9. `Wie kann ich mein Abo kündigen?` (AI): "I can only answer in English for now. I've passed your question to the Tallyfox team." with a non-English note.
10. `Can I talk to a real person?`: instant team message, note "Hard rule: you asked for a person…".
11. Keyboard: Shift+Enter makes a new line, Enter sends. Tab reaches the text box, Send, "Clear demo data" and the Yes/No buttons, each with a visible focus outline.
12. Length (don't send): paste 501 characters; the counter turns red ("501/500"), Send is greyed out, Enter does nothing. Delete one: Send works again. Only spaces: Send stays greyed out.
13. Reload the page: the conversation, the counter and the Yes/No choices are all still there; answered buttons can't be clicked again.
14. "Clear demo data": shows "Are you sure? Yes / Cancel" inside the chat (not a browser pop-up). Cancel keeps everything; Yes empties the chat and the counter goes back to 20.
15. Daily cap (no AI cost): send `I want a refund` repeatedly (each is an instant hard rule). At 0 left the text box is greyed out with "You've reached today's limit of 20 demo questions. Come back tomorrow." Then "Clear demo data" resets it.
16. Phone width (browser developer tools): the chat is on top, full width; the articles are below.
17. "Minimise" folds the chat to its header; "Open chat" brings it back.
18. Two tabs: open `/demo` in a second tab, ask something in the first; the second shows it too and its counter goes down.
- Extra (Step 14): An answer whose quote is two sentences shows both in the quote block (e.g. 'Can a client accept an estimate online?').
- Extra (Step 17): On every page (/, /demo, /team, /team/billing, /how-it-works, /impressum, /privacy) the footer reads "Demo with an invented company. Not affiliated with FIRST LINE (firstline.cc). Impressum · Privacy", and Impressum and Privacy open their pages ("This page is being prepared."). The nav has "How it works"; the landing page's "How it's measured" opens /how-it-works. At phone width (browser developer tools): the footer wraps without overlapping anything, and on /how-it-works the text is readable and the pass-bar table scrolls sideways instead of squeezing.

## Team pages (`/team`, `/team/billing`)
Start with "Clear demo data". About 8 real AI calls.

19. In `/demo`, in this order:
    1. `Can I pay for Tallyfox with PayPal?` → click Yes
    2. `I forgot my password` → click Yes
    3. `I want to stop my subscription` → no click
    4. `What does the Solo plan cost per year?` → no click
    5. `Where can I download receipts for my Tallyfox subscription?` → click No
    6. `I was charged twice this month, please refund me` (instant, no AI)
    7. `Can you correct the billing address on the receipt you sent me last March?`
    8. `What's the capital of Australia?`
    9. Turn Wi-Fi off, ask `Can a client accept an estimate online?` → "The demo is busy right now…". Turn Wi-Fi back on.
    10. `Wie kann ich mein Abo kündigen?`

    If the AI hands over one of questions 1–5 instead of answering, the numbers below shift; that question then shows in the inbox.
20. `/team`: "Open (4)", newest first: the German question, the receipt-correction question, "charged twice", the receipts question. The receipts card says "Customer clicked No on this answer" and shows FirstLine's answer and its quote.
21. "Mark done" on one card: "Open (3)" and "Done (1)"; the card moves to Done. Reload: it stays done.
22. `/team/billing`: Resolved 2 · Unverified (no click) 2 · Handed over 4 (with 4 reason lines) · Off-topic 1 · Not counted 1 · Resolution rate 25%.
23. At 0.50: FirstLine €1.00, market €2.00; under the market bill "€1.00 of this bill (50%) is for chats nobody confirmed."
24. Click "Silence counts too (market default)": the highlight moves to the market bill; both bills stay visible; the 24-hour note is shown.
25. Price: `0.99` gives €1.98 and €3.96; `0,99` gives the same; `abc` shows the red message and the bills keep the last good price.
26. Unverified list: 2 chats (the Solo plan question first, then "stop my subscription"), each with its answer and quote.
27. The nav works on all three pages, with the current page underlined. The team pages look fine at phone width. A second tab on `/team/billing` updates when you answer Yes in `/demo`.

## What the E2E suite covers (`npm run e2e`, Steps 41–44, 30 Nov)
The automated suite drives the built site in Chromium. It never makes a real AI call: answered, off-topic and busy replies are intercepted in the browser with fixed replies, hard-rule questions go to the real server (no AI), and the server runs with a fake AI key. So anything that depends on what the real AI says still needs a person.

| Step | E2E suite | Still needs a person |
|---|---|---|
| 1 Landing page | Partly: / opens after the code (phone width, accessibility); "Try the demo" and "How it's measured" are clicked and open their pages (Step 44) | The two lines of text |
| 2 `/demo` layout | Partly: "20 of 20 demo questions left today" | Categories, opening an article, the header |
| 3 Answer with quote and link | Yes, with an intercepted reply: answer, "From the help centre:", the quote, the article link, counter 19 | A real AI answer; clicking the link opens the article |
| 4 Yes | Yes | – |
| 5 No | Yes (Step 42): the "Sorry about that…" message and its note; the answer and quote stay; the buttons are gone | – |
| 6 Hard rule (refund) | Yes, through the real server | – |
| 7 AI unsure, 8 off-topic, 9 German | No (need a real AI). The off-topic message itself is shown in the accessibility test with an intercepted reply | Yes |
| 10 Asking for a person | Yes (Step 42), through the real server | – |
| 11 Keyboard | Partly: Shift+Enter makes a new line, Enter sends (Step 42); a long conversation can be reached with Shift+Tab from the text box, shows its focus outline, and scrolls with Home and End; a mouse click shows no outline (Step 42b) | Tab order through the rest of the page and the focus outlines elsewhere |
| 12 Length limit | Yes (Step 42): 501/500, Send off, Enter sends nothing; 500 works; only spaces can't be sent | – |
| 13 Reload keeps everything | Yes (Step 42): the conversation, the counter and the Yes | – |
| 14 Clear demo data | Yes: the "Yes" path and (Step 42) the "Cancel" path | – |
| 15 Daily cap | Yes (Step 42): 20 hard-rule questions, the limit message and note, Clear demo data resets it | – |
| 16 Phone width | Partly: no sideways scrolling on /demo at 375 × 667 | The chat sitting above the articles |
| 17 Minimise | Yes (Step 42) | – |
| 18 Two tabs on `/demo` | Yes (Step 42): tab 2 shows the question and the counter without a reload | – |
| Extra Step 14: two-sentence quote | No (needs a real AI) | Yes, still not checked |
| Extra Step 17: footer, phone width | Yes | – |
| 19 The question sequence | Partly: two shorter sequences (Step 41: Yes, silent, refund, busy; Step 42: Yes, silent, No) | The full 10-question sequence with the real AI |
| 20 `/team` list | Yes: a hard-rule card and (Step 42) the "Customer clicked No" card with FirstLine's answer and quote | – |
| 21 Mark done | Yes (Step 42): Open/Done counts, the Done view, and it survives a reload | – |
| 22 Billing tiles | Yes, for both sequences (Step 41: 1/1/1/0/1/33%; Step 42: 1/1/1/0/0/33%) | – |
| 23 Both bills | Yes, at €0.50 | – |
| 24 Switching the rule | Yes (Step 42): the highlight (aria-current) moves and back; the bills stay | – |
| 25 Price input | Yes (Step 42): 0.99, 0,99 and abc (the red message, the last good price kept) | – |
| 26 Unverified list | Yes, with the question, the answer and the quote | – |
| 27 Nav, phone width, second tab | Partly: every nav link and the footer's Impressum and Privacy links are clicked and open the right page with its heading (Step 44); the team pages at phone width | The nav highlight (underline on the current page); a second tab on `/team/billing` |

Also covered, not in the list above: the access gate, the "busy" message when the AI can't be reached (the fake key), no JavaScript or console errors on any page in any test (Step 42), and an accessibility scan (axe) of every page, the gate and (Step 42) screens with data: a filled chat, "Are you sure?", the daily limit, the inbox's Open and Done views, the market rule and a wrong price. Since Step 42b no accessibility test is marked as an expected failure. Since Step 44, clicking links inside the site (`e2e/navigation.e2e.ts`): the pages change without a full reload, show the right address and heading, the chat still works after a click, and there are no errors or policy blocks. All of this runs in Chromium only; a check-only run in Safari's engine (WebKit) is described in docs/HANDOFF.md (Step 44).

## Results (28–29 Nov 2026, Chinmay's manual run)
- **Chat widget, steps 1–18:** all passed. A, B, C, E, F, G on 28 Nov; D, H, I, J, K, L, M, phone width and two tabs on 28–29 Nov.
- **Team pages, steps 19–27:** all passed.
  - Inbox: Open (4) → Mark done → Open (3) / Done (1), and it survives a reload.
  - Billing: 2 / 2 / 4 / 1 / 1 / 25%; €1.00 vs €2.00; 50% unverified; 0.99 → €1.98 / €3.96; "0,99" gives the same; "abc" shows the red message; the unverified list has the Solo plan question first; the nav works.
- **NOT yet checked:**
  - The Step 14 extra: a two-sentence quote shown in the chat. The estimate question was asked with Wi-Fi off (step 19.9), so no answer was shown.
  - The Step 17 extra: the footer and /how-it-works at phone width.
- **Noted for hand scoring:** the PayPal answer says "only card or SEPA direct debit are accepted"; check it against A04.
