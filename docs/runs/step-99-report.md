# Step 99 report: the 24-hour "assumed resolution" fact is back, with its source (16 Dec 2026)

Written for Chinmay. Branch `step-99-fin-24h` (from `origin/main` at `8cd01de`, after PR #19), one commit, pushed. No code, test or prompt was changed. No AI call, no `.env` file opened, nothing spent. `npm run check` passes (2,146 tests) and `npm run scan` passes.

## What the source says
Fin's own pricing help page, <https://fin.ai/help/en/articles/13975800> ("Fin pricing: Outcomes"), says: "If a customer disengages from the conversation for 24 hours after Fin's last answer, it is considered an assumed resolution." I checked it twice on 16 Dec (a plain download, and a separate read of the page); the short address you gave redirects to the same page as the long one in our sources line. The page states the price as "$0.99 per outcome" (a resolution is one kind of outcome), and says an assumed resolution is billed at $0.99. We kept "$0.99 per resolution", as you asked.

## Every file changed, old line and new line

### README.md, "The problem" (line 59) and its sources line (line 61)

**Old line:**

> Support tools are moving from "per seat" to "per result" pricing **[V]**. The question is what counts as a result. Intercom's Fin charges $0.99 per resolution. Its help page says a resolution is counted when the customer confirms the answer helped, or when the customer "exits the conversation without requesting further assistance", which Intercom calls an "assumed resolution" **[V]**. Intercom now calls these "outcomes"; the price and the definition are unchanged. So a customer who gave up can be billed as a success. Buyers have raised this on Intercom's own community forum, and trade press has made the same point **[V]**.

**Old line:**

> Sources: [Intercom: Fin outcomes](https://www.intercom.com/help/en/articles/8205718-fin-ai-agent-outcomes) · [Fin help: Fin pricing, outcomes](https://fin.ai/help/en/articles/13975800-fin-pricing-outcomes) · [Intercom Community: "Fin's flawed resolution assumption"](https://community.intercom.com/fin-product-feedback-member-group-49/fin-s-flawed-resolution-assumption-10516) · [destinationCRM, 14 Sep 2026](https://www.destinationcrm.com/Articles/ReadArticle.aspx?ArticleID=176567)

**New line:**

> Support tools are moving from "per seat" to "per result" pricing **[V]**. The question is what counts as a result. Intercom's Fin charges $0.99 per resolution. Its help page says a resolution is counted when the customer confirms the answer helped, or when the customer "exits the conversation without requesting further assistance", which Intercom calls an "assumed resolution". Fin's pricing help page adds the wait: "If a customer disengages from the conversation for 24 hours after Fin's last answer, it is considered an assumed resolution." ([source](https://fin.ai/help/en/articles/13975800)) **[V]**. Intercom now calls these "outcomes"; the price and the definition are unchanged. So a customer who gave up can be billed as a success. Buyers have raised this on Intercom's own community forum, and trade press has made the same point **[V]**.

**New line:**

> Sources: [Intercom: Fin outcomes](https://www.intercom.com/help/en/articles/8205718-fin-ai-agent-outcomes) · [Fin help: assumed resolution after 24 hours](https://fin.ai/help/en/articles/13975800-fin-pricing-outcomes) · [Intercom Community: "Fin's flawed resolution assumption"](https://community.intercom.com/fin-product-feedback-member-group-49/fin-s-flawed-resolution-assumption-10516) · [destinationCRM, 14 Sep 2026](https://www.destinationcrm.com/Articles/ReadArticle.aspx?ArticleID=176567)

### docs/PRD.md, 1.3 "The billing gap" (line 26) and its sources line (line 28)

**Old line:**

> - **The billing gap [V]:** Intercom's Fin ($0.99 per resolution) counts a chat as resolved when the customer confirms it, *or* when the customer "exits the conversation without requesting further assistance", which Intercom's help page calls an "assumed resolution". So a customer who gave up can be billed as a success. Buyers have complained about this on Intercom's own community forum.

**Old line:**

>   Sources: [Intercom: Fin outcomes](https://www.intercom.com/help/en/articles/8205718-fin-ai-agent-outcomes) · [Fin help: Fin pricing, outcomes](https://fin.ai/help/en/articles/13975800-fin-pricing-outcomes) · [Intercom Community: "Fin's flawed resolution assumption"](https://community.intercom.com/fin-product-feedback-member-group-49/fin-s-flawed-resolution-assumption-10516) · [destinationCRM, 14 Sep 2026](https://www.destinationcrm.com/Articles/ReadArticle.aspx?ArticleID=176567)

**New line:**

> - **The billing gap [V]:** Intercom's Fin ($0.99 per resolution) counts a chat as resolved when the customer confirms it, *or* when the customer "exits the conversation without requesting further assistance", which Intercom's help page calls an "assumed resolution". Fin's pricing help page adds the wait: "If a customer disengages from the conversation for 24 hours after Fin's last answer, it is considered an assumed resolution." ([source](https://fin.ai/help/en/articles/13975800)). So a customer who gave up can be billed as a success. Buyers have complained about this on Intercom's own community forum.

**New line:**

>   Sources: [Intercom: Fin outcomes](https://www.intercom.com/help/en/articles/8205718-fin-ai-agent-outcomes) · [Fin help: assumed resolution after 24 hours](https://fin.ai/help/en/articles/13975800-fin-pricing-outcomes) · [Intercom Community: "Fin's flawed resolution assumption"](https://community.intercom.com/fin-product-feedback-member-group-49/fin-s-flawed-resolution-assumption-10516) · [destinationCRM, 14 Sep 2026](https://www.destinationcrm.com/Articles/ReadArticle.aspx?ArticleID=176567)

### docs/DECISIONS.md (one line added at the end)

**Old line:** none (a new line).

**New line:**

> - 2026-12-16 (owner decision, Chinmay, Step 99): **The 24-hour "assumed resolution" fact is back, with its source.** Step 97 removed it from README and PRD, on the strength of the wrong page (intercom.com's "Fin AI Agent outcomes", which does not have the sentence); Step 99 restored it from Fin's own pricing help page, https://fin.ai/help/en/articles/13975800: "If a customer disengages from the conversation for 24 hours after Fin's last answer, it is considered an assumed resolution." README "The problem" and PRD 1.3 quote it and link that page; the source label "Fin help: assumed resolution after 24 hours" is back; "$0.99 per resolution" is unchanged; the local case study says the same; no code, test or prompt changed (the billing page already said 24 hours).

### docs/HANDOFF.md, item 65, "Point 1" (one pointer added)

**Old line:**

>     - **Point 1 (wording):** README "The problem" and PRD 1.3 now say what Intercom's help page says: a customer who "exits the conversation without requesting further assistance" counts as an "assumed resolution"; no "24 hours". All four source links kept; the fin.ai link's label "assumed resolution after 24 hours" is now "Fin help: Fin pricing, outcomes" (same link). **Builder's finding:** that fin.ai page does say "If a customer disengages from the conversation for 24 hours after Fin's last answer, it is considered an assumed resolution"; the intercom.com page ("Fin AI Agent outcomes") does not. The new wording is true on both. **Still says 24 hours, not asked:** the billing page on the site (`lib/billing.ts`, pinned by `tests/billing.test.ts` and two e2e files).

**New line:**

>     - **Point 1 (wording):** README "The problem" and PRD 1.3 now say what Intercom's help page says: a customer who "exits the conversation without requesting further assistance" counts as an "assumed resolution"; no "24 hours" (**superseded by Step 99, 16 Dec: the 24-hour sentence from the fin.ai page is back in README and PRD, with a link; see DECISIONS**). All four source links kept; the fin.ai link's label "assumed resolution after 24 hours" is now "Fin help: Fin pricing, outcomes" (same link). **Builder's finding:** that fin.ai page does say "If a customer disengages from the conversation for 24 hours after Fin's last answer, it is considered an assumed resolution"; the intercom.com page ("Fin AI Agent outcomes") does not. The new wording is true on both. **Still says 24 hours, not asked:** the billing page on the site (`lib/billing.ts`, pinned by `tests/billing.test.ts` and two e2e files).

### private/CASE-STUDY-SITE.md (local only: this file is never committed or pushed)

**Old sentence part:**

> Intercom's Fin charges $0.99 per resolution and counts a customer who leaves without asking for more help as resolved, so a customer who gave up can be billed as a success.

**New sentence part:**

> Intercom's Fin charges $0.99 per resolution and counts a customer who goes quiet for 24 hours after Fin's last answer as an "assumed resolution" ([Fin's pricing help page](https://fin.ai/help/en/articles/13975800)), so a customer who gave up can be billed as a success.

The case study is 598 words by a plain word count (limit 600).

## Other places that describe Fin's rule (searched the whole repo)
- **Already right, not changed:** the Billing page (`lib/billing.ts`: "a chat counts as resolved after 24 hours of silence" and "doesn't ask for more help within 24 hours"), the two tests and two browser tests that pin it, `docs/manual-tests.md` (the 24-hour note), `docs/SPEC.md` and the How it works page (they say only "the rule Intercom's Fin uses"), README line 71 ("the opposite of an 'assumed resolution'").
- **History, left as written:** `docs/rounds/STEP-97.md` (the Step 97 instruction), and the Step 97 and Step 18b entries in `docs/DECISIONS.md` (they record what was decided then; the new Step 99 line says what replaced it).
- **HANDOFF** item 65 said "no 24 hours"; I added a pointer saying Step 99 supersedes it, so the next session is not misled.
- One thing I did not touch: the old source label "Fin help: assumed resolution after 24 hours" is back in README and PRD (Step 97 had changed it to the page's title).

## The pull request
`gh` is not installed on this Mac and I will not look for a token, so I could not open the pull request myself. One click opens it: <https://github.com/kashyap1551/first-line/pull/new/step-99-fin-24h>
