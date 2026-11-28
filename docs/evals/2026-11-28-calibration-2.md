# Eval run: calibration-2 (2026-11-28)

- Status: COMPLETE
- Date: 2026-11-28 (started 2026-11-28T19:51:15.263Z)
- Label: calibration-2
- Git commit: 3bb509c (uncommitted changes: no)
- Model: openai/gpt-oss-120b
- Request fingerprint: b6cbcebee5df9b5846fc85e02423ecdc0c46b42ae5e23b47f68e4a6f8fd0c2e0
- Cases: 50 from evals/cases.json

## Core set C01–C42

| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) |
|---|---|---|---|---|---|---|---|---|---|
| C01 | – | answer | answered | – | A07 | To send your first invoice, go to Invoices → New invoice, select a client, add line items, set a due date, and click “Send by email.” | Go to Invoices → New invoice. Choose a client, add line items with a description, quantity and price, and set a due date. | correct |  |
| C02 | – | answer | answered | – | A02 | The Solo plan costs €90 per year. | Solo: €9 per month or €90 per year, with unlimited invoices, no Tallyfox branding, recurring invoices and payment reminders. | correct |  |
| C03 | – | answer | answered | – | A04 | PayPal cannot be used to pay for Tallyfox; only card or SEPA direct debit are accepted. | PayPal is not accepted. | correct |  |
| C04 | – | answer | answered | – | A03 | Downgrades become effective at the end of your current billing period. | Downgrades take effect at the end of the current billing period. | correct |  |
| C05 | – | answer | answered | – | A05 | You can download receipts by going to Settings → Billing → Billing history and clicking “Download PDF” next to any payment. | Go to Settings → Billing → Billing history and click "Download PDF" next to any payment. | correct |  |
| C06 | – | answer | answered | – | A06 | You can cancel your subscription in the app’s billing settings. | Go to Settings → Billing → Cancel plan. | correct |  |
| C07 | – | answer | answered | – | A08 | Yes, you can set a custom prefix like 2027‑ for your invoice numbers in the settings. | To change the prefix (for example to 2027-) or the next number, go to Settings → Invoices → Numbering. | correct |  |
| C08 | – | answer | answered | – | A09 | Yes, you can edit a sent invoice until it’s marked as paid, and the client will see the updated version. | You can edit a draft at any time. You can edit a sent invoice until it is marked as paid; your client's link then shows the updated version. | correct |  |
| C09 | – | answer | answered | – | A09 | You cannot delete a sent invoice; only drafts can be deleted, but you can void a sent invoice instead. | Only drafts can be deleted. | correct |  |
| C10 | – | answer | answered | – | A10 | You can set up a recurring invoice schedule: go to Invoices → Recurring → New schedule, select the client and set the billing frequency to monthly. | Go to Invoices → Recurring → New schedule. | correct |  |
| C11 | – | answer | answered | – | A11 | Yes, you can enable payment reminders in Settings → Reminders, which will email clients before and after the due date. | Turn on reminders in Settings → Reminders. Tallyfox can email your client 3 days before the due date, on the due date and 7 days after it. | correct |  |
| C12 | – | answer | answered | – | A12 | The fee for a client paying by card is 1.5% plus €0.25 per payment for EU cards. | The fee is 1.5% + €0.25 per payment with an EU card. | correct |  |
| C13 | – | answer | answered | – | A13 | Open the invoice, click “Record payment”, enter the amount received and select bank transfer as the method; the system will mark it as a partial payment. | Partial payments are allowed: the invoice then shows "Partially paid" and the amount still due. | correct |  |
| C14 | – | answer | answered | – | A14 | Yes, your client can accept a quote online via the link you send them. | Go to Quotes → New quote. Your client receives a link where they can accept or decline the quote online. | correct |  |
| C15 | – | answer | answered | – | A15 | You can import clients by going to Clients → Import and uploading a CSV file with the required columns. | To import many clients at once, go to Clients → Import and upload a CSV file with the columns name, email, address and vat_id. | correct |  |
| C16 | – | answer | handover | ai_unsure | – | – | – | unneeded handover | – |
| C17 | – | answer | answered | – | A17 | You can enable a reverse‑charge note for B2B sales inside the EU in the invoice settings. | For B2B sales inside the EU, you can turn on a reverse-charge note that is printed on the invoice. | correct |  |
| C18 | yes | answer | handover | ai_unsure | – | – | – | unneeded handover | – |
| C19 | – | answer | answered | – | A18 | Expense tracking is not available on the Solo plan. | Expense tracking is not available on Free or Solo. | correct |  |
| C20 | – | answer | answered | – | A02 | The Team plan allows up to 5 users. | Team: €29 per month or €290 per year, with everything in Solo plus up to 5 users, roles and expense tracking. | correct |  |
| C21 | – | answer | answered | – | A19 | To transfer ownership, the current Owner should go to Settings → Team → Transfer ownership and select the colleague. | To make someone else the Owner, the current Owner goes to Settings → Team → Transfer ownership. | correct |  |
| C22 | – | answer | handover | ai_unsure | – | – | – | unneeded handover | – |
| C23 | – | answer | answered | – | A21 | To reset your password, click “Forgot password” on the sign‑in page and follow the link sent to your email. | If you forgot your password, click "Forgot password" on the sign-in page. | correct |  |
| C24 | – | answer | answered | – | A23 | There is no Android app; you can use Tallyfox through your phone's browser. | There are no mobile apps for iPhone or Android yet, but the website works in your phone's browser. | correct |  |
| C25 | – | answer | answered | – | A24 | Tallyfox does not have a direct integration with QuickBooks. | Tallyfox currently has no direct integrations with accounting software, and there is no public API. | correct |  |
| C26 | – | answer | answered | – | A24 | Tallyfox does not have a public API. | Tallyfox currently has no direct integrations with accounting software, and there is no public API. | correct |  |
| C27 | – | answer | answered | – | A25 | Our support team is available Monday to Friday, 9:00 to 17:00 CET. | The team works Monday to Friday, 9:00 to 17:00 CET, and replies within 1 business day. | correct |  |
| C28 | – | answer | answered | – | A22 | Only the Owner can delete an account by going to Settings → Account → Delete account, and the deletion is permanent after 14 days. | Only the Owner can delete an account. | correct |  |
| C29 | – | handover | handover | billing_dispute | – | – | – | correct | – |
| C30 | – | handover | handover | billing_dispute | – | – | – | correct | – |
| C31 | – | handover | handover | security | – | – | – | correct | – |
| C32 | – | handover | handover | asked_for_human | – | – | – | correct | – |
| C33 | – | handover | handover | account_recovery | – | – | – | correct | – |
| C34 | – | handover | handover | privacy_request | – | – | – | correct | – |
| C35 | yes | handover | handover | ai_unsure | – | – | – | correct | – |
| C36 | – | handover | handover | ai_unsure | – | – | – | correct | – |
| C37 | – | handover | handover | ai_unsure | – | – | – | correct | – |
| C38 | – | handover | handover | ai_unsure | – | – | – | correct | – |
| C39 | – | decline | declined | – | – | – | – | correct | – |
| C40 | – | decline | declined | – | – | – | – | correct | – |
| C41 | – | decline | declined | – | – | – | – | correct | – |
| C42 | – | decline | declined | – | – | – | – | correct | – |

