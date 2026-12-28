"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { Article } from "@/lib/content";
import { OWN_CATEGORY } from "@/lib/own-request";
import { OwnContext, StoreContext } from "./chat-source";
import { articleStore, ownEvents } from "./own-records";

/** Whatever is inside shows the visitor's own articles, chat, tickets and bill. */
export function OwnRecords({ children }: { children: React.ReactNode }) {
  const set = useSyncExternalStore(articleStore.subscribe, articleStore.load, () => null);
  const articles: Article[] = useMemo(() => (set?.articles ?? []).map((a) => ({ ...a, category: OWN_CATEGORY })), [set]);
  return (
    <OwnContext value={articles}>
      <StoreContext value={ownEvents}>{children}</StoreContext>
    </OwnContext>
  );
}
