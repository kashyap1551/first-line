import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { BASE_URL } from "./env";
import { expect, test } from "./fixtures";
import { countAnswerRequests, enterCode, settled, SITE_PAGES } from "./helpers";
import { SIZES } from "./pages";

// Step 110: the public front door and the footer's case-study line, in real browsers.
// The pass bars are in docs/rounds/STEP-110.md and STEP-110b.md. No AI is called.

const CASE_STUDY = "https://chinmaykashyap.com/work/firstline/case-study";

for (const { device, viewport } of SIZES) {
  test.describe(`without the code, on a ${device}`, () => {
    test.use({ viewport });

    test("a visitor arrives at the top: the headline, the examples, then the code box", async ({ page }) => {
      await page.goto("/");
      await page.waitForLoadState("load");
      const headline = page.getByRole("heading", { level: 1 });
      await expect(headline).toHaveText("AI support that bills only when the customer says it helped");
      await expect(headline).toBeInViewport();
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      await expect(page.getByLabel("Access code", { exact: true })).not.toBeFocused();
      const tops: number[] = [];
      for (const part of [headline, page.locator("#preview"), page.locator("#code"), page.locator("footer")]) {
        tops.push((await part.boundingBox())!.y);
      }
      expect([...tops].sort((a, b) => a - b)).toEqual(tops);
    });

    test("after a wrong code the message is on screen, without scrolling for it", async ({ page }) => {
      await page.goto("/team");
      await page.getByLabel("Access code", { exact: true }).fill("invented-wrong-code-000000000");
      await page.getByRole("button", { name: "Enter" }).click();
      const message = page.locator("main").getByRole("alert");
      await expect(message).toHaveText("That code didn't work. Check it and try again.");
      await expect(message).toBeInViewport({ ratio: 1 });
    });

    test("the README's link 'See it without a code' lands on the examples", async ({ page }) => {
      await page.goto("/access#preview");
      await expect(page.getByRole("heading", { name: "No code? Here is what it does" })).toBeInViewport();
    });
  });
}

test.describe("without the code", () => {
  test("the three examples are there: a quoted answer, a handover with its reason, one month's two bills", async ({ page }) => {
    await page.goto("/");
    const examples = page.locator("#preview");
    await expect(examples.getByText("Choose the client, the line items and how often to bill: weekly, monthly, quarterly or yearly.")).toBeVisible();
    await expect(examples.getByText("Yes", { exact: true })).toHaveAttribute("aria-current", "true");
    await expect(examples.getByText("I was charged twice this month, please refund me")).toBeVisible();
    await expect(examples.getByText("Hard rule: billing disputes and refunds always go to a person (no AI used).")).toBeVisible();
    await expect(examples.getByText("€18.00", { exact: true })).toBeVisible();
    await expect(examples.getByText("€26.50", { exact: true })).toBeVisible();
    await expect(examples.getByText("€8.50 of this bill (32%) is for chats nobody confirmed.")).toBeVisible();
  });

  test("the approved line under the headline, no DRAFT mark, and none of the old screenshots", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("main header p")).toHaveText(
      "FirstLine answers from your help articles, hands hard cases to a person, and bills only when the customer clicks Yes. Fin, Intercom's AI support agent, counts a customer who asks for no more help within 48 hours of its first answer as resolved (Fin's pricing help page).",
    );
    await expect(page.locator("body")).not.toContainText("DRAFT");
    await expect(page.locator("main img")).toHaveCount(0);
    await expect(page.getByText("Screens from the live demo")).toHaveCount(0);
  });

  test("the whole page makes no request to the AI or to another site", async ({ page }) => {
    const answers = countAnswerRequests(page);
    const outside: string[] = [];
    const site = new URL(BASE_URL).origin;
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.origin !== site || url.pathname.startsWith("/api/")) outside.push(url.pathname);
    });
    await page.goto("/");
    await page.locator("footer").scrollIntoViewIfNeeded();
    await page.waitForLoadState("networkidle");
    expect(answers()).toBe(0);
    expect(outside).toEqual([]);
  });

  test("the Fin claim links to Fin's own pricing help page", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Fin's pricing help page" })).toHaveAttribute("href", "https://fin.ai/help/en/articles/13975800");
  });

  test("the files anyone can download from /_next/static hold none of the examples' texts", () => {
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
    const code = files(".next/static").filter((file) => /\.(js|css)$/.test(file));
    expect(code.length).toBeGreaterThan(5);
    const texts = [
      "How do I bill a client every month automatically?",
      "Use recurring invoices: go to Invoices",
      "Choose the client, the line items and how often to bill",
      "I was charged twice this month, please refund me",
    ];
    const found = code.flatMap((file) => {
      const content = readFileSync(file, "utf8");
      return texts.filter((text) => content.includes(text)).map((text) => `${file} holds: ${text}`);
    });
    expect(found).toEqual([]);
  });
});

test.describe("the footer's line, on every page", () => {
  const hasTheLine = async (page: import("@playwright/test").Page) => {
    const footer = page.locator("footer");
    await expect(footer.getByText("Built by Chinmay Kashyap · Read the case study")).toBeVisible();
    await expect(footer.getByRole("link", { name: "Read the case study", exact: true })).toHaveAttribute("href", CASE_STUDY);
  };

  test("/access, without the code", async ({ page }) => {
    await page.goto("/access");
    await hasTheLine(page);
  });

  for (const path of SITE_PAGES) {
    test(path, async ({ page }) => {
      await enterCode(page);
      await page.goto(path);
      await settled(page);
      await hasTheLine(page);
    });
  }

  test("the page for an address that does not exist", async ({ browser }) => {
    // Its own browser context: the browser logs the 404 itself as a console error.
    const context = await browser.newContext({ baseURL: BASE_URL, ignoreHTTPSErrors: true });
    const page = await context.newPage();
    await enterCode(page);
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
    await hasTheLine(page);
    await context.close();
  });
});
