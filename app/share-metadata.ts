import type { Metadata } from "next";
import { SITE_METADATA } from "@/lib/site-metadata";
// Imported rather than placed in app/, so it is served from /_next/, which the access code
// doesn't cover: a shared link can show it (Step 120, finding 30).
import share from "./share.png";

const TITLE = "FirstLine: AI support that bills only when the customer says it helped";

/** The picture and words a shared link shows, for the pages open without the code. */
export const SHARE: Metadata = {
  // On Vercel this is the site's own domain; anywhere else the picture is looked for locally.
  metadataBase: new URL(
    process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000",
  ),
  openGraph: {
    type: "website",
    siteName: "FirstLine",
    title: TITLE,
    description: SITE_METADATA.description ?? undefined,
    images: [{ url: share.src, width: share.width, height: share.height, alt: TITLE }],
  },
  twitter: { card: "summary_large_image" },
};
