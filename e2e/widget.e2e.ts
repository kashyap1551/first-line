import {
  A04_QUOTE,
  A04_REPLY,
  A06_QUOTE,
  A06_REPLY,
  HANDOVER_TEXT,
  ask,
  askAndWait,
  billCards,
  billingTile,
  chatLog,
  countAnswerRequests,
  enterCode,
  interceptAnswer,
  questionsLeft,
  scrollAtRest,
  settled,
} from "./helpers";
import { expect, test } from "./fixtures";

// The chat widget on /demo, step by step (Step 42). Each test starts in a fresh
// browser and enters the code on /demo. Answered replies are intercepted in the
// browser; only hard-rule questions reach the real server (they never reach the AI).

const SAID_NO_TEXT = `Sorry about that. ${HANDOVER_TEXT}`;
// Step 80 wording: off-topic approved 7 Dec; busy and urgent approved 8 Dec (Step 80b).
const OFF_TOPIC_TEXT = "I can only help with questions about Tallyfox. Want me to pass this to the team?";
const BUSY_TEXT = "The demo is busy right now.";
const PAUSED_TEXT = "The demo is paused right now.";
const URGENT_SECURITY_TEXT = "This looks urgent, so the team will see it first. While you wait, secure your account:";
const URGENT_ACCESS_TEXT =
  "This looks urgent, so the team will see it first. They will help you get back into your account.";
const A21_STEPS = [
  'If you forgot your password, click "Forgot password" on the sign-in page.',
  "To turn on two-factor authentication, go to Settings → Security and connect an authenticator app.",
];
const SAID_NO_NOTE = "You clicked No, so this went to a person and won't be billed.";

test.beforeEach(async ({ page }) => {
  await enterCode(page, "/demo");
  await settled(page);
  await expect(questionsLeft(page, 20)).toBeVisible();
});

