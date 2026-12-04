import { defineConfig, devices } from "@playwright/test";
import { BASE_URL, E2E_SERVER_ENV, INTERNAL_PORT, PORT } from "./e2e/env";

// npm run e2e: the end-to-end suite (Step 41). Builds the site, starts it with
// `next start` with invented values (e2e/env.ts) behind a test-only https front
// door on port 3917 (e2e/https-server.mjs, Step 74), and drives it in Chromium
// and WebKit (Safari's engine). The certificate is a throwaway one made at test
// time, so the browsers are told to accept it (ignoreHTTPSErrors); nothing else
// is relaxed. No real AI calls: answers are intercepted in the browser, and the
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
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: {
    command: `npm run build && node e2e/https-server.mjs ${PORT} ${INTERNAL_PORT}`,
    url: `${BASE_URL}/impressum`,
    ignoreHTTPSErrors: true,
    // Never reuse a server that is already running: it could have the real key.
    reuseExistingServer: false,
    timeout: 240_000,
    // Set in the server's own environment, so they win over .env.local. Never printed.
    env: { ...E2E_SERVER_ENV },
    stdout: "ignore",
    stderr: "pipe",
  },
});
