import type { Feedback, Reason } from "./chat-store";
import { teamReason } from "./team-inbox";

// The Insights page's numbers (Step 93). Plain code counts; no AI is asked here.

/** What the demo set needs from an eval report row and from its case. */
export type DemoRow = { id: string; outcome: string; reason: string | null };
export type DemoCase = { id: string; question: string; history?: { question: string }[] };

export type Conversation = {
  id: string;
  question: string;
  /** The earlier question of a follow-up. */
  earlier?: string;
  outcome: "answered" | "handover" | "declined";
  reason?: Reason;
  feedback: Feedback;
  /** YYYY-MM-DD. Invented for the demo. */
  day: string;
};

const FIRST_DAY = Date.UTC(2026, 10, 13);
const DAY_MS = 86_400_000;
export const WEEKS = ["13–19 Nov", "20–26 Nov", "27 Nov – 3 Dec", "4–10 Dec"];

/** An invented day from the case number, spread over the four weeks (11 and 28 share no factor). */
const demoDay = (id: string) =>
  new Date(FIRST_DAY + ((Number(id.slice(1)) * 11) % 28) * DAY_MS).toISOString().slice(0, 10);

/**
 * The demo conversations: an eval run's questions and replies, with an invented day and
 * invented clicks (in every 10 answers: 6 Yes, 1 No, 3 silent). Small talk and "Did you
 * mean" are not questions, as on the billing page. A No becomes a handover, as there.
 */
export function demoConversations(rows: DemoRow[], cases: DemoCase[]): Conversation[] {
  const byId = new Map(cases.map((c) => [c.id, c]));
  let answers = 0;
  return rows.flatMap((row): Conversation[] => {
    const { outcome } = row;
    if (outcome !== "answered" && outcome !== "handover" && outcome !== "declined") return [];
    const c = byId.get(row.id);
    if (!c) throw new Error(`No case for row ${row.id}`);
    const earlier = c.history?.at(-1)?.question;
    const base = { id: row.id, question: c.question, ...(earlier ? { earlier } : {}), day: demoDay(row.id) };
    if (outcome !== "answered") {
      return [{ ...base, outcome, ...(row.reason ? { reason: row.reason as Reason } : {}), feedback: null }];
    }
    const place = answers++ % 10;
    if (place === 6) return [{ ...base, outcome: "handover", reason: "customer_said_no", feedback: "no" }];
    return [{ ...base, outcome, feedback: place < 6 ? "yes" : null }];
  });
}

export type Funnel = { asked: number; answered: number; confirmed: number; handedOver: number; unverified: number; offTopic: number };

export function funnel(list: Conversation[]): Funnel {
  const count = (test: (c: Conversation) => boolean) => list.filter(test).length;
  return {
    asked: list.length,
    answered: count((c) => c.outcome === "answered"),
    confirmed: count((c) => c.outcome === "answered" && c.feedback === "yes"),
    handedOver: count((c) => c.outcome === "handover"),
    unverified: count((c) => c.outcome === "answered" && c.feedback === null),
    offTopic: count((c) => c.outcome === "declined"),
  };
}

/** A whole percent; 0 when there is nothing to divide by. */
export const share = (part: number, whole: number) => (whole === 0 ? 0 : Math.round((part * 100) / whole));

export type ReasonRow = { reason: Reason; label: string; weeks: number[]; total: number };

/** Handovers by reason and week, the most frequent reason first. */
export function reasonsByWeek(list: Conversation[]): ReasonRow[] {
  const rows = new Map<Reason, ReasonRow>();
  for (const c of list) {
    if (c.outcome !== "handover" || !c.reason) continue;
    const row = rows.get(c.reason) ?? { reason: c.reason, label: teamReason(c.reason), weeks: WEEKS.map(() => 0), total: 0 };
    row.weeks[Math.floor((Date.parse(c.day) - FIRST_DAY) / DAY_MS / 7)] += 1;
    row.total += 1;
    rows.set(c.reason, row);
  }
  return [...rows.values()].sort((a, b) => b.total - a.total || a.label.localeCompare(b.label));
}

export type TopicCount = { topic: string | null; count: number };

/** Questions per topic, the most frequent first; the unlabelled ones (topic null) last. */
export function topTopics(list: Conversation[], labels: Partial<Record<string, { label: string }>>): TopicCount[] {
  const counts = new Map<string, number>();
  let unlabelled = 0;
  for (const c of list) {
    const label = labels[c.id]?.label;
    if (label) counts.set(label, (counts.get(label) ?? 0) + 1);
    else unlabelled += 1;
  }
  const rows: TopicCount[] = [...counts]
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic));
  return unlabelled > 0 ? [...rows, { topic: null, count: unlabelled }] : rows;
}
