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
  "i m still waiting", "i am still waiting", "how long is this going to take", "how long is it going to take",
  "how much longer",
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

/** The handovers the team hasn't marked done, at most three days old, oldest first. */
export const openHandovers = (events: ChatEvent[], now: Date) =>
  events.filter((e) => e.outcome === "handover" && e.done !== true && now.getTime() - Date.parse(e.at) <= OPEN_FOR_MS);

/** The newest of them, or null. */
export const openHandover = (events: ChatEvent[], now: Date): ChatEvent | null => openHandovers(events, now).at(-1) ?? null;

const list = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);

/** A reply made here names a reference; no other reply does. */
export const isFromRecord = (reply: string) => /\(references? FL-/.test(reply);

/** Where the open handovers stand, in words. Every reference is named, so none drops away. */
function standing(tickets: ChatEvent[], own: boolean): string {
  const waiting = tickets.filter((t) => !t.teamReply);
  if (waiting.length === 0) return `The team has replied above (reference ${list(tickets.map((t) => reference(t.id)))}).`;
  const one = waiting.length === 1;
  const urgent = waiting.some((t) => t.urgent);
  // A visitor's own company (Step 124): its team's name, hours and reply times are unknown.
  const day = own ? null : replyByDay(waiting.at(-1)!.at);
  return [
    `Your ${one ? "message is" : "messages are"} with the ${own ? "team" : "Tallyfox team"} (${one ? "reference" : "references"} ${list(waiting.map((t) => reference(t.id)))})`,
    urgent ? ", marked urgent" : "",
    `. You don't need to send ${one ? "it" : "them"} again.`,
    urgent && !own ? " The team works Monday to Friday, 9:00 to 17:00 CET." : "",
    day ? ` Expect a reply by ${day}.` : "",
  ].join("");
}

/** The record with the status reply added, or null when the message is to be sent as usual. */
export function followUpAfterHandover(
  events: ChatEvent[],
  message: string,
  now: Date,
  id: string,
  { own = false } = {},
): ChatEvent[] | null {
  const tickets = openHandovers(events, now);
  if (tickets.length === 0 || !asksAfter(message)) return null;
  const status = standing(tickets, own);
  return [...events, { id, at: now.toISOString(), question: message, outcome: "smalltalk", message: status, feedback: null }];
}
