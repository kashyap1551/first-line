import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { answerQuestion, type CallAi } from "../lib/answer";
import { articles } from "../lib/help-centre";

// Version 2, phase 1 (owner decision 3 Dec, Step 62). The reply re-check is plain
// code over text the AI already wrote, so its effect on past runs can be replayed
// exactly: every answered row of the three complete recorded runs goes through
// today's answer step again, with a fake AI that repeats the recorded reply.
// No network, no AI call. The reports are read, never changed.

type Row = { id: string; outcome: string; answer: string; cited_ids: string[]; quote: string };

const cases: { id: string; question: string }[] = JSON.parse(
  readFileSync(new URL("../evals/cases.json", import.meta.url), "utf8"),
).cases;
const question = (id: string) => cases.find((c) => c.id === id)!.question;

// Answered rows counted from each report's tables (docs/evals/<name>.md).
const RUNS = [
  { name: "2026-11-28-calibration-2", answered: 26 },
  { name: "2026-11-29-counted-1", answered: 27 },
  { name: "2026-11-30-counted-2", answered: 26 },
];

const answeredRows = (name: string): Row[] =>
  (
    JSON.parse(readFileSync(new URL(`../docs/evals/${name}.json`, import.meta.url), "utf8")) as {
      rows: Row[];
    }
  ).rows.filter((r) => r.outcome === "answered");

describe("replaying the three recorded runs, the reply re-check changes no result", () => {
  it.each(RUNS)("$name has $answered answered rows to replay", ({ name, answered }) => {
    expect(answeredRows(name)).toHaveLength(answered);
  });

  it.each(RUNS)("$name: every answered row is still answered, with the same answer, sources and quote", async ({ name }) => {
    for (const row of answeredRows(name)) {
      const callAi = vi.fn<CallAi>(async () =>
        JSON.stringify({
          status: "answered",
          language: "en",
          answer: row.answer,
          cited_ids: row.cited_ids,
          quote: row.quote,
          handover_summary: "",
        }),
      );
      const result = await answerQuestion(question(row.id), { callAi, articles, aiEnabled: "true" });
      expect(result, `${name} ${row.id}`).toEqual({
        outcome: "answered",
        answer: row.answer,
        cited_ids: row.cited_ids,
        quote: row.quote,
      });
    }
  });
});
