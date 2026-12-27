import { CHAT } from "./chat-states";
import { isFromRecord } from "./follow-up";
import {
  DAILY_CAP,
  type ChatEvent,
  type Feedback,
  type Outcome,
  type Reason,
} from "./chat-store";
import { forHistory, HISTORY_TURNS, type Turn } from "./history";
import { squash } from "./quote";

export type { Outcome, Reason } from "./chat-store";

// Everything the customer reads in the widget. Customer wording approved by
// Chinmay on 2026-11-28; the off-topic reply on 2026-12-07; the urgent and busy
// replies on 2026-12-08 (docs/DECISIONS.md); change it only with his approval.

const MAX_LENGTH = 500;
const TEAM =
  "I've passed your question to the Tallyfox team. They reply Monday to Friday, 9:00–17:00 CET, within 1 business day.";

/** Exported for the own-articles try-out, which says these without the invented company (lib/own-voice.ts). */
export const WORDING = {
  fromHelpCentre: "From the help centre:",
  askFeedback: "Did this solve it?",
  afterYes: "Great, glad that helped.",
  afterNo: `Sorry about that. ${TEAM}`,
  handover: TEAM,
  languageNotSupported:
    "I can only answer in English for now. I've passed your question to the Tallyfox team.",
  declined: "I can only help with questions about Tallyfox. Want me to pass this to the team?",
  // Step 83, approved by Chinmay on 8 Dec.
  didYouMean: "Did you mean one of these?",
  sayMore: "Could you say a bit more about what you need? Or I can pass this to the team.",
  restNotFound:
    "I couldn't find an answer to the rest of your question in the help centre. Want me to pass it to the team?",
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
  // The chat is behind the access code. This line, the counter, "Clear this chat" and the note label:
  // approved by the reviewer (an AI), at the owner's request, 17 Dec 2026 (Step 115).
  notice: "Real AI answers, using the help centre of an invented company (Tallyfox). Don't type personal information.",
  waiting: "Checking the help centre…",
  clear: "Clear this chat",
  confirmClear: "Are you sure?",
  inputLabel: "Your question",
  placeholder: "Ask a question about Tallyfox",
  send: "Send",
  yes: "Yes",
  no: "No",
  yesLabel: "Yes, this solved it",
  noLabel: "No, this didn't solve it",
  passToTeam: "Pass to the team",
  noneOfThese: "None of these: pass to the team",
  handledNote: "How this was handled",
  // Only on the front door's examples, which need no code.
  demoNote: "Demo note",
  loading: "Loading…",
} as const;

// Approved by Chinmay on 8 Dec (Step 82b): the customer asked without clicking "Pass to the team".
const ASKED_NOTE = "You asked to pass this to the team, so this went to a person and won't be billed.";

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
  clarify_passed: ASKED_NOTE,
  // Approved by Chinmay on 8 Dec (Step 83b).
  partial_passed: "You asked to pass the rest to the team, so this went to a person and won't be billed.",
};

const OUTCOME_NOTES: Record<Outcome, string> = {
  // Approved by Chinmay on 8 Dec (Step 85): there is one quote per cited article.
  answered:
    "Answered from the help articles. Code checked that each quote is copied word for word from its cited article (one or two whole sentences). Tallyfox is billed only if the customer clicks Yes.",
  handover: "Handed over to a person.",
  declined: "Off-topic: not about Tallyfox, so the AI declined. Not billed.",
  unavailable:
    "The AI service was busy, slow or unreachable. No retry, nothing billed.",
  paused: "The demo's kill switch is on, so no AI was used.",
  rejected:
    "The question was empty or longer than 500 characters, so it wasn't sent to the AI.",
  // Approved by Chinmay on 8 Dec (Step 81b).
  smalltalk: "Small talk: code replied, no AI used. Not counted or billed.",
  // Approved by Chinmay on 8 Dec (Step 83b).
  clarify: "Short message: code replied, no AI used. Not counted or billed.",
};

const YES_NOTE =
  "You clicked Yes, so this counts as resolved: the only thing FirstLine bills.";
// Approved by Chinmay on 8 Dec (Step 83b).
const YES_PASSED_NOTE = "You clicked Yes, but this also went to a person, so nothing is billed.";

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
  /** "Did you mean": each title is a button that asks it. */
  options?: { id: string; title: string }[];
  /** Label of the button under the text that makes a ticket. */
  passButton?: string;
  /** A half answer: the offer after the quote, with its button until it is taken. */
  offer?: { text: string; button?: string };
  /** Each quote with the title of its article (Step 84a). */
  evidence?: {
    label: string;
    /** `also`: a sentence of that article that code adds under the quote (Step 85). */
    quotes: { quote: string; also?: string; sources: { id: string; title: string }[] }[];
  };
  feedback?: { question: string; given: Feedback };
  /** A further bot message. `typed`: what the customer wrote just before it. */
  followUp?: { text: string; note: string; typed?: string };
  /** The team line after the offer of a half answer was taken. `typed`: the yes that took it. */
  passed?: { text: string; note: string; typed?: string };
  /** Missing on a half answer that was passed on: its note about billing would be wrong. */
  note?: string;
};

