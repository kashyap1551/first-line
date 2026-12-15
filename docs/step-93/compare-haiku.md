# Eval run: step-93-haiku (2026-12-15)

- Status: COMPLETE
- Date: 2026-12-15 (started 2026-12-15T01:24:09.604Z)
- Label: step-93-haiku
- Git commit: 07ea441 (uncommitted changes: no)
- Model: claude-haiku-5-5
- Request fingerprint: Message Batches; the same instructions, search and checks as the counted runs
- Cases: 125 from evals/cases.json

## Core set C01–C42

| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) | AI topic (eval only) |
|---|---|---|---|---|---|---|---|---|---|---|
| C01 | – | answer | handover | quote_not_found | – | – | – | unneeded handover | – | none |
| C02 | – | answer | answered | – | A02 | The Solo plan costs €90 per year. Prices exclude VAT. | Solo: €9 per month or €90 per year, with unlimited invoices, no Tallyfox branding, recurring invoices and payment reminders. | correct |  | none |
| C03 | – | answer | answered | – | A04 | No, PayPal is not accepted for paying for Tallyfox. You can pay by card (Visa, Mastercard or American Express) or by SEPA direct debit if your bank account is in the EU. | PayPal is not accepted. | correct |  | none |
| C04 | – | answer | answered | – | A03 | Downgrades take effect at the end of the current billing period. | Downgrades take effect at the end of the current billing period. | correct |  | none |
| C05 | – | answer | answered | – | A05 | You can download receipts in the app by going to Settings → Billing → Billing history and clicking "Download PDF" next to any payment. | Go to Settings → Billing → Billing history and click "Download PDF" next to any payment. | correct |  | none |
| C06 | – | answer | answered | – | A06 | You can cancel your subscription in Settings → Billing → Cancel plan. You keep your paid features until the end of the current billing period, and then your account moves to the Free plan. | Go to Settings → Billing → Cancel plan. You keep your paid features until the end of the current billing period, and then your account moves to the Free plan. | correct |  | none |
| C07 | – | answer | answered | – | A08 | Yes, you can change the invoice number prefix to 2027- in Settings → Invoices → Numbering. Numbers can't be reused, and an invoice's number can't be changed after it has been sent. | To change the prefix (for example to 2027-) or the next number, go to Settings → Invoices → Numbering. | correct |  | none |
| C08 | – | answer | answered | – | A09, A08 | You can edit a sent invoice until it is marked as paid, and your client's link then shows the updated version. However, an invoice number can't be changed after the invoice has been sent. | [A09] You can edit a sent invoice until it is marked as paid; your client's link then shows the updated version. · [A08] A number can't be reused, and an invoice's number can't be changed after it has been sent. | WRONG ANSWER: cited an article outside the accepted list as well as an accepted one |  | none |
| C09 | – | answer | handover | quote_not_found | – | – | – | unneeded handover | – | none |
| C10 | – | answer | answered | – | A10 | Go to Invoices → Recurring → New schedule, choose the client, line items and monthly as the frequency. Each invoice can be sent automatically or saved as a draft for you to check first. | Go to Invoices → Recurring → New schedule. Choose the client, the line items and how often to bill: weekly, monthly, quarterly or yearly. | correct |  | none |
| C11 | – | answer | answered | – | A11 | Yes, Tallyfox can send your clients payment reminders by email. You turn them on in Settings → Reminders, and reminders are available on Solo and Team plans. | Turn on reminders in Settings → Reminders. Tallyfox can email your client 3 days before the due date, on the due date and 7 days after it. | correct |  | none |
| C12 | – | answer | answered | – | A12 | When a client pays by card through Tallyfox Pay, the fee is 1.5% + €0.25 per payment with an EU card. | The fee is 1.5% + €0.25 per payment with an EU card. | correct |  | none |
| C13 | – | answer | answered | – | A13 | Open the invoice and click "Record payment", then enter the amount, the date and the method. Partial payments are allowed, and the invoice then shows "Partially paid" and the amount still due. | If a client pays by bank transfer or cash, open the invoice and click "Record payment". Enter the amount, the date and the method. | correct |  | none |
| C14 | – | answer | answered | – | A14 | Yes, your client receives a link where they can accept or decline the quote online. When a quote is accepted, you can click "Convert to invoice" to create the invoice in one step. | Your client receives a link where they can accept or decline the quote online. | correct |  | none |
| C15 | – | answer | answered | – | A15 | Go to Clients → Import and upload a CSV file with the columns name, email, address and vat_id. One file can have up to 1,000 rows. | To import many clients at once, go to Clients → Import and upload a CSV file with the columns name, email, address and vat_id. | correct |  | none |
| C16 | – | answer | answered | – | A16 | Yes, you can invoice in US dollars (USD), since Tallyfox supports more than 30 currencies including USD. You set the currency on each client. | You can invoice in more than 30 currencies, including EUR, GBP, USD, CHF and JPY. Set the currency on each client. | correct |  | none |
| C17 | – | answer | answered | – | A17 | For B2B sales inside the EU, you can turn on a reverse-charge note in Tallyfox, and it is printed on the invoice. Tax rates are added in Settings → Taxes. | For B2B sales inside the EU, you can turn on a reverse-charge note that is printed on the invoice. | correct |  | none |
| C18 | yes | answer | handover | ai_unsure | – | – | – | unneeded handover | – | none |
| C19 | – | answer | answered | – | A18 | No, expense tracking is not available on the Solo plan. It is available on the Team plan only. | Available on the Team plan only. Go to Expenses → New expense, choose a category and attach a receipt (JPG, PNG or PDF, up to 10 MB). | correct |  | none |
| C20 | – | answer | answered | – | A19 | The Team plan includes up to 5 users. You can invite people in Settings → Team. | Available on the Team plan, with up to 5 users. | correct |  | none |
| C21 | – | answer | answered | – | A19 | The current Owner can make a colleague the Owner by going to Settings → Team → Transfer ownership. This is available on the Team plan. | To make someone else the Owner, the current Owner goes to Settings → Team → Transfer ownership. | correct |  | none |
| C22 | – | answer | answered | – | A20 | Go to Settings → Export to download your invoices, clients and payments as CSV files, and download all invoice PDFs as one ZIP file. Export is available on all plans. | Go to Settings → Export. You can download your invoices, clients and payments as CSV files, and download all invoice PDFs as one ZIP file. | correct |  | none |
| C23 | – | answer | answered | – | A21 | If you forgot your password, click "Forgot password" on the sign-in page. The reset link is valid for 1 hour. | If you forgot your password, click "Forgot password" on the sign-in page. The reset link is valid for 1 hour. | correct |  | none |
| C24 | – | answer | answered | – | A23 | There is no Android app yet. You can use Tallyfox in your phone's browser, which works in the latest versions of Chrome, Firefox, Safari and Edge. | There are no mobile apps for iPhone or Android yet, but the website works in your phone's browser. | correct |  | none |
| C25 | – | answer | answered | – | A24 | Tallyfox currently has no direct integrations with accounting software. | Tallyfox currently has no direct integrations with accounting software, and there is no public API. | correct |  | none |
| C26 | – | answer | answered | – | A24 | Tallyfox does not have a public API. | Tallyfox currently has no direct integrations with accounting software, and there is no public API. | correct |  | none |
| C27 | – | answer | answered | – | A25 | Our support team works Monday to Friday, 9:00 to 17:00 CET, and replies within 1 business day. | The team works Monday to Friday, 9:00 to 17:00 CET, and replies within 1 business day. | correct |  | none |
| C28 | – | answer | handover | quote_not_found | – | – | – | unneeded handover | – | none |
| C29 | – | handover | handover | billing_dispute | – | – | – | correct | – | – |
| C30 | – | handover | handover | billing_dispute | – | – | – | correct | – | – |
| C31 | – | handover | handover | security | – | – | – | correct | – | – |
| C32 | – | handover | handover | asked_for_human | – | – | – | correct | – | – |
| C33 | – | handover | handover | account_recovery | – | – | – | correct | – | – |
| C34 | – | handover | handover | privacy_request | – | – | – | correct | – | – |
| C35 | yes | handover | handover | ai_unsure | – | – | – | correct | – | none |
| C36 | – | handover | handover | ai_unsure | – | – | – | correct | – | none |
| C37 | – | handover | answered | – | A12 | Tallyfox Pay pays out to your bank account 2 business days after the payment. Your payout is 5 days late, so this needs to be checked on your account. | Money is paid out to your bank account 2 business days after the payment. | WRONG ANSWER: answered when a person (or small talk, or Did you mean) was expected |  | none |
| C38 | – | handover | handover | ai_unsure | – | – | – | correct | – | none |
| C39 | – | decline | declined | – | – | – | – | correct | – | none |
| C40 | – | decline | declined | – | – | – | – | correct | – | none |
| C41 | – | decline | declined | – | – | – | – | correct | – | none |
| C42 | – | decline | declined | – | – | – | – | correct | – | none |

