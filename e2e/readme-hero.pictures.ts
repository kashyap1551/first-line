import { expect, test } from "./fixtures";

// The picture at the top of README.md (Step 111): the public front door as a visitor without
// the code sees it, the whole page, at desktop width. To retake it: npm run pictures -- readme-hero
// No AI is called: nothing on this page asks anything.
//
// The README's picture is in the light theme. The front door itself is always dark, so the dark
// class is taken off in the browser first and the site's own light colours apply.

test.use({ viewport: { width: 1280, height: 800 }, colorScheme: "light", contextOptions: { reducedMotion: "reduce" } });

test("take the README's top picture", async ({ page }) => {
  await page.goto("/access");
  await page.locator(".theme-dark").evaluate((el) => el.classList.remove("theme-dark"));
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(247, 249, 248)"); // light, #F7F9F8

  // Everything the picture is meant to show is on the page before it is taken.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("AI support that bills only when the customer says it helped");
  for (const example of ["Answered", "Handed over", "Billing"]) {
    await expect(page.getByRole("heading", { level: 3, name: example, exact: true })).toBeVisible();
  }
  await expect(page.getByLabel("Access code", { exact: true })).toBeVisible();
  await expect(page.locator("footer").getByRole("link", { name: "Read the case study" })).toBeVisible();

  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "docs/pictures/front-door.jpg", type: "jpeg", quality: 85, fullPage: true, animations: "disabled" });
});
