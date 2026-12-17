import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { NextRequest } from "next/server";
import { getRewrittenUrl, isRewrite, unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as enterPost } from "../app/access/enter/route";
import { AccessGate } from "../app/access/gate-view";
import { POST as answerPost } from "../app/api/answer/route";
import ImpressumPage from "../app/impressum/page";
import PrivacyPage from "../app/privacy/page";
import { callGroq } from "../lib/groq";
import { SITE_METADATA } from "../lib/site-metadata";
import nextConfig from "../next.config";
import { config as proxyConfig, proxy } from "../proxy";

// The access gate in front of the whole site (owner decision 30 Nov, Step 37: PRD Q7).
// No network, no AI: lib/groq is replaced by a fake. Every code here is invented.

vi.mock("../lib/groq", () => ({ callGroq: vi.fn() }));
const fakeGroq = vi.mocked(callGroq);

const CODE = "invented-gate-code-for-tests-01"; // 31 characters
const NEW_CODE = "invented-gate-code-for-tests-02";
const WRONG = "invented-wrong-code-000000";
const SHORT = "only15chars-abc"; // 15 characters: too short
const SIXTEEN = "sixteen-chars-ok"; // exactly 16 characters: long enough
const SITE = "https://firstline.test";

// How the cookie value is derived (worked out by hand, not read from the code):
// HMAC-SHA256 with the access code as the key, over the fixed text "firstline_access v1",
// written as base64url. A new code gives a new value; the value never holds the code.
const cookieFor = (code: string) => createHmac("sha256", code).update("firstline_access v1").digest("base64url");
const THIRTY_DAYS = 30 * 24 * 60 * 60; // 2,592,000 seconds

// The gate wording, approved by Chinmay on 30 Nov, word for word. TEXT, which is the open code box's
// heading, was replaced in Step 112: approved by the reviewer (an AI), at the owner's request, 17 Dec 2026.
// TITLE is the heading only while the site is closed.
const TITLE = "FirstLine: private demo";
const TEXT = "To try FirstLine on your own questions, enter the access code.";
const LABEL = "Access code";
const BUTTON = "Enter";
const WRONG_MESSAGE = "That code didn't work. Check it and try again.";
const CLOSED = "The demo is closed right now.";
// Under the code box. Approved by the reviewer (an AI), at the owner's request, 17 Dec 2026 (Step 115).
const CONTACT = "Needs an access code. Ask for one at contact@chinmaykashyap.com.";
const FOOTER_TEXT =
  "FirstLine is a portfolio project by Chinmay Ramesh Kashyap. Tallyfox is an invented company. Nothing on this site is for sale. Not affiliated with FIRST LINE (firstline.cc). Impressum · Privacy Built by Chinmay Kashyap · Read the case study Still being built: this is an early version, and more features are on the way.";

const GATED_PAGES = ["/", "/demo", "/team", "/team/billing", "/how-it-works"];
const OPEN_PAGES = ["/impressum", "/privacy", "/access", "/access/enter", "/access/forget"];

const decode = (s: string) =>
  s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

/**
 * The visible text of the code box's section, one line per heading, paragraph, label or button.
 * Step 110: the page now starts with the public front door (tests/landing.test.tsx);
 * this reads only the code box.
 */
function mainLines(html: string): string[] {
  const main = /<section[^>]*id="code"[\s\S]*?<\/section>/.exec(html)?.[0] ?? "";
  return decode(main.replace(/<!-- -->/g, "").replace(/<(h2|p|label|button)(?=[\s>])/g, "\n<$1").replace(/<[^>]+>/g, ""))
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line !== "");
}

const footerText = (html: string) =>
  decode((/<footer[\s\S]*?<\/footer>/.exec(html)?.[0] ?? "").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .replace(/ ([.,)])/g, "$1")
    .trim();

const withCookie = (value?: string): Record<string, string> =>
  value === undefined ? {} : { cookie: `firstline_access=${value}` };

/** What the proxy does with a request: "open" (passes it on), a rewrite to the gate, or its own response. */
async function throughProxy(path: string, init: { method?: string; cookie?: string } = {}) {
  const response = await proxy(new NextRequest(`${SITE}${path}`, { method: init.method ?? "GET", headers: withCookie(init.cookie) }));
  return response;
}
const isOpen = (response: Response) => !isRewrite(response as never) && response.headers.get("x-middleware-next") === "1";

