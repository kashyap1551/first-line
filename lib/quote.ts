// The quote check: the AI's quote must be one whole sentence of a cited article,
// or two back-to-back whole sentences of it, in article order (owner rule, 28 Nov).

/** Differences in spaces and line breaks are ignored; every other character counts. */
export const squash = (text: string) => text.replace(/\s+/g, " ").trim();

/**
 * Splits text into sentences, after . ! or ? when followed by a space, a line
 * break or the end. So "1.5%", "€0.25" and "invoices@tallyfox.example" stay whole.
 */
export function splitSentences(text: string): string[] {
  return squash(text)
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => sentence !== "");
}

const ENDS_WITH_MARK = /[.!?]$/;

/**
 * The sentence(s) of the body that the quote matches: one whole sentence, or two
 * back-to-back ones in article order. null if none. Spaces and line breaks are
 * squashed; only a missing final . ! or ? at the very end is allowed.
 */
export function findValidQuote(quote: string, body: string): string[] | null {
  const wanted = squash(quote);
  if (wanted === "") return null;
  const sentences = splitSentences(body);
  const candidates = [
    ...sentences.map((s) => [s]),
    ...sentences.slice(0, -1).map((s, i) => [s, sentences[i + 1]]),
  ];
  const found = candidates.find((parts) => {
    const text = parts.join(" ");
    return (
      text === wanted ||
      (!ENDS_WITH_MARK.test(wanted) && ENDS_WITH_MARK.test(text) && text.slice(0, -1) === wanted)
    );
  });
  return found ?? null;
}

/** True if the quote is one whole sentence, or two back-to-back ones, of the body. */
export function isValidQuote(quote: string, body: string): boolean {
  return findValidQuote(quote, body) !== null;
}
