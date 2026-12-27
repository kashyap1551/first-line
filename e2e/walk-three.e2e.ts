// The walk of all eight on the final code (27 Dec). The AI is never called: hard rules and code answer here.
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { ask, enterCode, questionsLeft, settled } from "./helpers";

const chat = (page: Page) => page.getByRole("log", { name: "Conversation" });

async function open(page: Page) {
  await enterCode(page, "/demo");
  await settled(page);
  await expect(questionsLeft(page, 20)).toBeVisible();
}

test("on a phone, an urgent answer shows the warning, the hours and both steps at once", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await ask(page, "Someone logged into my account from another country.");
  await expect(chat(page).getByText(/^You wrote (during|outside) office hours/)).toBeInViewport({ ratio: 1 });
  await expect(chat(page).getByText('click "Forgot password"')).toBeInViewport({ ratio: 1 });
  await expect(chat(page).getByText("connect an authenticator app")).toBeInViewport({ ratio: 1 });
});

test("asking again about an urgent matter points back to the two steps", async ({ page }) => {
  await open(page);
  await ask(page, "Someone logged into my account from another country.");
  await expect(chat(page).getByText("The two steps above are still what you can do yourself.")).toHaveCount(0);
  await ask(page, "hello?? is anyone there");
  await expect(chat(page).getByText("The two steps above are still what you can do yourself.")).toBeVisible();
});

test("asking to have data deleted says what you can remove yourself", async ({ page }) => {
  await open(page);
  await ask(page, "Please delete all my personal data");
  await expect(
    chat(page).getByText('To remove what this browser holds, press "Clear this chat" under the chat.'),
  ).toBeVisible();
});

test("before clearing, the chat says what will go", async ({ page }) => {
  await open(page);
  await ask(page, "Someone logged into my account from another country.");
  await page.getByRole("button", { name: "Clear this chat" }).click();
  await expect(
    page.getByText("This removes the chat, the team's tickets, the bill and your notes from this browser."),
  ).toBeVisible();
});

test("without the code, the legal pages lead to the try", async ({ page }) => {
  for (const path of ["/impressum", "/privacy"]) {
    await page.goto(path);
    await page.getByRole("navigation", { name: "Demo pages" }).getByRole("link", { name: "Try it without a code" }).click();
    await expect(page).toHaveURL(/\/try$/);
  }
});

test("the front door says who did what", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByText(
      "Chinmay Ramesh Kashyap set the product direction, made the decisions and directed an AI coding assistant (Claude Code); a separate AI reviewer looked at the work.",
    ),
  ).toBeVisible();
});

/** The keyboard must be on something the visitor can see, not fallen back to the page. */
const marked = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    return el !== null && el !== document.body && getComputedStyle(el).outlineStyle !== "none";
  });

test("in the guided try, the keyboard keeps a visible place after Yes", async ({ page }) => {
  for (const [width, height] of [[1280, 800], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/try");
    await page.getByRole("button", { name: "How do I bill a client every month automatically?" }).focus();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Yes, this solved it" }).focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => marked(page)).toBe(true);
  }
});

test("in the chat, the keyboard keeps a visible place after Yes", async ({ page }) => {
  await open(page);
  await page.route("**/api/answer", (route) =>
    route.fulfill({
      json: {
        outcome: "answered",
        answer: "No, PayPal is not accepted.",
        cited_ids: ["A04"],
        quotes: [{ article_id: "A04", quote: "PayPal is not accepted." }],
      },
    }),
  );
  await ask(page, "Can I pay with PayPal?");
  await page.getByRole("button", { name: "Yes, this solved it" }).focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => marked(page)).toBe(true);
});

test("on a phone, the chat grows for a new urgent answer, and not again when the page is loaded", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  const height = () => chat(page).evaluate((el) => Math.round(el.getBoundingClientRect().height));
  expect(await height()).toBe(380);
  await ask(page, "Someone logged into my account from another country.");
  await expect.poll(height).toBe(549);
  // Loading a chat that already holds it must not move the page after it is drawn.
  await page.reload();
  await settled(page);
  await expect(chat(page).getByText("Handed to the team")).toBeVisible();
  expect(await height()).toBe(380);
});

test("in the guided try on a computer, a press leaves the keyboard on the reply, not on the next question", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/try");
  await page.getByRole("button", { name: "How do I bill a client every month automatically?" }).focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => page.evaluate(() => document.activeElement?.hasAttribute("data-turn"))).toBe(true);
});

test("in the guided try with text twice as large, the focused question is on screen", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/try");
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  const first = page.getByRole("button", { name: "How do I bill a client every month automatically?" });
  // Safari's engine reaches links and buttons with Alt+Tab unless full keyboard access is on.
  for (let i = 0; i < 40 && !(await first.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  }
  await expect(first).toBeFocused();
  await expect(first).toBeInViewport({ ratio: 0.9 });
});

test("in the guided try with text twice as large, the chat grows with its answers instead of boxing them", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/try");
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  await page.getByRole("button", { name: "Someone logged into my account from another country." }).click();
  const log = page.getByRole("log", { name: "Conversation" });
  await expect(log.getByText("Handed to the team")).toBeInViewport({ ratio: 1 });
  expect(await log.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
});

test("on a phone, the question before clearing the chat is in view, and the clearing is said", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await ask(page, "I want a refund");
  await expect(chat(page).getByText("Handed to the team")).toBeVisible();
  const clear = page.getByRole("button", { name: "Clear this chat" });
  await clear.evaluate((el) => el.scrollIntoView({ block: "end" }));
  await clear.click();
  const yes = page.getByRole("button", { name: "Yes, clear this chat" });
  await expect(yes).toBeInViewport({ ratio: 1 });
  await yes.click();
  await expect(chat(page).getByText("This chat was cleared.")).toBeVisible();
});
