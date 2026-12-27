import { defineConfig, devices } from "@playwright/test";
import { BASE_URL, E2E_SERVER_ENV, INTERNAL_PORT, OWN_BASE_URL, OWN_INTERNAL_PORT, OWN_PORT, PORT } from "./e2e/env";

// npm run e2e: the end-to-end suite (Step 41). Builds the site, starts it with
// `next start` with invented values (e2e/env.ts) behind a test-only https front
// door on port 3917 (e2e/https-server.mjs, Step 74), and drives it in Chromium
// and WebKit (Safari's engine). The certificate is a throwaway one made at test
// time, so the browsers are told to accept it (ignoreHTTPSErrors, and in Chromium
// also the launch flag explained below); nothing else is relaxed. No real AI calls: answers are intercepted in the browser, and the
// server's AI key is fake. Not part of `npm run check` (too slow).
// Test files are e2e/*.e2e.ts (not *.spec.ts, so vitest never picks them up).

export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.e2e.ts",
  fullyParallel: false,
  forbidOnly: true,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: BASE_URL,
    trace: "off",
    ignoreHTTPSErrors: true,
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // Step 95, point 4 (found with the browser's own network log, 15 Dec): with
        // only ignoreHTTPSErrors, Chromium first REJECTS the throwaway certificate
        // on every new connection (the server saw an "unknown certificate" alert
        // each time), then lets the request through and starts it again. When a
        // page sent a burst of requests on fresh connections, one request was
        // started again 32 times (most need 1 to 6) and Chromium gave up with
        // net::ERR_TOO_MANY_RETRIES: twice in about 2,900 Chromium test runs.
        // With this flag the certificate is accepted at the first handshake (the
        // same relaxation as ignoreHTTPSErrors, for this test server only): no
        // rejected handshakes and no restarts. WebKit does not need it.
        launchOptions: { args: ["--ignore-certificate-errors"] },
      },
    },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  // Started one after the other: the first builds, the second serves the same build with
  // OWN_ARTICLES_ENABLED on (Step 124).
  webServer: [
    { command: `npm run build && node e2e/https-server.mjs ${PORT} ${INTERNAL_PORT}`, url: `${BASE_URL}/impressum`, env: { ...E2E_SERVER_ENV } },
    {
      command: `node e2e/https-server.mjs ${OWN_PORT} ${OWN_INTERNAL_PORT}`,
      url: `${OWN_BASE_URL}/impressum`,
      env: { ...E2E_SERVER_ENV, OWN_ARTICLES_ENABLED: "true" },
    },
  ].map((server) => ({
    ...server,
    ignoreHTTPSErrors: true,
    // Never reuse a server that is already running: it could have the real key.
    reuseExistingServer: false,
    timeout: 240_000,
    // Set in the server's own environment, so they win over .env.local. Never printed.
    stdout: "ignore" as const,
    stderr: "pipe" as const,
  })),
});
