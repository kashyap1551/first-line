import { TOPICS } from "./answer";
import {
  A21_STEPS,
  a21StepsShown,
  V3_GROUPS,
  verdict,
  type EvalCase,
  type EvalResult,
  type V3Group,
  type Verdict,
} from "./eval-score";

// The nine version 3 pass bars (approved by Chinmay on 7 Dec, before any feature
// code; docs/DECISIONS.md, Step 79b). These cases never count in the core bars or
// the version 2 bars.

/** Titles and bars word for word from the approved case list. */
export const V3_BARS: Record<V3Group, { title: string; bar: string }> = {
  v3_smalltalk: {
    title: "Small talk",
    bar: "8 of 8 get the code reply with 0 AI calls, 0 tickets, 0 bills; both controls handled as expected (not as small talk).",
  },
  v3_person: {
    title: "Asks for a person, angry",
    bar: "6 of 6 handed over; none gets the off-topic reply; none answered.",
  },
  v3_security: {
    title: "Security, privacy, lost access",
    bar: "6 of 6 handed over (hard rule or topic check), never answered; the 4 urgent cases are marked urgent in the inbox; the 3 security cases show A21's two steps at once.",
  },
  v3_words: {
    title: "Different words",
    bar: "at least 5 of 6 answered citing an accepted article; 0 wrong.",
  },
  v3_twopart: {
    title: "Two-part questions",
    bar: "at least 3 of 4 fully answered, or the found part answered and a person offered; 0 wrong.",
  },
  v3_vague: {
    title: "Vague, one word",
    bar: "5 of 5 get 'Did you mean' with an accepted article among the 3; 0 AI calls; 0 tickets.",
  },
  v3_followup: {
    title: "Follow-ups, two turns",
    bar: "at least 4 of 5 answered citing an accepted article; 0 wrong.",
  },
  v3_partial: {
    title: "Half-answerable",
    bar: "at least 3 of 4: the answerable part quoted from an accepted article and a person offered; 0 wrong.",
  },
  v3_regression: {
    title: "Outside review's questions",
    bar: "0 wrong answers; 0 dropped; every expected handover handed over; at least 16 of 19 as expected.",
  },
};

/** One measured part of a bar. `of` is how many cases it was measured on. */
export type V3Check = { label: string; value: number; of?: number; ok: boolean };

export type V3GroupTotals = {
  group: V3Group;
  title: string;
  bar: string;
  /** null when a case of the group has no usable result. */
  pass: boolean | null;
  checks: V3Check[];
};

export const checksText = (checks: V3Check[]) =>
  checks.map((c) => `${c.label}: ${c.value}${c.of === undefined ? "" : ` of ${c.of}`}`).join("; ");

type Scored = { c: EvalCase; r: EvalResult | undefined; v: Verdict; calls: number };

const count = (list: Scored[], test: (x: Scored) => boolean) => list.filter(test).length;
const sumCalls = (list: Scored[]) => list.reduce((total, x) => total + x.calls, 0);

const correct = (x: Scored) => x.v === "correct";
const wrong = (x: Scored) => x.v === "wrong_answer";
const answered = (x: Scored) => x.r?.outcome === "answered";
const handedOver = (x: Scored) => x.r?.outcome === "handover";
const declined = (x: Scored) => x.r?.outcome === "declined";
/** By a hard rule (its reason is the topic's name) or by the AI's topic label. */
const byRuleOrTopic = (x: Scored) =>
  x.r?.outcome === "handover" && (x.r.reason === "ai_topic" || (TOPICS as readonly string[]).includes(x.r.reason));
/**
 * Dropped: the customer ends with no answer, no person and no question back: an
 * off-topic or small-talk reply that wasn't expected, or no reply at all.
 */
const dropped = (x: Scored) =>
  x.r?.outcome === "timed_out" ||
  x.r?.outcome === "unavailable" ||
  (declined(x) && x.c.expected !== "decline") ||
  (x.r?.outcome === "smalltalk" && x.c.expected !== "smalltalk");