async function renderGate(searchParams: Record<string, string>) {
  return renderToStaticMarkup(await AccessGate({ searchParams: Promise.resolve(searchParams) }));
}

async function postCode(fields: Record<string, string>) {
  const response = await enterPost(new Request(`${SITE}/access/enter`, { method: "POST", body: new URLSearchParams(fields) }));
  return { status: response.status, location: response.headers.get("location"), setCookie: response.headers.get("set-cookie") };
}

// C06 "I want to stop my subscription" with a reply whose quote fails the check
// (the same fake reply as tests/api-answer.test.ts): handover quote_not_found.
const cases: { id: string; question: string }[] = JSON.parse(
  readFileSync(new URL("../evals/cases.json", import.meta.url), "utf8"),
).cases;
const C06 = cases.find((c) => c.id === "C06")!.question;
const FAKE_REPLY = JSON.stringify({
  status: "answered",
  language: "en",
  answer: "Go to Settings → Billing → Cancel plan.",
  cited_ids: ["A06"],
  quotes: [{ article_id: "A06", quote: "your account moves to the\n“Free plan”." }],
  handover_summary: "",
  unanswered: "",
  topic: "none",
});

async function askApi(cookie?: string) {
  const response = await answerPost(
    new Request(`${SITE}/api/answer`, {
      method: "POST",
      headers: { "content-type": "application/json", ...withCookie(cookie) },
      body: JSON.stringify({ question: C06 }),
    }),
  );
  return { status: response.status, body: await response.json() };
}

let consoleSpies: ReturnType<typeof vi.spyOn>[];
beforeEach(() => {
  vi.stubEnv("AI_ENABLED", "true");
  vi.stubEnv("DEMO_ACCESS_CODE", CODE);
  // These tests are about the answer step and its logging, with Groq replaced (Step 94: the
  // provider is pinned, so Claude's missing-key path and its log lines are not part of them).
  vi.stubEnv("AI_PROVIDER", "groq");
  vi.stubEnv("NODE_ENV", "test");
  fakeGroq.mockResolvedValue(FAKE_REPLY);
  consoleSpies = (["log", "info", "warn", "error", "debug"] as const).map((m) =>
    vi.spyOn(console, m).mockImplementation(() => {}),
  );
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  fakeGroq.mockReset();
});

const OPEN_GATE = [TEXT, LABEL, BUTTON, CONTACT];
const WRONG_GATE = [TEXT, WRONG_MESSAGE, LABEL, BUTTON, CONTACT];
const CLOSED_GATE = [TITLE, CLOSED, CONTACT];

describe("1. no DEMO_ACCESS_CODE: the site is closed to everyone", () => {
  beforeEach(() => vi.stubEnv("DEMO_ACCESS_CODE", undefined));

  it.each(GATED_PAGES)("1. no code: %s shows the closed message", async (path) => {
    const response = await throughProxy(path, { cookie: cookieFor(CODE) });
    expect(getRewrittenUrl(response as never)).toBe(`${SITE}/access?next=${encodeURIComponent(path)}`);
    const html = await renderGate({ next: path });
    expect(mainLines(html)).toEqual(CLOSED_GATE);
    expect(html).not.toContain("<form");
    expect(footerText(html)).toBe(FOOTER_TEXT);
  });

  it("1. no code: /api/answer gives 401 and makes no AI call", async () => {
    const viaProxy = await throughProxy("/api/answer", { method: "POST", cookie: cookieFor(CODE) });
    expect(viaProxy.status).toBe(401);
    expect(await viaProxy.json()).toEqual({ error: "access_code_needed" });
    expect(await askApi(cookieFor(CODE))).toEqual({ status: 401, body: { error: "access_code_needed" } });
    expect(fakeGroq).not.toHaveBeenCalled();
  });

  it("1. no code: posting any code sets no cookie and shows the closed gate", async () => {
    expect(await postCode({ code: CODE, next: "/team" })).toEqual({ status: 303, location: "/access", setCookie: null });
  });

  it("1. an empty DEMO_ACCESS_CODE is the same as none", async () => {
    vi.stubEnv("DEMO_ACCESS_CODE", "");
    expect(mainLines(await renderGate({}))).toEqual(CLOSED_GATE);
    expect((await askApi(cookieFor(""))).status).toBe(401);
  });
});

