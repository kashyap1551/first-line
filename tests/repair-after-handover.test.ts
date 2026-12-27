// Step 120 (walk findings 2, 4, 5 and 23): after a handover the chat must not forget it, the
// customer gets something to quote and a day to expect, and the team sees the same.
// Days and times worked out by hand for Europe/Berlin (CET, UTC+1, in December and January).
import { describe, expect, it } from "vitest";
import { answerQuestion } from "../lib/answer";
import { followUpAfterHandover } from "../lib/follow-up";
import { aboutLine, factsLine, handoverLead, reference, replyByDay } from "../lib/handover-info";
import type { ChatEvent } from "../lib/chat-store";
import { matchingRules } from "../lib/rules";

const ID = "3f9a2c10-7b1e-4a55-9a00-000000000000";
const ticket = (fields: Partial<ChatEvent> = {}): ChatEvent => ({
  id: ID,
  // Sunday 27 December 2026, 02:20 in Berlin.
  at: "2026-12-27T01:20:00.000Z",
  question: "I was charged twice",
  outcome: "handover",
  reason: "billing_dispute",
  summary: "I was charged twice",
  feedback: null,
  ...fields,
});
const NOW = new Date("2026-12-27T01:30:00.000Z");

describe("reference and reply-by day", () => {
  it("the reference is the first six letters and digits of the record's id", () => {
    expect(reference(ID)).toBe("FL-3F9A2C");
  });

  it.each([
    // Arrival plus 8 office hours (Monday to Friday, 9:00 to 17:00).
    ["Sunday 02:20", "2026-12-27T01:20:00Z", "Monday 28 December"],
    ["Saturday 12:00", "2026-12-12T11:00:00Z", "Monday 14 December"],
    ["Monday 08:00, before opening", "2026-12-14T07:00:00Z", "Monday 14 December"],
    ["Monday 10:00", "2026-12-14T09:00:00Z", "Tuesday 15 December"],
    ["Monday 20:00", "2026-12-14T19:00:00Z", "Tuesday 15 December"],
    ["Friday 10:00", "2026-12-11T09:00:00Z", "Monday 14 December"],
    ["Friday 18:00", "2026-12-11T17:00:00Z", "Monday 14 December"],
    ["Thursday 31 December 10:00 (holidays not counted)", "2026-12-31T09:00:00Z", "Friday 1 January"],
  ])("%s", (_, at, day) => {
    expect(replyByDay(at)).toBe(day);
  });

  it("an unreadable time gives no day", () => {
    expect(replyByDay("bad date")).toBeNull();
  });

  it("the line the customer and the team both see", () => {
    expect(factsLine(ticket())).toBe("Reference FL-3F9A2C · expect a reply by Monday 28 December.");
  });
});

describe("a first sentence that fits what was passed on", () => {
  it.each([
    [{ reason: "billing_dispute" }, "I'm sorry about that. This is about money, so a person checks it. I can't see your account or change a charge."],
    [{ reason: "privacy_request" }, "This is a privacy request, so a person handles it."],
    [{ reason: "legal_complaint" }, "A complaint like this goes to a person."],
    [{ reason: "asked_for_human", question: "are you a real person?" }, "No, I'm an AI assistant, not a person."],
    [{ reason: "asked_for_human", question: "am I talking to a human?" }, "No, I'm an AI assistant, not a person."],
  ] as const)("%o", (fields, lead) => {
    expect(handoverLead(ticket(fields))).toBe(lead);
  });

  it.each([
    { reason: "asked_for_human", question: "let me speak to a human" },
    { reason: "ai_unsure" },
    { reason: "customer_said_no" },
  ] as const)("none for %o", (fields) => {
    expect(handoverLead(ticket(fields))).toBeNull();
  });

  it("an urgent security handover also says what to do if the steps can't work", () => {
    expect(handoverLead(ticket({ reason: "security", urgent: true, safety_steps: ["x"] }))).toBe(
      "I can't lock the account from here. If you can't sign in or your email address was changed, the steps below may not help. The team has your message marked urgent.",
    );
  });

  it.each([
    [{ reason: "billing_dispute" }, "Charge or refund"],
    [{ reason: "security" }, "Account security"],
    [{ reason: "ai_topic", urgent: true, safety_steps: ["x"] }, "Account security"],
    [{ reason: "account_recovery" }, "Can't get into the account"],
    [{ reason: "ai_topic", urgent: true }, "Can't get into the account"],
    [{ reason: "privacy_request" }, "Personal data"],
    [{ reason: "legal_complaint" }, "Complaint"],
    [{ reason: "asked_for_human" }, "Wants a person"],
    [{ reason: "ai_unsure" }, null],
  ] as const)("the team's topic line for %o", (fields, line) => {
    expect(aboutLine(ticket(fields as Partial<ChatEvent>))).toBe(line);
  });
});

describe("messages that ask after an open handover are answered from the record, without sending", () => {
  const STATUS =
    "Your message is with the Tallyfox team (reference FL-3F9A2C). You don't need to send it again. Expect a reply by Monday 28 December.";

  it.each([
    "how long",
    "HOW LONG???",
    "how long will it take",
    "when will i hear back",
    "any update?",
    "hello??",
    "HELLO??",
    "?????",
    "??",
    "did you get that",
    "are you there",
    "is anyone there",
    "still waiting",
    "what happens now",
    "this is useless",
    "THIS IS USELESS",
  ])("%j", (message) => {
    const events = [ticket()];
    const next = followUpAfterHandover(events, message, NOW, "new");
    expect(next).toEqual([
      ...events,
      { id: "new", at: NOW.toISOString(), question: message, outcome: "smalltalk", message: STATUS, feedback: null },
    ]);
  });

  it.each(["how long is the free trial", "hello", "thanks", "how long until my refund", "how do I send an invoice?"])(
    "%j goes the normal way",
    (message) => {
      expect(followUpAfterHandover([ticket()], message, NOW, "new")).toBeNull();
    },
  );

  it("nothing without a handover, when it is done, or after three days", () => {
    expect(followUpAfterHandover([], "how long", NOW, "new")).toBeNull();
    expect(followUpAfterHandover([ticket({ done: true })], "how long", NOW, "new")).toBeNull();
    expect(followUpAfterHandover([ticket()], "how long", new Date("2026-12-30T01:21:00Z"), "new")).toBeNull();
  });

  it("the newest open handover is the one named", () => {
    const second = ticket({ id: "abcdef12-0000-4000-8000-000000000000", at: "2026-12-27T01:25:00.000Z" });
    const next = followUpAfterHandover([ticket(), second], "how long", NOW, "new");
    expect(next?.at(-1)?.message).toContain("FL-ABCDEF");
  });

  it("the status reply is code's own: nothing in it, or asked for, is a hard rule", async () => {
    for (const message of ["how long", "did you get that", "what happens now", "still waiting"]) {
      expect(matchingRules(message), message).toEqual([]);
    }
    expect(typeof answerQuestion).toBe("function");
  });
});
