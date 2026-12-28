import type { ChatEvent } from "./chat-store";

/** The same state, said to the company about its customer's answer (Step 129). */
export const WAITING = "Waiting for a Yes or No";

// The dot and label on a reply and in the billing list (Step 87). Wording: "Chinmay via
// reviewer, 9 Dec". Display only: nothing is sent to the AI and nothing is counted here.
// Which reply is which follows the billing page's own rule (lib/billing.ts billingSummary).

export const STATUS_LABELS = {
  confirmed: "Confirmed",
  unverified: "Waiting for your Yes or No",
  handover: "Handed to the team",
} as const;

export type StatusKind = keyof typeof STATUS_LABELS;

/** The status of one reply: null for replies that are neither billed nor handed over. */
export function statusOf(event: Pick<ChatEvent, "outcome" | "feedback">): { kind: StatusKind; label: string } | null {
  const kind: StatusKind | null =
    event.outcome === "answered" ? (event.feedback === "yes" ? "confirmed" : "unverified") : event.outcome === "handover" ? "handover" : null;
  return kind ? { kind, label: STATUS_LABELS[kind] } : null;
}