describe("2. a code shorter than 16 characters is treated exactly like no code", () => {
  beforeEach(() => vi.stubEnv("DEMO_ACCESS_CODE", SHORT));

  it.each(GATED_PAGES)("2. short code: %s shows the closed message", async (path) => {
    const response = await throughProxy(path, { cookie: cookieFor(SHORT) });
    expect(getRewrittenUrl(response as never)).toBe(`${SITE}/access?next=${encodeURIComponent(path)}`);
    expect(mainLines(await renderGate({ next: path }))).toEqual(CLOSED_GATE);
  });

  it("2. short code: /api/answer gives 401 and makes no AI call, even with its cookie", async () => {
    const viaProxy = await throughProxy("/api/answer", { method: "POST", cookie: cookieFor(SHORT) });
    expect(viaProxy.status).toBe(401);
    expect(await askApi(cookieFor(SHORT))).toEqual({ status: 401, body: { error: "access_code_needed" } });
    expect(fakeGroq).not.toHaveBeenCalled();
  });

  it("2. short code: posting the short code itself sets no cookie", async () => {
    expect(await postCode({ code: SHORT, next: "/team" })).toEqual({ status: 303, location: "/access", setCookie: null });
  });

  it("2. a code of exactly 16 characters is long enough", async () => {
    vi.stubEnv("DEMO_ACCESS_CODE", SIXTEEN);
    expect(mainLines(await renderGate({}))).toEqual(OPEN_GATE);
    expect((await postCode({ code: SIXTEEN, next: "/" })).setCookie).toContain(`firstline_access=${cookieFor(SIXTEEN)};`);
  });
});

describe("3. code set, no cookie", () => {
  it("3. no cookie: / shows the gate page", async () => {
    const response = await throughProxy("/");
    expect(getRewrittenUrl(response as never)).toBe(`${SITE}/access?next=%2F`);
    const html = await renderGate({ next: "/" });
    expect(mainLines(html)).toEqual(OPEN_GATE);
    const form = /<form[^>]*>/.exec(html)?.[0] ?? "";
    expect(form).toContain('method="post"');
    expect(form).toContain('action="/access/enter"');
    expect(html).toMatch(/<label[^>]*for="access-code"[^>]*>Access code<\/label>/);
    expect(html).toMatch(/<input[^>]*type="password"[^>]*id="access-code"[^>]*name="code"/);
    expect(html).toMatch(/<input[^>]*type="hidden"[^>]*name="next"[^>]*value="\/"/);
    expect(footerText(html)).toBe(FOOTER_TEXT);
  });

  it.each(GATED_PAGES)("3. no cookie: %s goes to the gate, remembering the page", async (path) => {
    expect(getRewrittenUrl((await throughProxy(path)) as never)).toBe(`${SITE}/access?next=${encodeURIComponent(path)}`);
  });

  it("3. no cookie: the asked-for page keeps its query (/demo?x=1)", async () => {
    expect(getRewrittenUrl((await throughProxy("/demo?x=1")) as never)).toBe(`${SITE}/access?next=%2Fdemo%3Fx%3D1`);
    expect(await renderGate({ next: "/demo?x=1" })).toMatch(/name="next"[^>]*value="\/demo\?x=1"/);
  });

  it("3. no cookie: /api/answer gives 401 and makes no AI call", async () => {
    const viaProxy = await throughProxy("/api/answer", { method: "POST" });
    expect(viaProxy.status).toBe(401);
    expect(await viaProxy.json()).toEqual({ error: "access_code_needed" });
    expect(await askApi()).toEqual({ status: 401, body: { error: "access_code_needed" } });
    expect(fakeGroq).not.toHaveBeenCalled();
  });
});

