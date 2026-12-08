import { describe, expect, it, vi } from "vitest";
import { answerQuestion, type CallAi } from "../lib/answer";
import { replyFor } from "../lib/chat-messages";
import { createEventStore, eventFromResponse, type ChatEvent, type StorageLike } from "../lib/chat-store";
import { articles } from "../lib/help-centre";
import { splitSentences } from "../lib/quote";
import { aiReplyJson } from "./ai-reply";
import { INBOX, inbox, waitingText } from "../lib/team-inbox";
import { A21_STEPS } from "../lib/urgent";

// Urgent handovers (Step 80, owner decision 7 Dec). Code decides; the AI is a fake.
// Wording is copied by hand from Chinmay's approval, and the steps from article A21.

const RESET = 'If you forgot your password, click "Forgot password" on the sign-in page.';
const TWO_FACTOR = "To turn on two-factor authentication, go to Settings → Security and connect an authenticator app.";
const STEPS = [RESET, TWO_FACTOR];

const TEAM =
  "I've passed your question to the Tallyfox team. They reply Monday to Friday, 9:00–17:00 CET, within 1 business day.";
// Wording approved 8 Dec (Step 80b).
const SECURITY_TEXT = "This looks urgent, so the team will see it first. While you wait, secure your account:";
const LOST_ACCESS_TEXT =
  "This looks urgent, so the team will see it first. They will help you get back into your account.";

const AT = "2026-12-07T10:00:00.000Z";
// No hard-rule word, so these reach the AI.
const PASSWORD_CHANGED = "I got an email saying my password was changed, but it wasn't me.";
const OLD_PHONE = "My authenticator app was on my old phone, which I sold.";

const aiTopic = (topic: string) =>
  vi.fn<CallAi>(async () =>
    aiReplyJson({
      status: "needs_human",
      language: "en",
      answer: "",
      cited_ids: [],
      quote: "",
      handover_summary: "",
      unanswered: "",
      topic,
    }),
  );
const ask = (question: string, callAi: CallAi = aiTopic("none")) =>
  answerQuestion(question, { callAi, articles, aiEnabled: "true" });
const handover = (reason: string, summary: string, extra: object = {}) => ({
  outcome: "handover",
  reason,
  summary,
  ...extra,
});
const WITH_STEPS = { urgent: true, safety_steps: STEPS };

describe("the answer step marks urgent handovers", () => {
  it("security hard rule: urgent, with A21's two steps, 0 AI calls", async () => {
    const ai = aiTopic("none");
    const question = "I think someone hacked my account";
    expect(await ask(question, ai)).toEqual(handover("security", question, WITH_STEPS));
    expect(ai).toHaveBeenCalledTimes(0);
  });

  it("lost two-factor access (hard rule): urgent, without the steps, 0 AI calls", async () => {
    const ai = aiTopic("none");
    const question = "I lost my authenticator app";
    expect(await ask(question, ai)).toStrictEqual(handover("account_recovery", question, { urgent: true }));
    expect(ai).toHaveBeenCalledTimes(0);
  });

  it("topic check security: urgent, with the steps", async () => {
    expect(await ask(PASSWORD_CHANGED, aiTopic("security"))).toEqual(
      handover("ai_topic", PASSWORD_CHANGED, WITH_STEPS),
    );
  });

  it("topic check account_recovery: urgent, without the steps", async () => {
    expect(await ask(OLD_PHONE, aiTopic("account_recovery"))).toStrictEqual(
      handover("ai_topic", OLD_PHONE, { urgent: true }),
    );
  });

  it.each(["billing_dispute", "asked_for_human", "privacy_request", "legal_complaint"])(
    "topic check %s: not urgent",
    async (topic) => {
      expect(await ask(PASSWORD_CHANGED, aiTopic(topic))).toStrictEqual(handover("ai_topic", PASSWORD_CHANGED));
    },
  );

  it.each([
    ["billing_dispute", "I was charged twice"],
    ["asked_for_human", "Can I talk to a real person?"],
    ["privacy_request", "Please delete my data."],
    ["legal_complaint", "My lawyer will write to you."],
  ])("hard rule %s: not urgent", async (rule, question) => {
    expect(await ask(question)).toStrictEqual(handover(rule, question));
  });

  it("billing and security words together: billing is the reason (it comes first), still urgent with the steps", async () => {
    const question = "Someone stole my card and I want a refund.";
    expect(await ask(question)).toEqual(handover("billing_dispute", question, WITH_STEPS));
  });

  it("a security word and lost two-factor access together: urgent, without the steps", async () => {
    const question = "Someone accessed my account and I lost my 2FA.";
    expect(await ask(question)).toStrictEqual(handover("security", question, { urgent: true }));
  });

  it("a stolen authenticator phone gets the lost-access reply: urgent, no safety steps", async () => {
    const question = "My phone with the authenticator app was stolen";
    const result = await ask(question);
    expect(result).toStrictEqual(handover("security", question, { urgent: true }));
    const reply = replyFor(eventFromResponse("x", AT, question, result), {});
    expect(reply.text).toBe(LOST_ACCESS_TEXT);
    expect(reply.steps).toBeUndefined();
    expect(reply.after).toBe(TEAM);
  });

  // Step 81b (owner decision 8 Dec): the pause switch comes after the hard rules.
  it("while the AI is switched off, a security message is still urgent, with the steps", async () => {
    const ai = aiTopic("none");
    const question = "I think someone hacked my account";
    const result = await answerQuestion(question, { callAi: ai, articles, aiEnabled: "false" });
    expect(result).toEqual(handover("security", question, WITH_STEPS));
    expect(ai).toHaveBeenCalledTimes(0);
    const reply = replyFor(eventFromResponse("x", AT, question, result), {});
    expect(reply.text).toBe(SECURITY_TEXT);
    expect(reply.steps).toEqual(STEPS);
    expect(reply.after).toBe(TEAM);
  });

  it("while the AI is switched off, lost two-factor access is still urgent", async () => {
    const question = "I lost my authenticator app";
    const result = await answerQuestion(question, { callAi: aiTopic("none"), articles, aiEnabled: "false" });
    expect(result).toStrictEqual(handover("account_recovery", question, { urgent: true }));
  });

  it("the steps are the product's A21_STEPS: whole sentences of article A21", () => {
    expect([...A21_STEPS]).toEqual(STEPS);
    const sentences = splitSentences(articles.find((a) => a.id === "A21")!.body);
    for (const step of STEPS) expect(sentences).toContain(step);
  });
});

