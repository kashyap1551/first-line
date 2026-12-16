import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { matchRule } from "../lib/rules";
import { expect, test } from "./fixtures";
import { ask, chatLog, enterCode, settled } from "./helpers";
import { recorded } from "./recorded-replies";

// The picture-taking run (Step 87). `npm run pictures`.
// It drives the real site, built locally, with the E2E setup (invented access code,
// fake AI key). The AI is replaced in the browser by replies recorded in a committed
// eval report, word for word (e2e/recorded-replies.ts). A question that matches a hard
// rule is answered by the site's own code, which never calls an AI. Any other question
// stops the run: no AI call can happen here.
//
//   PICTURES_OUT      the folder for the look pictures (default docs/pictures/look/after)
//   PICTURES_PREVIEW  "1": also write the three preview pictures to public/preview/ and docs/pictures/
//
// Pictures are saved as JPEG (Playwright makes them directly; no other tool is needed).

const OUT = process.env.PICTURES_OUT ?? "docs/pictures/look/after";
const PREVIEW = process.env.PICTURES_PREVIEW === "1";
const MAX_PREVIEW_BYTES = 150_000;

const save = async (page: Page, dir: string, name: string, options: { fullPage?: boolean } = {}) => {
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, `${name}.jpg`),
    await page.screenshot({ type: "jpeg", quality: 82, fullPage: options.fullPage ?? false, animations: "disabled" }),
  );
};

/** A preview picture: JPEG, each under 150 KB; the quality goes down until it fits. */
const savePreview = async (page: Page, name: string) => {
  let jpeg: Buffer = Buffer.alloc(0);
  for (let quality = 88; quality >= 40; quality -= 6) {
    jpeg = await page.screenshot({ type: "jpeg", quality, animations: "disabled" });
    if (jpeg.length < MAX_PREVIEW_BYTES) break;
  }
  expect(jpeg.length, `${name} is under 150 KB`).toBeLessThan(MAX_PREVIEW_BYTES);
  for (const dir of ["public/preview", "docs/pictures"]) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${name}.jpg`), jpeg);
  }
};

test("take the pictures", async ({ browser }) => {
  test.setTimeout(240_000);
  const SIZE = { width: 1280, height: 800 };
  const PHONE = { width: 390, height: 844 };
  // Reduced motion: the hero card shows its final state at once, so a picture never catches it half-way.
  const context = await browser.newContext({ viewport: SIZE, colorScheme: "light", reducedMotion: "reduce" });
  const page = await context.newPage();

  // The fake AI: recorded replies only. Hard-rule questions go to the site's own code.
  const known = new Map(["C10", "C20", "C28", "C84", "C85", "C88"].map((id) => [recorded(id).question, recorded(id)]));
  let fromRecord = 0;
  let fromRule = 0;
  const unknown: string[] = [];
  await page.route("**/api/answer", async (route) => {
    const question: string = route.request().postDataJSON().question;
    const hit = known.get(question);
    if (hit) {
      fromRecord++;
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(hit.reply) });
    } else if (matchRule(question)) {
      fromRule++; // handled by the site's code before any AI step
      await route.continue();
    } else {
      unknown.push("a question with no recorded reply");
      await route.abort();
    }
  });

  await enterCode(page, "/");
  await save(page, OUT, "home-1280x800");
  await page.setViewportSize(PHONE);
  await save(page, OUT, "home-390x844");
  await page.setViewportSize(SIZE);

  const SCHEMES = ["light", "dark"] as const;
  const bothSchemes = async (name: string, options: { fullPage?: boolean } = {}) => {
    for (const scheme of SCHEMES) {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await save(page, OUT, `${name}-${scheme}`, options);
    }
  };
  const asking = async (id: string, leftAfter: number) => {
    await ask(page, recorded(id).question);
    await expect(page.getByText(`${leftAfter} of 20 demo questions left today`)).toBeVisible();
  };

  // 1. The demo: C10 answered, the customer clicks Yes (resolved).
  await page.goto("/demo");
  await settled(page);
  await asking("C10", 19);
  await chatLog(page).getByRole("button", { name: "Yes, this solved it" }).click();
  await expect(chatLog(page).getByRole("button", { name: "Yes, this solved it" })).toHaveCount(0);
  await bothSchemes("demo");
  if (PREVIEW) {
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await savePreview(page, "preview-demo");
  }
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });

  // 2. Two more confirmed (C20, C28); C88 left unconfirmed; C84 answered, then No; C85 handed over by the AI; C29 by a hard rule.
  for (const [id, left] of [["C20", 18], ["C28", 17]] as const) {
    await asking(id, left);
    await chatLog(page).getByRole("button", { name: "Yes, this solved it" }).last().click();
  }
  await asking("C88", 16);
  await asking("C84", 15);
  await chatLog(page).getByRole("button", { name: "No, this didn't solve it" }).last().click();
  await expect(chatLog(page).getByText("You clicked No, so this went to a person and won't be billed.")).toBeVisible();
  await asking("C85", 14);
  await ask(page, "I was charged twice this month, please refund me");
  await expect(page.getByText("13 of 20 demo questions left today")).toBeVisible();

  // 3. The team inbox.
  await page.goto("/team");
  await settled(page);
  await bothSchemes("team");
  if (PREVIEW) {
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await savePreview(page, "preview-team");
  }

  // 4. Billing: the same month billed two ways.
  await page.goto("/team/billing");
  await settled(page);
  await bothSchemes("billing", { fullPage: true });
  if (PREVIEW) {
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    // "The bill" at the top of the picture: the price, the two bills side by side, then the unverified chats.
    await page.getByRole("heading", { name: "The bill" }).evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 70));
    await savePreview(page, "preview-billing");
  }

  // 5. How it works.
  await page.goto("/how-it-works");
  await bothSchemes("how-it-works");

  // The access page, as a visitor without the code sees it, whole page. It shows the three preview pictures,
  // so they must already be in the built site: the first run after they are made takes these before they
  // are served (run `npm run pictures` twice then; see docs/runs/step-87-report.md).
  const visitor = await browser.newContext({ viewport: SIZE, colorScheme: "light", reducedMotion: "reduce" });
  const gate = await visitor.newPage();
  await gate.goto("/access");
  await expect(gate.getByRole("heading", { name: "FirstLine: private demo" })).toBeVisible();
  for (const image of await gate.locator("#screens img").all()) {
    await image.scrollIntoViewIfNeeded(); // they load lazily, and sit under the front door (Step 110)
    await expect(image, "a preview picture is loaded").toHaveJSProperty("complete", true);
    expect(await image.evaluate((el: HTMLImageElement) => el.naturalWidth), "a preview picture is loaded").toBeGreaterThan(0);
  }
  await gate.evaluate(() => window.scrollTo(0, 0));
  await save(gate, OUT, "access-1280x800", { fullPage: true });
  await gate.setViewportSize(PHONE);
  await save(gate, OUT, "access-390x844", { fullPage: true });
  await visitor.close();

  expect(unknown, "every question had a recorded reply or a hard rule").toEqual([]);
  expect(fromRecord, "answers that came from the report").toBe(6);
  expect(fromRule, "questions handled by a hard rule, with no AI").toBe(1);
  await context.close();
});
