# What Anthropic says about API data (checked 15 Dec 2026)

Why this file exists: from Step 94 on, visitors' questions go to Anthropic (the Claude API) to be answered, so the privacy page must say what happens to them there. Every new sentence on the privacy page (lib/site-copy.ts, marked DRAFT) rests on a line below, and `tests/privacy-anthropic.test.ts` checks that the numbers on the page appear here.

**How it was checked.** On 15 Dec 2026, from Anthropic's own pages only. Claude Code had no direct web tool in this session, so two helper agents read the pages and reported each quote with its URL and the page's own date. The quotes below are theirs, kept short. **Before you approve the DRAFT sentences, open the pages in the "Pages" list yourself** (about 10 minutes); the privacy page is a legal text and this is a second-hand reading.

## Pages
1. Anthropic Privacy Center, "How long do you store my organization's data?" (page dated 1 July 2026): https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data
2. Anthropic Privacy Center, "Is my data used for model training?" (page dated 18 Aug 2026): https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training
3. Anthropic Privacy Center, "Where are your servers located? Do you host your models on EU servers?" (page dated 15 June 2026): https://privacy.claude.com/en/articles/7996890-where-are-your-servers-located-do-you-host-your-models-on-eu-servers
4. Claude API docs, "API and data retention" (no date on the page): https://platform.claude.com/docs/en/build-with-claude/api-and-data-retention
5. Claude API docs, "Data residency" (no date on the page): https://platform.claude.com/docs/en/build-with-claude/data-residency
6. Anthropic Data Processing Addendum (effective 24 Feb 2025): https://www.anthropic.com/legal/data-processing-addendum
7. Anthropic Commercial Terms (effective 17 June 2025): https://www.anthropic.com/legal/commercial-terms

## The facts, and the sentence each one supports

### F1. Retention: 30 days
- Page 1 (1 July 2026): "For Anthropic API users, we automatically delete inputs and outputs on our backend within 30 days of receipt or generation, except:" (the exceptions: files kept under the customer's control, an agreement such as zero data retention, enforcement of the usage policy, the law).
- Supports: "Anthropic says it deletes this data from its systems within 30 days".
- **The two Anthropic sources word this differently.** Page 4 (API docs) says: "Conversation content (your prompts and Claude's outputs) is not retained by default; the exception is Covered Models, which require 30-day retention." So the API docs say "not retained by default", the Privacy Center says "deleted within 30 days". The privacy page uses the longer period (30 days), which is true under either reading. Sonnet 5.5 is not one of the "Covered Models" named there (Fable 5, Mythos 5 and later).

### F2. Flagged content: up to 2 years
- Page 1, "Usage Policy Violations": "We retain inputs and outputs for up to 2 years and trust and safety classification scores for up to 7 years" for a chat flagged by Anthropic's automated trust and safety systems.
- Page 4: "Anthropic may retain inputs and outputs for up to 2 years."
- Supports: "content its safety systems flag as breaking its usage policy may be kept for up to 2 years". (The 7 years are for classification scores, not for the question or answer, so the page does not mention them.)

### F3. No training by default
- Page 2 (18 Aug 2026): "By default, we will not use your inputs or outputs from our commercial products" to train models; the Anthropic API is on the page's list of commercial products. Exception on the same page: if a customer reports feedback or "otherwise choose[s] to allow us to use your data".
- Page 7, section B: "Anthropic may not train models on Customer Content from Services."
- Supports: "Anthropic says it doesn't use data sent through its API to train its models by default."
- **For you to confirm:** FirstLine has not opted in to anything that lets Anthropic use its data.

### F4. Zero Data Retention is not on
- Page 4: "To request ZDR for your organization, contact the Anthropic sales team." It is enabled per organisation.
- Supports: "We have not agreed Zero Data Retention with Anthropic." This is a fact about FirstLine, not about Anthropic's pages. **For you to confirm:** no ZDR agreement exists for the FirstLine organisation on Anthropic. (With Groq it is switched on, DECISIONS 1 Dec; that sentence stays, now worded "for our Groq requests".)

### F5. Where requests are processed
- Page 3 (15 June 2026): "By default, we may route customer traffic to select countries in the US, Europe, Asia and Australia, unless otherwise agreed upon or at your instructions."
- Page 5: the `inference_geo` setting is "global" by default ("Inference may run in any available geography for optimal performance and availability."); the only other value is "us" ("Inference runs only in US-based infrastructure."). There is no EU-only value.
- Supports: "Anthropic may process requests in several regions (it names the US, Europe, Asia and Australia)".
- **A choice you have, not made here:** FirstLine could set `inference_geo` to "us" so processing stays in the US. That needs a code change and was not asked for; it would not keep data in the EU either.

### F6. Where data is stored
- Page 3: "Note that data is stored in the US." (about commercial products such as the Anthropic API)
- Page 5: workspace geo (where data is stored at rest) "is set when you create a workspace and can't be changed afterward. Currently, "us" is the only available workspace geo."
- Supports: "it stores data in the US".

### F7. Transfers out of the EU
- Page 6 (DPA), section I.1: "the terms of the SCCs Module Two (controller to processor) and/or Module Three (processor to processor)... are hereby incorporated by reference". Page 7, section C: "Data submitted through the Services will be processed in accordance with the Anthropic Data Processing Addendum", which is part of the Commercial Terms.
- Supports: "for this it relies on the EU's standard contractual clauses, which are part of its data processing terms".
- **Not found in the pages read:** any statement that Anthropic is certified under the EU-US Data Privacy Framework. The privacy page therefore does not say so for Anthropic (it says it for Vercel, from Vercel's own page). Anthropic's Trust Center and subprocessor list were not read.

### F8. Roles
- DPA section B.1: "With respect to Customer Personal Data, Customer is the controller and Anthropic is Customer's processor."
- Not stated on the privacy page. The page already names Chinmay as the person responsible.

## What changes for a visitor compared with Groq
With Groq, Zero Data Retention is on: the question and answer are not kept. With Anthropic they stay up to 30 days (longer only if flagged). That is a real step down in what the page can promise, and it is the price of the better model. Decide this knowingly when you approve the sentences.

## Approval
**Approved on 15 Dec 2026 by Chinmay.** He confirmed the two facts about FirstLine itself: no Zero Data Retention agreement with Anthropic (F4), and nothing opted in that lets Anthropic use FirstLine's data (F3). The reviewer read pages 1 to 3 of the list above against Anthropic's Privacy Center the same day and found: 30 days, up to 2 years if flagged, no training by default, processing in the US, Europe, Asia and Australia, storage in the US. The 16 DRAFT sentences were approved as written and the marks removed. The model name stays on the page.

## Still not read
- Pages 4 to 7 (the API docs and the two legal texts) were read by the helper agents only; F7's standard contractual clauses and F8 rest on them.
- Anthropic's subprocessor list and Trust Center were not read.
