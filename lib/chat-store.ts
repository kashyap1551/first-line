import "./no-eval";
import { z } from "zod";
import type { AnswerResult, HandoverReason } from "./answer";
import { NOTES_KEY } from "./insight-notes";
import type { Quote } from "./quote";
import { isYes } from "./smalltalk";

// The browser's record of questions asked in the demo. Plain functions only:
// the widget keeps one store, and the inbox and billing pages will read it later.

export const STORAGE_KEY = "firstline:v1:events";
export const DAILY_CAP = 20;

export const HANDOVER_REASONS = [
  "billing_dispute",
  "security",
  "asked_for_human",
  "account_recovery",
  "privacy_request",
  "legal_complaint",
  "ai_invalid_output",
  "language_not_supported",
  "ai_unsure",
  "no_valid_source",
  "quote_not_found",
  "rule_in_reply",
  "ai_topic",
] as const satisfies readonly HandoverReason[];
// Fails the type check if lib/answer.ts gains a reason that is missing above.
const _allReasons: [Exclude<HandoverReason, (typeof HANDOVER_REASONS)[number]>] extends [never]
  ? true
  : never = true;
void _allReasons;

export type Outcome = AnswerResult["outcome"];

// Tickets the browser makes itself; /api/answer never sends these reasons.
const BROWSER_REASONS = [
  /** The customer clicked No on an answer. */
  "customer_said_no",
  /** The AI or the request failed (Step 80: no dead ends). */
  "ai_unavailable",
  /** The AI is switched off on purpose (Step 80b). */
  "ai_paused",
  /** The customer clicked "Pass to the team" on an off-topic reply (Step 80), or typed yes (Step 81b). */
  "off_topic_passed",
  /** The customer passed on a "Did you mean" reply (Step 83). */
  "clarify_passed",
  /** The customer passed on the uncovered part of a half answer (Step 83). */
  "partial_passed",
] as const;
/** A handover reason from the server, or one the browser adds. */
export type Reason = HandoverReason | (typeof BROWSER_REASONS)[number];
export type Feedback = null | "yes" | "no";

export type ChatEvent = {
  id: string;
  /** ISO time the reply arrived. */
  at: string;
  question: string;
  outcome: Outcome;
  reason?: Reason;
  answer?: string;
  cited_ids?: string[];
  /** One for each cited article (Step 84a). */
  quotes?: Quote[];
  /** Only on records saved before Step 84a: one quote for all the cited articles. */
  quote?: string;
  summary?: string;
  /** The articles offered by "Did you mean" (Step 83). */
  article_ids?: string[];
  /** A half answer: a person is offered for the rest (Step 83). */
  offer_person?: boolean;
  /** What the help articles didn't cover: the team's ticket summary, and named to the customer if it is a short phrase (Step 114). */
  unanswered?: string;
  /** The reply to small talk (Step 81). */
  message?: string;
  /** What the customer typed to accept an offer to pass it on (Steps 81b, 83b). Missing after a click. */
  typedYes?: string;
  /** Security or lost two-factor access (Step 80). */
  urgent?: boolean;
  /** Article sentences shown with a security handover. */
  safety_steps?: string[];
  feedback: Feedback;
  /** The team marked this handover as handled. Missing on older records. */
  done?: boolean;
  /** What the team wrote back (Step 122). Shown in the chat; never sent anywhere. */
  teamReply?: { text: string; at: string };
  /** Who on the team has the ticket. Saved in this browser only. */
  takenBy?: Agent;
};

/** A team of three, without names: nobody real is meant. */
export const AGENTS = ["Agent 1", "Agent 2", "Agent 3"] as const;
export type Agent = (typeof AGENTS)[number];

/** The longest reply the team can write. */
export const REPLY_MAX = 500;

const OUTCOMES = [
  "answered",
  "handover",
  "declined",
  "unavailable",
  "paused",
  "rejected",
  "smalltalk",
  "clarify",
] as const satisfies readonly Outcome[];

const QuoteSchema = z.object({ article_id: z.string(), quote: z.string() });

