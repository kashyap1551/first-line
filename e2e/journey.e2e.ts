import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { ask, enterCode, interceptAnswer, settled } from "./helpers";

// One visitor's whole visit, in order, in one browser (Step 41): the customer
// asks in /demo, then the team looks at /team and /team/billing, then the demo
// data is cleared. The tests share one page, so they run one after the other.
//
// What the visitor does, and what that should add up to (worked out by hand):
//   Q1 "How do I cancel my subscription?"  intercepted answer from A06, clicks Yes → resolved
//   Q2 "Can I pay with PayPal?"            intercepted answer from A04, no click   → unconfirmed (silent)
//   Q3 "I want a refund for last month"    real server, hard rule                  → handover, billing_dispute
//   Q4 "How do I export my invoices?"      real server, fake AI key                → busy (not counted)
// Questions left today: 20 − 4 = 16.
// Billing tiles: Resolved 1, Unconfirmed 1, Handed over 1 (1 · billing dispute),
//   Off-topic 0, Not counted 1 (the busy one).
//   Resolution rate = resolved ÷ (answered + handed over + off-topic − off-topic)
//                   = 1 ÷ (1 + 1 + 1 + 0 − 0) = 1 ÷ 3 = 33% (rounded), "1 resolved of 3".
// Bills at the default €0.50:
//   Confirmed only (FirstLine): 1 resolved × €0.50 = €0.50
//   Silence counts too: (1 resolved + 1 unconfirmed) × €0.50 = €1.00
//   Unverified part: 1 × €0.50 = €0.50, which is 50% of €1.00.
// Team inbox: only Q3 (answers and busy replies are not handovers): Open (1), Done (0).

// Real sentences from content/help-center.md, so the quotes are genuine.
const A06_QUOTE = "Go to Settings → Billing → Cancel plan.";
const A04_QUOTE = "PayPal is not accepted.";

const Q1 = "How do I cancel my subscription?";
const Q2 = "Can I pay with PayPal?";
const Q3 = "I want a refund for last month";
const Q4 = "How do I export my invoices?";

const HANDOVER_TEXT =
  "I've passed your question to the Tallyfox team. They reply Monday to Friday, 9:00–17:00 CET, within 1 business day.";
const BUSY_TEXT = "The demo is busy right now. Please try again in a minute.";

test.describe.configure({ mode: "serial" });

let context: BrowserContext;
let page: Page;

test.beforeAll(async ({ browser }) => {
  context = await browser.newContext();
  page = await context.newPage();
  await enterCode(page, "/demo");
  await settled(page);
});

test.afterAll(async () => {
  await context.close();
});

const log = () => page.getByRole("log", { name: "Conversation" });

test("a customer asks a question, sees the answer, the cited article and the quote, then clicks Yes", async () => {
  await expect(page.getByText("20 of 20 demo questions left today")).toBeVisible();
  const fake = await interceptAnswer(page, {
    outcome: "answered",
    answer: "Go to Settings → Billing → Cancel plan. You keep your paid features until the end of the billing period.",
    cited_ids: ["A06"],
    quote: A06_QUOTE,
  });
  await ask(page, Q1);
  await expect(log().getByText("From the help centre:")).toBeVisible();
  await expect(log().locator("blockquote")).toHaveText(A06_QUOTE);
  await expect(log().getByRole("link", { name: "Cancel your subscription" })).toBeVisible();
  // The counter goes down when the reply arrives.
  await expect(page.getByText("19 of 20 demo questions left today")).toBeVisible();

  await log().getByRole("button", { name: "Yes, this solved it" }).click();
  await expect(log().getByText("Great, glad that helped.")).toBeVisible();
  await expect(log().getByRole("button", { name: "Yes, this solved it" })).toHaveCount(0);
  expect(fake.caught()).toBe(1);
  await fake.stop();
});

test("a customer asks a second question and leaves the answer without Yes or No", async () => {
  const fake = await interceptAnswer(page, {
    outcome: "answered",
    answer: "No, PayPal is not accepted. You can pay by card or SEPA direct debit.",
    cited_ids: ["A04"],
    quote: A04_QUOTE,
  });
  await ask(page, Q2);
  await expect(log().locator("blockquote").nth(1)).toHaveText(A04_QUOTE);
  await expect(page.getByText("18 of 20 demo questions left today")).toBeVisible();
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
  await expect(page.getByText("17 of 20 demo questions left today")).toBeVisible();
});

test("a customer asks a normal question through the real server and gets the busy message, because the AI key is fake", async () => {
  const reply = page.waitForResponse("**/api/answer");
  await ask(page, Q4);
  const response = await reply;
  expect(await response.json()).toEqual({ outcome: "unavailable", message: "Demo busy, try later" });
  await expect(log().getByText(BUSY_TEXT)).toBeVisible();
  // Still only the two intercepted answers: the real server gave no answer.
  await expect(log().locator("blockquote")).toHaveCount(2);
  await expect(log().getByText("Did this solve it?")).toHaveCount(2);
  await expect(page.getByText("16 of 20 demo questions left today")).toBeVisible();
});

test("the support team opens /team and sees the refund handover with its reason", async () => {
  await page.goto("/team");
  await settled(page);
  await expect(page.getByRole("button", { name: "Open (1)" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Done (0)" })).toBeVisible();
  const cards = page.locator("main li");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Hard rule: billing dispute (no AI used)");
  await expect(cards.first()).toContainText(Q3);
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
  await expect(tile("Unconfirmed (silent)")).toHaveText("1");
  await expect(tile("Handed over")).toHaveText("1");
  await expect(page.getByText("1 · Hard rule: billing dispute (no AI used)")).toBeVisible();
  await expect(tile("Off-topic")).toHaveText("0");
  await expect(tile("Not counted")).toHaveText("1");
  await expect(tile("Resolution rate")).toHaveText("33%");
  await expect(page.getByText("1 resolved of 3 (off-topic left out)")).toBeVisible();

  const bills = page.locator('section[aria-labelledby="bill-heading"] .grid > div');
  await expect(bills).toHaveCount(2);
  await expect(bills.nth(0)).toContainText("Confirmed only (FirstLine)");
  await expect(bills.nth(0)).toContainText("€0.50");
  await expect(bills.nth(0)).toContainText("1 resolved × €0.50");
  await expect(bills.nth(1)).toContainText("Silence counts too (market default)");
  await expect(bills.nth(1)).toContainText("€1.00");
  await expect(bills.nth(1)).toContainText("(1 resolved + 1 unconfirmed) × €0.50");
  await expect(bills.nth(1)).toContainText("€0.50 of this bill (50%) is for chats nobody confirmed.");
  await expect(page.getByRole("heading", { name: "Unverified chats (1)" })).toBeVisible();
  await expect(page.getByText(Q2)).toBeVisible();
});

test("a customer clicks Clear demo data, and the chat, the team inbox and the bill are empty", async () => {
  await page.goto("/demo");
  await settled(page);
  await page.getByRole("button", { name: "Clear demo data" }).click();
  await page.getByRole("button", { name: "Yes, clear demo data" }).click();
  await expect(log().getByText(/Ask anything about Tallyfox/)).toBeVisible();
  await expect(log().locator("blockquote")).toHaveCount(0);
  await expect(page.getByText("20 of 20 demo questions left today")).toBeVisible();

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
  await expect(page.getByRole("heading", { name: "Unverified chats (0)" })).toBeVisible();
  await expect(page.getByText("None this month.")).toBeVisible();
});
