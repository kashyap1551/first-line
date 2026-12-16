# Morning notes (draft, rewritten at the end of the night)

## Step 100: the held-out run
- See what it would do and the most it could cost (free, sends nothing): `npm run heldout`
- The real run (paid, about $0.5 for 100 or so questions): `npm run heldout -- --go`
- It reads `~/firstline-heldout/heldout-v3.json`, prints totals only, and stops at $1.00 unless you pass `--max-usd 2`.

## Step 101: what the AI costs
- `npm run cost-model` prints it (free). The table is in docs/overnight/step-101-cost-model.md: about half a cent a question, about 2 cents per confirmed resolution. AI cost only; the confirm rate is an assumption.