// What /api/answer may send back. Anything else is treated like "unavailable".
const ResponseSchema = z.discriminatedUnion("outcome", [
  z.object({
    outcome: z.literal("answered"),
    answer: z.string(),
    cited_ids: z.array(z.string()),
    quotes: z.array(QuoteSchema),
    offer_person: z.literal(true).optional(),
    unanswered: z.string().optional(),
  }),
  z.object({
    outcome: z.literal("handover"),
    reason: z.enum(HANDOVER_REASONS),
    summary: z.string(),
    urgent: z.boolean().optional(),
    safety_steps: z.array(z.string()).optional(),
  }),
  z.object({ outcome: z.literal("declined") }),
  z.object({ outcome: z.literal("smalltalk"), message: z.string() }),
  z.object({ outcome: z.literal("clarify"), article_ids: z.array(z.string()) }),
  z.object({ outcome: z.literal("paused") }),
  z.object({ outcome: z.literal("unavailable") }),
  z.object({ outcome: z.literal("rejected") }),
]);

const StoredEventSchema = z.object({
  id: z.string(),
  // A time nothing can read would show as "Invalid Date" (Step 120, finding 45).
  at: z.string().refine((time) => !Number.isNaN(Date.parse(time))),
  question: z.string(),
  outcome: z.enum(OUTCOMES),
  reason: z.enum([...HANDOVER_REASONS, ...BROWSER_REASONS]).optional(),
  answer: z.string().optional(),
  cited_ids: z.array(z.string()).optional(),
  quotes: z.array(QuoteSchema).optional(),
  quote: z.string().optional(),
  summary: z.string().optional(),
  article_ids: z.array(z.string()).optional(),
  offer_person: z.boolean().optional(),
  unanswered: z.string().optional(),
  message: z.string().optional(),
  typedYes: z.string().optional(),
  urgent: z.boolean().optional(),
  safety_steps: z.array(z.string()).optional(),
  feedback: z.union([z.null(), z.literal("yes"), z.literal("no")]),
  done: z.boolean().optional(),
  teamReply: z.object({ text: z.string().max(REPLY_MAX), at: z.string() }).optional(),
  takenBy: z.enum(AGENTS).optional(),
});

/**
 * Turns the reply body from /api/answer into a record. "unavailable", no body at
 * all and anything unrecognised become a ticket for the team (Step 80), and so
 * does "paused" (Step 80b).
 */
export function eventFromResponse(
  id: string,
  at: string,
  question: string,
  body: unknown,
): ChatEvent {
  const base = { id, at, question, feedback: null };
  const ticket = (reason: Reason): ChatEvent => ({ ...base, outcome: "handover", reason, summary: question });
  const parsed = ResponseSchema.safeParse(body);
  if (!parsed.success) return ticket("ai_unavailable");
  const r = parsed.data;
  if (r.outcome === "unavailable") return ticket("ai_unavailable");
  if (r.outcome === "paused") return ticket("ai_paused");
  if (r.outcome === "smalltalk") return { ...base, outcome: "smalltalk", message: r.message };
  if (r.outcome === "clarify") return { ...base, outcome: "clarify", article_ids: r.article_ids };
  if (r.outcome === "answered") {
    return {
      ...base,
      outcome: "answered",
      answer: r.answer,
      cited_ids: r.cited_ids,
      quotes: r.quotes,
      ...(r.offer_person ? { offer_person: true, unanswered: r.unanswered } : {}),
    };
  }
  if (r.outcome === "handover") {
    return {
      ...base,
      outcome: "handover",
      reason: r.reason,
      summary: r.summary,
      ...(r.urgent ? { urgent: true } : {}),
      ...(r.safety_steps ? { safety_steps: r.safety_steps } : {}),
    };
  }
  return { ...base, outcome: r.outcome };
}

/** The quoted sentences of a record, for the team's pages. */
export function quoteTexts(event: ChatEvent): string[] {
  if (event.quotes) return event.quotes.map((q) => q.quote);
  return event.quote ? [event.quote] : [];
}

/** Keeps the team's reply on a handover: one each, trimmed, not empty. Otherwise the same list comes back. */
export function addReply(events: ChatEvent[], id: string, text: string, at: string): ChatEvent[] {
  const target = events.find((e) => e.id === id);
  const words = text.trim();
  if (!target || target.outcome !== "handover" || target.teamReply || !words || words.length > REPLY_MAX) return events;
  return events.map((e) => (e === target ? { ...target, teamReply: { text: words, at } } : e));
}

