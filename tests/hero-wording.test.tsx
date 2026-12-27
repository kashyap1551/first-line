import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AccessGate } from "../app/access/gate-view";

// Step 115: how the site says where to get the access code, what the button to the code box is called,
// and where the "Still being built" line is. The pass bars are in docs/rounds/STEP-115.md. The sentences
// are copied by hand from the step's instructions: approved by the reviewer (an AI), at the owner's
// request, 17 Dec 2026. No network, no AI. The front door with the code is in tests/front-door-states.test.tsx.

const SENTENCE = "Needs an access code. Ask for one at contact@chinmaykashyap.com.";
const BUILDING = "Still being built: this is an early version, and more features are on the way.";
const CV = /\bCVs?\b/i;

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const README = read("README.md");

const decode = (s: string) =>
  s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
/** The text of some HTML, tags removed and nothing put in their place. */
const plain = (html: string) => decode(html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
const part = (html: string, pattern: RegExp) => pattern.exec(html)?.[0] ?? "";
const codeBox = (html: string) => part(html, /<section[^>]*id="code"[\s\S]*?<\/section>/);
const times = (text: string, needle: string) => text.split(needle).length - 1;

/** The four ways the front door can be drawn. Every code here is invented. */
const OPEN = "invented-gate-code-for-tests-01";
const STATES = [
  { name: "as a visitor arrives", code: OPEN, params: {}, signedIn: false },
  { name: "after a wrong code", code: OPEN, params: { error: "wrong" }, signedIn: false },
  { name: "with the code already entered", code: OPEN, params: {}, signedIn: true },
  { name: "while the site is closed", code: undefined, params: {}, signedIn: false },
];
/** The code box is not drawn for someone whose code is already saved. */
const WITH_THE_BOX = STATES.filter((state) => !state.signedIn);

async function render(state: (typeof STATES)[number]) {
  vi.stubEnv("DEMO_ACCESS_CODE", state.code);
  return renderToStaticMarkup(
    await AccessGate({ searchParams: Promise.resolve(state.params as Record<string, string>), signedIn: state.signedIn }),
  );
}
afterEach(() => vi.unstubAllEnvs());

describe("bar 1: no access-code text mentions a CV", () => {
  it.each(STATES)("the front door $name, with its menu and footer: no 'CV'", async (state) => {
    const html = await render(state);
    expect(html).toContain("<h1");
    expect(html).not.toMatch(CV);
  });

  it("README.md: no 'CV'", () => {
    expect(README.split("\n").filter((line) => CV.test(line))).toEqual([]);
  });

  it("no file in app/ or lib/ has the word 'CV': nav, footer, help text and code boxes included", () => {
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
    const code = [...files("app"), ...files("lib")].filter((f) => /\.(tsx?|css|json)$/.test(f));
    expect(code.length).toBeGreaterThan(20);
    expect(code.filter((f) => /\bCVs?\b/.test(readFileSync(f, "utf8")))).toEqual([]);
  });
});

describe("bar 2: where to get the code, in one sentence", () => {
  it.each(WITH_THE_BOX)("$name: the line under the code box is the approved sentence", async (state) => {
    const lines = [...codeBox(await render(state)).matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => plain(m[1]));
    expect(lines.at(-1)).toBe(SENTENCE);
  });

  it.each(WITH_THE_BOX)("$name: the address is a mailto link, without the full stop", async (state) => {
    expect(codeBox(await render(state))).toMatch(
      /Needs an access code\. Ask for one at (?:<!-- -->)?<a[^>]*href="mailto:contact@chinmaykashyap\.com"[^>]*>contact@chinmaykashyap\.com<\/a>(?:<!-- -->)?\.<\/p>/,
    );
  });

  it("README.md says it in the same words, with the same link", () => {
    expect(README).toContain("Needs an access code. Ask for one at [contact@chinmaykashyap.com](mailto:contact@chinmaykashyap.com).");
  });
});

describe("bar 2: the button that opens the code box", () => {
  it.each(WITH_THE_BOX.filter((state) => state.code))("$name: it is labelled 'Enter access code'", async (state) => {
    const link = part(await render(state), /<a[^>]*href="#code"[^>]*>[\s\S]*?<\/a>/);
    expect(plain(part(link, /<span[^>]*>[\s\S]*?<\/span>/))).toBe("Enter access code");
  });

  it("the field inside the box is still labelled 'Access code'", async () => {
    expect(plain(part(await render(STATES[0]), /<label[^>]*for="access-code"[^>]*>[\s\S]*?<\/label>/))).toBe("Access code");
  });
});

describe("bar 7: 'Still being built', once on the front door and once in the footer, nowhere else", () => {
  it.each(STATES)("$name: twice on the page, one of them in the footer", async (state) => {
    const html = await render(state);
    expect(times(plain(html), BUILDING)).toBe(2);
    expect(times(plain(part(html, /<footer[\s\S]*?<\/footer>/)), BUILDING)).toBe(1);
  });

  it.each(STATES)("$name: the other one stays where it was, under the three examples", async (state) => {
    const html = await render(state);
    // Up to the code box, or to the end of the page when there is none. (The section has a section inside it.)
    const end = html.includes('<section id="code"') ? html.indexOf('<section id="code"') : html.indexOf("</main>");
    const examples = plain(html.slice(html.indexOf('<section id="preview"'), end));
    expect(examples.endsWith(`Greetings and one-word messages are not counted.${BUILDING}`)).toBe(true);
    expect(plain(part(html, /<header[\s\S]*?<\/header>/))).not.toContain(BUILDING);
  });

  it("not in README.md, not even in the picture's description", () => {
    expect(README).not.toContain(BUILDING);
  });
});

describe("bar 8: the layout stays", () => {
  it("headline, the line on the idea, the demo button, the code button, the examples, the code box, the footer", async () => {
    const html = await render(STATES[0]);
    const at = ["<h1", "asks for no more help within 48 hours", 'href="#preview"', 'href="#code"', "</header>", 'id="preview"', 'id="code"', "<footer"].map((mark) =>
      html.indexOf(mark),
    );
    expect(at.every((i) => i > -1)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });
});