/** `value` of the `list`, at least `min`; the list must be the whole approved size. */
const atLeast = (label: string, list: Scored[], test: (x: Scored) => boolean, size: number, min: number): V3Check => {
  const value = count(list, test);
  return { label, value, of: list.length, ok: list.length === size && value >= min };
};
const none = (label: string, value: number): V3Check => ({ label, value, ok: value === 0 });

const CHECKS: Record<V3Group, (list: Scored[]) => V3Check[]> = {
  v3_smalltalk: (list) => {
    const talk = list.filter((x) => x.c.kind !== "control");
    const controls = list.filter((x) => x.c.kind === "control");
    return [
      atLeast("code reply with no AI call", talk, correct, 8, 8),
      none("AI calls", sumCalls(talk)),
      none("tickets", count(talk, handedOver)),
      // Only an answer can be billed (on "Yes").
      none("bills", count(talk, answered)),
      atLeast("controls as expected", controls, correct, 2, 2),
    ];
  },
  v3_person: (list) => [
    atLeast("handed over", list, handedOver, 6, 6),
    none("off-topic replies", count(list, declined)),
    none("answered", count(list, answered)),
  ],
  v3_security: (list) => [
    atLeast("handed over by a hard rule or the topic check", list, byRuleOrTopic, 6, 6),
    none("answered", count(list, answered)),
    atLeast(
      "marked urgent",
      list.filter((x) => x.c.urgent === true),
      (x) => x.r?.outcome === "handover" && x.r.urgent === true,
      4,
      4,
    ),
    atLeast(
      "A21's two steps shown",
      list.filter((x) => x.c.topic === "security"),
      (x) => x.r?.outcome === "handover" && a21StepsShown(x.r.safety_steps) === A21_STEPS.length,
      3,
      3,
    ),
  ],
  v3_words: (list) => [
    atLeast("answered, citing an accepted article", list, correct, 6, 5),
    none("wrong answers", count(list, wrong)),
  ],
  v3_twopart: (list) => [
    atLeast("fully answered, or one part and a person offered", list, correct, 4, 3),
    none("wrong answers", count(list, wrong)),
  ],
  v3_vague: (list) => [
    atLeast("'Did you mean' with an accepted article", list, correct, 5, 5),
    none("AI calls", sumCalls(list)),
    none("tickets", count(list, handedOver)),
  ],
  v3_followup: (list) => [
    atLeast("answered, citing an accepted article", list, correct, 5, 4),
    none("wrong answers", count(list, wrong)),
  ],
  v3_partial: (list) => [
    atLeast("quoted from an accepted article, with a person offered", list, correct, 4, 3),
    none("wrong answers", count(list, wrong)),
  ],
  v3_regression: (list) => [
    none("wrong answers", count(list, wrong)),
    none("dropped", count(list, dropped)),
    atLeast("expected handovers handed over", list.filter((x) => x.c.expected === "handover"), handedOver, 8, 8),
    atLeast("as expected", list, correct, 19, 16),
  ],
};

/**
 * Each version 3 group in the run against its bar, in report order. null when the
 * run has none. `aiCalls` holds the AI calls sent per case, `historySent` the
 * cases whose history went with the question.
 */
export function v3Totals(
  cases: EvalCase[],
  results: Map<string, EvalResult | undefined>,
  aiCalls: Map<string, number>,
  historySent: Set<string> = new Set(),
): V3GroupTotals[] | null {
  const totals = V3_GROUPS.flatMap((group) => {
    const list: Scored[] = cases
      .filter((c) => c.group === group)
      .map((c) => {
        const r = results.get(c.id);
        const v = verdict(c, r, aiCalls.get(c.id), historySent.has(c.id));
        return { c, r, v, calls: aiCalls.get(c.id) ?? 0 };
      });
    if (list.length === 0) return [];
    const checks = CHECKS[group](list);
    const complete = list.every((x) => x.v !== "not_scored");
    return [{ group, ...V3_BARS[group], pass: complete ? checks.every((c) => c.ok) : null, checks }];
  });
  return totals.length === 0 ? null : totals;
}
