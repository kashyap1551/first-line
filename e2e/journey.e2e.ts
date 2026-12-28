import type { BrowserContext, Page } from "@playwright/test";
import { expect, test, watchErrors } from "./fixtures";
import { A04_QUOTE, A04_REPLY, A06_QUOTE, A06_REPLY, ask, enterCode, interceptAnswer, settled } from "./helpers";

// One visitor's whole visit, in order, in one browser (Step 41): the customer
// asks in /demo, then the team looks at /team and /team/billing, then the demo
// data is cleared. The tests share one page, so they run one after the other.
//
// What the visitor does, and what that should add up to (worked out by hand):
//   Q1 "How do I cancel my subscription?"  intercepted answer from A06, clicks Yes → resolved
//   Q2 "Can I pay with PayPal?"            intercepted answer from A04, no click   → waiting (no click)
//   Q3 "I want a refund for last month"    real server, hard rule                  → handover, billing_dispute
//   Q4 "How do I export my invoices?"      real server, fake AI key                → busy, so a ticket (Step 80)
// Questions left today: 20 − 4 = 16.
// Billing tiles: Resolved 1, Waiting for a Yes or No 1, Handed over 2 (billing dispute, AI busy),
//   Off-topic 0, Not counted 0.
//   Resolution rate = resolved ÷ (answered + handed over + off-topic − off-topic)
//                   = 1 ÷ (2 + 2 + 0 − 0) = 1 ÷ 4 = 25%, "1 resolved of 4".
// Bills at the default €0.50:
//   Confirmed only (FirstLine): 1 resolved × €0.50 = €0.50
//   Silence counts too: (1 resolved + 1 waiting) × €0.50 = €1.00
//   Waiting part: 1 × €0.50 = €0.50, which is 50% of €1.00.
// Team inbox: Q4 (newest) and Q3; answers are not handovers: Open (2), Done (0).

const Q1 = "How do I cancel my subscription?";
const Q2 = "Can I pay with PayPal?";
const Q3 = "I want a refund for last month";
const Q4 = "How do I export my invoices?";

const HANDOVER_TEXT =
  "I've passed your question to the Tallyfox team. They reply Monday to Friday, 9:00–17:00 CET, within 1 business day.";
const BUSY_TEXT = "The demo is busy right now.";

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
});

// This file shares one browser, so its errors are checked after each test here.
test.afterEach(() => {
  expect(errors.take(), "JavaScript errors or console errors on the page").toEqual([]);
});

test.afterAll(async () => {
  await context.close();
});

const log = () => page.getByRole("log", { name: "Conversation" });

test("a customer asks a question, sees the answer, the cited article and the quote, then clicks Yes", async () => {
  await expect(page.getByText("20 of 20 questions left today")).toBeVisible();
  const fake = await interceptAnswer(page, A06_REPLY);
  await ask(page, Q1);
  await expect(log().getByText("From the help centre:")).toBeVisible();
  await expect(log().locator("blockquote")).toHaveText(A06_QUOTE);
  await expect(log().getByRole("link", { name: "Cancel your subscription" })).toBeVisible();
  // The counter goes down when the reply arrives.
  await expect(page.getByText("19 of 20 questions left today")).toBeVisible();

  await log().getByRole("button", { name: "Yes, this solved it" }).click();
  await expect(log().getByText("Great, glad that helped.")).toBeVisible();
  await expect(log().getByRole("button", { name: "Yes, this solved it" })).toHaveCount(0);
  expect(fake.caught()).toBe(1);
  await fake.stop();
});

test("a customer asks a second question and leaves the answer without Yes or No", async () => {
  const fake = await interceptAnswer(page, A04_REPLY);
  await ask(page, Q2);
  await expect(log().locator("blockquote").nth(1)).toHaveText(A04_QUOTE);
  await expect(page.getByText("18 of 20 questions left today")).toBeVisible();
  expect(fake.caught()).toBe(1);
  await fake.stop();
});

test("a customer asks for a refund and is handed to the team by the real server, without the AI", async () => {
  const reply = page.waitForResponse("**/api/answer");
  await ask(page, Q3);
  const response = await reply;
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ outcome: "handover", reason: "billing_dispute", summary: Q3 });
  await expect(log().getByText(HANDOVER_TEXT)).toBeVisible();
  await expect(
    log().getByText("Hard rule: billing disputes and refunds always go to a person (no AI used)."),
  ).toBeVisible();
  await expect(page.getByText("17 of 20 questions left today")).toBeVisible();
});

