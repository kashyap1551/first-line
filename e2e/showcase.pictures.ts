import { mkdirSync } from "node:fs";
import type { Browser } from "@playwright/test";
import { expect, test } from "./fixtures";
import { ask, chatLog, enterCode, scrollAtRest, settled } from "./helpers";
import { recordedSonnet } from "./recorded-replies";

// Three pictures of the current version, from a local build (overnight run, 15 Dec).
//   npx playwright test -c playwright.pictures.config.ts showcase
// The build and server are the E2E ones (invented access code, fake AI key). No AI is
// called: the one question asked is answered in the browser with the reply Claude Sonnet 5.5
// gave in the run of 15 Dec, word for word from the committed report (Step 113).

const OUT = "docs/pictures/showcase";

async function open(browser: Browser, viewport: { width: number; height: number }, deviceScaleFactor: number) {
  // Reduced motion: the home page's card shows its final state at once.
  const context = await browser.newContext({ viewport, deviceScaleFactor, colorScheme: "light", reducedMotion: "reduce" });
  const page = await context.newPage();
  return { context, page };
}

test("take the three showcase pictures", async ({ browser }) => {
  test.setTimeout(120_000);
  mkdirSync(OUT, { recursive: true });

  const desktop = await open(browser, { width: 1440, height: 900 }, 2);
  await enterCode(desktop.page, "/");
  await expect(desktop.page.getByRole("heading", { name: "FirstLine", level: 1 })).toBeVisible();
  await desktop.page.screenshot({ path: `${OUT}/desktop-hero.png`, animations: "disabled" });
  await desktop.page.goto("/insights");
  await settled(desktop.page);
  await expect(desktop.page.getByRole("heading", { name: "Top topics" })).toBeVisible();
  await desktop.page.screenshot({ path: `${OUT}/desktop-new.png`, animations: "disabled" });
  await desktop.context.close();

  const phone = await open(browser, { width: 390, height: 844 }, 3);
  const reply = recordedSonnet("C10");
  let answered = 0;
  await phone.page.route("**/api/answer", async (route) => {
    // Only the recorded question: anything else stops the run, so no AI call can happen.
    if (route.request().postDataJSON().question !== reply.question) return route.abort();
    answered++;
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(reply.reply) });
  });
  await enterCode(phone.page, "/demo");
  await settled(phone.page);
  await ask(phone.page, reply.question);
  await expect(phone.page.getByText("19 of 20 demo questions left today")).toBeVisible();
  await expect(chatLog(phone.page).getByRole("button", { name: "Yes, this solved it" })).toBeVisible();
  // The chat scrolls down to a new answer by itself; the picture starts at the customer's question.
  await scrollAtRest(chatLog(phone.page));
  await chatLog(phone.page).evaluate((el) => {
    el.scrollTop = 0;
  });
  await phone.page.screenshot({ path: `${OUT}/phone.png`, animations: "disabled" });
  await phone.context.close();
  expect(answered, "the reply came from the report").toBe(1);
});
