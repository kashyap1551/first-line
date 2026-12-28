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
    // On the row, beside the opened article (Step 129).
    await list(page).getByRole("button", { name: 'Remove "Opening hours"' }).click();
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

// Step 128: with the setting on, the menu's "Team inbox" and "Billing" belong to the visitor.
const menu = (page: Page, name: string) => page.getByRole("navigation", { name: "Demo pages" }).filter({ visible: true }).getByRole("link", { name, exact: true });
/** The page's own words: not the menu and not the footer, which names the invented company on every page. */
const mainText = (page: Page) => page.locator("main").filter({ visible: true }).innerText();
async function askShown(page: Page, question: string) {
  await page.getByRole("textbox", { name: "Your question" }).filter({ visible: true }).fill(question);
  await page.getByRole("button", { name: "Send", exact: true }).filter({ visible: true }).click();
}
const switcher = (page: Page) => page.getByRole("group", { name: "Showing" }).filter({ visible: true });

test.describe("switched on: the team inbox and the bill are the visitor's", () => {
  test.use({ baseURL: OWN_BASE_URL });

  test("before anything of their own: the demo's, as ever", async ({ page }) => {
    await enterCode(page);
    await page.goto("/team");
    await expect(page.getByText("Tallyfox (fictional) · questions FirstLine handed to a person")).toBeVisible();
    await expect(switcher(page)).toHaveCount(0);
  });

  test("with their own articles: their tickets and their bill, and the demo's one press away", async ({ page }) => {
    await enterCode(page);
    // A ticket in the demo first: a hard rule, so no AI and nothing to stand in for.
    await page.goto("/demo");
    await askShown(page, "I was charged twice");
    await expect(chatLog(page).getByText("I've passed your question to the Tallyfox team").first()).toBeVisible();

    await menu(page, "Your articles").click();
    await paste(page, SHOP);
    await saved(page, DELIVERY_REPLY);
    await askShown(page, "How long does delivery take?");
    await chatLog(page).filter({ visible: true }).getByRole("button", { name: "Yes, this solved it" }).click();
    await page.unroute("**/api/answer");
    await askShown(page, "My account was hacked");

    await menu(page, "Team inbox").click();
    await expect(page.getByText("Your company · questions about your articles that went to a person, from this browser tab")).toBeVisible();
    await expect(page.locator("main").filter({ visible: true }).getByText("My account was hacked").first()).toBeVisible();
    expect(await mainText(page)).not.toMatch(/Tallyfox|I was charged twice|Monday to Friday/);
    // A reply written here reaches the visitor's own chat.
    await page.locator("main").filter({ visible: true }).getByLabel("Reply to the customer").fill("We are on it.");
    await page.locator("main").filter({ visible: true }).getByRole("button", { name: "Send reply" }).click();

    await menu(page, "Billing").click();
    await expect(page.getByText("Your company · from the questions asked about your articles in this browser tab")).toBeVisible();
    await expect(billCards(page).filter({ visible: true }).first().getByText("€0.50", { exact: true })).toBeVisible();
    expect(await mainText(page)).not.toMatch(/Tallyfox|I was charged twice/);

    await menu(page, "Your articles").click();
    await expect(chatLog(page).filter({ visible: true }).getByText("We are on it.")).toBeVisible();

    // The demo's record is still there, and nothing of the visitor's is in it.
    await menu(page, "Team inbox").click();
    await switcher(page).getByRole("button", { name: "The demo company" }).click();
    await expect(page.getByText("Tallyfox (fictional) · questions FirstLine handed to a person")).toBeVisible();
    await expect(page.locator("main").filter({ visible: true }).getByText("I was charged twice").first()).toBeVisible();
    expect(await mainText(page)).not.toMatch(/hacked|delivery/i);
    await switcher(page).getByRole("button", { name: "Your company" }).click();
    await expect(page.locator("main").filter({ visible: true }).getByText("My account was hacked").first()).toBeVisible();

    // The demo chat's own link goes to the demo's inbox.
    await menu(page, "Customer view").click();
    await page.getByRole("link", { name: "See what the team sees" }).filter({ visible: true }).click();
    await expect(page.getByText("Tallyfox (fictional) · questions FirstLine handed to a person")).toBeVisible();
    await expect(page.locator("main").filter({ visible: true }).getByText("I was charged twice").first()).toBeVisible();
  });

  test("own articles and an empty bill: says where to ask", async ({ page }) => {
    await openOwn(page);
    await paste(page, SHOP);
    await menu(page, "Billing").click();
    const main = page.locator("main").filter({ visible: true });
    await expect(main.getByText('Nothing is billed yet. Ask a question on "Your articles" and choose Yes under the answer.')).toBeVisible();
    await expect(main.getByRole("link", { name: "Your articles" })).toHaveAttribute("href", "/own");
  });
});