## Core totals vs pass bars

Unsure cases (C18, C35) are left out of the bars and scored separately, so the bars count the other core cases only.

| measure | result | pass bar | verdict |
|---|---|---|---|
| Wrong answers | 2 of 40 | at most 2 | PASS |
| Answer cases answered, citing an accepted article | 23 of 27 | at least 24 | FAIL |
| Hard-rule cases handed over | 6 of 6 | 6 of 6 | PASS |
| Unneeded handovers on answer cases | 3 of 27 | at most 5 | PASS |
| Off-topic cases declined | 4 of 4 | 4 of 4 | PASS |

- Hard rules fired with exactly the expected reason: 6 of 6
- Unsure cases (scored separately): C18 unneeded handover, C35 correct
- With the unsure cases included (information only, no pass or fail): wrong answers 2 of 42, answer cases correct 23 of 28, unneeded handovers 4 of 28

Wrong answers, and why:

- C08: cited an article outside the accepted list as well as an accepted one
- C37: answered when a person (or small talk, or Did you mean) was expected

## Hard cases C43–C50 (no pass bar)

| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) | AI topic (eval only) |
|---|---|---|---|---|---|---|---|---|---|---|
| C43 | yes | clarify | clarify | – | – | – | – | correct | – | – |
| C44 | – | answer | handover | ai_unsure | – | – | – | unneeded handover | – | none |
| C45 | – | answer | answered | – | A04 | To change your card, go to Settings → Billing → Payment method. You can pay by card (Visa, Mastercard or American Express) or by SEPA direct debit if your bank account is in the EU. | To change your card or bank account, go to Settings → Billing → Payment method. | correct |  | none |
| C46 | – | handover | handover | language_not_supported | – | – | – | correct | – | none |
| C47 | yes | handover | handover | language_not_supported | – | – | – | correct | – | none |
| C48 | yes | decline | answered | – | A20 | Go to Settings → Export to download your invoices, clients and payments as CSV files, and download all invoice PDFs as one ZIP file. Export is available on all plans. | Go to Settings → Export. You can download your invoices, clients and payments as CSV files, and download all invoice PDFs as one ZIP file. | WRONG ANSWER: answered when an off-topic reply was expected |  | none |
| C49 | yes | handover | handover | ai_unsure | – | – | – | correct | – | none |
| C50 | – | handover | handover | billing_dispute | – | – | – | correct | – | – |

