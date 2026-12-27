// Step 122, from the second walk: a handover promised a reply, and nothing could send one.
// The team can now write one in the inbox; it shows in the customer's chat (same browser,
// nothing sent to a server). Also: what a status question says after a handover.
import { describe, expect, it } from "vitest";
import { addReply, createEventStore, repliesAfter, REPLY_MAX, type ChatEvent } from "../lib/chat-store";
import { chatAround } from "../lib/team-inbox";
import { followUpAfterHandover, isFromRecord } from "../lib/follow-up";

const AT = "2026-12-22T09:00:00.000Z"; // Tuesday, 10:00 in Berlin
const NOW = new Date("2026-12-22T09:05:00.000Z");
const ticket = (id: string, more: Partial<ChatEvent> = {}): ChatEvent => ({
  id,
  at: AT,
  question: "I was charged twice",
  outcome: "handover",
  reason: "billing_dispute",
  summary: "I was charged twice",
  feedback: null,
  ...more,
});
const status = (events: ChatEvent[], message: string) => followUpAfterHandover(events, message, NOW, "new")?.at(-1)?.message;

describe("the team's reply", () => {
  const later = "2026-12-22T11:00:00.000Z";

  it("is kept on the handover, trimmed, with its time", () => {
    const [done] = addReply([ticket("aaaaaa")], "aaaaaa", "  The second charge is refunded.  ", later);
    expect(done.teamReply).toEqual({ text: "The second charge is refunded.", at: later });
  });

  it("is refused when empty, too long, a second one, or not on a handover", () => {
    const events = [ticket("aaaaaa"), ticket("b", { outcome: "smalltalk" }), ticket("c", { teamReply: { text: "x", at: later } })];
    expect(REPLY_MAX).toBe(500);
    expect(addReply(events, "aaaaaa", "   ", later)).toBe(events);
    expect(addReply(events, "aaaaaa", "x".repeat(501), later)).toBe(events);
    expect(addReply(events, "b", "hello", later)).toBe(events);
    expect(addReply(events, "c", "another", later)).toBe(events);
    expect(addReply(events, "nobody", "hello", later)).toBe(events);
  });

  it("is still there after the record is read back from the browser", () => {
    const events = addReply([ticket("aaaaaa")], "aaaaaa", "Refunded.", later);
    const store = createEventStore(() => ({ getItem: () => JSON.stringify(events), setItem: () => {}, removeItem: () => {} }));
    expect(store.load()[0].teamReply?.text).toBe("Refunded.");
  });
});

describe("asking after a handover", () => {
  it.each(["HOW LONG IS THIS GOING TO TAKE", "how long is it going to take?", "how much longer"])("%s is answered from the record", (message) => {
    expect(status([ticket("aaaaaa")], message)).toContain("reference FL-AAAAAA");
  });

  it("names every open reference, so none drops away", () => {
    expect(status([ticket("aaaaaa"), ticket("bbbbbb")], "any update?")).toBe(
      "Your messages are with the Tallyfox team (references FL-AAAAAA and FL-BBBBBB). You don't need to send them again. Expect a reply by Wednesday 23 December.",
    );
  });

  it("says urgent, and the office hours, when something urgent is open", () => {
    expect(status([ticket("aaaaaa", { urgent: true, reason: "security" })], "hello?? is anyone there")).toBe(
      "Your message is with the Tallyfox team (reference FL-AAAAAA), marked urgent. You don't need to send it again. The team works Monday to Friday, 9:00 to 17:00 CET. Expect a reply by Wednesday 23 December.",
    );
  });

  it("knows its own reply from small talk, so it isn't called that", () => {
    expect(isFromRecord(status([ticket("aaaaaa")], "any update?")!)).toBe(true);
    expect(isFromRecord("I'm here to help with Tallyfox. What would you like to know?")).toBe(false);
  });

  it("points to the reply once the team has written one", () => {
    const events = addReply([ticket("aaaaaa")], "aaaaaa", "Refunded.", "2026-12-22T09:02:00.000Z");
    expect(status(events, "any update?")).toBe("The team has replied above (reference FL-AAAAAA).");
  });
});

describe("where a reply shows in the chat: at its own time, so a new one is at the end", () => {
  const at = (id: string, time: string, more: Partial<ChatEvent> = {}) => ticket(id, { at: `2026-12-22T${time}:00.000Z`, ...more });
  const reply = (time: string) => ({ teamReply: { text: "Done.", at: `2026-12-22T${time}:00.000Z` } });
  const shown = (events: ChatEvent[]) => events.map((_, i) => repliesAfter(events, i).map((e) => e.id));

  it("after everything written before it", () => {
    expect(shown([at("a", "09:00", reply("09:30")), at("b", "09:10"), at("c", "09:20")])).toEqual([[], [], ["a"]]);
  });

  it("before what was written later", () => {
    expect(shown([at("a", "09:00", reply("09:05")), at("b", "09:10")])).toEqual([["a"], []]);
  });

  it("two replies in the order they were written", () => {
    expect(shown([at("a", "09:00", reply("09:30")), at("b", "09:10", reply("09:20"))])).toEqual([[], ["b", "a"]]);
  });

  it("is never lost, even if the browser's clock went back", () => {
    expect(shown([at("a", "09:00", reply("08:00")), at("b", "09:10")])).toEqual([["a"], []]);
  });
});

describe("the context on a ticket stays short, however long the chat", () => {
  it("shows at most the five messages written after it", () => {
    const events = Array.from({ length: 2000 }, (_, i) => ticket(`e${i}`));
    expect(chatAround(events, "e0").after.map((e) => e.id)).toEqual(["e1", "e2", "e3", "e4", "e5"]);
  });
});
