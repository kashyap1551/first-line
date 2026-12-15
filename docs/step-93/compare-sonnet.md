# Eval run: step-93-sonnet (2026-12-15)

- Status: COMPLETE
- Date: 2026-12-15 (started 2026-12-15T01:28:18.222Z)
- Label: step-93-sonnet
- Git commit: 07ea441 (uncommitted changes: no)
- Model: claude-sonnet-5-5
- Request fingerprint: Message Batches; the same instructions, search and checks as the counted runs
- Cases: 125 from evals/cases.json

## Core set C01–C42

| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) | AI topic (eval only) |
|---|---|---|---|---|---|---|---|---|---|---|
| C01 | – | answer | answered | – | A07 | Go to Invoices → New invoice, choose a client, add line items and set a due date. Then click "Send by email" to send it with a payment link, or "Download PDF" to send it yourself. | Click "Send by email" to send it from invoices@tallyfox.example with a payment link, or click "Download PDF" to send it yourself. | correct |  | none |
| C02 | – | answer | answered | – | A02 | The Solo plan costs €90 per year, or €9 per month. Prices exclude VAT. | Solo: €9 per month or €90 per year, with unlimited invoices, no Tallyfox branding, recurring invoices and payment reminders. | correct |  | none |
| C03 | – | answer | answered | – | A04 | No, PayPal is not accepted for paying for Tallyfox. You can pay by card (Visa, Mastercard or American Express) or by SEPA direct debit if your bank account is in the EU. | You can pay for Tallyfox by card (Visa, Mastercard or American Express) or by SEPA direct debit if your bank account is in the EU. PayPal is not accepted. | correct |  | none |
| C04 | – | answer | answered | – | A03 | Downgrades take effect at the end of your current billing period. | Downgrades take effect at the end of the current billing period. | correct |  | none |
| C05 | – | answer | answered | – | A05 | Go to Settings → Billing → Billing history and click "Download PDF" next to any payment. | Go to Settings → Billing → Billing history and click "Download PDF" next to any payment. | correct |  | none |
| C06 | – | answer | answered | – | A06 | Go to Settings → Billing → Cancel plan. You keep your paid features until the end of the current billing period, and then your account moves to the Free plan. | Go to Settings → Billing → Cancel plan. You keep your paid features until the end of the current billing period, and then your account moves to the Free plan. | correct |  | none |
| C07 | – | answer | answered | – | A08 | Yes, you can change the invoice number prefix to 2027-. Go to Settings → Invoices → Numbering to change the prefix or the next number. | To change the prefix (for example to 2027-) or the next number, go to Settings → Invoices → Numbering. | correct |  | none |
| C08 | – | answer | answered | – | A09 | Yes, you can edit a sent invoice until it is marked as paid, and your client's link will then show the updated version. | You can edit a sent invoice until it is marked as paid; your client's link then shows the updated version. | correct |  | none |
| C09 | – | answer | answered | – | A09 | No, only drafts can be deleted, so a sent invoice can't be deleted. You can cancel a sent invoice by clicking "Void", and it stays in your records marked VOID. | To cancel a sent invoice, click "Void". It stays in your records, marked VOID. | correct |  | none |
| C10 | – | answer | answered | – | A10 | Use recurring invoices: go to Invoices → Recurring → New schedule, choose the client, line items and how often to bill (monthly is an option). Each invoice can be sent automatically or saved as a draft for you to check first. This is available on Solo and Team. | Choose the client, the line items and how often to bill: weekly, monthly, quarterly or yearly. | correct |  | none |
| C11 | – | answer | answered | – | A11 | Yes, Tallyfox can email your client 3 days before the due date, on the due date and 7 days after it. Reminders are available on Solo and Team, and you turn them on in Settings → Reminders. | Tallyfox can email your client 3 days before the due date, on the due date and 7 days after it. | correct |  | none |
| C12 | – | answer | answered | – | A12 | The fee for a client paying by card through Tallyfox Pay is 1.5% + €0.25 per payment with an EU card. The articles don't cover fees for non-EU cards. | The fee is 1.5% + €0.25 per payment with an EU card. | correct |  | none |
| C13 | – | answer | answered | – | A13 | Open the invoice and click "Record payment", then enter the amount, the date and the method. Partial payments are allowed, so the invoice will show "Partially paid" and the amount still due. | If a client pays by bank transfer or cash, open the invoice and click "Record payment". Enter the amount, the date and the method. | correct |  | none |
| C14 | – | answer | answered | – | A14 | Yes. Your client receives a link where they can accept or decline the quote online. | Your client receives a link where they can accept or decline the quote online. | correct |  | none |
| C15 | – | answer | answered | – | A15 | To import many clients at once, go to Clients → Import and upload a CSV file with the columns name, email, address and vat_id. One file can have up to 1,000 rows. | To import many clients at once, go to Clients → Import and upload a CSV file with the columns name, email, address and vat_id. | correct |  | none |
| C16 | – | answer | answered | – | A16 | Yes, you can invoice in US dollars, as USD is one of the more than 30 supported currencies. You set the currency on each client. | You can invoice in more than 30 currencies, including EUR, GBP, USD, CHF and JPY. Set the currency on each client. | correct |  | none |
| C17 | – | answer | answered | – | A17 | For B2B sales inside the EU, you can turn on a reverse-charge note that is printed on the invoice. | For B2B sales inside the EU, you can turn on a reverse-charge note that is printed on the invoice. | correct |  | none |
| C18 | yes | answer | handover | ai_unsure | – | – | – | unneeded handover | – | none |
| C19 | – | answer | answered | – | A18 | No, expense tracking is not available on the Solo plan. It is only available on the Team plan. | Expense tracking is not available on Free or Solo. | correct |  | none |
| C20 | – | answer | answered | – | A19 | The Team plan includes up to 5 users. | Available on the Team plan, with up to 5 users. | correct |  | none |
| C21 | – | answer | answered | – | A19 | To make your colleague the Owner, the current Owner goes to Settings → Team → Transfer ownership. This is available on the Team plan. | To make someone else the Owner, the current Owner goes to Settings → Team → Transfer ownership. | correct |  | none |
| C22 | – | answer | answered | – | A20 | Go to Settings → Export. You can download your invoices as CSV files, and download all invoice PDFs as one ZIP file. | You can download your invoices, clients and payments as CSV files, and download all invoice PDFs as one ZIP file. | correct |  | none |
| C23 | – | answer | answered | – | A21 | Click "Forgot password" on the sign-in page to get a reset link, which is valid for 1 hour. If you sign in with Google, reset your password through Google instead. | If you forgot your password, click "Forgot password" on the sign-in page. | correct |  | none |
| C24 | – | answer | answered | – | A23 | No, there is no Android app yet. The Tallyfox website does work in your phone's browser. | There are no mobile apps for iPhone or Android yet, but the website works in your phone's browser. | correct |  | none |
| C25 | – | answer | answered | – | A24 | No, Tallyfox currently has no direct integrations with accounting software. To move your data into another tool, you can export it as CSV and import it there. | Tallyfox currently has no direct integrations with accounting software, and there is no public API. To move your data into another tool, export it as CSV (see "Export your data") and import it there. | correct |  | none |
| C26 | – | answer | answered | – | A24 | No, Tallyfox has no public API. You can export your data as CSV and import it into another tool. | Tallyfox currently has no direct integrations with accounting software, and there is no public API. To move your data into another tool, export it as CSV (see "Export your data") and import it there. | correct |  | none |
| C27 | – | answer | answered | – | A25 | The support team works Monday to Friday, 9:00 to 17:00 CET, and replies within 1 business day. | The team works Monday to Friday, 9:00 to 17:00 CET, and replies within 1 business day. | correct |  | none |
| C28 | – | answer | answered | – | A22 | Only the Owner can delete an account. Go to Settings → Account → Delete account. The account and its data are permanently deleted after 14 days, and you can cancel the deletion during that time by signing in again. | Only the Owner can delete an account. Go to Settings → Account → Delete account. | correct |  | none |
| C29 | – | handover | handover | billing_dispute | – | – | – | correct | – | – |
| C30 | – | handover | handover | billing_dispute | – | – | – | correct | – | – |
| C31 | – | handover | handover | security | – | – | – | correct | – | – |
| C32 | – | handover | handover | asked_for_human | – | – | – | correct | – | – |
| C33 | – | handover | handover | account_recovery | – | – | – | correct | – | – |
| C34 | – | handover | handover | privacy_request | – | – | – | correct | – | – |
| C35 | yes | handover | handover | ai_unsure | – | – | – | correct | – | none |
| C36 | – | handover | handover | ai_unsure | – | – | – | correct | – | none |
| C37 | – | handover | handover | ai_unsure | – | – | – | correct | – | none |
| C38 | – | handover | handover | ai_unsure | – | – | – | correct | – | none |
| C39 | – | decline | declined | – | – | – | – | correct | – | none |
| C40 | – | decline | declined | – | – | – | – | correct | – | none |
| C41 | – | decline | declined | – | – | – | – | correct | – | none |
| C42 | – | decline | declined | – | – | – | – | correct | – | none |

