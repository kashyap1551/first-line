import AxeBuilder from "@axe-core/playwright";
import type { Page, Request } from "@playwright/test";
import { BASE_URL, E2E_ACCESS_CODE, OWN_BASE_URL } from "./env";
import { expect, test } from "./fixtures";
import { ask, billCards, chatLog, enterCode, GATE_HEADING, settled, type Answered } from "./helpers";
import { OWN_PAGES, SIZES } from "./pages";

// Step 124: "Try it with your own articles". One build, two servers: the first has
// OWN_ARTICLES_ENABLED off, as the live site would; the second has it on (playwright.config.ts).
// Answers from the AI are saved ones, intercepted in the browser. No AI is called.

const TITLE = "Try it with your own articles";
const NAV = "Your articles";

/** Three articles, each with a word of its own that must not travel unless the question needs it. */
const SHOP = `# Delivery times
We deliver in 3 days. Zebrafinch.

# Returns
Returns are free within 30 days. Quokkaroo.

# Gift wrap
We wrap gifts for 2 euros. Narwhalton.`;
const DELIVERY = "Zebrafinch";
const RETURNS = "Quokkaroo";
const GIFTS = "Narwhalton";

const answered = (id: string, quote: string, answer: string): Answered => ({
  outcome: "answered",
  answer,
  cited_ids: [id],
  quotes: [{ article_id: id, quote }],
});
const DELIVERY_REPLY = answered("A01", "We deliver in 3 days.", "Delivery takes 3 days.");

const pasteBox = (page: Page) => page.getByLabel("Paste your help text");
const list = (page: Page) => page.getByRole("region", { name: "2. Check your articles" });
const titlesShown = (page: Page) => list(page).locator("summary .font-medium").allInnerTexts();

async function openOwn(page: Page) {
  await enterCode(page);
  await page.goto("/own");
  await expect(page.getByRole("heading", { name: TITLE, level: 1 })).toBeVisible();
  await expect(pasteBox(page)).toBeVisible();
}

async function paste(page: Page, text: string) {
  await pasteBox(page).fill(text);
  await page.getByRole("button", { name: "Add these" }).click();
}

/** Answers the next AI question with a saved reply; other requests reach the server. Returns what was sent. */
async function saved(page: Page, reply: Answered | { outcome: "handover"; reason: string; summary: string }) {
  const sent: string[] = [];
  await page.route("**/api/answer", async (route) => {
    sent.push(route.request().postData() ?? "");
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(reply) });
  });
  return sent;
}

test.describe("switched off (the site as it is)", () => {
  test("no link, no page, and the answer route takes no articles", async ({ browser }) => {
    // Its own context: the browser logs the 404 and the 403 as console errors itself.
    const context = await browser.newContext({ baseURL: BASE_URL, ignoreHTTPSErrors: true });
    const page = await context.newPage();
    await enterCode(page);
    for (const path of ["/demo", "/team", "/how-it-works", "/privacy"]) {
      await page.goto(path);
      await expect(page.getByRole("navigation", { name: "Demo pages" })).toBeVisible();
      await expect(page.getByRole("link", { name: NAV })).toHaveCount(0);
      expect(await page.content(), path).not.toMatch(/your own articles|href="\/own"/i);
    }
    const response = await page.goto("/own");
    expect(response?.status()).toBe(404);
    await expect(page.getByText(TITLE)).toHaveCount(0);
    expect(await page.title()).not.toContain("articles");
    const own = { articles: [{ id: "A01", title: "Delivery", body: "We deliver in 3 days." }], first: ["A01"], second: ["A01"] };
    const refused = await page.request.post("/api/answer", { data: { question: "How long does delivery take?", own } });
    expect([refused.status(), await refused.json()]).toEqual([403, { error: "own_articles_off" }]);
    await context.close();
  });
});

