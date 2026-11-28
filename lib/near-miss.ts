// Eval only: why did a quote fail? Plain code works out a "near miss" label
// from the cited articles. Never used by the product, never by the AI, and it
// does not change the quote check (lib/quote.ts).
//
// Labels, checked in this order (owner decision 2026-11-28); for each label every
// cited article is tried in the cited order before moving on to the next label:
//   no article cited               none of the cited ids is a help article
//   whole sentence (quote passes)  the real quote check passes (only possible for no_valid_source)
//   punctuation or spacing only    equals one whole sentence once quotes, dashes, arrows and spaces are made the same
//   letter case only               ... and letter case is ignored too
//   more than one sentence         equals two or more back-to-back whole sentences
//   crosses a sentence boundary    appears in the article, but runs across a sentence boundary
//   part of a sentence             appears inside one sentence
//   not in the article             none of the above

import type { Article } from "./content";
import { isWholeSentence, splitSentences } from "./quote";

export type NearMissLabel =
  | "no article cited"
  | "whole sentence (quote passes)"
  | "punctuation or spacing only"
  | "letter case only"
  | "more than one sentence"
  | "crosses a sentence boundary"
  | "part of a sentence"
  | "not in the article";

export type Closest = { article_id: string; sentence: string };

export type NearMiss = {
  label: NearMissLabel;
  /** The whole sentence(s) of a cited article that come closest. */
  closest: Closest[];
  /** Only for "not in the article": distinct quote words found in the closest sentence. */
  shared_words?: { shared: number; of: number };
};

/**
 * Makes curly and straight quotes, dashes and arrows the same, and removes every
 * space, line break and zero-width character. A plain ">" is not an arrow.
 */
export function normalise(text: string): string {
  return text
    .replace(/[‘’‚‛′]/g, "'")
    .replace(/[“”„‟″]/g, '"')
    .replace(/->|=>|[⇒⟶➔➜]/g, "→")
    .replace(/[‐‑‒–—―−]/g, "-")
    .replace(/[\s​‌‍⁠﻿]/g, "");
}

const MARK = /[.!?]$/;

/** quote equals sentence, or sentence without its final . ! ? when the quote has none. */
const sameSentence = (quote: string, sentence: string) =>
  quote === sentence ||
  (!MARK.test(quote) && MARK.test(sentence) && sentence.slice(0, -1) === quote);

const words = (text: string) => new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);

type Cited = { id: string; sentences: string[]; plain: string[] };

/** The first run of 2+ back-to-back sentences (shortest first, then earliest) that passes the test. */
function findRun(article: Cited, test: (joined: string) => boolean): Closest[] | null {
  const n = article.plain.length;
  for (let length = 2; length <= n; length++) {
    for (let start = 0; start + length <= n; start++) {
      if (test(article.plain.slice(start, start + length).join(""))) {
        return article.sentences
          .slice(start, start + length)
          .map((sentence) => ({ article_id: article.id, sentence }));
      }
    }
  }
  return null;
}

