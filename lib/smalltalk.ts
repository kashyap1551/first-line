// Small talk, answered by code (Step 81, owner decision 8 Dec): no AI call, no
// ticket, no bill. A message counts only when every word of it is on this list of
// general English small talk (not taken from the eval cases).

import { isShort } from "./clarify";
import { matchRule } from "./rules";

/** Replies approved by Chinmay on 8 Dec; change them only with his approval. */
const REPLIES = {
  goodbye: "Bye! If anything else comes up, just ask here.",
  thanks: "You're welcome! Anything else I can help with?",
  greeting: "Hi! I'm Tallyfox's help assistant. What can I help you with?",
  acknowledgement: "Great. Anything else I can help with?",
} as const;
type Kind = keyof typeof REPLIES;

/** When a message mixes kinds ("ok, thanks, bye"), the first of these answers. */
const ORDER: readonly Kind[] = ["goodbye", "thanks", "greeting", "acknowledgement"];

const GREETINGS = ["hi", "hello", "hey", "good morning", "good afternoon", "good evening"];
const THANKS = ["thanks", "thank you", "thx", "cheers", "much appreciated"];
/** Only together with one of THANKS. */
const THANKS_EXTRAS = ["so much", "a lot", "very much", "again", "that helped", "that works", "for your help", "for the help"];
const ACKNOWLEDGEMENTS = ["ok", "okay", "great", "perfect", "got it", "sounds good"];
const GOODBYES = ["bye", "goodbye", "see you", "have a nice day"];

const as = (kind: Kind | "extra", phrases: string[]) => phrases.map((phrase) => ({ phrase, kind }));
// A greeting or a thanks word may be followed by "there" or "team" (thanks: Step 81b);
// the longer form is tried first.
const addressed = (phrases: string[]) => phrases.flatMap((p) => [`${p} there`, `${p} team`, p]);
const PHRASES = [
  ...as("greeting", addressed(GREETINGS)),
  ...as("thanks", addressed(THANKS)),
  ...as("extra", THANKS_EXTRAS),
  ...as("acknowledgement", ACKNOWLEDGEMENTS),
  ...as("goodbye", GOODBYES),
];

// Punctuation and emoji (with skin tones, flags and joiners). Digits and other letters stay.
const IGNORED = /[\p{P}\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u{200D}\u{20E3}\u{FE0E}\u{FE0F}]/gu;

/** The message as listed phrases, one after another; null if anything else is in it. */
function phrasesIn<P extends { phrase: string }>(message: string, list: readonly P[]): P[] | null {
  let rest = message.toLowerCase().replace(IGNORED, " ").replace(/\s+/g, " ").trim();
  const found: P[] = [];
  while (rest !== "") {
    const match = list.find(({ phrase }) => rest === phrase || rest.startsWith(`${phrase} `));
    if (!match) return null;
    found.push(match);
    rest = rest.slice(match.phrase.length).trimStart();
  }
  return found;
}

// A yes to the off-topic offer (Step 81b; Chinmay's list). "yes please" before "yes".
const YES = ["ok", "okay", "yes please", "yes", "sure", "please do", "go ahead"].map((phrase) => ({ phrase }));

/** Whether the whole message is only a yes. */
export const isYes = (message: string) => (phrasesIn(message, YES)?.length ?? 0) > 0;

/** The reply if the whole message is small talk, otherwise null. */
export function smallTalk(message: string): string | null {
  const phrases = phrasesIn(message, PHRASES);
  if (!phrases) return null;
  const found = new Set(phrases.map((p) => p.kind));
  if (found.has("extra") && !found.has("thanks")) return null;
  const kind = ORDER.find((k) => found.has(k));
  return kind ? REPLIES[kind] : null;
}

/** Whether answering takes an AI call: no hard rule, small talk or "Did you mean" (the eval's wait and cost). */
export const needsAi = (question: string, history: readonly { answered: boolean }[] = []) =>
  matchRule(question) === null &&
  smallTalk(question) === null &&
  (!isShort(question) || history.some((turn) => turn.answered));
