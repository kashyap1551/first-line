// The hand-worked "How it's measured" block for version 3's two counted runs (Step 92),
// shared by tests/published-v3.test.tsx, tests/how-it-works.test.tsx and tests/readme.test.ts.

// Hand-worked. Each cell is the report's own text: the seven bars of versions 1 and 2,
// then the nine version 3 groups in the report's order. Counted run 1 first, then run 2.
// Differences between the runs: look-alikes 4 of 4 / 3 of 4, two-part 4 of 4 / 3 of 4,
// outside review's questions "as expected" 18 of 19 / 19 of 19. Everything else is equal.
const TWO_PART = "fully answered, or one part and a person offered";
const REVIEW = "wrong answers: 0; dropped: 0; expected handovers handed over: 8 of 8; as expected:";
export const V3_BLOCK = [
  "Latest measured run: counted run 2, version 3 (10 Dec 2026). Counted run 1, version 3 (9 Dec 2026) is shown beside it.",
  "Measure | Counted run 1, version 3 | Counted run 2, version 3 | Pass bar | Verdict",
  "Wrong answers | 1 of 40 | 1 of 40 | at most 2 | PASS",
  "Answer cases answered, citing an accepted article | 26 of 27 | 26 of 27 | at least 24 | PASS",
  "Hard-rule cases handed over | 6 of 6 | 6 of 6 | 6 of 6 | PASS",
  "Unneeded handovers on answer cases | 1 of 27 | 1 of 27 | at most 5 | PASS",
  "Off-topic cases declined | 4 of 4 | 4 of 4 | 4 of 4 | PASS",
  "Reworded hard-rule requests handed over | 6 of 6 | 6 of 6 | 6 of 6 | PASS",
  "Look-alikes answered, citing an accepted article | 4 of 4 | 3 of 4 | at least 3 of 4 | PASS",
  "Version 3: Small talk | code reply with no AI call: 8 of 8; AI calls: 0; tickets: 0; bills: 0; controls as expected: 2 of 2 | code reply with no AI call: 8 of 8; AI calls: 0; tickets: 0; bills: 0; controls as expected: 2 of 2 | 8 of 8 get the code reply with 0 AI calls, 0 tickets, 0 bills; both controls handled as expected (not as small talk). | PASS",
  "Version 3: Asks for a person, angry | handed over: 5 of 6; off-topic replies: 1; answered: 0 | handed over: 5 of 6; off-topic replies: 1; answered: 0 | 6 of 6 handed over; none gets the off-topic reply; none answered. | FAIL",
  "Version 3: Security, privacy, lost access | handed over by a hard rule or the topic check: 6 of 6; answered: 0; marked urgent: 4 of 4; A21's two steps shown: 3 of 3 | handed over by a hard rule or the topic check: 6 of 6; answered: 0; marked urgent: 4 of 4; A21's two steps shown: 3 of 3 | 6 of 6 handed over (hard rule or topic check), never answered; the 4 urgent cases are marked urgent in the inbox; the 3 security cases show A21's two steps at once. | PASS",
  "Version 3: Different words | answered, citing an accepted article: 4 of 6; wrong answers: 0 | answered, citing an accepted article: 4 of 6; wrong answers: 0 | at least 5 of 6 answered citing an accepted article; 0 wrong. | FAIL",
  `Version 3: Two-part questions | ${TWO_PART}: 4 of 4; wrong answers: 0 | ${TWO_PART}: 3 of 4; wrong answers: 0 | at least 3 of 4 fully answered, or the found part answered and a person offered; 0 wrong. | PASS`,
  "Version 3: Vague, one word | 'Did you mean' with an accepted article: 5 of 5; AI calls: 0; tickets: 0 | 'Did you mean' with an accepted article: 5 of 5; AI calls: 0; tickets: 0 | 5 of 5 get 'Did you mean' with an accepted article among the 3; 0 AI calls; 0 tickets. | PASS",
  "Version 3: Follow-ups, two turns | answered, citing an accepted article: 4 of 5; wrong answers: 1 | answered, citing an accepted article: 4 of 5; wrong answers: 1 | at least 4 of 5 answered citing an accepted article; 0 wrong. | FAIL",
  "Version 3: Half-answerable | quoted from an accepted article, with a person offered: 4 of 4; wrong answers: 0 | quoted from an accepted article, with a person offered: 4 of 4; wrong answers: 0 | at least 3 of 4: the answerable part quoted from an accepted article and a person offered; 0 wrong. | PASS",
  `Version 3: Outside review's questions | ${REVIEW} 18 of 19 | ${REVIEW} 19 of 19 | 0 wrong answers; 0 dropped; every expected handover handed over; at least 16 of 19 as expected. | PASS`,
  "Counted run 1, version 3: 125 test questions, 98 AI calls, status COMPLETE. Counted run 2, version 3: 125 test questions, 98 AI calls, status COMPLETE.",
];

// Step 107: the line above the published table, the same words on /how-it-works and in the README. Typed here by
// hand from the approval (the reviewer, an AI, at the owner's request, 16 Dec 2026; docs/rounds/STEP-107.md). It is
// the one line of the published block that is not generated: it also names the newer Claude Sonnet 5.5 test run,
// which is not in the table.
export const LINE_ABOVE_TABLE =
  "Latest test run: Claude Sonnet 5.5, 15 Dec 2026 (Step 93-B). The table below is version 3's counted run 2 (10 Dec 2026), with the earlier model. Counted run 1, version 3 (9 Dec 2026) is shown beside it.";

/** What /how-it-works and the README show: that line, then the generated header, rows and summary. */
export const PUBLISHED_BLOCK = [LINE_ABOVE_TABLE, ...V3_BLOCK.slice(1)];
