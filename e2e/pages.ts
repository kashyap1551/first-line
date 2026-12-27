// Every page of the site, for the browser tests. Plain values with no Playwright in them, so
// a unit test can check them against app/ (e2e/every-page-is-scanned.test.ts).

/** The pages behind the gate, and the two open legal pages. /try, open too, is on the list below. */
export const SITE_PAGES = ["/", "/demo", "/team", "/team/billing", "/insights", "/how-it-works", "/impressum", "/privacy"] as const;

/** The pages a visitor without the code can open. */
export const OPEN_PAGES = ["/access", "/try", "/impressum", "/privacy"] as const;

/** Behind the gate and only with OWN_ARTICLES_ENABLED on (Step 124): scanned by e2e/own.e2e.ts, on its own server. */
export const OWN_PAGES = ["/own"] as const;

/** The sizes every page is scanned at. */
export const SIZES = [
  { device: "computer", viewport: { width: 1280, height: 800 } },
  { device: "phone", viewport: { width: 390, height: 844 } },
];
