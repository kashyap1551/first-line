import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Browser, Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { ask, chatLog, enterCode, settled } from "./helpers";

// Step 98: the screens a support lead sees, on a computer and a phone, light and dark, for
// the usability walk (docs/step-98/walk.md).
//   WALK_SLICES=<folder outside the repo> npx playwright test -c playwright.pictures.config.ts walk
// The build and server are the E2E ones (invented access code, fake AI key). No AI is called:
// five of the seven questions are answered in the browser with a reply recorded in a committed
// eval report (the Claude Sonnet 5.5 comparison run of 15 Dec 2026), word for word; two are
// answered by the site's own code with no AI at all (a hard rule and "Did you mean"); anything
// else is stopped. The optional WALK_SLICES folder gets each tall page cut into screen-high
// pieces, for reading closely; they are not committed.

// WALK_OUT: another folder for the pictures (used to take the "after the fixes" pictures outside the repo; the
// tap-target sizes in docs/step-98/tap-targets.json are then left alone).
const DEFAULT_OUT = "docs/step-98/screens";
const OUT = process.env.WALK_OUT ?? DEFAULT_OUT;
const REPORT = "docs/step-93/compare-sonnet.json";

type Row = {
  id: string;
  outcome: string;
  reason: string | null;
  answer: string | null;
  cited_ids: string[];
  quotes: { article_id: string; quote: string }[];
};
const readJson = (file: string) => JSON.parse(readFileSync(join(process.cwd(), file), "utf8"));
const questionOf = (id: string): string => readJson("evals/cases.json").cases.find((c: { id: string }) => c.id === id).question;
const rowOf = (id: string): Row => readJson(REPORT).rows.find((r: Row) => r.id === id);

/** What /api/answer sends for a recorded case, in the real shape (lib/answer.ts AnswerResult). */
function replyOf(id: string) {
  const row = rowOf(id);
  if (row.outcome === "answered") return { outcome: "answered", answer: row.answer, cited_ids: row.cited_ids, quotes: row.quotes };
  if (row.outcome === "declined") return { outcome: "declined" };
  if (row.outcome === "handover" && row.reason === "ai_unsure") return { outcome: "handover", reason: "ai_unsure", summary: questionOf(id) };
  throw new Error(`${id}: no recorded reply that can be shown`);
}

// The support lead's session: what they type, in order. "recorded" = answered in the browser from
// the report; "code" = the site's own code answers it with no AI call (hard rules, then "Did you mean").
const SESSION = [
  { id: "C01", how: "recorded", feedback: "yes" },
  { id: "C03", how: "recorded", feedback: null },
  { id: "C14", how: "recorded", feedback: "no" },
  { id: "C37", how: "recorded", feedback: null },
  { id: "C31", how: "code", feedback: null },
  { id: "C39", how: "recorded", feedback: null },
  { id: "invoice", how: "code", feedback: null },
] as const;
const typedOf = (id: string) => (id === "invoice" ? "invoice" : questionOf(id));
/** Asked last, after the pages are photographed: the AI is busy (what /api/answer sends then). */
const BUSY_QUESTION = "Do you accept bank transfers?";

const DEVICES = [
  { name: "desktop", viewport: { width: 1440, height: 900 }, scale: 1 },
  { name: "phone", viewport: { width: 390, height: 844 }, scale: 2 },
] as const;
const SCHEMES = ["light", "dark"] as const;

