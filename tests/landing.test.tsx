import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AccessGate } from "../app/access/gate-view";
import { SiteFooter } from "../app/components/site-footer";
import InsightsPage from "../app/insights/page";
import NotFound from "../app/not-found";
import { frontDoorDraftLines } from "../lib/site-copy";

// Step 110: the public front door. The pass bars are in docs/rounds/STEP-110.md, written first, and in
// docs/rounds/STEP-110b.md for the approved words and the removal of the three old screenshots.
// Everything expected here is copied by hand from the saved reports, the site's approved
// wording or the bars; nothing is read back from the new code. No network, no AI.

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const json = (file: string) => JSON.parse(read(file));

const decode = (s: string) =>
  s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
/** The text of some HTML, tags removed and nothing put in their place. */
const plain = (html: string) => decode(html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
/** The visible words of some HTML, one space where a tag was. */
const words = (html: string) =>
  decode(html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").replace(/ ([.,:;?)])/g, "$1").replace(/\( /g, "(").trim();

const render = async (searchParams: Record<string, string> = {}) =>
  renderToStaticMarkup(await AccessGate({ searchParams: Promise.resolve(searchParams) }));
/** The HTML from one marker up to the next (or to the end of <main>). */
function between(html: string, from: string, to: string): string {
  const start = html.indexOf(from);
  expect(start, `${from} is on the page`).toBeGreaterThan(-1);
  const end = html.indexOf(to, start);
  expect(end, `${to} comes after ${from}`).toBeGreaterThan(start);
  return html.slice(start, end);
}

let html: string;
let examples: string;
beforeEach(async () => {
  vi.stubEnv("DEMO_ACCESS_CODE", "invented-gate-code-for-tests-01");
  html = await render();
  examples = html.includes('id="code"') ? html.slice(html.indexOf('id="preview"'), html.indexOf('id="code"')) : "";
});
afterEach(() => vi.unstubAllEnvs());

describe("bar 1: the order of the front door", () => {
  it("headline, the line on the idea, the three examples, the code box, then the footer", () => {
    const at = ["<h1", "asks for no more help within 48 hours", 'id="preview"', 'id="code"', 'id="access-code"', "<footer"].map((mark) =>
      html.indexOf(mark),
    );
    expect(at.every((i) => i > -1)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it("has one h1, and it is the headline", () => {
    const all = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => plain(m[1]));
    expect(all).toEqual(["AI support that bills only when the customer says it helped"]);
  });

  it("the three examples are Answered, Handed over and Billing, in that order", () => {
    expect([...examples.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => plain(m[1]))).toEqual(["Answered", "Handed over", "Billing"]);
  });

  it("the code box does not grab the cursor on arrival (that would scroll past the page)", () => {
    const input = /<input[^>]*id="access-code"[^>]*>/.exec(html)?.[0] ?? "";
    expect(input).not.toBe("");
    expect(input).not.toMatch(/autofocus/i);
  });

  it("is all there when the demo is closed, too", async () => {
    vi.stubEnv("DEMO_ACCESS_CODE", undefined);
    const closed = await render();
    expect(closed).toContain("The demo is closed right now.");
    expect(closed).not.toContain("<form");
    for (const mark of ["<h1", 'id="preview"', "€18.00", 'id="code"']) expect(closed).toContain(mark);
  });
});

describe("bar 2: the line on the idea", () => {
  it("says the four things, word for word", () => {
    const line = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => plain(m[1])).find((text) => text.includes("48 hours of its first answer as resolved"));
    expect(line).toBe(
      "FirstLine answers from your help articles, hands hard cases to a person, and bills only when the customer clicks Yes. Fin, Intercom's AI support agent, counts a customer who asks for no more help within 48 hours of its first answer as resolved (Fin's pricing help page).",
    );
  });

  it("the Fin claim links to Fin's own pricing help page", () => {
    const link = /<a[^>]*>Fin&#x27;s pricing help page<\/a>/.exec(html)?.[0] ?? "";
    expect(link).toContain('href="https://fin.ai/help/en/articles/13975800"');
  });
});

describe("bar 3: the answered question is a saved reply", () => {
  const report = json("docs/step-93/compare-sonnet.json");
  const row = report.rows.find((r: { id: string }) => r.id === "C10");
  const question: string = json("evals/cases.json").cases.find((c: { id: string }) => c.id === "C10").question;

  it("it comes from the Claude Sonnet 5.5 run of 15 Dec, which scored it correct", () => {
    expect(report.meta).toMatchObject({ date: "2026-12-15", model: "claude-sonnet-5-5" });
    expect(row).toMatchObject({ outcome: "answered", verdict: "correct", cited_ids: ["A10"] });
  });

  it("question, answer and quote are on the page word for word", () => {
    const shown = words(examples);
    expect(question).toBe("How do I bill a client every month automatically?");
    for (const part of [question, row.answer, row.quotes[0].quote]) expect(shown).toContain(part);
  });

  it("the quote is checked: it is a sentence of help article A10, word for word", () => {
    const article = between(read("content/help-center.md"), "## A10 | Recurring invoices", "## A11 |");
    expect(row.quotes[0].quote).toBe("Choose the client, the line items and how often to bill: weekly, monthly, quarterly or yearly.");
    expect(article).toContain(row.quotes[0].quote);
  });

  it("Yes is shown pressed, and the page says the Yes is invented", () => {
    expect(examples).toMatch(/<span[^>]*aria-current="true"[^>]*>Yes<\/span>/);
    expect(words(examples)).toContain("A real reply from a test run, 15 Dec 2026");
    expect(words(examples)).toContain("The Yes is invented for the demo.");
  });

  it("the card stands still here: the one-off animation belongs to the home page", () => {
    expect(examples).not.toMatch(/\bhero-yes\b|\bhero-receipt\b/);
  });
});

describe("bar 4: the hard-rule handover is a saved result", () => {
  it("the 15 Dec run records C29 as handed over by the billing rule, with no AI call", () => {
    const row = json("docs/step-93/compare-sonnet.json").rows.find((r: { id: string }) => r.id === "C29");
    expect(row).toMatchObject({ outcome: "handover", reason: "billing_dispute", rule: "billing_dispute", aiCalls: 0, verdict: "correct" });
  });

  it("the page shows the question, the site's reply to the customer and the site's reason line", () => {
    const question = json("evals/cases.json").cases.find((c: { id: string }) => c.id === "C29").question;
    expect(question).toBe("I was charged twice this month, please refund me");
    const shown = words(examples);
    const at = [
      question,
      "Handed to the team",
      "I've passed your question to the Tallyfox team. They reply Monday to Friday, 9:00–17:00 CET, within 1 business day.",
      "Demo note: Hard rule: billing disputes and refunds always go to a person (no AI used).",
      "A real result from the same test run, 15 Dec 2026",
    ].map((part) => shown.indexOf(part));
    expect(at.every((i) => i > -1)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });
});

describe("bar 5: one month, billed both ways", () => {
  // Worked out by hand in docs/rounds/STEP-110.md: 59 answers are five tens and nine more,
  // and every ten is 6 Yes, 1 No, 3 silent, so 36 Yes and 17 silent.
  it("the saved run of 10 Dec has 59 answered, 44 handed over, 7 off-topic and 15 that are not counted", () => {
    const rows: { outcome: string }[] = json("docs/evals/2026-12-10-v3-counted-2.json").rows;
    const count = (...outcomes: string[]) => rows.filter((r) => outcomes.includes(r.outcome)).length;
    expect([rows.length, count("answered"), count("handover"), count("declined"), count("clarify", "smalltalk")]).toEqual([125, 59, 44, 7, 15]);
  });

  it.each([
    ["the price, marked as an assumption", "Price per resolution: €0.50"],
    ["what the price is", "Our assumption to test, not a market price"],
    ["confirmed only", "Confirmed only (FirstLine) €18.00 36 resolved × €0.50"],
    [
      "silence counts too",
      "Silence counts too (the rule of Fin, Intercom's AI support agent: a chat counts as resolved if no more help is asked for within 48 hours) €26.50 (36 resolved + 17 waiting) × €0.50",
    ],
    ["the gap", "€8.50 of this bill (32%) is for chats nobody confirmed."],
    [
      "where the month comes from",
      "The questions and replies come from the test run of 10 December. The days and the Yes/No clicks are invented for the demo. Greetings and one-word messages are not counted.",
    ],
  ])("%s: %s", (_, expected) => {
    expect(words(examples)).toContain(expected);
  });

  it("is the month /insights shows: the same 36 confirmed and 17 waiting", () => {
    const insights = words(renderToStaticMarkup(<InsightsPage />));
    expect(insights).toContain("Customer confirmed Yes 36");
    expect(insights).toContain("Waiting for a Yes or No 17");
  });
});

describe("bar 6: nothing on the front door can call anything", () => {
  it("no script, no /api address, and the only form is the code box's", () => {
    const main = /<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? "";
    expect(main).not.toMatch(/<script|\/api\/|fetch\(/);
    expect([...main.matchAll(/<form[^>]*action="([^"]+)"/g)].map((m) => m[1])).toEqual(["/access/enter"]);
  });
});

describe("bar 8: after a wrong code", () => {
  it("the code box takes the cursor, which brings the message on screen", async () => {
    const wrong = await render({ error: "wrong", next: "/team" });
    expect(wrong).toContain("That code didn&#x27;t work. Check it and try again.");
    expect(/<input[^>]*id="access-code"[^>]*>/.exec(wrong)?.[0]).toMatch(/autofocus/i);
  });
});

describe("bar 9: the footer line (approved by the reviewer (an AI), at the owner's request, 16 Dec 2026)", () => {
  const LINE = "Built by Chinmay Kashyap · Read the case study";
  const paragraphs = (markup: string) => [...markup.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => plain(m[1]));

  it.each([
    ["the shared footer", () => renderToStaticMarkup(<SiteFooter />)],
    ["/insights", () => renderToStaticMarkup(<InsightsPage />)],
    ["the page for an address that does not exist", () => renderToStaticMarkup(<NotFound />)],
  ])("%s has it, word for word", (_, page) => {
    const footer = /<footer[\s\S]*?<\/footer>/.exec(page())?.[0] ?? "";
    expect(paragraphs(footer)).toContain(LINE);
  });

  it("the front door has it", () => {
    expect(paragraphs(/<footer[\s\S]*?<\/footer>/.exec(html)?.[0] ?? "")).toContain(LINE);
  });

  it("'Read the case study' is the link to the case study", () => {
    const link = /<a[^>]*>Read the case study<\/a>/.exec(renderToStaticMarkup(<SiteFooter />))?.[0] ?? "";
    expect(link).toContain('href="https://chinmaykashyap.com/work/firstline/case-study"');
  });
});

describe("bar 10: the contact line (approved by the reviewer (an AI), at the owner's request, 17 Dec 2026, Step 115)", () => {
  it("is word for word, right after the code box", () => {
    const section = between(html, 'id="code"', "</main>");
    const line = [...section.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => plain(m[1])).at(-1);
    expect(line).toBe("Needs an access code. Ask for one at contact@chinmaykashyap.com.");
    expect(section.indexOf("</form>")).toBeLessThan(section.indexOf("Needs an access code."));
  });

  it("the address is a mail link, without the full stop", () => {
    expect(html).toMatch(/<a[^>]*href="mailto:contact@chinmaykashyap\.com"[^>]*>contact@chinmaykashyap\.com<\/a>\./);
  });

  it("the old address is nowhere in the site's code", () => {
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
    const holding = [...files("app"), ...files("lib")].filter((f) => /\.tsx?$/.test(f) && readFileSync(f, "utf8").includes("chinmay@chinmaykashyap.com"));
    expect(holding).toEqual([]);
  });
});

describe("the old screenshots are gone, and the README's link lands on the examples (Step 110b)", () => {
  it("no picture and no heading for them; the code box's section is the last on the page", () => {
    expect(html).not.toMatch(/<img|<figure|\/preview\/|id="screens"/);
    expect(plain(html)).not.toContain("Screens from the live demo");
    const main = /<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? "";
    expect(main).toMatch(/<section[^>]*id="code"(?:(?!<section)[\s\S])*<\/section><\/main>$/);
  });

  it("#preview is the section with the examples", () => {
    expect(read("README.md")).toContain("[See it without a code](https://first-line-sand.vercel.app/access#preview)");
    expect(words(examples)).toContain("No code? Here is what it does");
    expect(examples).toContain("€18.00");
  });
});

describe("the front door's words are approved: no DRAFT mark is left (Step 110b)", () => {
  // Approved by the reviewer (an AI), at the owner's request, 16 Dec 2026. The fifth draft, a heading, went with the screenshots.
  it("nothing on the page says DRAFT, and the launch check is given nothing to flag", () => {
    expect(plain(html)).not.toContain("DRAFT");
    expect(frontDoorDraftLines()).toEqual([]);
  });

  it("the footer says no DRAFT either", () => {
    expect(plain(renderToStaticMarkup(<SiteFooter />))).not.toContain("DRAFT");
  });
});
