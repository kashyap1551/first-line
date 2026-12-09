import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { HOW_IT_WORKS, PRIVACY } from "../lib/site-copy";

// Step 87: FirstLine's own look. The colours are the reviewer's table, copied by hand.
// The contrast ratios were worked out separately with the WCAG formula (relative
// luminance, then (lighter + 0.05) / (darker + 0.05)) and written down to two decimals
// before the code was written; the test then checks the CSS against them.

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const CSS = read("app/globals.css");

/** The `--name: #hex;` lines of the first block that starts with this selector text. */
function tokensOf(opener: string): Record<string, string> {
  const start = CSS.indexOf(opener);
  expect(start, `${opener} is in app/globals.css`).toBeGreaterThanOrEqual(0);
  const body = CSS.slice(CSS.indexOf("{", start) + 1, CSS.indexOf("}", start));
  return Object.fromEntries([...body.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map((m) => [m[1], m[2].toUpperCase()]));
}

const LIGHT = {
  bg: "#F7F9F8",
  surface: "#FFFFFF",
  line: "#DDE5E2",
  ink: "#0F1A17",
  "ink-2": "#52625D",
  accent: "#047857",
  unverified: "#B45309",
  handover: "#4338CA",
};
const DARK = {
  bg: "#0B1311",
  surface: "#121C19",
  line: "#22302C",
  ink: "#E9F1EE",
  "ink-2": "#9AABA5",
  accent: "#34D399",
  unverified: "#FBBF24",
  handover: "#93A5F5",
};
// Not in the reviewer's table, added so that no colour is used for two meanings: text on
// a filled accent button, and errors / "urgent" (see the Step 87 report).
const EXTRA_LIGHT = { "on-accent": "#FFFFFF", danger: "#B91C1C" };
const EXTRA_DARK = { "on-accent": "#0B1311", danger: "#F87171" };

describe("the colours (reviewer's table, Step 87)", () => {
  it("light values (apps in a light browser)", () => {
    expect(tokensOf(":root")).toEqual({ ...LIGHT, ...EXTRA_LIGHT });
  });

  it("dark values for apps in a dark browser", () => {
    expect(tokensOf("@media (prefers-color-scheme: dark) {\n  :root")).toEqual({ ...DARK, ...EXTRA_DARK });
  });

  it("the home and access pages are always dark: .theme-dark has the dark values", () => {
    expect(tokensOf(".theme-dark")).toEqual({ ...DARK, ...EXTRA_DARK });
  });

  it("Tailwind gets each colour from its variable, so the page follows the theme", () => {
    for (const name of [...Object.keys(LIGHT), ...Object.keys(EXTRA_LIGHT)]) {
      expect(CSS).toContain(`--color-${name}: var(--${name});`);
    }
  });
});

// ---------------------------------------------------------------- contrast

const channel = (hex: string, i: number) => parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;
const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luminance = (hex: string) => 0.2126 * lin(channel(hex, 0)) + 0.7152 * lin(channel(hex, 1)) + 0.0722 * lin(channel(hex, 2));
const ratio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// Worked out by hand beforehand: [text, background, ratio].
const PAIRS: Record<"light" | "dark", [keyof typeof LIGHT | "on-accent" | "danger", keyof typeof LIGHT | "accent", number][]> = {
  dark: [
    ["ink", "bg", 16.39],
    ["ink", "surface", 15.16],
    ["ink-2", "bg", 7.84],
    ["ink-2", "surface", 7.25],
    ["accent", "bg", 9.79],
    ["accent", "surface", 9.06],
    ["unverified", "bg", 11.28],
    ["unverified", "surface", 10.43],
    ["handover", "bg", 8.02],
    ["handover", "surface", 7.41],
    ["danger", "bg", 6.81],
    ["danger", "surface", 6.3],
    ["on-accent", "accent", 9.79],
  ],
  light: [
    ["ink", "bg", 16.82],
    ["ink", "surface", 17.79],
    ["ink-2", "bg", 6.08],
    ["ink-2", "surface", 6.43],
    ["accent", "bg", 5.19],
    ["accent", "surface", 5.48],
    ["unverified", "bg", 4.75],
    ["unverified", "surface", 5.02],
    ["handover", "bg", 7.47],
    ["handover", "surface", 7.9],
    ["danger", "bg", 6.12],
    ["danger", "surface", 6.47],
    ["on-accent", "accent", 5.48],
  ],
};

describe("every text pair is at least 4.5 to 1", () => {
  for (const theme of ["dark", "light"] as const) {
    const colours = { ...(theme === "dark" ? { ...DARK, ...EXTRA_DARK } : { ...LIGHT, ...EXTRA_LIGHT }) } as Record<string, string>;
    it.each(PAIRS[theme])(`${theme}: %s on %s is %s`, (text, background, worked) => {
      const found = ratio(colours[text], colours[background]);
      expect(found).toBeCloseTo(worked, 1); // within 0.05 of the hand-worked value
      expect(Math.round(found * 100) / 100).toBe(worked);
      expect(found).toBeGreaterThanOrEqual(4.5);
    });
  }

  it("the CSS and the table above hold the same colours (so the ratios are the real ones)", () => {
    expect(tokensOf(":root")).toEqual({ ...LIGHT, ...EXTRA_LIGHT });
    expect(tokensOf(".theme-dark")).toEqual({ ...DARK, ...EXTRA_DARK });
  });
});

// ---------------------------------------------------------------- type

describe("type", () => {
  const layout = read("app/layout.tsx");

  it("Instrument Sans for everything, Geist Mono only for the mono pieces", () => {
    const imported = /import \{([^}]*)\} from "next\/font\/google"/.exec(layout)?.[1].split(",").map((name) => name.trim()).sort();
    expect(imported).toEqual(["Geist_Mono", "Instrument_Sans"]);
    expect(layout).toContain('variable: "--font-instrument-sans"');
    expect(layout).toContain('variable: "--font-geist-mono"');
    expect(layout).not.toMatch(/\bGeist\(/); // no Geist Sans any more
    expect(CSS).toContain("--font-sans: var(--font-instrument-sans);");
    expect(CSS).toContain("--font-mono: var(--font-geist-mono);");
  });

  it("the starter's Arial is gone", () => {
    expect(CSS).not.toMatch(/Arial|Helvetica/);
    expect(CSS).toMatch(/font-family:\s*var\(--font-sans\)/);
  });
});

// ---------------------------------------------------------------- one meaning each

/** Every .tsx file under app/. */
function appFiles(dir = "app"): string[] {
  return readdirSync(new URL(`../${dir}`, import.meta.url), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? appFiles(join(dir, entry.name)) : entry.name.endsWith(".tsx") ? [join(dir, entry.name)] : [],
  );
}

describe("colours and capitals in the pages", () => {
  it("no page uses the starter palette; every colour comes from the tokens", () => {
    for (const file of appFiles()) {
      expect(read(file), `${file} uses the starter palette`).not.toMatch(
        /\b(?:bg|text|border|ring|outline|divide|fill|stroke|from|to|via|decoration|placeholder)-(?:zinc|indigo|amber|emerald|red|blue|green|slate|gray|neutral|stone|rose|orange|yellow|lime|teal|cyan|sky|violet|purple|fuchsia|pink)-\d{2,3}\b/,
      );
    }
  });

  it("the handover colour only marks a handover, the unverified colour only an unverified item", () => {
    const using = (token: string) =>
      appFiles()
        .filter((file) => new RegExp(`\\b(?:bg|text|border|ring|outline)-${token}\\b`).test(read(file)))
        .sort();
    // Both colours are drawn by one shared piece (app/components/status.tsx); the only other
    // place is the amber line on the billing page about chats nobody confirmed.
    expect(using("handover")).toEqual(["app/components/status.tsx"]);
    expect(using("unverified")).toEqual(["app/components/status.tsx", "app/team/billing/billing-view.tsx"]);
  });

  it("sentence case everywhere: no uppercase style, no all-caps title or heading", () => {
    for (const file of appFiles()) expect(read(file), file).not.toMatch(/\buppercase\b/);
    const headings = [
      HOW_IT_WORKS.title,
      PRIVACY.title,
      ...HOW_IT_WORKS.sections.map((s) => s.heading),
      ...PRIVACY.sections.map((s) => s.heading),
    ];
    for (const heading of headings) expect(heading, heading).not.toMatch(/\b[A-Z]{3,}\b/);
  });
});

// ---------------------------------------------------------------- motion

describe("motion", () => {
  /** The text of every `@media (...) { ... }` block (one level deep), by its condition. */
  const blocks = [...CSS.matchAll(/@media\s*([^{]+)\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}/g)].map((m) => ({ condition: m[1].trim(), body: m[2] }));

  it("every animation is inside a prefers-reduced-motion: no-preference block (nothing moves otherwise)", () => {
    const outside = blocks.reduce((css, block) => css.replace(block.body, ""), CSS);
    expect(outside).not.toMatch(/animation|@keyframes|transition/);
    const motion = blocks.filter((b) => /animation|@keyframes/.test(b.body));
    expect(motion.length).toBeGreaterThan(0);
    for (const block of motion) expect(block.condition).toBe("(prefers-reduced-motion: no-preference)");
  });

  it("the Yes press and the receipt line appear once, in about 600 ms", () => {
    const motion = blocks.filter((b) => b.condition === "(prefers-reduced-motion: no-preference)").map((b) => b.body).join("\n");
    expect(motion).toMatch(/animation:[^;]*\b600ms\b[^;]*\b1\b/); // one iteration
    expect(motion).not.toMatch(/infinite/);
  });
});
