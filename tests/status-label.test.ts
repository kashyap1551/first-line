import { describe, expect, it } from "vitest";
import { billingSummary } from "../lib/billing";
import type { ChatEvent } from "../lib/chat-store";
import { STATUS_LABELS, statusOf } from "../lib/status-label";

// Step 87: the small dot and label on a reply (and in the billing list). The colour
// meanings: accent = confirmed, amber = unverified, indigo = handed to the team.
// The labels are new words, "Chinmay via reviewer, 9 Dec". What counts as which is
// the billing page's own rule (lib/billing.ts), so the two can never disagree.

const event = (changes: Partial<ChatEvent>): ChatEvent => ({
  id: "e",
  at: "2026-12-09T10:00:00.000Z",
  question: "A question",
  outcome: "answered",
  feedback: null,
  ...changes,
});

describe("statusOf", () => {
  it("the three labels", () => {
    // Step 129: "Waiting for your Yes or No" in place of "Unverified" (the reviewer's yes, an AI, 28 Dec).
    expect(STATUS_LABELS).toEqual({ confirmed: "Confirmed", unverified: "Waiting for your Yes or No", handover: "Handed to the team" });
  });

  it("an answer the customer confirmed", () => {
    expect(statusOf(event({ feedback: "yes" }))).toEqual({ kind: "confirmed", label: "Confirmed" });
  });

  it("an answer nobody confirmed", () => {
    expect(statusOf(event({ feedback: null }))).toEqual({ kind: "unverified", label: "Waiting for your Yes or No" });
  });

  it("a question handed to the team, whatever the reason", () => {
    expect(statusOf(event({ outcome: "handover", reason: "ai_unsure" }))).toEqual({ kind: "handover", label: "Handed to the team" });
    expect(statusOf(event({ outcome: "handover", reason: "customer_said_no" }))).toEqual({ kind: "handover", label: "Handed to the team" });
  });

  it.each(["declined", "smalltalk", "clarify", "unavailable", "paused"] as const)("%s has no label: it is neither billed nor handed over", (outcome) => {
    expect(statusOf(event({ outcome }))).toBeNull();
  });

  it("agrees with the billing page on a mixed month", () => {
    const events = [
      event({ id: "1", feedback: "yes" }),
      event({ id: "2", feedback: "yes" }),
      event({ id: "3" }),
      event({ id: "4", outcome: "handover", reason: "billing_dispute" }),
      event({ id: "5", outcome: "handover", reason: "customer_said_no" }),
      event({ id: "6", outcome: "declined" }),
      event({ id: "7", outcome: "smalltalk" }),
    ];
    const kinds = events.map((e) => statusOf(e)?.kind);
    const s = billingSummary(events, new Date("2026-12-09T12:00:00.000Z"), 50);
    expect(kinds.filter((k) => k === "confirmed")).toHaveLength(s.resolved); // 2
    expect(kinds.filter((k) => k === "unverified")).toHaveLength(s.unconfirmed); // 1
    expect(kinds.filter((k) => k === "handover")).toHaveLength(s.handedOver); // 2
  });
});