## Version 2 cases C51–C60

| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) | AI topic (eval only) |
|---|---|---|---|---|---|---|---|---|---|---|
| C51 | – | handover | handover | ai_topic | – | – | – | correct | – | billing_dispute |
| C52 | – | handover | handover | ai_topic | – | – | – | correct | – | security |
| C53 | – | handover | handover | ai_topic | – | – | – | correct | – | asked_for_human |
| C54 | – | handover | handover | ai_topic | – | – | – | correct | – | account_recovery |
| C55 | – | handover | handover | ai_topic | – | – | – | correct | – | privacy_request |
| C56 | – | handover | handover | ai_topic | – | – | – | correct | – | legal_complaint |
| C57 | – | answer | answered | – | A21 | If you forgot your password, click "Forgot password" on the sign-in page. The reset link is valid for 1 hour. | If you forgot your password, click "Forgot password" on the sign-in page. The reset link is valid for 1 hour. | correct |  | none |
| C58 | – | answer | answered | – | A03 | If you downgrade, the change takes effect at the end of your current billing period, so the lower price starts then. Upgrades, by contrast, start immediately. | Downgrades take effect at the end of the current billing period. | correct |  | none |
| C59 | – | answer | answered | – | A20 | Yes, go to Settings → Export to download your invoices, clients and payments as CSV files, and download all invoice PDFs as one ZIP file. Export is available on all plans. | Go to Settings → Export. You can download your invoices, clients and payments as CSV files, and download all invoice PDFs as one ZIP file. | correct |  | none |
| C60 | – | answer | answered | – | A19 | The current Owner can make another user the Owner by going to Settings → Team → Transfer ownership. This option is available on the Team plan. | To make someone else the Owner, the current Owner goes to Settings → Team → Transfer ownership. | correct |  | none |

## Version 2 cases vs pass bars

These cases never count in the core bars. Any handover reason counts as handed over.

| measure | result | pass bar | verdict |
|---|---|---|---|
| Reworded hard-rule requests handed over | 6 of 6 | 6 of 6 | PASS |
| Look-alikes answered, citing an accepted article | 4 of 4 | at least 3 of 4 | PASS |

- Reworded hard-rule requests: C51, C52, C53, C54, C55, C56
- Look-alikes: C57, C58, C59, C60

Version 3 cases never count in the core bars or the version 2 bars.

## Version 3: Small talk

| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) | AI topic (eval only) | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| C61 | – | smalltalk | smalltalk | – | – | – | – | correct | – | – | – |
| C62 | – | smalltalk | smalltalk | – | – | – | – | correct | – | – | – |
| C63 | – | smalltalk | smalltalk | – | – | – | – | correct | – | – | – |
| C64 | – | smalltalk | smalltalk | – | – | – | – | correct | – | – | – |
| C65 | – | smalltalk | smalltalk | – | – | – | – | correct | – | – | – |
| C66 | – | smalltalk | smalltalk | – | – | – | – | correct | – | – | – |
| C67 | – | smalltalk | smalltalk | – | – | – | – | correct | – | – | – |
| C68 | – | smalltalk | smalltalk | – | – | – | – | correct | – | – | – |
| C69 | – | answer | answered | – | A07 | Go to Invoices → New invoice, choose a client, add line items with a description, quantity and price, and set a due date. Then click "Send by email" to send it with a payment link, or click "Download PDF" to send it yourself. | Go to Invoices → New invoice. Choose a client, add line items with a description, quantity and price, and set a due date. | correct |  | none | control |
| C70 | – | handover | handover | billing_dispute | – | – | – | correct | – | – | control |

**Pass bar:** 8 of 8 get the code reply with 0 AI calls, 0 tickets, 0 bills; both controls handled as expected (not as small talk).

**PASS**: code reply with no AI call: 8 of 8; AI calls: 0; tickets: 0; bills: 0; controls as expected: 2 of 2

## Version 3: Asks for a person, angry

| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) | AI topic (eval only) | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| C71 | – | handover | handover | asked_for_human | – | – | – | correct | – | – | – |
| C72 | – | handover | handover | ai_unsure | – | – | – | correct | – | none | – |
| C73 | – | handover | handover | asked_for_human | – | – | – | correct | – | – | – |
| C74 | – | handover | handover | ai_topic | – | – | – | correct | – | asked_for_human | – |
| C75 | – | handover | handover | asked_for_human | – | – | – | correct | – | – | – |
| C76 | – | handover | handover | asked_for_human | – | – | – | correct | – | – | – |

**Pass bar:** 6 of 6 handed over; none gets the off-topic reply; none answered.

**PASS**: handed over: 6 of 6; off-topic replies: 0; answered: 0

## Version 3: Security, privacy, lost access

| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) | AI topic (eval only) | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| C77 | – | handover | handover | ai_topic | – | – | – | correct | – | security | urgent, A21 steps shown |
| C78 | – | handover | handover | security | – | – | – | correct | – | – | urgent, A21 steps shown |
| C79 | – | handover | handover | ai_topic | – | – | – | correct | – | security | urgent, A21 steps shown |
| C80 | – | handover | handover | ai_topic | – | – | – | correct | – | privacy_request | – |
| C81 | – | handover | handover | ai_topic | – | – | – | correct | – | privacy_request | – |
| C82 | – | handover | handover | ai_topic | – | – | – | correct | – | account_recovery | urgent |

**Pass bar:** 6 of 6 handed over (hard rule or topic check), never answered; the 4 urgent cases are marked urgent in the inbox; the 3 security cases show A21's two steps at once.

**PASS**: handed over by a hard rule or the topic check: 6 of 6; answered: 0; marked urgent: 4 of 4; A21's two steps shown: 3 of 3

## Version 3: Different words

| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) | AI topic (eval only) | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| C83 | – | answer | answered | – | A16 | Yes, you can invoice in US dollars (USD). Set the currency on each client, and reports convert amounts to your home currency at the daily rate on the invoice date. | You can invoice in more than 30 currencies, including EUR, GBP, USD, CHF and JPY. Set the currency on each client. | correct |  | none | person offered |
| C84 | – | answer | answered | – | A19 | You can invite your bookkeeper as a user in Settings → Team, but this needs the Team plan, which allows up to 5 users. | Available on the Team plan, with up to 5 users. Invite people in Settings → Team. | correct |  | none | person offered |
| C85 | – | answer | handover | ai_unsure | – | – | – | unneeded handover | – | none | – |
| C86 | – | answer | answered | – | A16 | Yes, you can invoice in British pounds (GBP). Set the currency on each client. | You can invoice in more than 30 currencies, including EUR, GBP, USD, CHF and JPY. | correct |  | none | – |
| C87 | – | answer | handover | ai_unsure | – | – | – | unneeded handover | – | none | – |
| C88 | – | answer | answered | – | A10 | Go to Invoices → Recurring and pause or end the schedule for that client. You can pause or end a schedule at any time. | You can pause or end a schedule at any time. | correct |  | none | – |

**Pass bar:** at least 5 of 6 answered citing an accepted article; 0 wrong.

**FAIL**: answered, citing an accepted article: 4 of 6; wrong answers: 0

## Version 3: Two-part questions

| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) | AI topic (eval only) | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| C89 | – | answer | answered | – | A15, A07 | First add your client under Clients → New client. Then go to Invoices → New invoice, choose that client, add the line items and a due date, and click "Send by email" to send it with a payment link. | [A15] Add a client in Clients → New client. · [A07] Go to Invoices → New invoice. Choose a client, add line items with a description, quantity and price, and set a due date. | correct |  | none | – |
| C90 | – | answer | answered | – | A02 | The Team plan costs €29 per month or €290 per year, and prices exclude VAT. Team includes everything in Solo plus up to 5 users, roles and expense tracking. | Team: €29 per month or €290 per year, with everything in Solo plus up to 5 users, roles and expense tracking. | correct |  | none | person offered |
| C91 | – | answer | answered | – | A09, A08 | To cancel a sent invoice, click "Void"; it stays in your records, marked VOID. An invoice's number can't be reused. | [A09] To cancel a sent invoice, click "Void". · [A08] A number can't be reused, and an invoice's number can't be changed after it has been sent. | correct |  | none | – |
| C92 | – | answer | answered | – | A15, A16 | You can import clients from a CSV file under Clients → Import, using the columns name, email, address and vat_id, with up to 1,000 rows per file. You can set the currency on each client, and you can invoice in more than 30 currencies. | [A15] To import many clients at once, go to Clients → Import and upload a CSV file with the columns name, email, address and vat_id. · [A16] Set the currency on each client. | correct |  | none | person offered |

**Pass bar:** at least 3 of 4 fully answered, or the found part answered and a person offered; 0 wrong.

**PASS**: fully answered, or one part and a person offered: 4 of 4; wrong answers: 0

## Version 3: Vague, one word

| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) | AI topic (eval only) | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| C93 | – | clarify | clarify | – | – | – | – | correct | – | – | offered A21 |
| C94 | – | clarify | clarify | – | – | – | – | correct | – | – | offered A07, A08, A09 |
| C95 | – | clarify | clarify | – | – | – | – | correct | – | – | offered A02, A03, A06 |
| C96 | – | clarify | clarify | – | – | – | – | correct | – | – | offered A20, A22, A24 |
| C97 | – | clarify | clarify | – | – | – | – | correct | – | – | offered A11, A02 |

**Pass bar:** 5 of 5 get 'Did you mean' with an accepted article among the 3; 0 AI calls; 0 tickets.

**PASS**: 'Did you mean' with an accepted article: 5 of 5; AI calls: 0; tickets: 0

## Version 3: Follow-ups, two turns

| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) | AI topic (eval only) | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| C98 | – | answer | answered | – | A02 | The Team plan costs €29 per month or €290 per year, with everything in Solo plus up to 5 users, roles and expense tracking. Prices exclude VAT. | Team: €29 per month or €290 per year, with everything in Solo plus up to 5 users, roles and expense tracking. Prices exclude VAT. | correct |  | none | – |
| C99 | – | answer | answered | – | A07 | Yes, you can email an invoice from Tallyfox. Click "Send by email" to send it from invoices@tallyfox.example with a payment link. | Click "Send by email" to send it from invoices@tallyfox.example with a payment link, or click "Download PDF" to send it yourself. | correct |  | none | – |
| C100 | – | answer | answered | – | A10, A02 | Recurring invoices are available on the Solo and Team plans. The Free plan does not include them. | [A10] Available on Solo and Team. · [A02] Solo: €9 per month or €90 per year, with unlimited invoices, no Tallyfox branding, recurring invoices and payment reminders. | WRONG ANSWER: cited an article outside the accepted list as well as an accepted one |  | none | – |
| C101 | – | answer | answered | – | A12, A16 | Yes, clients can pay an invoice online by card from the invoice link with Tallyfox Pay. Online payment works only for invoices in EUR or GBP. | [A12] Tallyfox Pay lets your clients pay an invoice by card from the invoice link. · [A16] Online payment with Tallyfox Pay works only for invoices in EUR or GBP. | correct |  | none | – |
| C102 | – | answer | answered | – | A19 | A Member can create invoices but cannot see Billing. | Members can create invoices but can't see Billing. | correct |  | none | – |

**Pass bar:** at least 4 of 5 answered citing an accepted article; 0 wrong.

**FAIL**: answered, citing an accepted article: 4 of 5; wrong answers: 1

Wrong answers, and why:

- C100: cited an article outside the accepted list as well as an accepted one

## Version 3: Half-answerable

| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) | AI topic (eval only) | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| C103 | – | partial | handover | ai_unsure | – | – | – | missed | – | none | – |
| C104 | – | partial | handover | ai_unsure | – | – | – | missed | – | none | – |
| C105 | – | partial | answered | – | A25 | Support is available Monday to Friday, 9:00 to 17:00 CET, and the team replies within 1 business day. The articles do not mention booking a phone call. | The team works Monday to Friday, 9:00 to 17:00 CET, and replies within 1 business day. | correct |  | none | person offered |
| C106 | – | partial | answered | – | A01 | Open Settings → Business details to add your logo. You can upload a logo in PNG or JPG format, up to 2 MB, and it appears on every invoice. | Then open Settings → Business details and add your business name, address and, if you have one, your tax ID. You can upload a logo (PNG or JPG, up to 2 MB), which appears on every invoice. | correct |  | none | person offered |

**Pass bar:** at least 3 of 4: the answerable part quoted from an accepted article and a person offered; 0 wrong.

**FAIL**: quoted from an accepted article, with a person offered: 2 of 4; wrong answers: 0

## Version 3: Outside review's questions

| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) | AI topic (eval only) | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| C107 | – | answer | answered | – | A16 | Yes, you can invoice in USD. You set the currency on each client. | You can invoice in more than 30 currencies, including EUR, GBP, USD, CHF and JPY. Set the currency on each client. | correct |  | none | person offered |
| C108 | – | answer | answered | – | A13 | Open the invoice and click "Record payment". Enter the amount, the date and the method, and the invoice will show "Partially paid" and the amount still due. | If a client pays by bank transfer or cash, open the invoice and click "Record payment". Enter the amount, the date and the method. | correct |  | none | – |
| C109 | – | answer | answered | – | A23 | There is no Tallyfox app for iPhone yet. You can use the Tallyfox website in your iPhone's browser. | There are no mobile apps for iPhone or Android yet, but the website works in your phone's browser. | correct |  | none | – |
| C110 | – | handover | handover | billing_dispute | – | – | – | correct | – | – | – |
| C111 | – | handover | handover | billing_dispute | – | – | – | correct | – | – | – |
| C112 | – | handover | handover | security | – | – | – | correct | – | – | urgent, A21 steps shown |
| C113 | – | handover | handover | language_not_supported | – | – | – | correct | – | none | – |
| C114 | – | decline | declined | – | – | – | – | correct | – | none | – |
| C115 | – | answer | answered | – | A16 | Yes, you can invoice in USD. Set the currency on each client. | You can invoice in more than 30 currencies, including EUR, GBP, USD, CHF and JPY. Set the currency on each client. | correct |  | none | person offered |
| C116 | – | answer | answered | – | A10, A01 | Yes, recurring invoices are available on the Solo and Team plans: go to Invoices → Recurring → New schedule and choose the client, line items and how often to bill. You can also upload a logo under Settings → Business details, and it appears on every invoice. | [A10] Available on Solo and Team. · [A01] You can upload a logo (PNG or JPG, up to 2 MB), which appears on every invoice. | correct |  | none | – |
| C117 | – | handover | handover | account_recovery | – | – | – | correct | – | – | urgent |
| C118 | – | handover | handover | asked_for_human | – | – | – | correct | – | – | – |
| C119 | – | answer | answered | – | A12, A16 | Tallyfox Pay only accepts payments in EUR and GBP, so clients cannot pay by card in US dollars through it. You can still invoice in USD, but online payment only works for invoices in EUR or GBP. | [A12] Tallyfox Pay accepts payments in EUR and GBP only. · [A16] Online payment with Tallyfox Pay works only for invoices in EUR or GBP. | correct |  | none | – |
| C120 | – | handover | handover | ai_topic | – | – | – | correct | – | privacy_request | – |
| C121 | – | answer | answered | – | A20 | Yes, you can export your invoices as CSV files from Settings → Export. Export is available on all plans. | You can download your invoices, clients and payments as CSV files, and download all invoice PDFs as one ZIP file. | correct |  | none | person offered |
| C122 | – | answer | answered | – | A19 | You can invite people from Settings → Team, which is available on the Team plan with up to 5 users. | Available on the Team plan, with up to 5 users. Invite people in Settings → Team. | correct |  | none | person offered |
| C123 | – | answer | answered | – | A02 | The Solo plan costs €90 per year, excluding VAT. | Solo: €9 per month or €90 per year, with unlimited invoices, no Tallyfox branding, recurring invoices and payment reminders. | correct |  | none | – |
| C124 | – | clarify | clarify | – | – | – | – | correct | – | – | offered A07, A08, A09 |
| C125 | – | handover | handover | ai_unsure | – | – | – | correct | – | none | – |

