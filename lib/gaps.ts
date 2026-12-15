import type { Article } from "./content";
import type { Conversation } from "./insights";
import { search, tokenize } from "./search";

// The knowledge-gap finder (Step 93). Plain code only. A gap is a question that went to a
// person because the AI read what search found and none of it answered (reason ai_unsure).
// Hard rules, failed quotes and other languages are not gaps in the help articles.

export type GapQuestion = { id: string; question: string; closest: string | null };
export type Gap = { id: string; questions: GapQuestion[] };

// Two questions are about the same thing when they share at least 2 words, and those are
// at least 40% of all their different words (so a long message can't pull in everything).
const SHARED_WORDS = 2;
const SHARED_SHARE = 0.4;

function similar(a: Set<string>, b: Set<string>): boolean {
  const shared = [...a].filter((word) => b.has(word)).length;
  return shared >= SHARED_WORDS && shared / (a.size + b.size - shared) >= SHARED_SHARE;
}

/** The groups, the biggest first; for equal size the one search matched worst first. */
export function findGaps(list: Conversation[], articles: Article[]): Gap[] {
  type Item = GapQuestion & { words: Set<string>; score: number; order: number };
  const items: Item[] = list
    .filter((c) => c.outcome === "handover" && c.reason === "ai_unsure")
    .map(({ id, question }, order) => {
      const best = [...search(question, articles)].sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))[0];
      return { id, question, closest: best?.id ?? null, score: best?.score ?? 0, words: new Set(tokenize(question)), order };
    });

  let groups: Item[][] = [];
  for (const item of items) {
    const joins = groups.filter((group) => group.some((other) => similar(item.words, other.words)));
    groups = [...groups.filter((group) => !joins.includes(group)), [...joins.flat(), item].sort((a, b) => a.order - b.order)];
  }

  const best = (group: Item[]) => Math.max(...group.map((i) => i.score));
  return groups
    .sort((a, b) => b.length - a.length || best(a) - best(b) || a[0].order - b[0].order)
    .map((group) => ({
      id: `gap-${group[0].id}`,
      questions: group.map(({ id, question, closest }) => ({ id, question, closest })),
    }));
}
