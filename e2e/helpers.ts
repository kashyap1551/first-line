import { expect, type Page } from "@playwright/test";
import { E2E_ACCESS_CODE } from "./env";

/** Enters the access code on the gate, the way a visitor does, and waits for the asked-for page. */
export async function enterCode(page: Page, path = "/", typed = E2E_ACCESS_CODE) {
  await page.goto(path);
  await expect(page.getByRole("heading", { name: "FirstLine: private demo" })).toBeVisible();
  await page.getByLabel("Access code").fill(typed);
  await page.getByRole("button", { name: "Enter" }).click();
  await expect(page.getByRole("heading", { name: "FirstLine: private demo" })).toHaveCount(0);
}

/** What /api/answer sends back for an answered question (the real shape, lib/answer.ts AnswerResult). */
export type Answered = { outcome: "answered"; answer: string; cited_ids: string[]; quote: string };

/** Makes the browser's next /api/answer call return this reply, without reaching the server. Returns how many calls it caught. */
export async function interceptAnswer(page: Page, reply: Answered) {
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
  await page.getByRole("button", { name: "Send" }).click();
}

/** The pages behind the gate, and the two open legal pages. */
export const SITE_PAGES = ["/", "/demo", "/team", "/team/billing", "/how-it-works", "/impressum", "/privacy"] as const;

/** Waits until a page's browser-side data has loaded (no "Loading…" left). */
export async function settled(page: Page) {
  await expect(page.getByText("Loading…", { exact: true })).toHaveCount(0);
}