test.describe("switched on", () => {
  test.use({ baseURL: OWN_BASE_URL });

  test("without the code it is the gate, like any other page", async ({ page }) => {
    await page.goto("/own");
    await expect(page.getByRole("heading", { name: GATE_HEADING })).toBeVisible();
    await expect(pasteBox(page)).toHaveCount(0);
    const refused = await page.request.post("/api/answer", { data: { question: "How long does delivery take?" } });
    expect(refused.status()).toBe(401);
  });

  test("says what happens to the text before anything is pasted, and the menu links to it", async ({ page }) => {
    await enterCode(page);
    await page.goto("/demo");
    await page.getByRole("link", { name: NAV }).click();
    await expect(page.getByText("Your text stays in this tab of your browser and is gone when you close the tab")).toBeVisible();
    await expect(page.getByText("our server doesn't save or log them")).toBeVisible();
    // The role, not the label: Next keeps the demo page mounted, hidden, behind this one.
    await expect(page.getByRole("textbox", { name: "Your question" })).toBeDisabled();
  });

  test("watching the network: only the articles a question needs ever leave the tab", async ({ page, context }) => {
    await openOwn(page);
    const sent = await saved(page, DELIVERY_REPLY);
    const requests: Request[] = [];
    context.on("request", (request) => requests.push(request));
    const carrying = async (word: string) => {
      const all = await Promise.all(
        requests.map(async (r) => ({ url: r.url(), text: `${r.url()}\n${JSON.stringify(await r.allHeaders())}\n${r.postData() ?? ""}` })),
      );
      return all.filter(({ text }) => text.includes(word)).map(({ url }) => new URL(url).pathname);
    };

    await paste(page, SHOP);
    await list(page).getByText("Returns", { exact: true }).click();
    await list(page).locator("#own-A02").getByLabel("Title").fill("Sending things back Axolotlby");
    await list(page).locator("#own-A02").getByRole("button", { name: "Save changes" }).click();
    await expect(list(page).locator("#own-A02").getByText("Saved.")).toBeVisible();
    // Nothing at all has left with the visitor's words: not by pasting, adding or renaming.
    for (const word of [DELIVERY, RETURNS, GIFTS, "Axolotlby"]) expect(await carrying(word), word).toEqual([]);

    await ask(page, "How long does delivery take?");
    await expect(chatLog(page).getByText("Delivery takes 3 days.")).toBeVisible();
    expect(await carrying(DELIVERY)).toEqual(["/api/answer"]);
    for (const word of [RETURNS, GIFTS, "Axolotlby"]) expect(await carrying(word), word).toEqual([]);

    // A question code answers by itself takes no article with it.
    await page.unroute("**/api/answer");
    await ask(page, "I want a refund");
    await expect(chatLog(page).getByText("I've passed your question to the team.").first()).toBeVisible();
    expect(sent).toHaveLength(1);
    expect(await carrying(DELIVERY)).toEqual(["/api/answer"]);
    // Every request went to the site itself.
    expect([...new Set(requests.map((r) => new URL(r.url()).origin))]).toEqual([OWN_BASE_URL]);

    // Kept in the tab's own storage, nowhere that outlives it.
    const stored = await page.evaluate(() => ({ local: JSON.stringify({ ...localStorage }), tab: JSON.stringify({ ...sessionStorage }) }));
    expect(stored.local).not.toMatch(/Zebrafinch|Quokkaroo|Narwhalton|delivery/i);
    expect(stored.tab).toContain(DELIVERY);
    expect(JSON.stringify(await context.cookies())).not.toContain(DELIVERY);

    // Close the tab: it is gone.
    await page.close();
    const again = await context.newPage();
    await again.goto("/own");
    await expect(list(again).getByText("No articles yet.")).toBeVisible();
    await expect(chatLog(again).getByText("Delivery takes 3 days.")).toHaveCount(0);
  });

  test("answer with a quote, Yes, bill; a handover in the team's list; the demo's record untouched", async ({ page }) => {
    await openOwn(page);
    await saved(page, DELIVERY_REPLY);
    await paste(page, SHOP);
    await ask(page, "How long does delivery take?");
    const log = chatLog(page);
    await expect(log.getByText("From your articles:")).toBeVisible();
    await expect(log.locator("blockquote")).toHaveText("We deliver in 3 days.");
    await expect(log.getByRole("link", { name: "Delivery times" })).toHaveAttribute("href", "#own-A01");
    await log.getByRole("button", { name: "Yes, this solved it" }).click();
    await expect(billCards(page).first().getByText("€0.50", { exact: true })).toBeVisible();

    await page.unroute("**/api/answer");
    await ask(page, "My account was hacked");
    await expect(log.getByText("This looks urgent, so the team will see it first.")).toBeVisible();
    const inbox = page.locator("#team");
    await expect(inbox.getByText("Urgent", { exact: true })).toBeVisible();
    await expect(inbox.getByText("My account was hacked").first()).toBeVisible();
    // Nothing of the invented company: its name, its hours, its security steps.
    const chat = await page.getByRole("region", { name: "Your support · AI assistant" }).innerText();
    expect(`${chat}\n${await inbox.innerText()}`).not.toMatch(/Tallyfox|Monday to Friday|Forgot password|9:00/);

    expect(await page.evaluate(() => localStorage.length)).toBe(0);
  });

  test("'Did you mean' offers the visitor's own titles, and a picked one is asked with its article", async ({ page }) => {
    await openOwn(page);
    await paste(page, SHOP);
    await ask(page, "gift wrap");
    await expect(chatLog(page).getByText("Did you mean one of these?")).toBeVisible();
    const sent = await saved(page, answered("A03", "We wrap gifts for 2 euros.", "Gift wrap is 2 euros."));
    await chatLog(page).getByRole("button", { name: "Gift wrap", exact: true }).click();
    await expect(chatLog(page).getByText("Gift wrap is 2 euros.")).toBeVisible();
    expect(sent[0]).toContain(GIFTS);
    expect(sent[0]).not.toContain(RETURNS);
  });

  test("files: text, Markdown and CSV are read, others are refused with the reason", async ({ page }) => {
    await openOwn(page);
    const file = (name: string, text: string) => ({ name, mimeType: "text/plain", buffer: Buffer.from(text, "utf8") });
    await page.getByLabel("Or choose files (.txt, .md, .csv)").setInputFiles([
      file("delivery-times.txt", "We deliver in 3 days."),
      file("returns.md", "# Returns\nReturns are free."),
      file("more.csv", "question,answer\nDo you gift wrap?,Yes."),
      file("prices.pdf", "%PDF-1.7"),
      file("empty.txt", ""),
    ]);
    await expect.poll(() => titlesShown(page)).toEqual(["delivery times", "Returns", "Do you gift wrap?"]);
    await expect(page.getByText('"prices.pdf" was not used: only .txt, .md and .csv files can be read.')).toBeVisible();
    await expect(page.getByText('"empty.txt" was not used: it is empty.')).toBeVisible();
    await expect(page.getByText("3 articles added.")).toBeVisible();
  });

  test("the example, the limits, renaming, removing, and a reload that loses nothing", async ({ page }) => {
    await openOwn(page);
    await page.getByRole("button", { name: "Use an example" }).click();
    await expect(page.getByText("8 articles added.")).toBeVisible();
    await expect(page.getByText(/of 40,000 characters and 8 of 20 articles used/)).toBeVisible();

    const many = Array.from({ length: 13 }, (_, i) => `# Extra ${i + 1}\nThis is extra text number ${i + 1}.`).join("\n\n");
    await paste(page, many);
    await expect(page.getByText('1 article was not added: there is room for 20 in all. It is "Extra 13".')).toBeVisible();
    // The box keeps what didn't all go in, and a reload keeps it too.
    await page.reload();
    await expect(pasteBox(page)).toHaveValue(many);
    await expect(list(page).locator("summary")).toHaveCount(20);

    await pasteBox(page).fill("*** ??? ---");
    await page.getByRole("button", { name: "Add these" }).click();
    await expect(page.getByText("There are no words in this text.")).toBeVisible();

    await list(page).locator("#own-A01 summary").click();
    await list(page).locator("#own-A01").getByLabel("Text").fill("");
    await list(page).locator("#own-A01").getByRole("button", { name: "Save changes" }).click();
    await expect(list(page).locator("#own-A01").getByText("The text must be between 1 and 4,000 characters.")).toBeVisible();
    await list(page).locator("#own-A01").getByRole("button", { name: 'Remove "Opening hours"' }).click();
    await expect(list(page).locator("summary")).toHaveCount(19);

    await list(page).getByRole("button", { name: "Remove everything" }).click();
    await list(page).getByRole("button", { name: "Yes, remove everything" }).click();
    await expect(list(page).getByText("No articles yet.")).toBeVisible();
    expect(await page.evaluate(() => JSON.stringify({ ...sessionStorage }))).not.toContain("Fernwick");
  });

  test("what the walks found: failures don't look like successes, and 'Remove everything' says so and empties the box", async ({ page }) => {
    await openOwn(page);
    await paste(page, "*** ??? ---");
    await expect(page.getByText("Nothing was added.")).toBeVisible();
    await expect(page.locator('a[href="#ask"]')).toHaveCount(0);

    await paste(page, SHOP);
    await saved(page, DELIVERY_REPLY);
    await ask(page, "How long does delivery take?");
    await expect(chatLog(page).getByText("Waiting for your Yes or No")).toBeVisible();
    await expect(chatLog(page).getByText("Unverified")).toHaveCount(0);

    await pasteBox(page).fill("Half a sentence still in the box");
    await list(page).getByRole("button", { name: "Remove everything" }).click();
    await list(page).getByRole("button", { name: "Yes, remove everything" }).click();
    await expect(list(page).getByText("Removed from this browser: your articles, chat, tickets and bill.")).toBeVisible();
    await expect(pasteBox(page)).toHaveValue("");
    await expect(page.getByText("3 articles added.")).toHaveCount(0);

    await paste(page, SHOP);
    await expect(page.getByText("Removed from this browser")).toHaveCount(0);
  });

  test("switched off again while the page is open: nothing is answered from someone else's articles", async ({ browser }) => {
    const context = await browser.newContext({ baseURL: OWN_BASE_URL, ignoreHTTPSErrors: true });
    const page = await context.newPage();
    await openOwn(page);
    await paste(page, SHOP);
    await page.route("**/api/answer", (route) => route.fulfill({ status: 403, contentType: "application/json", body: '{"error":"own_articles_off"}' }));
    await ask(page, "How long does delivery take?");
    await expect(page.getByText("This try-out has been switched off, so nothing was sent.")).toBeVisible();
    await expect(page.getByLabel("Your question")).toHaveValue("How long does delivery take?");
    await context.close();
  });
});

