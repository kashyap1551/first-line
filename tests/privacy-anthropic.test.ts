import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_PROVIDER } from "../lib/ai-config";
import { draftLines, HOW_IT_WORKS, PRIVACY, privacyText } from "../lib/site-copy";

// Step 94: the site must not answer on Claude with the old privacy text. The privacy page and the
// how-it-works Privacy list name Anthropic and say what Anthropic says about the data. The new sentences
// were marked DRAFT until Chinmay approved them (15 Dec); each fact rests on docs/legal/anthropic-facts-2026-12-15.md.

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

describe("approved by Chinmay on 15 Dec (Step 94): no DRAFT mark is left", () => {
  it("the privacy text and the how-it-works Privacy list hold no DRAFT mark, so the launch check has nothing to flag", () => {
    // Step 98: the one DRAFT sentence allowed is the plain-words summary in "How it's measured" (walk issue H4),
    // not part of the privacy text or its list; tests/how-it-works.test.tsx pins it.
    expect(draftLines().filter((line) => !line.startsWith("DRAFT: In plain words:"))).toEqual([]);
    expect(privacyText()).not.toContain("DRAFT");
    expect(howItWorksPrivacy.join("\n")).not.toContain("DRAFT");
  });

  it("all 13 sentences that name Anthropic are still there, as approved", () => {
    // Hand count: privacy page 6 (Anthropic bullet) + 1 (backup bullet) + 1 (paused) + 1 (logs) + 1 (outside the EU) = 10;
    // how-it-works 3.
    const named = [...privacyLines, ...howItWorksPrivacy].flatMap(sentences).filter((s) => s.includes("Anthropic"));
    expect(named).toHaveLength(13);
  });

  it("the page shows the approved wording, unmarked", () => {
    const shown = PRIVACY.sections.flatMap((s) => s.blocks).flatMap((b) => (b.kind === "p" ? [b.text] : b.kind === "bullets" || b.kind === "steps" ? b.items : []));
    expect(shown.join("\n")).toContain("Anthropic, for the AI answer. To write the answer, our server sends your question");
    expect(shown.join("\n")).toContain("Groq, only as a backup. If Anthropic can't answer in time");
    expect(shown.join("\n")).toContain("We have not agreed Zero Data Retention with Anthropic.");
  });

  it("the facts record says who confirmed what", () => {
    expect(facts).toContain("Approved on 15 Dec 2026");
  });
});
