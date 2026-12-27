import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";
import { A04_REPLY, ask, askAndWait, chatLog, enterCode, GATE_HEADING, interceptAnswer, questionsLeft, settled } from "./helpers";
import { SIZES } from "./pages";

// Step 115: what the site says with the access code and without it, in real browsers. The pass bars are
// in docs/rounds/STEP-115.md. No AI is called: the one answer is intercepted in the browser, small talk
// is answered by code, and the server's AI key is fake.

const ENTERED = "Access code entered: your questions get real AI answers.";
const SENTENCE = "Needs an access code. Ask for one at contact@chinmaykashyap.com.";
const HERE_TO_HELP = "I'm here to help with Tallyfox. What would you like to know?";

for (const { device, viewport } of SIZES) {
  test.describe(`without the code, on a ${device}`, () => {
    test.use({ viewport });

    test("the front door offers 'Enter access code', and the code box says where to get one", async ({ page }) => {
      await page.goto("/");
      await expect(page.locator("main header").getByRole("link", { name: /Enter access code/ })).toBeVisible();
      await expect(page.getByLabel("Access code", { exact: true })).toBeVisible();
      const box = page.locator("#code");
      await expect(box.getByText(SENTENCE)).toBeVisible();
      await expect(box.getByRole("link", { name: "contact@chinmaykashyap.com" })).toHaveAttribute("href", "mailto:contact@chinmaykashyap.com");
      await expect(page.locator("body")).not.toContainText(/\bCV\b/);
    });

    test("nothing says a code is entered, and the examples keep their 'Demo note:'", async ({ page }) => {
      await page.goto("/");
      await expect(page.locator("#preview").getByText("Demo note:")).toBeVisible();
      await expect(page.getByText(ENTERED)).toHaveCount(0);
      await expect(page.getByText("Ask your own questions")).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Forget the code" })).toHaveCount(0);
      await expect(page.getByText("How this was handled")).toHaveCount(0);
    });
  });

  test.describe(`with the code, on a ${device}`, () => {
    test.use({ viewport });

    test("the front door says so directly under the headline, and has no code box", async ({ page }) => {
      await enterCode(page);
      await page.goto("/access");
      const notice = page.getByText(ENTERED);
      await expect(notice).toBeVisible();
      const headline = (await page.getByRole("heading", { level: 1 }).boundingBox())!;
      const said = (await notice.boundingBox())!;
      const idea = (await page.locator("main header p", { hasText: "48 hours of its first answer as resolved" }).boundingBox())!;
      expect(said.y).toBeGreaterThanOrEqual(headline.y + headline.height);
      expect(said.y).toBeLessThan(idea.y);
      await expect(page.getByLabel("Access code", { exact: true })).toHaveCount(0);
      await expect(page.getByText(SENTENCE)).toHaveCount(0);
      await expect(page.locator("#preview").getByText("Demo note:")).toBeVisible();
    });

    test("axe finds nothing on the front door", async ({ page }) => {
      await enterCode(page);
      await page.goto("/access");
      await expect(page.getByText(ENTERED)).toBeVisible();
      const found = (await new AxeBuilder({ page }).analyze()).violations.flatMap((v) => v.nodes.map((n) => `${v.id} (${v.impact}) · ${n.target.join(" ")}`));
      expect(found).toEqual([]);
    });

    test("'Ask your own questions' opens the chat", async ({ page }) => {
      await enterCode(page);
      await page.goto("/access");
      await page.locator("main header").getByRole("link", { name: "Ask your own questions" }).click();
      await expect(page).toHaveURL(/\/demo$/);
      await expect(page.getByLabel("Your question")).toBeVisible();
    });

    test("'Forget the code' deletes it and shows the code box again, and the chat is closed again", async ({ page, context }) => {
      const saved = async () => (await context.cookies()).map((cookie) => cookie.name);
      await enterCode(page);
      expect(await saved()).toContain("firstline_access");
      await page.goto("/access");
      await page.getByRole("button", { name: "Forget the code" }).click();
      await expect(page).toHaveURL(/\/access#code$/);
      await expect(page.getByLabel("Access code", { exact: true })).toBeInViewport({ ratio: 1 });
      expect(await saved()).not.toContain("firstline_access");
      await expect(page.getByText(ENTERED)).toHaveCount(0);
      await page.goto("/demo");
      await expect(page.getByRole("heading", { name: GATE_HEADING })).toBeVisible();
    });

    test("the chat: its header line, the counter, the note label and 'Clear this chat'", async ({ page }) => {
      await enterCode(page, "/demo");
      await settled(page);
      await expect(page.getByText("Real AI answers, using the help centre of an invented company (Tallyfox). Don't type personal information.")).toBeVisible();
      await expect(page.getByText("20 of 20 questions left today", { exact: false })).toBeVisible();
      await expect(page.getByRole("button", { name: "Clear this chat" })).toBeVisible();
      const fake = await interceptAnswer(page, A04_REPLY);
      await askAndWait(page, "Can I pay with PayPal?", 19);
      await fake.stop();
      await expect(chatLog(page).getByText("How this was handled:")).toBeVisible();
      await expect(page.getByText("Demo note")).toHaveCount(0);
      await expect(page.getByText(/demo questions left/)).toHaveCount(0);
      await expect(page.getByText("Clear demo data")).toHaveCount(0);
    });

    test("small talk is answered by code: no button to pass it on, nothing counted, nothing for the team", async ({ page }) => {
      await enterCode(page, "/demo");
      await settled(page);
      for (const [i, message] of ["how is it going", "how are you", "thanks", "good morning"].entries()) {
        const reply = page.waitForResponse("**/api/answer");
        await ask(page, message);
        expect(await (await reply).json()).toEqual({ outcome: "smalltalk", message: HERE_TO_HELP });
        await expect(chatLog(page).getByText(HERE_TO_HELP)).toHaveCount(i + 1);
      }
      await expect(chatLog(page).getByText("Small talk: code replied, no AI used. Not counted or billed.")).toHaveCount(4);
      await expect(chatLog(page).getByRole("button")).toHaveCount(0);
      await expect(questionsLeft(page, 20)).toBeVisible();
      await page.goto("/team");
      await settled(page);
      await expect(page.getByText("No handovers yet.", { exact: false })).toBeVisible();
    });
  });
}
