import { defineConfig } from "@playwright/test";
import { BASE_URL, E2E_SERVER_ENV, INTERNAL_PORT, PORT } from "./e2e/env";

// npm run pictures (Step 87): takes the pictures for the access page, the README and
// docs/pictures/look. It builds the site and starts it exactly as the E2E suite does
// (invented access code, fake AI key, test-only https front door). The fake AI is the
// browser-side interception in e2e/take.pictures.ts, with replies recorded in a committed
// eval report: no AI is called. One browser (Chromium); files are e2e/*.pictures.ts, so
// neither `npm run e2e` nor vitest ever runs them.

export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.pictures.ts",
  fullyParallel: false,
  forbidOnly: true,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL: BASE_URL, trace: "off", ignoreHTTPSErrors: true },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
  webServer: {
    command: `npm run build && node e2e/https-server.mjs ${PORT} ${INTERNAL_PORT}`,
    url: `${BASE_URL}/impressum`,
    ignoreHTTPSErrors: true,
    reuseExistingServer: false,
    timeout: 240_000,
    env: { ...E2E_SERVER_ENV },
    stdout: "ignore",
    stderr: "pipe",
  },
});
