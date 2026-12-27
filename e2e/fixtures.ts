import { test as base, expect, type BrowserContext, type Page } from "@playwright/test";
import { BASE_URL, OWN_BASE_URL } from "./env";
import { isWebKitPreloadCancel, uncaughtErrorText } from "./page-errors";

// The shared `test` for every E2E file (Step 42): a test fails when any page in its
// browser has an uncaught JavaScript error, logs a console error or (Step 43) has
// anything blocked by the Content Security Policy. Each problem is
// listed with the page address, so the report says exactly where it happened.
// One exception (Step 74b, Chinmay's decision): WebKit's cancelled background
// preload of this site's own address (e2e/page-errors.ts); nothing else.

/**
 * Starts collecting errors from every page in a browser, including pages opened later:
 * uncaught JavaScript errors, console errors and (Step 43) every
 * "securitypolicyviolation" event, i.e. anything the Content Security Policy blocked.
 */
export async function watchErrors(context: BrowserContext): Promise<{ take: () => string[] }> {
  let errors: string[] = [];
  const browser = context.browser()?.browserType().name() ?? "unknown";
  // Both test servers are this site (Step 124 added the second).
  const siteOrigins = [BASE_URL, OWN_BASE_URL].map((url) => new URL(url).origin);
  const watch = (page: Page) => {
    page.on("pageerror", (error) => {
      const problem = { browser, kind: "uncaught" as const, text: uncaughtErrorText(error) };
      if (siteOrigins.some((origin) => isWebKitPreloadCancel(problem, origin))) return;
      errors.push(`${page.url()} · uncaught error: ${error.message}`);
    });
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(`${page.url()} · console error: ${message.text()}`);
      // Chromium reports a header it can't use (e.g. an unknown Permissions-Policy feature) only as a warning.
      if (message.type() === "warning" && message.text().includes("Permissions-Policy")) {
        errors.push(`${page.url()} · header warning: ${message.text()}`);
      }
    });
  };
  await context.exposeBinding("__reportPolicyViolation", ({ page }, text: string) => {
    errors.push(`${page.url()} · policy violation: ${text}`);
  });
  await context.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) => {
      const report = (window as unknown as { __reportPolicyViolation: (text: string) => void }).__reportPolicyViolation;
      report(`${e.effectiveDirective} blocked ${e.blockedURI || "inline"}`);
    });
  });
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
      const watcher = await watchErrors(context);
      await use();
      expect(watcher.take(), "JavaScript errors or console errors on the page").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
