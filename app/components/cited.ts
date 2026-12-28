"use client";

import { useSyncExternalStore } from "react";

// Step 129: the sentence an answer quoted, shown in the article opened from it, with the way back
// to the answer. Only held while the page is open; nothing is stored or sent.

/** `article` is the opened element's id; `from` is the link that opened it. */
export type Cited = { article: string; quotes: string[]; from: HTMLElement };

let cited: Cited | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export function showCited(next: Cited) {
  cited = next;
  listeners.forEach((listener) => listener());
}

export const useCited = () => useSyncExternalStore(subscribe, () => cited, () => null);
