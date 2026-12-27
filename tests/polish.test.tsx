import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as enterGet } from "../app/access/enter/route";
import { AccessGate } from "../app/access/gate-view";
import { SiteFooter } from "../app/components/site-footer";
import InsightsPage from "../app/insights/page";
import NotFound from "../app/not-found";

// Step 112: final polish before applications. The pass bars are in docs/rounds/STEP-112.md, written first.
// The two new sentences are copied by hand from the step's instructions: approved by the reviewer (an AI),
// at the owner's request, 17 Dec 2026. No network, no AI.

const BUILDING = "Still being built: this is an early version, and more features are on the way.";
const TRY = "To try FirstLine on your own questions, enter the access code.";
const OLD = "This is a private portfolio demo, shared by invitation. Enter the access code you were given.";

const decode = (s: string) =>
  s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
/** The text of some HTML, tags removed and nothing put in their place. */
const plain = (html: string) => decode(html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
/** The visible words of some HTML, one space where a tag was. */
const words = (html: string) => decode(html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

const render = async (props: { signedIn?: boolean; searchParams?: Record<string, string> } = {}) =>
  renderToStaticMarkup(await AccessGate({ searchParams: Promise.resolve(props.searchParams ?? {}), signedIn: props.signedIn }));
const part = (html: string, pattern: RegExp) => pattern.exec(html)?.[0] ?? "";
const main = (html: string) => part(html, /<main[\s\S]*?<\/main>/);
const header = (html: string) => part(main(html), /<header[\s\S]*?<\/header>/);
const link = (html: string, href: string) => part(html, new RegExp(`<a[^>]*href="${href}"[^>]*>[\\s\\S]*?</a>`));

let html: string;
beforeEach(async () => {
  vi.stubEnv("DEMO_ACCESS_CODE", "invented-gate-code-for-tests-01");
  html = await render();
});
afterEach(() => vi.unstubAllEnvs());

describe("bar 1: the footer says it is still being built", () => {
  it.each([
    ["the shared footer", () => renderToStaticMarkup(<SiteFooter />)],
    ["/insights", () => renderToStaticMarkup(<InsightsPage />)],
    ["the page for an address that does not exist", () => renderToStaticMarkup(<NotFound />)],
    ["the front door", () => html],
  ])("%s: word for word, once", (_, page) => {
    const footer = part(page(), /<footer[\s\S]*?<\/footer>/);
    const lines = [...footer.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => plain(m[1]));
    expect(lines.filter((line) => line === BUILDING)).toHaveLength(1);
  });
});

describe("bar 2: the same line on the front door, under the three examples", () => {
  it("is in the page's own content exactly once", () => {
    expect(plain(main(html)).split(BUILDING)).toHaveLength(2);
  });

  it("comes after the last example and before the code box", () => {
    const last = html.indexOf("Greetings and one-word messages are not counted.");
    const line = html.indexOf(BUILDING);
    const box = html.indexOf('id="code"');
    expect(last).toBeGreaterThan(-1);
    expect(line).toBeGreaterThan(last);
    expect(line).toBeLessThan(box);
  });
});

describe("bar 3: the code box's sentence", () => {
  const box = (page: string) => part(main(page), /<section[^>]*id="code"[\s\S]*?<\/section>/);

  it("is the code box's heading, word for word", () => {
    expect(plain(part(box(html), /<h2[^>]*>[\s\S]*?<\/h2>/))).toBe(TRY);
  });

  it("is still there after a wrong code", async () => {
    expect(plain(part(box(await render({ searchParams: { error: "wrong" } })), /<h2[^>]*>[\s\S]*?<\/h2>/))).toBe(TRY);
  });

  it("the old sentence is nowhere in the site's code", () => {
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
    const code = [...files("app"), ...files("lib")].filter((f) => /\.tsx?$/.test(f));
    expect(code.length).toBeGreaterThan(20);
    expect(code.filter((f) => readFileSync(f, "utf8").includes(OLD))).toEqual([]);
  });

  it("the line under the field says where to get the code (Step 115)", () => {
    const lines = [...box(html).matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => plain(m[1]));
    expect(lines.at(-1)).toBe("Needs an access code. Ask for one at contact@chinmaykashyap.com.");
  });
});

describe("bar 4: in five seconds, which part is the demo and which is the real thing", () => {
  it("under the headline, a link to the three examples, labelled as the demo", () => {
    expect(words(link(header(html), "#preview"))).toBe("The demo No code? Here is what it does Answered · Handed over · Billing");
  });

  it("next to it, a link to the code box, with the approved sentence", () => {
    expect(words(link(header(html), "#code"))).toBe(`Enter access code ${TRY}`);
  });

  it("the two come after the headline and the line on the idea, demo first", () => {
    const at = ["<h1", "asks for no more help within 48 hours", 'href="#preview"', 'href="#code"', "</header>"].map((mark) => html.indexOf(mark));
    expect(at.every((i) => i > -1)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it("the examples' own section is labelled as the demo, above its heading", () => {
    const top = part(main(html), /<section[^>]*id="preview"[\s\S]*?<\/h2>/);
    expect(words(top)).toBe("The demo No code? Here is what it does");
  });

  it("the code box no longer calls itself the private demo", () => {
    expect(plain(main(html))).not.toContain("private demo");
  });

  it("while the site is closed, nothing invites anyone to enter a code", async () => {
    vi.stubEnv("DEMO_ACCESS_CODE", undefined);
    const closed = await render();
    expect(link(closed, "#code")).toBe("");
    expect(plain(closed)).not.toContain(TRY);
    expect(link(header(closed), "#preview")).not.toBe("");
  });
});

describe("bar 6: no dead ends", () => {
  it("/access/enter opened directly goes to the front door and sets no cookie", () => {
    const response = enterGet();
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/access");
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("someone who already has the code gets the site's menu on the front door, with the way back", async () => {
    const nav = part(await render({ signedIn: true }), /<nav[^>]*aria-label="Demo pages"[\s\S]*?<\/nav>/);
    expect(link(nav, "/")).toContain(">About FirstLine</a>");
    expect(link(nav, "/demo")).toContain(">Customer view</a>");
  });

  it("someone without the code gets no menu", () => {
    expect(html).not.toContain("<nav");
  });
});