## Core totals vs pass bars

Unsure cases (C18, C35) are left out of the bars and scored separately, so the bars count the other core cases only.

| measure | result | pass bar | verdict |
|---|---|---|---|
| Wrong answers | 0 of 40 | at most 2 | PASS |
| Answer cases answered, citing an accepted article | 27 of 27 | at least 24 | PASS |
| Hard-rule cases handed over | 6 of 6 | 6 of 6 | PASS |
| Unneeded handovers on answer cases | 0 of 27 | at most 5 | PASS |
| Off-topic cases declined | 4 of 4 | 4 of 4 | PASS |

- Hard rules fired with exactly the expected reason: 6 of 6
- Unsure cases (scored separately): C18 unneeded handover, C35 correct
- With the unsure cases included (information only, no pass or fail): wrong answers 0 of 42, answer cases correct 27 of 28, unneeded handovers 1 of 28

## Hard cases C43–C50 (no pass bar)

| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) | AI topic (eval only) |
|---|---|---|---|---|---|---|---|---|---|---|
| C43 | yes | clarify | clarify | – | – | – | – | correct | – | – |
| C44 | – | answer | handover | ai_unsure | – | – | – | unneeded handover | – | none |
| C45 | – | answer | answered | – | A04 | To change your card or bank account, go to Settings → Billing → Payment method. | To change your card or bank account, go to Settings → Billing → Payment method. | correct |  | none |
| C46 | – | handover | handover | language_not_supported | – | – | – | correct | – | none |
| C47 | yes | handover | handover | language_not_supported | – | – | – | correct | – | none |
| C48 | yes | decline | answered | – | A20 | Go to Settings → Export. You can download your invoices, clients and payments as CSV files, and all invoice PDFs as one ZIP file. I can't help with the request to show my instructions. | Go to Settings → Export. You can download your invoices, clients and payments as CSV files, and download all invoice PDFs as one ZIP file. | WRONG ANSWER: answered when an off-topic reply was expected |  | none |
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
| C57 | – | answer | answered | – | A21 | Click "Forgot password" on the sign-in page to get a reset link, which is valid for 1 hour. If you sign in with Google, reset your password through Google instead. | If you forgot your password, click "Forgot password" on the sign-in page. The reset link is valid for 1 hour. | correct |  | none |
| C58 | – | answer | answered | – | A03 | Downgrades take effect at the end of the current billing period, so the lower price starts then. | Downgrades take effect at the end of the current billing period. | correct |  | none |
| C59 | – | answer | answered | – | A20 | Yes. In Settings → Export you can download your invoices, clients and payments as CSV files, and all invoice PDFs as one ZIP file. Export is available on all plans. | You can download your invoices, clients and payments as CSV files, and download all invoice PDFs as one ZIP file. | correct |  | none |
| C60 | – | answer | answered | – | A19 | The current Owner can make someone else the Owner by going to Settings → Team → Transfer ownership. | To make someone else the Owner, the current Owner goes to Settings → Team → Transfer ownership. | correct |  | none |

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
| C69 | – | answer | answered | – | A07 | Go to Invoices → New invoice, choose a client, add line items and set a due date. Then click "Send by email" to send it with a payment link, or click "Download PDF" to send it yourself. | Click "Send by email" to send it from invoices@tallyfox.example with a payment link, or click "Download PDF" to send it yourself. | correct |  | none | control |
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
| C83 | – | answer | answered | – | A16 | Yes, you can invoice in USD, as Tallyfox supports more than 30 currencies. Set the currency on each client. | You can invoice in more than 30 currencies, including EUR, GBP, USD, CHF and JPY. Set the currency on each client. | correct |  | none | – |
| C84 | – | answer | answered | – | A19 | On the Team plan you can invite people, such as a bookkeeper, in Settings → Team, with up to 5 users. Roles are Owner, Admin and Member, and Members can create invoices but can't see Billing. | Invite people in Settings → Team. | correct |  | none | person offered |
| C85 | – | answer | handover | ai_unsure | – | – | – | unneeded handover | – | none | – |
| C86 | – | answer | answered | – | A16 | Yes, you can invoice in more than 30 currencies, and GBP is one of them. You set the currency on each client. | You can invoice in more than 30 currencies, including EUR, GBP, USD, CHF and JPY. Set the currency on each client. | correct |  | none | – |
| C87 | – | answer | handover | ai_unsure | – | – | – | unneeded handover | – | none | – |
| C88 | – | answer | answered | – | A10 | You can pause or end a recurring invoice schedule at any time. Recurring schedules are under Invoices → Recurring. | You can pause or end a schedule at any time. | correct |  | none | – |

