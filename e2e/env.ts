// The values the E2E server runs with (Step 41). All invented, never real ones.
// They are set in the server's own environment, which Next.js checks before
// .env.local (node_modules/next/dist/docs/01-app/02-guides/environment-variables.md,
// "Environment Variable Load Order": process.env first), so a real key or code in
// .env.local is never used by the E2E suite.
// With the fake keys, any AI call that slips through is refused (401): the site
// shows "busy" and no tokens are used. The provider is pinned too, so a setting
// in .env.local never reaches these tests (Step 93).

export const PORT = 3917;
/**
 * https since Step 74, so WebKit can run the suite: e2e/https-server.mjs serves
 * this address with a throwaway certificate and passes everything through to the
 * built site on INTERNAL_PORT (localhost, this computer only).
 */
export const BASE_URL = `https://localhost:${PORT}`;
export const INTERNAL_PORT = 3918;

/**
 * A second copy of the same build with OWN_ARTICLES_ENABLED on (Step 124), for e2e/own.e2e.ts. The
 * first server keeps it off, so every other test sees the site as it is without the setting.
 */
export const OWN_PORT = 3919;
export const OWN_INTERNAL_PORT = 3920;
export const OWN_BASE_URL = `https://localhost:${OWN_PORT}`;

/** An invented access code for the E2E server only (36 characters). */
export const E2E_ACCESS_CODE = "e2e-invented-gate-code-not-real-7319";

export const E2E_SERVER_ENV = {
  DEMO_ACCESS_CODE: E2E_ACCESS_CODE,
  GROQ_API_KEY: "fake-e2e-key-not-real",
  AI_PROVIDER: "groq",
  ANTHROPIC_API_KEY: "fake-e2e-key-not-real",
  AI_ENABLED: "true",
  OWN_ARTICLES_ENABLED: "false",
} as const;