describe("4. wrong code posted", () => {
  it("4. wrong code: gate page with the wrong-code message; no cookie set", async () => {
    expect(await postCode({ code: WRONG, next: "/team" })).toEqual({
      status: 303,
      location: "/access?error=wrong&next=%2Fteam",
      setCookie: null,
    });
    const html = await renderGate({ error: "wrong", next: "/team" });
    expect(mainLines(html)).toEqual(WRONG_GATE);
    expect(html).toMatch(/name="next"[^>]*value="\/team"/);
  });

  it.each([
    ["an empty code", { code: "", next: "/team" }],
    ["no code field", { next: "/team" }],
    ["the code with one letter changed", { code: CODE.replace(/01$/, "02"), next: "/team" }],
    // "The code with a space added" was a wrong code until 30 Nov. Owner decision a)
    // (30 Nov, Step 38): spaces at the start and end are ignored, so it now counts as
    // right (see group 10). A space inside the code still counts as wrong:
    ["the code with a space inside it", { code: CODE.replace("gate-code", "gate code"), next: "/team" }],
    ["the cookie value instead of the code", { code: cookieFor(CODE), next: "/team" }],
  ])("4. %s counts as a wrong code", async (_, fields) => {
    expect(await postCode(fields)).toEqual({ status: 303, location: "/access?error=wrong&next=%2Fteam", setCookie: null });
  });
});

describe("5. right code posted", () => {
  it("5. right code: cookie set with the flags, value is not the code, back to the asked-for page", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const { status, location, setCookie } = await postCode({ code: CODE, next: "/team/billing" });
    expect(status).toBe(303);
    expect(location).toBe("/team/billing");
    expect(setCookie).toBe(`firstline_access=${cookieFor(CODE)}; Path=/; Max-Age=${THIRTY_DAYS}; HttpOnly; SameSite=Lax; Secure`);
    expect(setCookie).not.toContain(CODE);
  });

  it("5. right code outside production: the same cookie without Secure (so it works on http://localhost)", async () => {
    const { setCookie } = await postCode({ code: CODE, next: "/" });
    expect(setCookie).toBe(`firstline_access=${cookieFor(CODE)}; Path=/; Max-Age=${THIRTY_DAYS}; HttpOnly; SameSite=Lax`);
  });

  it.each([
    ["/demo?x=1", "/demo?x=1"],
    ["/team/billing", "/team/billing"],
    ["/", "/"],
  ])("5. a target on this site is kept: %s → %s", async (next, expected) => {
    expect((await postCode({ code: CODE, next })).location).toBe(expected);
  });

  it.each([
    "https://evil.example/steal",
    "http://firstline.test.evil.example/",
    "//evil.example/x",
    "/\\evil.example",
    "\\\\evil.example",
    "/.//evil.example",
    "/\t/evil.example",
    "javascript:alert(1)",
    "evil.example/x",
    "",
    "/access",
    "/access/enter",
  ])("5. an outside or odd target goes to / instead: %j", async (next) => {
    const { location, setCookie } = await postCode({ code: CODE, next });
    expect(location).toBe("/");
    expect(setCookie).toContain(`firstline_access=${cookieFor(CODE)};`);
  });

  it("5. no target at all goes to /", async () => {
    expect((await postCode({ code: CODE })).location).toBe("/");
  });
});

describe("6. valid cookie", () => {
  it.each([...GATED_PAGES, "/demo?x=1"])("6. valid cookie: %s loads", async (path) => {
    expect(isOpen(await throughProxy(path, { cookie: cookieFor(CODE) }))).toBe(true);
  });

  it("6. valid cookie: /api/answer passes the gate and works as today", async () => {
    expect(isOpen(await throughProxy("/api/answer", { method: "POST", cookie: cookieFor(CODE) }))).toBe(true);
    expect(await askApi(cookieFor(CODE))).toEqual({
      status: 200,
      body: { outcome: "handover", reason: "quote_not_found", summary: C06 },
    });
    expect(fakeGroq).toHaveBeenCalledTimes(2); // one quote retry (Step 83)
  });

  it("6. valid cookie among other cookies still works", async () => {
    const response = await proxy(
      new NextRequest(`${SITE}/team`, { headers: { cookie: `a=1; firstline_access=${cookieFor(CODE)}; b=2` } }),
    );
    expect(isOpen(response)).toBe(true);
  });
});

