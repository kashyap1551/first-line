# Step 118: try to break it (night of 27 Dec 2026)

Part 3 of the night plan. Nothing in the product changes in this step. The findings are numbers 34 to 46 in [STEP-117-issues.md](STEP-117-issues.md).

**Who judged:** the builder (an AI). No real person. Answers from the AI were hand-written.

## Pass bars (written before the attempts)

1. Every attempt the plan names is made on the production build, or the report says why it does not apply.
2. For each: what the screen said, whether there is a next step, and whether anything typed was lost.
3. Every fault goes on the same list with how bad it is.

## Report

**Bars 1 to 3: met.** 31 attempts in Chromium; three were run a second time because the first script read the page before it had finished loading.

**Does not apply:** FirstLine takes no files, so "the wrong kind of file" and "an empty or damaged file" have nothing to meet. The nearest things were tried instead: a 30 MB request sent straight to the server, and a damaged saved record in the browser.

**13 faults** (two big, ten small, one cosmetic, and one left): the two big ones are a chat that waits for ever when no answer comes, and a lost connection reported as "the demo is busy, your question was passed to the team".

**Held up:** listed under the table in [STEP-117-issues.md](STEP-117-issues.md).

**Not tried:** Firefox and Safari for these attempts; a real slow or broken network (the faults were simulated in the browser).