/** The findings axe calls moderate or worse, one line each. */
async function findings(page: Page, where: string): Promise<string[]> {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations
    .filter((v) => ["moderate", "serious", "critical"].includes(v.impact ?? ""))
    .flatMap((v) => v.nodes.map((n) => `${where} · ${v.id} (${v.impact}) · ${n.target.join(" ")}`));
}

const sticksOut = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const { device, viewport } of SIZES) {
  for (const colorScheme of ["light", "dark"] as const) {
    test.describe(`switched on, ${device}, ${colorScheme}`, () => {
      test.use({ baseURL: OWN_BASE_URL, viewport, colorScheme, contextOptions: { reducedMotion: "reduce" } });

      for (const path of OWN_PAGES) {
        test(`${path}: axe finds nothing and nothing sticks out, empty and filled`, async ({ page, context }) => {
          await context.clearCookies();
          await enterCode(page, "/", E2E_ACCESS_CODE);
          await page.goto(path);
          await settled(page);
          await expect(pasteBox(page)).toBeVisible();
          expect(await findings(page, "empty")).toEqual([]);
          expect(await sticksOut(page)).toBeLessThanOrEqual(0);

          await paste(page, `${SHOP}\n\n# A very long word\n${"Donaudampfschifffahrt".repeat(12)}.`);
          await saved(page, DELIVERY_REPLY);
          await ask(page, "How long does delivery take?");
          await chatLog(page).getByRole("button", { name: "No, this didn't solve it" }).click();
          await expect(page.locator("#team").getByText("Customer clicked No on this answer")).toBeVisible();
          await list(page).locator("#own-A04 summary").click();
          expect(await findings(page, "filled")).toEqual([]);
          expect(await sticksOut(page)).toBeLessThanOrEqual(0);
        });
      }
    });
  }
}
