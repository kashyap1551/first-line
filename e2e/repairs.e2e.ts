// Step 120 (night of 27 Dec): the repairs that only show in a browser. Each test names the
// finding it covers (docs/rounds/STEP-117-issues.md). Answers are made up in the browser;
// only hard-rule questions reach the real server, and no AI is ever called.
import { test as plain } from "@playwright/test";
import {
  A04_REPLY,
  ask,
  askAndWait,
  chatLog,
  countAnswerRequests,
  enterCode,
  interceptAnswer,
  questionsLeft,
  settled,
} from "./helpers";
import { E2E_ACCESS_CODE, E2E_SERVER_ENV } from "./env";
import { expect, test } from "./fixtures";

const SLOW = "Still checking. This is taking longer than usual.";
const OFFLINE = "You're offline, so nothing was sent. Your question is still in the box: send it when you're back online.";
const EXPIRED = "Your access has ended, so nothing was sent. Copy your question, reload the page and enter the code again.";
const TOO_MANY = "Too many questions are coming in at once, so this one wasn't sent. It's still in the box: try again in a minute.";
const TOO_LONG = "That's longer than 500 characters. Shorten it to send it.";
const NOT_SAVED = "Your browser isn't saving this demo. The chat, inbox and bill are lost when you close or reload the page.";

const box = (page: import("@playwright/test").Page) => page.getByLabel("Your question");

/** True when nothing makes the page wider than the window. */
const noSidewaysScroll = (page: import("@playwright/test").Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test.describe("the chat when something goes wrong", () => {
  test("34, 37: no answer: it says it is slow, then stops waiting and passes the question on", async ({ page }) => {
    await page.clock.install();
    await enterCode(page, "/demo");
    await settled(page);
    await page.route("**/api/answer", () => new Promise<void>(() => {}));
    await ask(page, "Can I pay with PayPal?");
    await expect(page.getByText("Checking the help centre…")).toBeVisible();
    await page.clock.fastForward(9_000);
    await expect(page.getByText(SLOW)).toBeVisible();
    await page.clock.fastForward(40_000);
    await expect(chatLog(page).getByText("The demo is busy right now.")).toBeVisible();
    await expect(page.getByText(SLOW)).toHaveCount(0);
    await box(page).fill("next");
    await expect(page.getByRole("button", { name: "Send", exact: true })).toBeEnabled();
  });

  // While offline the browser logs its own failed page look-ups, so this one uses the plain test too.
  plain("35: offline: nothing is sent or recorded, and the question stays in the box", async ({ page, context }) => {
    await enterCode(page, "/demo");
    await settled(page);
    // The counter shows once the page's own script runs; cutting the line before that would stop it loading.
    await expect(questionsLeft(page, 20)).toBeVisible();
    const calls = countAnswerRequests(page);
    await context.setOffline(true);
    await ask(page, "Can I pay with PayPal?");
    await expect(page.getByText(OFFLINE)).toBeVisible();
    await expect(box(page)).toHaveValue("Can I pay with PayPal?");
    await expect(questionsLeft(page, 20)).toBeVisible();
    expect(calls()).toBe(0);
    await context.setOffline(false);
    await interceptAnswer(page, A04_REPLY);
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await expect(chatLog(page).getByText(A04_REPLY.answer)).toBeVisible();
    await expect(page.getByText(OFFLINE)).toHaveCount(0);
  });

  // The browser itself logs a failed request for these two, so they use the plain test.
  for (const [status, sentence, finding] of [
    [401, EXPIRED, "40"],
    [429, TOO_MANY, "44"],
  ] as const) {
    plain(`${finding}: refused with ${status}: a sentence says what to do and the question stays`, async ({ page }) => {
      await enterCode(page, "/demo");
      await settled(page);
      await page.route("**/api/answer", (route) => route.fulfill({ status, contentType: "application/json", body: "{}" }));
      await ask(page, "Can I pay with PayPal?");
      await expect(page.getByText(sentence)).toBeVisible();
      await expect(box(page)).toHaveValue("Can I pay with PayPal?");
      await expect(questionsLeft(page, 20)).toBeVisible();
    });
  }

  test("41: over 500 characters says what to do", async ({ page }) => {
    await enterCode(page, "/demo");
    await settled(page);
    await box(page).fill("a".repeat(501));
    await expect(page.getByText(TOO_LONG)).toBeVisible();
    await box(page).fill("a".repeat(500));
    await expect(page.getByText(TOO_LONG)).toHaveCount(0);
  });

  test("38, 39: leaving with unsent text is warned about", async ({ page }) => {
    await enterCode(page, "/demo");
    await settled(page);
    const warns = () =>
      page.evaluate(() => {
        const event = new Event("beforeunload", { cancelable: true });
        window.dispatchEvent(event);
        return event.defaultPrevented;
      });
    expect(await warns()).toBe(false);
    await box(page).fill("half a question");
    expect(await warns()).toBe(true);
    await box(page).fill("");
    expect(await warns()).toBe(false);
  });

  test("42: a browser that can't save says so", async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new Error("full");
      };
    });
    await enterCode(page, "/demo");
    await settled(page);
    await expect(page.getByText(NOT_SAVED)).toBeVisible();
  });
});

