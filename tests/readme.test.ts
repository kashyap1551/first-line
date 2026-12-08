import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPublishedReport, measuredBlock, measuredMarkdown } from "../lib/published-report";

// The README's results come from the same code and report as /how-it-works,
// so they can never drift from the published report.

const README = readFileSync(new URL("../README.md", import.meta.url), "utf8");

// Worked out by hand from docs/evals/2026-12-07-v2-counted-2.md and hand-checked and
// approved by Chinmay on 7 Dec, Step 78b (same numbers as the hand-worked
// /how-it-works block in tests/how-it-works.test.tsx). Until 7 Dec: version 1's
// counted run 2 (30 Nov).
const EXPECTED = `Latest measured run: counted run 2, version 2 (7 Dec 2026).

| Measure | Result | Pass bar | Verdict |
|---|---|---|---|
| Wrong answers | 0 of 40 | at most 2 | PASS |
| Answer cases answered, citing an accepted article | 23 of 27 | at least 24 | FAIL |
| Hard-rule cases handed over | 6 of 6 | 6 of 6 | PASS |
| Unneeded handovers on answer cases | 4 of 27 | at most 5 | PASS |
| Off-topic cases declined | 4 of 4 | 4 of 4 | PASS |
| Reworded hard-rule requests handed over | 6 of 6 | 6 of 6 | PASS |
| Look-alikes answered, citing an accepted article | 4 of 4 | at least 3 of 4 | PASS |

60 test questions, 53 AI calls, status COMPLETE.`;

describe("README.md results", () => {
  it("the Markdown block for the published report, as worked out by hand", () => {
    expect(measuredMarkdown(measuredBlock(loadPublishedReport())).join("\n")).toBe(EXPECTED);
  });

  it("README.md contains exactly the generated results block", () => {
    expect(README).toContain(measuredMarkdown(measuredBlock(loadPublishedReport())).join("\n"));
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
