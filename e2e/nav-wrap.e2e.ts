import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { settled } from "./helpers";

// Step 95, point 3 (Chinmay, 15 Dec): on a phone the menu wraps, and its second line started with a
// "·" (see docs/pictures/showcase/phone.png of the overnight run). A separator may sit between two
// menu links on one line, but a separator that a visitor can see must never be the first thing on
// a line. Checked at every width from a very small phone (320) to a wide desktop, in steps of 10,
// because where the menu wraps depends on the width and on the browser's font.
// /impressum is open without the access code and has the same menu.

type Report = { width: number; widthOfPage: number; scrollWidth: number; visibleDots: number; linesOfLinks: number; startsALine: string[] };

/** What the menu looks like at this moment: which dots a visitor can see, and which of them start a line. */
async function look(page: Page): Promise<Report> {
  return page.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="Demo pages"]')!;
    const links = [...nav.querySelectorAll("a")].filter((a) => a.textContent !== "About FirstLine");
    const dots = [...nav.querySelectorAll('[aria-hidden="true"]')].filter((el) => el.textContent?.trim() === "·");
    const centre = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, r };
    };
    /** The box of the "·" character itself (not of the element around it). */
    const glyph = (el: Element) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect();
    };
    /** Visible = some part of the character is inside every ancestor that clips what overflows it. */
    const visible = (el: Element) => {
      const r = glyph(el);
      let box = { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      for (let p = el.parentElement; p; p = p.parentElement) {
        const style = getComputedStyle(p);
        if (style.overflowX === "visible" && style.overflowY === "visible") continue;
        const c = p.getBoundingClientRect();
        box = { left: Math.max(box.left, c.left), right: Math.min(box.right, c.right), top: Math.max(box.top, c.top), bottom: Math.min(box.bottom, c.bottom) };
      }
      return box.right - box.left > 0.5 && box.bottom - box.top > 0.5;
    };
    const startsALine: string[] = [];
    let visibleDots = 0;
    dots.forEach((dot, k) => {
      if (!visible(dot)) return;
      visibleDots += 1;
      // dot k sits between link k and link k+1: on the same line as link k, or it starts a new line.
      const before = links[k]!;
      if (Math.abs(centre(dot).y - centre(before).y) > 4) startsALine.push(`before "${links[k + 1]?.textContent}"`);
    });
    const lines = new Set(links.map((a) => Math.round(centre(a).y / 8)));
    return {
      width: window.innerWidth,
      widthOfPage: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      visibleDots,
      linesOfLinks: lines.size,
      startsALine,
    };
  });
}

test("the menu never starts a line with a visible '·', at any width from 320 to 1100", async ({ page }) => {
  await page.goto("/impressum");
  await settled(page);
  const problems: string[] = [];
  const wrapped: number[] = [];
  for (let width = 320; width <= 1100; width += 10) {
    await page.setViewportSize({ width, height: 700 });
    const r = await look(page);
    if (r.linesOfLinks > 1) wrapped.push(width);
    if (r.startsALine.length > 0) problems.push(`${width}px: a '·' starts a line ${r.startsALine.join(", ")}`);
    if (r.scrollWidth > r.widthOfPage) problems.push(`${width}px: the page scrolls sideways`);
  }
  expect(problems).toEqual([]);
  // The test is meaningful only if the menu really does wrap on small screens.
  expect(wrapped.length, "the menu wraps at some widths (otherwise this test checks nothing)").toBeGreaterThan(0);
  expect(Math.min(...wrapped)).toBe(320);
});

test("on a wide screen the menu is one line with its four '·' separators", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/impressum");
  await settled(page);
  const r = await look(page);
  expect(r.linesOfLinks).toBe(1);
  expect(r.visibleDots).toBe(4);
  expect(r.startsALine).toEqual([]);
});

test("on a phone every menu link can be seen and used", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("/impressum");
  await settled(page);
  const nav = page.getByRole("navigation", { name: "Demo pages" });
  for (const name of ["Customer view", "Team inbox", "Billing", "Insights", "How it works", "About FirstLine"]) {
    const link = nav.getByRole("link", { name });
    await expect(link).toBeVisible();
    await expect(link).toBeInViewport();
  }
});
