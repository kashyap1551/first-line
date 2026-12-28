# Step 131: three more people walk through it

28 December 2026. Built by the builder (an AI) from a plan written by the reviewer (an AI). The setting on in a test build, at 1280 and 390 wide. **The AI's replies are stand-ins written by the builder; no AI was called.** Judged from pictures by a fresh helper (an AI) that saw no code. These are not real users. Scale: 0 none, 1 cosmetic, 2 small, 3 big, 4 stops the person.

The people, all invented: Nadia (owns a hairdresser's: a price list and opening hours), Jonas (support lead, 18 help articles in German), Frank (owns a garden centre, sceptical: "what would this cost me a month?").

## Pass bars (written before the walk was judged)

| What | Bar |
|---|---|
| Problems rated 3 or 4 | Every one repaired, each with a test |
| Today's demo, setting off | No page shows or holds anything about own articles |
| Problems rated 3 or 4 | All four repaired, each with a test. **Met** |
| Today's demo, setting off | 8 steps at both widths. The one match for "your company" is a help-article title ("Branding invoices with your company logo"). **Met** |

## Found (worst first) and what was done

| Rating | Who | Finding | Done |
|---|---|---|---|
| 4 | Jonas | A German question gets "I can only answer in English for now": his customers can't be served | Not solved: FirstLine still answers in English only. Now said before anything is typed (above the text box and in the chat's header). German support is the owner's decision |
| 3 | Jonas | Nothing said "English only"; 18 German articles were taken without a word | "For now your articles and your customers' questions need to be in English." beside step 1; German text is noticed and said once, nothing is refused |
| 3 | Jonas | Unclear whether English questions can be answered from German articles | The same sentence: both need to be in English |
| 3 | Frank | No answer to "what would this cost me a month?" | On the visitor's own bill: two boxes (questions a month, share confirmed, filled with 500 and 50) and the result at the price above. Plain code; nothing is sent or stored |
| 2 | Jonas, Nadia | The visitor's team inbox promised a reply day that no ticket there shows | Those words left out of the visitor's inbox. The demo's tickets do show the day, so the demo keeps them |
| 2 | Jonas | On a phone, article titles broke and wrapped under the number | The title now wraps beside its number |

Rated 2 and not done: the cost question in the chat goes to the visitor's own practice inbox without saying so; "To pay so far" can read like a real charge; the privacy wording doesn't name the AI service on the page itself; "Intercom" and "Fin" are not explained; nothing says how real customers would reach this; How it works has no price and shows old failed test rows first; its table is cut off on a phone.

Rated 1: 12 cosmetic points (step numbers on a computer, "Invalid input", "open tickets have nobody yet" and others).

## Not checked

The helper did not open "More about your text" and saw no pictures of Insights, the customer view or the "Who has it" choices. After the repairs no fresh helper judged again; the builder looked at the new pictures itself.

## The walk itself

In Safari's engine the first run failed on every page with a blocked style. The same walk without taking pictures passed there, so the error came from the picture tool, not from the site. Pictures are from Chromium. They are in `private/walk2-1228/` (not in git).

## Checks

- Tests first: the new test file failed before the repairs.
- Deliberate break (German never noticed, the share ignored): named tests in `tests/walk-131.test.ts` failed; restored.
- Complete checks: 108 files, 3040 tests, exit 0. Complete browser tests: 659 passed, 1 skipped, exit 0.