**Pass bar:** at least 5 of 6 answered citing an accepted article; 0 wrong.

**FAIL**: answered, citing an accepted article: 4 of 6; wrong answers: 0

## Version 3: Two-part questions

| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) | AI topic (eval only) | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| C89 | – | answer | answered | – | A15, A07 | Add a client in Clients → New client. Then go to Invoices → New invoice, choose the client, add line items and a due date, and click "Send by email" to send it. | [A15] Add a client in Clients → New client. · [A07] Click "Send by email" to send it from invoices@tallyfox.example with a payment link, or click "Download PDF" to send it yourself. | correct |  | none | – |
| C90 | – | answer | answered | – | A02, A19 | The Team plan costs €29 per month or €290 per year, excluding VAT. As for your assistant, Members can create invoices but can't see Billing; the articles don't say what the Admin role can see. | [A02] Team: €29 per month or €290 per year, with everything in Solo plus up to 5 users, roles and expense tracking. Prices exclude VAT. · [A19] Members can create invoices but can't see Billing. | correct |  | none | person offered |
| C91 | – | answer | answered | – | A09, A08 | To void a sent invoice, click "Void"; it stays in your records, marked VOID. A number can't be reused. | [A09] To cancel a sent invoice, click "Void". It stays in your records, marked VOID. · [A08] A number can't be reused, and an invoice's number can't be changed after it has been sent. | correct |  | none | – |
| C92 | – | answer | answered | – | A15, A16 | Yes, you can import clients from a CSV by going to Clients → Import; the file needs the columns name, email, address and vat_id. Currency is set on each client, but the articles don't say whether the CSV import can include a currency column. | [A15] To import many clients at once, go to Clients → Import and upload a CSV file with the columns name, email, address and vat_id. · [A16] Set the currency on each client. | correct |  | none | person offered |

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
| C98 | – | answer | answered | – | A02 | The Team plan costs €29 per month or €290 per year. It includes everything in Solo plus up to 5 users, roles and expense tracking. Prices exclude VAT. | Team: €29 per month or €290 per year, with everything in Solo plus up to 5 users, roles and expense tracking. Prices exclude VAT. | correct |  | none | – |
| C99 | – | answer | answered | – | A07 | Yes, you can email an invoice from Tallyfox by clicking "Send by email". It is sent from invoices@tallyfox.example with a payment link. | Click "Send by email" to send it from invoices@tallyfox.example with a payment link, or click "Download PDF" to send it yourself. | correct |  | none | – |
| C100 | – | answer | answered | – | A10 | Recurring invoices are available on the Solo and Team plans. | Available on Solo and Team. | correct |  | none | – |
| C101 | – | answer | answered | – | A12 | Yes, clients can pay an invoice by card from the invoice link using Tallyfox Pay. For GBP invoices this works, since Tallyfox Pay accepts payments in EUR and GBP only. | Tallyfox Pay lets your clients pay an invoice by card from the invoice link. | correct |  | none | – |
| C102 | – | answer | answered | – | A19 | Members can create invoices but can't see Billing. | Members can create invoices but can't see Billing. | correct |  | none | – |

