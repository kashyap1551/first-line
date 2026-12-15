import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Step 95, point 4: two settings of the end-to-end test server that exist only because their
// absence made unrelated browser tests fail now and then (about 1 test load in 700 before the
// first, twice in about 2,900 Chromium runs before the second). Each was found with a log, not
// guessed. They are pinned here as text, so that putting either back fails a named test.

const frontDoor = readFileSync("e2e/https-server.mjs", "utf8");
const playwrightConfig = readFileSync("playwright.config.ts", "utf8");

describe("the end-to-end test server's settings (Step 95, point 4)", () => {
  it("next start is started on the name localhost, the name the gate rewrite in proxy.ts uses", () => {
    // With 127.0.0.1 the two names differed, next start took its own gate rewrite for another
    // site and fetched the gate page from itself with a second request that sometimes broke
    // ("read ECONNRESET", a 500 on the gate page).
    expect(frontDoor).toContain('"start", "-p", String(internalPort), "-H", "localhost"');
    expect(frontDoor).not.toMatch(/"-H",\s*"127\.0\.0\.1"/);
  });

  it("the https front door reaches next start by the same name, localhost", () => {
    expect(frontDoor).toMatch(/httpRequest\(\s*\{\s*host: "localhost",/);
    expect(frontDoor).not.toMatch(/host: "127\.0\.0\.1"/);
  });

  it("Chromium accepts the throwaway certificate at the first handshake (--ignore-certificate-errors)", () => {
    // Without it Chromium rejected the certificate on every new connection, then started the
    // request again; one request started again 32 times and failed with ERR_TOO_MANY_RETRIES.
    const chromium = playwrightConfig.slice(playwrightConfig.indexOf('name: "chromium"'), playwrightConfig.indexOf('name: "webkit"'));
    expect(chromium).toContain('"--ignore-certificate-errors"');
  });

  it("the flag is for Chromium only: WebKit keeps ignoreHTTPSErrors alone", () => {
    const webkit = playwrightConfig.slice(playwrightConfig.indexOf('name: "webkit"'));
    expect(webkit.slice(0, webkit.indexOf("webServer"))).not.toContain("ignore-certificate-errors");
  });
});