// Letters, spaces and the punctuation a short phrase can have. No digits, dots, "@" or ":",
// so no link, address or number can get through.
const PHRASE = /^\p{L}[\p{L} '’,&/-]*$/u;
// Words of a note to the team: "Whether the customer...", "The articles don't say...".
const NOTE_TO_THE_TEAM = /\b(whether|articles?|customers?)\b/i;

/**
 * What a partial answer doesn't cover, if the AI's words for it are fit to show the
 * customer: a short phrase such as "changing the colour". Code decides; null otherwise.
 */
export function shownUncovered(unanswered: string | undefined): string | null {
  const phrase = (unanswered ?? "").trim().replace(/\.$/, "");
  if (phrase.length < 3 || phrase.length > 60 || phrase.split(/\s+/).length > 8) return null;
  return PHRASE.test(phrase) && !NOTE_TO_THE_TEAM.test(phrase) ? phrase : null;
}

/** The offer under a partial answer: the approved sentence, naming the uncovered part when it can (Step 114). */
function restNotFound(event: ChatEvent): string {
  const phrase = shownUncovered(event.unanswered);
  return phrase === null
    ? WORDING.restNotFound
    : WORDING.restNotFound.replace("your question", () => `your question (${phrase})`);
}

/** True if the quote has the sentence. A quote may leave out its final full stop. */
const includesSentence = (quote: string, sentence: string) =>
  squash(quote).includes(sentence.replace(/[.!?]$/, ""));

/** What the customer sees for one question in the record. */
export function replyFor(
  event: ChatEvent,
  titles: Record<string, string>,
  /** From priceNotesById: not needed for the history, which leaves quotes out. */
  priceNotes: Record<string, string> = {},
): BotReply {
  const passedOn = event.reason === "partial_passed";
  const wasAnswered =
    event.answer !== undefined &&
    (event.outcome === "answered" || event.reason === "customer_said_no" || passedOn);

  if (wasAnswered) {
    const source = (id: string) => ({ id, title: titles[id] ?? id });
    const shownQuote = (quote: string, ids: string[]) => {
      const also = ids
        .map((id) => priceNotes[id])
        .find((sentence) => sentence !== undefined && !includesSentence(quote, sentence));
      return { quote, ...(also ? { also } : {}), sources: ids.map(source) };
    };
    const reply: BotReply = {
      text: event.answer ?? "",
      evidence: {
        label: WORDING.fromHelpCentre,
        // A record saved before Step 84a has one quote for all its cited articles.
        quotes: event.quotes
          ? event.quotes.map((q) => shownQuote(q.quote, [q.article_id]))
          : [shownQuote(event.quote ?? "", event.cited_ids ?? [])],
      },
      feedback: { question: WORDING.askFeedback, given: event.feedback },
      // Passed on, it is never billed, so only the "won't be billed" note stays (Step 83b).
      ...(passedOn ? {} : { note: demoNote("answered") }),
    };
    // After No, the whole question has gone to the team, so there is nothing left to offer.
    if (passedOn) {
      reply.offer = { text: restNotFound(event) };
      reply.passed = {
        text: WORDING.handover,
        note: demoNote("handover", "partial_passed"),
        ...(event.typedYes ? { typed: event.typedYes } : {}),
      };
    } else if (event.offer_person && event.outcome === "answered") {
      reply.offer = { text: restNotFound(event), button: UI.passToTeam };
    }
    if (event.feedback === "yes") {
      reply.followUp = { text: WORDING.afterYes, note: passedOn ? YES_PASSED_NOTE : YES_NOTE };
    } else if (event.feedback === "no") {
      reply.followUp = {
        text: WORDING.afterNo,
        note: demoNote("handover", "customer_said_no"),
      };
    }
    return reply;
  }

  const note = demoNote(event.outcome, event.reason);
  const options = (event.article_ids ?? []).map((id) => ({ id, title: titles[id] ?? id }));
  const asked = options.length > 0 ? { text: WORDING.didYouMean, options } : { text: WORDING.sayMore };
  switch (event.outcome) {
    case "handover":
      if (event.reason === "clarify_passed") {
        return { ...asked, note: demoNote("clarify"), followUp: { text: WORDING.handover, note } };
      }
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
    case "clarify":
      return { ...asked, passButton: options.length > 0 ? UI.noneOfThese : UI.passToTeam, note };
    case "smalltalk":
      // A status read from the chat's own record is not small talk (Step 122).
      return { text: event.message ?? "", note: isFromRecord(event.message ?? "") ? CHAT.fromRecordNote : note };
    case "paused":
      return { text: WORDING.paused, note };
    case "rejected":
      return { text: WORDING.rejected, note };
    case "answered": // answered without an answer text cannot happen; be safe
    case "unavailable":
      return { text: WORDING.unavailable, note: demoNote("unavailable") };
  }
}

/** The bot's words in a reply, in the order on screen: no quotes, article links, demo notes or buttons. */
function replyText(reply: BotReply): string {
  const passed = reply.passed?.text;
  // As on screen: after a typed yes, the team line comes before the follow-up.
  const typedFirst = reply.passed?.typed !== undefined;
  return [
    reply.text,
    ...(reply.options ?? []).map((option) => option.title),
    ...(reply.steps ?? []),
    reply.after,
    reply.offer?.text,
    typedFirst ? passed : undefined,
    reply.followUp?.text,
    typedFirst ? undefined : passed,
  ]
    .filter(Boolean)
    .join("\n");
}

/** What goes with a new question (Step 84): the last 2 turns of this browser's chat. */
export function historyToSend(
  events: ChatEvent[],
  titles: Record<string, string>,
  /** The words as the customer read them, where they differ (Step 124). */
  voice: (reply: BotReply) => BotReply = (reply) => reply,
): Turn[] {
  return events.slice(-HISTORY_TURNS).map((event) => {
    const reply = voice(replyFor(event, titles));
    return {
      question: forHistory(event.question),
      reply: forHistory(replyText(reply)),
      // Only an AI answer comes with quotes from the help centre.
      answered: reply.evidence !== undefined,
    };
  });
}

export const charCount = (text: string) => `${text.length}/${MAX_LENGTH}`;

export const questionsLeftText = (left: number) =>
  `${left} of ${DAILY_CAP} questions left today`;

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
