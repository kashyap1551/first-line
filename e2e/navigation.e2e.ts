import type { BrowserContext, Locator, Page } from "@playwright/test";
import { expect, test, watchErrors } from "./fixtures";
import { HANDOVER_TEXT, ask, chatLog, enterCode, questionsLeft, settled } from "./helpers";

// Clicking links inside the site (Step 44). Every other E2E test opens pages by address;
// a click loads the next page without a full reload, a different path under the security
// rules (Step 43). One browser, in order; the error watcher (errors, console errors,
// policy blocks) is checked after each test.

const HEADINGS: Record<string, string> = {
  "/": "FirstLine",
  "/demo": "Tallyfox Help Centre",
  "/team": "Support team inbox",
  "/team/billing": "Billing: this month",
  "/insights": "Insights",
  "/how-it-works": "How FirstLine works",
  "/impressum": "Impressum",
  "/privacy": "Privacy",
};

test.describe.configure({ mode: "serial" });

let context: BrowserContext;
let page: Page;
let errors: Awaited<ReturnType<typeof watchErrors>>;

test.beforeAll(async ({ browser }) => {
  context = await browser.newContext();
  errors = await watchErrors(context);
  page = await context.newPage();
  await enterCode(page, "/");
  await expect(page.getByRole("heading", { name: "FirstLine", level: 1 })).toBeVisible();
});

test.afterEach(() => {
  expect(errors.take(), "JavaScript errors, console errors or policy blocks").toEqual([]);
});

test.afterAll(async () => {
  await context.close();
});

/** Clicks a link and checks the address, the page's main heading, and that it was not a full reload. */
async function clickTo(link: Locator, path: string) {
  await page.evaluate(() => ((window as unknown as { __sameDocument: boolean }).__sameDocument = true));
  await link.click();
  await expect(page).toHaveURL(new URL(path, page.url()).href);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(HEADINGS[path]);
  expect(
    await page.evaluate(() => (window as unknown as { __sameDocument?: boolean }).__sameDocument === true),
    "the page changed without a full reload",
  ).toBe(true);
  await settled(page);
}

const nav = () => page.getByRole("navigation", { name: "Demo pages" });
const footer = () => page.locator("footer");

test("a visitor clicks Try the demo on the start page, goes back, and clicks How it's measured", async () => {
  await clickTo(page.getByRole("link", { name: "Try the demo" }), "/demo");
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(HEADINGS["/"]);
  await clickTo(page.getByRole("link", { name: "How it's measured" }), "/how-it-works");
});

test("a visitor clicks every link in the site navigation and the footer's Impressum and Privacy links", async () => {
  // Starts on /how-it-works (from the test before).
  await clickTo(nav().getByRole("link", { name: "Customer view" }), "/demo");
  await clickTo(nav().getByRole("link", { name: "Team inbox" }), "/team");
  await clickTo(nav().getByRole("link", { name: "Billing" }), "/team/billing");
  await clickTo(nav().getByRole("link", { name: "Insights" }), "/insights");
  await clickTo(nav().getByRole("link", { name: "How it works" }), "/how-it-works");
  await clickTo(footer().getByRole("link", { name: "Impressum", exact: true }), "/impressum");
  await clickTo(footer().getByRole("link", { name: "Privacy", exact: true }), "/privacy");
  await clickTo(nav().getByRole("link", { name: "About FirstLine" }), "/");
});

test("a visitor clicks through to /demo and asks a question, and the chat still works", async () => {
  // Starts on / (from the test before). "I want a refund" is a hard rule: the real server answers, no AI.
  await clickTo(page.getByRole("link", { name: "Try the demo" }), "/demo");
  await expect(questionsLeft(page, 20)).toBeVisible();
  await ask(page, "I want a refund");
  await expect(chatLog(page).getByText(HANDOVER_TEXT)).toBeVisible();
  await expect(questionsLeft(page, 19)).toBeVisible();
});
