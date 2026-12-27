// Step 122, from the second walk. The AI is never called: hard rules and code answer here.
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { ask, enterCode, questionsLeft, settled } from "./helpers";

const chat = (page: Page) => page.getByRole("log", { name: "Conversation" });

async function open(page: Page) {
  await enterCode(page, "/demo");
  await settled(page);
  await expect(questionsLeft(page, 20)).toBeVisible();
}

test("the team writes back, and the customer sees it in the chat", async ({ page }) => {
  await open(page);
  await ask(page, "I was charged twice, please refund me");
  await expect(chat(page).getByText("The team's reply will appear here, in this chat.")).toBeVisible();
  // More is written before the team answers: the answer must still arrive where new messages do.
  for (const later of ["any update?", "hello??", "still waiting"]) await ask(page, later);

  await page.getByRole("link", { name: "See what the team sees" }).click();
  await settled(page);
  const box = page.getByLabel("Reply to the customer");
  await expect(page.getByRole("button", { name: "Send reply" })).toBeDisabled();
  await box.fill("I have refunded the second charge. <b>Sorry!</b>");
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(box).toHaveCount(0);
  await expect(page.getByText("Your reply")).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByRole("navigation", { name: "Demo pages" }).getByRole("link", { name: "Customer view" }).click();
  await settled(page);
  await expect(chat(page).getByText(/^Tallyfox team · FL-/)).toBeInViewport();
  // Typed tags are text, not markup.
  await expect(chat(page).getByText("I have refunded the second charge. <b>Sorry!</b>")).toBeVisible();
  await ask(page, "any news?");
  await expect(chat(page).getByText(/^The team has replied above \(reference FL-/)).toBeVisible();
});

test("on a phone, a new question is brought into view even when the page had scrolled past the chat's top", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await ask(page, "I was charged twice, please refund me");
  await expect(chat(page).getByText("The team's reply will appear here, in this chat.")).toBeVisible();
  await page.getByLabel("Your question").evaluate((box) => box.scrollIntoView({ block: "start" }));
  await ask(page, "Someone hacked my account");
  await expect(chat(page).getByText("Someone hacked my account", { exact: true })).toBeInViewport();
});

test("the guided try: after jumping to the bill, one link leads back to the questions", async ({ page }) => {
  await page.goto("/try");
  await page.getByRole("link", { name: /^The bill:/ }).press("Enter");
  await expect(page.locator("#try-bill")).toBeFocused();
  await page.locator("#try-bill").getByRole("link", { name: "Back to the questions" }).press("Enter");
  await expect(page.getByRole("group", { name: "Choose a question" })).toBeFocused();
  await expect(page.getByText("11 questions to press")).toBeInViewport();
});

test("without the code, a locked page says why it shows the front door", async ({ page }) => {
  await page.goto("/team/billing");
  await expect(page.getByText("That page needs the access code.")).toBeInViewport();
  await page.getByRole("link", { name: "Try it without a code instead" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Try FirstLine without a code");
});
