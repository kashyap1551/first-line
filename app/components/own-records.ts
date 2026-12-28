"use client";

import { useSyncExternalStore } from "react";
import { createEventStore } from "@/lib/chat-store";
import { createArticleStore } from "@/lib/own-store";

// What a visitor brought (Step 124), in this tab's sessionStorage: the articles, and the chat,
// tickets and bill about them, apart from the demo's. One of each for the whole site, so that
// "Your articles", "Team inbox" and "Billing" show the same (Step 128).

export const articleStore = createArticleStore(() => window.sessionStorage);
export const ownEvents = createEventStore(() => window.sessionStorage, { keepsCount: true });

const subscribe = (onChange: () => void) => {
  const stops = [articleStore.subscribe(onChange), ownEvents.subscribe(onChange)];
  return () => stops.forEach((stop) => stop());
};
const hasAny = () => articleStore.load().articles.length > 0 || ownEvents.load().length > 0;

/** Whether this tab holds anything of the visitor's own; null on the server. */
export const useHasOwn = () => useSyncExternalStore(subscribe, hasAny, () => null);