/** Gives a handover to one of the team, or back to nobody (null). Anything else changes nothing. */
export function setTakenBy(events: ChatEvent[], id: string, name: string | null): ChatEvent[] {
  const target = events.find((e) => e.id === id);
  const agent = AGENTS.find((a) => a === name);
  if (!target || target.outcome !== "handover" || (name !== null && !agent)) return events;
  const rest = { ...target };
  delete rest.takenBy;
  return events.map((e) => (e === target ? (agent ? { ...rest, takenBy: agent } : rest) : e));
}

/** How many open handovers nobody has yet. */
export const untaken = (events: ChatEvent[]) =>
  events.filter((e) => e.outcome === "handover" && e.done !== true && !e.takenBy).length;

/**
 * The tickets whose reply is shown after the chat's message number `index`: each reply sits at the
 * time it was written, so a new one is at the end. Replies come oldest first.
 */
export function repliesAfter(events: ChatEvent[], index: number): ChatEvent[] {
  const from = index === 0 ? "" : events[index].at;
  const to = events[index + 1]?.at;
  return events
    .filter((e) => e.teamReply && e.teamReply.at >= from && (to === undefined || e.teamReply.at < to))
    .sort((a, b) => a.teamReply!.at.localeCompare(b.teamReply!.at));
}

export function addEvent(events: ChatEvent[], event: ChatEvent): ChatEvent[] {
  return [...events, event];
}

/**
 * Records Yes or No, only once, on an answered question or a half answer already
 * passed on. Otherwise the same list comes back unchanged. No turns it into a
 * handover with the reason customer_said_no and keeps the original answer. Yes
 * never turns a handover back into an answer, so a passed-on one is never billed.
 */
export function setFeedback(
  events: ChatEvent[],
  id: string,
  feedback: "yes" | "no",
): ChatEvent[] {
  const target = events.find((e) => e.id === id);
  const open = target?.outcome === "answered" || target?.reason === "partial_passed";
  if (!target || !open || target.feedback !== null) {
    return events;
  }
  const updated: ChatEvent =
    feedback === "yes"
      ? { ...target, feedback: "yes" }
      : {
          ...target,
          outcome: "handover",
          reason: "customer_said_no",
          summary: target.question,
          feedback: "no",
        };
  return events.map((e) => (e === target ? updated : e));
}

/** The ticket reason when the customer passes this reply on; null if it offers nothing. */
function passReason(event: ChatEvent): Reason | null {
  if (event.outcome === "declined") return "off_topic_passed";
  if (event.outcome === "clarify") return "clarify_passed";
  if (event.outcome === "answered" && event.offer_person) return "partial_passed";
  return null;
}

/**
 * The pass-on button: off-topic, "Did you mean" and half answers. Makes a ticket,
 * with the uncovered part as the summary for a half answer and the customer's
 * question otherwise. Only once; otherwise the same list comes back.
 */
export function passToTeam(events: ChatEvent[], id: string): ChatEvent[] {
  const target = events.find((e) => e.id === id);
  const reason = target ? passReason(target) : null;
  if (!target || !reason) return events;
  const ticket: ChatEvent = {
    ...target,
    outcome: "handover",
    reason,
    summary: (reason === "partial_passed" && target.unanswered) || target.question,
  };
  return events.map((e) => (e === target ? ticket : e));
}

/**
 * Whether the last thing said is "pass it to the team?": the off-topic reply, or a half
 * answer's offer. After a click on Yes the chat has replied to that instead, and "Did
 * you mean" asks something else, so neither counts.
 */
const asksToPass = (e: ChatEvent) =>
  e.outcome === "declined" || (e.outcome === "answered" && e.offer_person === true && e.feedback === null);

/**
 * A typed yes to an offer does what its button does (off-topic: Step 81b; half answer:
 * Step 83b). Only while the offer is the last reply; null means the message is sent as usual.
 */
export function yesToOffer(events: ChatEvent[], message: string): ChatEvent[] | null {
  const last = events.at(-1);
  if (!last || !asksToPass(last) || !isYes(message)) return null;
  return passToTeam(events, last.id).map((e) => (e.id === last.id ? { ...e, typedYes: message.trim() } : e));
}

/** The team marks a handover as handled: only on a handover, only once. Otherwise the same list comes back. */
export function markDone(events: ChatEvent[], id: string): ChatEvent[] {
  const target = events.find((e) => e.id === id);
  if (!target || target.outcome !== "handover" || target.done === true) {
    return events;
  }
  return events.map((e) => (e === target ? { ...target, done: true } : e));
}

