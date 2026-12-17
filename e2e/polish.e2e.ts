import { BASE_URL } from "./env";
import { expect, test } from "./fixtures";
import { enterCode, GATE_HEADING, settled, SITE_PAGES } from "./helpers";
import { SIZES } from "./pages";

// Step 112: final polish before applications, in real browsers. The pass bars are in
// docs/rounds/STEP-112.md. No AI is called.

const BUILDING = "Still being built: this is an early version, and more features are on the way.";

/** The two sizes every page is checked at, and a phone once its browser's own bars have taken their share. */
const FIRST_SCREENS = [...SIZES, { device: "phone with the browser's bars showing", viewport: { width: 390, height: 664 } }];

for (const { device, viewport } of FIRST_SCREENS) {
  test.describe(`the first five seconds, on a ${device}`, () => {
    test.use({ viewport });

    test("without scrolling: the examples marked as the demo, and the way to try FirstLine itself", async ({ page }) => {
      await page.goto("/");
      await page.waitForLoadState("load");
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      const doors = page.locator("main header");
      await expect(doors.getByRole("link", { name: /The demo.*No code\? Here is what it does/ })).toBeInViewport({ ratio: 1 });
      await expect(doors.getByRole("link", { name: /Enter access code.*To try FirstLine on your own questions/ })).toBeInViewport({ ratio: 1 });
    });

    test("each of the two leads to its part of the page", async ({ page }) => {
      await page.goto("/");
      const doors = page.locator("main header");
      await doors.getByRole("link", { name: /The demo/ }).click();
      await expect(page).toHaveURL(/#preview$/);
      await expect(page.getByRole("heading", { name: "No code? Here is what it does" })).toBeInViewport();
      await page.evaluate(() => window.scrollTo(0, 0));
      await doors.getByRole("link", { name: /Enter access code/ }).click();
      await expect(page).toHaveURL(/#code$/);
      await expect(page.getByLabel("Access code", { exact: true })).toBeInViewport({ ratio: 1 });
    });
  });
}

test.describe("no dead ends", () => {
  test("/access/enter, opened directly, lands on the front door", async ({ page, context }) => {
    await page.goto("/access/enter");
    await expect(page).toHaveURL(/\/access$/);
    await expect(page.getByRole("heading", { name: GATE_HEADING })).toBeVisible();
    await expect(page.locator("footer")).toBeVisible();
    expect(await context.cookies()).toEqual([]);
  });

  test("with the code, the front door has the site's menu, and it leads back in", async ({ page }) => {
    await enterCode(page);
    await page.goto("/access");
    await page.getByRole("navigation", { name: "Demo pages" }).getByRole("link", { name: "About FirstLine" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("FirstLine");
  });

  test("without the code, the front door has no menu", async ({ page }) => {
    await page.goto("/access");
    await expect(page.getByRole("heading", { name: GATE_HEADING })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Demo pages" })).toHaveCount(0);
  });
});

for (const { device, viewport } of SIZES) {
  test.describe(`every page has the footer and a way out, on a ${device}`, () => {
    test.use({ viewport });

    test("/access, without the code: the line under the examples, and again in the footer", async ({ page }) => {
      await page.goto("/access");
      await expect(page.locator("main").getByText(BUILDING)).toBeVisible();
      await expect(page.locator("footer").getByText(BUILDING)).toBeVisible();
      await expect(page.getByLabel("Access code", { exact: true })).toBeVisible();
    });

    for (const path of ["/impressum", "/privacy"]) {
      test(`${path}, without the code, leads back to the front door`, async ({ page }) => {
        await page.goto(path);
        await expect(page.locator("footer").getByText(BUILDING)).toBeVisible();
        await page.getByRole("navigation", { name: "Demo pages" }).getByRole("link", { name: "About FirstLine" }).click();
        await expect(page.getByRole("heading", { name: GATE_HEADING })).toBeVisible();
      });
    }

    for (const path of SITE_PAGES) {
      test(`${path}, with the code`, async ({ page }) => {
        await enterCode(page);
        await page.goto(path);
        await settled(page);
        await expect(page.locator("footer").getByText(BUILDING)).toBeVisible();
        const wayOut =
          path === "/"
            ? page.getByRole("link", { name: "Try the demo" })
            : page.getByRole("navigation", { name: "Demo pages" }).getByRole("link", { name: "About FirstLine" });
        await expect(wayOut).toBeVisible();
      });
    }

    test("a mistyped address, with the code", async ({ browser }) => {
      // Its own browser context: the browser logs the 404 itself as a console error.
      const context = await browser.newContext({ baseURL: BASE_URL, viewport, ignoreHTTPSErrors: true });
      const page = await context.newPage();
      await enterCode(page);
      const response = await page.goto("/no-such-page");
      expect(response?.status()).toBe(404);
      await expect(page.locator("footer").getByText(BUILDING)).toBeVisible();
      await expect(page.getByRole("link", { name: "Go to the start page" })).toBeVisible();
      await context.close();
    });
  });
}
