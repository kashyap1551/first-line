// "Did you mean" (Step 83, owner decision 8 Dec): a very short message gets article
// titles to choose from, worked out by code. The rule counts all words, not "content
// words", so a question like "Do you have an API?" still reaches the AI.

const MAX_WORDS = 2;

/** How many titles are offered. */
export const CLARIFY_OPTIONS = 3;

/** At most 2 words. A word has a letter or a digit, so "?" and emoji don't count. */
export const isShort = (message: string) =>
  message.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length <= MAX_WORDS;
