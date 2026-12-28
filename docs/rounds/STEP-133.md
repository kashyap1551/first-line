# Step 133: what a sceptic still stumbles over

28 December 2026. Built by the builder (an AI). The part was chosen by the reviewer (an AI), not by the owner. New words are the builder's draft; the owner has read none of them. Nothing is on the live site and no AI was called.

## a) "Intercom" and "Fin"

Said in half a sentence where each page first names them: the front door ("Fin, Intercom's AI support agent"; a longer form pushed the code button off a phone's first screen, which a browser test caught), the two bills ("the rule of Fin, Intercom's AI support agent"), the billing page's note, "How it works" and the README.

Every number about them, read again on 28 December 2026 by a helper (an AI) on the companies' own public pages:

| What we say | Source, read today | Still true? |
|---|---|---|
| $0.99 per resolution, now called an "outcome" | [fin.ai/pricing](https://fin.ai/pricing), [Fin pricing help](https://fin.ai/help/en/articles/13975800-fin-pricing-outcomes), [Intercom help](https://www.intercom.com/help/en/articles/8205718-fin-ai-agent-outcomes) | Yes |
| Counted as resolved if no more help is asked for within 48 hours of Fin's first answer | both help pages | Yes |
| (not said before) **At least $49 a month, which includes 50 outcomes** | pricing page and pricing help | Added to the README |
| "exits the conversation without requesting further assistance", "assumed resolution" | Intercom help page | Yes |
| "Buyers have raised this on Intercom's own community forum" | [the post](https://community.intercom.com/fin-product-feedback-member-group-49/fin-s-flawed-resolution-assumption-10516), 27 May 2025 | **Overstated.** One user of Fin complains, about a resolution assumed after a teammate replied. The README now says that and no more |
| Trade press made the same point | [destinationCRM](https://www.destinationcrm.com/Articles/ReadArticle.aspx?ArticleID=176567), 14 Sep 2026 | Yes: a confirmed and a silent customer are billed the same |

The company is still called Intercom; Fin is the product. The cost table in `lib/cost-model.ts` uses $0.99 and not the monthly minimum, which changes nothing at 1,000 conversations.

## b) The table that was cut off on a phone

"How it works", the test results. Below 768 pixels each test is now a small card: name, PASS or FAIL, then each value with its column's name. On a computer it is the same table as before. A browser test checks that nothing sticks out and that every value is named; it failed before the change (the old table scrolled sideways).

## c) The first ten seconds, on a phone

A stranger, on the live demo's page in a test build. **The AI's replies are stand-ins written by the builder.** Judged by the builder from pictures (`private/walk3-1228/`), not by a fresh helper.

| Typed | What comes back | Judged |
|---|---|---|
| "Hi" | Code: "I'm here to help with Tallyfox. What would you like to know?" | Fine |
| "What's the weather like today?" | Stand-in for the AI calling it off-topic: "I can only help with questions about Tallyfox. Want me to pass this to the team?" | Fine. Offering a weather question to the team is odd, but it is the approved sentence |
| "Can I pay with PayPal?" | A real reply saved from a test run: answer, quote, source, Yes and No | Fine |
| "This is so useless!!" | Before: **sent to the AI**. Now code: "I'm sorry, that's frustrating. Tell me what went wrong, or type "human" and a person will take it." | **Repaired** |
| "I've asked twice now and you people do nothing" | Stand-in for the AI handing over: the team line, reference and day | The words are fine; no apology comes first |

**Repaired:** only eight exact angry phrases got the kind reply. "you're not helping", "that doesn't help", "this sucks", "I'm really angry" and others went to the AI, which may call them off-topic. About thirty more phrases are answered by code now, also with "so", "really" or "at all" in them. A hard rule still comes first ("useless, I want a human" goes to a person), and anger with a real question in it still goes to the AI.

**What can't be known without the real AI:** whether it calls the weather question off-topic; what it does with anger in words that are not on the list (it could call it off-topic and say "I can only help with questions about Tallyfox", which would be a bad reply); whether it hands over "I've asked twice". A test with the real AI would need about ten angry messages; it costs money and was not run.

## Checks

- Tests first: `tests/first-ten-seconds.test.ts` and the new words failed before the change (27 failures).
- One older test found its table cells by exact markup. The cells now carry a role, so that the phone layout stays a table for screen readers; the pattern was loosened, and the hand-counted numbers (13 PASS, 3 FAIL) are unchanged.
- README pictures retaken.
- Also fixed here: the browser test that made Step 132 red on GitHub, and the same untrue phrase in the own-articles chat's "do you store this?" reply (test first).
- Complete checks: 110 files, 3104 tests, exit 0. Complete browser tests: 661 passed, 1 skipped, exit 0.
- Deliberate break (done after the commit, the same evening): without the handling of "so", "really" and the like, named tests in `tests/first-ten-seconds.test.ts` failed; restored.
