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

test("an urgent ticket: the customer hears when the team is in, and that someone has taken it", async ({ page }) => {
  await open(page);
  await ask(page, "Someone logged into my account from another country.");
  await expect(chat(page).getByText(/^You wrote (during|outside) office hours/)).toBeVisible();
  await expect(chat(page).getByText("If your email address was changed, a password reset link may go to the new address.")).toBeVisible();
  await expect(chat(page).getByText("It stays in this browser if you close the page. No email is sent.")).toBeVisible();
  await ask(page, "hello?? is anyone there");
  await expect(chat(page).getByText(/^I can't do anything more from here: the team has to act\. You wrote (during|outside) office hours/)).toBeVisible();
  await expect(chat(page).getByText("A person on the team has taken this.")).toHaveCount(0);

  await page.getByRole("link", { name: "See what the team sees" }).click();
  await expect(page.getByText("1 open ticket has nobody yet.")).toBeVisible();
  await page.getByLabel("Who has it").selectOption("Agent 2");
  await expect(page.getByText("Every open ticket has someone.")).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByRole("link", { name: "Customer view" }).first().click();
  // At the end of the chat, where the customer is looking, not up under the first message.
  await expect(chat(page).getByText("A person on the team has taken this.")).toBeInViewport();
});

test("on a phone, what the team did is in view when the customer comes back", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await ask(page, "Someone logged into my account from another country.");
  await ask(page, "I think my password was stolen too, what now?");
  // The follow-up says the same two things: there is nothing more to do here, and when the team is in.
  await expect(chat(page).getByText("I can't do anything more from here: the team has to act.").last()).toBeVisible();
  await ask(page, "hello?? is anyone there");

  await page.getByRole("link", { name: "See what the team sees" }).click();
  await page.getByLabel("Who has it").last().selectOption("Agent 1");
  await page.getByRole("link", { name: "Customer view" }).first().click();
  await expect(chat(page).getByText("A person on the team has taken this.")).toBeInViewport();
});

test("on a phone, an urgent answer says in view when the team is in, and warns before the reset step", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await ask(page, "Someone logged into my account from another country.");
  const office = chat(page).getByText(/^You wrote (during|outside) office hours/);
  await expect(office).toBeInViewport();
  const warning = await chat(page).getByText("If your email address was changed, a password reset link may go").boundingBox();
  const step = await chat(page).getByText('click "Forgot password"').boundingBox();
  expect(warning!.y).toBeLessThan(step!.y);
});

test("what is typed while an answer is on its way is still there when it arrives", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/answer", async (route) => {
    await held;
    await route.continue();
  });
  await ask(page, "Someone logged into my account from another country.");
  await page.getByLabel("Your question").fill("I think my password was stolen too");
  release();
  await expect(chat(page).getByText("Handed to the team")).toBeVisible();
  await expect(page.getByLabel("Your question")).toHaveValue("I think my password was stolen too");
  await expect(page.getByRole("button", { name: "Send", exact: true })).toBeEnabled();
});

test("a topic the AI marked is explained to the team in plain words", async ({ page }) => {
  await open(page);
  await page.route("**/api/answer", (route) =>
    route.fulfill({ json: { outcome: "handover", reason: "ai_topic", summary: "Card charged after cancelling" } }),
  );
  await ask(page, "my card was charged for a plan i cancelled");
  await expect(chat(page).getByText("Handed to the team")).toBeVisible();
  await page.getByRole("link", { name: "See what the team sees" }).click();
  await expect(page.getByText("Hard-rule topic marked by the AI (topic check)")).toBeVisible();
  await expect(
    page.getByText(
      "The AI saw a subject only a person may handle: a billing dispute, account security, a legal or personal-data matter, or a request for a person.",
    ),
  ).toBeVisible();
});
