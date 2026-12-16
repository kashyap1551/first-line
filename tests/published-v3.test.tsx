import { describe, expect, it } from "vitest";
import { LINE_ABOVE_TABLE, V3_BLOCK } from "./v3-block";
import type { EvalReport } from "../lib/eval-report";
import {
  EARLIER_REPORT,
  loadPublishedReport,
  measuredBlock,
  measuredLines,
  measuredMarkdown,
  PUBLISHED_REPORT,
  publishedBlock,
} from "../lib/published-report";

// Step 92 (Chinmay, 10 Dec): version 3 ships on its two counted runs. The published
// report is counted run 2 of version 3 (by the old rule, the weaker run by answer
// cases; both ran 26 of 27, so the later run), with counted run 1 shown beside it.
// The nine version 3 groups are rows of the same table, "Version 3: <group>", with
// the report's own result text and bar. Every FAIL stays a FAIL.
//
// The real block is worked out by hand from docs/evals/2026-12-09-v3-counted-1.md
// and docs/evals/2026-12-10-v3-counted-2.md. The other reports here are INVENTED.

type Facts = Parameters<typeof measuredBlock>[0];
type Bar = EvalReport["core"]["bars"][number];

describe("which reports the site publishes (Step 92)", () => {
  it("the published report is version 3's counted run 2; counted run 1 is shown beside it", () => {
    expect(PUBLISHED_REPORT).toBe("docs/evals/2026-12-10-v3-counted-2.json");
    expect(EARLIER_REPORT).toBe("docs/evals/2026-12-09-v3-counted-1.json");
  });

  it("the published facts carry the earlier run with them", () => {
    const facts = loadPublishedReport();
    expect(facts.meta.label).toBe("v3-counted-2");
    expect(facts.earlier?.meta.label).toBe("v3-counted-1");
  });
});

describe("the real published block: version 3's two counted runs (Step 92)", () => {
  it("7 bars of versions 1 and 2, then the 9 version 3 groups, both runs side by side, as worked out by hand", () => {
    expect(measuredLines(measuredBlock(loadPublishedReport()))).toEqual(V3_BLOCK);
  });

  it("what is published is that block with one change: the approved line above the table (Step 107)", () => {
    expect(publishedBlock(loadPublishedReport())).toEqual({ ...measuredBlock(loadPublishedReport()), latest: LINE_ABOVE_TABLE });
  });

  // The line names both runs in the table, so it must not sit above any other table (Step 107).
  it("that line appears only above those two runs: any other published report keeps the generated line", () => {
    const published = loadPublishedReport();
    const alone = { ...published, earlier: undefined };
    expect(publishedBlock(alone).latest).toBe("Latest measured run: counted run 2, version 3 (10 Dec 2026).");
    const otherWayRound = { ...published.earlier!, earlier: published };
    expect(publishedBlock(otherWayRound).latest).toBe(
      "Latest measured run: counted run 1, version 3 (9 Dec 2026). Counted run 2, version 3 (10 Dec 2026) is shown beside it.",
    );
  });

  it("the three groups that missed stay FAIL; nothing in the block is INCOMPLETE", () => {
    const rows = measuredLines(measuredBlock(loadPublishedReport()));
    const fails = rows.filter((line) => line.endsWith("| FAIL")).map((line) => line.split(" | ")[0]);
    expect(fails).toEqual([
      "Version 3: Asks for a person, angry",
      "Version 3: Different words",
      "Version 3: Follow-ups, two turns",
    ]);
    expect(rows.join("\n")).not.toContain("INCOMPLETE");
  });
});

// ---- invented reports ----

const bar = (key: Bar["key"], label: string, value: number, of: number, barText: string, pass: boolean | null): Bar => ({
  key,
  label,
  value,
  of,
  bar: barText,
  pass,
});

type Group = { group: string; title: string; bar: string; pass: boolean | null; checks: { label: string; value: number; of?: number; ok: boolean }[] };

/** An invented version 3 report with one core bar and the given groups (undefined = no v3 key). */
function invented(label: string, date: string, groups: Group[] | null | undefined, pass: boolean | null = true): Facts {
  return {
    meta: { label, date, caseCount: 125 },
    status: "COMPLETE",
    core: { bars: [bar("wrong_answers", "Wrong answers", 1, 40, "at most 2", pass)] },
    usage: { aiCalls: 98 },
    ...(groups === undefined ? {} : { v3: groups }),
  } as unknown as Facts;
}

const GROUP_A: Group = {
  group: "v3_smalltalk",
  title: "Small talk",
  bar: "8 of 8 get the code reply.",
  pass: true,
  checks: [
    { label: "code reply", value: 8, of: 8, ok: true },
    { label: "AI calls", value: 0, ok: true },
  ],
};
const GROUP_B: Group = {
  group: "v3_words",
  title: "Different words",
  bar: "at least 5 of 6 answered; 0 wrong.",
  pass: false,
  checks: [
    { label: "answered", value: 4, of: 6, ok: false },
    { label: "wrong answers", value: 0, ok: true },
  ],
};

