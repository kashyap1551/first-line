import type { Article } from "./content";

export type SearchResult = { id: string; score: number };

const TITLE_WEIGHT = 2;
const BODY_WEIGHT = 1;
const TOP_N = 5; // 3 until Step 82
// Words this long also match each other if they start with the same letters,
// so "remind" finds "reminder" and "integrate" finds "integration".
const SHARED_START = 6;

// A standard general-purpose English stopword list, including the pieces left
// behind when apostrophes are removed ("what's" becomes "what" and "s").
const STOPWORDS = new Set(
  `i me my myself we our ours ourselves you your yours yourself yourselves
  he him his himself she her hers herself it its itself they them their theirs
  themselves what which who whom this that these those am is are was were be
  been being have has had having do does did doing a an the and but if or
  because as until while of at by for with about against between into through
  during before after above below to from up down in out on off over under
  again further then once here there when where why how all any both each few
  more most other some such no nor not only own same so than too very can will
  just should now could would may might must shall
  s t d ll m o re ve y ain aren couldn didn doesn don hadn hasn haven isn ma
  mightn mustn needn shan shouldn wasn weren won wouldn`.split(/\s+/),
);

// "Word a customer might use" -> "word we match on". Applied to questions and
// articles alike. Written in the form words take after the trailing "s" is gone.
export const SYNONYMS: Record<string, string> = {
  estimate: "quote",
  spreadsheet: "csv",
  bill: "invoice",
  customer: "client",
  remove: "delete",
  erase: "delete",
  stop: "cancel",
  price: "cost",
  fix: "edit",
  modify: "edit",
  login: "sign",
  teammate: "member",
  application: "app",
  phone: "mobile",
  // Step 82 (owner decision, 8 Dec). Added only for: a known miss in DECISIONS, the
  // everyday names of the currencies A16 names, and general words for people on an
  // account. Not words taken from the version 3 test questions.
  backup: "export",
  dollar: "usd",
  pound: "gbp",
  sterling: "gbp",
  euro: "eur",
  franc: "chf",
  yen: "jpy",
  colleague: "user",
  employee: "user",
  staff: "user",
  accountant: "user",
  bookkeeper: "user",
  assistant: "user",
};

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word !== "" && !STOPWORDS.has(word))
    .map((word) =>
      word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : word,
    )
    .map((word) => (Object.hasOwn(SYNONYMS, word) ? SYNONYMS[word] : word));
}

function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < SHARED_START || b.length < SHARED_START) return false;
  return a.slice(0, SHARED_START) === b.slice(0, SHARED_START);
}

/** How much a word counts. */
type Weigh = (word: string) => number;

const EVERY_WORD_THE_SAME: Weigh = () => 1;

/**
 * The fewer articles a word is in, the more it counts: "logo" is in one and "invoice" in
 * most of them. The usual formula (BM25's), which stays above 0 for a word in all of them.
 */
function rarity(articles: Article[]): Weigh {
  const texts = articles.map(({ title, body }) => tokenize(`${title} ${body}`));
  return (word) => {
    const n = texts.filter((text) => text.some((other) => sameWord(word, other))).length;
    return Math.log(1 + (articles.length - n + 0.5) / (n + 0.5));
  };
}

/** Every article scoring above 0, highest first, ties by id. */
function rank(question: string, articles: Article[], weigh: Weigh): SearchResult[] {
  const words = [...new Set(tokenize(question))];

  return articles
    .map(({ id, title, body }) => {
      const titleWords = tokenize(title);
      const bodyWords = tokenize(body);
      const score = words.reduce((sum, word) => {
        const inTitle = titleWords.some((other) => sameWord(word, other));
        const inBody = bodyWords.some((other) => sameWord(word, other));
        const places = (inTitle ? TITLE_WEIGHT : 0) + (inBody ? BODY_WEIGHT : 0);
        return places === 0 ? sum : sum + weigh(word) * places;
      }, 0);
      return { id, score };
    })
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

/**
 * The parts of a question that asks more than one thing: split at " and " and ", ",
 * and at "?" when there is more than one. Otherwise there are no parts.
 */
export function questionParts(question: string): string[] {
  const severalQuestions = question.indexOf("?") !== question.lastIndexOf("?");
  const separator = severalQuestions ? /\s+and\s+|,\s+|\?/i : /\s+and\s+|,\s+/i;
  const parts = question
    .split(separator)
    .map((part) => part.trim())
    .filter((part) => part !== "");
  return parts.length > 1 ? parts : [];
}

/**
 * The best-matching articles, at most TOP_N. In a question with parts, each part's
 * best article has a guaranteed place (Step 82b) and comes first; the other places
 * go by the whole question's ranking. `previous`, the chat's last question, counts
 * as one more part (Step 84), also when its article shares no word with the new
 * one. Scores are always for the new question, so if there are more guaranteed
 * articles than places, the highest of them get in.
 */
function top(question: string, articles: Article[], previous: string | undefined, weigh: Weigh): SearchResult[] {
  const ranked = rank(question, articles, weigh);
  const parts = [...questionParts(question), ...(previous === undefined ? [] : [previous])];
  const best = new Set(parts.flatMap((part) => rank(part, articles, weigh).slice(0, 1)).map((r) => r.id));
  const unranked = [...best].filter((id) => !ranked.some((r) => r.id === id)).map((id) => ({ id, score: 0 }));
  const guaranteed = [...ranked.filter((r) => best.has(r.id)), ...unranked];
  return [...guaranteed, ...ranked.filter((r) => !best.has(r.id))].slice(0, TOP_N);
}

/** Every word counts the same. For the AI's first call, "Did you mean" and the gap finder. */
export function search(question: string, articles: Article[], previous?: string): SearchResult[] {
  return top(question, articles, previous, EVERY_WORD_THE_SAME);
}

/**
 * The articles for the AI's second look, when it couldn't answer from the ones above (Step 114):
 * the same search, but a rare word counts for more. Without that, "Can I put my logo on
 * invoices" fills all five places with articles about invoices.
 */
export function articlesFor(question: string, articles: Article[], previous?: string): SearchResult[] {
  return top(question, articles, previous, rarity(articles));
}
