import { describe, expect, it } from "vitest";
import { isWebKitPreloadCancel, uncaughtErrorText, type PageProblem } from "../e2e/page-errors";

// Step 74b (Chinmay's decision, 3 Dec, option (a)): the E2E page-error watcher
// ignores only one WebKit message: a background preload (Next.js, "?_rsc=") of
// this site's own address that WebKit cancelled because the page reloaded or
// moved on. All of these must hold: the browser is WebKit; it is an uncaught page
// error; the text is exactly "Fetch API cannot load <this site's own address><path>?_rsc=<token> due to access control checks.".
// Everything else is still reported, in both browsers.
//
// Every message here is INVENTED (tokens made up), in the shape WebKit uses.

const SITE = "https://localhost:3917";
const cancel = (address: string) => `Fetch API cannot load ${address} due to access control checks.`;
const problem = (over: Partial<PageProblem>): PageProblem => ({
  browser: "webkit",
  kind: "uncaught",
  text: cancel(`${SITE}/demo?_rsc=Ab3dE-fG_h1jK2lM`),
  ...over,
});

describe("E2E page-error filter: only WebKit's cancelled preload of this site is ignored (Step 74b)", () => {
  it.each(["/", "/demo", "/team/billing", "/how-it-works", "/impressum", "/privacy"])(
    "ignores WebKit's exact cancelled-preload message for this site's own %s",
    (path) => {
      expect(isWebKitPreloadCancel(problem({ text: cancel(`${SITE}${path}?_rsc=Zx9Yw8-Vu_7Ts6Rq`) }), SITE)).toBe(true);
    },
  );

  it("reports the same message in Chromium", () => {
    expect(isWebKitPreloadCancel(problem({ browser: "chromium" }), SITE)).toBe(false);
  });

  it("reports the same message in any other browser (firefox)", () => {
    expect(isWebKitPreloadCancel(problem({ browser: "firefox" }), SITE)).toBe(false);
  });

  it("reports the same text in WebKit when it is a console error, not an uncaught page error", () => {
    expect(isWebKitPreloadCancel(problem({ kind: "console" }), SITE)).toBe(false);
  });

  it.each([
    ["another site", "https://other-site.example/demo?_rsc=Ab3dE-fG_h1jK2lM"],
    ["a look-alike address that starts with this site's", "https://localhost:3917.other-site.example/demo?_rsc=Ab3dE-fG_h1jK2lM"],
    ["this host on plain http", "http://localhost:3917/demo?_rsc=Ab3dE-fG_h1jK2lM"],
    ["this host on another port", "https://localhost:3918/demo?_rsc=Ab3dE-fG_h1jK2lM"],
    ["an address with user info", "https://user@localhost:3917/demo?_rsc=Ab3dE-fG_h1jK2lM"],
  ])("reports the message for %s", (_what, address) => {
    expect(isWebKitPreloadCancel(problem({ text: cancel(address) }), SITE)).toBe(false);
  });

  it.each([
    ["no query at all", `${SITE}/demo`],
    ["another query", `${SITE}/demo?page=2`],
    ["an empty _rsc token", `${SITE}/demo?_rsc=`],
    ["_rsc after another parameter", `${SITE}/demo?x=1&_rsc=Ab3dE-fG_h1jK2lM`],
    ["something after the token", `${SITE}/demo?_rsc=Ab3dE-fG_h1jK2lM&x=1`],
    ["the API instead of a page", `${SITE}/api/answer`],
  ])("reports the message for an address without a plain _rsc preload (%s)", (_what, address) => {
    expect(isWebKitPreloadCancel(problem({ text: cancel(address) }), SITE)).toBe(false);
  });

  it.each([
    ["Load failed", "Load failed"],
    ["another reason", `Fetch API cannot load ${SITE}/demo?_rsc=Ab3dE-fG_h1jK2lM due to a network error.`],
    ["no full stop", `Fetch API cannot load ${SITE}/demo?_rsc=Ab3dE-fG_h1jK2lM due to access control checks`],
    ["text before it", `TypeError: Fetch API cannot load ${SITE}/demo?_rsc=Ab3dE-fG_h1jK2lM due to access control checks.`],
    ["text after it", `${cancel(`${SITE}/demo?_rsc=Ab3dE-fG_h1jK2lM`)} Something else broke.`],
    ["a second line", `${cancel(`${SITE}/demo?_rsc=Ab3dE-fG_h1jK2lM`)}\nReferenceError: x is not defined`],
    ["an ordinary script error", "ReferenceError: Can't find variable: x"],
    ["an empty message", ""],
  ])("reports any other wording (%s)", (_what, text) => {
    expect(isWebKitPreloadCancel(problem({ text }), SITE)).toBe(false);
  });
});

describe("E2E page-error text: the whole sentence as the browser wrote it (Step 74b)", () => {
  it("WebKit's split error (name and message cut at the first colon) gives back the whole sentence from the stack", () => {
    const sentence = cancel(`${SITE}/demo?_rsc=Ab3dE-fG_h1jK2lM`);
    const error = {
      name: "Fetch API cannot load https",
      message: "/localhost:3917/demo?_rsc=Ab3dE-fG_h1jK2lM due to access control checks.",
      stack: `${sentence}\n    at M (${SITE}/_next/static/chunks/invented.js:1:100)`,
    };
    expect(uncaughtErrorText(error)).toBe(sentence);
    expect(isWebKitPreloadCancel({ browser: "webkit", kind: "uncaught", text: uncaughtErrorText(error) }, SITE)).toBe(true);
  });

  it("a message over two lines keeps both lines, so it is reported", () => {
    const error = {
      name: "Error",
      message: "two lines",
      stack: `${cancel(`${SITE}/demo?_rsc=Ab3dE-fG_h1jK2lM`)}\nReferenceError: x is not defined\n    at f (${SITE}/x.js:1:1)`,
    };
    expect(isWebKitPreloadCancel({ browser: "webkit", kind: "uncaught", text: uncaughtErrorText(error) }, SITE)).toBe(false);
  });

  it("without a stack, the text is \"name: message\", which is reported", () => {
    const error = { name: "Fetch API cannot load https", message: "/localhost:3917/demo?_rsc=Ab3dE-fG_h1jK2lM due to access control checks." };
    expect(uncaughtErrorText(error)).toBe(`Fetch API cannot load https: /localhost:3917/demo?_rsc=Ab3dE-fG_h1jK2lM due to access control checks.`);
    expect(isWebKitPreloadCancel({ browser: "webkit", kind: "uncaught", text: uncaughtErrorText(error) }, SITE)).toBe(false);
  });
});
