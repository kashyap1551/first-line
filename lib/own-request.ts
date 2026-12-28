// Step 124: what travels with a question about a visitor's own articles, and what the server
// takes. The browser picks the articles with the same search the server uses for the demo's, and
// sends only those. Nothing here is stored or logged.

import "./no-eval";
import { z } from "zod";
import { isShort } from "./clarify";
import type { Article } from "./content";
import type { Turn } from "./history";
import { openerReply } from "./openers";
import { LIMITS, size } from "./own-articles";
import { matchRule } from "./rules";
import { articlesFor, search } from "./search";
import { previousQuestion, smallTalk } from "./smalltalk";

export const OWN_CATEGORY = "Yours";

export type OwnSelection = {
  /** Only the articles this question needs. */
  articles: Article[];
  /** For the AI's first call, in the search's order. */
  first: string[];
  /** For its second look, if it can't answer from those. */
  second: string[];
};

const NOTHING = (): OwnSelection => ({ articles: [], first: [], second: [] });

/**
 * The articles to send with one question. None at all when code answers it without the AI (a hard
 * rule, small talk, "Did you mean"), in the same order of tests as lib/answer.ts.
 */
export function chooseArticles(input: string, articles: Article[], history: readonly Turn[], fromTitle = false): OwnSelection {
  const question = input.trim();
  const followsAnswer = history.some((turn) => turn.answered);
  const picked = fromTitle ? articles.find((a) => a.title === question) : undefined;
  if (matchRule(question) !== null || smallTalk(question) !== null) return NOTHING();
  if (openerReply(question, { followsAnswer }) !== null) return NOTHING();
  if (!picked && !followsAnswer && isShort(question)) return NOTHING();

  const previous = previousQuestion(history);
  const { first, second } = fitsTen(
    picked?.id,
    search(question, articles, previous).map((r) => r.id),
    articlesFor(question, articles, previous).map((r) => r.id),
  );
  const needed = new Set([...first, ...second, ...(picked ? [picked.id] : [])]);
  return { articles: articles.filter((a) => needed.has(a.id)), first, second };
}

const PICKS = 5;
/** Five for each look. The privacy page says "up to 10" (Step 128). */
const MOST = 2 * PICKS;

/**
 * A title picked from "Did you mean" travels too. If it is in neither look and both are full of other
 * articles, the last one of the second look gives up its place.
 */
export function fitsTen(picked: string | undefined, first: string[], second: string[]) {
  const all = new Set([...first, ...second, ...(picked ? [picked] : [])]);
  return { first, second: all.size > MOST ? second.slice(0, -1) : second };
}
const CONTROL = /[^\P{Cc}\t\n\r]/u;

const id = z.string().regex(/^A\d{2,4}$/);
const words = (max: number) =>
  z
    .string()
    .min(1)
    .max(max)
    .refine((text) => !CONTROL.test(text));
const unique = (list: string[]) => new Set(list).size === list.length;

const OwnSchema = z
  .strictObject({
    articles: z.array(z.strictObject({ id, title: words(LIMITS.title), body: words(LIMITS.article) })).max(MOST),
    first: z.array(id).max(PICKS),
    second: z.array(id).max(PICKS),
  })
  .refine(({ articles, first, second }) => {
    const sent = new Set(articles.map((a) => a.id));
    return (
      sent.size === articles.length &&
      unique(first) &&
      unique(second) &&
      [...first, ...second].every((one) => sent.has(one)) &&
      size(articles) <= LIMITS.characters
    );
  });

/** The `own` part of a request, checked; null when it isn't exactly that. */
export function readOwn(value: unknown): OwnSelection | null {
  const parsed = OwnSchema.safeParse(value);
  if (!parsed.success) return null;
  return { ...parsed.data, articles: parsed.data.articles.map((a) => ({ ...a, category: OWN_CATEGORY })) };
}