async function shot(page: Page, name: string, tag: string, fullPage: boolean) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${OUT}/${name}-${tag}.jpg`, type: "jpeg", quality: 82, fullPage, animations: "disabled" });
  const slices = process.env.WALK_SLICES;
  if (!fullPage || !slices) return;
  mkdirSync(slices, { recursive: true });
  const { width, height } = page.viewportSize()!;
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let i = 0, y = 0; y < total; i++, y += height) {
    await page.screenshot({
      path: `${slices}/${name}-${tag}-${String(i + 1).padStart(2, "0")}.jpg`,
      type: "jpeg",
      quality: 82,
      fullPage: true,
      clip: { x: 0, y, width, height: Math.min(height, total - y) },
      animations: "disabled",
    });
  }
}

/** Width and height in CSS pixels of the controls a thumb has to hit (phone, light). The WCAG 2.2 minimum is 24 x 24; Apple advises 44 x 44. */
async function measureTargets(page: Page) {
  const log = chatLog(page);
  const controls: [string, Locator][] = [
    ["Yes (Did this solve it?)", log.getByRole("button", { name: "Yes, this solved it" })],
    ["No (Did this solve it?)", log.getByRole("button", { name: "No, this didn't solve it" })],
    ["Pass to the team", log.getByRole("button", { name: "Pass to the team", exact: true })],
    ["Did you mean: a title", log.getByRole("button", { name: "Invoice numbering" })],
    ["Minimise", page.getByRole("button", { name: "Minimise" })],
    ["Clear demo data", page.getByRole("button", { name: "Clear demo data" })],
    ["Send", page.getByRole("button", { name: "Send", exact: true })],
    ["Menu link: Team inbox", page.getByRole("navigation", { name: "Demo pages" }).getByRole("link", { name: "Team inbox" })],
    ["Help article title", page.locator("summary").first()],
  ];
  const rows: { control: string; width: number; height: number }[] = [];
  for (const [control, locator] of controls) {
    const box = await locator.first().boundingBox();
    if (!box) throw new Error(`${control}: not on the page`);
    rows.push({ control, width: Math.round(box.width), height: Math.round(box.height) });
  }
  if (OUT !== DEFAULT_OUT) return;
  mkdirSync("docs/step-98", { recursive: true });
  writeFileSync("docs/step-98/tap-targets.json", JSON.stringify({ viewport: "390 x 844", rows }, null, 2) + "\n");
}

async function walk(browser: Browser, device: (typeof DEVICES)[number], scheme: (typeof SCHEMES)[number]) {
  const tag = `${device.name}-${scheme}`;
  const context = await browser.newContext({ viewport: device.viewport, deviceScaleFactor: device.scale, colorScheme: scheme, reducedMotion: "reduce" });
  const page = await context.newPage();
  let reached = 0;
  await page.route("**/api/answer", async (route) => {
    const question: string = route.request().postDataJSON().question;
    if (question === BUSY_QUESTION) {
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ outcome: "unavailable", message: "Demo busy, try later" }) });
    }
    const item = SESSION.find((s) => typedOf(s.id) === question);
    if (!item) return route.abort(); // nothing else may go anywhere: no AI call can happen
    if (item.how === "code") return route.continue();
    reached++;
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(replyOf(item.id)) });
  });

  // 1. The customer view, as a lead first sees it.
  await enterCode(page, "/demo");
  // The gate's heading goes before the demo has arrived: wait for the chat's own empty-state line.
  await expect(chatLog(page).getByText("Ask anything about Tallyfox")).toBeVisible();
  await settled(page);
  await shot(page, "demo-empty", tag, false);
  await shot(page, "demo-full", tag, true);

  // 2. A short session.
  for (const item of SESSION) {
    const answered = page.waitForResponse((r) => r.url().includes("/api/answer"));
    await ask(page, typedOf(item.id));
    await answered;
    await expect(chatLog(page).getByRole("status")).toHaveCount(0);
    if (item.feedback) {
      const name = item.feedback === "yes" ? "Yes, this solved it" : "No, this didn't solve it";
      await chatLog(page).getByRole("button", { name }).last().click();
    }
  }
  await expect(chatLog(page).getByText("invoice", { exact: true }).first()).toBeVisible();
  await shot(page, "demo-chat-view", tag, false);
  if (device.name === "phone" && scheme === "light") await measureTargets(page);

  // The whole conversation at once: a tall window makes the chat as tall as its content.
  await page.setViewportSize({ width: device.viewport.width, height: 3600 });
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole("region", { name: "Tallyfox support · AI assistant" }).screenshot({
    path: `${OUT}/demo-chat-${tag}.jpg`,
    type: "jpeg",
    quality: 82,
    animations: "disabled",
  });
  await page.setViewportSize(device.viewport);

  // 3. The pages a lead reads to decide.
  await page.goto("/team/billing");
  await settled(page);
  await expect(page.getByRole("heading", { name: "The bill" })).toBeVisible();
  await shot(page, "billing", tag, true);
  // A mistyped price: what does the page say?
  await page.getByLabel("Price per resolution").fill("abc");
  await expect(page.getByText("Enter a price from 0 to 9999.99")).toBeVisible();
  await shot(page, "billing-price-error", tag, false);
  await page.goto("/insights");
  await settled(page);
  await expect(page.getByRole("heading", { name: "Top topics" })).toBeVisible();
  await shot(page, "insights", tag, true);
  await page.goto("/how-it-works");
  await settled(page);
  await shot(page, "how-it-works", tag, true);

  // The AI is busy: a customer's question when the AI service cannot answer.
  await page.goto("/demo");
  await expect(chatLog(page).getByText("invoice", { exact: true }).first()).toBeVisible();
  const answered = page.waitForResponse((r) => r.url().includes("/api/answer"));
  await ask(page, BUSY_QUESTION);
  await answered;
  await expect(chatLog(page).getByRole("status")).toHaveCount(0);
  await expect(chatLog(page).getByText(BUSY_QUESTION, { exact: true })).toBeVisible();
  await shot(page, "demo-busy-view", tag, false);

  await context.close();
  expect(reached, "the five recorded replies came from the report").toBe(5);
}

test("take the walk screens", async ({ browser }) => {
  test.setTimeout(600_000);
  mkdirSync(OUT, { recursive: true });
  for (const device of DEVICES) for (const scheme of SCHEMES) await walk(browser, device, scheme);
});
