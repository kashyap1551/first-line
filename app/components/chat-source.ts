"use client";

import { createContext, useContext } from "react";
import type { EventStore } from "@/lib/chat-store";
import type { Article } from "@/lib/content";

// The demo's chat, inbox and bill are also used on /own, about a visitor's own articles
// (Step 124). These say which record and which articles they are about. Null: the demo's.

export const StoreContext = createContext<EventStore | null>(null);
export const OwnContext = createContext<Article[] | null>(null);
export const useOwnArticles = () => useContext(OwnContext);
