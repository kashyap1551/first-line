// Eval only: why did a quote fail? Plain code works out a "near miss" label
// from the cited articles. Never used by the product, never by the AI, and it
// does not change the quote check (lib/quote.ts).
//
// Labels, checked in this order (owner decisions 2026-11-28, updated in Step 14);
// for each label every cited article is tried in the cited order before moving on:
//   no article cited                     none of the cited ids is a help article
//   quote passes (one or two sentences)  the real quote check passes (no_valid_source, or another
//                                        quote or the list of quotes was the problem)
//   punctuation or spacing only          one whole sentence, or two back-to-back ones, once quotes,
//                                        dashes, arrows and spaces are made the same
//   letter case only                     ... and letter case is ignored too
//   more than one sentence               made only of whole sentences of the cited articles, but not a
//                                        passing pair: 3+, wrong order, not next to each other, or
//                                        from two articles (closest listed in the quote's order)
//   crosses a sentence boundary          appears in the article, but runs across a sentence boundary
//   part of a sentence                   appears inside one sentence
//   not in the article                   none of the above
//
// Since Step 84a each quote belongs to one article and is labelled against that one
// (quoteNearMiss). One more label then:
//   from another cited article           it passes the rule, but in a different cited article

import type { Article } from "./content";
import { findValidQuote, splitSentences } from "./quote";

export type NearMissLabel =
  | "no article cited"
  | "quote passes (one or two sentences)"
  | "punctuation or spacing only"
  | "letter case only"
  | "more than one sentence"
  | "crosses a sentence boundary"
  | "part of a sentence"
  | "not in the article"
  | "from another cited article";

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

/**
 * Splits the quote into 2+ whole sentences taken from any cited article, in the
 * quote's order (a sentence may repeat). Only the very last one may miss its final
 * . ! or ?. Returns the first split found, trying sentences in cited order.
 */
function splitIntoSentences(q: string, cited: Cited[]): Closest[] | null {
  const pieces = cited.flatMap((a) =>
    a.plain.map((plain, i) => ({ plain, closest: { article_id: a.id, sentence: a.sentences[i] } })),
  );
  const deadEnds = new Set<number>();
  const from = (pos: number): Closest[] | null => {
    if (deadEnds.has(pos)) return null;
    for (const piece of pieces) {
      const rest = q.slice(pos);
      if (rest === piece.plain || (MARK.test(piece.plain) && rest === piece.plain.slice(0, -1))) {
        return [piece.closest];
      }
      if (rest.startsWith(piece.plain)) {
        const more = from(pos + piece.plain.length);
        if (more) return [piece.closest, ...more];
      }
    }
    deadEnds.add(pos);
    return null;
  };
  const found = q === "" ? null : from(0);
  return found && found.length >= 2 ? found : null;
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

  /** One whole sentence, or two back-to-back ones (singles tried first), that pass the test. */
  const oneOrTwo = (test: (plain: string) => boolean) =>
    q === ""
      ? null
      : first((a) => {
          const i = a.plain.findIndex(test);
          if (i !== -1) return one(a, i);
          const j = a.plain.slice(0, -1).findIndex((plain, k) => test(plain + a.plain[k + 1]));
          return j === -1 ? null : [...one(a, j), ...one(a, j + 1)];
        });

  const steps: [NearMissLabel, () => Closest[] | null][] = [
    [
      "quote passes (one or two sentences)",
      () =>
        first((a) => {
          const found = findValidQuote(quote, a.sentences.join(" "));
          return found ? found.map((sentence) => ({ article_id: a.id, sentence })) : null;
        }),
    ],
    ["punctuation or spacing only", () => oneOrTwo((plain) => sameSentence(q, plain))],
    ["letter case only", () => oneOrTwo((plain) => sameSentence(q.toLowerCase(), plain.toLowerCase()))],
    ["more than one sentence", () => splitIntoSentences(q, cited)],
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

/**
 * Why one quote of the list failed, or that it passes: judged against its own article.
 * A quote of another cited article is named as that, and sentences joined from two
 * articles stay "more than one sentence".
 */
export function quoteNearMiss(quote: string, articleId: string, citedIds: string[], articles: Article[]): NearMiss {
  const own = nearMiss(quote, [articleId], articles);
  if (own.label === "quote passes (one or two sentences)") return own;
  const others = citedIds.filter((id) => id !== articleId);
  const elsewhere = others.length === 0 ? null : nearMiss(quote, others, articles);
  if (elsewhere?.label === "quote passes (one or two sentences)") {
    return { label: "from another cited article", closest: elsewhere.closest };
  }
  const across = nearMiss(quote, [articleId, ...others], articles);
  return across.label === "more than one sentence" ? across : own;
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
