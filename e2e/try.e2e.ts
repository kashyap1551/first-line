// Step 121 (night of 27 Dec): the guided try, as a visitor without the code uses it. No code
// is entered anywhere in this file.
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { countAnswerRequests } from "./helpers";
import { expect, test } from "./fixtures";

const QUESTIONS = [
  "How do I bill a client every month automatically?",
  "Can I pay for Tallyfox with PayPal?",
  "What does the Solo plan cost per year?",
  "How do I void an invoice, and can I reuse its number?",
  "How do I upload my logo, and can you design one for me?",
  "My Tallyfox Pay payout still hasn't arrived after 5 days",
  "I was charged twice this month, please refund me",
  "Someone logged into my account from another country.",
  "Please erase my personal information from your systems.",
  "This is useless. I want to speak to a manager now.",
  "Thanks, that helped!",
];
const FOLLOW_UP = "and the Team plan?";

const chat = (page: Page) => page.getByRole("log", { name: "Conversation" });
const press = (page: Page, question: string) =>
  page.getByRole("group", { name: "Choose a question" }).getByRole("button", { name: question, exact: true }).click();
const inbox = (page: Page) => page.getByRole("region", { name: "Team inbox" });
const bill = (page: Page) => page.getByRole("region", { name: "The bill" });

test("a visitor without the code goes from the front door to the try and back", async ({ page }) => {
  await page.goto("/");
  // The door under the two others, and the link where "The demo" lands.
  await expect(page.getByRole("link", { name: /Try it without a code/ })).toHaveCount(2);
  await page.getByRole("link", { name: /Try it without a code/ }).first().click();
  await expect(page).toHaveURL(/\/try$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Try FirstLine without a code");
  await page.getByRole("link", { name: "Back to FirstLine" }).click();
  await expect(page.getByRole("heading", { name: "To try FirstLine on your own questions, enter the access code." })).toBeVisible();
});

test("all twelve questions: no request to the AI, nowhere to type, nothing stored", async ({ page, context }) => {
  const calls = countAnswerRequests(page);
  await page.goto("/try");
  await expect(bill(page).getByText("€0.00", { exact: true }).first()).toBeVisible();
  await expect(inbox(page).getByText("Nothing for the team yet.")).toBeVisible();
  await expect(page.getByRole("group", { name: "Choose a question" }).getByRole("button", { name: FOLLOW_UP })).toHaveCount(0);

  for (const question of QUESTIONS.slice(0, 3)) await press(page, question);
  await press(page, FOLLOW_UP);
  for (const question of QUESTIONS.slice(3)) await press(page, question);

  await expect(chat(page).getByText("Saved answer from a test run with Claude Sonnet 5.5, 15 Dec 2026.")).toHaveCount(8);
  await expect(chat(page).getByText("Decided by code, no AI.")).toHaveCount(4);
  await expect(page.getByRole("group", { name: "Choose a question" }).getByRole("button")).toHaveCount(0);
  await expect(page.locator("input, textarea, form, [contenteditable]")).toHaveCount(0);
  await expect(page.getByRole("textbox")).toHaveCount(0);
  expect(calls()).toBe(0);
  expect(await page.evaluate(() => window.localStorage.length + window.sessionStorage.length)).toBe(0);
  expect(await context.cookies()).toEqual([]);
});

test("the bill changes only after a Yes; a No and a handover reach the inbox with their reason", async ({ page }) => {
  await page.goto("/try");
  await press(page, QUESTIONS[0]);
  await expect(bill(page).getByText("€0.00", { exact: true }).first()).toBeVisible();
  await chat(page).getByRole("button", { name: "Yes, this solved it" }).click();
  await expect(bill(page).getByText("1 resolved × €0.50")).toBeVisible();

  await press(page, QUESTIONS[1]);
  await chat(page).getByRole("button", { name: "No, this didn't solve it" }).click();
  await expect(inbox(page).getByText("Customer clicked No on this answer")).toBeVisible();
  await expect(bill(page).getByText("1 resolved × €0.50")).toBeVisible();

  await press(page, "Someone logged into my account from another country.");
  const first = inbox(page).getByRole("listitem").first();
  await expect(first.getByText("Urgent", { exact: true })).toBeVisible();
  await expect(first.getByText("Account security")).toBeVisible();

  await first.getByRole("button", { name: "Mark done" }).click();
  await expect(inbox(page).getByRole("button", { name: "Done (1)" })).toBeVisible();

  await page.getByRole("button", { name: "Start again" }).click();
  await expect(inbox(page).getByText("Nothing for the team yet.")).toBeVisible();
  await expect(bill(page).getByText("€0.00", { exact: true }).first()).toBeVisible();
});

test("on a computer the reply, its buttons and the next questions are on screen together", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/try");
  await page.getByRole("group", { name: "Choose a question" }).scrollIntoViewIfNeeded();
  for (const question of [QUESTIONS[0], QUESTIONS[4]]) {
    await press(page, question);
    await expect(chat(page).getByText(question, { exact: true })).toBeInViewport();
    await expect(chat(page).getByRole("button", { name: "Yes, this solved it" }).last()).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("group", { name: "Choose a question" })).toBeInViewport({ ratio: 0.9 });
  }
});

test("on a phone the page goes to the new question, and the next ones follow the reply", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/try");
  for (const question of [QUESTIONS[0], QUESTIONS[4]]) {
    await press(page, question);
    await expect(chat(page).getByText(question, { exact: true })).toBeInViewport({ ratio: 1 });
    // The chat has no scrolling box of its own here.
    expect(await chat(page).evaluate((log) => log.scrollHeight <= log.clientHeight + 1)).toBe(true);
    // Safari's engine reaches buttons with Alt+Tab unless full keyboard access is on.
    await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
    // The keyboard goes on from the new reply: the next stop is its first button.
    await expect(chat(page).locator("[data-turn]").last().getByRole("button").first()).toBeFocused();
  }
});

test("without the code the AI route refuses, whoever asks", async ({ request }) => {
  const reply = await request.post("/api/answer", { data: { question: "Can I pay with PayPal?" } });
  expect(reply.status()).toBe(401);
});

for (const [device, viewport] of [
  ["computer", { width: 1280, height: 800 }],
  ["phone", { width: 390, height: 844 }],
] as const) {
  for (const scheme of ["light", "dark"] as const) {
    test(`with data on a ${device}, ${scheme}: axe finds nothing and nothing sticks out`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto("/try");
      for (const question of [QUESTIONS[0], QUESTIONS[4], QUESTIONS[7]]) await press(page, question);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      if (device === "phone") {
        await page.evaluate(() => (document.documentElement.style.fontSize = ""));
        for (const button of await page.getByRole("group", { name: "Choose a question" }).getByRole("button").all()) {
          expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        }
      }
    });
  }
}