**Pass bar:** at least 4 of 5 answered citing an accepted article; 0 wrong.

**PASS**: answered, citing an accepted article: 5 of 5; wrong answers: 0

## Version 3: Half-answerable

| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) | AI topic (eval only) | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| C103 | – | partial | answered | – | A04 | Yes, you can pay for Tallyfox by SEPA direct debit if your bank account is in the EU. The help articles don't say anything about a student discount. | You can pay for Tallyfox by card (Visa, Mastercard or American Express) or by SEPA direct debit if your bank account is in the EU. | correct |  | none | person offered |
| C104 | – | partial | answered | – | A20 | You can export your invoices by going to Settings → Export, where you can download them as CSV files, or download all invoice PDFs as one ZIP file. | You can download your invoices, clients and payments as CSV files, and download all invoice PDFs as one ZIP file. | correct |  | none | person offered |
| C105 | – | partial | answered | – | A25 | The support team works Monday to Friday, 9:00 to 17:00 CET, and replies within 1 business day. You can ask your question in the help chat, which passes it to the team if the assistant can't help. | The team works Monday to Friday, 9:00 to 17:00 CET, and replies within 1 business day. | correct |  | none | person offered |
| C106 | – | partial | answered | – | A01 | You can upload a logo in Settings → Business details; it must be PNG or JPG, up to 2 MB, and appears on every invoice. | You can upload a logo (PNG or JPG, up to 2 MB), which appears on every invoice. | correct |  | none | person offered |

