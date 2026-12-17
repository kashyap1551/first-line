import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { A04_REPLY, A06_REPLY, askAndWait, chatLog, enterCode, interceptAnswer, settled, SITE_PAGES, GATE_HEADING } from "./helpers";
import { OPEN_PAGES, SIZES } from "./pages";

// Every page and the screens filled with data, in light and dark, on a computer and on a
// phone. Fails on any "moderate", "serious" or "critical" axe finding and lists each one as
// where · rule · element. Answers from the AI are intercepted; no AI is called.
// One test a page, each with its own 30 seconds: with all the pages in one test, that test
// ran out of time whenever the computer was busy (Step 104).

const SCHEMES = ["light", "dark"] as const;
const FAILS = ["moderate", "serious", "critical"];

/** One line per element, with the contrast numbers if it has any. */
async function findings(page: Page, where: string): Promise<string[]> {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations
    .filter((v) => FAILS.includes(v.impact ?? ""))
    .flatMap((v) =>
      v.nodes.map((n) => {
        const data = n.any[0]?.data as { contrastRatio?: number; expectedContrastRatio?: string } | undefined;
        const contrast = data?.contrastRatio ? ` · contrast ${data.contrastRatio}:1, needs ${data.expectedContrastRatio}` : "";
        return `${where} · ${v.id} (${v.impact}) · ${n.target.join(" ")}${contrast}`;
      }),
    );
}

for (const { device, viewport } of SIZES) {
  for (const colorScheme of SCHEMES) {
    test.describe(`${device}, ${colorScheme}`, () => {
      // Reduced motion, so a scan never catches something half faded in.
      test.use({ viewport, colorScheme, contextOptions: { reducedMotion: "reduce" } });

      test("the gate, without the code", async ({ page }) => {
        await page.goto("/");
        await expect(page.getByRole("heading", { name: GATE_HEADING })).toBeVisible();
        expect(await findings(page, "gate")).toEqual([]);
      });

      test("the gate, after a wrong code", async ({ page }) => {
        await page.goto("/");
        await page.getByLabel("Access code", { exact: true }).fill("invented-wrong-code-000000000");
        await page.getByRole("button", { name: "Enter" }).click();
        await expect(page.locator("main").getByRole("alert")).toBeVisible();
        expect(await findings(page, "gate, wrong code")).toEqual([]);
      });

      for (const path of OPEN_PAGES) {
        test(`${path}, without the code`, async ({ page }) => {
          await page.goto(path);
          await settled(page);
          expect(await findings(page, `${path} without the code`)).toEqual([]);
        });
      }

      for (const path of SITE_PAGES) {
        test(`${path}, behind the code, empty`, async ({ page }) => {
          await enterCode(page);
          await page.goto(path);
          await settled(page);
          expect(await findings(page, path)).toEqual([]);
        });
      }

      test("the page for an address that does not exist", async ({ browser, baseURL }) => {
        // Its own browser context: the browser logs the 404 itself as a console error, which
        // the shared error watcher would (rightly) report.
        const context = await browser.newContext({ baseURL, viewport, colorScheme, reducedMotion: "reduce", ignoreHTTPSErrors: true });
        const page = await context.newPage();
        await enterCode(page);
        const response = await page.goto("/no-such-page");
        expect(response?.status()).toBe(404);
        const found = await findings(page, "page not found");
        await context.close();
        expect(found).toEqual([]);
      });

      test("the screens filled with data", async ({ page }) => {
        test.setTimeout(90_000);
        const found: string[] = [];
        const scan = async (where: string) => found.push(...(await findings(page, where)));
        await enterCode(page, "/demo");
        await settled(page);

        let fake = await interceptAnswer(page, A04_REPLY);
        await askAndWait(page, "Can I pay with PayPal?", 19);
        await fake.stop();
        await scan("/demo, an answer waiting for Yes or No");
        await chatLog(page).getByRole("button", { name: "Yes, this solved it" }).click();
        fake = await interceptAnswer(page, { ...A06_REPLY, offer_person: true, unanswered: "Something else." });
        await askAndWait(page, "How do I cancel, and what about the rest?", 18);
        await fake.stop();
        await askAndWait(page, "I want a refund", 17); // real server, hard rule
        await askAndWait(page, "I think someone hacked my account", 16); // real server, hard rule
        fake = await interceptAnswer(page, { outcome: "declined" });
        await askAndWait(page, "What's the capital of Australia?", 15);
        await fake.stop();
        fake = await interceptAnswer(page, { outcome: "unavailable", message: "Demo busy, try later" });
        await askAndWait(page, "Can a client accept an estimate online?", 14);
        await fake.stop();
        await scan("/demo, a full chat");
        await page.getByRole("button", { name: "Clear this chat" }).click();
        await expect(page.getByText("Are you sure?")).toBeVisible();
        await scan("/demo, Are you sure?");
        await page.getByRole("button", { name: "Cancel" }).click();

        await page.goto("/team");
        await settled(page);
        await scan("/team, open");
        await page.locator("main li").first().getByRole("button", { name: "Mark done" }).click();
        await page.getByRole("button", { name: "Done (1)" }).click();
        await scan("/team, done");

        await page.goto("/team/billing");
        await settled(page);
        await page.locator("fieldset label").filter({ hasText: "Silence counts too" }).click();
        await scan("/team/billing with data");
        await page.getByLabel("Price per resolution").fill("abc");
        await scan("/team/billing, a wrong price");

        await page.goto("/insights");
        await settled(page);
        const eachTopic = page.getByText("See each question and its topic");
        if (await eachTopic.count()) await eachTopic.click();
        const gap = page.locator('section[aria-labelledby="gaps-heading"] article').first();
        await gap.getByRole("button", { name: /^This is wrong/ }).click();
        await scan("/insights, a note being written");
        await gap.getByLabel("What is wrong?").fill("An invented note.");
        await gap.getByRole("button", { name: "Save note" }).click();
        await scan("/insights, a saved note");

        expect(found).toEqual([]);
      });
    });
  }
}