test.describe("after a handover", () => {
  test.beforeEach(async ({ page }) => {
    await enterCode(page, "/demo");
    await settled(page);
    await expect(questionsLeft(page, 20)).toBeVisible();
  });

  test("4, 5, 10: a fitting first sentence, a reference, a day, and the note marked as for the demo only", async ({ page }) => {
    await askAndWait(page, "I was charged twice", 19);
    const log = chatLog(page);
    await expect(log.getByText("I'm sorry about that. This is about money, so a person checks it. I can't see your account or change a charge.")).toBeVisible();
    await expect(log.getByText(/^Reference FL-[0-9A-Z]{6} · expect a reply by \w+ \d{1,2} \w+\.$/)).toBeVisible();
    await expect(log.getByText("Demo only", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "See what the team sees" }).click();
    await expect(page).toHaveURL(/\/team$/);
    await settled(page);
    // The help page stays hidden behind the inbox (Next.js keeps it), so look at what is on screen.
    await expect(page.getByText("Charge or refund").filter({ visible: true })).toBeVisible();
    await expect(page.getByText(/^Reference FL-[0-9A-Z]{6} · expect a reply by/).filter({ visible: true })).toBeVisible();
  });

  test("2: \"HELLO??\" is answered from the record: nothing sent, nothing counted, no second ticket", async ({ page }) => {
    await askAndWait(page, "I was charged twice", 19);
    const calls = countAnswerRequests(page);
    await ask(page, "HELLO??");
    await expect(chatLog(page).getByText(/^Your message is with the Tallyfox team \(reference FL-/)).toBeVisible();
    await expect(questionsLeft(page, 19)).toBeVisible();
    expect(calls()).toBe(0);
    await page.goto("/team");
    await settled(page);
    await expect(page.getByRole("button", { name: "Open (1)" })).toBeVisible();
    // 1: and the team sees it was written.
    await expect(page.getByText("Written after this")).toBeVisible();
    await expect(page.getByText("HELLO??")).toBeVisible();
  });

  test("1, 3: the team sees what came before, and a follow-up to an urgent message stays on top", async ({ page }) => {
    await interceptAnswer(page, A04_REPLY);
    await askAndWait(page, "Can I pay with PayPal?", 19);
    await page.unroute("**/api/answer");
    await askAndWait(page, "Someone logged into my account from another country.", 18);
    await askAndWait(page, "Let me speak to a human", 17);
    await page.goto("/team");
    await settled(page);
    const cards = page.getByRole("listitem").filter({ has: page.getByRole("button", { name: "Mark done" }) });
    await expect(cards).toHaveCount(2);
    await expect(cards.first().getByText("Follows an urgent message")).toBeVisible();
    await expect(cards.last().getByText("Earlier in this chat")).toBeVisible();
    await expect(cards.last().getByText("Can I pay with PayPal?")).toBeVisible();
    await expect(cards.last().getByText(A04_REPLY.answer)).toBeVisible();
  });
});

test.describe("the bill", () => {
  test("12, 13, 14, 15: empty it says how something gets billed; then it lists every billed and unbilled chat", async ({ page }) => {
    await enterCode(page, "/team/billing");
    await settled(page);
    await expect(
      page.getByText("Nothing is billed yet. Ask a question in the customer view and choose Yes under the answer: it appears here."),
    ).toBeVisible();
    await page.goto("/demo");
    await settled(page);
    await interceptAnswer(page, A04_REPLY);
    await askAndWait(page, "Can I pay with PayPal?", 19);
    await chatLog(page).getByRole("button", { name: "Yes, this solved it" }).click();
    await page.unroute("**/api/answer");
    await askAndWait(page, "I want a refund", 18);
    await page.goto("/team/billing");
    await settled(page);
    const billed = page.getByRole("region", { name: "Billed chats (1)" });
    await expect(billed.getByText("Can I pay with PayPal?")).toBeVisible();
    await expect(billed.getByText(A04_REPLY.answer)).toBeVisible();
    const free = page.getByRole("region", { name: "Handed over, not billed (1)" });
    await expect(free.getByText("I want a refund")).toBeVisible();
    await expect(page.getByText(/^Month: \w+ \d{4}$/)).toBeVisible();
  });
});

test.describe("layout and reach", () => {
  test("11: after a long answer the question is still in view", async ({ page }) => {
    await enterCode(page, "/demo");
    await settled(page);
    await interceptAnswer(page, { ...A04_REPLY, answer: "PayPal is not accepted. ".repeat(40) });
    await askAndWait(page, "Can I pay with PayPal?", 19);
    const question = chatLog(page).getByText("Can I pay with PayPal?", { exact: true });
    await expect(question).toBeInViewport();
  });

  test("25: the chat comes before the articles for the keyboard and a screen reader, and stays on the right on a computer", async ({ page }) => {
    await enterCode(page, "/demo");
    await settled(page);
    // Both have to be on the page before their order can be read.
    await expect(page.locator('section[aria-label^="Tallyfox support"]')).toBeVisible();
    await expect(page.locator("main details").first()).toBeVisible();
    const chatFirst = await page.evaluate(() => {
      const chat = document.querySelector('section[aria-label^="Tallyfox support"]')!;
      const article = document.querySelector("main details")!;
      return Boolean(chat.compareDocumentPosition(article) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    expect(chatFirst).toBe(true);
    const chat = (await page.getByRole("region", { name: "Tallyfox support · AI assistant" }).boundingBox())!;
    const help = (await page.getByRole("main").boundingBox())!;
    expect(chat.x).toBeGreaterThan(help.x + help.width - 1);
  });

  test("28, 36: no sideways scroll on a phone, with a very long word or text at 200%", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await enterCode(page, "/demo");
    await settled(page);
    await interceptAnswer(page, A04_REPLY);
    await askAndWait(page, `refund? ${"a".repeat(200)}`, 19);
    expect(await noSidewaysScroll(page)).toBe(true);
    for (const path of ["/demo", "/team", "/team/billing", "/insights", "/privacy", "/how-it-works"]) {
      await page.goto(path);
      await settled(page);
      await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
      expect(await noSidewaysScroll(page), path).toBe(true);
    }
  });

  test("29: things to press are large enough on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await enterCode(page, "/demo");
    await settled(page);
    await interceptAnswer(page, A04_REPLY);
    await askAndWait(page, "Can I pay with PayPal?", 19);
    const height = async (locator: import("@playwright/test").Locator) => (await locator.boundingBox())!.height;
    for (const name of ["Send", "Yes, this solved it", "No, this didn't solve it"]) {
      expect(await height(page.getByRole("button", { name, exact: true })), name).toBeGreaterThanOrEqual(44);
    }
    expect(await height(page.getByRole("button", { name: "Clear this chat" }))).toBeGreaterThanOrEqual(24);
    expect(await height(page.getByRole("button", { name: "Minimise" }))).toBeGreaterThanOrEqual(24);
    expect(await height(chatLog(page).getByRole("link", { name: "Payment methods for your Tallyfox subscription" }))).toBeGreaterThanOrEqual(24);
    await chatLog(page).getByRole("button", { name: "No, this didn't solve it" }).click();
    await page.goto("/team");
    await settled(page);
    expect(await height(page.getByRole("button", { name: "Mark done" }))).toBeGreaterThanOrEqual(44);
    await page.goto("/insights");
    await settled(page);
    for (const summary of await page.locator("summary:visible").all()) expect(await height(summary)).toBeGreaterThanOrEqual(24);
  });

  test("26, 27: the bill and the chat don't jump while they load", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "layout shifts are only reported by Chromium");
    await page.addInitScript(() => {
      const w = window as unknown as { shift: number };
      w.shift = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
          if (!entry.hadRecentInput) w.shift += entry.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    // With a history to load: an empty record moves nothing and would hide a jump (Step 122).
    await page.addInitScript(() => {
      const at = new Date().toISOString();
      const long = "You can change the number of your next invoice in the settings, and add a logo to every invoice you send. ".repeat(2);
      const record = ["a", "b", "c", "d"].flatMap((id) => [
        { id: `${id}1`, at, question: `How do I send invoice ${id}?`, outcome: "answered", answer: long, cited_ids: [], quotes: [], feedback: null },
        { id: `${id}2`, at, question: `I was charged twice for ${id}`, outcome: "handover", reason: "billing_dispute", summary: long, feedback: null },
      ]);
      window.localStorage.setItem("firstline:v1:events", JSON.stringify(record));
    });
    await enterCode(page, "/team/billing");
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      for (const path of ["/team/billing", "/demo", "/team"]) {
        await page.goto(path);
        await settled(page);
        await page.waitForTimeout(500);
        const shift = await page.evaluate(() => (window as unknown as { shift: number }).shift);
        expect(shift, `${path} at ${width}`).toBeLessThanOrEqual(0.1);
      }
    }
  });
});

test.describe("sharing", () => {
  test("30, 31: a picture for a shared link and our own icon, both reachable without the code", async ({ page, request }) => {
    await page.goto("/");
    const image = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(image).toBeTruthy();
    const picture = await request.get(new URL(image!).pathname);
    expect(picture.status()).toBe(200);
    expect(picture.headers()["content-type"]).toBe("image/png");
    const icon = await page.locator('link[rel="icon"]').first().getAttribute("href");
    expect(icon).toContain("icon.svg");
    const mark = await request.get(icon!);
    expect(mark.status()).toBe(200);
    expect(mark.headers()["content-type"]).toContain("image/svg+xml");
    expect(await page.locator('link[rel="icon"][href*="favicon.ico"]').count()).toBe(0);
  });
});

test.describe("security", () => {
  test("no key and no access code is in any file the browser gets", async ({ page }) => {
    const files: Promise<string>[] = [];
    page.on("response", (response) => {
      const type = response.headers()["content-type"] ?? "";
      if (/javascript|css|html|x-component/.test(type)) files.push(response.text().catch(() => ""));
    });
    await enterCode(page, "/demo");
    for (const path of ["/", "/demo", "/team", "/team/billing", "/insights", "/how-it-works", "/privacy", "/impressum"]) {
      await page.goto(path);
      await settled(page);
    }
    const texts = await Promise.all(files);
    expect(texts.length).toBeGreaterThan(20);
    for (const secret of [E2E_ACCESS_CODE, E2E_SERVER_ENV.GROQ_API_KEY, "GROQ_API_KEY", "ANTHROPIC_API_KEY", "DEMO_ACCESS_CODE="]) {
      expect(texts.filter((text) => text.includes(secret)).length, secret).toBe(0);
    }
  });

  test("typed tags are shown as text, in the chat, the inbox and the bill", async ({ page }) => {
    await enterCode(page, "/demo");
    await settled(page);
    const typed = 'I want a refund <img src="x" onerror="document.title=1"><b>now</b>';
    await askAndWait(page, typed, 19);
    for (const path of ["/demo", "/team", "/team/billing"]) {
      await page.goto(path);
      await settled(page);
      await expect(page.getByText(typed).first()).toBeVisible();
      await expect(page.locator('img[src="x"], main b')).toHaveCount(0);
    }
  });
});
