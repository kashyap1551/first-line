import {
  DAILY_CAP,
  type ChatEvent,
  type Feedback,
  type Outcome,
  type Reason,
} from "./chat-store";

export type { Outcome, Reason } from "./chat-store";

// Everything the customer reads in the widget. Customer wording approved by
// Chinmay on 2026-11-28; the off-topic reply on 2026-12-07; the urgent and busy
// replies on 2026-12-08 (docs/DECISIONS.md); change it only with his approval.

const MAX_LENGTH = 500;
const TEAM =
  "I've passed your question to the Tallyfox team. They reply Monday to Friday, 9:00–17:00 CET, within 1 business day.";

const WORDING = {
  fromHelpCentre: "From the help centre:",
  askFeedback: "Did this solve it?",
  afterYes: "Great, glad that helped.",
  afterNo: `Sorry about that. ${TEAM}`,
  handover: TEAM,
  languageNotSupported:
    "I can only answer in English for now. I've passed your question to the Tallyfox team.",
  declined: "I can only help with questions about Tallyfox. Want me to pass this to the team?",
  // These three are each followed by the team line.
  urgentSecurity: "This looks urgent, so the team will see it first. While you wait, secure your account:",
  urgentLostAccess:
    "This looks urgent, so the team will see it first. They will help you get back into your account.",
  busy: "The demo is busy right now.",
  // Only for records saved before Step 80; a busy reply is now a ticket.
  unavailable: "The demo is busy right now. Please try again in a minute.",
  // Followed by the team line since Step 80b.
  paused: "The demo is paused right now.",
  rejected: "Please type a question of up to 500 characters.",
  capReached: `You've reached today's limit of ${DAILY_CAP} demo questions. Come back tomorrow.`,
} as const;

export const UI = {
  header: "Tallyfox support · AI assistant",
  notice: "Demo with a fictional company. Don't type personal information.",
  waiting: "Checking the help centre…",
  clear: "Clear demo data",
  confirmClear: "Are you sure?",
  inputLabel: "Your question",
  placeholder: "Ask a question about Tallyfox",
  send: "Send",
  yes: "Yes",
  no: "No",
  yesLabel: "Yes, this solved it",
  noLabel: "No, this didn't solve it",
  passToTeam: "Pass to the team",
  demoNote: "Demo note",
  loading: "Loading…",
} as const;

// "Demo notes": a small grey line under every bot reply that says, in plain
// words, what the system decided behind the scenes.
const REASON_NOTES: Record<Reason, string> = {
  billing_dispute:
    "Hard rule: billing disputes and refunds always go to a person (no AI used).",
  security: "Hard rule: possible security problems always go to a person (no AI used).",
  asked_for_human: "Hard rule: you asked for a person, so you get one (no AI used).",
  account_recovery:
    "Hard rule: lost two-factor access always goes to a person (no AI used).",
  privacy_request:
    "Hard rule: privacy and personal-data requests always go to a person (no AI used).",
  legal_complaint: "Hard rule: legal complaints always go to a person (no AI used).",
  ai_invalid_output:
    "The AI's reply wasn't in the expected format, so it went to a person.",
  language_not_supported:
    "Non-English question: FirstLine only answers in English for now, so it went to a person.",
  ai_unsure:
    "AI couldn't find this in the help articles, or it needs someone to check the account, so it went to a person.",
  no_valid_source:
    "The AI didn't cite one of the help articles it was given, so it went to a person.",
  quote_not_found:
    "Quote didn't match an article sentence, so it went to a person.",
  rule_in_reply:
    "Safety check: the AI's reply touched a topic that always goes to a person (like refunds or security), so code sent it to a person instead.",
  ai_topic:
    "Safety check: the AI marked this question as a topic that always goes to a person (like refunds or security), so code sent it to a person.",
  customer_said_no:
    "You clicked No, so this went to a person and won't be billed.",
  ai_unavailable:
    "The AI service was busy, slow or unreachable, so this went to a person. No retry, nothing billed.",
  ai_paused: "The AI is switched off right now, so this went to a person. Nothing billed.",
  off_topic_passed:
    "You clicked Pass to the team, so this went to a person and won't be billed.",
};

const OUTCOME_NOTES: Record<Outcome, string> = {
  answered:
    "Answered from the help articles. Code checked that the quote is copied word for word from the cited article (one or two whole sentences). Tallyfox is billed only if the customer clicks Yes.",
  handover: "Handed over to a person.",
  declined: "Off-topic: not about Tallyfox, so the AI declined. Not billed.",
  unavailable:
    "The AI service was busy, slow or unreachable. No retry, nothing billed.",
  paused: "The demo's kill switch is on, so no AI was used.",
  rejected:
    "The question was empty or longer than 500 characters, so it wasn't sent to the AI.",
  // Approved by Chinmay on 8 Dec (Step 81b).
  smalltalk: "Small talk: code replied, no AI used. Not counted or billed.",
};

