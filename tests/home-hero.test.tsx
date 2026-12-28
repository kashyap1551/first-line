import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Home from "../app/page";
import { HERO } from "../lib/hero-example";

// Step 87: the home page, dark, with a hero card: a recorded conversation in the chat
// widget's own style. The question, answer and quote are a real reply from a committed
// eval report, word for word. Step 97 (16 Dec, Chinmay): the report is the Claude Sonnet 5.5
// comparison run of 15 Dec 2026 (docs/step-93/compare-sonnet.json), the model that now
// answers on the site; until then it was a Groq-era practice run of 8 Dec. The card's
// own words ("Example conversation", the receipt line, the line under it) are new
// words, "Chinmay via reviewer, 9 Dec". No AI is called: the card is plain markup.

const report = JSON.parse(readFileSync(new URL("../docs/step-93/compare-sonnet.json", import.meta.url), "utf8"));
const cases = JSON.parse(readFileSync(new URL("../evals/cases.json", import.meta.url), "utf8")).cases;
const row = report.rows.find((r: { id: string }) => r.id === "C10");
const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

const html = renderToStaticMarkup(<Home />);
const decode = (s: string) =>
  s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const text = (fragment: string) => decode(fragment.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").replace(/ ([.,:?])/g, "$1").trim();
const card = /<section[^>]*aria-label="Example conversation"[\s\S]*?<\/section>/.exec(html)?.[0] ?? "";

describe("the hero card's words come from the report", () => {
  it("the report row is the one the card is built on", () => {
    expect(report.meta).toMatchObject({ label: "step-93-sonnet", date: "2026-12-15", model: "claude-sonnet-5-5" });
    expect(row).toMatchObject({ outcome: "answered", verdict: "correct", cited_ids: ["A10"] });
  });

  // Worked out by hand from the report: the earlier model's reply began "To set up
  // automatic monthly billing" and the line under the card said 8 Dec 2026.
  it("is no longer the Groq-era reply of 8 Dec", () => {
    expect(HERO.answer.startsWith("Use recurring invoices: go to Invoices")).toBe(true);
    expect(text(html)).not.toContain("To set up automatic monthly billing");
    expect(text(html)).not.toContain("A real reply from a test run, 8 Dec 2026");
  });

  it("question, answer and quote, word for word", () => {
    expect(HERO.question).toBe(cases.find((c: { id: string }) => c.id === "C10").question);
    expect(HERO.answer).toBe(row.answer);
    expect(HERO.quote).toBe(row.quotes[0].quote);
    expect(HERO.articleId).toBe(row.quotes[0].article_id);
  });

  it("the page shows them, in the chat's order", () => {
    const shown = text(card);
    const at = [HERO.question, HERO.answer, HERO.quote, "A10", "Did this solve it?", "Yes"].map((part) => shown.indexOf(part));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });
});

describe("the hero card", () => {
  it("is a labelled region on the home page, in addition to the approved text", () => {
    expect(card).not.toBe("");
    expect(html).toContain("An AI support agent that answers from your help articles, hands over when unsure, and bills only when a customer confirms it helped.");
    expect(html).toContain("Built as a product-management portfolio project with a fictional company, Tallyfox.");
  });

  it("the quote has a left border in the accent colour, and its article id is in mono", () => {
    const quote = /<blockquote[^>]*>[\s\S]*?<\/blockquote>/.exec(card)?.[0] ?? "";
    expect(quote).toMatch(/class="[^"]*\bborder-l-2\b[^"]*\bborder-accent\b/);
    expect(card).toMatch(/<[a-z]+[^>]*class="[^"]*\bfont-mono\b[^"]*"[^>]*>A10<\/[a-z]+>/);
  });

  it("'Did this solve it?' with Yes pressed", () => {
    expect(card).toMatch(/role="group"[^>]*aria-label="Did this solve it\?"/);
    expect(card).toMatch(/<span[^>]*aria-current="true"[^>]*>Yes<\/span>/);
    expect(card).toMatch(/<span[^>]*>No<\/span>/);
  });

  it("the receipt line, and where the reply comes from", () => {
    expect(text(card)).toContain("Billed: 1 confirmed answer · Not billed: 0 waiting for a Yes or No");
    expect(text(html)).toContain("A real reply from a test run, 15 Dec 2026");
    // The note sits under the card, not inside it.
    expect(text(card)).not.toContain("A real reply from a test run");
  });

  it("is plain markup: no script, no form, no link to the AI", () => {
    expect(card).not.toMatch(/<script|<form|<button|<input|<textarea|\/api\//);
  });

  it("the Yes press and the receipt line carry the classes the one-off animation uses", () => {
    expect(card).toMatch(/class="[^"]*\bhero-yes\b/);
    expect(card).toMatch(/class="[^"]*\bhero-receipt\b/);
  });
});

describe("the home page's look", () => {
  it("is always dark, in two columns on a wide window", () => {
    expect(html).toMatch(/<div[^>]*class="[^"]*\btheme-dark\b/);
    expect(html).toMatch(/class="[^"]*\blg:grid-cols-2\b/);
  });

  it("the primary button is filled with the accent and has dark text; the links are as approved", () => {
    expect(html).toMatch(/<a[^>]*class="[^"]*\bbg-accent\b[^"]*\btext-on-accent\b[^"]*"[^>]*>Try the demo<\/a>|<a[^>]*href="\/demo"[^>]*class="[^"]*\bbg-accent\b[^>]*>Try the demo<\/a>/);
    expect(html).toMatch(/<a[^>]*href="\/how-it-works"[^>]*>How it&#x27;s measured<\/a>/);
    expect(html).toMatch(/<a[^>]*href="https:\/\/github.com\/kashyap1551\/first-line"[^>]*>See the code on GitHub<\/a>/);
  });

  it("depth: a soft green glow, a glass card and a fade at the bottom of the hero", () => {
    expect(html).toMatch(/class="[^"]*\bhero-glow\b/);
    expect(html).toMatch(/class="[^"]*\bhero-fade\b/);
    expect(html).toMatch(/class="[^"]*\bglass\b/);
    const rule = (name: string) => new RegExp(`\\.${name}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? "";
    expect(rule("hero-glow")).toMatch(/radial-gradient\([^;]*var\(--accent\)/);
    expect(rule("hero-fade")).toMatch(/linear-gradient\([^;]*var\(--bg\)/);
    expect(rule("glass")).toContain("backdrop-filter: blur(");
    expect(rule("glass")).toContain("-webkit-backdrop-filter: blur(");
    expect(rule("glass")).toMatch(/border:\s*1px solid var\(--line\)/);
    expect(rule("glass")).toMatch(/box-shadow:[^;]*inset/); // the faint inner highlight
  });

  it("has one footer, the shared one", () => {
    expect(html.match(/<footer/g)).toHaveLength(1);
  });
});
