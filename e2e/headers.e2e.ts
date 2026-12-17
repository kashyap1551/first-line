import type { Page, Response } from "@playwright/test";
import { BASE_URL } from "./env";
import { expect, test } from "./fixtures";
import { enterCode, settled, SITE_PAGES, GATE_HEADING } from "./helpers";
import { refusedFrameWording } from "./refused-frame";
import { scriptNonceProblems } from "./script-nonces";

// Security headers as the built site serves them (Step 43).

const POLICY =
  /^default-src 'self'; script-src 'self' 'nonce-([A-Za-z0-9+/=]+)' 'strict-dynamic'; style-src 'self' 'nonce-\1'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests$/;

const FIXED: Record<string, string> = {
  "x-frame-options": "DENY",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "cross-origin-opener-policy": "same-origin",
  "x-robots-tag": "noindex, nofollow",
};

/**
 * The nonces on the scripts of one page load (Step 95, point 4). The rule, and why it is not "every script
 * on the live page has the nonce" (the cause of the flaky failures of this test), is in e2e/script-nonces.ts.
 */
async function checkScripts(page: Page, html: string, nonce: string) {
  const scripts = await page.evaluate(() => [...document.scripts].map((s) => ({ src: s.getAttribute("src"), nonce: s.nonce ?? "" })));
  expect(scripts.length).toBeGreaterThan(0);
  expect(scriptNonceProblems({ html, scripts, nonce }), "scripts with the wrong nonce").toEqual([]);
}

/** Checks one page load's headers and scripts and returns its nonce and the HTML the server sent. */
async function checkHeaders(page: Page, response: Response | null): Promise<{ nonce: string; html: string }> {
  expect(response, "the page answered").not.toBeNull();
  const headers = response!.headers();
  const match = POLICY.exec(headers["content-security-policy"] ?? "");
  expect(match, `Content-Security-Policy: ${headers["content-security-policy"]}`).not.toBeNull();
  for (const [name, value] of Object.entries(FIXED)) expect(headers[name], name).toBe(value);
  expect(headers["x-powered-by"]).toBeUndefined();
  const html = await response!.text();
  await checkScripts(page, html, match![1]);
  return { nonce: match![1], html };
}

test("a visitor without the code opens the gate twice, and both loads carry the security headers with different nonces", async ({ page }) => {
  const first = await checkHeaders(page, await page.goto("/"));
  await expect(page.getByRole("heading", { name: GATE_HEADING })).toBeVisible();
  const second = await checkHeaders(page, await page.reload());
  expect(second.nonce).not.toBe(first.nonce);
});

test.describe("after entering the code", () => {
  for (const path of SITE_PAGES) {
    test(`a visitor opens ${path} twice, and both loads carry the security headers with different nonces`, async ({ page }) => {
      await enterCode(page);
      const first = await checkHeaders(page, await page.goto(path));
      await settled(page);
      // Once the page has gone quiet, Next.js has added the scripts it loads for itself (see checkScripts):
      // the same check, now on the page as it ends up.
      await page.waitForLoadState("networkidle");
      await checkScripts(page, first.html, first.nonce);
      const second = await checkHeaders(page, await page.reload());
      await settled(page);
      await page.waitForLoadState("networkidle");
      await checkScripts(page, second.html, second.nonce);
      expect(second.nonce).not.toBe(first.nonce);
    });
  }
});

// How each browser words a refused frame depends on the browser AND the operating
// system (Step 74b; Step 75a): see e2e/refused-frame.ts. Exact values only.
// The refused frame's address in each browser (Step 74b, Chinmay's decision (a) of
// 4 Dec, exactly these): Chromium swaps in its own error page; WebKit keeps the
// asked-for address but shows nothing. Any other browser has no entry, so the test
// fails there.
const REFUSED_FRAME_ADDRESS: Record<string, string> = {
  chromium: "chrome-error://chromewebdata/",
  webkit: `${BASE_URL}/impressum`,
};

test("a page tries to show /impressum in a frame, and the site refuses to appear in it", async ({ browser, browserName }) => {
  // First, so a browser or system with no decided wording fails at once, naming both.
  const expectedWording = refusedFrameWording(browserName, process.platform);
  // Its own browser, outside the error watcher: the browser is expected to log that it
  // refused the frame. The framing page is answered by the test itself, on the site's own
  // address: Chromium's local-network protection blocks a page on any other address from
  // even requesting localhost, so the site's headers would never be tested. frame-ancestors
  // 'none' and X-Frame-Options: DENY refuse every framing page, even one on the same
  // address, so if this one is refused, every other website is too.
  const FRAMING_PAGE = `${BASE_URL}/framing-test`;
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    const refused: string[] = [];
    page.on("requestfailed", (request) => {
      if (request.url() === `${BASE_URL}/impressum`) refused.push(request.failure()?.errorText ?? "");
    });
    await page.route(FRAMING_PAGE, (route) =>
      route.fulfill({
        contentType: "text/html",
        body: `<!doctype html><title>Framing page</title><h1>Framing page</h1><iframe src="${BASE_URL}/impressum"></iframe>`,
      }),
    );
    const framed = page.waitForResponse(`${BASE_URL}/impressum`);
    await page.goto(FRAMING_PAGE);
    const response = await framed;
    expect(response.headers()["x-frame-options"]).toBe("DENY");
    expect(response.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
    await expect(page.getByRole("heading", { name: "Framing page" })).toBeVisible();
    await expect.poll(() => refused).toEqual([expectedWording]);
    // The frame stays empty and never shows the Impressum. Its address is each
    // browser's own (see REFUSED_FRAME_ADDRESS); in both, its visible text is empty.
    const frame = page.frames().find((f) => f !== page.mainFrame())!;
    expect(frame.url()).toBe(REFUSED_FRAME_ADDRESS[browserName]);
    expect(await frame.evaluate(() => document.documentElement.innerText)).toBe("");
    expect(await frame.content()).not.toContain("FirstLine is a private portfolio project");
  } finally {
    await context.close();
  }
});
