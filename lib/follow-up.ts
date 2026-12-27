import type { ChatEvent } from "./chat-store";
import { reference, replyByDay } from "./handover-info";
import { bareWords, openerKind } from "./openers";

// After a handover the chat must not forget it (Step 120, walk finding 2): a message that only
// asks after it is answered from the record, in the browser. Nothing is sent, counted or billed.
// Words are DRAFT (docs/WORDS-1227.md).

const OPEN_FOR_MS = 3 * 24 * 60 * 60 * 1000;

const ASKS_AFTER = new Set([
  "how long", "how long will it take", "how long does it take", "how long will this take", "when",
  "when will they reply", "when will i hear back", "when will someone reply", "any update", "any news",
  "did you get that", "did you get my message", "what happens now", "what now", "still waiting",
  "i m still waiting", "i am still waiting",
]);

function asksAfter(message: string): boolean {
  const words = bareWords(message);
  const questioned = message.includes("?");
  // "??", "?????", "hello??"
  if (questioned && (words === "" || words === "hi" || words === "hello" || words === "hey")) {
    return /^[^\p{L}\p{N}]*$/u.test(message.replace(/^\s*(hi|hello|hey)/i, ""));
  }
  const kind = openerKind(message);
  return ASKS_AFTER.has(words) || kind === "presence" || kind === "frustration";
}

/** The newest handover the team hasn't marked done, if it is at most three days old. */
export function openHandover(events: ChatEvent[], now: Date): ChatEvent | null {
  const last = events.findLast((e) => e.outcome === "handover" && e.done !== true);
  return last && now.getTime() - Date.parse(last.at) <= OPEN_FOR_MS ? last : null;
}

/** The record with the status reply added, or null when the message is to be sent as usual. */
export function followUpAfterHandover(events: ChatEvent[], message: string, now: Date, id: string): ChatEvent[] | null {
  const ticket = openHandover(events, now);
  if (!ticket || !asksAfter(message)) return null;
  const day = replyByDay(ticket.at);
  const status = `Your message is with the Tallyfox team (reference ${reference(ticket.id)}). You don't need to send it again.${
    day ? ` Expect a reply by ${day}.` : ""
  }`;
  return [...events, { id, at: now.toISOString(), question: message, outcome: "smalltalk", message: status, feedback: null }];
}