describe("the browser keeps urgent and the steps", () => {
  it("from the reply, and again after a reload from browser storage", () => {
    const event = eventFromResponse("x", AT, "q", handover("security", "q", WITH_STEPS));
    expect(event).toMatchObject({ outcome: "handover", ...WITH_STEPS });

    const saved = new Map<string, string>();
    const storage: StorageLike = {
      getItem: (key) => saved.get(key) ?? null,
      setItem: (key, value) => void saved.set(key, value),
      removeItem: (key) => void saved.delete(key),
    };
    createEventStore(() => storage).save([event]);
    expect(createEventStore(() => storage).load()).toEqual([event]);
  });
});

const stored = (fields: Partial<ChatEvent> = {}): ChatEvent => ({
  id: "e1",
  at: AT,
  question: "q",
  outcome: "handover",
  reason: "security",
  summary: "q",
  feedback: null,
  ...fields,
});

describe("what the customer reads (wording approved 7 Dec)", () => {
  it("security: the urgent line, A21's two steps as a list, then the team line", () => {
    const reply = replyFor(stored({ urgent: true, safety_steps: STEPS }), {});
    expect(reply.text).toBe(SECURITY_TEXT);
    expect(reply.steps).toEqual(STEPS);
    expect(reply.after).toBe(TEAM);
  });

  it("lost two-factor access: the urgent line, then the team line, no list", () => {
    const reply = replyFor(stored({ reason: "account_recovery", urgent: true }), {});
    expect(reply.text).toBe(LOST_ACCESS_TEXT);
    expect(reply.steps).toBeUndefined();
    expect(reply.after).toBe(TEAM);
  });

  it("an ordinary handover is still just the team line", () => {
    const reply = replyFor(stored({ reason: "billing_dispute" }), {});
    expect(reply.text).toBe(TEAM);
    expect(reply.steps).toBeUndefined();
    expect(reply.after).toBeUndefined();
  });
});

describe("team inbox: urgent items first, and how long each has waited", () => {
  const at = (hour: string) => `2026-12-07T${hour}:00.000Z`;
  const ev = (id: string, hour: string, fields: Partial<ChatEvent> = {}) => stored({ id, at: at(hour), ...fields });
  const list = [
    ev("urgent-old", "08:00", { urgent: true }),
    ev("normal-old", "09:00"),
    ev("urgent-new", "10:00", { urgent: true }),
    ev("normal-new", "11:00"),
    ev("done-normal", "11:30", { done: true }),
    ev("done-urgent", "07:00", { done: true, urgent: true }),
  ];

  it("open: urgent items first, newest first within each part", () => {
    expect(inbox(list).open.map((e) => e.id)).toEqual(["urgent-new", "urgent-old", "normal-new", "normal-old"]);
  });

  it("done: urgent items first too", () => {
    expect(inbox(list).done.map((e) => e.id)).toEqual(["done-urgent", "done-normal"]);
  });

  it("the label says Urgent", () => {
    expect(INBOX.urgent).toBe("Urgent");
  });

  it.each([
    [0, "Waiting 0 min"],
    [59_999, "Waiting 0 min"],
    [5 * 60_000, "Waiting 5 min"],
    [59 * 60_000 + 59_000, "Waiting 59 min"],
    [60 * 60_000, "Waiting 1 h"],
    [2 * 3_600_000 + 59 * 60_000, "Waiting 2 h"],
    [50 * 3_600_000, "Waiting 50 h"],
    // A clock that is a little behind never shows a negative wait.
    [-60_000, "Waiting 0 min"],
  ])("%i ms after its stored time: %s", (ms, text) => {
    expect(waitingText(AT, new Date(Date.parse(AT) + ms))).toBe(text);
  });
});
