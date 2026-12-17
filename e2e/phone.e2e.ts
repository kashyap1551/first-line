import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { enterCode, settled, SITE_PAGES, GATE_HEADING } from "./helpers";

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
  await expect(page.getByRole("heading", { name: GATE_HEADING })).toBeVisible();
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

// Step 98 (walk issue H3): on a phone only the first two columns of the test-results table fit, and the verdict
// (PASS or FAIL) used to be the last column, off-screen. It now sits straight after the measure's name.
test("on a phone, the verdict of a test row is on screen next to its name, without scrolling the results table sideways (Step 98, walk issue H3)", async ({ page }) => {
  await enterCode(page);
  await page.goto("/how-it-works");
  await settled(page);
  const table = page.getByRole("group", { name: "Table of test results" });
  await expect(table.getByRole("columnheader").nth(1)).toHaveText("Verdict");
  const row = table.getByRole("row").filter({ hasText: "Asks for a person, angry" });
  await row.getByRole("cell").first().scrollIntoViewIfNeeded();
  await expect(row.getByRole("cell").nth(1)).toHaveText("FAIL");
  await expect(row.getByRole("cell").nth(1)).toBeInViewport({ ratio: 1 });
});
