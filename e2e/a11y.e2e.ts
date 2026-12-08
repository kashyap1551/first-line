import AxeBuilder from "@axe-core/playwright";
import type { BrowserContext, Page } from "@playwright/test";
import { expect, test, watchErrors } from "./fixtures";
import {
  A04_REPLY,
  A06_REPLY,
  ask,
  askAndWait,
  billCards,
  chatLog,
  enterCode,
  interceptAnswer,
  settled,
  SITE_PAGES,
} from "./helpers";

// Accessibility (Steps 41 and 42): axe checks every page at desktop width, after the
// code is entered, plus the gate itself, and (Step 42) screens filled with data.
// Fails on any "serious" or "critical" violation and lists each one as
// page · rule · element. "Moderate" and "minor" findings never fail a test; run with
// E2E_AXE_LIST=1 to print them.

/** One line per element: page · rule (impact) · element, plus the contrast numbers if any. */
async function scan(page: Page, label: string): Promise<{ serious: string[]; other: string[] }> {
  const results = await new AxeBuilder({ page }).analyze();
  const lines = (impacts: string[]) =>
    results.violations
      .filter((v) => impacts.includes(v.impact ?? ""))
      .flatMap((v) =>
        v.nodes.map((n) => {
          const data = n.any[0]?.data as { contrastRatio?: number; expectedContrastRatio?: string } | undefined;
          const contrast = data?.contrastRatio ? ` · contrast ${data.contrastRatio}:1, needs ${data.expectedContrastRatio}` : "";
          return `${label} · ${v.id} (${v.impact}) · ${n.target.join(" ")}${contrast}`;
        }),
      );
  return { serious: lines(["serious", "critical"]), other: lines(["moderate", "minor"]) };
}

/** The serious and critical findings; moderate and minor ones are only printed (E2E_AXE_LIST=1). */
async function seriousViolations(page: Page, label: string): Promise<string[]> {
  const { serious, other } = await scan(page, label);
  if (process.env.E2E_AXE_LIST === "1") {
    console.log(other.length === 0 ? `AXE-OTHER ${label} · none` : other.map((line) => `AXE-OTHER ${line}`).join("\n"));
  }
  return serious;
}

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
      expect(await seriousViolations(page, path)).toEqual([]);
    });
  }
});

