# Step 116: where we stand (night of 27 Dec 2026)

Part 1 of the night plan. Nothing in the product changes in this step.

## Pass bars (written before measuring)

1. The starting point is `origin/main` at `0bb4dea`, on the new branch `overnight-1227`.
2. The complete checks (`npm run check`) and browser tests (`npm run e2e`) are run on it and their results written down as they came.
3. `docs/SCORECARD.md` has one line for each bar of the plan, with the number measured before.
4. Numbers come from the production build on port 3917 behind the browser tests' own server, not the development server.
5. Speed: processor slowed 4 times, slow 4G, a 390 pixel wide screen, the middle one of 5 tries.
6. No AI is asked and no key or `.env` file is opened.

## Report

- **Checks before any change.** `npm run check` ended with exit code 1: one test in `tests/step93-runner.test.ts` ran into its 5 second limit while the Mac's load was over 30. The plan says to run it once more alone: at a load of 31 three tests of that file timed out; at a load of 4 all 26 passed in 3.6 seconds. Lint, type check and build had not run, because the tests failed first; the browser tests build the same code.
- `npm run e2e`: **496 passed**, exit code 0.
- The numbers are in [SCORECARD.md](../SCORECARD.md), left half.
- What was already wrong before this night: the bill jumps while loading (0.948), the chat is over both speed limits, three phone pages scroll sideways at 200% text, the chat comes last for a keyboard on a phone, a shared link has no picture, and the icon is the framework's.
