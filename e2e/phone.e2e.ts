import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { enterCode, settled, SITE_PAGES } from "./helpers";

// Phone width (375 × 667, an iPhone SE), Step 41: no page scrolls sideways, and the
// footer's Impressum and Privacy links can be seen.

test.use({ viewport: { width: 375, height: 667 } });

async function checkPhoneLayout(page: Page) {
  const { documentWidth, windowWidth } = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    windowWidth: window.innerWidth,
  }));
  expect(documentWidth, "the page is wider than the phone screen").toBeLessThanOrEqual(windowWidth);
  const footer = page.locator("footer");
  for (const name of ["Impressum", "Privacy"]) {
    const link = footer.getByRole("link", { name, exact: true });
    await link.scrollIntoViewIfNeeded();
    await expect(link).toBeVisible();
    await expect(link).toBeInViewport();
  }
}

test("on a phone, a visitor without the code sees the gate without sideways scrolling, with the footer links", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "FirstLine: private demo" })).toBeVisible();
  await checkPhoneLayout(page);
});

test.describe("on a phone, after entering the code", () => {
  for (const path of SITE_PAGES) {
    test(`a visitor opens ${path} and it doesn't scroll sideways, with the footer links visible`, async ({ page }) => {
      await enterCode(page);
      await page.goto(path);
      await settled(page);
      await checkPhoneLayout(page);
    });
  }
});