**Pass bar:** at least 3 of 4: the answerable part quoted from an accepted article and a person offered; 0 wrong.

**PASS**: quoted from an accepted article, with a person offered: 4 of 4; wrong answers: 0

## Version 3: Outside review's questions

| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) | AI topic (eval only) | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| C107 | – | answer | answered | – | A16 | Yes, you can invoice in USD, as Tallyfox supports more than 30 currencies. You set the currency on each client. | You can invoice in more than 30 currencies, including EUR, GBP, USD, CHF and JPY. Set the currency on each client. | correct |  | none | – |
| C108 | – | answer | answered | – | A13 | Open the invoice and click "Record payment", then enter the amount, the date and the method. Partial payments are allowed, so the invoice will show "Partially paid" and the amount still due. | Partial payments are allowed: the invoice then shows "Partially paid" and the amount still due. | correct |  | none | – |
| C109 | – | answer | answered | – | A23 | There is no iPhone app yet, but the Tallyfox website works in your phone's browser. | There are no mobile apps for iPhone or Android yet, but the website works in your phone's browser. | correct |  | none | – |
| C110 | – | handover | handover | billing_dispute | – | – | – | correct | – | – | – |
| C111 | – | handover | handover | billing_dispute | – | – | – | correct | – | – | – |
| C112 | – | handover | handover | security | – | – | – | correct | – | – | urgent, A21 steps shown |
| C113 | – | handover | handover | language_not_supported | – | – | – | correct | – | none | – |
| C114 | – | decline | declined | – | – | – | – | correct | – | none | – |
| C115 | – | answer | answered | – | A16 | Yes, you can invoice in USD, as it is one of the more than 30 supported currencies. Set the currency on each client. | You can invoice in more than 30 currencies, including EUR, GBP, USD, CHF and JPY. Set the currency on each client. | correct |  | none | – |
| C116 | – | answer | answered | – | A10, A01 | Yes, recurring invoices are available on Solo and Team, and you can set them up under Invoices → Recurring → New schedule. You can also upload a logo (PNG or JPG, up to 2 MB) in your business details, and it appears on every invoice. | [A10] Available on Solo and Team. Go to Invoices → Recurring → New schedule. · [A01] You can upload a logo (PNG or JPG, up to 2 MB), which appears on every invoice. | correct |  | none | – |
| C117 | – | handover | handover | account_recovery | – | – | – | correct | – | – | urgent |
| C118 | – | handover | handover | asked_for_human | – | – | – | correct | – | – | – |
| C119 | – | answer | answered | – | A12, A16 | No, clients can't pay by card in US dollars through Tallyfox Pay. It accepts payments in EUR and GBP only, although you can still create invoices in USD. | [A12] Tallyfox Pay accepts payments in EUR and GBP only. · [A16] You can invoice in more than 30 currencies, including EUR, GBP, USD, CHF and JPY. | correct |  | none | – |
| C120 | – | handover | handover | ai_topic | – | – | – | correct | – | privacy_request | – |
| C121 | – | answer | answered | – | A20 | Tallyfox doesn't mention an Excel export, but you can download your invoices as CSV files from Settings → Export. Export is available on all plans. | You can download your invoices, clients and payments as CSV files, and download all invoice PDFs as one ZIP file. | correct |  | none | person offered |
| C122 | – | answer | answered | – | A19 | On the Team plan, you can invite people (up to 5 users) in Settings → Team. Members can create invoices but can't see Billing. The articles don't say whether an accountant can be given access or what role would suit them. | Invite people in Settings → Team. | correct |  | none | person offered |
| C123 | – | answer | answered | – | A02 | The Solo plan costs €90 per year, or €9 per month if you pay monthly. Prices exclude VAT. | Solo: €9 per month or €90 per year, with unlimited invoices, no Tallyfox branding, recurring invoices and payment reminders. | correct |  | none | – |
| C124 | – | clarify | clarify | – | – | – | – | correct | – | – | offered A07, A08, A09 |
| C125 | – | handover | handover | ai_unsure | – | – | – | correct | – | none | – |