test("a customer clicks No on an answer, and the team sees the rejected answer and marks it done", async ({ page }) => {
  await interceptAnswer(page, A06_REPLY);
  await askAndWait(page, "I want to stop my subscription", 19);
  await chatLog(page).getByRole("button", { name: "No, this didn't solve it" }).click();

  await expect(chatLog(page).getByText(SAID_NO_TEXT)).toBeVisible();
  await expect(chatLog(page).getByText(SAID_NO_NOTE)).toBeVisible();
  await expect(chatLog(page).getByText(A06_REPLY.answer)).toBeVisible();
  await expect(chatLog(page).locator("blockquote")).toHaveText(A06_QUOTE);
  await expect(chatLog(page).getByRole("button", { name: "Yes, this solved it" })).toHaveCount(0);
  await expect(chatLog(page).getByRole("button", { name: "No, this didn't solve it" })).toHaveCount(0);

  await page.goto("/team");
  await settled(page);
  await expect(page.getByRole("button", { name: "Open (1)" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Done (0)" })).toBeVisible();
  const cards = page.locator("main li");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Customer clicked No on this answer");
  await expect(cards.first()).toContainText("FirstLine's answer (the customer clicked No)");
  await expect(cards.first()).toContainText(A06_REPLY.answer);
  await expect(cards.first().locator("blockquote")).toHaveText(A06_QUOTE);

  await cards.first().getByRole("button", { name: "Mark done" }).click();
  await expect(page.getByRole("button", { name: "Open (0)" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Done (1)" })).toBeVisible();
  await expect(page.getByText("No open handovers.")).toBeVisible();
  await page.getByRole("button", { name: "Done (1)" }).click();
  await expect(page.locator("main li").first().getByText("Done", { exact: true })).toBeVisible();

  await page.reload();
  await settled(page);
  await expect(page.getByRole("button", { name: "Done (1)" })).toBeVisible();
});

test("a customer asks for a person and gets one, without the AI", async ({ page }) => {
  const reply = page.waitForResponse("**/api/answer");
  await ask(page, "Can I talk to a real person?");
  expect(await (await reply).json()).toEqual({
    outcome: "handover",
    reason: "asked_for_human",
    summary: "Can I talk to a real person?",
  });
  await expect(chatLog(page).getByText(HANDOVER_TEXT)).toBeVisible();
  await expect(chatLog(page).getByText("Hard rule: you asked for a person, so you get one (no AI used).")).toBeVisible();
});

test("a customer uses Shift+Enter for a new line and Enter to send", async ({ page }) => {
  const requests = countAnswerRequests(page);
  const box = page.getByLabel("Your question");
  await box.click();
  await box.pressSequentially("First line");
  await box.press("Shift+Enter");
  await box.pressSequentially("second line");
  await expect(box).toHaveValue("First line\nsecond line");
  expect(requests()).toBe(0);

  await interceptAnswer(page, A04_REPLY);
  await box.press("Enter");
  await expect(questionsLeft(page, 19)).toBeVisible();
  expect(requests()).toBe(1);
  const bubble = chatLog(page).getByText(/^First line/);
  expect(await bubble.evaluate((el) => el.textContent)).toBe("First line\nsecond line");
});

test("a customer pastes 501 characters and can't send until it is 500", async ({ page }) => {
  const requests = countAnswerRequests(page);
  const box = page.getByLabel("Your question");
  const send = page.getByRole("button", { name: "Send" });

  await box.fill("a".repeat(501));
  await expect(page.getByText("501/500", { exact: true })).toBeVisible();
  await expect(send).toBeDisabled();
  await box.press("Enter");
  expect(requests()).toBe(0);

  await box.press("Backspace");
  await expect(page.getByText("500/500", { exact: true })).toBeVisible();
  await expect(send).toBeEnabled();

  await box.fill("   ");
  await expect(send).toBeDisabled();
  expect(requests()).toBe(0);
});

test("a customer reaches the daily limit of 20, and Clear this chat resets it", async ({ page }) => {
  // "I want a refund" is a hard rule: the real server answers at once, without the AI.
  for (let left = 19; left >= 0; left--) await askAndWait(page, "I want a refund", left);

  await expect(questionsLeft(page, 0)).toBeVisible();
  await expect(page.getByLabel("Your question")).toBeDisabled();
  await expect(page.getByRole("button", { name: "Send" })).toBeDisabled();
  await expect(page.getByText("You've reached today's limit of 20 demo questions. Come back tomorrow.")).toBeVisible();
  await expect(
    page.getByText("Daily demo limit: 20 questions per browser per day, counted in this browser (no AI used)."),
  ).toBeVisible();

  await page.getByRole("button", { name: "Clear this chat" }).click();
  await page.getByRole("button", { name: "Yes, clear this chat" }).click();
  await expect(questionsLeft(page, 20)).toBeVisible();
  await expect(page.getByLabel("Your question")).toBeEnabled();
});

test("a customer reloads the page, and the conversation, the counter and their Yes are still there", async ({ page }) => {
  await interceptAnswer(page, A04_REPLY);
  await askAndWait(page, "Can I pay with PayPal?", 19);
  await chatLog(page).getByRole("button", { name: "Yes, this solved it" }).click();
  await expect(chatLog(page).getByText("Great, glad that helped.")).toBeVisible();

  await page.reload();
  await settled(page);
  await expect(chatLog(page).getByText("Can I pay with PayPal?", { exact: true })).toBeVisible();
  await expect(chatLog(page).getByText(A04_REPLY.answer)).toBeVisible();
  await expect(chatLog(page).locator("blockquote")).toHaveText(A04_QUOTE);
  await expect(chatLog(page).getByText("Great, glad that helped.")).toBeVisible();
  await expect(chatLog(page).getByRole("button", { name: "Yes, this solved it" })).toHaveCount(0);
  await expect(chatLog(page).getByRole("button", { name: "No, this didn't solve it" })).toHaveCount(0);
  await expect(questionsLeft(page, 19)).toBeVisible();
});

test("a customer clicks Clear this chat, then Cancel, and nothing is lost", async ({ page }) => {
  await interceptAnswer(page, A04_REPLY);
  await askAndWait(page, "Can I pay with PayPal?", 19);
  await page.getByRole("button", { name: "Clear this chat" }).click();
  await expect(page.getByText("Are you sure?")).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(chatLog(page).getByText("Can I pay with PayPal?", { exact: true })).toBeVisible();
  await expect(chatLog(page).getByText(A04_REPLY.answer)).toBeVisible();
  await expect(questionsLeft(page, 19)).toBeVisible();
});

test("a customer minimises the chat and opens it again", async ({ page }) => {
  await page.getByRole("button", { name: "Minimise" }).click();
  await expect(page.getByLabel("Your question")).toBeHidden();
  await expect(page.getByRole("button", { name: "Open chat" })).toBeVisible();
  await page.getByRole("button", { name: "Open chat" }).click();
  await expect(page.getByLabel("Your question")).toBeVisible();
});

test("a customer asks in one tab, and a second tab shows it too", async ({ page, context }) => {
  const tab2 = await context.newPage();
  await tab2.goto("/demo");
  await settled(tab2);
  await expect(questionsLeft(tab2, 20)).toBeVisible();

  await interceptAnswer(page, A04_REPLY);
  await askAndWait(page, "Can I pay with PayPal?", 19);

  // No reload in tab 2.
  await expect(chatLog(tab2).getByText("Can I pay with PayPal?", { exact: true })).toBeVisible();
  await expect(questionsLeft(tab2, 19)).toBeVisible();
});

test("a keyboard user reaches a long conversation and scrolls it with the keyboard", async ({ page }) => {
  // "I want a refund" is a hard rule: the real server answers at once, without the AI.
  for (let left = 19; left >= 12; left--) await askAndWait(page, "I want a refund", left);
  const conversation = chatLog(page);
  const size = () =>
    conversation.evaluate((el) => ({ top: el.scrollTop, height: el.scrollHeight, visible: el.clientHeight }));
  const before = await size();
  expect(before.height, "the conversation really scrolls").toBeGreaterThan(before.visible);

  // From the text box, Shift+Tab goes back to the conversation, with a visible outline.
  await page.getByLabel("Your question").click();
  await page.keyboard.press("Shift+Tab");
  await expect(conversation).toBeFocused();
  expect(await conversation.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");

  // Home goes to the top, End back to the bottom.
  await page.keyboard.press("Home");
  await expect.poll(async () => (await size()).top).toBe(0);
  // Chromium scrolls with a short animation, and reads as "at the top" just before the animation
  // ends. A key pressed in that moment does nothing (Step 104: 50 of 100 presses), so wait until
  // the conversation is still.
  await scrollAtRest(conversation);
  await page.keyboard.press("End");
  await expect
    .poll(async () => {
      const now = await size();
      return now.height - now.visible - now.top;
    }, { message: "the conversation is scrolled to the bottom" })
    .toBeLessThanOrEqual(1);

  // A mouse click focuses it without the outline.
  await page.getByLabel("Your question").click();
  await conversation.click();
  await expect(conversation).toBeFocused();
  expect(await conversation.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("none");
});

test("a customer asks something off-topic, clicks Pass to the team, and the team gets a ticket that isn't billed", async ({ page }) => {
  const question = "What's the capital of Australia?";
  await interceptAnswer(page, { outcome: "declined" });
  await askAndWait(page, question, 19);
  await expect(chatLog(page).getByText(OFF_TOPIC_TEXT)).toBeVisible();
  await expect(chatLog(page).getByText(HANDOVER_TEXT)).toHaveCount(0);

  await chatLog(page).getByRole("button", { name: "Pass to the team" }).click();
  await expect(chatLog(page).getByText(HANDOVER_TEXT)).toBeVisible();
  await expect(chatLog(page).getByRole("button", { name: "Pass to the team" })).toHaveCount(0);

  await page.reload();
  await settled(page);
  await expect(chatLog(page).getByText(HANDOVER_TEXT)).toBeVisible();
  await expect(chatLog(page).getByRole("button", { name: "Pass to the team" })).toHaveCount(0);

  await page.goto("/team");
  await settled(page);
  await expect(page.getByRole("button", { name: "Open (1)" })).toBeVisible();
  const card = page.locator("main li").first();
  await expect(card).toContainText("Off-topic: customer asked to pass it on");
  await expect(card).toContainText(question);

  await page.goto("/team/billing");
  await settled(page);
  await expect(billingTile(page, "Handed over")).toHaveText("1");
  await expect(billingTile(page, "Off-topic")).toHaveText("0");
  await expect(billCards(page).nth(1)).toContainText("€0.00");
});

// Step 81b: after the off-topic offer, typing yes is the same as clicking the button.
test("a customer types yes please to the off-topic offer, and the team gets the ticket", async ({ page }) => {
  const question = "What's the capital of Australia?";
  const requests = countAnswerRequests(page);
  const fake = await interceptAnswer(page, { outcome: "declined" });
  await askAndWait(page, question, 19);

  // Still intercepted, so a mistake here can't reach the AI.
  await ask(page, "yes please");
  await expect(chatLog(page).getByText(HANDOVER_TEXT)).toBeVisible();
  await expect(chatLog(page).getByText("yes please", { exact: true })).toBeVisible();
  await expect(
    chatLog(page).getByText("You asked to pass this to the team, so this went to a person and won't be billed."),
  ).toBeVisible();
  await expect(chatLog(page).getByRole("button", { name: "Pass to the team" })).toHaveCount(0);
  // Not a new question: nothing was sent and nothing was counted.
  expect(requests()).toBe(1);
  await expect(questionsLeft(page, 19)).toBeVisible();

  // The offer is gone, so "ok" is small talk again (the real server, no AI).
  await fake.stop();
  await askAndWait(page, "ok", 19);
  await expect(chatLog(page).getByText("Great. Anything else I can help with?")).toBeVisible();
  expect(requests()).toBe(2);

  await page.reload();
  await settled(page);
  await expect(chatLog(page).getByText("yes please", { exact: true })).toBeVisible();

  await page.goto("/team");
  await settled(page);
  await expect(page.getByRole("button", { name: "Open (1)" })).toBeVisible();
  await expect(page.locator("main li").first()).toContainText("Off-topic: customer asked to pass it on");
  await expect(page.locator("main li").first()).toContainText(question);
});

test("a customer gets a busy reply, and the team gets a ticket that isn't billed", async ({ page }) => {
  const fake = await interceptAnswer(page, { outcome: "unavailable", message: "Demo busy, try later" });
  await askAndWait(page, "Can I pay with PayPal?", 19);
  await fake.stop();
  await expect(chatLog(page).getByText(BUSY_TEXT, { exact: true })).toBeVisible();
  await expect(chatLog(page).getByText(HANDOVER_TEXT)).toBeVisible();

  // The network fails before any reply: the same ticket.
  await page.evaluate(() => {
    window.fetch = () => Promise.reject(new TypeError("offline"));
  });
  await askAndWait(page, "Can a client accept an estimate online?", 18);
  await expect(chatLog(page).getByText(BUSY_TEXT, { exact: true })).toHaveCount(2);

  await page.goto("/team");
  await settled(page);
  await expect(page.getByRole("button", { name: "Open (2)" })).toBeVisible();
  await expect(page.locator("main li").nth(0)).toContainText("Can a client accept an estimate online?");
  await expect(page.locator("main li").nth(1)).toContainText("Can I pay with PayPal?");
  await expect(page.locator("main li").getByText("AI was busy or unreachable")).toHaveCount(2);

  await page.goto("/team/billing");
  await settled(page);
  await expect(billingTile(page, "Handed over")).toHaveText("2");
  await expect(billingTile(page, "Not counted")).toHaveText("0");
  await expect(billCards(page).nth(1)).toContainText("€0.00");
});

test("the AI is switched off, and the team still gets a ticket that isn't billed", async ({ page }) => {
  await interceptAnswer(page, { outcome: "paused", message: "Demo paused" });
  await askAndWait(page, "Can I pay with PayPal?", 19);
  await expect(chatLog(page).getByText(PAUSED_TEXT, { exact: true })).toBeVisible();
  await expect(chatLog(page).getByText(HANDOVER_TEXT)).toBeVisible();
  await expect(
    chatLog(page).getByText("The AI is switched off right now, so this went to a person. Nothing billed."),
  ).toBeVisible();

  await page.goto("/team");
  await settled(page);
  await expect(page.getByRole("button", { name: "Open (1)" })).toBeVisible();
  await expect(page.locator("main li").first()).toContainText("AI is switched off");
  await expect(page.locator("main li").first()).toContainText("Can I pay with PayPal?");

  await page.goto("/team/billing");
  await settled(page);
  await expect(billingTile(page, "Handed over")).toHaveText("1");
  await expect(billingTile(page, "Not counted")).toHaveText("0");
  await expect(page.getByText("Invalid input", { exact: true })).toBeVisible();
  await expect(billCards(page).nth(1)).toContainText("€0.00");
});

test("urgent handovers show what to do, and sit on top of the team inbox with an Urgent label", async ({ page }) => {
  // Three hard rules: the real server, no AI. The newest one is not urgent.
  await askAndWait(page, "I lost my authenticator app", 19);
  await expect(chatLog(page).getByText(URGENT_ACCESS_TEXT)).toBeVisible();
  await expect(chatLog(page).getByRole("listitem")).toHaveCount(0);

  await askAndWait(page, "I think someone hacked my account", 18);
  await expect(chatLog(page).getByText(URGENT_SECURITY_TEXT)).toBeVisible();
  await expect(chatLog(page).getByRole("listitem")).toHaveText(A21_STEPS);

  await askAndWait(page, "I want a refund", 17);
  // The team line under all three.
  await expect(chatLog(page).getByText(HANDOVER_TEXT)).toHaveCount(3);

  // A controlled clock, so the waiting time can move on.
  await page.clock.install();
  await page.goto("/team");
  await settled(page);
  const cards = page.locator("main li");
  await expect(cards).toHaveCount(3);
  await expect(cards.nth(0)).toContainText("I think someone hacked my account");
  await expect(cards.nth(1)).toContainText("I lost my authenticator app");
  await expect(cards.nth(2)).toContainText("I want a refund");
  await expect(cards.nth(0).getByText("Urgent", { exact: true })).toBeVisible();
  await expect(cards.nth(1).getByText("Urgent", { exact: true })).toBeVisible();
  await expect(cards.nth(2).getByText("Urgent", { exact: true })).toHaveCount(0);
  await expect(cards.nth(0)).toContainText(/Waiting [01] min/);

  // The inbox keeps counting while it is left open.
  await page.clock.fastForward("05:00");
  await expect(cards.nth(0)).toContainText(/Waiting [56] min/);
  await page.clock.fastForward("02:00:00");
  await expect(cards.nth(2)).toContainText("Waiting 2 h");
});

test("a customer says Hi and gets the greeting from code: nothing for the team, nothing counted", async ({ page }) => {
  const greeting = "I'm here to help with Tallyfox. What would you like to know?";
  const reply = page.waitForResponse("**/api/answer");
  await ask(page, "Hi");
  expect(await (await reply).json()).toEqual({ outcome: "smalltalk", message: greeting });
  await expect(chatLog(page).getByText(greeting)).toBeVisible();
  await expect(chatLog(page).getByText(HANDOVER_TEXT)).toHaveCount(0);
  await expect(chatLog(page).getByRole("button")).toHaveCount(0);
  await expect(questionsLeft(page, 20)).toBeVisible();

  await page.reload();
  await settled(page);
  await expect(chatLog(page).getByText(greeting)).toBeVisible();
  await expect(questionsLeft(page, 20)).toBeVisible();

  await page.goto("/team");
  await settled(page);
  await expect(page.getByText(/^No handovers yet\./)).toBeVisible();

  await page.goto("/team/billing");
  await settled(page);
  for (const tile of ["Resolved (billed)", "Waiting for a Yes or No", "Handed over", "Off-topic", "Not counted"]) {
    await expect(billingTile(page, tile)).toHaveText("0");
  }
});

// Step 95 (15 Dec): "can you wait for some time" was found on the live site, judged off-topic by the AI, and offered "Pass to the team".
test("a customer asks the bot to wait: a friendly reply from code, no offer to pass it on, nothing for the team, nothing counted", async ({ page }) => {
  const reply = page.waitForResponse("**/api/answer");
  await ask(page, "can you wait for some time");
  const waiting = "Sure, take your time. Ask whenever you're ready.";
  expect(await (await reply).json()).toEqual({ outcome: "smalltalk", message: waiting });
  await expect(chatLog(page).getByText(waiting)).toBeVisible();
  await expect(chatLog(page).getByRole("button")).toHaveCount(0);
  await expect(chatLog(page).getByText(HANDOVER_TEXT)).toHaveCount(0);
  await expect(questionsLeft(page, 20)).toBeVisible();

  await page.goto("/team");
  await settled(page);
  await expect(page.getByText(/^No handovers yet\./)).toBeVisible();
});

// Step 83: "Did you mean" and half answers (wording approved 8 Dec).
const DID_YOU_MEAN = "Did you mean one of these?";
const SAY_MORE = "Could you say a bit more about what you need? Or I can pass this to the team.";
const REST =
  "I couldn't find an answer to the rest of your question in the help centre. Want me to pass it to the team?";
const ASKED_NOTE = "You asked to pass this to the team, so this went to a person and won't be billed.";
const HALF_REPLY = { ...A06_REPLY, offer_person: true as const, unanswered: "Whether there is a student discount." };

test("a customer types one word, picks a title from Did you mean, and only that question is counted", async ({ page }) => {
  const sent: unknown[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/answer") sent.push(request.postDataJSON());
  });
  await ask(page, "invoices"); // the real server: code only, no AI
  await expect(chatLog(page).getByText(DID_YOU_MEAN)).toBeVisible();
  await expect(chatLog(page).getByRole("button")).toHaveText([
    "Create and send an invoice",
    "Invoice numbering",
    "Edit, void or delete an invoice",
    "None of these: pass to the team",
  ]);
  await expect(questionsLeft(page, 20)).toBeVisible();

  // "Invoice numbering" is 2 words: without the picked-title mark it would loop back.
  const fake = await interceptAnswer(page, {
    outcome: "answered",
    answer: "Invoices are numbered automatically.",
    cited_ids: ["A08"],
    quotes: [{ article_id: "A08", quote: "Tallyfox numbers invoices automatically in order." }],
  });
  await chatLog(page).getByRole("button", { name: "Invoice numbering" }).click();
  await expect(chatLog(page).getByText("Invoices are numbered automatically.")).toBeVisible();
  await expect(questionsLeft(page, 19)).toBeVisible();
  // Step 84: the second request carries the turn before it.
  const clarifyTurn = {
    question: "invoices",
    reply: `${DID_YOU_MEAN}\nCreate and send an invoice\nInvoice numbering\nEdit, void or delete an invoice`,
    answered: false,
  };
  expect(sent).toEqual([{ question: "invoices" }, { question: "Invoice numbering", from_title: true, history: [clarifyTurn] }]);
  await fake.stop();
});

test("a customer picks None of these, and the team gets a ticket that is not billed or counted", async ({ page }) => {
  await ask(page, "invoices");
  await chatLog(page).getByRole("button", { name: "None of these: pass to the team" }).click();
  await expect(chatLog(page).getByText(HANDOVER_TEXT)).toBeVisible();
  await expect(chatLog(page).getByText(ASKED_NOTE)).toBeVisible();
  await expect(chatLog(page).getByRole("button", { name: "None of these: pass to the team" })).toHaveCount(0);
  await expect(questionsLeft(page, 20)).toBeVisible();

  // A typed yes is just another short message here: nothing is passed on by it.
  await ask(page, "yes");
  await expect(chatLog(page).getByText(SAY_MORE)).toBeVisible();
  await expect(chatLog(page).getByRole("button", { name: "Pass to the team", exact: true })).toBeVisible();

  await page.reload();
  await settled(page);
  await expect(chatLog(page).getByText(DID_YOU_MEAN)).toBeVisible();
  await expect(questionsLeft(page, 20)).toBeVisible();

  await page.goto("/team");
  await settled(page);
  await expect(page.getByRole("button", { name: "Open (1)" })).toBeVisible();
  await expect(page.locator("main li").first()).toContainText("Short message: customer asked to pass it on");

  await page.goto("/team/billing");
  await settled(page);
  await expect(billingTile(page, "Handed over")).toHaveText("1");
  await expect(billingTile(page, "Not counted")).toHaveText("0");
  await expect(billCards(page).nth(1)).toContainText("€0.00");
});

test("a customer gets half answers, passes the rest on before and after Yes, and nothing is billed", async ({ page }) => {
  const fake = await interceptAnswer(page, HALF_REPLY);
  await askAndWait(page, "How do I cancel, and is there a student discount?", 19);
  await expect(chatLog(page).getByText(REST)).toBeVisible();
  await expect(chatLog(page).locator("blockquote")).toHaveText(A06_QUOTE);
  await expect(chatLog(page).getByText(HALF_REPLY.unanswered)).toHaveCount(0);

  // Yes first, then pass on.
  await chatLog(page).getByRole("button", { name: "Yes, this solved it" }).click();
  await chatLog(page).getByRole("button", { name: "Pass to the team", exact: true }).click();
  await expect(chatLog(page).getByText(HANDOVER_TEXT)).toHaveCount(1);
  await expect(chatLog(page).getByText("You clicked Yes, but this also went to a person, so nothing is billed.")).toBeVisible();

  // Pass on first, then Yes.
  await askAndWait(page, "How do I cancel, and can students pay less?", 18);
  await chatLog(page).getByRole("button", { name: "Pass to the team", exact: true }).click();
  await expect(chatLog(page).getByText(HANDOVER_TEXT)).toHaveCount(2);
  await chatLog(page).getByRole("button", { name: "Yes, this solved it" }).click();
  await expect(chatLog(page).getByText("Great, glad that helped.")).toHaveCount(2);
  await expect(chatLog(page).getByRole("button", { name: "Pass to the team", exact: true })).toHaveCount(0);
  await fake.stop();

  await page.goto("/team");
  await settled(page);
  await expect(page.getByRole("button", { name: "Open (2)" })).toBeVisible();
  await expect(page.locator("main li").getByText("Half answered: customer passed on the rest")).toHaveCount(2);
  await expect(page.locator("main li").first()).toContainText(HALF_REPLY.unanswered);

  await page.goto("/team/billing");
  await settled(page);
  await expect(billingTile(page, "Resolved (billed)")).toHaveText("0");
  await expect(billingTile(page, "Handed over")).toHaveText("2");
  await expect(billCards(page).nth(1)).toContainText("€0.00");
});

// Step 114: a partial answer names what is not covered, when the AI names it in a short phrase.
test("a customer asks about a logo and a colour, and is told the colour is the part that is not covered", async ({ page }) => {
  const named = "I couldn't find an answer to the rest of your question (changing the colour) in the help centre. Want me to pass it to the team?";
  const fake = await interceptAnswer(page, {
    outcome: "answered",
    answer: "Yes, you can upload a logo, and it appears on every invoice.",
    cited_ids: ["A01"],
    quotes: [{ article_id: "A01", quote: "You can upload a logo (PNG or JPG, up to 2 MB), which appears on every invoice." }],
    offer_person: true,
    unanswered: "changing the colour",
  });
  await askAndWait(page, "Can I put my logo on invoices and change the colour?", 19);
  await expect(chatLog(page).getByText("Yes, you can upload a logo, and it appears on every invoice.")).toBeVisible();
  await expect(chatLog(page).getByText(named)).toBeVisible();

  await chatLog(page).getByRole("button", { name: "Pass to the team", exact: true }).click();
  await expect(chatLog(page).getByText(HANDOVER_TEXT)).toBeVisible();
  await fake.stop();

  await page.reload();
  await settled(page);
  await expect(chatLog(page).getByText(named)).toBeVisible();

  await page.goto("/team");
  await settled(page);
  await expect(page.locator("main li").first()).toContainText("changing the colour");
});

// Step 83b: a typed yes takes a half answer's offer, and no note still says it can be billed.
const REST_ASKED_NOTE = "You asked to pass the rest to the team, so this went to a person and won't be billed.";

test("a customer types yes please to a half answer's offer: the rest is passed on and only the not-billed notes stay", async ({ page }) => {
  const sent = countAnswerRequests(page);
  const fake = await interceptAnswer(page, HALF_REPLY);
  await askAndWait(page, "How do I cancel, and is there a student discount?", 19);
  await expect(chatLog(page).getByText(/billed only if the customer clicks Yes/)).toBeVisible();

  await ask(page, "yes please");
  await expect(chatLog(page).getByText("yes please", { exact: true })).toBeVisible();
  await expect(chatLog(page).getByText(HANDOVER_TEXT)).toBeVisible();
  await expect(chatLog(page).getByText(REST_ASKED_NOTE)).toBeVisible();
  await expect(chatLog(page).getByText(/billed only if the customer clicks Yes/)).toHaveCount(0);
  await expect(chatLog(page).getByRole("button", { name: "Pass to the team", exact: true })).toHaveCount(0);
  // The yes stayed in the browser: nothing sent, nothing counted.
  expect(sent()).toBe(1);
  await expect(questionsLeft(page, 19)).toBeVisible();

  // Clicking Yes afterwards: its reply comes below what was typed, not above it.
  await chatLog(page).getByRole("button", { name: "Yes, this solved it" }).click();
  await expect(chatLog(page)).toContainText(/yes please[\s\S]*Great, glad that helped\./);
  await fake.stop();

  await page.reload();
  await settled(page);
  await expect(chatLog(page).getByText(REST_ASKED_NOTE)).toBeVisible();

  await page.goto("/team");
  await settled(page);
  await expect(page.locator("main li").first()).toContainText("Half answered: customer passed on the rest");
  await expect(page.locator("main li").first()).toContainText(HALF_REPLY.unanswered);

  await page.goto("/team/billing");
  await settled(page);
  await expect(billingTile(page, "Resolved (billed)")).toHaveText("0");
  await expect(billCards(page).nth(1)).toContainText("€0.00");
});

test("at the daily limit the title buttons are off, but passing on still works", async ({ page }) => {
  await ask(page, "invoices");
  await expect(chatLog(page).getByText(DID_YOU_MEAN)).toBeVisible();
  // 20 questions already asked today, kept in this browser as the widget keeps them.
  await page.evaluate(() => {
    const key = "firstline:v1:events";
    const events = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    const at = new Date().toISOString();
    const asked = Array.from({ length: 20 }, (_, i) => ({ id: `q${i}`, at, question: "q", outcome: "declined", feedback: null }));
    window.localStorage.setItem(key, JSON.stringify([...asked, ...events]));
  });
  await page.reload();
  await settled(page);
  await expect(questionsLeft(page, 0)).toBeVisible();
  await expect(chatLog(page).getByRole("button", { name: "Invoice numbering" })).toBeDisabled();
  await expect(chatLog(page).getByRole("button", { name: "None of these: pass to the team" })).toBeEnabled();
});

// Step 84a: an answer from two articles shows both quotes, each with its article's title.
const TWO_QUOTES = ["Add a client in Clients → New client.", "Go to Invoices → New invoice."];

test("an answer citing two articles shows each quote under one heading, with its article's title", async ({ page }) => {
  await interceptAnswer(page, {
    outcome: "answered",
    answer: "Add the client first, then create the invoice.",
    cited_ids: ["A15", "A07"],
    quotes: [
      { article_id: "A15", quote: TWO_QUOTES[0] },
      { article_id: "A07", quote: TWO_QUOTES[1] },
    ],
  });
  await askAndWait(page, "How do I add a client and invoice them?", 19);

  await expect(chatLog(page).getByText("From the help centre:")).toHaveCount(1);
  await expect(chatLog(page).locator("blockquote")).toHaveText(TWO_QUOTES);
  // Each title sits right under its own quote.
  await expect(chatLog(page)).toContainText(
    /New client\.[\s\S]*Add and import clients[\s\S]*New invoice\.[\s\S]*Create and send an invoice/,
  );
  await expect(chatLog(page).getByRole("link", { name: "Add and import clients" })).toHaveAttribute("href", "#A15");
  await expect(chatLog(page).getByRole("link", { name: "Create and send an invoice" })).toHaveAttribute("href", "#A07");

  await page.goto("/team/billing");
  await settled(page);
  await expect(page.locator("blockquote")).toHaveText(TWO_QUOTES);
});

// Step 84: each new question carries the last 2 turns of this chat, and nothing older.
test("a customer's follow-ups carry the last 2 turns of the chat, each cut to 300 characters", async ({ page }) => {
  const sent: { history?: unknown }[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/answer") sent.push(request.postDataJSON());
  });
  await interceptAnswer(page, A04_REPLY);
  const long = `Can I pay with PayPal? ${"x".repeat(400)}`;
  await askAndWait(page, long, 19);
  await askAndWait(page, "and by card?", 18);
  await askAndWait(page, "why?", 17); // short, but it follows an answer, so it is sent as usual
  await page.reload();
  await settled(page);
  await askAndWait(page, "and by bank transfer?", 16);

  const turn = (question: string) => ({ question, reply: A04_REPLY.answer, answered: true });
  expect(sent.map((body) => body.history)).toEqual([
    undefined,
    [turn(long.slice(0, 300))],
    [turn(long.slice(0, 300)), turn("and by card?")],
    [turn("and by card?"), turn("why?")],
  ]);

  await page.getByRole("button", { name: "Clear this chat" }).click();
  await page.getByRole("button", { name: "Yes, clear this chat" }).click();
  await askAndWait(page, "Can I pay with PayPal?", 19);
  expect(sent.at(-1)?.history).toBeUndefined();
});

// Step 85: a price quote that leaves out "Prices exclude VAT." is followed by it, from code.
const SOLO_QUOTE =
  "Solo: €9 per month or €90 per year, with unlimited invoices, no Tallyfox branding, recurring invoices and payment reminders.";
const TEAM_AND_VAT_QUOTE =
  "Team: €29 per month or €290 per year, with everything in Solo plus up to 5 users, roles and expense tracking. Prices exclude VAT.";
const a02Reply = (quote: string) => ({
  outcome: "answered" as const,
  answer: "Here is what the plans cost.",
  cited_ids: ["A02"],
  quotes: [{ article_id: "A02", quote }],
});

test("a customer asking a price sees Prices exclude VAT. under the quote that leaves it out", async ({ page }) => {
  await interceptAnswer(page, a02Reply(SOLO_QUOTE));
  await askAndWait(page, "How much is the Solo plan?", 19);

  await expect(chatLog(page).locator("blockquote")).toHaveText([SOLO_QUOTE, "Prices exclude VAT."]);
  // Both sit above the article's title.
  await expect(chatLog(page)).toContainText(/payment reminders\.[\s\S]*Prices exclude VAT\.[\s\S]*Plans and prices/);
});

test("a customer sees Prices exclude VAT. only once when the quote already has it", async ({ page }) => {
  await interceptAnswer(page, a02Reply(TEAM_AND_VAT_QUOTE));
  await askAndWait(page, "How much is the Team plan?", 19);

  await expect(chatLog(page).locator("blockquote")).toHaveText([TEAM_AND_VAT_QUOTE]);
});
