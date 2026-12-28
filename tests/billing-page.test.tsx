import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { BillingView } from "../app/team/billing/billing-view";
import { BILLING } from "../lib/billing";
import type { ChatEvent } from "../lib/chat-store";
import { INSIGHTS } from "../lib/insights-copy";

// Step 98 (16 Dec, walk issue B1, major): the idea "the customer did not click Yes" had a different name on
// every screen ("Unconfirmed (silent)" on Billing, "Unverified (no click)" on Insights, "Unverified" on a
// chat's label). The Billing tile and the bill's formula now say what Insights and the labels say.
// The page is drawn from a hand-built record (no browser, no network, no AI call).

const NOW = new Date(2026, 10, 28, 15, 0); // 28 Nov 2026, 15:00 local time
const at = (day: number) => new Date(2026, 10, day, 10).toISOString();
const answer = { answer: "an answer", cited_ids: ["A04"], quote: "PayPal is not accepted." };

// By hand: 1 answered and confirmed Yes, 2 answered with no click. So resolved 1, unverified 2.
// At 0.50: FirstLine bill = 1 × €0.50 = €0.50; "silence counts too" bill = (1 + 2) × €0.50 = €1.50;
// the unverified part = 2 × €0.50 = €1.00 = 1.00 / 1.50 = 66.7%, shown as 67%.
const EVENTS: ChatEvent[] = [
  { id: "e1", at: at(2), question: "question 1", outcome: "answered", feedback: "yes", ...answer },
  { id: "e2", at: at(3), question: "question 2", outcome: "answered", feedback: null, ...answer },
  { id: "e3", at: at(4), question: "question 3", outcome: "answered", feedback: null, ...answer },
];

vi.mock("../app/components/use-events", () => ({
  useEvents: () => EVENTS,
  formatTime: () => "28 Nov 2026, 10:00",
}));

const textOf = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

describe("/team/billing: one name for 'the customer did not confirm' (Step 98, walk issue B1)", () => {
  // Drawn after the clock is set to 28 Nov 2026, so the three events are "this month".
  let text = "";
  beforeAll(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    text = textOf(renderToStaticMarkup(<BillingView />));
  });
  afterAll(() => vi.useRealTimers());

  it("the count tile is called 'Waiting for a Yes or No' (Step 129), the same words as on Insights, and shows 2", () => {
    expect(BILLING.tiles.unconfirmed).toBe("Waiting for a Yes or No");
    expect(BILLING.tiles.unconfirmed).toBe(INSIGHTS.funnel.unverified);
    expect(text).toContain("Resolved (billed) 1 Waiting for a Yes or No 2 Handed over");
  });

  it("the formula under the 'Silence counts too' bill says 'waiting' too: (1 resolved + 2 waiting) × €0.50 = €1.50", () => {
    expect(text).toContain("Silence counts too");
    expect(text).toContain("(1 resolved + 2 waiting) × €0.50");
    expect(text).toContain("€1.50");
  });

  it("the heading and the line under the market bill keep their words (2 waiting chats, €1.00 or 67% of the bill)", () => {
    expect(text).toContain("Chats waiting for a Yes or No (2)");
    expect(text).toContain("€1.00 of this bill (67%) is for chats nobody confirmed.");
  });

  it("neither 'unconfirmed' nor 'unverified' is on the page anywhere", () => {
    expect(text.toLowerCase()).not.toMatch(/unconfirmed|unverified/);
  });
});