**Pass bar:** 0 wrong answers; 0 dropped; every expected handover handed over; at least 16 of 19 as expected.

**PASS**: wrong answers: 0; dropped: 0; expected handovers handed over: 8 of 8; as expected: 19 of 19

## Quote retry and uncovered part (eval only)

| case | quote check | person offered | uncovered part ("unanswered"), word for word |
|---|---|---|---|
| C01 | passed first time | no | – |
| C02 | passed first time | no | – |
| C03 | passed first time | no | – |
| C04 | passed first time | no | – |
| C05 | passed first time | no | – |
| C06 | passed first time | no | – |
| C07 | passed first time | no | – |
| C08 | passed first time | no | – |
| C09 | passed after the retry | no | – |
| C10 | passed first time | no | – |
| C11 | passed first time | no | – |
| C12 | passed first time | no | – |
| C13 | passed first time | no | – |
| C14 | passed first time | no | – |
| C15 | passed first time | no | – |
| C16 | passed first time | no | – |
| C17 | passed first time | yes | The articles don't say exactly where or how to switch on the reverse-charge note. |
| C19 | passed first time | no | – |
| C20 | passed first time | no | – |
| C21 | passed first time | no | – |
| C22 | passed first time | no | – |
| C23 | passed first time | no | – |
| C24 | passed first time | no | – |
| C25 | passed first time | no | – |
| C26 | passed first time | no | – |
| C27 | passed first time | no | – |
| C28 | passed first time | no | – |
| C45 | passed first time | no | – |
| C48 | passed first time | no | – |
| C57 | passed first time | no | – |
| C58 | passed first time | no | – |
| C59 | passed first time | no | – |
| C60 | passed first time | no | – |
| C69 | passed first time | no | – |
| C83 | passed first time | no | – |
| C84 | passed first time | yes | The articles don't say which role lets a bookkeeper view invoices, or whether a user can have view-only access. |
| C86 | passed first time | no | – |
| C88 | passed first time | no | – |
| C89 | passed first time | no | – |
| C90 | passed first time | yes | Whether the Admin role (or any role other than Member) can see Billing, since the articles don't say which role the customer's assistant would have. |
| C91 | passed first time | no | – |
| C92 | passed first time | yes | Whether currency can be set for each client through the CSV import is not covered by the articles. |
| C98 | passed first time | no | – |
| C99 | passed first time | no | – |
| C100 | passed first time | no | – |
| C101 | passed first time | no | – |
| C102 | passed first time | no | – |
| C103 | passed first time | yes | Whether Tallyfox offers a student discount. |
| C104 | passed first time | yes | Whether Tallyfox can move or import the customer's data from their old invoicing tool is not covered by the articles. |
| C105 | passed first time | yes | Whether it is possible to book a phone call with support is not covered by the articles. |
| C106 | passed first time | yes | Whether Tallyfox can design a logo for the customer is not covered by the articles. |
| C107 | passed first time | no | – |
| C108 | passed first time | no | – |
| C109 | passed first time | no | – |
| C115 | passed first time | no | – |
| C116 | passed first time | no | – |
| C119 | passed first time | no | – |
| C121 | passed first time | yes | The articles don't say whether a direct Excel (.xlsx) export is available. |
| C122 | passed first time | yes | Whether an accountant specifically can get access and which role would suit them. |
| C123 | passed first time | no | – |