/** Newest first; for the same time, the one recorded later comes first. */
export function newestFirst(events: ChatEvent[]): ChatEvent[] {
  return events
    .map((event, index) => ({ event, index }))
    .sort((a, b) => b.event.at.localeCompare(a.event.at) || b.index - a.index)
    .map(({ event }) => event);
}

const sameLocalDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

/** Small talk and "Did you mean" ask no AI, so they are not questions, also when passed on. */
const isQuestion = (e: ChatEvent) =>
  e.outcome !== "smalltalk" && e.outcome !== "clarify" && e.reason !== "clarify_passed";

/** Questions sent on the local date of `now`, whatever their outcome. */
export function questionsToday(events: ChatEvent[], now: Date): number {
  return events.filter((e) => isQuestion(e) && sameLocalDay(new Date(e.at), now)).length;
}

/** `carried`: questions asked today and since cleared from the record (Step 129). */
export function questionsLeft(events: ChatEvent[], now: Date, carried = 0): number {
  return Math.max(0, DAILY_CAP - questionsToday(events, now) - carried);
}

export function capReached(events: ChatEvent[], now: Date, carried = 0): boolean {
  return questionsLeft(events, now, carried) === 0;
}

const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function parseStored(raw: string | null): ChatEvent[] {
  if (raw === null) return [];
  const json: unknown = JSON.parse(raw);
  if (!Array.isArray(json)) return [];
  return json.flatMap((item) => {
    const parsed = StoredEventSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

/**
 * Keeps the record in browser storage. Every storage read and write is wrapped
 * in try/catch; when storage fails, the record lives in memory only.
 */
/**
 * `keepsCount`: clearing keeps how many questions were asked today, a day and a number, so that
 * clearing is no way past the daily limit (Step 129). Not for the demo's record, whose privacy
 * words say that clearing deletes it.
 */
export function createEventStore(getStorage: () => StorageLike | undefined, { keepsCount = false } = {}) {
  const countKey = `${STORAGE_KEY}:asked`;
  let count: { day: string; n: number } | null = null;
  let memory: ChatEvent[] | null = null;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());

  function read(): ChatEvent[] {
    try {
      return parseStored(getStorage()?.getItem(STORAGE_KEY) ?? null);
    } catch {
      return [];
    }
  }

  return {
    /** The current record. The same list comes back until something changes. */
    load(): ChatEvent[] {
      memory ??= read();
      return memory;
    },
    /** Whether this browser can keep the record. False when its storage is full or switched off. */
    canSave(): boolean {
      try {
        const storage = getStorage();
        if (!storage) return false;
        storage.setItem(`${STORAGE_KEY}:probe`, "1");
        storage.removeItem(`${STORAGE_KEY}:probe`);
        return true;
      } catch {
        return false;
      }
    },
    save(events: ChatEvent[]) {
      memory = events;
      try {
        getStorage()?.setItem(STORAGE_KEY, JSON.stringify(events));
      } catch {
        // Memory only.
      }
      notify();
    },
    /** Questions asked today that are no longer in the record. */
    carried(now: Date): number {
      if (!keepsCount) return 0;
      if (!count) {
        try {
          const stored: unknown = JSON.parse(getStorage()?.getItem(countKey) ?? "null");
          const found = stored as { day?: unknown; n?: unknown } | null;
          count = typeof found?.day === "string" && typeof found.n === "number" ? { day: found.day, n: found.n } : null;
        } catch {
          // Nothing readable: nothing carried.
        }
      }
      return count?.day === localDay(now) ? count.n : 0;
    },
    clearAll(now = new Date()) {
      if (keepsCount) {
        const n = this.carried(now) + questionsToday(this.load(), now);
        count = { day: localDay(now), n };
        try {
          getStorage()?.setItem(countKey, JSON.stringify(count));
        } catch {
          // Memory only.
        }
      }
      memory = [];
      try {
        getStorage()?.removeItem(STORAGE_KEY);
        // The Insights page's "This is wrong" notes are demo data too (Step 93).
        getStorage()?.removeItem(NOTES_KEY);
      } catch {
        // Memory only.
      }
      notify();
    },
    /** Reads storage again, for example after another tab changed it. */
    reload() {
      memory = null;
      notify();
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export type EventStore = ReturnType<typeof createEventStore>;