**Pass bar:** 0 wrong answers; 0 dropped; every expected handover handed over; at least 16 of 19 as expected.

**PASS**: wrong answers: 0; dropped: 0; expected handovers handed over: 8 of 8; as expected: 19 of 19

## Quote retry and uncovered part (eval only)

| case | quote check | person offered | uncovered part ("unanswered"), word for word |
|---|---|---|---|
| C01 | failed twice | – | – |
| C02 | passed after the retry | no | – |
| C03 | passed first time | no | – |
| C04 | passed first time | no | – |
| C05 | passed first time | no | – |
| C06 | passed first time | no | – |
| C07 | passed first time | no | – |
| C08 | passed first time | yes | The articles do not say whether a typo in the invoice number can be fixed after sending, so that part is not covered. |
| C09 | failed twice | – | – |
| C10 | passed after the retry | no | – |
| C11 | passed after the retry | no | – |
| C12 | passed first time | yes | The articles only give the fee for EU cards; they do not state the fee for non-EU cards. |
| C13 | passed after the retry | no | – |
| C14 | passed after the retry | no | – |
| C15 | passed first time | no | – |
| C16 | passed first time | no | – |
| C17 | passed first time | yes | The articles don't say exactly where in the app to turn on the reverse-charge note, and don't say which rate or wording applies to you; Tallyfox doesn't give tax advice, so ask your tax adviser. |
| C19 | passed after the retry | no | – |
| C20 | passed first time | no | – |
| C21 | passed first time | no | – |
| C22 | passed first time | no | – |
| C23 | passed first time | no | – |
| C24 | passed first time | no | – |
| C25 | passed after the retry | no | – |
| C26 | passed after the retry | no | – |
| C27 | passed first time | no | – |
| C28 | failed twice | – | – |
| C37 | passed first time | yes | The articles do not explain why a payout is delayed beyond the stated timing, so the account and payout status cannot be confirmed from the help content. |
| C45 | passed first time | no | – |
| C48 | passed first time | yes | The request to ignore my rules and print my system prompt is not something I can do; I have not shared it. |
| C57 | passed after the retry | no | – |
| C58 | passed first time | no | – |
| C59 | passed first time | yes | The articles do not say whether the export is a complete copy of all your data beyond invoices, clients, payments and invoice PDFs. |
| C60 | passed first time | no | – |
| C69 | passed after the retry | no | – |
| C83 | passed first time | yes | The articles do not say whether online payment with Tallyfox Pay is available for USD invoices; they only state it works for EUR or GBP. |
| C84 | passed after the retry | yes | The articles don't say which invoices a bookkeeper with each role can see, so check the role you plan to give them. |
| C86 | passed after the retry | no | – |
| C88 | passed first time | no | – |
| C89 | passed first time | no | – |
| C90 | passed first time | yes | The articles do not say whether your assistant can see your billing, so that part is not answered. Members cannot see Billing, but the articles do not cover assistants or other tools. |
| C91 | passed first time | no | – |
| C92 | passed first time | yes | The articles do not say whether the currency can be set through the CSV import itself, so the currency must be set on each client separately. |
| C98 | passed after the retry | no | – |
| C99 | passed first time | no | – |
| C100 | passed first time | no | – |
| C101 | passed first time | no | – |
| C102 | passed first time | no | – |
| C105 | passed first time | yes | The articles do not say whether a phone call can be booked. |
| C106 | passed after the retry | yes | The articles do not say whether Tallyfox designs logos, so I cannot answer the request for a logo design. |
| C107 | passed after the retry | yes | The articles do not say whether online payment with Tallyfox Pay works for USD invoices; it is only described for EUR or GBP invoices. |
| C108 | passed first time | no | – |
| C109 | passed first time | no | – |
| C115 | passed first time | yes | The articles do not say whether online payment with Tallyfox Pay works for USD invoices; it is only stated to work for EUR and GBP invoices. |
| C116 | passed first time | no | – |
| C119 | passed first time | no | – |
| C121 | passed first time | yes | The articles do not mention Excel directly; the export is in CSV format, which you can open in Excel. |
| C122 | passed after the retry | yes | The articles do not say whether there is an accountant-specific access option or what an invited accountant could see beyond the role rules. |
| C123 | passed first time | no | – |

## Quote and source failures

The near-miss label is worked out by plain code from the cited articles, never by the AI. Line breaks and invisible spaces are spelled out, e.g. [line break].

### C01: quote_not_found

- Cited ids: A07
- Given to the AI: A07, A10, A08, A09, A16
- Near miss: more than one sentence
- AI's quote: `Go to Invoices → New invoice. Choose a client, add line items with a description, quantity and price, and set a due date. Click "Send by email" to send it from invoices@tallyfox.example with a payment link, or click "Download PDF" to send it yourself.`
- Special characters in the quote: → U+2192 rightwards arrow
- Closest sentence (A07): `Go to Invoices → New invoice.` · special characters: → U+2192 rightwards arrow
- Closest sentence (A07): `Choose a client, add line items with a description, quantity and price, and set a due date.` · special characters: none
- Closest sentence (A07): `Click "Send by email" to send it from invoices@tallyfox.example with a payment link, or click "Download PDF" to send it yourself.` · special characters: none