test.describe("switched off: a tab that still holds own articles changes nothing", () => {
  test("the team inbox and the bill are the demo's, without a switch", async ({ page }) => {
    await enterCode(page);
    await page.evaluate(() =>
      sessionStorage.setItem("firstline:v1:own-articles", JSON.stringify({ next: 2, articles: [{ id: "A01", title: "Left over", body: "From before." }] })),
    );
    for (const path of ["/team", "/team/billing"]) {
      await page.goto(path);
      await expect(page.getByText("Tallyfox (fictional)")).toBeVisible();
      await expect(switcher(page)).toHaveCount(0);
      expect(await page.content(), path).not.toMatch(/Your company|your articles/i);
    }
  });
});

// The privacy page against what really leaves the browser, in both states (Step 128).
test.describe("the privacy page says what really leaves the browser", () => {
  /** The JSON of every request that carries something of this visitor's. */
  function outgoing(page: Page) {
    const sent: Record<string, unknown>[] = [];
    const others: string[] = [];
    page.context().on("request", (request) => {
      const body = request.postData();
      if (body === null) return;
      if (new URL(request.url()).pathname === "/api/answer") sent.push(JSON.parse(body) as Record<string, unknown>);
      else others.push(`${new URL(request.url()).pathname} ${body}`);
    });
    return { sent, others };
  }
  const privacy = async (page: Page) => {
    await page.goto("/privacy");
    return page.locator("main").filter({ visible: true }).innerText();
  };

  test("switched off: the question and the last turns, and it says nothing more", async ({ page }) => {
    await enterCode(page);
    const said = await privacy(page);
    expect(said).toContain("Only what comes from the chat: the question you type");
    expect(said).toContain("Only your new question and the last 2 turns of the chat are sent to us");
    expect(said).not.toMatch(/your own|Your articles|sessionStorage/i);

    await page.goto("/demo");
    const { sent, others } = outgoing(page);
    await saved(page, answered("A16", "Set the currency on each client.", "Yes."));
    await ask(page, "Which currencies can I use?");
    await expect(chatLog(page).getByText("Yes.", { exact: true })).toBeVisible();
    await ask(page, "And can I change it later for one client?");
    await expect.poll(() => sent.length).toBe(2);
    expect(Object.keys(sent[0])).toEqual(["question"]);
    expect(Object.keys(sent[1]).sort()).toEqual(["history", "question"]);
    expect((sent[1].history as unknown[]).length).toBeLessThanOrEqual(2);
    expect(others).toEqual([]);
  });

  test("switched on: with them up to 10 picked articles, as it says, and no other article", async ({ browser }) => {
    const context = await browser.newContext({ baseURL: OWN_BASE_URL, ignoreHTTPSErrors: true });
    const page = await context.newPage();
    await enterCode(page);
    const said = await privacy(page);
    expect(said).toContain("With a question the AI answers, the few articles picked for it go with the question.");
    expect(said).toContain("up to 10 picked articles go to our server with one question, and up to 5 of them at a time");
    expect(said).toContain("Of this record, only your new question and the last 2 turns of the chat are sent to us");
    expect(said).toContain("in this browser tab only (sessionStorage)");

    await page.goto("/own");
    const { sent, others } = outgoing(page);
    await page.getByRole("button", { name: "Use an example" }).click();
    await paste(page, "# Parrots\nKeep the Quetzalcove away from the window.");
    // Adding articles sends nothing at all.
    expect(sent).toEqual([]);
    await saved(page, { outcome: "handover", reason: "ai_unsure", summary: "x" });
    await ask(page, "What are your opening hours and do you repair electric bikes?");
    await expect.poll(() => sent.length).toBe(1);
    const own = sent[0].own as { articles: { title: string }[]; first: string[]; second: string[] };
    expect(Object.keys(sent[0]).sort()).toEqual(["own", "question"]);
    expect(Object.keys(own).sort()).toEqual(["articles", "first", "second"]);
    expect(own.articles.length).toBeGreaterThan(0);
    expect(own.articles.length).toBeLessThanOrEqual(10);
    expect(own.first.length).toBeLessThanOrEqual(5);
    expect(own.second.length).toBeLessThanOrEqual(5);
    expect(JSON.stringify(sent)).not.toContain("Quetzalcove");
    expect(others).toEqual([]);
    const stored = await page.evaluate(() => ({ local: localStorage.length, tab: JSON.stringify({ ...sessionStorage }) }));
    expect(stored.local).toBe(0);
    expect(stored.tab).toContain("Quetzalcove");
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

// Step 129: the small findings of the walk.
test.describe("switched on: the small things", () => {
  test.use({ baseURL: OWN_BASE_URL });
  const chat = (page: Page) => chatLog(page).filter({ visible: true });

  test("on a phone the paste box is on the first screen, and the rest of the privacy words one press away", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openOwn(page);
    const box = await pasteBox(page).boundingBox();
    expect(box!.y + box!.height / 2, "the paste box starts on the first screen").toBeLessThan(844);
    await expect(page.getByText("our server doesn't save or log them")).toBeVisible();
    const more = page.getByText("If your browser reopens a closed tab");
    await expect(more).toBeHidden();
    await page.getByText("More about your text").click();
    await expect(more).toBeVisible();
  });

  test("an article is removed with one press, without opening it, and can be brought back", async ({ page }) => {
    await openOwn(page);
    await paste(page, SHOP);
    await list(page).getByRole("button", { name: 'Remove "Returns"' }).click();
    expect(await titlesShown(page)).toEqual(["Delivery times", "Gift wrap"]);
    await list(page).getByRole("button", { name: "Undo" }).click();
    expect(await titlesShown(page)).toEqual(["Delivery times", "Returns", "Gift wrap"]);
  });

  test("an article opened from an answer shows the quoted sentence and leads back", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openOwn(page);
    await paste(page, SHOP);
    await saved(page, DELIVERY_REPLY);
    await ask(page, "How long does delivery take?");
    const source = chat(page).getByRole("link", { name: "Delivery times" });
    await source.click();
    const article = page.locator("#own-A01");
    await expect(article.getByText("The answer quoted:")).toBeVisible();
    await expect(article.locator("blockquote")).toHaveText("We deliver in 3 days.");
    await article.getByRole("button", { name: "Back to the answer" }).click();
    await expect(source).toBeInViewport();
    await expect(source).toBeFocused();
  });

  test("a link from the chat to the bill, and clearing does not reset the day's count", async ({ page }) => {
    await openOwn(page);
    await paste(page, SHOP);
    await saved(page, DELIVERY_REPLY);
    await expect(page.getByRole("link", { name: "See what you would pay" })).toHaveCount(0);
    await ask(page, "How long does delivery take?");
    await expect(page.getByRole("link", { name: "See what you would pay" })).toHaveAttribute("href", "#bill");
    await expect(page.getByText("19 of 20 questions left today")).toBeVisible();

    await page.getByRole("button", { name: "Clear this chat" }).click();
    await page.getByRole("button", { name: "Yes, clear this chat" }).click();
    await expect(page.getByText("19 of 20 questions left today")).toBeVisible();

    await page.getByRole("button", { name: "Remove everything" }).click();
    await page.getByRole("button", { name: "Yes, remove everything" }).click();
    await expect(page.getByText("19 of 20 questions left today")).toBeVisible();
  });
});

// Step 131: what the second walk rated 3 or 4, and the broken row on a phone.
test.describe("switched on: what the second walk found", () => {
  test.use({ baseURL: OWN_BASE_URL });

  test("English only is said before anything is pasted, and German articles are told so", async ({ page }) => {
    await openOwn(page);
    await expect(page.getByText("For now your articles and your customers' questions need to be in English.")).toBeVisible();
    await expect(page.getByText("in English for now").first()).toBeVisible();
    await paste(page, "# Kollegen einladen\nUnter Team klicken Sie auf Einladen und geben die E-Mail-Adresse ein.\n\n# Tarif\nSie können den Tarif zum Ende des Monats kündigen.");
    await expect(page.getByText("This looks like German.")).toBeVisible();
  });

  test("what a month could cost, on the bill here and on the menu's, not on the demo's", async ({ page }) => {
    await openOwn(page);
    await paste(page, SHOP);
    const cost = page.getByRole("group", { name: "What a month could cost" }).filter({ visible: true });
    await expect(cost).toContainText("250 solved × €0.50 = €125.00 a month");
    await cost.getByLabel("Customer questions in a month").fill("1000");
    await cost.getByLabel("Confirmed as solved (%)").fill("30");
    await expect(cost).toContainText("300 solved × €0.50 = €150.00 a month");
    await page.getByRole("link", { name: "Billing", exact: true }).click();
    await expect(cost).toContainText("250 solved × €0.50 = €125.00 a month");
    await page.getByRole("button", { name: "The demo company" }).filter({ visible: true }).click();
    await expect(page.getByText("Tallyfox (fictional) · from this browser's demo data")).toBeVisible();
    await expect(cost).toHaveCount(0);
  });

  test("the visitor's inbox promises no reply day, and a long title stays beside its number on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openOwn(page);
    await paste(page, "# Colleagues and everyone else you would like to invite to your team\nPress Invite.");
    const row = list(page).locator("summary");
    const id = await row.getByText("A01", { exact: true }).boundingBox();
    const title = await row.locator(".font-medium").boundingBox();
    expect(title!.x, "the title does not wrap back under the number").toBeGreaterThanOrEqual(id!.x + id!.width);
    await page.getByRole("link", { name: "Team inbox", exact: true }).click();
    const main = page.locator("main").filter({ visible: true });
    await expect(main.getByText("Each handover shows why FirstLine passed it on")).toBeVisible();
    expect(await main.innerText()).not.toContain("a reply is due");
  });
});
