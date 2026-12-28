import { newestFirst, type ChatEvent, type Reason } from "./chat-store";
import { WAITING } from "./status-label";

// The billing page's numbers, for the current local month. Money is whole
// cents (integers only); euros appear only when formatting.

export const DEFAULT_PRICE_CENTS = 50;

// Billing page wording approved by Chinmay on 2026-11-28; Intercom's rule named on 2026-12-08.
// 27 Dec 2026 (Step 120): Fin's pages now say 48 hours of Fin's first answer, not 24 hours of silence. DRAFT.
export const BILLING = {
  title: "Billing: this month",
  waitingTitle: "Chats waiting for a Yes or No",
  subtitle: "Tallyfox (fictional) · from this browser's demo data",
  tiles: {
    resolved: "Resolved (billed)",
    // Step 98 (walk issue B1): was "Unconfirmed (silent)". Now the words Insights uses for the same count
    // (lib/insights-copy.ts), and the labels on the chats: one name for "the customer did not click Yes".
    unconfirmed: WAITING,
    handedOver: "Handed over",
    offTopic: "Off-topic",
    notCounted: "Not counted",
  },
  notCountedHint: "Invalid input",
  priceLabel: "Price per resolution",
  priceHint: "Our assumption to test, not a market price",
  confirmedOnly: "Confirmed only (FirstLine)",
  silenceCounts: "Silence counts too",
  // Approved by Chinmay on 8 Dec (Step 85). Under the label: too long for the rule switch.
  silenceCountsHint: "(the rule of Fin, Intercom's AI support agent: a chat counts as resolved if no more help is asked for within 48 hours)",
  marketNote:
    "In the rule of Fin, the AI support agent that the software company Intercom sells, a chat counts as resolved if the customer doesn't ask for more help within 48 hours of Fin's first answer. This demo counts silent chats straight away.",
} as const;

export type BillingSummary = {
  /** Customer questions: answered + handover + declined. Small talk and "Did you mean" are in no total. */
  billable: number;
  /** Rejected input (and busy or paused replies saved before they became tickets). */
  notCounted: number;
  /** Answered and the customer clicked Yes. The only thing FirstLine bills. */
  resolved: number;
  /** Answered, no Yes or No (silent). */
  unconfirmed: number;
  /** Every handover, including customer_said_no. */
  handedOver: number;
  byReason: Partial<Record<Reason, number>>;
  offTopic: number;
  /** resolved ÷ (billable − offTopic) as a whole percent; null when that is 0. */
  resolutionRate: number | null;
  firstLineBillCents: number;
  /** "Silence counts too": (resolved + unconfirmed) × price. */
  marketBillCents: number;
  unverifiedCents: number;
  /** unverifiedCents ÷ marketBillCents as a whole percent; null when the market bill is 0. */
  unverifiedShare: number | null;
  /** The silent answers, newest first. */
  unverified: ChatEvent[];
};

const sameLocalMonth = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

/** A whole percent, rounded to the nearest; null when there is nothing to divide by. */
const percent = (part: number, whole: number) =>
  whole === 0 ? null : Math.round((part * 100) / whole);

export function billingSummary(
  events: ChatEvent[],
  now: Date,
  priceCents: number,
): BillingSummary {
  const month = events.filter((e) => sameLocalMonth(new Date(e.at), now));

  let resolved = 0;
  let offTopic = 0;
  let notCounted = 0;
  const silent: ChatEvent[] = [];
  const handovers: ChatEvent[] = [];
  for (const e of month) {
    if (e.outcome === "answered") {
      if (e.feedback === "yes") resolved++;
      else silent.push(e);
    } else if (e.outcome === "handover") {
      handovers.push(e);
    } else if (e.outcome === "declined") {
      offTopic++;
    } else if (e.outcome !== "smalltalk" && e.outcome !== "clarify") {
      notCounted++;
    }
  }

  const byReason: Partial<Record<Reason, number>> = {};
  for (const e of handovers) {
    if (e.reason) byReason[e.reason] = (byReason[e.reason] ?? 0) + 1;
  }

  const unconfirmed = silent.length;
  const handedOver = handovers.length;
  const billable = resolved + unconfirmed + handedOver + offTopic;
  const firstLineBillCents = resolved * priceCents;
  const marketBillCents = (resolved + unconfirmed) * priceCents;
  const unverifiedCents = unconfirmed * priceCents;

  return {
    billable,
    notCounted,
    resolved,
    unconfirmed,
    handedOver,
    byReason,
    offTopic,
    resolutionRate: percent(resolved, billable - offTopic),
    firstLineBillCents,
    marketBillCents,
    unverifiedCents,
    unverifiedShare: percent(unverifiedCents, marketBillCents),
    unverified: newestFirst(silent),
  };
}

/** This month's chats the customer said yes to: what FirstLine bills, newest first. */
export const billedChats = (events: ChatEvent[], now: Date) =>
  newestFirst(events.filter((e) => e.outcome === "answered" && e.feedback === "yes" && sameLocalMonth(new Date(e.at), now)));

/** This month's chats that went to a person: never billed, newest first. */
export const handedOverChats = (events: ChatEvent[], now: Date) =>
  newestFirst(events.filter((e) => e.outcome === "handover" && sameLocalMonth(new Date(e.at), now)));

const MONTHS = [
  "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December",
];
export const monthName = (now: Date) => `${MONTHS[now.getMonth()]} ${now.getFullYear()}`;

export const formatPercent = (value: number | null) =>
  value === null ? "–" : `${value}%`;

export function formatEuro(cents: number): string {
  const euros = Math.floor(cents / 100);
  const rest = String(cents % 100).padStart(2, "0");
  return `€${euros}.${rest}`;
}

/** "0.50", "0,5", "1" → cents. Up to €9999.99, at most 2 decimals; anything else is null. */
export function parseEuroToCents(text: string): number | null {
  const match = /^(\d{1,4})(?:[.,](\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  const [, whole, fraction = ""] = match;
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

/** How each bill is worked out, as shown under it. */
export const confirmedFormula = (s: BillingSummary, priceCents: number) =>
  `${s.resolved} resolved × ${formatEuro(priceCents)}`;
export const marketFormula = (s: BillingSummary, priceCents: number) =>
  `(${s.resolved} resolved + ${s.unconfirmed} waiting) × ${formatEuro(priceCents)}`;

/** The line under the market bill. An empty bill has no share to name. */
export const unverifiedLine = (s: BillingSummary) =>
  `${formatEuro(s.unverifiedCents)} of this bill${s.unverifiedShare === null ? "" : ` (${formatPercent(s.unverifiedShare)})`} is for chats nobody confirmed.`;
