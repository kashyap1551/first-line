# Morning notes (draft, rewritten at the end of the night)

## Step 100: the held-out run
- See what it would do and the most it could cost (free, sends nothing): `npm run heldout`
- The real run (paid, about $0.5 for 100 or so questions): `npm run heldout -- --go`
- It reads `~/firstline-heldout/heldout-v3.json`, prints totals only, and stops at $1.00 unless you pass `--max-usd 2`.
