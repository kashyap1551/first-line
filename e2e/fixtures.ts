import { test as base, expect, type BrowserContext, type Page } from "@playwright/test";

// The shared `test` for every E2E file (Step 42): a test fails when any page in its
// browser has an uncaught JavaScript error or logs a console error. Each problem is
// listed with the page address, so the report says exactly where it happened.

/** Starts collecting errors from every page in a browser, including pages opened later. */
export function watchErrors(context: BrowserContext): { take: () => string[] } {
  let errors: string[] = [];
  const watch = (page: Page) => {
    page.on("pageerror", (error) => errors.push(`${page.url()} · uncaught error: ${error.message}`));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(`${page.url()} · console error: ${message.text()}`);
    });
  };
  context.pages().forEach(watch);
  context.on("page", watch);
  return {
    take: () => {
      const found = errors;
      errors = [];
      return found;
    },
  };
}

export const test = base.extend<{ noPageErrors: void }>({
  noPageErrors: [
    async ({ context }, use) => {
      const watcher = watchErrors(context);
      await use();
      expect(watcher.take(), "JavaScript errors or console errors on the page").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
