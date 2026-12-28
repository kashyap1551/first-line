// Step 124: a visitor's articles, kept in the tab's own storage (sessionStorage), which the
// browser empties when the tab is closed. Never localStorage, never the server.

import "./no-eval";
import { z } from "zod";
import { LIMITS, type ArticleSet } from "./own-articles";

export const ARTICLES_KEY = "firstline:v1:own-articles";
/** The text still in the paste box, so that a reload doesn't lose it. */
export const DRAFT_KEY = "firstline:v1:own-draft";

const Schema = z.object({
  next: z.number().int().positive(),
  articles: z.array(z.object({ id: z.string(), title: z.string(), body: z.string() })).max(LIMITS.articles),
});

const EMPTY: ArticleSet = { next: 1, articles: [] };

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function createArticleStore(getStorage: () => Store | undefined) {
  let memory: ArticleSet | null = null;
  let kept = true;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());

  function read(): ArticleSet {
    try {
      const raw = getStorage()?.getItem(ARTICLES_KEY);
      return raw ? Schema.parse(JSON.parse(raw)) : EMPTY;
    } catch {
      return EMPTY;
    }
  }

  function write(key: string, value: string | null) {
    try {
      if (value === null) getStorage()!.removeItem(key);
      else getStorage()!.setItem(key, value);
      kept = true;
    } catch {
      kept = false;
    }
  }

  return {
    /** The same object comes back until something changes. */
    load: (): ArticleSet => (memory ??= read()),
    /** False when the last change could only be held in memory. */
    kept: () => kept,
    save(set: ArticleSet) {
      memory = set;
      write(ARTICLES_KEY, JSON.stringify(set));
      notify();
    },
    draft(): string {
      try {
        return getStorage()?.getItem(DRAFT_KEY) ?? "";
      } catch {
        return "";
      }
    },
    saveDraft(text: string) {
      write(DRAFT_KEY, text === "" ? null : text);
    },
    clearAll() {
      memory = EMPTY;
      write(ARTICLES_KEY, null);
      write(DRAFT_KEY, null);
      notify();
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
