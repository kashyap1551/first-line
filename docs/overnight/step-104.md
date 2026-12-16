# STEP-104: quality sweep (16 Dec 2026, overnight branch `overnight-1216`)

Written for Chinmay. Written **before** any run or change of the step. The report is at the end.

## What the owner asked for
Run every suite 3 times, fix flaky tests by their cause, axe scan every page at phone and desktop. (A flaky test is one that sometimes fails although nothing is wrong. axe is an automatic accessibility checker.)

## The suites
1. Unit tests (`npm test`)
2. Style check (`npm run lint`)
3. Type check (`npm run typecheck`)
4. Build (`npm run build`)
5. Browser tests (`npm run e2e`: Chrome's engine and Safari's engine; no AI calls)

## What is already known
From this week's runs on this Mac, before tonight:
- `every page behind the code, empty` and `axe finds nothing on any page in a … browser` have hit the 30-second limit several times while other programs were working. Each of them loads and scans 8 pages inside one 30-second limit.
- `a customer reaches the daily limit…` failed once with "The network connection was lost".
- `the pages a visitor without the code can reach` failed once with a 500 on `/impressum`.
- On 16 Dec the whole browser suite only passed in one go with the time limit raised to 120 seconds on the command line.

## Order of work
1. Run all five suites 3 times on the code as it is. Write down every failure.
2. For each flaky test, find the cause. Where the cause can be forced, write a test that fails because of it, before the fix.
3. Fix.
4. Run all five suites 3 more times.

## Pass bars
1. All five suites are run 3 times before any fix, and the results are in the report as they came, failures included.
2. Every flaky failure, tonight's and the known ones above, has a named cause, or the report says plainly that the cause was not found.
3. Fixes are at the cause. **No** retries added, **no** time limit raised, **no** test deleted or skipped, **no** assertion made weaker.
4. **Every page** of the site is axe-scanned **at phone width (390) and desktop width (1280)**, in light and dark, in both browser engines, with no moderate, serious or critical finding. A test fails if somebody adds a page and does not add it to the scan.
5. **After the fixes, all five suites pass 3 times in a row**, the browser tests with their normal 30-second limit.
6. `npm run check` and `npm run scan` green at the end.

## Report (written after the work)

**In short:** there were three reasons why tests sometimes failed. All three are fixed, none of them was a bug in the site, and everything now passes three times in a row. Every page passes the accessibility scan on phone and desktop.

### Run 1 to 3, before any fix

| | Unit tests | Style | Types | Build | Browser tests |
|---|---|---|---|---|---|
| Round 1 | 2,212 passed | pass | pass | pass | 233 passed, **1 failed** |
| Round 2 | 2,212 passed | pass | pass | pass | 234 passed |
| Round 3 | 2,212 passed | pass | pass | pass | 234 passed |

### The three causes

| Test that failed | Cause | How I know | Fix |
|---|---|---|---|
| A keyboard user scrolls a long chat (failed in round 1) | The test pressed End while Chrome was still finishing its scroll animation from Home. A key pressed in that moment does nothing | I did it 100 times each way: pressed at once, **50 of 100** did nothing; pressed after the scroll had stopped, **0 of 100** | The test waits until the scroll has stopped (`e2e/widget.e2e.ts`). The chat itself is fine |
| A customer reaches the daily limit: "The network connection was lost" (16 Dec, 01:27) | The small web server that only the browser tests use. It hung up on a browser after 6 idle seconds, and it reused connections that the site hangs up after 5. A request sent at that moment is lost | Two new unit tests reproduce both halves. Both failed before the fix and pass after it (`e2e/front-door.test.ts`) | Two settings in `e2e/https-server.mjs`. The live site never runs this file |
| The accessibility scans of all pages (timed out several times this week) | Each of these tests loaded and scanned 8 pages inside **one** 30-second limit: 9 to 12 seconds on a good run, over 30 when the Mac was busy | The failure logs from 15 and 16 Dec, and the measured times. It did not happen in the three runs above, so this one is reasoned from logs, not forced | One test per page, each with its own 30 seconds. Same pages, same checks. That is why the browser tests now count 350 instead of 234 |

The fourth one on my list, a 500 on `/impressum`, happened on 15 Dec at 18:07, three hours before that evening's fix for exactly this (Step 95, point 4). It has not been seen since. Nothing to do.

### Run 1 to 3, after the fixes

| | Unit tests | Style | Types | Build | Browser tests |
|---|---|---|---|---|---|
| Round 1 | 2,217 passed | pass | pass | pass | **350 passed** |
| Round 2 | 2,217 passed | pass | pass | pass | **350 passed** |
| Round 3 | 2,217 passed | pass | pass | pass | **350 passed** |

The Mac was busy with other work throughout (load 14 to 23), which is when the old tests used to fail.

### The accessibility scan

| What was scanned | Desktop (1280) | Phone (390) |
|---|---|---|
| All 9 pages: home, access, demo, team inbox, billing, insights, how it works, impressum, privacy | no findings | no findings |
| The code page, also after a wrong code; "Page not found" | no findings | no findings |
| With data in them: a full chat, the inbox open and done, billing with a wrong price, a note on insights | no findings | no findings |

Each in light and dark, in Chrome's engine and in Safari's. "No findings" means nothing rated moderate, serious or critical. It is an automatic scan; nobody listened to the site with a screen reader.

### Pass bars

| # | Bar | Result |
|---|---|---|
| 1 | All suites 3 times before any fix, reported as they came | Pass |
| 2 | Every flaky failure has a named cause | Pass, with one said plainly: the timeout cause is reasoned from logs and times, I did not force it |
| 3 | No retries, no longer time limits, no test deleted or skipped, no assertion weaker | Pass |
| 4 | Every page scanned at phone and desktop; a new page can't be forgotten | Pass: `e2e/every-page-is-scanned.test.ts`. I added a fake page to check: the test failed and named it |
| 5 | After the fixes, all suites 3 times in a row, normal time limit | Pass |
| 6 | `npm run check` and `npm run scan` green | Pass |
