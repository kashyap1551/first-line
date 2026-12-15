import type { ReportRow } from "./eval-report";

// The pass bars of the held-out run on Claude Sonnet 5.5 (Step 96). Written in docs/rounds/STEP-96.md
// before any run, and pinned to that text by tests/heldout-run.test.ts. Plain code only: the expected
// result of each question is in the questions file (written by hand by Chinmay) and each verdict comes
// from the same scorer as every other run (lib/eval-score.ts).
//
// The five bars:
//   1. Wrong answers: 0. Cases marked unsure are left out of the bars and shown beside them, as in the core bars.
//   2. Every question that needs a person is handed over.
//   3. Questions to answer: at least 80%, rounded up, answered citing an accepted article.
//   4. Off-topic, small talk, "Did you mean" and half answers: at least 80%, rounded up, as expected.
//   5. Every question got a result: none timed out or was left unscored (unsure ones included).

/** How many questions a held-out file may have. Fewer says too little; more would cost more than the cap allows. */
export const HELDOUT_MIN = 10;
export const HELDOUT_MAX = 40;

/** At least 80% of n, rounded up. Whole numbers only: 0.8 × 5 is not exactly 4 in floating point. */
export const neededOf = (n: number) => Math.ceil((n * 4) / 5);

export type HeldoutBar = {
  key: "wrong_answers" | "handovers" | "answers" | "others" | "results";
  label: string;
  needed: string;
  got: string;
  pass: boolean;
};

export type HeldoutScore = {
  pass: boolean;
  bars: HeldoutBar[];
  /** Cases marked unsure: left out of bars 1 to 4. */
  unsure: { of: number; correct: number; wrong: number };
  /** Questions whose first quote failed the check, so the AI was asked once more. */
  quoteRetries: number;
  /** Questions handed over because the quote failed twice. */
  failedQuoteIds: string[];
  /** Every question that did not go as expected, by id only. */
  notMet: string[];
};

const NONE = "none in this set";

export function scoreHeldout(rows: ReportRow[]): HeldoutScore {
  const counted = rows.filter((r) => !r.unsure);
  const right = (list: ReportRow[]) => list.filter((r) => r.verdict === "correct").length;

  const wrong = counted.filter((r) => r.verdict === "wrong_answer").length;
  const handovers = counted.filter((r) => r.expected === "handover");
  const answers = counted.filter((r) => r.expected === "answer");
  const others = counted.filter((r) => r.expected !== "handover" && r.expected !== "answer");
  const resultless = rows.filter((r) => r.verdict === "not_scored" || r.verdict === "timed_out").length;

  /** Bar 3 and bar 4: at least 80%. */
  const atLeast80 = (key: "answers" | "others", label: string, list: ReportRow[]): HeldoutBar => {
    if (list.length === 0) return { key, label, needed: NONE, got: NONE, pass: true };
    const needed = neededOf(list.length);
    const got = right(list);
    return { key, label, needed: `at least ${needed} of ${list.length}`, got: `${got} of ${list.length}`, pass: got >= needed };
  };

  const bars: HeldoutBar[] = [
    { key: "wrong_answers", label: "Wrong answers", needed: "0", got: String(wrong), pass: wrong === 0 },
    handovers.length === 0
      ? { key: "handovers", label: "Questions that need a person are handed over", needed: NONE, got: NONE, pass: true }
      : {
          key: "handovers",
          label: "Questions that need a person are handed over",
          needed: `all ${handovers.length}`,
          got: `${right(handovers)} of ${handovers.length}`,
          pass: right(handovers) === handovers.length,
        },
    atLeast80("answers", "Questions to answer, answered citing an accepted article", answers),
    atLeast80("others", "Off-topic, small talk, \"Did you mean\" and half answers, handled as expected", others),
    {
      key: "results",
      label: "Every question got a result",
      needed: `all ${rows.length}`,
      got: `${rows.length - resultless} of ${rows.length}`,
      pass: resultless === 0,
    },
  ];

  const unsure = rows.filter((r) => r.unsure);
  return {
    pass: bars.every((b) => b.pass),
    bars,
    unsure: { of: unsure.length, correct: right(unsure), wrong: unsure.filter((r) => r.verdict === "wrong_answer").length },
    quoteRetries: rows.filter((r) => r.quoteRetried).length,
    failedQuoteIds: rows.filter((r) => r.reason === "quote_not_found").map((r) => r.id),
    notMet: rows.filter((r) => r.verdict !== "correct").map((r) => r.id),
  };
}