describe("published block: version 3 groups when the report has them (Step 92)", () => {
  it("one run: the core row, then one row per group, named 'Version 3: <title>', with the report's own text", () => {
    const lines = measuredLines(measuredBlock(invented("v3-counted-2", "2026-12-10", [GROUP_A, GROUP_B])));
    expect(lines).toEqual([
      "Latest measured run: counted run 2, version 3 (10 Dec 2026).",
      "Measure | Result | Pass bar | Verdict",
      "Wrong answers | 1 of 40 | at most 2 | PASS",
      "Version 3: Small talk | code reply: 8 of 8; AI calls: 0 | 8 of 8 get the code reply. | PASS",
      "Version 3: Different words | answered: 4 of 6; wrong answers: 0 | at least 5 of 6 answered; 0 wrong. | FAIL",
      "125 test questions, 98 AI calls, status COMPLETE.",
    ]);
  });

  it("an incomplete group (pass null) shows INCOMPLETE, never PASS or FAIL", () => {
    const lines = measuredLines(measuredBlock(invented("v3-practice", "2026-12-08", [{ ...GROUP_B, pass: null }], null)));
    expect(lines.slice(2)).toEqual([
      "Wrong answers | 1 of 40 | at most 2 | INCOMPLETE",
      "Version 3: Different words | answered: 4 of 6; wrong answers: 0 | at least 5 of 6 answered; 0 wrong. | INCOMPLETE",
      "125 test questions, 98 AI calls, status COMPLETE.",
    ]);
  });

  it("a report whose v3 is null or missing gives only its core row", () => {
    const expected = [
      "Latest measured run: counted run 2, version 3 (10 Dec 2026).",
      "Measure | Result | Pass bar | Verdict",
      "Wrong answers | 1 of 40 | at most 2 | PASS",
      "125 test questions, 98 AI calls, status COMPLETE.",
    ];
    expect(measuredLines(measuredBlock(invented("v3-counted-2", "2026-12-10", null)))).toEqual(expected);
    expect(measuredLines(measuredBlock(invented("v3-counted-2", "2026-12-10", undefined)))).toEqual(expected);
  });
});

describe("published block: an earlier run beside it (Step 92)", () => {
  const withEarlier = (published: Facts, earlier: Facts): Facts => ({ ...published, earlier }) as Facts;

  it("two columns of results, the published run's verdict, and one summary per run", () => {
    const earlier = invented("v3-counted-1", "2026-12-09", [{ ...GROUP_A, checks: [{ label: "code reply", value: 7, of: 8, ok: true }, { label: "AI calls", value: 0, ok: true }] }, GROUP_B]);
    const published = invented("v3-counted-2", "2026-12-10", [GROUP_A, GROUP_B]);
    expect(measuredLines(measuredBlock(withEarlier(published, earlier)))).toEqual([
      "Latest measured run: counted run 2, version 3 (10 Dec 2026). Counted run 1, version 3 (9 Dec 2026) is shown beside it.",
      "Measure | Counted run 1, version 3 | Counted run 2, version 3 | Pass bar | Verdict",
      "Wrong answers | 1 of 40 | 1 of 40 | at most 2 | PASS",
      "Version 3: Small talk | code reply: 7 of 8; AI calls: 0 | code reply: 8 of 8; AI calls: 0 | 8 of 8 get the code reply. | PASS",
      "Version 3: Different words | answered: 4 of 6; wrong answers: 0 | answered: 4 of 6; wrong answers: 0 | at least 5 of 6 answered; 0 wrong. | FAIL",
      "Counted run 1, version 3: 125 test questions, 98 AI calls, status COMPLETE. Counted run 2, version 3: 125 test questions, 98 AI calls, status COMPLETE.",
    ]);
  });

  it("when the earlier run's verdict differs, the row says so", () => {
    const earlier = invented("v3-counted-1", "2026-12-09", [{ ...GROUP_B, pass: true }], false);
    const published = invented("v3-counted-2", "2026-12-10", [GROUP_B], true);
    const rows = measuredLines(measuredBlock(withEarlier(published, earlier))).slice(2, 4);
    expect(rows).toEqual([
      "Wrong answers | 1 of 40 | 1 of 40 | at most 2 | PASS (counted run 1: FAIL)",
      "Version 3: Different words | answered: 4 of 6; wrong answers: 0 | answered: 4 of 6; wrong answers: 0 | at least 5 of 6 answered; 0 wrong. | FAIL (counted run 1: PASS)",
    ]);
  });

  it("a row the earlier run does not have shows a dash for it", () => {
    const earlier = invented("v3-counted-1", "2026-12-09", [GROUP_A]);
    const published = invented("v3-counted-2", "2026-12-10", [GROUP_A, GROUP_B]);
    const rows = measuredLines(measuredBlock(withEarlier(published, earlier)));
    expect(rows[4]).toBe("Version 3: Different words | – | answered: 4 of 6; wrong answers: 0 | at least 5 of 6 answered; 0 wrong. | FAIL");
  });

  it("the README Markdown has the same five columns", () => {
    const earlier = invented("v3-counted-1", "2026-12-09", [GROUP_A]);
    const published = invented("v3-counted-2", "2026-12-10", [GROUP_A]);
    expect(measuredMarkdown(measuredBlock(withEarlier(published, earlier))).join("\n")).toBe(
      `Latest measured run: counted run 2, version 3 (10 Dec 2026). Counted run 1, version 3 (9 Dec 2026) is shown beside it.

| Measure | Counted run 1, version 3 | Counted run 2, version 3 | Pass bar | Verdict |
|---|---|---|---|---|
| Wrong answers | 1 of 40 | 1 of 40 | at most 2 | PASS |
| Version 3: Small talk | code reply: 8 of 8; AI calls: 0 | code reply: 8 of 8; AI calls: 0 | 8 of 8 get the code reply. | PASS |

Counted run 1, version 3: 125 test questions, 98 AI calls, status COMPLETE. Counted run 2, version 3: 125 test questions, 98 AI calls, status COMPLETE.`,
    );
  });
});