// Approved by Chinmay on 8 Dec (Step 82b): the customer asked without clicking.
const ASKED_NOTE = "You asked to pass this to the team, so this went to a person and won't be billed.";

const YES_NOTE =
  "You clicked Yes, so this counts as resolved: the only thing FirstLine bills.";

export const CAP_REACHED = {
  text: WORDING.capReached,
  note: `Daily demo limit: ${DAILY_CAP} questions per browser per day, counted in this browser (no AI used).`,
} as const;

/** The demo note for an outcome, or for a handover reason. */
export function demoNote(outcome: Outcome, reason?: Reason): string {
  if (outcome === "handover" && reason !== undefined) return REASON_NOTES[reason];
  return OUTCOME_NOTES[outcome];
}

export type BotReply = {
  text: string;
  /** Safety steps, shown as a list under the text. */
  steps?: string[];
  /** A second paragraph, after the text and any steps. */
  after?: string;
  /** Label of the button that makes a ticket from an off-topic reply. */
  passButton?: string;
  evidence?: {
    label: string;
    quote: string;
    sources: { id: string; title: string }[];
  };
  feedback?: { question: string; given: Feedback };
  /** A further bot message. `typed`: what the customer wrote just before it. */
  followUp?: { text: string; note: string; typed?: string };
  note: string;
};

/** What the customer sees for one question in the record. */
export function replyFor(
  event: ChatEvent,
  titles: Record<string, string>,
): BotReply {
  const wasAnswered =
    event.answer !== undefined &&
    (event.outcome === "answered" || event.reason === "customer_said_no");

  if (wasAnswered) {
    const reply: BotReply = {
      text: event.answer ?? "",
      evidence: {
        label: WORDING.fromHelpCentre,
        quote: event.quote ?? "",
        sources: (event.cited_ids ?? []).map((id) => ({
          id,
          title: titles[id] ?? id,
        })),
      },
      feedback: { question: WORDING.askFeedback, given: event.feedback },
      note: demoNote("answered"),
    };
    if (event.feedback === "yes") {
      reply.followUp = { text: WORDING.afterYes, note: YES_NOTE };
    } else if (event.feedback === "no") {
      reply.followUp = {
        text: WORDING.afterNo,
        note: demoNote("handover", "customer_said_no"),
      };
    }
    return reply;
  }

  const note = demoNote(event.outcome, event.reason);
  switch (event.outcome) {
    case "handover":
      // The off-topic reply stays, and the team line follows the customer's click or typed yes.
      if (event.reason === "off_topic_passed") {
        return {
          text: WORDING.declined,
          note: demoNote("declined"),
          followUp: event.typedYes
            ? { text: WORDING.handover, note: ASKED_NOTE, typed: event.typedYes }
            : { text: WORDING.handover, note },
        };
      }
      if (event.reason === "ai_unavailable") {
        return { text: WORDING.busy, after: WORDING.handover, note };
      }
      if (event.reason === "ai_paused") {
        return { text: WORDING.paused, after: WORDING.handover, note };
      }
      if (event.urgent) {
        return event.safety_steps
          ? { text: WORDING.urgentSecurity, steps: event.safety_steps, after: WORDING.handover, note }
          : { text: WORDING.urgentLostAccess, after: WORDING.handover, note };
      }
      return {
        text:
          event.reason === "language_not_supported"
            ? WORDING.languageNotSupported
            : WORDING.handover,
        note,
      };
    case "declined":
      return { text: WORDING.declined, passButton: UI.passToTeam, note };
    case "smalltalk":
      return { text: event.message ?? "", note };
    case "paused":
      return { text: WORDING.paused, note };
    case "rejected":
      return { text: WORDING.rejected, note };
    case "answered": // answered without an answer text cannot happen; be safe
    case "unavailable":
      return { text: WORDING.unavailable, note: demoNote("unavailable") };
  }
}

export const charCount = (text: string) => `${text.length}/${MAX_LENGTH}`;

export const questionsLeftText = (left: number) =>
  `${left} of ${DAILY_CAP} demo questions left today`;

/** Send is allowed for 1–500 characters (not only spaces), under the cap, when not waiting. */
export function canSend(
  text: string,
  state: { capReached: boolean; waiting: boolean },
): boolean {
  return (
    !state.capReached &&
    !state.waiting &&
    text.trim().length > 0 &&
    text.length <= MAX_LENGTH
  );
}
