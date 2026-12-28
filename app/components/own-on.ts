import { connection } from "next/server";
import { use } from "react";
import { ownArticlesOn } from "@/lib/own-setting";

/**
 * OWN_ARTICLES_ENABLED, read for this request and never when the site is built (Step 128): otherwise
 * the copy of a page that a menu link fetches ahead keeps the build's setting. Outside Next (the unit
 * tests, which draw pages by hand) there is no request to wait for.
 */
export function useOwnArticlesOn() {
  if (process.env.NEXT_RUNTIME) use(connection());
  return ownArticlesOn(process.env.OWN_ARTICLES_ENABLED);
}
