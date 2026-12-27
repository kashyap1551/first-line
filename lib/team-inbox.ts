import { newestFirst, type ChatEvent, type Reason } from "./chat-store";

// The support team's inbox: what FirstLine handed to a person.

export const INBOX = {
  title: "Support team inbox",
  subtitle:
    "Tallyfox (fictional) · questions FirstLine handed to a person, from this browser's demo data",
  empty:
    "No handovers yet. Ask something in the demo that needs a person, e.g. 'I was charged twice'.",
  urgent: "Urgent",
} as const;

// Why it came to the team, in plain words for the support person.
const TEAM_REASONS: Record<Reason, string> = {
  billing_dispute: "Hard rule: billing dispute (no AI used)",
  security: "Hard rule: possible security problem (no AI used)",
  asked_for_human: "Hard rule: customer asked for a person (no AI used)",
  account_recovery: "Hard rule: lost two-factor access (no AI used)",
  privacy_request: "Hard rule: privacy or personal-data request (no AI used)",
  legal_complaint: "Hard rule: legal complaint (no AI used)",
  ai_invalid_output: "AI reply was not in the expected format",
  language_not_supported: "Question not in English",
  ai_unsure: "AI couldn't answer from the help articles",
  no_valid_source: "AI didn't cite a help article it was given",
  quote_not_found: "AI's quote didn't match a sentence in the article",
  rule_in_reply: "Hard-rule topic found in the AI's reply (code re-check)",
  ai_topic: "Hard-rule topic marked by the AI (topic check)",
  customer_said_no: "Customer clicked No on this answer",
  ai_unavailable: "AI was busy or unreachable",
  // Approved by Chinmay on 8 Dec (Step 81b).
  ai_paused: "AI is switched off",
  off_topic_passed: "Off-topic: customer asked to pass it on",
  // Both approved by Chinmay on 8 Dec (Step 83b).
  clarify_passed: "Short message: customer asked to pass it on",
  partial_passed: "Half answered: customer passed on the rest",
};

export const teamReason = (reason: Reason) => TEAM_REASONS[reason];

/** A plain line under a label that says too little by itself. The label stays as approved. */
export const teamReasonHint = (reason: Reason) =>
  reason === "ai_topic"
    ? "The AI saw a subject only a person may handle: a billing dispute, account security, a legal or personal-data matter, or a request for a person."
    : null;

/** "Waiting 5 min" under an hour, then whole hours: "Waiting 2 h". Rounded down, never below 0. */
export function waitingText(at: string, now: Date): string {
  const minutes = Math.max(0, Math.floor((now.getTime() - Date.parse(at)) / 60_000));
  return minutes < 60 ? `Waiting ${minutes} min` : `Waiting ${Math.floor(minutes / 60)} h`;
}

/** How long after an urgent message a further one still belongs to it. */
const FOLLOW_UP_MS = 30 * 60_000;

/** Reasons that name a matter of their own, so the message is not more of the urgent one. */
const OWN_TOPIC: readonly (Reason | undefined)[] = ["billing_dispute", "privacy_request", "legal_complaint"];

/**
 * A handover written shortly after an urgent one the team hasn't finished, with no topic of its own
 * ("I can't log in now", "get me a person"): it counts as urgent too.
 */
export function followsUrgent(events: ChatEvent[], id: string): boolean {
  const index = events.findIndex((e) => e.id === id);
  const event = events[index];
  if (!event || event.outcome !== "handover" || event.urgent || OWN_TOPIC.includes(event.reason)) return false;
  return events.slice(0, index).some((earlier) => {
    const gap = Date.parse(event.at) - Date.parse(earlier.at);
    return earlier.outcome === "handover" && earlier.urgent === true && earlier.done !== true && gap >= 0 && gap < FOLLOW_UP_MS;
  });
}

/**
 * The chat around one message, so the team needn't ask again: the three before it and the five
 * after. A fixed number, or a long history would make the inbox too heavy to open.
 */
export function chatAround(events: ChatEvent[], id: string): { before: ChatEvent[]; after: ChatEvent[] } {
  const index = events.findIndex((e) => e.id === id);
  if (index < 0) return { before: [], after: [] };
  return { before: events.slice(Math.max(0, index - 3), index), after: events.slice(index + 1, index + 6) };
}

/** Handovers only: urgent first, then the rest, each newest first; split into open and done. */
export function inbox(events: ChatEvent[]): { open: ChatEvent[]; done: ChatEvent[] } {
  const newest = newestFirst(events.filter((e) => e.outcome === "handover"));
  const first = (e: ChatEvent) => e.urgent === true || followsUrgent(events, e.id);
  const handovers = [...newest.filter(first), ...newest.filter((e) => !first(e))];
  return {
    open: handovers.filter((e) => e.done !== true),
    done: handovers.filter((e) => e.done === true),
  };
}
