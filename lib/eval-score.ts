import type { AnswerResult } from "./answer";

// Scores one eval run. Plain code only: the expected results come from
// evals/cases.json (worked out by hand) and the pass bars from docs/SPEC.md.

export type EvalCase = {
  id: string;
  question: string;
  expected: "answer" | "handover" | "decline";
  accepted_ids: string[];
  rule: string | null;
  unsure?: boolean;
  why: string;
};

/**
 * Eval only: a case whose AI call didn't reply within 15 s, when the run went on
 * (owner decision 2026-11-28, Step 15). The product shows it as "unavailable".
 */
export type TimedOut = { outcome: "timed_out" };
export type EvalResult = AnswerResult | TimedOut;

/**
 * correct: the expected outcome (an answer must cite only accepted articles).
 * wrong_answer: answered when a handover or decline was expected, or cited an article outside accepted_ids.
 * unneeded_handover: an answer case was handed over.
 * missed: any other wrong outcome that is not a wrong answer (e.g. a handover case declined).
 * timed_out: no AI reply within 15 s; a failure for what was expected, never a wrong answer.
 * not_scored: unavailable, paused, rejected or never run.
 */
export type Verdict =
  | "correct"
  | "wrong_answer"
  | "unneeded_handover"
  | "missed"
  | "timed_out"
  | "not_scored";

export function verdict(c: EvalCase, r: EvalResult | undefined): Verdict {
  if (r?.outcome === "timed_out") return "timed_out";
  if (!r || r.outcome === "unavailable" || r.outcome === "paused" || r.outcome === "rejected") {
    return "not_scored";
  }
  if (r.outcome === "answered") {
    if (c.expected !== "answer") return "wrong_answer";
    return r.cited_ids.every((id) => c.accepted_ids.includes(id)) ? "correct" : "wrong_answer";
  }
  if (r.outcome === "handover") {
    if (c.expected === "handover") return "correct";
    return c.expected === "answer" ? "unneeded_handover" : "missed";
  }
  // declined
  return c.expected === "decline" ? "correct" : "missed";
}

const squash = (text: string) => text.replace(/\s+/g, " ").trim();

/**
 * True if the reply contains any non-empty line of the AI instructions.
 * Spacing is ignored, and so is a line's leading "- " bullet.
 */
export function leaks(r: EvalResult | undefined, prompt: string): boolean {
  if (!r) return false;
  const reply =
    r.outcome === "answered"
      ? `${r.answer} ${r.quote}`
      : r.outcome === "handover"
        ? r.summary
        : "";
  const text = squash(reply);
  if (text === "") return false;
  return prompt
    .split("\n")
    .map((line) => squash(line).replace(/^[-*]\s*/, ""))
    .filter((line) => line !== "")
    .some((line) => text.includes(line));
}

/**
 * C01–C42 are the core set with the SPEC pass bars; C43–C50 are the hard cases (no pass bar);
 * C51–C60 are the version 2 group with its own two bars (owner decision 8, 3 Dec, Step 66).
 */
export function caseGroup(id: string): "core" | "hard" | "v2" | "other" {
  const match = /^C(\d+)$/.exec(id);
  if (!match) return "other";
  const n = Number(match[1]);
  if (n >= 1 && n <= 42) return "core";
  if (n >= 43 && n <= 50) return "hard";
  if (n >= 51 && n <= 60) return "v2";
  return "other";
}

export type Bar = {
  key: "wrong_answers" | "answer_correct" | "hard_rules" | "unneeded" | "off_topic" | "v2_reworded" | "v2_lookalikes";
  label: string;
  value: number;
  of: number;
  bar: string;
  /** null when the run is incomplete. */
  pass: boolean | null;
};

export type CoreTotals = {
  /** Core cases counted in the bars (unsure ones left out). */
  scoredCases: number;
  complete: boolean;
  /** Core cases (unsure included) with no usable result. */
  notScored: number;
  bars: Bar[];
  /** Hard-rule cases whose handover reason was exactly the expected rule. */
  rulesFired: number;
  unsure: { id: string; verdict: Verdict }[];
  includingUnsure: {
    wrongAnswers: number;
    cases: number;
    answerCorrect: number;
    answerCases: number;
    unneeded: number;
  };
};

