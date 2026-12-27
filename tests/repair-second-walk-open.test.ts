// Back to Part 5 after the second walk (night of 27 Dec): the parts of the open 3s and 4 that
// plain code can repair. Expected values worked out by hand from the team's office hours
// (A25: Monday to Friday, 9:00 to 17:00 CET; in December that is UTC+1).
import { describe, expect, it } from "vitest";
import { AGENTS, createEventStore, setTakenBy, untaken, type ChatEvent } from "../lib/chat-store";
import { officeLine } from "../lib/handover-info";

const OUTSIDE = (day: string) => `You wrote outside office hours: the team is next in on ${day} at 9:00 CET.`;
const DURING = "You wrote during office hours (Monday to Friday, 9:00–17:00 CET).";

describe("when somebody will next be there", () => {
  it.each([
    ["Sunday midday", "2026-12-27T10:00:00.000Z", OUTSIDE("Monday 28 December")],
    ["Monday 8:00, before opening", "2026-12-28T07:00:00.000Z", OUTSIDE("Monday 28 December")],
    ["Monday 9:00, open", "2026-12-28T08:00:00.000Z", DURING],
    ["Monday 16:59, open", "2026-12-28T15:59:00.000Z", DURING],
    ["Monday 17:00, closed", "2026-12-28T16:00:00.000Z", OUTSIDE("Tuesday 29 December")],
    ["Friday evening", "2026-12-18T17:00:00.000Z", OUTSIDE("Monday 21 December")],
    ["a summer Monday 9:00", "2027-07-05T07:00:00.000Z", DURING],
  ])("%s", (_, at, line) => {
    expect(officeLine(at)).toBe(line);
  });

  it("says nothing for a time it can't read", () => {
    expect(officeLine("soon")).toBeNull();
  });
});

const ticket = (id: string, more: Partial<ChatEvent> = {}) => ({
  id,
  at: "2026-12-22T09:00:00.000Z",
  question: "My payout is missing",
  outcome: "handover",
  reason: "billing_dispute",
  cited_ids: [],
  feedback: null,
  ...more,
}) as ChatEvent;

describe("who has a ticket", () => {
  it("is one of three", () => {
    expect(AGENTS).toEqual(["Agent 1", "Agent 2", "Agent 3"]);
  });

  it("is set, changed and given back", () => {
    const taken = setTakenBy([ticket("a")], "a", "Agent 2");
    expect(taken[0].takenBy).toBe("Agent 2");
    expect(setTakenBy(taken, "a", "Agent 3")[0].takenBy).toBe("Agent 3");
    expect("takenBy" in setTakenBy(taken, "a", null)[0]).toBe(false);
  });

  it("is only for handovers, and only those three", () => {
    const answered = [ticket("a", { outcome: "answered" })];
    expect(setTakenBy(answered, "a", "Agent 1")).toBe(answered);
    const open = [ticket("a")];
    expect(setTakenBy(open, "a", "Mallory")).toBe(open);
    expect(setTakenBy(open, "zz", "Agent 1")).toBe(open);
  });

  it("survives a reload", () => {
    const data = new Map<string, string>();
    const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
    createEventStore(() => storage).save(setTakenBy([ticket("a")], "a", "Agent 1"));
    expect(createEventStore(() => storage).load()[0].takenBy).toBe("Agent 1");
  });

  it("the inbox counts the open tickets nobody has", () => {
    const events = [ticket("a"), ticket("b", { takenBy: "Agent 1" }), ticket("c", { done: true }), ticket("d", { outcome: "answered" })];
    expect(untaken(events)).toBe(1);
  });
});
