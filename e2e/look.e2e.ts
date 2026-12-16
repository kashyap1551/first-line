import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { BASE_URL } from "./env";
import { expect, test } from "./fixtures";
import { A04_REPLY, ask, askAndWait, chatLog, countAnswerRequests, enterCode, interceptAnswer, settled, SITE_PAGES } from "./helpers";

// Step 87: FirstLine's own look, and the preview for people without the code.
// No AI is called: answers are intercepted in the browser, and the server's key is fake.

const DARK_BG = "rgb(11, 19, 17)"; // #0B1311
const LIGHT_BG = "rgb(247, 249, 248)"; // #F7F9F8

/** Axe's findings of any impact (not only serious ones): this step wants none. */
async function axeFindings(page: Page, label: string): Promise<string[]> {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.flatMap((v) => v.nodes.map((n) => `${label} · ${v.id} (${v.impact}) · ${n.target.join(" ")}`));
}

test.describe("a visitor without the code", () => {
  test("sees the examples and, under the code box, all three pictures loaded", async ({ page }) => {
    await page.goto("/access#preview");
    await expect(page.getByRole("heading", { name: "No code? Here is what it does" })).toBeVisible();
    const pictures = page.locator("#screens img");
    await expect(pictures).toHaveCount(3);
    for (const picture of await pictures.all()) {
      await picture.scrollIntoViewIfNeeded();
      await expect.poll(() => picture.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBe(1280);
    }
    await expect(page.getByText("The demo: a question answered, with its quote and the customer's Yes.")).toBeVisible();
    await expect(page.getByText("The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com.")).toBeVisible();
    await expect(page.getByRole("link", { name: "contact@chinmaykashyap.com" })).toHaveAttribute("href", "mailto:contact@chinmaykashyap.com");
  });

  test("sees the same page at the front address, where the gate stands in for the home page", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "No code? Here is what it does" })).toBeVisible();
  });

  test("gets each picture as an image, without the code", async ({ request }) => {
    for (const file of ["preview-demo.jpg", "preview-team.jpg", "preview-billing.jpg"]) {
      const response = await request.get(`/preview/${file}`);
      expect(response.status(), file).toBe(200);
      expect(response.headers()["content-type"], file).toBe("image/jpeg");
    }
  });

  test("a picture opens full size", async ({ page }) => {
    await page.goto("/access");
    const [popup] = await Promise.all([page.waitForEvent("popup"), page.locator('#screens a[href="/preview/preview-demo.jpg"]').click()]);
    await expect(popup).toHaveURL(/\/preview\/preview-demo\.jpg$/);
    await popup.close();
  });

  test("the preview makes no request to the AI or to anything but this site", async ({ page }) => {
    const answers = countAnswerRequests(page);
    const outside: string[] = [];
    const site = new URL(BASE_URL).origin;
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.origin !== site || url.pathname.startsWith("/api/")) outside.push(url.pathname);
    });
    await page.goto("/access");
    await expect(page.locator("#screens img").first()).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(answers()).toBe(0);
    expect(outside).toEqual([]);
  });

  test("the access page is always dark, and axe finds nothing, in a light and a dark browser", async ({ browser }) => {
    for (const colorScheme of ["light", "dark"] as const) {
      const context = await browser.newContext({ colorScheme, ignoreHTTPSErrors: true });
      const page = await context.newPage();
      await page.goto("/access");
      await expect(page.locator("#screens img").first()).toBeVisible();
      expect(await page.locator(".theme-dark").first().evaluate((el) => getComputedStyle(el).backgroundColor), colorScheme).toBe(DARK_BG);
      expect(await axeFindings(page, `access (${colorScheme})`)).toEqual([]);
      await context.close();
    }
  });
});