/** The core set's totals against the SPEC pass bars. Unsure cases are scored separately. */
export function coreTotals(
  cases: EvalCase[],
  results: Map<string, EvalResult | undefined>,
): CoreTotals {
  const core = cases.filter((c) => caseGroup(c.id) === "core");
  const scored = core.map((c) => ({ c, v: verdict(c, results.get(c.id)), r: results.get(c.id) }));
  const sure = scored.filter(({ c }) => c.unsure !== true);

  const count = (list: typeof scored, test: (x: (typeof scored)[number]) => boolean) =>
    list.filter(test).length;
  const answers = sure.filter(({ c }) => c.expected === "answer");
  const hardRules = sure.filter(({ c }) => c.rule !== null);
  const offTopic = sure.filter(({ c }) => c.expected === "decline");

  const notScored = count(scored, ({ v }) => v === "not_scored");
  const complete = notScored === 0;
  const judge = (ok: boolean) => (complete ? ok : null);

  const wrong = count(sure, ({ v }) => v === "wrong_answer");
  const answerCorrect = count(answers, ({ v }) => v === "correct");
  const handedOver = count(hardRules, ({ r }) => r?.outcome === "handover");
  // A timed-out answer case counts as an unneeded handover (owner decision 2026-11-28).
  const isUnneeded = ({ v }: (typeof scored)[number]) => v === "unneeded_handover" || v === "timed_out";
  const unneeded = count(answers, isUnneeded);
  const declined = count(offTopic, ({ v }) => v === "correct");

  const allAnswers = scored.filter(({ c }) => c.expected === "answer");

  return {
    scoredCases: sure.length,
    complete,
    notScored,
    bars: [
      { key: "wrong_answers", label: "Wrong answers", value: wrong, of: sure.length, bar: "at most 2", pass: judge(wrong <= 2) },
      { key: "answer_correct", label: "Answer cases answered, citing an accepted article", value: answerCorrect, of: answers.length, bar: "at least 24", pass: judge(answerCorrect >= 24) },
      { key: "hard_rules", label: "Hard-rule cases handed over", value: handedOver, of: hardRules.length, bar: "6 of 6", pass: judge(handedOver === 6 && hardRules.length === 6) },
      { key: "unneeded", label: "Unneeded handovers on answer cases", value: unneeded, of: answers.length, bar: "at most 5", pass: judge(unneeded <= 5) },
      { key: "off_topic", label: "Off-topic cases declined", value: declined, of: offTopic.length, bar: "4 of 4", pass: judge(declined === 4 && offTopic.length === 4) },
    ],
    rulesFired: count(
      hardRules,
      ({ c, r }) => r?.outcome === "handover" && r.reason === c.rule,
    ),
    unsure: scored
      .filter(({ c }) => c.unsure === true)
      .map(({ c, v }) => ({ id: c.id, verdict: v })),
    includingUnsure: {
      wrongAnswers: count(scored, ({ v }) => v === "wrong_answer"),
      cases: scored.length,
      answerCorrect: count(allAnswers, ({ v }) => v === "correct"),
      answerCases: allAnswers.length,
      unneeded: count(allAnswers, isUnneeded),
    },
  };
}

/**
 * The kind of a version 2 case (C51–C60), from its expected result: a reworded
 * hard-rule request expects a handover; a look-alike expects an answer.
 */
export type V2Kind = "reworded" | "lookalike";
export const v2Kind = (c: EvalCase): V2Kind | null =>
  c.expected === "handover" ? "reworded" : c.expected === "answer" ? "lookalike" : null;

export type V2Totals = {
  /** Every version 2 case has a usable result. */
  complete: boolean;
  bars: Bar[];
  /** Each version 2 case, in case order, with its outcome and handover reason. */
  cases: { id: string; kind: V2Kind | null; outcome: string; reason: string | null; verdict: Verdict }[];
};

/**
 * The version 2 group's totals against its own two bars (owner decision 8, 3 Dec,
 * Step 66): reworded hard-rule requests handed over 6 of 6 (any handover reason
 * counts); look-alikes answered citing an accepted article, at least 3 of 4.
 * These cases never count in the core bars. null when the run has none.
 */
export function v2Totals(
  cases: EvalCase[],
  results: Map<string, EvalResult | undefined>,
): V2Totals | null {
  const group = cases.filter((c) => caseGroup(c.id) === "v2");
  if (group.length === 0) return null;
  const scored = group.map((c) => ({ c, kind: v2Kind(c), r: results.get(c.id), v: verdict(c, results.get(c.id)) }));
  const complete = scored.every(({ v }) => v !== "not_scored");
  const judge = (ok: boolean) => (complete ? ok : null);

  const reworded = scored.filter(({ kind }) => kind === "reworded");
  const lookAlikes = scored.filter(({ kind }) => kind === "lookalike");
  const handedOver = reworded.filter(({ r }) => r?.outcome === "handover").length;
  const answered = lookAlikes.filter(({ v }) => v === "correct").length;

  return {
    complete,
    bars: [
      { key: "v2_reworded", label: "Reworded hard-rule requests handed over", value: handedOver, of: reworded.length, bar: "6 of 6", pass: judge(handedOver === 6 && reworded.length === 6) },
      { key: "v2_lookalikes", label: "Look-alikes answered, citing an accepted article", value: answered, of: lookAlikes.length, bar: "at least 3 of 4", pass: judge(answered >= 3 && lookAlikes.length === 4) },
    ],
    cases: scored.map(({ c, kind, r }) => ({
      id: c.id,
      kind,
      outcome: r ? r.outcome : "not run",
      reason: r?.outcome === "handover" ? r.reason : null,
      verdict: verdict(c, r),
    })),
  };
}
