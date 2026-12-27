import type { ChatEvent } from "./chat-store";

// What a handover says beside the approved team line (Step 120, walk findings 4, 5, 8, 23 and 24):
// a first sentence that fits, a reference, and the day to expect a reply. Plain code only.
// Words are DRAFT (docs/WORDS-1227.md).

/** Something to quote: the first six letters and digits of the record's id. */
export const reference = (id: string) => `FL-${id.replace(/[^a-z0-9]/gi, "").slice(0, 6).toUpperCase()}`;

// The team line promises a reply "Monday to Friday, 9:00–17:00 CET, within 1 business day":
// that is 8 office hours after the message. Public holidays are not counted.
const OPEN_HOUR = 9;
const CLOSE_HOUR = 17;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December",
];
const BERLIN = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Berlin",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  hourCycle: "h23",
});

const isBusinessDay = (day: Date) => day.getUTCDay() >= 1 && day.getUTCDay() <= 5;
const nextBusinessDay = (day: Date) => {
  const next = new Date(day);
  do next.setUTCDate(next.getUTCDate() + 1);
  while (!isBusinessDay(next));
  return next;
};

/** The Berlin calendar day and hour of a time; null if the time is unreadable. */
function berlin(at: string): { day: Date; hour: number } | null {
  const sent = new Date(at);
  if (Number.isNaN(sent.getTime())) return null;
  const parts = Object.fromEntries(BERLIN.formatToParts(sent).map((p) => [p.type, Number(p.value)]));
  // Held as a UTC date so that counting days is simple.
  return { day: new Date(Date.UTC(parts.year, parts.month - 1, parts.day)), hour: parts.hour };
}

const dayName = (day: Date) => `${WEEKDAYS[day.getUTCDay()]} ${day.getUTCDate()} ${MONTHS[day.getUTCMonth()]}`;

/**
 * For an urgent message (back to Part 5, night of 27 Dec): whether the team was there when it
 * was sent, and if not, when it is next. It promises nothing faster than the help centre does.
 * Public holidays are not counted.
 */
export function officeLine(at: string): string | null {
  const sent = berlin(at);
  if (!sent) return null;
  const open = isBusinessDay(sent.day);
  if (open && sent.hour >= OPEN_HOUR && sent.hour < CLOSE_HOUR) {
    return "You wrote during office hours (Monday to Friday, 9:00–17:00 CET).";
  }
  const next = open && sent.hour < OPEN_HOUR ? sent.day : nextBusinessDay(sent.day);
  return `You wrote outside office hours: the team is next in on ${dayName(next)} at 9:00 CET.`;
}

/** "Monday 28 December": the day a reply is due for a message sent at this time. Null if the time is unreadable. */
export function replyByDay(at: string): string | null {
  const sent = berlin(at);
  if (!sent) return null;
  const { day, hour } = sent;
  const open = isBusinessDay(day);
  const due = open && hour < OPEN_HOUR ? day : nextBusinessDay(day);
  // Sent in office hours: the next business day. Before opening: the same day. Otherwise: the next one.
  return dayName(open && hour >= OPEN_HOUR && hour < CLOSE_HOUR ? nextBusinessDay(day) : due);
}

/** The line the customer and the team both see. */
export function factsLine(event: ChatEvent): string {
  const day = replyByDay(event.at);
  return day ? `Reference ${reference(event.id)} · expect a reply by ${day}.` : `Reference ${reference(event.id)}.`;
}

/** "are you a real person?", "am I talking to a human?" */
const ASKS_WHAT_WE_ARE = /\b(are you|am i (talking|speaking|chatting) (to|with))\b[^?]*\b(human|person|bot|robot|real)\b/i;

/** A first sentence that fits what was passed on, before the approved words; null if there is none. */
export function handoverLead(event: ChatEvent): string | null {
  if (event.urgent && event.safety_steps) {
    return "I can't lock the account from here. If you can't sign in or your email address was changed, the steps below may not help. The team has your message marked urgent.";
  }
  switch (event.reason) {
    case "billing_dispute":
      return "I'm sorry about that. This is about money, so a person checks it. I can't see your account or change a charge.";
    case "privacy_request":
      return "This is a privacy request, so a person handles it.";
    case "legal_complaint":
      return "A complaint like this goes to a person.";
    case "asked_for_human":
      return ASKS_WHAT_WE_ARE.test(event.question) ? "No, I'm an AI assistant, not a person." : null;
    default:
      return null;
  }
}

/** What the ticket is about, in the team's words; null when code can't tell. */
export function aboutLine(event: ChatEvent): string | null {
  if (event.reason === "security" || (event.urgent && event.safety_steps)) return "Account security";
  if (event.reason === "account_recovery" || event.urgent) return "Can't get into the account";
  switch (event.reason) {
    case "billing_dispute":
      return "Charge or refund";
    case "privacy_request":
      return "Personal data";
    case "legal_complaint":
      return "Complaint";
    case "asked_for_human":
      return "Wants a person";
    default:
      return null;
  }
}
