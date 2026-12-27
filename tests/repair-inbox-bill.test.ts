// Step 120 (walk findings 1, 3, 12, 14, 15 and 45): the team sees the chat around a handover,
// a follow-up to an urgent message stays on top, the payer sees every billed chat, and a saved
// record with an unreadable time is dropped. Expected results worked out by hand.
import { describe, expect, it } from "vitest";
import { billedChats, handedOverChats, monthName } from "../lib/billing";
import { createEventStore, STORAGE_KEY, type ChatEvent, type StorageLike } from "../lib/chat-store";
import { chatAround, followsUrgent, inbox } from "../lib/team-inbox";

const at = (time: string) => `2026-12-14T${time}:00.000Z`;
const ev = (id: string, time: string, fields: Partial<ChatEvent> = {}): ChatEvent => ({
  id,
  at: at(time),
  question: `q ${id}`,
  outcome: "handover",
  reason: "ai_unsure",
  summary: `q ${id}`,
  feedback: null,
  ...fields,
});
const answered = (id: string, time: string, feedback: ChatEvent["feedback"]) =>
  ev(id, time, { outcome: "answered", reason: undefined, answer: "a", feedback });

describe("the chat around a handover", () => {
  const events = ["a", "b", "c", "d", "e", "f"].map((id, i) => ev(id, `10:0${i}`));

  it("the three messages before it, oldest first, and everything after it", () => {
    const around = chatAround(events, "e");
    expect(around.before.map((e) => e.id)).toEqual(["b", "c", "d"]);
    expect(around.after.map((e) => e.id)).toEqual(["f"]);
  });

  it("the first message has nothing before it", () => {
    expect(chatAround(events, "a").before).toEqual([]);
    expect(chatAround(events, "a").after.map((e) => e.id)).toEqual(["b", "c", "d", "e", "f"]);
  });

  it("an unknown id has neither", () => {
    expect(chatAround(events, "zz")).toEqual({ before: [], after: [] });
  });
});

describe("a follow-up to an urgent message", () => {
  const urgent = ev("urgent", "10:00", { urgent: true });
  const soon = ev("soon", "10:20");
  const later = ev("later", "10:45");

  it("within 30 minutes of an open urgent handover it counts as urgent too", () => {
    expect(followsUrgent([urgent, soon, later], "soon")).toBe(true);
    expect(followsUrgent([urgent, soon, later], "later")).toBe(false);
    expect(followsUrgent([urgent, soon, later], "urgent")).toBe(false);
  });

  it.each(["billing_dispute", "privacy_request", "legal_complaint"] as const)("not a message with its own topic (%s)", (reason) => {
    expect(followsUrgent([urgent, ev("soon", "10:20", { reason })], "soon")).toBe(false);
  });

  it("not once the urgent one is done, and not before it", () => {
    expect(followsUrgent([{ ...urgent, done: true }, soon], "soon")).toBe(false);
    expect(followsUrgent([ev("earlier", "09:50"), urgent], "earlier")).toBe(false);
  });

  it("it sorts with the urgent ones, above newer messages that are not", () => {
    const other = ev("other", "12:00");
    expect(inbox([urgent, soon, other]).open.map((e) => e.id)).toEqual(["soon", "urgent", "other"]);
  });
});

describe("the bill lists what it counts", () => {
  const now = new Date("2026-12-14T12:00:00Z");
  const events = [
    answered("yes1", "10:00", "yes"),
    answered("silent", "10:01", null),
    ev("handover", "10:02"),
    answered("yes2", "10:03", "yes"),
    { ...answered("lastMonth", "10:00", "yes"), at: "2026-11-14T10:00:00.000Z" },
  ];

  it("billed: this month's chats with a Yes, newest first", () => {
    expect(billedChats(events, now).map((e) => e.id)).toEqual(["yes2", "yes1"]);
  });

  it("handed over: this month's handovers", () => {
    expect(handedOverChats(events, now).map((e) => e.id)).toEqual(["handover"]);
  });

  it("the month is named", () => {
    expect(monthName(now)).toBe("December 2026");
  });
});

describe("a saved record with an unreadable time", () => {
  it("is dropped, and the rest is kept", () => {
    const good = ev("good", "10:00");
    const storage: StorageLike = {
      getItem: (key) => (key === STORAGE_KEY ? JSON.stringify([good, { ...good, id: "bad", at: "bad date" }]) : null),
      setItem: () => {},
      removeItem: () => {},
    };
    expect(createEventStore(() => storage).load()).toEqual([good]);
  });
});
