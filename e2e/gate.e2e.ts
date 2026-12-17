import { expect, test } from "./fixtures";
import { E2E_ACCESS_CODE } from "./env";
import { GATE_HEADING } from "./helpers";

// The access gate, driven in a real browser (Step 41). Each test starts with no cookie.

test("a visitor without the code opens / and sees the gate", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: GATE_HEADING })).toBeVisible();
  await expect(page.getByLabel("Access code", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "FirstLine", exact: true })).toHaveCount(0);
});

test("a visitor types a wrong code and sees the wrong-code message", async ({ page, context }) => {
  await page.goto("/team");
  await page.getByLabel("Access code", { exact: true }).fill("invented-wrong-code-000000000");
  await page.getByRole("button", { name: "Enter" }).click();
  await expect(page.locator("main").getByRole("alert")).toHaveText("That code didn't work. Check it and try again.");
  await expect(page.getByRole("heading", { name: GATE_HEADING })).toBeVisible();
  expect((await context.cookies()).map((c) => c.name)).not.toContain("firstline_access");
});

test("a visitor types the right code with a trailing space and lands on the page they asked for", async ({ page }) => {
  await page.goto("/team/billing");
  await page.getByLabel("Access code", { exact: true }).fill(`${E2E_ACCESS_CODE} `);
  await page.getByRole("button", { name: "Enter" }).click();
  await expect(page).toHaveURL(/\/team\/billing$/);
  await expect(page.getByRole("heading", { name: "Billing: this month" })).toBeVisible();
});

test("a visitor opens /impressum and /privacy without the code", async ({ page }) => {
  await page.goto("/impressum");
  await expect(page.getByRole("heading", { name: "Impressum", level: 1 })).toBeVisible();
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Privacy", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: GATE_HEADING })).toHaveCount(0);
});

test("a script calls /api/answer without the cookie and gets 401", async ({ request }) => {
  const response = await request.post("/api/answer", { data: { question: "How do I cancel my subscription?" } });
  expect(response.status()).toBe(401);
  expect(await response.json()).toEqual({ error: "access_code_needed" });
});
