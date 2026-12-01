import {
  A04_QUOTE,
  A04_REPLY,
  A06_QUOTE,
  A06_REPLY,
  HANDOVER_TEXT,
  ask,
  askAndWait,
  chatLog,
  countAnswerRequests,
  enterCode,
  interceptAnswer,
  questionsLeft,
  settled,
} from "./helpers";
import { expect, test } from "./fixtures";

// The chat widget on /demo, step by step (Step 42). Each test starts in a fresh
// browser and enters the code on /demo. Answered replies are intercepted in the
// browser; only hard-rule questions reach the real server (they never reach the AI).

const SAID_NO_TEXT = `Sorry about that. ${HANDOVER_TEXT}`;
const SAID_NO_NOTE = "You clicked No, so this went to a person and won't be billed.";

test.beforeEach(async ({ page }) => {
  await enterCode(page, "/demo");
  await settled(page);
  await expect(questionsLeft(page, 20)).toBeVisible();
});

test("a customer clicks No on an answer, and the team sees the rejected answer and marks it done", async ({ page }) => {
  await interceptAnswer(page, A06_REPLY);
  await askAndWait(page, "I want to stop my subscription", 19);
  await chatLog(page).getByRole("button", { name: "No, this didn't solve it" }).click();

  await expect(chatLog(page).getByText(SAID_NO_TEXT)).toBeVisible();
  await expect(chatLog(page).getByText(SAID_NO_NOTE)).toBeVisible();
  await expect(chatLog(page).getByText(A06_REPLY.answer)).toBeVisible();
  await expect(chatLog(page).locator("blockquote")).toHaveText(A06_QUOTE);
  await expect(chatLog(page).getByRole("button", { name: "Yes, this solved it" })).toHaveCount(0);
  await expect(chatLog(page).getByRole("button", { name: "No, this didn't solve it" })).toHaveCount(0);

  await page.goto("/team");
  await settled(page);
  await expect(page.getByRole("button", { name: "Open (1)" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Done (0)" })).toBeVisible();
  const cards = page.locator("main li");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Customer clicked No on this answer");
  await expect(cards.first()).toContainText("FirstLine's answer (the customer clicked No)");
  await expect(cards.first()).toContainText(A06_REPLY.answer);
  await expect(cards.first().locator("blockquote")).toHaveText(A06_QUOTE);

  await cards.first().getByRole("button", { name: "Mark done" }).click();
  await expect(page.getByRole("button", { name: "Open (0)" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Done (1)" })).toBeVisible();
  await expect(page.getByText("No open handovers.")).toBeVisible();
  await page.getByRole("button", { name: "Done (1)" }).click();
  await expect(page.locator("main li").first().getByText("Done", { exact: true })).toBeVisible();

  await page.reload();
  await settled(page);
  await expect(page.getByRole("button", { name: "Done (1)" })).toBeVisible();
});

test("a customer asks for a person and gets one, without the AI", async ({ page }) => {
  const reply = page.waitForResponse("**/api/answer");
  await ask(page, "Can I talk to a real person?");
  expect(await (await reply).json()).toEqual({
    outcome: "handover",
    reason: "asked_for_human",
    summary: "Can I talk to a real person?",
  });
  await expect(chatLog(page).getByText(HANDOVER_TEXT)).toBeVisible();
  await expect(chatLog(page).getByText("Hard rule: you asked for a person, so you get one (no AI used).")).toBeVisible();
});

test("a customer uses Shift+Enter for a new line and Enter to send", async ({ page }) => {
  const requests = countAnswerRequests(page);
  const box = page.getByLabel("Your question");
  await box.click();
  await box.pressSequentially("First line");
  await box.press("Shift+Enter");
  await box.pressSequentially("second line");
  await expect(box).toHaveValue("First line\nsecond line");
  expect(requests()).toBe(0);

  await interceptAnswer(page, A04_REPLY);
  await box.press("Enter");
  await expect(questionsLeft(page, 19)).toBeVisible();
  expect(requests()).toBe(1);
  const bubble = chatLog(page).getByText(/^First line/);
  expect(await bubble.evaluate((el) => el.textContent)).toBe("First line\nsecond line");
});

test("a customer pastes 501 characters and can't send until it is 500", async ({ page }) => {
  const requests = countAnswerRequests(page);
  const box = page.getByLabel("Your question");
  const send = page.getByRole("button", { name: "Send" });

  await box.fill("a".repeat(501));
  await expect(page.getByText("501/500", { exact: true })).toBeVisible();
  await expect(send).toBeDisabled();
  await box.press("Enter");
  expect(requests()).toBe(0);

  await box.press("Backspace");
  await expect(page.getByText("500/500", { exact: true })).toBeVisible();
  await expect(send).toBeEnabled();

  await box.fill("   ");
  await expect(send).toBeDisabled();
  expect(requests()).toBe(0);
});

test("a customer reaches the daily limit of 20, and Clear demo data resets it", async ({ page }) => {
  // "I want a refund" is a hard rule: the real server answers at once, without the AI.
  for (let left = 19; left >= 0; left--) await askAndWait(page, "I want a refund", left);

  await expect(questionsLeft(page, 0)).toBeVisible();
  await expect(page.getByLabel("Your question")).toBeDisabled();
  await expect(page.getByRole("button", { name: "Send" })).toBeDisabled();
  await expect(page.getByText("You've reached today's limit of 20 demo questions. Come back tomorrow.")).toBeVisible();
  await expect(
    page.getByText("Daily demo limit: 20 questions per browser per day, counted in this browser (no AI used)."),
  ).toBeVisible();

  await page.getByRole("button", { name: "Clear demo data" }).click();
  await page.getByRole("button", { name: "Yes, clear demo data" }).click();
  await expect(questionsLeft(page, 20)).toBeVisible();
  await expect(page.getByLabel("Your question")).toBeEnabled();
});

test("a customer reloads the page, and the conversation, the counter and their Yes are still there", async ({ page }) => {
  await interceptAnswer(page, A04_REPLY);
  await askAndWait(page, "Can I pay with PayPal?", 19);
  await chatLog(page).getByRole("button", { name: "Yes, this solved it" }).click();
  await expect(chatLog(page).getByText("Great, glad that helped.")).toBeVisible();

  await page.reload();
  await settled(page);
  await expect(chatLog(page).getByText("Can I pay with PayPal?", { exact: true })).toBeVisible();
  await expect(chatLog(page).getByText(A04_REPLY.answer)).toBeVisible();
  await expect(chatLog(page).locator("blockquote")).toHaveText(A04_QUOTE);
  await expect(chatLog(page).getByText("Great, glad that helped.")).toBeVisible();
  await expect(chatLog(page).getByRole("button", { name: "Yes, this solved it" })).toHaveCount(0);
  await expect(chatLog(page).getByRole("button", { name: "No, this didn't solve it" })).toHaveCount(0);
  await expect(questionsLeft(page, 19)).toBeVisible();
});

test("a customer clicks Clear demo data, then Cancel, and nothing is lost", async ({ page }) => {
  await interceptAnswer(page, A04_REPLY);
  await askAndWait(page, "Can I pay with PayPal?", 19);
  await page.getByRole("button", { name: "Clear demo data" }).click();
  await expect(page.getByText("Are you sure?")).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(chatLog(page).getByText("Can I pay with PayPal?", { exact: true })).toBeVisible();
  await expect(chatLog(page).getByText(A04_REPLY.answer)).toBeVisible();
  await expect(questionsLeft(page, 19)).toBeVisible();
});

test("a customer minimises the chat and opens it again", async ({ page }) => {
  await page.getByRole("button", { name: "Minimise" }).click();
  await expect(page.getByLabel("Your question")).toBeHidden();
  await expect(page.getByRole("button", { name: "Open chat" })).toBeVisible();
  await page.getByRole("button", { name: "Open chat" }).click();
  await expect(page.getByLabel("Your question")).toBeVisible();
});

test("a customer asks in one tab, and a second tab shows it too", async ({ page, context }) => {
  const tab2 = await context.newPage();
  await tab2.goto("/demo");
  await settled(tab2);
  await expect(questionsLeft(tab2, 20)).toBeVisible();

  await interceptAnswer(page, A04_REPLY);
  await askAndWait(page, "Can I pay with PayPal?", 19);

  // No reload in tab 2.
  await expect(chatLog(tab2).getByText("Can I pay with PayPal?", { exact: true })).toBeVisible();
  await expect(questionsLeft(tab2, 19)).toBeVisible();
});

test("a keyboard user reaches a long conversation and scrolls it with the keyboard", async ({ page }) => {
  // "I want a refund" is a hard rule: the real server answers at once, without the AI.
  for (let left = 19; left >= 12; left--) await askAndWait(page, "I want a refund", left);
  const conversation = chatLog(page);
  const size = () =>
    conversation.evaluate((el) => ({ top: el.scrollTop, height: el.scrollHeight, visible: el.clientHeight }));
  const before = await size();
  expect(before.height, "the conversation really scrolls").toBeGreaterThan(before.visible);

  // From the text box, Shift+Tab goes back to the conversation, with a visible outline.
  await page.getByLabel("Your question").click();
  await page.keyboard.press("Shift+Tab");
  await expect(conversation).toBeFocused();
  expect(await conversation.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");

  // Home goes to the top, End back to the bottom.
  await page.keyboard.press("Home");
  await expect.poll(async () => (await size()).top).toBe(0);
  await page.keyboard.press("End");
  await expect
    .poll(async () => {
      const now = await size();
      return now.height - now.visible - now.top;
    }, { message: "the conversation is scrolled to the bottom" })
    .toBeLessThanOrEqual(1);

  // A mouse click focuses it without the outline.
  await page.getByLabel("Your question").click();
  await conversation.click();
  await expect(conversation).toBeFocused();
  expect(await conversation.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("none");
});
