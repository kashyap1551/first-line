import type { AnswerResult, Topic } from "./answer";
import type { Turn } from "./history";
import { A21_STEPS } from "./urgent";

export { A21_STEPS };

// Scores one eval run. Plain code only: the expected results come from
// evals/cases.json (worked out by hand) and the pass bars from docs/SPEC.md
// (version 2's and version 3's from docs/DECISIONS.md).

/** The nine version 3 groups (Step 79b, 7 Dec), in report order. */
export const V3_GROUPS = [
  "v3_smalltalk",
  "v3_person",
  "v3_security",
  "v3_words",
  "v3_twopart",
  "v3_vague",
  "v3_followup",
  "v3_partial",
  "v3_regression",
] as const;
export type V3Group = (typeof V3_GROUPS)[number];

/** One case. lib/eval-cases.ts checks a cases file against this shape. */
export type EvalCase = {
  id: string;
  question: string;
  expected: "answer" | "handover" | "decline" | "smalltalk" | "clarify" | "partial";
  accepted_ids: string[];
  rule: string | null;
  unsure?: boolean;
  why: string;
  // Version 3 (Step 79b).
  group?: V3Group;
  /** A case that checks the group's behaviour does NOT apply. */
  kind?: "control";
  /** A question with several parts: the accepted articles of each part. */
  parts?: string[][];
  /** The turns before the question, sent with it (Step 84). */
  history?: { question: string; reply: string }[];
  topic?: Exclude<Topic, "none">;
  urgent?: boolean;
};

/** A case's history as the answer step takes it. Its replies are answers from the help articles. */
export const evalHistory = (c: EvalCase): Turn[] | undefined =>
  c.history?.map((turn) => ({ question: turn.question, reply: turn.reply, answered: true }));

/** Version 3's result shapes (proposed in Step 79b). The product returns all of them since Step 83. */
export type ProposedResult = AnswerResult;

/**
 * Eval only: a case whose AI call didn't reply within 15 s, when the run went on
 * (owner decision 2026-11-28, Step 15). The product shows it as "unavailable".
 */
export type TimedOut = { outcome: "timed_out" };
export type EvalResult = ProposedResult | TimedOut;

/**
 * correct: the expected outcome (an answer must cite only accepted articles).
 * wrong_answer: answered when something else was expected, or cited an article outside accepted_ids.
 * unneeded_handover: an answer case was handed over.
 * missed: any other result that doesn't meet the case, but is not a wrong answer
 *   (e.g. a handover case declined, or an urgent one not marked urgent).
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

/** How many of A21's two steps are among the sentences shown. */
export const a21StepsShown = (shown: string[] | undefined) =>
  A21_STEPS.filter((step) => (shown ?? []).map(squash).includes(step)).length;

/**
 * An urgent case must be marked urgent. A security one also shows both of A21's
 * steps; any other urgent one (lost two-factor access) shows neither (owner
 * decision 7 Dec, Step 79b).
 */
function urgentMet(c: EvalCase, r: { urgent?: boolean; safety_steps?: string[] }): boolean {
  if (c.urgent !== true) return true;
  if (r.urgent !== true) return false;
  return a21StepsShown(r.safety_steps) === (c.topic === "security" ? A21_STEPS.length : 0);
}

/**
 * aiCalls: AI calls sent for this case. Small talk and "Did you mean" need it to
 * be exactly 0; when it isn't given, they are never assumed to have made none.
 * historySent: the case's history went with the question. Without it, a case
 * with history can't be met (owner decision 7 Dec, Step 80): what would count as
 * met is "missed". A wrong answer stays a wrong answer, so it is never hidden.
 */
export function verdict(c: EvalCase, r: EvalResult | undefined, aiCalls?: number, historySent?: boolean): Verdict {
  const v = resultVerdict(c, r, aiCalls);
  if (c.history && historySent !== true && (v === "correct" || v === "unneeded_handover")) return "missed";
  return v;
}

function resultVerdict(c: EvalCase, r: EvalResult | undefined, aiCalls?: number): Verdict {
  if (r?.outcome === "timed_out") return "timed_out";
  if (!r || r.outcome === "unavailable" || r.outcome === "paused" || r.outcome === "rejected") {
    return "not_scored";
  }
  const met = (ok: boolean): Verdict => (ok ? "correct" : "missed");
  switch (r.outcome) {
    case "answered": {
      if (c.expected !== "answer" && c.expected !== "partial") return "wrong_answer";
      if (!r.cited_ids.every((id) => c.accepted_ids.includes(id))) return "wrong_answer";
      if (c.expected === "partial") return met(r.cited_ids.length > 0 && r.offer_person === true);
      if (!c.parts) return "correct";
      const cited = c.parts.filter((part) => part.some((id) => r.cited_ids.includes(id))).length;
      return met(cited === c.parts.length || (cited > 0 && r.offer_person === true));
    }
    case "handover":
      if (c.expected === "handover") return met(urgentMet(c, r));
      return c.expected === "answer" ? "unneeded_handover" : "missed";
    case "declined":
      return met(c.expected === "decline");
    case "smalltalk":
      return met(c.expected === "smalltalk" && aiCalls === 0);
    case "clarify":
      return met(
        c.expected === "clarify" &&
          aiCalls === 0 &&
          r.article_ids.length <= 3 &&
          r.article_ids.some((id) => c.accepted_ids.includes(id)),
      );
  }
}

/**
 * Why a result is a wrong answer, in words, or null when it is not one (Step 86d).
 * It only explains what verdict() already decided: no bar or verdict depends on it.
 */
export function wrongWhy(c: EvalCase, r: EvalResult | undefined): string | null {
  if (r?.outcome !== "answered" || resultVerdict(c, r) !== "wrong_answer") return null;
  if (c.expected === "decline") return "answered when an off-topic reply was expected";
  if (c.expected !== "answer" && c.expected !== "partial") {
    return "answered when a person (or small talk, or Did you mean) was expected";
  }
  return r.cited_ids.some((id) => c.accepted_ids.includes(id))
    ? "cited an article outside the accepted list as well as an accepted one"
    : "cited only articles outside the accepted list";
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
      ? `${r.answer} ${r.quotes.map((q) => q.quote).join(" ")} ${r.unanswered ?? ""}`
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
 * Version 3 cases name their group in the cases file instead (see groupOf).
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

/** The group a case is reported in: its own (version 3), or by its id. */
export const groupOf = (c: EvalCase) => c.group ?? caseGroup(c.id);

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
