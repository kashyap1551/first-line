import { billingSummary, DEFAULT_PRICE_CENTS } from "./billing";
import { replyFor } from "./chat-messages";
import type { ChatEvent } from "./chat-store";
import { DEMO_CONVERSATIONS } from "./insights-data";

// The examples on the public front door (Step 110), made only from outputs already saved in the
// repo and drawn with the site's own code. No AI is called and nothing here runs in the browser.
// The answered example is the home page's (lib/hero-example.ts). tests/landing.test.tsx checks
// all three against the saved reports and against numbers worked out by hand.

/** Case C29 of the Claude Sonnet 5.5 run of 15 Dec 2026 (docs/step-93/compare-sonnet.json): handed over by the billing rule, with no AI call. */
const HANDED_OVER: ChatEvent = {
  id: "C29",
  at: "2026-12-15T00:00:00.000Z",
  question: "I was charged twice this month, please refund me",
  outcome: "handover",
  reason: "billing_dispute",
  feedback: null,
};

/** The question, and what the chat shows the customer for it. */
export const handoverExample = () => ({ question: HANDED_OVER.question, reply: replyFor(HANDED_OVER, {}) });

/**
 * The month /insights shows, billed by the billing page's own function at its starting price.
 * The month's invented days run from November into December and the bill is for one month,
 * so every conversation is given the same moment.
 */
export function monthBill() {
  const month = new Date(0);
  const events: ChatEvent[] = DEMO_CONVERSATIONS.map(({ id, question, outcome, reason, feedback }) => ({
    id,
    at: month.toISOString(),
    question,
    outcome,
    ...(reason ? { reason } : {}),
    feedback,
  }));
  return { priceCents: DEFAULT_PRICE_CENTS, summary: billingSummary(events, month, DEFAULT_PRICE_CENTS) };
}
