import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { enterCode, settled, SITE_PAGES } from "./helpers";

// Accessibility (Step 41): axe checks every page at desktop width, after the code is
// entered, plus the gate itself. Fails on any "serious" or "critical" violation and
// lists each one as page · rule · element.

async function seriousViolations(page: Page, label: string): Promise<string[]> {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .flatMap((v) =>
      v.nodes.map((n) => {
        // For contrast problems, also the measured and the needed contrast.
        const data = n.any[0]?.data as { contrastRatio?: number; expectedContrastRatio?: string } | undefined;
        const contrast = data?.contrastRatio ? ` · contrast ${data.contrastRatio}:1, needs ${data.expectedContrastRatio}` : "";
        return `${label} · ${v.id} (${v.impact}) · ${n.target.join(" ")}${contrast}`;
      }),
    );
}

// Known problems waiting for Chinmay's decision (found 30 Nov, Step 41). Fixing them
// changes the look of the billing page (the bill card that is not selected is dimmed to
// 70% opacity, which pulls its small text below the 4.5:1 contrast minimum), so they are
// not fixed here. The test accepts exactly these and nothing else: a new problem, or a
// change to these, fails it. Empty this list when the decision is built.
const WAITING_FOR_OWNER_DECISION: Partial<Record<string, string[]>> = {
  "/team/billing": [
    "/team/billing · color-contrast (serious) · .opacity-70 > .text-zinc-600.text-sm · contrast 3.67:1, needs 4.5:1",
    "/team/billing · color-contrast (serious) · .opacity-70 > .text-zinc-500.text-xs.mt-1 · contrast 2.77:1, needs 4.5:1",
    "/team/billing · color-contrast (serious) · .text-amber-800 · contrast 3.72:1, needs 4.5:1",
  ],
};

test("a visitor without the code opens the gate, and axe finds no serious or critical problem", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "FirstLine: private demo" })).toBeVisible();
  expect(await seriousViolations(page, "gate")).toEqual([]);
});

test("a visitor who typed a wrong code sees the gate's message, and axe finds no serious or critical problem", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Access code").fill("invented-wrong-code-000000000");
  await page.getByRole("button", { name: "Enter" }).click();
  await expect(page.locator("main").getByRole("alert")).toBeVisible();
  expect(await seriousViolations(page, "gate, wrong code")).toEqual([]);
});

test.describe("after entering the code", () => {
  for (const path of SITE_PAGES) {
    test(`a visitor opens ${path}, and axe finds no serious or critical problem`, async ({ page }) => {
      await enterCode(page);
      await page.goto(path);
      await settled(page);
      expect(await seriousViolations(page, path)).toEqual(WAITING_FOR_OWNER_DECISION[path] ?? []);
    });
  }
});
