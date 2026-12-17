import { expect } from "./fixtures";
import type { Locator, Page } from "@playwright/test";
import { E2E_ACCESS_CODE } from "./env";

/** The heading of the open code box (Step 112): how a test knows the gate is showing. */
export const GATE_HEADING = "To try FirstLine on your own questions, enter the access code.";

/** Enters the access code on the gate, the way a visitor does, and waits for the asked-for page. */
export async function enterCode(page: Page, path = "/", typed = E2E_ACCESS_CODE) {
  await page.goto(path);
  await expect(page.getByRole("heading", { name: GATE_HEADING })).toBeVisible();
  await page.getByLabel("Access code", { exact: true }).fill(typed);
  await page.getByRole("button", { name: "Enter" }).click();
  await expect(page.getByRole("heading", { name: GATE_HEADING })).toHaveCount(0);
}

/** What /api/answer sends back for an answered question (the real shape, lib/answer.ts AnswerResult). */
export type Answered = {
  outcome: "answered";
  answer: string;
  cited_ids: string[];
  quotes: { article_id: string; quote: string }[];
  offer_person?: true;
  unanswered?: string;
};

// Fixed answered replies, quoting real sentences from content/help-center.md.
/** A04 "Payment methods for your Tallyfox subscription". */
export const A04_QUOTE = "PayPal is not accepted.";
export const A04_REPLY: Answered = {
  outcome: "answered",
  answer: "No, PayPal is not accepted. You can pay by card or SEPA direct debit.",
  cited_ids: ["A04"],
  quotes: [{ article_id: "A04", quote: A04_QUOTE }],
};
/** A06 "Cancel your subscription". */
export const A06_QUOTE = "Go to Settings → Billing → Cancel plan.";
export const A06_REPLY: Answered = {
  outcome: "answered",
  answer: "Go to Settings → Billing → Cancel plan. You keep your paid features until the end of the billing period.",
  cited_ids: ["A06"],
  quotes: [{ article_id: "A06", quote: A06_QUOTE }],
};

/** The other replies the real API can send (lib/answer.ts AnswerResult), for intercepting. */
export type OtherReply =
  | { outcome: "declined" }
  | { outcome: "unavailable"; message: string }
  | { outcome: "paused"; message: string }
  | { outcome: "handover"; reason: string; summary: string };

/** Makes the browser's next /api/answer call return this reply, without reaching the server. Returns how many calls it caught. */
export async function interceptAnswer(page: Page, reply: Answered | OtherReply) {
  let caught = 0;
  await page.route("**/api/answer", async (route) => {
    caught++;
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(reply) });
  });
  return {
    caught: () => caught,
    stop: () => page.unroute("**/api/answer"),
  };
}

/** Types a question into the chat and sends it. */
export async function ask(page: Page, question: string) {
  await page.getByLabel("Your question").fill(question);
  // Exact: a "Did you mean" title can contain "send" too.
  await page.getByRole("button", { name: "Send", exact: true }).click();
}

export { SITE_PAGES } from "./pages";

/** Waits until a page's browser-side data has loaded (no "Loading…" left). */
export async function settled(page: Page) {
  await expect(page.getByText("Loading…", { exact: true })).toHaveCount(0);
}

/** The chat's conversation area. */
export const chatLog = (page: Page) => page.getByRole("log", { name: "Conversation" });

/** The "N of 20 demo questions left today" counter. */
export const questionsLeft = (page: Page, left: number) => page.getByText(`${left} of 20 demo questions left today`);

/** Asks a question and waits until the counter shows how many are left after it. */
export async function askAndWait(page: Page, question: string, leftAfter: number) {
  await ask(page, question);
  await expect(questionsLeft(page, leftAfter)).toBeVisible();
}

/** Counts the browser's requests to /api/answer (intercepted ones too). */
export function countAnswerRequests(page: Page): () => number {
  let count = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/answer") count++;
  });
  return () => count;
}

/** The customer's reply to the team after a handover (approved wording). */
export const HANDOVER_TEXT =
  "I've passed your question to the Tallyfox team. They reply Monday to Friday, 9:00–17:00 CET, within 1 business day.";

/** A tile's number on /team/billing, by its label. */
export const billingTile = (page: Page, label: string) =>
  page
    .locator('section[aria-label="Counts"] > div')
    .filter({ has: page.getByText(label, { exact: true }) })
    .locator("p")
    .nth(1);

/** The two bill cards on /team/billing: [Confirmed only, Silence counts too]. */
export const billCards = (page: Page) => page.locator('section[aria-labelledby="bill-heading"] .grid > div');

/** Waits until an element's scroll position has been the same for 10 frames in a row. */
export function scrollAtRest(element: Locator) {
  return element.evaluate(
    (el) =>
      new Promise<void>((resolve) => {
        let last = -1;
        let still = 0;
        const frame = () => {
          still = el.scrollTop === last ? still + 1 : 0;
          last = el.scrollTop;
          if (still >= 10) resolve();
          else requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      }),
  );
}