export function nearMiss(quote: string, citedIds: string[], articles: Article[]): NearMiss {
  const cited: Cited[] = [...new Set(citedIds)].flatMap((id) => {
    const article = articles.find((a) => a.id === id);
    if (!article) return [];
    const sentences = splitSentences(article.body);
    return [{ id, sentences, plain: sentences.map(normalise) }];
  });
  if (cited.length === 0) return { label: "no article cited", closest: [] };

  const q = normalise(quote);
  const one = (a: Cited, i: number) => [{ article_id: a.id, sentence: a.sentences[i] }];

  /** Tries every cited article in order; returns the first match. */
  const first = (find: (a: Cited) => Closest[] | null) => {
    for (const a of cited) {
      const found = find(a);
      if (found) return found;
    }
    return null;
  };
  const sentenceWhere = (test: (plain: string, i: number, a: Cited) => boolean) =>
    first((a) => {
      const i = a.plain.findIndex((plain, k) => test(plain, k, a));
      return i === -1 ? null : one(a, i);
    });

  const steps: [NearMissLabel, () => Closest[] | null][] = [
    ["whole sentence (quote passes)", () => sentenceWhere((_, i, a) => isWholeSentence(quote, a.sentences[i]))],
    ["punctuation or spacing only", () => (q === "" ? null : sentenceWhere((plain) => sameSentence(q, plain)))],
    [
      "letter case only",
      () => (q === "" ? null : sentenceWhere((plain) => sameSentence(q.toLowerCase(), plain.toLowerCase()))),
    ],
    ["more than one sentence", () => (q === "" ? null : first((a) => findRun(a, (joined) => sameSentence(q, joined))))],
    [
      "crosses a sentence boundary",
      () =>
        q === ""
          ? null
          : first((a) => (a.plain.some((p) => p.includes(q)) ? null : findRun(a, (joined) => joined.includes(q)))),
    ],
    ["part of a sentence", () => (q === "" ? null : sentenceWhere((plain) => plain.includes(q)))],
  ];
  for (const [label, find] of steps) {
    const closest = find();
    if (closest) return { label, closest };
  }

  // Not in the article: the sentence sharing the most distinct words (first one wins a tie).
  const quoteWords = words(quote);
  let best: { closest: Closest; shared: number } | null = null;
  for (const a of cited) {
    for (const sentence of a.sentences) {
      const inSentence = words(sentence);
      const shared = [...quoteWords].filter((w) => inSentence.has(w)).length;
      if (shared > 0 && (best === null || shared > best.shared)) {
        best = { closest: { article_id: a.id, sentence }, shared };
      }
    }
  }
  return {
    label: "not in the article",
    closest: best ? [best.closest] : [],
    shared_words: { shared: best?.shared ?? 0, of: quoteWords.size },
  };
}

// --- Showing hidden characters (for the report) ---

const INVISIBLE: Record<string, string> = {
  "\n": "line break",
  "\r": "line break",
  "\t": "tab",
  " ": "non-breaking space",
  " ": "narrow non-breaking space",
  "​": "zero-width space",
  "‌": "zero-width non-joiner",
  "‍": "zero-width joiner",
  "⁠": "word joiner",
  "﻿": "zero-width no-break space",
};

const NAMES: Record<string, string> = {
  ...INVISIBLE,
  "‑": "non-breaking hyphen",
  "‐": "hyphen",
  "‒": "figure dash",
  "–": "en dash",
  "—": "em dash",
  "―": "horizontal bar",
  "−": "minus sign",
  "‘": "left single quotation mark",
  "’": "right single quotation mark",
  "“": "left double quotation mark",
  "”": "right double quotation mark",
  "→": "rightwards arrow",
  "⇒": "rightwards double arrow",
  "…": "horizontal ellipsis",
  "€": "euro sign",
};

const code = (ch: string) => `U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`;
const isInvisible = (ch: string) => ch in INVISIBLE || /\p{C}/u.test(ch);

/** The text with line breaks, tabs and invisible spaces spelled out, e.g. "[line break]". */
export function visible(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/[\s\S]/gu, (ch) => (isInvisible(ch) ? `[${INVISIBLE[ch] ?? code(ch)}]` : ch));
}

/** Every character outside plain ASCII, by name, in order of first appearance, with counts. */
export function specialCharacters(text: string): string[] {
  const counts = new Map<string, number>();
  for (const ch of text.replace(/\r\n/g, "\n")) {
    if (/[\x20-\x7E]/.test(ch)) continue;
    counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }
  return [...counts].map(([ch, n]) => {
    const name = NAMES[ch];
    const label = [isInvisible(ch) ? "" : ch, code(ch), name ?? ""].filter((part) => part !== "").join(" ");
    return n > 1 ? `${label} × ${n}` : label;
  });
}