// Screens filled with data (Step 42). One browser, in order. Answered, off-topic and
// busy replies are intercepted; the refund and hacked-account questions go to the real
// server (hard rules). Step 80: the off-topic button, the urgent reply and its label.
test.describe("screens with data", () => {
  test.describe.configure({ mode: "serial" });

  let context: BrowserContext;
  let page: Page;
  let errors: Awaited<ReturnType<typeof watchErrors>>;

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext();
    errors = await watchErrors(context);
    page = await context.newPage();
    await enterCode(page, "/demo");
    await settled(page);
  });

  test.afterEach(() => {
    expect(errors.take(), "JavaScript errors or console errors on the page").toEqual([]);
  });

  test.afterAll(async () => {
    await context.close();
  });

  test("a customer gets an answer they confirm, one they reject, a handover, an off-topic, a busy and an urgent reply, and axe finds no serious or critical problem on /demo", async () => {
    let fake = await interceptAnswer(page, A04_REPLY);
    await askAndWait(page, "Can I pay with PayPal?", 19);
    await chatLog(page).getByRole("button", { name: "Yes, this solved it" }).click();
    await fake.stop();

    fake = await interceptAnswer(page, A06_REPLY);
    await askAndWait(page, "I want to stop my subscription", 18);
    await chatLog(page).getByRole("button", { name: "No, this didn't solve it" }).click();
    await fake.stop();

    await askAndWait(page, "I want a refund", 17); // real server, hard rule

    fake = await interceptAnswer(page, { outcome: "declined" });
    await askAndWait(page, "What's the capital of Australia?", 16);
    await fake.stop();

    fake = await interceptAnswer(page, { outcome: "unavailable", message: "Demo busy, try later" });
    await askAndWait(page, "Can a client accept an estimate online?", 15);
    await fake.stop();

    await askAndWait(page, "I think someone hacked my account", 14); // real server, hard rule

    // Step 83: "Did you mean" (real server, code only) and a half answer with its offer.
    // The short message comes first: right after an answer it would go to the AI (Step 84).
    await ask(page, "invoices");
    await expect(chatLog(page).getByText("Did you mean one of these?")).toBeVisible();
    fake = await interceptAnswer(page, { ...A06_REPLY, offer_person: true, unanswered: "Something else." });
    await askAndWait(page, "How do I cancel, and what about the rest?", 13);
    await fake.stop();
    await expect(chatLog(page).getByText(/^I couldn't find an answer to the rest/)).toBeVisible();

    await expect(
      chatLog(page).getByText("I can only help with questions about Tallyfox. Want me to pass this to the team?"),
    ).toBeVisible();
    // The off-topic offer's button and the half answer's.
    await expect(chatLog(page).getByRole("button", { name: "Pass to the team", exact: true })).toHaveCount(2);
    await expect(chatLog(page).getByText("The demo is busy right now.", { exact: true })).toBeVisible();
    await expect(chatLog(page).getByText(/^This looks urgent/)).toBeVisible();
    expect(await seriousViolations(page, "/demo with data")).toEqual([]);
  });

  test("a customer opens the Clear demo data question, and axe finds no serious or critical problem on /demo", async () => {
    await page.getByRole("button", { name: "Clear demo data" }).click();
    await expect(page.getByText("Are you sure?")).toBeVisible();
    expect(await seriousViolations(page, "/demo, Are you sure?")).toEqual([]);
    await page.getByRole("button", { name: "Cancel" }).click();
  });

  test("the team opens the Open view on /team, and axe finds no serious or critical problem", async () => {
    await page.goto("/team");
    await settled(page);
    // The No click, the refund, the busy ticket and the urgent one.
    await expect(page.getByRole("button", { name: "Open (4)" })).toBeVisible();
    await expect(page.locator("main li").first().getByText("Urgent", { exact: true })).toBeVisible();
    expect(await seriousViolations(page, "/team, Open view")).toEqual([]);
  });

  test("the team marks one handover done and opens the Done view, and axe finds no serious or critical problem", async () => {
    await page.locator("main li").first().getByRole("button", { name: "Mark done" }).click();
    await page.getByRole("button", { name: "Done (1)" }).click();
    await expect(page.locator("main li")).toHaveCount(1);
    expect(await seriousViolations(page, "/team, Done view")).toEqual([]);
  });

  test("the team selects the market rule on /team/billing, and axe finds no serious or critical problem", async () => {
    await page.goto("/team/billing");
    await settled(page);
    await page.locator("fieldset label").filter({ hasText: "Silence counts too (market default)" }).click();
    await expect(billCards(page).nth(1)).toHaveAttribute("aria-current", "true");
    expect(await seriousViolations(page, "/team/billing, market rule")).toEqual([]);
  });

  test("the team types abc as the price on /team/billing, and axe finds no serious or critical problem", async () => {
    await page.getByLabel("Price per resolution").fill("abc");
    await expect(page.getByLabel("Price per resolution")).toHaveAttribute("aria-invalid", "true");
    expect(await seriousViolations(page, "/team/billing, price abc")).toEqual([]);
  });
});

test("a customer reaches the daily limit, and axe finds no serious or critical problem on /demo", async ({ page }) => {
  await enterCode(page, "/demo");
  await settled(page);
  // "I want a refund" is a hard rule: the real server answers at once, without the AI.
  for (let left = 19; left >= 0; left--) await askAndWait(page, "I want a refund", left);
  await expect(page.getByText("You've reached today's limit of 20 demo questions. Come back tomorrow.")).toBeVisible();
  expect(await seriousViolations(page, "/demo at the daily limit")).toEqual([]);
});
