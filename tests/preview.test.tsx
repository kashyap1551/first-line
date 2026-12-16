import { existsSync, readFileSync, statSync } from "node:fs";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AccessGate } from "../app/access/gate-view";
import nextConfig from "../next.config";
import { config as proxyConfig } from "../proxy";

// Step 87: three pictures of the demo with one-line captions, on the access page, where anyone
// can see them. Since Step 110 they sit under the code box, after the public front door
// (tests/landing.test.tsx, which also holds the contact line).
// The pictures' words are "Chinmay via reviewer, 9 Dec". The pictures are taken by
// `npm run pictures` from the real pages with replies recorded in a committed eval
// report (no AI call). No network, no AI here.

const PICTURES = [
  {
    file: "preview-demo.jpg",
    alt: "The demo: a customer asks how to bill a client every month, FirstLine answers with the exact quote from the help article, and the customer's Yes is recorded.",
    caption: "The demo: a question answered, with its quote and the customer's Yes.",
  },
  {
    file: "preview-team.jpg",
    alt: "The team inbox: questions FirstLine handed to a person, each with the reason it was handed over and the customer's question.",
    caption: "The team inbox: questions handed over, each with its reason.",
  },
  {
    file: "preview-billing.jpg",
    alt: "The billing page: the same month billed two ways side by side, confirmed answers only and with silent chats counted too.",
    caption: "Billing: the same month billed two ways, side by side.",
  },
] as const;

// An invented code (31 characters), so the page shows the code box and not the closed message.
process.env.DEMO_ACCESS_CODE = "invented-gate-code-for-tests-01";
const html = renderToStaticMarkup(await AccessGate({ searchParams: Promise.resolve({}) }));
const decode = (s: string) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const section = /<section[^>]*id="screens"[\s\S]*?<\/section>/.exec(html)?.[0] ?? "";

describe("the preview pictures on the access page", () => {
  it("are there without the code, and the approved heading is over the examples", () => {
    expect(section).not.toBe("");
    expect(html).toMatch(/<h2[^>]*>No code\? Here is what it does<\/h2>/);
  });

  it.each(PICTURES)("$file: shown with its alt text and caption, opening full size", ({ file, alt, caption }) => {
    const link = new RegExp(`<a[^>]*href="/preview/${file}"[^>]*>[\\s\\S]*?</a>`).exec(section)?.[0] ?? "";
    expect(link, `${file} opens full size`).not.toBe("");
    expect(link).toMatch(/target="_blank"/);
    expect(link).toMatch(/rel="noopener"/);
    const img = /<img[^>]*>/.exec(link)?.[0] ?? "";
    expect(decode(img)).toContain(`alt="${alt}"`);
    expect(img).toContain(`src="/preview/${file}"`);
    expect(img).toMatch(/width="1280"/);
    expect(img).toMatch(/height="800"/);
    expect(decode(section)).toContain(`<figcaption`);
    expect(decode(section.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "))).toContain(caption);
  });

  it("three pictures, in this order", () => {
    const order = [...section.matchAll(/src="\/preview\/([^"]+)"/g)].map((m) => m[1]);
    expect(order).toEqual(PICTURES.map((p) => p.file));
  });

  it("the code box is between the examples and the pictures, and the footer is the shared one", () => {
    const at = ['id="preview"', 'id="access-code"', 'id="screens"'].map((mark) => html.indexOf(mark));
    expect(at.every((i) => i > -1)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(html.match(/<footer/g)).toHaveLength(1);
  });

  it("the page is dark and the code box sits in a glass card", () => {
    expect(html).toMatch(/<div[^>]*class="[^"]*\btheme-dark\b/);
    expect(/<form[\s\S]*?<\/form>/.exec(html)?.[0]).toBeDefined();
    expect(html).toMatch(/class="[^"]*\bglass\b/);
  });

  it("makes no request to the AI: no script, no fetch, no /api in the section", () => {
    expect(section).not.toMatch(/<script|\/api\/|fetch\(/);
  });

  it("is shown when the demo is closed, too", async () => {
    const saved = process.env.DEMO_ACCESS_CODE;
    delete process.env.DEMO_ACCESS_CODE;
    try {
      const closed = renderToStaticMarkup(await AccessGate({ searchParams: Promise.resolve({}) }));
      expect(closed).toContain("The demo is closed right now.");
      expect(closed).toContain('id="screens"');
    } finally {
      process.env.DEMO_ACCESS_CODE = saved;
    }
  });
});

describe("the preview pictures", () => {
  it.each(PICTURES)("$file exists in public/preview and docs/pictures, the same file, under 150 KB", ({ file }) => {
    const inSite = new URL(`../public/preview/${file}`, import.meta.url);
    const inDocs = new URL(`../docs/pictures/${file}`, import.meta.url);
    expect(existsSync(inSite), "public/preview").toBe(true);
    expect(existsSync(inDocs), "docs/pictures").toBe(true);
    expect(statSync(inSite).size).toBeLessThan(150_000);
    expect(statSync(inSite).size).toBeGreaterThan(5_000);
    expect(readFileSync(inSite).equals(readFileSync(inDocs))).toBe(true);
  });

  it("is a JPEG of 1280 by 800", () => {
    const bytes = readFileSync(new URL(`../public/preview/${PICTURES[0].file}`, import.meta.url));
    expect([bytes[0], bytes[1]]).toEqual([0xff, 0xd8]); // JPEG start
    // The size is in the start-of-frame marker (0xFFC0 or 0xFFC2): height, then width, two bytes each.
    let i = 2;
    while (i < bytes.length && !(bytes[i] === 0xff && (bytes[i + 1] === 0xc0 || bytes[i + 1] === 0xc2))) i += 2 + bytes.readUInt16BE(i + 2);
    expect([bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)]).toEqual([1280, 800]);
  });
});

describe("the gate lets the preview pictures through, and nothing else new", () => {
  it.each([
    ["/preview/preview-demo.jpg", false],
    ["/preview/preview-team.jpg", false],
    ["/preview/preview-billing.jpg", false],
    ["/preview", true],
    ["/previews/preview-demo.jpg", true],
    ["/demo", true],
    ["/api/answer", true],
  ])("the gate runs on %s: %s", (url, runs) => {
    expect(unstable_doesMiddlewareMatch({ config: proxyConfig, nextConfig, url })).toBe(runs);
  });
});
