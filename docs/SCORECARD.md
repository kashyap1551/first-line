# Scorecard (night of 27 Dec 2026)

The bars are the night plan's. **Before** is `origin/main` at `0bb4dea` (Step 115), **after** is the branch `overnight-1227`. Both are measured on the production build (`next start`, port 3917, behind the browser tests' own https server), in Chromium, on one Mac that was also running four other projects' work. No AI was asked. Who judged: the builder, an AI. No real person.

| What | Bar | Before | After |
|---|---|---|---|
| Problems that are big or stop a person (3 and 4) after the walks | 0 | counted in [STEP-117-issues](rounds/STEP-117-issues.md) |**Not met: 4 open** (1 rated 4, 3 rated 3) after all eight were walked on the final code: no lock or emergency route for a taken-over account; its safety steps don't help if the email was changed; asking again gives nothing new; no customer identity. [STEP-122](rounds/STEP-122.md) |
| Accessibility scan (axe), every page and state, light and dark, 1280 and 390 | 0 findings | **0** (56 page scans, filled states included) |**0**, now with the guided try and filled states |
| Keyboard alone, focus visible and not hidden | all yes | yes: every stop shows a focus ring and is in view |yes: every stop shows a focus ring and is in view |
| Reading order = order on screen | yes | **no**: on a phone the chat is drawn first but the keyboard and a screen reader reach it after all 25 help articles |**yes on a phone**: the chat is drawn and read first. **On a computer** the chat, on the right, is read before the articles on the left: on purpose, and the only place the two orders differ |
| Text at 200% | nothing sticks out | **no**: on a 390 phone `/demo` scrolls sideways by 33 px, the bill by 21 px, privacy by 13 px |nothing sticks out |
| Buttons at least 24 px, main ones 44 px on a phone | all yes | **no**: "Clear this chat" and source links are 16 px high, one fold-out heading 20 px; Send, Yes, No, Mark done are under 44 px |yes: nothing under the sizes |
| Less motion when asked for | yes | yes: no animation runs with reduced motion |yes |
| Widths 320, 390, 768, 1280, 1920 | nothing sticks out or overlaps, no large empty hole | nothing sticks out; **large empty fields** above and below the inside home page on a computer |nothing sticks out or overlaps. **Not changed:** the inside home page keeps its centred layout, with empty space above and below on a computer |
| Largest content visible, slow phone | at most 2.5 s | 1.46 to 1.55 s on six pages; **chat 2.69 s** |1.49 to 1.53 s on all seven pages measured. **Not met in one case:** a saved chat ending in a long reply shows it after **2.69 s**, as before tonight |
| Layout jumps, slow phone | at most 0.1 | **bill 0.948**, **chat 0.153**; inbox 0.092, others under 0.01 |0.011 or less on all seven |
| Slowest reaction to a press, slow phone | at most 200 ms | 40 ms or less |24 ms or less |
| Errors or warnings in the console | 0 | none on any page of the site; the 404 page itself logs the browser's own "404" line |none on any walk; the 404 page logs the browser's own "404" line |
| A clear sentence and next step for: empty, loading, slow, failed, offline, too much, not found | all | see [STEP-117-issues](rounds/STEP-117-issues.md) |yes, each with a browser test |
| Headers: content policy, no framing, no sniffing, referrer | yes, each tested | yes, tested |yes, tested |
| Limits on size and number of requests | yes, tested | partly: question 500 characters and daily AI caps are tested; the request body itself has no limit and nothing limits how often the route is called (owner's decision of 30 Nov) |yes, tested: 500 characters, 20,000 bytes, 300 requests a minute, daily AI caps |
| No key in the browser's files | yes, tested | yes (26 files searched by hand); **no test** |yes, **now tested** |
| Text from strangers never shown as HTML | yes, tested | yes (no raw HTML anywhere in the code); **no test** |yes, **now tested** |
| Title and description of every page | all | yes |yes |
| Picture for a shared link | yes | **none** |**yes** |
| Icon | the product's own | **the framework's default icon** |**its own** |
| Useful 404 page | yes | yes |yes |
| Privacy page = what really leaves the device | the same | see the walks in [STEP-117-issues](rounds/STEP-117-issues.md) |the same: the walks saw requests to the test server only; a question and the last 2 turns are what is sent |
| Statements on the site and in the README without a source | 0 | **1**: README, "Support tools are moving from per seat to per result [V]" has no link |**0 found**: that sentence was reworded, and the README's forum and press claims got their links. Checked by the builder reading, not by a tool |

**About the speed numbers:** the limits are Google's limits for "good". These are one computer's numbers, not real visitors': a 390 px screen, processor slowed 4 times, slow 4G (562 ms delay, 1.4 Mbit/s down), cold cache, the middle one of 5 tries. "Slowest reaction" is the longest of the presses the script made, not a field measurement.
