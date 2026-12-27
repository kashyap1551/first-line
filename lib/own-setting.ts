// The setting OWN_ARTICLES_ENABLED (Step 124). On its own, because proxy.ts reads it too.

/** Off unless it says exactly "true". */
export const ownArticlesOn = (setting: string | undefined) => setting === "true";
