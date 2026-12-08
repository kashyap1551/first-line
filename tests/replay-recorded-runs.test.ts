import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { answerQuestion, type CallAi } from "../lib/answer";
import { articles } from "../lib/help-centre";

// Version 2, phase 1 (owner decision 3 Dec, Step 62). The reply re-check is plain
// code over text the AI already wrote, so its effect on past runs can be replayed
// exactly: every answered row of the three complete recorded runs goes through
// today's answer step again, with a fake AI that repeats the recorded reply.
// No network, no AI call. The reports are read, never changed.
//
// Version 2, phase 2 (Step 70): the AI's reply now must carry a topic. The
// recorded version 1 replies have none, so each replayed reply gets
// "topic": "none" added; nothing else about it changes, and the expectation
// stays: all 79 recorded answers stay answered, unchanged.
//
// Step 84a: the reply gives one quote per cited article. Every recorded answer
// cites one article, so its single quote is replayed as a list of one.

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

describe("replaying the three recorded runs (each reply given topic \"none\"), the reply re-check and the topic check change no result", () => {
  it.each(RUNS)("$name has $answered answered rows to replay", ({ name, answered }) => {
    expect(answeredRows(name)).toHaveLength(answered);
  });

  it("the three runs have 79 answered rows in all (26 + 27 + 26)", () => {
    expect(RUNS.reduce((n, { name }) => n + answeredRows(name).length, 0)).toBe(79);
  });

  it.each(RUNS)("$name: with topic \"none\" added to each recorded reply, every answered row is still answered, with the same answer, sources and quote", async ({ name }) => {
    for (const row of answeredRows(name)) {
      expect(row.cited_ids, `${name} ${row.id}`).toHaveLength(1);
      const quotes = [{ article_id: row.cited_ids[0], quote: row.quote }];
      const callAi = vi.fn<CallAi>(async () =>
        JSON.stringify({
          status: "answered",
          language: "en",
          answer: row.answer,
          cited_ids: row.cited_ids,
          quotes,
          handover_summary: "",
          unanswered: "",
          // Not in the recorded version 1 replies; added so the phase 2 shape accepts them.
          topic: "none",
        }),
      );
      const result = await answerQuestion(question(row.id), { callAi, articles, aiEnabled: "true" });
      // Step 83: C43 "invoice?" is one word, so code now asks "Did you mean" without the AI.
      if (row.id === "C43") {
        expect(result.outcome, `${name} ${row.id}`).toBe("clarify");
        expect(callAi).not.toHaveBeenCalled();
        continue;
      }
      expect(result, `${name} ${row.id}`).toEqual({
        outcome: "answered",
        answer: row.answer,
        cited_ids: row.cited_ids,
        quotes,
      });
    }
  });
});
