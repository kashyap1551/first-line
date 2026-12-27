import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { OPEN_PAGES, OWN_PAGES, SITE_PAGES, SIZES } from "./pages";

// Step 104: axe scans every page, at phone and at desktop width. The scan itself is a browser
// test (e2e/a11y-sweep.e2e.ts); this fails at once if a page is added and not put on its lists.

/** Every address that has a page.tsx under app/. */
const pagesIn = (dir: string, route = ""): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) return pagesIn(`${dir}/${entry.name}`, `${route}/${entry.name}`);
    return entry.name === "page.tsx" ? [route || "/"] : [];
  });

describe("the accessibility scan covers the whole site (Step 104)", () => {
  it("every page in app/ is on the scan's lists, and nothing else is", () => {
    const scanned = [...new Set<string>([...SITE_PAGES, ...OPEN_PAGES, ...OWN_PAGES])].sort();
    expect(scanned).toEqual(pagesIn("app").sort());
  });

  it("at desktop width (1280) and at phone width (390)", () => {
    expect(SIZES.map(({ device, viewport }) => [device, viewport.width])).toEqual([
      ["computer", 1280],
      ["phone", 390],
    ]);
  });

  it("the scan takes its pages and sizes from these lists", () => {
    const sweep = readFileSync("e2e/a11y-sweep.e2e.ts", "utf8");
    expect(sweep).toContain("for (const { device, viewport } of SIZES)");
    expect(sweep).toContain("for (const path of OPEN_PAGES)");
    expect(sweep).toContain("for (const path of SITE_PAGES)");
    // Step 124: the page that is switched off on that server has its own scan.
    const own = readFileSync("e2e/own.e2e.ts", "utf8");
    expect(own).toContain("for (const { device, viewport } of SIZES)");
    expect(own).toContain("for (const path of OWN_PAGES)");
  });
});