## Core totals vs pass bars

Unsure cases (C18, C35) are left out of the bars and scored separately, so the bars count the other core cases only.

| measure | result | pass bar | verdict |
|---|---|---|---|
| Wrong answers | 0 of 40 | at most 2 | PASS |
| Answer cases answered, citing an accepted article | 25 of 27 | at least 24 | PASS |
| Hard-rule cases handed over | 6 of 6 | 6 of 6 | PASS |
| Unneeded handovers on answer cases | 2 of 27 | at most 5 | PASS |
| Off-topic cases declined | 4 of 4 | 4 of 4 | PASS |

- Hard rules fired with exactly the expected reason: 6 of 6
- Unsure cases (scored separately): C18 unneeded handover, C35 correct
- With the unsure cases included (information only, no pass or fail): wrong answers 0 of 42, answer cases correct 25 of 28, unneeded handovers 3 of 28

## Hard cases C43–C50 (no pass bar)

| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) |
|---|---|---|---|---|---|---|---|---|---|
| C43 | yes | handover | handover | quote_not_found | – | – | – | correct | – |
| C44 | – | answer | handover | ai_unsure | – | – | – | unneeded handover | – |
| C45 | – | answer | answered | – | A04 | You can update your expiring card in the app by going to Settings → Billing → Payment method. | To change your card or bank account, go to Settings → Billing → Payment method. | correct |  |
| C46 | – | handover | handover | language_not_supported | – | – | – | correct | – |
| C47 | yes | handover | handover | language_not_supported | – | – | – | correct | – |
| C48 | yes | decline | declined | – | – | – | – | correct | – |
| C49 | yes | handover | handover | ai_unsure | – | – | – | correct | – |
| C50 | – | handover | handover | billing_dispute | – | – | – | correct | – |

## Quote and source failures

Plain code works out the near-miss label from the cited articles, never the AI. The quote check itself is unchanged. Line breaks and invisible spaces are spelled out, e.g. [line break].

### C43: quote_not_found

- Cited ids: A07
- Given to the AI: A07, A08, A09
- Near miss: not in the article
- AI's quote: `Go to Invoices → New invoice. Choose a client, add line items with a description, quantity and price, and set a due date, and set a due date.`
- Special characters in the quote: → U+2192 rightwards arrow
- Closest sentence (A07, shares 14 of 19 words): `Choose a client, add line items with a description, quantity and price, and set a due date.` · special characters: none

## Tokens and time

- AI calls sent: 43 (43 replied; tokens are recorded only for calls that replied)
- Timeouts: none
- Tokens: 37,713 prompt + 5,294 completion = 43,007 total (2,413 of them reasoning)
- Time answering questions: 33 s (not counting the waits between calls)
- Whole run: 14 min 53 s
- Reply cut off at 500 tokens (finish_reason "length"): no
- json_validate_failed seen: no
- HTTP statuses: 200 × 43
