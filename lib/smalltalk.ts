// Small talk, answered by code (Step 81, owner decision 8 Dec): no AI call, no
// ticket, no bill. A message counts only when every word of it is on this list of
// general English small talk (not taken from the eval cases).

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
const PHRASES = [
  // A greeting may be followed by "there" or "team"; the longer form is tried first.
  ...as("greeting", GREETINGS.flatMap((g) => [`${g} there`, `${g} team`, g])),
  ...as("thanks", THANKS),
  ...as("extra", THANKS_EXTRAS),
  ...as("acknowledgement", ACKNOWLEDGEMENTS),
  ...as("goodbye", GOODBYES),
];

// Punctuation and emoji (with skin tones, flags and joiners). Digits and other letters stay.
const IGNORED = /[\p{P}\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u{200D}\u{20E3}\u{FE0E}\u{FE0F}]/gu;

/** The reply if the whole message is small talk, otherwise null. */
export function smallTalk(message: string): string | null {
  let rest = message.toLowerCase().replace(IGNORED, " ").replace(/\s+/g, " ").trim();
  const found = new Set<Kind | "extra">();
  while (rest !== "") {
    const match = PHRASES.find(({ phrase }) => rest === phrase || rest.startsWith(`${phrase} `));
    if (!match) return null;
    found.add(match.kind);
    rest = rest.slice(match.phrase.length).trimStart();
  }
  if (found.has("extra") && !found.has("thanks")) return null;
  const kind = ORDER.find((k) => found.has(k));
  return kind ? REPLIES[kind] : null;
}

/** Whether answering takes an AI call: neither a hard rule nor small talk (the eval's wait and cost). */
export const needsAi = (question: string) => matchRule(question) === null && smallTalk(question) === null;
