import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { privacyText } from "../lib/site-copy";

// Step 95, point 2: the reviewer's answers to the overnight report (15 Dec), recorded, and the words
// they approved no longer marked as waiting for approval. The expected texts are written by hand
// from Chinmay's instruction.

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

describe("the words the reviewer approved carry no 'not approved' mark any more", () => {
  it("lib/insights-copy.ts no longer says its wording is not yet approved", () => {
    const source = read("lib/insights-copy.ts");
    expect(source).not.toMatch(/not yet approved/i);
    expect(source.split("\n")[0]).toContain("approved by the reviewer on 15 Dec");
  });

  it("the README has no 'draft words' line left", () => {
    expect(read("README.md")).not.toMatch(/draft words|waiting for Chinmay's approval/i);
  });

  it("'Page not found' with 'Go to the start page', and the table's name 'Table of test results', are in the code as approved", () => {
    expect(read("app/not-found.tsx")).toContain("Page not found");
    expect(read("app/not-found.tsx")).toContain("Go to the start page");
    expect(read("app/how-it-works/page.tsx")).toContain('aria-label="Table of test results"');
  });

  it("the privacy page has the approved sentence about the 'This is wrong' note, once", () => {
    const sentence = 'If you click "This is wrong" on the Insights page and write a note, the note is kept only in this browser too, and "Clear demo data" deletes it.';
    expect(privacyText().split("\n").filter((line) => line === sentence)).toHaveLength(1);
  });
});

describe("the answers are recorded", () => {
  const decisions = read("docs/DECISIONS.md");
  const phaseB = read("docs/runs/step-93-phase-b.md");

  it("DECISIONS holds the reviewer's answers of 15 Dec as owner decisions, one by one", () => {
    expect(decisions).toContain("Step 95, point 2");
    for (const part of [
      "reviewer's labels count for the topic bar",
      "the 5 drafts in docs/step-93/drafts.md pass",
      "the README section",
      "the privacy sentence about the \"This is wrong\" note",
      "builder's overnight choices",
    ]) {
      expect(decisions, part).toContain(part);
    }
  });

  it("the Phase B report says the labels are the reviewer's and count at Chinmay's request, and that the drafts pass", () => {
    expect(phaseB).toContain("the reviewer's labels, not Chinmay's own");
    expect(phaseB).toContain("counted at Chinmay's request");
    expect(phaseB).toMatch(/Article drafts: PASS/);
    expect(phaseB).not.toContain("not decided yet");
  });

  it("the bar in docs/AI-UPGRADE.md carries the note on whose labels count", () => {
    const upgrade = read("docs/AI-UPGRADE.md");
    expect(upgrade).toContain("Decided on 15 Dec 2026, at Chinmay's request: the reviewer's labels count for this bar");
  });
});
