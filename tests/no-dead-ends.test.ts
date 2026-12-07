import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { accessNeededResponse } from "../lib/access";
import { groqError } from "../lib/ai-errors";
import { answerQuestion, type CallAi } from "../lib/answer";
import { billingSummary } from "../lib/billing";
import { replyFor } from "../lib/chat-messages";
import { eventFromResponse, passToTeam, setFeedback, type ChatEvent } from "../lib/chat-store";
import { articles } from "../lib/help-centre";
import { inbox } from "../lib/team-inbox";

// No dead ends (Step 80, owner decision 7 Dec): every failure ends in a ticket for
// the team, the off-topic reply offers one, and none of it is billed. Fake AI only.
// Wording is copied by hand from Chinmay's approval.

const TEAM =
  "I've passed your question to the Tallyfox team. They reply Monday to Friday, 9:00–17:00 CET, within 1 business day.";
const BUSY_TEXT = "The demo is busy right now.";
const PAUSED_TEXT = "The demo is paused right now.";
const PAUSED_NOTE = "The AI is switched off right now, so this went to a person. Nothing billed.";
const DECLINED_TEXT = "I can only help with questions about Tallyfox. Want me to pass this to the team?";

// No hard-rule word, so it reaches the AI.
const QUESTION = "Can I pay with PayPal?";
const NOW = new Date(2026, 11, 7, 15, 0);
const AT = new Date(2026, 11, 7, 14, 0).toISOString();

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** The answer step's reply, as it arrives in the browser. */
async function serverReply(callAi: CallAi): Promise<unknown> {
  const result = await answerQuestion(QUESTION, { callAi, articles, aiEnabled: "true" });
  return JSON.parse(JSON.stringify(result));
}
const throwing = (error: Error): CallAi => async () => {
  throw error;
};

const AI_FAILURES: [string, () => Promise<unknown>][] = [
  ["the AI is busy (429)", () => serverReply(throwing(groqError(429, {})))],
  ["the AI has a server error (500)", () => serverReply(throwing(groqError(500, {})))],
  ["the AI refuses the key (401)", () => serverReply(throwing(groqError(401, {})))],
  ["the AI can't be reached (network)", () => serverReply(throwing(new TypeError("fetch failed")))],
  [
    "the AI doesn't reply within 15 s (timeout)",
    async () => {
      vi.useFakeTimers();
      const pending = serverReply(() => new Promise<string>(() => {}));
      await vi.advanceTimersByTimeAsync(15_000);
      return pending;
    },
  ],
];

// What the widget has in its hand when its own request fails.
const BROWSER_FAILURES: [string, () => Promise<unknown>][] = [
  ["the browser gets no reply at all, or one that isn't JSON", async () => null],
  ["the site asks for the access code again (401)", () => accessNeededResponse().json()],
  ["the site sends something unexpected", async () => ({ error: "server_error" })],
];

function ticketChecks(event: ChatEvent) {
  expect(event).toMatchObject({ outcome: "handover", summary: QUESTION, question: QUESTION });
  expect(inbox([event]).open).toEqual([event]);
  // Never billed: nothing to click Yes on, and the billing page counts a handover.
  expect(setFeedback([event], event.id, "yes")).toEqual([event]);
  expect(billingSummary([event], NOW, 50)).toMatchObject({
    handedOver: 1,
    notCounted: 0,
    resolved: 0,
    unconfirmed: 0,
    firstLineBillCents: 0,
    marketBillCents: 0,
  });
}

describe("every failure ends in a ticket, and none is billed", () => {
  it.each(AI_FAILURES)("%s: the answer step still says unavailable (so an eval run stops)", async (_name, reply) => {
    expect(await reply()).toEqual({ outcome: "unavailable", message: "Demo busy, try later" });
  });

  it.each([...AI_FAILURES, ...BROWSER_FAILURES])("%s: a ticket with reason ai_unavailable", async (_name, reply) => {
    const event = eventFromResponse("e1", AT, QUESTION, await reply());
    expect(event.reason).toBe("ai_unavailable");
    ticketChecks(event);
    const shown = replyFor(event, {});
    expect(shown.text).toBe(BUSY_TEXT);
    expect(shown.after).toBe(TEAM);
    expect(shown.feedback).toBeUndefined();
  });

  it.each([
    ["the AI's reply can't be read", () => serverReply(async () => "not json")],
    ["the provider rejects the AI's JSON", () => serverReply(throwing(groqError(400, { error: { code: "json_validate_failed" } })))],
  ])("%s: already a ticket (ai_invalid_output)", async (_name, reply) => {
    const event = eventFromResponse("e1", AT, QUESTION, await reply());
    expect(event.reason).toBe("ai_invalid_output");
    ticketChecks(event);
  });

  // Step 80b: switched off on purpose is a dead end too.
  it("the AI is switched off (paused): a ticket with reason ai_paused, never billed", async () => {
    const callAi = vi.fn<CallAi>();
    const result = await answerQuestion(QUESTION, { callAi, articles, aiEnabled: "false" });
    expect(result).toEqual({ outcome: "paused", message: "Demo paused" });
    expect(callAi).not.toHaveBeenCalled();
    const event = eventFromResponse("e1", AT, QUESTION, result);
    expect(event.reason).toBe("ai_paused");
    ticketChecks(event);
    const shown = replyFor(event, {});
    expect(shown.text).toBe(PAUSED_TEXT);
    expect(shown.after).toBe(TEAM);
    expect(shown.note).toBe(PAUSED_NOTE);
  });

  it("rejected input is not a question for the team: no ticket, and not billed", () => {
    const event = eventFromResponse("e1", AT, QUESTION, { outcome: "rejected", message: "m" });
    expect(event.outcome).toBe("rejected");
    expect(inbox([event]).open).toEqual([]);
    expect(billingSummary([event], NOW, 50)).toMatchObject({ notCounted: 1, firstLineBillCents: 0, marketBillCents: 0 });
  });
});

describe("off-topic: Pass to the team", () => {
  const declined = eventFromResponse("e1", AT, QUESTION, { outcome: "declined" });

  it("the reply asks, with the button, and there is no ticket yet", () => {
    const shown = replyFor(declined, {});
    expect(shown.text).toBe(DECLINED_TEXT);
    expect(shown.passButton).toBe("Pass to the team");
    expect(shown.followUp).toBeUndefined();
    expect(inbox([declined]).open).toEqual([]);
  });

  it("a click makes a ticket with reason off_topic_passed and the customer's question", () => {
    const [event] = passToTeam([declined], "e1");
    expect(event).toEqual({ ...declined, outcome: "handover", reason: "off_topic_passed", summary: QUESTION });
    ticketChecks(event);
    expect(billingSummary([event], NOW, 50).offTopic).toBe(0);
  });

  it("after the click: the same reply without the button, then the team line", () => {
    const [event] = passToTeam([declined], "e1");
    const shown = replyFor(event, {});
    expect(shown.text).toBe(DECLINED_TEXT);
    expect(shown.passButton).toBeUndefined();
    expect(shown.followUp?.text).toBe(TEAM);
    expect(shown.followUp?.note.trim().length).toBeGreaterThan(0);
  });

  it("works only on an off-topic reply, and only once", () => {
    const once = passToTeam([declined], "e1");
    expect(passToTeam(once, "e1")).toBe(once);
    expect(passToTeam([declined], "nope")).toEqual([declined]);
    const other = [eventFromResponse("e2", AT, QUESTION, { outcome: "rejected" })];
    expect(passToTeam(other, "e2")).toBe(other);
  });
});
