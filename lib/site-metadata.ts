import type { Metadata } from "next";

/**
 * The site-wide metadata, used by app/layout.tsx. noindex on every page: the site
 * is a private demo, shared by invitation (owner decision 30 Nov, Step 37).
 */
export const SITE_METADATA: Metadata = {
  title: "FirstLine",
  description:
    "An AI support agent that answers from your help articles, hands over when unsure, and bills only when a customer confirms it helped.",
  robots: { index: false, follow: false },
};
