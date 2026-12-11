import { describe, expect, it } from "vitest";
import { billingSummary } from "../lib/billing";
import type { ChatEvent } from "../lib/chat-store";
import { demoConversations, funnel, reasonsByWeek, share, topTopics, WEEKS, type Conversation, type DemoRow } from "../lib/insights";
import { DEMO_CONVERSATIONS } from "../lib/insights-data";

// Step 93: the Insights page. Code counts; every number here was worked out by hand.

const row = (id: string, outcome: DemoRow["outcome"], reason: string | null = null): DemoRow => ({ id, outcome, reason });
const cases = (ids: string[]) => ids.map((id) => ({ id, question: `question ${id}` }));

// A made-up run: C02 "Did you mean" and C04 small talk are not questions. The answered ones, in
// order, are C01 C06 C07 C08 C09 C10 C11 C12: the first six get Yes, the seventh No, the eighth nothing.
const MINI: DemoRow[] = [
  row("C01", "answered"),
  row("C02", "clarify"),
  row("C03", "handover", "billing_dispute"),
  row("C04", "smalltalk"),
  row("C05", "declined"),
  ...["C06", "C07", "C08", "C09", "C10", "C11", "C12"].map((id) => row(id, "answered")),
];

describe("the demo set", () => {
  const demo = demoConversations(MINI, cases(MINI.map((r) => r.id)));
  const by = Object.fromEntries(demo.map((c) => [c.id, c]));

  it("keeps only questions: small talk and Did you mean are left out", () => {
    expect(demo.map((c) => c.id)).toEqual(["C01", "C03", "C05", "C06", "C07", "C08", "C09", "C10", "C11", "C12"]);
    expect(by.C03.question).toBe("question C03");
  });

  it("invents the clicks the same way every time: 6 Yes, 1 No, 3 silent in every 10 answers", () => {
    expect(demo.filter((c) => c.feedback === "yes").map((c) => c.id)).toEqual(["C01", "C06", "C07", "C08", "C09", "C10"]);
    // No turns it into a handover, as on the billing page.
    expect(by.C11).toMatchObject({ outcome: "handover", reason: "customer_said_no", feedback: "no" });
    expect(by.C12).toMatchObject({ outcome: "answered", feedback: null });
  });

  it("invents a day from the case number, between 13 November and 10 December", () => {
    // C01: 11 days after 13 Nov. C03: 33 mod 28 = 5. C05: 55 mod 28 = 27, the last day.
    expect(by.C01.day).toBe("2026-11-24");
    expect(by.C03.day).toBe("2026-11-18");
    expect(by.C05.day).toBe("2026-12-10");
  });

  it("keeps a follow-up's earlier question", () => {
    const [c] = demoConversations([row("C01", "answered")], [{ id: "C01", question: "and the price?", history: [{ question: "Do you have a Team plan?" }] }]);
    expect(c.earlier).toBe("Do you have a Team plan?");
  });
});

const conversation = (over: Partial<Conversation>): Conversation => ({
  id: "C01",
  question: "q",
  outcome: "answered",
  feedback: null,
  day: "2026-11-13",
  ...over,
});

describe("the funnel", () => {
  const list = [
    conversation({ feedback: "yes" }),
    conversation({ feedback: "yes" }),
    conversation({}),
    conversation({ outcome: "handover", reason: "security" }),
    conversation({ outcome: "handover", reason: "customer_said_no", feedback: "no" }),
    conversation({ outcome: "declined" }),
  ];

  it("asked, answered, confirmed Yes, handed over, unverified, and off-topic", () => {
    expect(funnel(list)).toEqual({ asked: 6, answered: 3, confirmed: 2, handedOver: 2, unverified: 1, offTopic: 1 });
  });

  it("counts the way the billing page counts", () => {
    const events = list.map((c, i) => ({ ...c, id: String(i), at: "2026-11-13T12:00:00Z" })) as ChatEvent[];
    const bill = billingSummary(events, new Date("2026-11-20T12:00:00Z"), 50);
    const f = funnel(list);
    expect([f.asked, f.confirmed, f.unverified, f.handedOver, f.offTopic]).toEqual([
      bill.billable,
      bill.resolved,
      bill.unconfirmed,
      bill.handedOver,
      bill.offTopic,
    ]);
  });

  it("shares are whole percents of what was asked", () => {
    expect(share(2, 6)).toBe(33);
    expect(share(0, 0)).toBe(0);
  });
});

describe("handover reasons over time", () => {
  const list = [
    conversation({ outcome: "handover", reason: "security", day: "2026-11-13" }),
    conversation({ outcome: "handover", reason: "security", day: "2026-11-19" }),
    conversation({ outcome: "handover", reason: "ai_unsure", day: "2026-11-20" }),
    conversation({ outcome: "handover", reason: "security", day: "2026-12-10" }),
    conversation({ outcome: "answered", day: "2026-12-10" }),
  ];

  it("has the four weeks of the demo month", () => {
    expect(WEEKS).toEqual(["13–19 Nov", "20–26 Nov", "27 Nov – 3 Dec", "4–10 Dec"]);
  });

  it("counts each reason by week, most frequent first, with the team's wording", () => {
    expect(reasonsByWeek(list)).toEqual([
      { reason: "security", label: "Hard rule: possible security problem (no AI used)", weeks: [2, 0, 0, 1], total: 3 },
      { reason: "ai_unsure", label: "AI couldn't answer from the help articles", weeks: [0, 1, 0, 0], total: 1 },
    ]);
  });
});

describe("top topics", () => {
  const list = ["C01", "C02", "C03", "C04", "C05"].map((id) => conversation({ id }));

  it("counts the labels, most frequent first, with unlabelled ones last", () => {
    const labels = { C01: { label: "Billing" }, C02: { label: "Invoices" }, C03: { label: "Billing" } };
    expect(topTopics(list, labels)).toEqual([
      { topic: "Billing", count: 2 },
      { topic: "Invoices", count: 1 },
      { topic: null, count: 2 },
    ]);
  });

  it("with no labels yet, everything is unlabelled", () => {
    expect(topTopics(list, {})).toEqual([{ topic: null, count: 5 }]);
  });
});

describe("the real demo set (counted run 2 of 10 December)", () => {
  // From the report: 125 rows = 59 answered + 44 handed over + 7 off-topic + 7 Did you mean + 8 small talk.
  // So 110 questions. Of the 59 answers: 36 Yes, 6 No (become handovers), 17 silent.
  it("has 110 questions: 53 answered, 36 confirmed, 50 handed over, 17 unverified, 7 off-topic", () => {
    expect(funnel(DEMO_CONVERSATIONS)).toEqual({ asked: 110, answered: 53, confirmed: 36, handedOver: 50, unverified: 17, offTopic: 7 });
  });

  it("has the 50 handovers by reason", () => {
    const totals = Object.fromEntries(reasonsByWeek(DEMO_CONVERSATIONS).map((r) => [r.reason, r.total]));
    expect(totals).toEqual({
      ai_topic: 13,
      ai_unsure: 8,
      billing_dispute: 6,
      asked_for_human: 6,
      customer_said_no: 6,
      security: 3,
      language_not_supported: 3,
      account_recovery: 2,
      quote_not_found: 2,
      privacy_request: 1,
    });
    for (const r of reasonsByWeek(DEMO_CONVERSATIONS)) expect(r.weeks.reduce((a, b) => a + b, 0)).toBe(r.total);
  });
});
