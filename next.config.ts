import type { NextConfig } from "next";

// The fixed security headers on every route (Step 43). Written here, not imported from
// lib/: importing a project file into next.config.ts broke `npm run dev` (Turbopack
// could no longer resolve next/font). Pinned in tests/security-headers.test.ts.
const FIXED_SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // No "X-Powered-By: Next.js" header (Step 43).
  poweredByHeader: false,
  // noindex on every response, pages and API alike (owner decision 30 Nov, Step 37),
  // plus the fixed security headers (Step 43). The Content Security Policy is set
  // per request in proxy.ts, because it carries a fresh nonce.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, ...FIXED_SECURITY_HEADERS],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
      // "file.md?raw" is loaded as text at build time (lib/help-centre.ts).
      "*.md": { condition: { query: "?raw" }, type: "text" },
    },
  },
};

export default nextConfig;
