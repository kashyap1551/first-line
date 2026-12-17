import { readFileSync } from "node:fs";
import { expect, test } from "./fixtures";
import { countAnswerRequests, enterCode, settled, GATE_HEADING } from "./helpers";

// The team's Insights page in a real browser (Step 93). No AI: it shows the demo set.

// How many drafts the file holds: none until the paid script has run.
const drafts: number = JSON.parse(readFileSync("content/insights/gap-drafts.json", "utf8")).drafts.length;

test("a visitor without the code opens /insights and sees the gate", async ({ page }) => {
  await page.goto("/insights");
  await expect(page.getByRole("heading", { name: GATE_HEADING })).toBeVisible();
  await expect(page.getByText("From question to confirmed")).toHaveCount(0);
});

test("the team sees the funnel, the gaps and no publish button, and nothing is sent to an AI", async ({ page }) => {
  const asked = countAnswerRequests(page);
  await enterCode(page, "/insights");
  await settled(page);

  const funnel = page.locator('section[aria-labelledby="funnel-heading"]');
  await expect(funnel.getByRole("listitem")).toHaveCount(5);
  await expect(funnel.getByRole("listitem").first()).toContainText("110");
  await expect(funnel).toContainText("36 · 33%");
  // 8 gap groups, counted by hand. Each shows its draft, or "No draft yet."
  await expect(page.getByText("No draft yet.")).toHaveCount(8 - drafts);
  await expect(page.getByText("Draft, needs approval")).toHaveCount(drafts);
  await expect(page.getByRole("button", { name: /publish|approve/i })).toHaveCount(0);
  expect(asked()).toBe(0);
});

test("the team writes a This is wrong note, finds it after a reload, and Clear this chat removes it", async ({ page }) => {
  await enterCode(page, "/insights");
  const first = page.locator('section[aria-labelledby="gaps-heading"] article').first();
  await first.getByRole("button", { name: "This is wrong: Gap 1 · 1 question" }).click();
  await first.getByLabel("What is wrong?").fill("This one is a duplicate.");
  await first.getByRole("button", { name: "Save note" }).click();
  await expect(first).toContainText("Your note, kept in this browser only: This one is a duplicate.");

  await page.reload();
  await expect(first).toContainText("This one is a duplicate.");

  await page.goto("/demo");
  await settled(page);
  await page.getByRole("button", { name: "Clear this chat" }).click();
  await page.getByRole("button", { name: "Yes, clear this chat" }).click();

  await page.goto("/insights");
  await expect(first.getByRole("button", { name: "This is wrong: Gap 1 · 1 question" })).toBeVisible();
  await expect(page.getByText("This one is a duplicate.")).toHaveCount(0);
});
