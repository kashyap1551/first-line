import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as forgetGet, POST as forgetPost } from "../app/access/forget/route";
import { AccessGate } from "../app/access/gate-view";
import { OPEN_PATHS } from "../lib/access";
import { questionsLeftText, UI } from "../lib/chat-messages";
import { HOW_IT_WORKS, PRIVACY } from "../lib/site-copy";

// Step 115, bars 3, 4 and 5: the front door for someone whose access code is already saved, "Forget the
// code", and the chat's words. The pass bars are in docs/rounds/STEP-115.md, written first. Every sentence
// is copied by hand from Chinmay's brief (approved by the reviewer (an AI), at the owner's request,
// 17 Dec 2026). Every code here is invented. No network, no AI.

const ENTERED = "Access code entered: your questions get real AI answers.";
const ASK = "Ask your own questions";
const FORGET = "Forget the code";

const decode = (s: string) =>
  s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const plain = (html: string) => decode(html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
const part = (html: string, pattern: RegExp) => pattern.exec(html)?.[0] ?? "";

const render = async (signedIn: boolean, params: Record<string, string> = {}) =>
  renderToStaticMarkup(await AccessGate({ searchParams: Promise.resolve(params), signedIn }));

beforeEach(() => vi.stubEnv("DEMO_ACCESS_CODE", "invented-gate-code-for-tests-01"));
afterEach(() => vi.unstubAllEnvs());

describe("bar 3: the front door with the code", () => {
  it("says so directly under the headline", async () => {
    const html = await render(true);
    expect(html).toMatch(/<\/h1>\s*<p[^>]*>Access code entered: your questions get real AI answers\.<\/p>/);
  });

  it("the main button says 'Ask your own questions' and opens the chat", async () => {
    const header = part(await render(true), /<header[\s\S]*?<\/header>/);
    expect(plain(part(header, /<a[^>]*href="\/demo"[^>]*>[\s\S]*?<\/a>/))).toBe(ASK);
    expect(header).not.toContain('href="#code"');
    expect(plain(header)).not.toContain("enter the access code");
  });

  it("the link to the examples stays", async () => {
    expect(part(await render(true), /<header[\s\S]*?<\/header>/)).toContain('href="#preview"');
  });

  it("there is no code box and no line about asking for a code", async () => {
    const html = await render(true);
    expect(html).not.toContain('id="code"');
    expect(html).not.toContain('id="access-code"');
    expect(plain(html)).not.toContain("Needs an access code.");
  });

  it("there is no code box after ?error=wrong either", async () => {
    expect(await render(true, { error: "wrong" })).not.toContain('id="access-code"');
  });

  it("'Forget the code' posts to /access/forget", async () => {
    const form = part(await render(true), /<form[^>]*action="\/access\/forget"[\s\S]*?<\/form>/);
    expect(form).toMatch(/method="post"/);
    expect(plain(part(form, /<button[^>]*type="submit"[^>]*>[\s\S]*?<\/button>/))).toBe(FORGET);
  });

  it.each([
    ["as a visitor arrives", {}],
    ["after a wrong code", { error: "wrong" }],
  ])("without the code (%s): none of it, and the code box is there", async (_, params) => {
    const html = await render(false, params as Record<string, string>);
    for (const words of [ENTERED, ASK, FORGET]) expect(plain(html), words).not.toContain(words);
    expect(html).toContain('id="access-code"');
  });
});

describe("bar 4: /access/forget", () => {
  const post = (cookie?: string) =>
    forgetPost(new Request("https://firstline.test/access/forget", { method: "POST", headers: cookie ? { cookie } : {} }));

  it("with the cookie: deletes it and goes to the code box", () => {
    vi.stubEnv("NODE_ENV", "test");
    const response = post("firstline_access=an-invented-value");
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/access#code");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("set-cookie")).toBe("firstline_access=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax");
  });

  it("in production the deleting cookie is Secure, like the one it deletes", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(post("firstline_access=an-invented-value").headers.get("set-cookie")).toBe(
      "firstline_access=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax; Secure",
    );
  });

  it.each([
    ["no cookie at all (what a form on another site sends)", undefined],
    ["only some other cookie", "theme=dark"],
  ])("%s: deletes nothing", (_, cookie) => {
    const response = post(cookie);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/access");
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("opening the address deletes nothing", () => {
    const response = forgetGet();
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/access");
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("the gate lets the route through, also with a cookie that is no longer valid", () => {
    expect(OPEN_PATHS).toContain("/access/forget");
  });
});

describe("bar 5: the chat's words", () => {
  it("the header line", () => {
    expect(UI.notice).toBe("Real AI answers, using the help centre of an invented company (Tallyfox). Don't type personal information.");
  });

  it.each([20, 19, 1, 0])("the counter with %i left has no 'demo' in it", (left) => {
    expect(questionsLeftText(left)).toBe(`${left} of 20 questions left today`);
  });

  it("the button", () => {
    expect(UI.clear).toBe("Clear this chat");
  });

  it("the note label in the chat", () => {
    expect(UI.handledNote).toBe("How this was handled");
  });

  it("'Demo note' is still the label on the front door's examples", async () => {
    const html = await render(false);
    const examples = plain(html.slice(html.indexOf('<section id="preview"'), html.indexOf('<section id="code"')));
    expect(examples).toContain("Demo note: Hard rule: billing disputes and refunds always go to a person (no AI used).");
    expect(examples).not.toContain("How this was handled");
  });

  it("the privacy page and How it works name the button by its new name", () => {
    const words = JSON.stringify([PRIVACY, HOW_IT_WORKS]);
    expect(words).not.toContain("Clear demo data");
    expect(words.split("Clear this chat").length - 1).toBe(4);
  });
});
