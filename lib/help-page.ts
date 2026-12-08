import type { Article } from "./content";
import { splitSentences } from "./quote";

export type CategoryGroup = { category: string; articles: Article[] };

/** Groups articles by category, keeping the order in which categories first appear. */
export function groupByCategory(articles: Article[]): CategoryGroup[] {
  const groups: CategoryGroup[] = [];
  for (const article of articles) {
    let group = groups.find((g) => g.category === article.category);
    if (!group) {
      group = { category: article.category, articles: [] };
      groups.push(group);
    }
    group.articles.push(article);
  }
  return groups;
}

export function titlesById(articles: Article[]): Record<string, string> {
  return Object.fromEntries(articles.map((a) => [a.id, a.title]));
}

/** Belongs with every price: shown under a quote that leaves it out (Step 85, owner decision 8 Dec). */
const PRICE_NOTE = "Prices exclude VAT.";

/** The sentence to show with a quote, for each article that contains it. */
export function priceNotesById(articles: Article[]): Record<string, string> {
  return Object.fromEntries(
    articles.filter((a) => splitSentences(a.body).includes(PRICE_NOTE)).map((a) => [a.id, PRICE_NOTE]),
  );
}
