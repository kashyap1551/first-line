import type { Page, Response } from "@playwright/test";
import { BASE_URL } from "./env";
import { expect, test } from "./fixtures";
import { enterCode, settled, SITE_PAGES } from "./helpers";
import { refusedFrameWording } from "./refused-frame";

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

/** Checks one page load's headers and returns its nonce. */
async function checkHeaders(page: Page, response: Response | null): Promise<string> {
  expect(response, "the page answered").not.toBeNull();
  const headers = response!.headers();
  const match = POLICY.exec(headers["content-security-policy"] ?? "");
  expect(match, `Content-Security-Policy: ${headers["content-security-policy"]}`).not.toBeNull();
  for (const [name, value] of Object.entries(FIXED)) expect(headers[name], name).toBe(value);
  expect(headers["x-powered-by"]).toBeUndefined();
  // Next.js stamped the nonce on every script it put on the page.
  const nonces = await page.evaluate(() => [...document.scripts].map((s) => s.nonce));
  expect(nonces.length).toBeGreaterThan(0);
  expect(new Set(nonces)).toEqual(new Set([match![1]]));
  return match![1];
}

test("a visitor without the code opens the gate twice, and both loads carry the security headers with different nonces", async ({ page }) => {
  const first = await checkHeaders(page, await page.goto("/"));
  await expect(page.getByRole("heading", { name: "FirstLine: private demo" })).toBeVisible();
  const second = await checkHeaders(page, await page.reload());
  expect(second).not.toBe(first);
});

test.describe("after entering the code", () => {
  for (const path of SITE_PAGES) {
    test(`a visitor opens ${path} twice, and both loads carry the security headers with different nonces`, async ({ page }) => {
      await enterCode(page);
      const first = await checkHeaders(page, await page.goto(path));
      await settled(page);
      const second = await checkHeaders(page, await page.reload());
      await settled(page);
      expect(second).not.toBe(first);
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
