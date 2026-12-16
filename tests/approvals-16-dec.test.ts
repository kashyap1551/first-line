import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readCases } from "../lib/eval-cases";

// Step 106: words approved by the reviewer (an AI), at the owner's request, 16 Dec 2026. These are not the
// owner's own approvals. The sentences are typed here from the round (docs/rounds/STEP-106.md).
// Pinned in other files: the plain-words summary on /how-it-works (tests/how-it-works.test.tsx), the README's
// "Built with" line (tests/readme-top.test.ts) and the line above its results table (tests/readme.test.ts).
// Point 6 is in a file that is never committed, so no test reads it.

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const readme = read("README.md").split("\n");
const prd = read("docs/PRD.md").split("\n");
const question = (id: string) => prd.find((line) => line.startsWith(`| ${id} |`))!;

describe("README, 'What is new' (Step 102, point 1)", () => {
  it("says Claude Sonnet 5.5 writes the answers and Groq takes over", () => {
    expect(readme).toContain("- **Claude Sonnet 5.5 writes the answers,** and Groq takes over if Claude doesn't reply.");
  });

  it("no longer calls Claude a second provider that is switched off", () => {
    expect(readme).not.toContain("- **Claude as a second AI provider,** switched off by default.");
  });
});

describe("PRD, open questions (Step 102, points 4 and 5)", () => {
  it("Q7 says the two legal pages stay open without the code, and no longer that they are placeholders", () => {
    expect(question("Q7")).toContain("(DECISIONS 2026-11-30, Step 37). /impressum and /privacy stay open without the code. | Chinmay | Done |");
    expect(question("Q7")).not.toMatch(/still placeholders|check:launch/);
  });

  it.each(["Q3", "Q4", "Q5"])("%s is to be decided after the launch", (id) => {
    expect(question(id)).toMatch(/\| after the launch \|$/);
  });

  it("no open question still says 2 Dec", () => {
    expect(prd.filter((line) => /^\| Q\d/.test(line) && line.includes("| 2 Dec |"))).toEqual([]);
  });
});

describe("README: who drafted the test questions (Step 106, item 3)", () => {
  const loaded = readCases(read("evals/cases.json"));
  if ("error" in loaded) throw new Error(loaded.error);
  const drafted = (from: number, to: number) =>
    loaded.cases.filter((c) => Number(c.id.slice(1)) >= from && Number(c.id.slice(1)) <= to && /drafted by Claude/i.test(c.why)).length;

  it("the answer key says so itself: none of C01 to C50, all 10 of C51 to C60, all 65 of C61 to C125", () => {
    expect([drafted(1, 50), drafted(51, 60), drafted(61, 125)]).toEqual([0, 10, 65]);
    expect([loaded.cases.length, drafted(1, 125)]).toEqual([125, 75]);
  });

  it("every README line that says Claude drafted C51 to C60 adds C61 to C125 and the total", () => {
    const lines = readme.filter((line) => line.includes("C51") && /drafted by Claude/.test(line));
    expect(lines).toHaveLength(1);
    for (const line of lines) {
      expect(line).toContain("They were drafted by Claude in a separate reviewer chat at Chinmay's request; Chinmay chose to use them.");
      expect(line).toMatch(/ C61 to C125 \(65 more\) were also drafted by Claude, so Claude drafted 75 of the 125 test questions in total\.$/);
    }
  });
});
