// The one page error the E2E watcher (e2e/fixtures.ts) ignores (Step 74b,
// Chinmay's decision of 3 Dec, option (a)); tests/e2e-page-errors.test.ts.
//
// Next.js quietly preloads linked pages in the background (requests ending in
// "?_rsc=<token>"). When a test reloads or leaves a page while a preload is still
// running, WebKit cancels it and reports it as an uncaught page error:
//   Fetch API cannot load <this site's address><path>?_rsc=<token> due to access control checks.
// Chromium cancels the same preload silently. Checked on 3 Dec: in 15 tries every
// such error happened during a reload, and the server answered all 240 preloads
// with 200. So the server refused nothing; it is WebKit reporting its own
// cancellation.
//
// Ignored only when ALL of these hold: the browser is WebKit; it is an uncaught
// page error (not a console error); the text is exactly that sentence, with this
// site's own address (scheme, host and port), a path, and "?_rsc=" followed by a
// token and nothing else. Anything else is reported, in every browser.

export type PageProblem = {
  /** Playwright's browser name: "chromium", "webkit" or "firefox". */
  browser: string;
  /** "uncaught" = a page error (pageerror event); "console" = a console error. */
  kind: "uncaught" | "console";
  /** The whole error text, as the browser wrote it (no stack lines). */
  text: string;
};

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** true only for WebKit's cancelled background preload of this site's own address. */
export function isWebKitPreloadCancel(problem: PageProblem, siteOrigin: string): boolean {
  if (problem.browser !== "webkit") return false;
  if (problem.kind !== "uncaught") return false;
  const exact = new RegExp(
    `^Fetch API cannot load ${escape(siteOrigin)}/[^\\s?#]*\\?_rsc=[A-Za-z0-9_-]+ due to access control checks\\.$`,
  );
  return exact.test(problem.text);
}

/**
 * The whole error text of an uncaught page error, as the browser wrote it.
 * Playwright splits WebKit's text at its first colon (name "Fetch API cannot load
 * https", message "/localhost:…"), so the text is taken from the stack instead:
 * every line before the first "    at …" line. Without a stack: "name: message",
 * which never matches the ignored sentence, so the error is reported.
 */
export function uncaughtErrorText(error: { name: string; message: string; stack?: string }): string {
  if (!error.stack) return `${error.name}: ${error.message}`;
  const lines: string[] = [];
  for (const line of error.stack.split("\n")) {
    if (/^\s+at /.test(line)) break;
    lines.push(line);
  }
  return lines.join("\n");
}