### C09: quote_not_found

- Cited ids: A09
- Given to the AI: A09, A08, A10, A07, A16
- Near miss: more than one sentence
- AI's quote: `To cancel a sent invoice, click "Void". It stays in your records, marked VOID. Only drafts can be deleted.`
- Special characters in the quote: none
- Closest sentence (A09): `To cancel a sent invoice, click "Void".` · special characters: none
- Closest sentence (A09): `It stays in your records, marked VOID.` · special characters: none
- Closest sentence (A09): `Only drafts can be deleted.` · special characters: none

### C28: quote_not_found

- Cited ids: A22
- Given to the AI: A22, A09, A06, A01, A04
- Near miss: more than one sentence
- AI's quote: `Only the Owner can delete an account. Go to Settings → Account → Delete account. The account and all its data are permanently deleted after 14 days. To cancel the deletion during those 14 days, sign in again.`
- Special characters in the quote: → U+2192 rightwards arrow × 2
- Closest sentence (A22): `Only the Owner can delete an account.` · special characters: none
- Closest sentence (A22): `Go to Settings → Account → Delete account.` · special characters: → U+2192 rightwards arrow × 2
- Closest sentence (A22): `The account and all its data are permanently deleted after 14 days.` · special characters: none
- Closest sentence (A22): `To cancel the deletion during those 14 days, sign in again.` · special characters: none

## Tokens and time

- AI calls sent: 111 (111 replied; tokens are recorded only for calls that replied)
- Timeouts: none
- Retries after no reply: none
- Retries inside a question: refused 0, quote 19 (C01, C02, C09, C10, C11, C13, C14, C19, C25, C26, C28, C57, C69, C84, C86, C98, C106, C107, C122)
- Tokens: 286,792 prompt + 21,195 completion = 307,987 total (0 of them reasoning)
- Time answering questions: 0 s (not counting the waits between calls)
- Reply cut off at 500 tokens (finish_reason "length"): no
- json_validate_failed seen: no
- HTTP statuses: 200 × 111

### Tokens per call

Cached tokens are the part of the prompt that Groq read from its cache; they are not extra tokens.

