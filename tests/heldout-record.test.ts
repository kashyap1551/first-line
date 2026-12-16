import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Step 109: version 3's first held-out run, 16 Dec 2026. The owner ran it, and the runner saves
// nothing, so there is no file to read the result from: the numbers below are typed by hand from
// the owner's message. Wherever the result appears it must say who wrote the questions.
// These tests read three files in the repo. They never go near the questions themselves.

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const line = (file: string, start: string) => {
  const found = read(file).split("\n").filter((l) => l.startsWith(start));
  if (found.length !== 1) throw new Error(`${file} should have one line starting "${start}", and has ${found.length}`);
  return found[0];
};

const REPORT = "docs/runs/step-109-heldout-report.md";
const places: [string, () => string][] = [
  ["the held-out report", () => read(REPORT)],
  ["the README's held-out paragraph", () => line("README.md", "**Held-out questions.**")],
  ["the DECISIONS entry", () => line("docs/DECISIONS.md", "- 2026-12-16 (Step 109")],
];

describe("Step 109: the held-out run's numbers", () => {
  it("the report has every total the owner gave", () => {
    const lines = read(REPORT).split("\n");
    for (const row of [
      "| File | heldout-v3.json |",
      "| AI model | Claude Sonnet 5.5 |",
      "| Questions | 10 |",
      "| Right | 10 |",
      "| Wrong answers | 0 |",
      "| Handed over to a person | 3 (none unneeded) |",
      "| Other misses | 0 |",
      "| AI calls | 9 |",
      "| Cost | $0.0596 (cap $1.00) |",
    ]) {
      expect(lines).toContain(row);
    }
  });

  it("the README gives the result, the date and the model, and links to the report", () => {
    const paragraph = line("README.md", "**Held-out questions.**");
    expect(paragraph).toContain("Version 3: 10 of 10 right on a first held-out set, run once on 16 Dec with Claude Sonnet 5.5");
    expect(paragraph).toContain("no wrong answers, and 3 of the 10 were correctly handed to a person");
    expect(paragraph).toContain(`(${REPORT})`);
  });

  it("the DECISIONS entry has every total the owner gave", () => {
    expect(line("docs/DECISIONS.md", "- 2026-12-16 (Step 109")).toContain(
      "file `heldout-v3.json`, 10 questions, right 10, wrong answers 0, handed over to a person 3 (none unneeded), other misses 0, 9 AI calls, $0.0596 (cap $1.00), Claude Sonnet 5.5",
    );
  });
});

describe.each(places)("Step 109: %s", (_name, text) => {
  it("says the reviewer (an AI) wrote the questions, at the owner's request, after a near-duplicate check", () => {
    expect(text()).toMatch(/written by the reviewer \(an AI\), at the owner's request, after checking them against .*evals\/cases\.json.* for near-duplicates/);
  });

  it("says the builder has never seen them", () => {
    expect(text()).toMatch(/\bbuilder\b.* has never seen them/);
  });

  it("never calls them written by the owner", () => {
    expect(text()).not.toMatch(/written by (the owner|Chinmay)/i);
  });

  it("says 10 questions is a small set: a first sign, not proof", () => {
    expect(text()).toMatch(/(ten|10) questions is a small set.* a first sign, not proof/i);
  });
});
