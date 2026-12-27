"use client";

import { useCallback, useContext, useSyncExternalStore } from "react";
import { STORAGE_KEY, createEventStore } from "@/lib/chat-store";
import { StoreContext } from "./chat-source";

// One record of demo questions, shared by /demo, /team and /team/billing.

export const store = createEventStore(() => window.localStorage);

/** Which record the chat, inbox and bill show: the demo's, unless a page gives its own (Step 124). */
export const useStore = () => useContext(StoreContext) ?? store;

/** The record, or null while the page is drawn on the server (no browser storage there). */
export function useEvents() {
  const current = useStore();
  const subscribe = useCallback(
    (onChange: () => void) => {
      const unsubscribe = current.subscribe(onChange);
      const onStorage = (e: StorageEvent) => {
        if (e.key === STORAGE_KEY || e.key === null) current.reload();
      };
      window.addEventListener("storage", onStorage);
      return () => {
        unsubscribe();
        window.removeEventListener("storage", onStorage);
      };
    },
    [current],
  );
  return useSyncExternalStore(subscribe, current.load, () => null);
}

/** A date and time in the visitor's own format. Only call it in the browser. */
export const formatTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
