import type { BrowserContext, Page } from "@playwright/test";
import { expect, test, watchErrors } from "./fixtures";
import {
  A04_REPLY,
  A06_QUOTE,
  A06_REPLY,
  askAndWait,
  billCards,
  billingTile,
  chatLog,
  enterCode,
  interceptAnswer,
  settled,
} from "./helpers";

// The billing page with known data (Step 42). One browser, tests in order.
// What the customer does in /demo first (all answers intercepted in the browser):
//   Q1 "Can I pay with PayPal?"            A04, clicks Yes → resolved
//   Q2 "How do I cancel my subscription?"  A06, no click   → waiting (no click)
//   Q3 "I want to stop my subscription"    A06, clicks No  → handed over, "Customer clicked No"
// Worked out by hand (Chinmay, Step 42):
//   Tiles: Resolved 1 · Waiting for a Yes or No 1 · Handed over 1 · Off-topic 0 · Not counted 0
//   Resolution rate = 1 resolved of (1 + 1 + 1 + 0 − 0) = 1 of 3 = 33%
//   At €0.50: Confirmed only = 1 × €0.50 = €0.50; Silence counts too = (1 + 1) × €0.50 = €1.00;
//     waiting €0.50 = 50% of €1.00.
//   At €0.99: €0.99 and (1 + 1) × €0.99 = €1.98; waiting €0.99 = 50% of €1.98.

const Q1 = "Can I pay with PayPal?";
const Q2 = "How do I cancel my subscription?";
const Q3 = "I want to stop my subscription";
const CONFIRMED = "Confirmed only (FirstLine)";
const MARKET = "Silence counts too";
// Step 85 (approved 8 Dec): shown under the label on the second bill.
const MARKET_HINT = "(the rule of Fin, Intercom's AI support agent: a chat counts as resolved if no more help is asked for within 48 hours)";

test.describe.configure({ mode: "serial" });

let context: BrowserContext;
let page: Page;
let errors: Awaited<ReturnType<typeof watchErrors>>;

test.beforeAll(async ({ browser }) => {
  context = await browser.newContext();
  errors = await watchErrors(context);
  page = await context.newPage();
  await enterCode(page, "/demo");
  await settled(page);

  let fake = await interceptAnswer(page, A04_REPLY);
  await askAndWait(page, Q1, 19);
  await chatLog(page).getByRole("button", { name: "Yes, this solved it" }).click();
  await fake.stop();

  fake = await interceptAnswer(page, A06_REPLY);
  await askAndWait(page, Q2, 18);
  await askAndWait(page, Q3, 17);
  // Q2 (left silent) still has its own Yes/No buttons, so this is Q3's: the last one.
  await chatLog(page).getByRole("button", { name: "No, this didn't solve it" }).last().click();
  await expect(chatLog(page).getByText("You clicked No, so this went to a person and won't be billed.")).toBeVisible();
  await fake.stop();

  await page.goto("/team/billing");
  await settled(page);
});

// This file shares one browser, so its errors are checked after each test here.
test.afterEach(() => {
  expect(errors.take(), "JavaScript errors or console errors on the page").toEqual([]);
});

test.afterAll(async () => {
  await context.close();
});

/** Both bills, as [amount, formula] checks. */
async function expectBills(amounts: [string, string], price: string) {
  const bills = billCards(page);
  await expect(bills).toHaveCount(2);
  await expect(bills.nth(0).locator("p").nth(1)).toHaveText(amounts[0]);
  await expect(bills.nth(0)).toContainText(`1 resolved × ${price}`);
  await expect(bills.nth(1).locator("p").nth(1)).toHaveText(amounts[1]);
  await expect(bills.nth(1)).toContainText(`(1 resolved + 1 waiting) × ${price}`);
}

test("the team sees the tiles for one resolved, one silent and one rejected answer", async () => {
  await expect(billingTile(page, "Resolved (billed)")).toHaveText("1");
  await expect(billingTile(page, "Waiting for a Yes or No")).toHaveText("1");
  await expect(billingTile(page, "Handed over")).toHaveText("1");
  await expect(page.getByText("1 · Customer clicked No on this answer")).toBeVisible();
  await expect(billingTile(page, "Off-topic")).toHaveText("0");
  await expect(billingTile(page, "Not counted")).toHaveText("0");
  await expect(billingTile(page, "Resolution rate")).toHaveText("33%");
  await expect(page.getByText("1 resolved of 3 (off-topic left out)")).toBeVisible();

  await expectBills(["€0.50", "€1.00"], "€0.50");
  await expect(billCards(page).nth(1)).toContainText("€0.50 of this bill (50%) is for chats nobody confirmed.");
  await expect(billCards(page).nth(1).getByText(MARKET_HINT, { exact: true })).toBeVisible();
  await expect(billCards(page).nth(0)).not.toContainText("Intercom");

  await expect(page.getByRole("heading", { name: "Chats waiting for a Yes or No (1)" })).toBeVisible();
  const unverified = page.locator('section[aria-labelledby="unverified-heading"] li');
  await expect(unverified).toHaveCount(1);
  await expect(unverified.first()).toContainText(Q2);
  await expect(unverified.first()).toContainText(A06_REPLY.answer);
  await expect(unverified.first().locator("blockquote")).toHaveText(A06_QUOTE);
});

test("the team switches to the market rule and back", async () => {
  const bills = billCards(page);
  await expect(bills.nth(0)).toHaveAttribute("aria-current", "true");
  await expect(bills.nth(1)).not.toHaveAttribute("aria-current");

  // The radio button itself is visually hidden; a visitor clicks the visible option.
  await page.locator("fieldset label").filter({ hasText: MARKET }).click();
  await expect(page.getByRole("radio", { name: MARKET })).toBeChecked();
  await expect(bills.nth(1)).toHaveAttribute("aria-current", "true");
  await expect(bills.nth(0)).not.toHaveAttribute("aria-current");
  await expectBills(["€0.50", "€1.00"], "€0.50");

  // The radio button itself is visually hidden; a visitor clicks the visible option.
  await page.locator("fieldset label").filter({ hasText: CONFIRMED }).click();
  await expect(page.getByRole("radio", { name: CONFIRMED })).toBeChecked();
  await expect(bills.nth(0)).toHaveAttribute("aria-current", "true");
  await expect(bills.nth(1)).not.toHaveAttribute("aria-current");
  await expectBills(["€0.50", "€1.00"], "€0.50");
});

test("the team types prices, and a wrong price keeps the last good one", async () => {
  const price = page.getByLabel("Price per resolution");
  const unverifiedLine = "€0.99 of this bill (50%) is for chats nobody confirmed.";

  await price.fill("0.99");
  await expectBills(["€0.99", "€1.98"], "€0.99");
  await expect(billCards(page).nth(1)).toContainText(unverifiedLine);

  await price.fill("0,99");
  await expectBills(["€0.99", "€1.98"], "€0.99");
  await expect(billCards(page).nth(1)).toContainText(unverifiedLine);

  await price.fill("abc");
  await expect(page.getByText("Enter a price from 0 to 9999.99, for example 0.50. The bills still use €0.99.")).toBeVisible();
  await expect(price).toHaveAttribute("aria-invalid", "true");
  await expectBills(["€0.99", "€1.98"], "€0.99");
});