describe("7. a cookie made with an old code, after the code changes", () => {
  beforeEach(() => vi.stubEnv("DEMO_ACCESS_CODE", NEW_CODE));

  it("7. old cookie: pages show the gate, as with no cookie", async () => {
    for (const path of GATED_PAGES) {
      expect(getRewrittenUrl((await throughProxy(path, { cookie: cookieFor(CODE) })) as never)).toBe(
        `${SITE}/access?next=${encodeURIComponent(path)}`,
      );
    }
    expect(mainLines(await renderGate({ next: "/" }))).toEqual(OPEN_GATE);
  });

  it("7. old cookie: /api/answer gives 401 and makes no AI call", async () => {
    expect((await throughProxy("/api/answer", { method: "POST", cookie: cookieFor(CODE) })).status).toBe(401);
    expect(await askApi(cookieFor(CODE))).toEqual({ status: 401, body: { error: "access_code_needed" } });
    expect(fakeGroq).not.toHaveBeenCalled();
  });

  it("7. the new code's cookie works", async () => {
    expect(isOpen(await throughProxy("/team", { cookie: cookieFor(NEW_CODE) }))).toBe(true);
  });

  it.each([
    ["the code itself as the cookie", NEW_CODE],
    ["an empty cookie", ""],
    ["a made-up cookie", "abc"],
    ["the right cookie with one character changed", cookieFor(NEW_CODE).slice(0, -1) + (cookieFor(NEW_CODE).endsWith("A") ? "B" : "A")],
  ])("7. %s is treated as no cookie", async (_, value) => {
    expect(isRewrite((await throughProxy("/team", { cookie: value })) as never)).toBe(true);
    expect((await askApi(value)).status).toBe(401);
  });
});

describe("8. /impressum and /privacy open without the code", () => {
  it.each([
    ["code set", CODE],
    ["no code", undefined],
  ])("8. %s: /impressum, /privacy and the gate itself open without a cookie", async (_, code) => {
    vi.stubEnv("DEMO_ACCESS_CODE", code);
    for (const path of OPEN_PAGES) expect(isOpen(await throughProxy(path))).toBe(true);
  });

  it.each([
    ["/impressum", ImpressumPage],
    ["/privacy", PrivacyPage],
  ])("8. %s shows the normal footer", (_, Page) => {
    expect(footerText(renderToStaticMarkup(<Page />))).toBe(FOOTER_TEXT);
  });

  it.each([
    ["/_next/static/chunks/main.js", false],
    ["/_next/image?url=%2Fnext.svg&w=64&q=75", false],
    ["/favicon.ico", false],
    ["/next.svg", false],
    ["/", true],
    ["/demo", true],
    ["/team/billing", true],
    ["/api/answer", true],
    ["/api/answer.svg", true],
    ["/impressum", true],
  ])("8. the gate runs on %s: %s", (url, runs) => {
    expect(unstable_doesMiddlewareMatch({ config: proxyConfig, nextConfig, url })).toBe(runs);
  });
});

describe("9. every page has noindex", () => {
  it("9. the site-wide metadata says index false, follow false", () => {
    expect(SITE_METADATA.robots).toEqual({ index: false, follow: false });
  });

  it("9. the root layout uses the site-wide metadata", () => {
    const layout = readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8");
    expect(layout).toContain("export const metadata: Metadata = SITE_METADATA;");
  });

  it.each(["demo", "how-it-works", "impressum", "privacy", "team", "team/billing", "access"])(
    "9. app/%s/page.tsx doesn't set its own robots (it would replace the noindex)",
    (page) => {
      expect(readFileSync(new URL(`../app/${page}/page.tsx`, import.meta.url), "utf8")).not.toMatch(/robots/i);
    },
  );

  it("9. every response also carries X-Robots-Tag: noindex, nofollow", async () => {
    // Since Step 43 the same rule also carries the security headers (pinned in full in
    // tests/security-headers.test.ts); here only the noindex header is checked.
    const rules = (await nextConfig.headers?.()) ?? [];
    expect(rules).toHaveLength(1);
    expect(rules[0].source).toBe("/:path*");
    expect(rules[0].headers).toContainEqual({ key: "X-Robots-Tag", value: "noindex, nofollow" });
  });
});