test("a customer asks a normal question through the real server and gets the busy message, because the AI key is fake", async () => {
  const reply = page.waitForResponse("**/api/answer");
  await ask(page, Q4);
  const response = await reply;
  expect(await response.json()).toEqual({ outcome: "unavailable", message: "Demo busy, try later" });
  await expect(log().getByText(BUSY_TEXT, { exact: true })).toBeVisible();
  // The team line again: once under Q3, once under the busy reply.
  await expect(log().getByText(HANDOVER_TEXT)).toHaveCount(2);
  // Still only the two intercepted answers: the real server gave no answer.
  await expect(log().locator("blockquote")).toHaveCount(2);
  await expect(log().getByText("Did this solve it?")).toHaveCount(2);
  await expect(page.getByText("16 of 20 questions left today")).toBeVisible();
});

test("the support team opens /team and sees the busy ticket and the refund handover with their reasons", async () => {
  await page.goto("/team");
  await settled(page);
  await expect(page.getByRole("button", { name: "Open (2)" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Done (0)" })).toBeVisible();
  const cards = page.locator("main li");
  await expect(cards).toHaveCount(2);
  await expect(cards.nth(0)).toContainText("AI was busy or unreachable");
  await expect(cards.nth(0)).toContainText(Q4);
  await expect(cards.nth(1)).toContainText("Hard rule: billing dispute (no AI used)");
  await expect(cards.nth(1)).toContainText(Q3);
});

test("the team opens /team/billing and sees the confirmed answer billed, and both bills", async () => {
  await page.goto("/team/billing");
  await settled(page);
  const tile = (label: string) =>
    page
      .locator('section[aria-label="Counts"] > div')
      .filter({ has: page.getByText(label, { exact: true }) })
      .locator("p")
      .nth(1);
  await expect(tile("Resolved (billed)")).toHaveText("1");
  await expect(tile("Waiting for a Yes or No")).toHaveText("1");
  await expect(tile("Handed over")).toHaveText("2");
  await expect(page.getByText("1 · Hard rule: billing dispute (no AI used)")).toBeVisible();
  await expect(page.getByText("1 · AI was busy or unreachable")).toBeVisible();
  await expect(tile("Off-topic")).toHaveText("0");
  await expect(tile("Not counted")).toHaveText("0");
  await expect(tile("Resolution rate")).toHaveText("25%");
  await expect(page.getByText("1 resolved of 4 (off-topic left out)")).toBeVisible();

  const bills = page.locator('section[aria-labelledby="bill-heading"] .grid > div');
  await expect(bills).toHaveCount(2);
  await expect(bills.nth(0)).toContainText("Confirmed only (FirstLine)");
  await expect(bills.nth(0)).toContainText("€0.50");
  await expect(bills.nth(0)).toContainText("1 resolved × €0.50");
  await expect(bills.nth(1)).toContainText("Silence counts too");
  await expect(bills.nth(1)).toContainText("(the rule of Fin, Intercom's AI support agent: a chat counts as resolved if no more help is asked for within 48 hours)");
  await expect(bills.nth(1)).toContainText("€1.00");
  await expect(bills.nth(1)).toContainText("(1 resolved + 1 waiting) × €0.50");
  await expect(bills.nth(1)).toContainText("€0.50 of this bill (50%) is for chats nobody confirmed.");
  await expect(page.getByRole("heading", { name: "Chats waiting for a Yes or No (1)" })).toBeVisible();
  await expect(page.getByText(Q2)).toBeVisible();
});

test("a customer clicks Clear this chat, and the chat, the team inbox and the bill are empty", async () => {
  await page.goto("/demo");
  await settled(page);
  await page.getByRole("button", { name: "Clear this chat" }).click();
  await page.getByRole("button", { name: "Yes, clear this chat" }).click();
  await expect(log().getByText(/Ask anything about Tallyfox/)).toBeVisible();
  await expect(log().locator("blockquote")).toHaveCount(0);
  await expect(page.getByText("20 of 20 questions left today")).toBeVisible();

  await page.goto("/team");
  await settled(page);
  await expect(page.getByText(/^No handovers yet\./)).toBeVisible();

  await page.goto("/team/billing");
  await settled(page);
  const counts = page.locator('section[aria-label="Counts"] > div');
  for (let i = 0; i < 5; i++) await expect(counts.nth(i).locator("p").nth(1)).toHaveText("0");
  await expect(counts.nth(5).locator("p").nth(1)).toHaveText("–");
  const bills = page.locator('section[aria-labelledby="bill-heading"] .grid > div');
  await expect(bills.nth(0)).toContainText("€0.00");
  await expect(bills.nth(1)).toContainText("€0.00");
  await expect(page.getByRole("heading", { name: "Chats waiting for a Yes or No (0)" })).toBeVisible();
  await expect(page.getByText("None this month.")).toBeVisible();
});