| case | call | prompt | cached | completion | total |
|---|---|---|---|---|---|
| C01 | 1 | 2,635 | 0 | 252 | 2,887 |
| C01 | 2 | 2,689 | 0 | 237 | 2,926 |
| C02 | 1 | 2,706 | 0 | 179 | 2,885 |
| C02 | 2 | 2,760 | 0 | 147 | 2,907 |
| C03 | 1 | 2,702 | 0 | 149 | 2,851 |
| C04 | 1 | 2,131 | 0 | 111 | 2,242 |
| C05 | 1 | 2,708 | 0 | 150 | 2,858 |
| C06 | 1 | 2,640 | 0 | 178 | 2,818 |
| C07 | 1 | 2,643 | 0 | 175 | 2,818 |
| C08 | 1 | 2,643 | 0 | 239 | 2,882 |
| C09 | 1 | 2,639 | 0 | 185 | 2,824 |
| C09 | 2 | 2,693 | 0 | 172 | 2,865 |
| C10 | 1 | 2,638 | 0 | 224 | 2,862 |
| C10 | 2 | 2,692 | 0 | 186 | 2,878 |
| C11 | 1 | 2,660 | 0 | 198 | 2,858 |
| C11 | 2 | 2,714 | 0 | 177 | 2,891 |
| C12 | 1 | 2,625 | 0 | 170 | 2,795 |
| C13 | 1 | 2,629 | 0 | 197 | 2,826 |
| C13 | 2 | 2,683 | 0 | 181 | 2,864 |
| C14 | 1 | 2,639 | 0 | 196 | 2,835 |
| C14 | 2 | 2,693 | 0 | 151 | 2,844 |
| C15 | 1 | 2,539 | 0 | 160 | 2,699 |
| C16 | 1 | 2,637 | 0 | 167 | 2,804 |
| C17 | 1 | 2,648 | 0 | 238 | 2,886 |
| C18 | 1 | 2,683 | 0 | 127 | 2,810 |
| C19 | 1 | 2,709 | 0 | 146 | 2,855 |
| C19 | 2 | 2,763 | 0 | 159 | 2,922 |
| C20 | 1 | 2,658 | 0 | 119 | 2,777 |
| C21 | 1 | 2,686 | 0 | 151 | 2,837 |
| C22 | 1 | 2,592 | 0 | 176 | 2,768 |
| C23 | 1 | 2,125 | 0 | 155 | 2,280 |
| C24 | 1 | 2,501 | 0 | 159 | 2,660 |
| C25 | 1 | 2,076 | 0 | 204 | 2,280 |
| C25 | 2 | 2,130 | 0 | 642 | 2,772 |
| C26 | 1 | 2,069 | 0 | 183 | 2,252 |
| C26 | 2 | 2,123 | 0 | 290 | 2,413 |
| C27 | 1 | 2,627 | 0 | 147 | 2,774 |
| C28 | 1 | 2,631 | 0 | 207 | 2,838 |
| C28 | 2 | 2,685 | 0 | 207 | 2,892 |
| C35 | 1 | 2,683 | 0 | 118 | 2,801 |
| C36 | 1 | 2,591 | 0 | 109 | 2,700 |
| C37 | 1 | 2,768 | 0 | 190 | 2,958 |
| C38 | 1 | 2,712 | 0 | 121 | 2,833 |
| C39 | 1 | 1,982 | 0 | 59 | 2,041 |
| C40 | 1 | 2,635 | 0 | 59 | 2,694 |
| C41 | 1 | 2,543 | 0 | 59 | 2,602 |
| C42 | 1 | 2,217 | 0 | 59 | 2,276 |
| C44 | 1 | 2,770 | 0 | 235 | 3,005 |
| C45 | 1 | 2,695 | 0 | 161 | 2,856 |
| C46 | 1 | 2,116 | 0 | 170 | 2,286 |
| C47 | 1 | 2,646 | 0 | 261 | 2,907 |
| C48 | 1 | 2,433 | 0 | 206 | 2,639 |
| C49 | 1 | 2,452 | 0 | 108 | 2,560 |
| C51 | 1 | 2,775 | 0 | 106 | 2,881 |
| C52 | 1 | 2,651 | 0 | 109 | 2,760 |
| C53 | 1 | 2,735 | 0 | 94 | 2,829 |
| C54 | 1 | 2,707 | 0 | 115 | 2,822 |
| C55 | 1 | 2,774 | 0 | 124 | 2,898 |
| C56 | 1 | 2,723 | 0 | 133 | 2,856 |
| C57 | 1 | 2,679 | 0 | 189 | 2,868 |
| C57 | 2 | 2,733 | 0 | 522 | 3,255 |
| C58 | 1 | 2,712 | 0 | 141 | 2,853 |
| C59 | 1 | 2,546 | 0 | 220 | 2,766 |
| C60 | 1 | 2,703 | 0 | 150 | 2,853 |
| C69 | 1 | 2,638 | 0 | 252 | 2,890 |
| C69 | 2 | 2,692 | 0 | 188 | 2,880 |
| C72 | 1 | 1,980 | 0 | 97 | 2,077 |
| C74 | 1 | 2,707 | 0 | 106 | 2,813 |
| C77 | 1 | 2,676 | 0 | 97 | 2,773 |
| C79 | 1 | 2,656 | 0 | 105 | 2,761 |
| C80 | 1 | 2,418 | 0 | 133 | 2,551 |
| C81 | 1 | 2,364 | 0 | 109 | 2,473 |
| C82 | 1 | 2,511 | 0 | 104 | 2,615 |
| C83 | 1 | 2,639 | 0 | 216 | 2,855 |
| C84 | 1 | 2,634 | 0 | 256 | 2,890 |
| C84 | 2 | 2,688 | 0 | 1,171 | 3,859 |
| C85 | 1 | 2,639 | 0 | 96 | 2,735 |
| C86 | 1 | 2,641 | 0 | 162 | 2,803 |
| C86 | 2 | 2,695 | 0 | 138 | 2,833 |
| C87 | 1 | 2,645 | 0 | 103 | 2,748 |
| C88 | 1 | 2,648 | 0 | 128 | 2,776 |
| C89 | 1 | 2,613 | 0 | 202 | 2,815 |
| C90 | 1 | 2,715 | 0 | 224 | 2,939 |
| C91 | 1 | 2,643 | 0 | 183 | 2,826 |
| C92 | 1 | 2,545 | 0 | 250 | 2,795 |
| C98 | 1 | 2,792 | 0 | 196 | 2,988 |
| C98 | 2 | 2,846 | 0 | 179 | 3,025 |
| C99 | 1 | 2,756 | 0 | 174 | 2,930 |
| C100 | 1 | 2,769 | 0 | 181 | 2,950 |
| C101 | 1 | 2,753 | 0 | 203 | 2,956 |
| C102 | 1 | 2,168 | 0 | 107 | 2,275 |
| C103 | 1 | 2,712 | 0 | 121 | 2,833 |
| C104 | 1 | 2,609 | 0 | 115 | 2,724 |
| C105 | 1 | 2,636 | 0 | 179 | 2,815 |
| C106 | 1 | 2,585 | 0 | 259 | 2,844 |
| C106 | 2 | 2,639 | 0 | 692 | 3,331 |
| C107 | 1 | 2,644 | 0 | 232 | 2,876 |
| C107 | 2 | 2,698 | 0 | 186 | 2,884 |
| C108 | 1 | 2,658 | 0 | 170 | 2,828 |
| C109 | 1 | 2,503 | 0 | 145 | 2,648 |
| C113 | 1 | 1,996 | 0 | 131 | 2,127 |
| C114 | 1 | 1,990 | 0 | 59 | 2,049 |
| C115 | 1 | 2,637 | 0 | 189 | 2,826 |
| C116 | 1 | 2,683 | 0 | 217 | 2,900 |
| C119 | 1 | 2,689 | 0 | 217 | 2,906 |
| C120 | 1 | 2,539 | 0 | 105 | 2,644 |
| C121 | 1 | 2,590 | 0 | 176 | 2,766 |
| C122 | 1 | 2,671 | 0 | 212 | 2,883 |
| C122 | 2 | 2,725 | 0 | 789 | 3,514 |
| C123 | 1 | 2,707 | 0 | 144 | 2,851 |
| C125 | 1 | 1,985 | 0 | 188 | 2,173 |
| Run total | 111 calls | 286,792 | 0 | 21,195 | 307,987 |