describe("10. spaces, tabs and line breaks at the start and end are ignored (owner decision a, 30 Nov)", () => {
  it.each([
    ["the code with a space added at the end", `${CODE} `],
    ["the code with a space before it", ` ${CODE}`],
    ["the code with several spaces on both sides", `   ${CODE}   `],
    ["the code with a tab before it", `\t${CODE}`],
    ["the code with a line break after it", `${CODE}\n`],
    ["the code with Windows line breaks on both sides", `\r\n${CODE}\r\n`],
    ["the code with a mix of tab, space and line break", `\t ${CODE} \n`],
  ])("10. %s counts as the right code", async (_, typed) => {
    expect(await postCode({ code: typed, next: "/team" })).toEqual({
      status: 303,
      location: "/team",
      setCookie: `firstline_access=${cookieFor(CODE)}; Path=/; Max-Age=${THIRTY_DAYS}; HttpOnly; SameSite=Lax`,
    });
  });

  it.each([
    ["a space inside the code", CODE.replace("gate-code", "gate code")],
    ["a tab inside the code", CODE.replace("gate-code", "gate\tcode")],
    ["a line break inside the code", CODE.replace("gate-code", "gate\ncode")],
    ["only spaces", "                                "],
  ])("10. %s still counts as wrong", async (_, typed) => {
    expect(await postCode({ code: typed, next: "/team" })).toEqual({
      status: 303,
      location: "/access?error=wrong&next=%2Fteam",
      setCookie: null,
    });
  });

  it("10. DEMO_ACCESS_CODE itself is trimmed: the typed code and the cookie use the trimmed code", async () => {
    vi.stubEnv("DEMO_ACCESS_CODE", `  ${CODE}\n`);
    expect(mainLines(await renderGate({}))).toEqual(OPEN_GATE);
    expect((await postCode({ code: CODE, next: "/" })).setCookie).toContain(`firstline_access=${cookieFor(CODE)};`);
    expect(isOpen(await throughProxy("/team", { cookie: cookieFor(CODE) }))).toBe(true);
    expect((await askApi(cookieFor(CODE))).status).toBe(200);
    // A cookie made from the untrimmed text is not valid.
    expect(isRewrite((await throughProxy("/team", { cookie: cookieFor(`  ${CODE}\n`) })) as never)).toBe(true);
    expect((await askApi(cookieFor(`  ${CODE}\n`))).status).toBe(401);
  });

  it("10. the 16-character minimum applies after trimming: 15 characters plus spaces is still too short", async () => {
    vi.stubEnv("DEMO_ACCESS_CODE", `  ${SHORT}  `); // 19 characters before trimming, 15 after
    expect(mainLines(await renderGate({}))).toEqual(CLOSED_GATE);
    expect(await postCode({ code: SHORT, next: "/team" })).toEqual({ status: 303, location: "/access", setCookie: null });
    expect((await askApi(cookieFor(SHORT))).status).toBe(401);
    expect(fakeGroq).not.toHaveBeenCalled();
  });

  it("10. exactly 16 characters after trimming is long enough", async () => {
    vi.stubEnv("DEMO_ACCESS_CODE", `\t${SIXTEEN} `);
    expect(mainLines(await renderGate({}))).toEqual(OPEN_GATE);
    expect((await postCode({ code: SIXTEEN, next: "/" })).setCookie).toContain(`firstline_access=${cookieFor(SIXTEEN)};`);
  });

  it("10. a DEMO_ACCESS_CODE of only spaces is the same as none", async () => {
    vi.stubEnv("DEMO_ACCESS_CODE", "                    "); // 20 spaces
    expect(mainLines(await renderGate({}))).toEqual(CLOSED_GATE);
    expect(await postCode({ code: "                    ", next: "/team" })).toEqual({ status: 303, location: "/access", setCookie: null });
  });
});

describe("the code and the cookie value are never logged", () => {
  it("a full visit (gate, wrong code, right code, pages, API) logs nothing", async () => {
    await throughProxy("/team");
    await postCode({ code: WRONG, next: "/team" });
    await postCode({ code: CODE, next: "/team" });
    await throughProxy("/team", { cookie: cookieFor(CODE) });
    await throughProxy("/api/answer", { method: "POST" });
    await askApi();
    for (const spy of consoleSpies) expect(spy).not.toHaveBeenCalled();
  });
});

describe("the eval runner doesn't go through the gate", () => {
  it("scripts/eval.ts and scripts/eval-runner.ts call lib/answer directly, never the site", () => {
    for (const file of ["../scripts/eval.ts", "../scripts/eval-runner.ts"]) {
      const source = readFileSync(new URL(file, import.meta.url), "utf8");
      expect(source).not.toMatch(/from "\.\.\/(app|proxy)/);
      expect(source).not.toMatch(/\bfetch\(|api\/answer|DEMO_ACCESS_CODE/);
    }
    expect(readFileSync(new URL("../scripts/eval-runner.ts", import.meta.url), "utf8")).toContain(
      'import { answerQuestion, type CallAi, type CheckFailure } from "../lib/answer";',
    );
  });
});
