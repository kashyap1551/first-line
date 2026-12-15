import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_PROVIDER } from "../lib/ai-config";
import { draftLines, HOW_IT_WORKS, PRIVACY, privacyText } from "../lib/site-copy";

// Step 94: the site must not answer on Claude with the old privacy text. The privacy page and the
// how-it-works Privacy list name Anthropic, say what Anthropic says about the data, and mark every
// new sentence DRAFT until Chinmay approves it. Each fact rests on docs/legal/anthropic-facts-2026-12-15.md.

const facts = readFileSync(new URL("../docs/legal/anthropic-facts-2026-12-15.md", import.meta.url), "utf8");

/** One line per paragraph or list item of the how-it-works Privacy section. */
const howItWorksPrivacy = HOW_IT_WORKS.sections
  .filter((section) => section.heading === "Privacy")
  .flatMap((section) => section.blocks.flatMap((block) => (block.kind === "bullets" ? block.items : [])));

const sentences = (line: string) => line.split(/(?<=[.!?])\s+(?=[A-Z])/);
const privacyLines = privacyText().split("\n");

describe("the privacy text names who answers", () => {
  it("while Claude is the default provider, /privacy names Anthropic, its model and Groq as the backup", () => {
    expect(DEFAULT_PROVIDER).toBe("anthropic");
    const text = privacyText();
    expect(text).toContain("Anthropic, for the AI answer.");
    expect(text).toContain("Claude Sonnet 5.5");
    expect(text).toContain("Groq, only as a backup.");
    expect(text).toContain("our daily limit of questions for Anthropic is used up");
  });

  it("the how-it-works Privacy list names Anthropic and says Groq is only the backup", () => {
    const text = howItWorksPrivacy.join("\n");
    expect(text).toContain("sent to Anthropic (the AI provider, with its model Claude Sonnet 5.5)");
    expect(text).toContain("If Anthropic can't answer, the same request goes to Groq instead");
    expect(text).not.toContain("sent to Groq (the AI provider)");
  });

  it("no sentence still says the AI provider is Groq alone", () => {
    for (const line of [...privacyLines, ...howItWorksPrivacy]) {
      expect(line).not.toContain("sent to Groq (the AI provider)");
      expect(line).not.toContain("Groq, for the AI answer");
      expect(line).not.toContain("no question goes to Groq while the demo is paused");
    }
  });
});

describe("what the page says Anthropic does with the data (each line is in the facts record)", () => {
  const text = privacyText();

  it("says it deletes data within 30 days, and may keep flagged content up to 2 years", () => {
    expect(text).toContain("within 30 days");
    expect(text).toContain("flag as breaking its usage policy may be kept for up to 2 years");
    expect(facts).toContain("within 30 days of receipt or generation");
    expect(facts).toContain("up to 2 years");
  });

  it("says it does not train on API data by default", () => {
    expect(text).toContain("doesn't use data sent through its API to train its models by default");
    expect(facts).toContain("By default, we will not use your inputs or outputs from our commercial products");
  });

  it("says where it processes and stores data", () => {
    expect(text).toContain("it names the US, Europe, Asia and Australia");
    expect(text).toContain("it stores data in the US");
    expect(facts).toContain("select countries in the US, Europe, Asia and Australia");
    expect(facts).toContain("data is stored in the US");
  });

  it("says the transfers rest on standard contractual clauses in Anthropic's data processing terms", () => {
    expect(text).toContain("for this it relies on the EU's standard contractual clauses, which are part of its data processing terms");
    expect(facts).toContain("SCCs Module Two");
  });

  it("never claims Zero Data Retention with Anthropic, and never claims the Data Privacy Framework for it", () => {
    for (const sentence of [...privacyLines, ...howItWorksPrivacy].flatMap(sentences)) {
      if (sentence.includes("Anthropic") && sentence.includes("Zero Data Retention")) expect(sentence).toContain("have not agreed");
      if (sentence.includes("Anthropic")) expect(sentence).not.toContain("Data Privacy Framework");
    }
    expect(facts).toContain("Not found in the pages read");
  });

  it("every number of days or years about Anthropic is in the facts record", () => {
    const claims = privacyLines.filter((line) => line.includes("Anthropic")).flatMap((line) => line.match(/\b\d+ (?:days|years)\b/g) ?? []);
    expect(claims.sort()).toEqual(["2 years", "30 days"]);
    for (const claim of claims) expect(facts).toContain(claim);
  });
});

describe("the facts record", () => {
  it("is dated, says how it was checked, and names the retention conflict between Anthropic's two pages", () => {
    expect(facts).toContain("checked 15 Dec 2026");
    expect(facts).toContain("two helper agents read the pages");
    expect(facts).toContain("not retained by default");
    expect(facts).toContain("The two Anthropic sources word this differently");
  });

  it("lists only Anthropic's own pages", () => {
    const urls = [...facts.matchAll(/https?:\/\/[^\s)]+/g)].map((m) => m[0]);
    expect(urls.length).toBe(7);
    for (const url of urls) expect(url).toMatch(/^https:\/\/(privacy\.claude\.com|platform\.claude\.com|www\.anthropic\.com)\//);
  });
});

describe("DRAFT marks until Chinmay approves", () => {
  it("every sentence that names Anthropic starts with DRAFT: (privacy page and how-it-works)", () => {
    const named = [...privacyLines, ...howItWorksPrivacy].flatMap(sentences).filter((s) => s.includes("Anthropic"));
    // Hand count: privacy page 6 (Anthropic bullet) + 1 (backup bullet) + 1 (paused) + 1 (logs) + 1 (outside the EU) = 10;
    // how-it-works 3.
    expect(named).toHaveLength(13);
    for (const sentence of named) expect(sentence.startsWith("DRAFT: ")).toBe(true);
  });

  it("the new or changed sentences that do not name Anthropic are marked too", () => {
    const text = privacyText();
    expect(text).toContain("DRAFT: Groq, only as a backup.");
    expect(text).toContain("DRAFT: Zero Data Retention is switched on for our Groq requests");
    expect(howItWorksPrivacy.join("\n")).toContain("DRAFT: Zero Data Retention is switched on for our Groq requests.");
  });

  it("draftLines() returns the 6 lines that hold marks: 5 on /privacy, 1 on /how-it-works", () => {
    expect(draftLines()).toHaveLength(6);
    expect(draftLines().filter((line) => privacyLines.includes(line))).toHaveLength(5);
  });

  it("the page itself shows the marks as text: they are in PRIVACY, not hidden", () => {
    const shown = PRIVACY.sections.flatMap((s) => s.blocks).flatMap((b) => (b.kind === "p" ? [b.text] : b.kind === "bullets" || b.kind === "steps" ? b.items : []));
    expect(shown.join("\n")).toContain("DRAFT: Anthropic, for the AI answer.");
  });
});