test.describe("after entering the code", () => {
  test("the home page is always dark, in a light browser too, and shows the hero card", async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: "light", ignoreHTTPSErrors: true });
    const page = await context.newPage();
    await enterCode(page, "/");
    expect(await page.locator(".theme-dark").first().evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(DARK_BG);
    const card = page.getByRole("region", { name: "Example conversation" });
    await expect(card).toContainText("How do I bill a client every month automatically?");
    await expect(card.getByText("Yes", { exact: true })).toHaveAttribute("aria-current", "true");
    await expect(card).toContainText("Billed: 1 confirmed answer · Not billed: 0 unverified");
    await expect(page.getByText("A real reply from a test run, 15 Dec 2026")).toBeVisible();
    await context.close();
  });

  test("the font is Instrument Sans", async ({ page }) => {
    await enterCode(page, "/");
    await expect(page.locator("body")).toHaveCSS("font-family", /Instrument/);
  });

  test("the hero card's one motion runs once in 600 ms, and not at all with reduced motion", async ({ browser }) => {
    for (const reducedMotion of ["no-preference", "reduce"] as const) {
      const context = await browser.newContext({ reducedMotion, ignoreHTTPSErrors: true });
      const page = await context.newPage();
      await enterCode(page, "/");
      // Read the animations only once the hero card is on the page; before that the page can still
      // be the gate, which has none (a race seen once on 9 Dec: an empty list in a fast run).
      await expect(page.locator(".hero-receipt")).toBeAttached();
      const motion = await page.evaluate(() =>
        document
          .getAnimations()
          .filter((a) => a instanceof CSSAnimation && /^hero-/.test(a.animationName))
          .map((a) => ({ name: (a as CSSAnimation).animationName, duration: a.effect?.getComputedTiming().duration, iterations: a.effect?.getComputedTiming().iterations })),
      );
      if (reducedMotion === "reduce") {
        expect(motion, "nothing moves").toEqual([]);
      } else {
        expect(motion.sort((a, b) => a.name.localeCompare(b.name))).toEqual([
          { name: "hero-receipt", duration: 600, iterations: 1 },
          { name: "hero-yes", duration: 600, iterations: 1 },
        ]);
      }
      // Either way the receipt ends up fully visible.
      await expect(page.locator(".hero-receipt")).toHaveCSS("opacity", "1");
      await context.close();
    }
  });

  for (const [colorScheme, expected] of [["light", LIGHT_BG], ["dark", DARK_BG]] as const) {
    test(`the apps follow a ${colorScheme} browser`, async ({ browser }) => {
      const context = await browser.newContext({ colorScheme, ignoreHTTPSErrors: true });
      const page = await context.newPage();
      await enterCode(page, "/demo");
      for (const path of ["/demo", "/team", "/team/billing", "/how-it-works"]) {
        await page.goto(path);
        await settled(page);
        await expect(page.locator("body"), `${path} (${colorScheme})`).toHaveCSS("background-color", expected);
      }
      await context.close();
    });

    // One test a page, each with its own 30 seconds (Step 104).
    for (const path of SITE_PAGES) {
      test(`axe finds nothing on ${path} in a ${colorScheme} browser`, async ({ browser }) => {
        const context = await browser.newContext({ colorScheme, ignoreHTTPSErrors: true });
        const page = await context.newPage();
        await enterCode(page, "/");
        await page.goto(path);
        await settled(page);
        expect(await axeFindings(page, `${path} (${colorScheme})`)).toEqual([]);
        await context.close();
      });
    }
  }

  // Step 98 (walk issue H2): a FAIL in the results table is red with a cross, a PASS has a tick, in both looks.
  for (const [colorScheme, failColour] of [["light", "rgb(185, 28, 28)"], ["dark", "rgb(248, 113, 113)"]] as const) {
    test(`on /how-it-works a FAIL looks different from a PASS in a ${colorScheme} browser (red with a cross, against a tick; Step 98, walk issue H2)`, async ({ browser }) => {
      const context = await browser.newContext({ colorScheme, ignoreHTTPSErrors: true });
      const page = await context.newPage();
      await enterCode(page, "/how-it-works");
      await settled(page);
      const table = page.getByRole("group", { name: "Table of test results" });
      const look = (cell: typeof table) =>
        cell.first().evaluate((el) => ({ colour: getComputedStyle(el).color, symbol: getComputedStyle(el, "::before").content }));
      const fail = await look(table.locator("td", { hasText: /^FAIL$/ }));
      const pass = await look(table.locator("td", { hasText: /^PASS$/ }));
      expect(fail, `FAIL (${colorScheme})`).toEqual({ colour: failColour, symbol: '"✕"' });
      expect(pass.symbol, `PASS (${colorScheme})`).toBe('"✓"');
      expect(pass.colour, "a PASS is not red").not.toBe(failColour);
      expect(await axeFindings(page, `/how-it-works (${colorScheme})`)).toEqual([]);
      await context.close();
    });
  }
});

test("a reply shows its status: unverified, then confirmed; a handover says so", async ({ page }) => {
  await enterCode(page, "/demo");
  await settled(page);
  const fake = await interceptAnswer(page, A04_REPLY);
  await askAndWait(page, "Can I pay with PayPal?", 19);
  await fake.stop();
  await expect(chatLog(page).getByText("Unverified", { exact: true })).toBeVisible();
  await expect(chatLog(page).getByText("Confirmed", { exact: true })).toHaveCount(0);
  await chatLog(page).getByRole("button", { name: "Yes, this solved it" }).click();
  await expect(chatLog(page).getByText("Confirmed", { exact: true })).toBeVisible();
  await expect(chatLog(page).getByText("Unverified", { exact: true })).toHaveCount(0);
  // A hard rule, answered by the real server with no AI.
  await ask(page, "I want a refund");
  await expect(chatLog(page).getByText("Handed to the team", { exact: true })).toBeVisible();
});

test("the cited article's id is shown in mono next to its title", async ({ page }) => {
  await enterCode(page, "/demo");
  await settled(page);
  const fake = await interceptAnswer(page, A04_REPLY);
  await askAndWait(page, "Can I pay with PayPal?", 19);
  await fake.stop();
  const id = chatLog(page).locator("span.font-mono", { hasText: "A04" });
  await expect(id).toBeVisible();
  expect(await id.evaluate((el) => getComputedStyle(el).fontFamily)).toContain("Geist Mono");
});
