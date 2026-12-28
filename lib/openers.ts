// Things people type first that are not a question yet, answered by code (Step 120, walk
// findings 7 and 9): no AI call, no ticket, no bill. As with small talk (lib/smalltalk.ts),
// the whole message has to be on the list, so a real question always goes the normal way.
// Words for the customer are DRAFT (docs/WORDS-1227.md).

const REPLIES = {
  presence: "Yes, I'm here. What do you need help with?",
  about:
    "I'm an AI assistant for Tallyfox support, not a person. I answer from the Tallyfox help centre and pass the rest to the team. Type \"human\" at any time to reach them.",
  opener: "Of course. Tell me in a sentence what you were trying to do and what happened, for example \"My invoice won't send.\"",
  frustration: "I'm sorry, that's frustrating. Tell me what went wrong, or type \"human\" and a person will take it.",
  data:
    "This chat is kept in your browser, not on our server, until you click \"Clear this chat\". Questions that go to the AI are sent to an AI service, which may keep them for a while. The Privacy page has the details.",
  followUp: "Which part do you mean? Say it in a few words, for example \"the logo\" or \"the price\".",
} as const;
export type OpenerKind = keyof typeof REPLIES;

// An apostrophe is read as a space, so "doesn't" is "doesn t".
const PHRASES: Record<OpenerKind, readonly string[]> = {
  presence: ["is anyone there", "is anybody there", "anyone there", "anyone", "u there", "are you there", "you there"],
  about: [
    "are you a bot", "are you a robot", "are you an ai", "is this a bot", "who are you", "what are you",
    "what can you do", "what can you help with",
  ],
  opener: [
    "i need help", "i need some help", "can you help me", "i have a question", "i have a problem", "something is wrong",
    "it doesn t work", "it doesnt work", "it s not working", "its not working", "it is not working",
  ],
  // Step 133: the other ways people say it. Without them these went to the AI, which could call an
  // angry customer off-topic.
  frustration: [
    "this is useless", "useless", "you re stupid", "youre stupid", "you re useless", "youre useless", "wtf", "this is ridiculous",
    "you are useless", "you are stupid", "that s useless", "stupid bot", "useless bot", "ridiculous", "this is stupid",
    "not helpful", "that s not helpful", "that is not helpful", "this is not helpful", "that doesn t help", "that does not help",
    "this doesn t help", "that didn t help", "this is not helping", "you re not helping", "you are not helping",
    "that didn t work", "it still doesn t work", "still not working", "that s wrong", "wrong", "that s not what i asked",
    "no that s not what i asked", "that is not what i asked",
    "this sucks", "you suck", "terrible", "this is terrible", "worst support ever", "ugh", "i give up",
    "this is a joke", "are you kidding me", "what the hell",
    "i m angry", "i am angry", "i m frustrated", "i am frustrated",
  ],
  data: [
    "where do you keep what i write here", "where do you keep what i write", "what do you keep", "what do you save",
    "do you store this", "do you store what i write", "do you save my messages", "is this saved", "is this stored",
    "where is my data stored", "what happens to what i type", "who can see this", "who reads this",
  ],
  followUp: ["and that", "and this", "what about that", "and that one", "what about it"],
};

const GREETING = /^(hi|hello|hey) /;
const IGNORED = /[\p{P}\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u{200D}\u{20E3}\u{FE0E}\u{FE0F}]/gu;

/** The message's words only, in lower case, without a leading "hi", "hello" or "hey". */
export const bareWords = (message: string) =>
  message.toLowerCase().replace(IGNORED, " ").replace(/\s+/g, " ").trim().replace(GREETING, "");

/** Words that only make anger louder: "so useless", "really angry", "does not help at all". */
const LOUDER = /\b(?:so|really|very|totally|completely|absolutely|now|at all)\b/g;

/** Which kind of opener the whole message is, or null. */
export function openerKind(message: string): OpenerKind | null {
  const words = bareWords(message);
  const found = (Object.keys(PHRASES) as OpenerKind[]).find((kind) => PHRASES[kind].includes(words));
  if (found) return found;
  const quieter = words.replace(LOUDER, " ").replace(/\s+/g, " ").trim();
  return PHRASES.frustration.includes(quieter) ? "frustration" : null;
}

/**
 * The reply if the whole message is an opener, otherwise null. After an answer,
 * "it doesn't work" is about that answer, so it is left to go the normal way.
 */
export function openerReply(message: string, { followsAnswer = false } = {}): string | null {
  const kind = openerKind(message);
  if (kind === null || (kind === "opener" && followsAnswer)) return null;
  return REPLIES[kind];
}