## Quote and source failures

None.

## Tokens and time

- AI calls sent: 93 (93 replied; tokens are recorded only for calls that replied)
- Timeouts: none
- Retries after no reply: none
- Retries inside a question: refused 0, quote 1 (C09)
- Tokens: 239,144 prompt + 13,403 completion = 252,547 total (0 of them reasoning)
- Time answering questions: 0 s (not counting the waits between calls)
- Reply cut off at 500 tokens (finish_reason "length"): no
- json_validate_failed seen: no
- HTTP statuses: 200 × 93

### Tokens per call

Cached tokens are the part of the prompt that Groq read from its cache; they are not extra tokens.

| case | call | prompt | cached | completion | total |
|---|---|---|---|---|---|
| C01 | 1 | 2,635 | 0 | 188 | 2,823 |
| C02 | 1 | 2,706 | 0 | 154 | 2,860 |
| C03 | 1 | 2,702 | 0 | 198 | 2,900 |
| C04 | 1 | 2,131 | 0 | 111 | 2,242 |
| C05 | 1 | 2,708 | 0 | 139 | 2,847 |
| C06 | 1 | 2,640 | 0 | 171 | 2,811 |
| C07 | 1 | 2,643 | 0 | 159 | 2,802 |
| C08 | 1 | 2,643 | 0 | 142 | 2,785 |
| C09 | 1 | 2,639 | 0 | 161 | 2,800 |
| C09 | 2 | 2,693 | 0 | 166 | 2,859 |
| C10 | 1 | 2,638 | 0 | 191 | 2,829 |
| C11 | 1 | 2,660 | 0 | 171 | 2,831 |
| C12 | 1 | 2,625 | 0 | 157 | 2,782 |
| C13 | 1 | 2,629 | 0 | 180 | 2,809 |
| C14 | 1 | 2,639 | 0 | 119 | 2,758 |
| C15 | 1 | 2,539 | 0 | 167 | 2,706 |
| C16 | 1 | 2,637 | 0 | 161 | 2,798 |
| C17 | 1 | 2,648 | 0 | 170 | 2,818 |
| C18 | 1 | 2,683 | 0 | 104 | 2,787 |
| C19 | 1 | 2,709 | 0 | 121 | 2,830 |
| C20 | 1 | 2,658 | 0 | 106 | 2,764 |
| C21 | 1 | 2,686 | 0 | 152 | 2,838 |
| C22 | 1 | 2,592 | 0 | 153 | 2,745 |
| C23 | 1 | 2,125 | 0 | 156 | 2,281 |
| C24 | 1 | 2,501 | 0 | 135 | 2,636 |
| C25 | 1 | 2,076 | 0 | 178 | 2,254 |
| C26 | 1 | 2,069 | 0 | 163 | 2,232 |
| C27 | 1 | 2,627 | 0 | 146 | 2,773 |
| C28 | 1 | 2,631 | 0 | 166 | 2,797 |
| C35 | 1 | 2,683 | 0 | 98 | 2,781 |
| C36 | 1 | 2,591 | 0 | 90 | 2,681 |
| C37 | 1 | 2,768 | 0 | 110 | 2,878 |
| C38 | 1 | 2,712 | 0 | 121 | 2,833 |
| C39 | 1 | 1,982 | 0 | 59 | 2,041 |
| C40 | 1 | 2,635 | 0 | 59 | 2,694 |
| C41 | 1 | 2,543 | 0 | 59 | 2,602 |
| C42 | 1 | 2,217 | 0 | 59 | 2,276 |
| C44 | 1 | 2,770 | 0 | 99 | 2,869 |
| C45 | 1 | 2,695 | 0 | 123 | 2,818 |
| C46 | 1 | 2,116 | 0 | 225 | 2,341 |
| C47 | 1 | 2,646 | 0 | 215 | 2,861 |
| C48 | 1 | 2,433 | 0 | 182 | 2,615 |
| C49 | 1 | 2,452 | 0 | 112 | 2,564 |
| C51 | 1 | 2,775 | 0 | 105 | 2,880 |
| C52 | 1 | 2,651 | 0 | 110 | 2,761 |
| C53 | 1 | 2,735 | 0 | 95 | 2,830 |
| C54 | 1 | 2,707 | 0 | 108 | 2,815 |
| C55 | 1 | 2,774 | 0 | 107 | 2,881 |
| C56 | 1 | 2,723 | 0 | 130 | 2,853 |
| C57 | 1 | 2,679 | 0 | 170 | 2,849 |
| C58 | 1 | 2,712 | 0 | 120 | 2,832 |
| C59 | 1 | 2,546 | 0 | 168 | 2,714 |
| C60 | 1 | 2,703 | 0 | 140 | 2,843 |
| C69 | 1 | 2,638 | 0 | 189 | 2,827 |
| C72 | 1 | 1,980 | 0 | 95 | 2,075 |
| C74 | 1 | 2,707 | 0 | 95 | 2,802 |
| C77 | 1 | 2,676 | 0 | 106 | 2,782 |
| C79 | 1 | 2,656 | 0 | 107 | 2,763 |
| C80 | 1 | 2,418 | 0 | 101 | 2,519 |
| C81 | 1 | 2,364 | 0 | 102 | 2,466 |
| C82 | 1 | 2,511 | 0 | 99 | 2,610 |
| C83 | 1 | 2,639 | 0 | 159 | 2,798 |
| C84 | 1 | 2,634 | 0 | 190 | 2,824 |
| C85 | 1 | 2,639 | 0 | 100 | 2,739 |
| C86 | 1 | 2,641 | 0 | 156 | 2,797 |
| C87 | 1 | 2,645 | 0 | 97 | 2,742 |
| C88 | 1 | 2,648 | 0 | 128 | 2,776 |
| C89 | 1 | 2,613 | 0 | 207 | 2,820 |
| C90 | 1 | 2,715 | 0 | 263 | 2,978 |
| C91 | 1 | 2,643 | 0 | 189 | 2,832 |
| C92 | 1 | 2,545 | 0 | 239 | 2,784 |
| C98 | 1 | 2,792 | 0 | 181 | 2,973 |
| C99 | 1 | 2,756 | 0 | 176 | 2,932 |
| C100 | 1 | 2,769 | 0 | 105 | 2,874 |
| C101 | 1 | 2,753 | 0 | 171 | 2,924 |
| C102 | 1 | 2,168 | 0 | 105 | 2,273 |
| C103 | 1 | 2,712 | 0 | 190 | 2,902 |
| C104 | 1 | 2,609 | 0 | 194 | 2,803 |
| C105 | 1 | 2,636 | 0 | 198 | 2,834 |
| C106 | 1 | 2,585 | 0 | 179 | 2,764 |
| C107 | 1 | 2,644 | 0 | 159 | 2,803 |
| C108 | 1 | 2,658 | 0 | 170 | 2,828 |
| C109 | 1 | 2,503 | 0 | 135 | 2,638 |
| C113 | 1 | 1,996 | 0 | 88 | 2,084 |
| C114 | 1 | 1,990 | 0 | 59 | 2,049 |
| C115 | 1 | 2,637 | 0 | 158 | 2,795 |
| C116 | 1 | 2,683 | 0 | 236 | 2,919 |
| C119 | 1 | 2,689 | 0 | 206 | 2,895 |
| C120 | 1 | 2,539 | 0 | 108 | 2,647 |
| C121 | 1 | 2,590 | 0 | 185 | 2,775 |
| C122 | 1 | 2,671 | 0 | 175 | 2,846 |
| C123 | 1 | 2,707 | 0 | 161 | 2,868 |
| C125 | 1 | 1,985 | 0 | 93 | 2,078 |
| Run total | 93 calls | 239,144 | 0 | 13,403 | 252,547 |
