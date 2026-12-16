import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPublishedReport, measuredBlock, measuredMarkdown } from "../lib/published-report";
import { V3_BLOCK } from "./v3-block";

// The README's results table comes from the same code and report as /how-it-works,
// so it can never drift from the published report.

const README = readFileSync(new URL("../README.md", import.meta.url), "utf8");

// Step 106: the line above the README's table is the one line that is not generated. It also names the newer
// Claude Sonnet 5.5 run, which is not in the table. Its first two sentences were approved by the reviewer (an AI),
// at the owner's request, 16 Dec 2026; the third is unchanged. /how-it-works keeps the generated line.
const README_LINE =
  "Latest counted run: Claude Sonnet 5.5, 15 Dec 2026 (Step 93-B). The table below is version 3's counted run 2 (10 Dec 2026), with the earlier model. Counted run 1, version 3 (9 Dec 2026) is shown beside it.";

// Worked out by hand from docs/evals/2026-12-09-v3-counted-1.md and
// docs/evals/2026-12-10-v3-counted-2.md (Step 92; the same cells as the hand-worked
// /how-it-works block, tests/v3-block.ts). Until 10 Dec the README showed version 2's
// counted run 2. The Markdown shape (one table, `|---|` under the header) is pinned
// with invented numbers in tests/published-v3.test.tsx.
const cells = (line: string) => `| ${line} |`;
const [LATEST, HEADER, ...REST] = V3_BLOCK;
const SUMMARY = REST.pop()!;
const EXPECTED = [LATEST, "", cells(HEADER!), "|---|---|---|---|---|", ...REST.map(cells), "", SUMMARY].join("\n");

describe("README.md results", () => {
  it("the Markdown block for the published report, as worked out by hand", () => {
    expect(measuredMarkdown(measuredBlock(loadPublishedReport())).join("\n")).toBe(EXPECTED);
  });

  it("README.md contains the approved line, then exactly the generated table and summary", () => {
    const [generatedLine, ...tableAndSummary] = measuredMarkdown(measuredBlock(loadPublishedReport()));
    expect(generatedLine).toBe(LATEST);
    expect(README).toContain([README_LINE, ...tableAndSummary].join("\n"));
    expect(README).not.toContain(generatedLine);
  });

  it("Known limits: the short-message line, exactly as approved (8 Dec, Step 85)", () => {
    expect(README.split("\n")).toContain(
      '- A very short message (one or two words) gets "Did you mean" or "say a bit more" unless it follows an answer, even when it is urgent, such as "locked out"; the reply always offers a person. Hard-rule words such as "hacked" or "refund" still go straight to a person.',
    );
  });

  it("the Billing bullet names Intercom's rule (approved 8 Dec, Step 86a)", () => {
    expect(README.split("\n")).toContain(
      "- **Billing** (`/team/billing`): the same month billed two ways, side by side: confirmed only (FirstLine) and \"silence counts too\" (the rule Intercom's Fin uses), with the list of answers nobody confirmed.",
    );
  });

  it("README.md has no key-like text", () => {
    // Groq keys start with this prefix. It is built from pieces so this file never
    // contains the literal text, which the pre-push secret scan looks for.
    const GROQ_KEY_PREFIX = ["gsk", "_"].join("");
    expect(README).not.toContain(GROQ_KEY_PREFIX);
  });
});
