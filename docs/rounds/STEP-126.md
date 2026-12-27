# Step 126: three invented people walk through "your own articles"

Night of 27 to 28 December. The setting on in a test build, at 1280 and 390 wide, Chromium. **The AI's replies were stand-ins written by the builder; no AI was called.** Judged from pictures by two fresh helpers (AI) who saw no code. They are not real users. Scale: 0 none, 1 cosmetic, 2 small, 3 big, 4 stops the person.

The people: Mara (owner of an online tea shop, one long page of questions and answers), Tomas (support lead, 15 Markdown files), Pat (pastes rubbish and picks wrong files).

**No problem was rated 4. Three kinds were rated 3, all repaired:**

| Found | Repair | Test |
|---|---|---|
| A copied page's menu line became article A01 | A menu or footer line at the very top or bottom of a text is left out, and named | `tests/own-articles-text` |
| A very long text went in with a hole: parts 1 to 9 and 16 | Once a part doesn't fit, the parts after it stay out too, said in one line | `tests/own-articles-text` |
| "Unverified" read as "this may be wrong" | On this page: "Waiting for your Yes or No" | `e2e/own` |

**Also repaired (rated 2 or less):** "Nothing was added" now looks different from a success and offers no "Ask your questions"; "Remove everything" says it happened and empties the paste box (the box kept its text: found while reading the report); the privacy sentence names the AI services; a character count no longer breaks across two lines.

**Left open (rated 2 or less):**
- The privacy text is long and pushes the paste box down on a phone.
- Removing one article means opening it first.
- No way back from an opened article to the answer on a phone; the quoted sentence is not marked in it.
- No link from the chat to the bill.
- Keyboard mashing is accepted as an article.
- "Clear this chat" and "Remove everything" reset the count of 20 questions a day. The demo's "Clear this chat" does the same.
- The menu's "Team inbox" and "Billing" show the demo company's, not the visitor's, which sit further down this page.
- The empty bill has a line reading "(–)", as the demo's billing page would with no chats.

## Checks on the final code

Complete checks: 2,970 tests, exit 0. Complete browser tests: 633 passed, 1 skipped, exit 0.
