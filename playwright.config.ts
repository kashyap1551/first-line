import { defineConfig, devices } from "@playwright/test";
import { BASE_URL, E2E_SERVER_ENV, PORT } from "./e2e/env";

// npm run e2e: the end-to-end suite (Step 41). Builds the site, starts it with
// `next start` on port 3917 with invented values (e2e/env.ts) and drives it in
// Chromium. No real AI calls: answers are intercepted in the browser, and the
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
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: `${BASE_URL}/impressum`,
    // Never reuse a server that is already running: it could have the real key.
    reuseExistingServer: false,
    timeout: 240_000,
    // Set in the server's own environment, so they win over .env.local. Never printed.
    env: { ...E2E_SERVER_ENV },
    stdout: "ignore",
    stderr: "pipe",
  },
});
