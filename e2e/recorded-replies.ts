import { readFileSync } from "node:fs";
import { join } from "node:path";

// Replies recorded in a committed eval report, used by the picture-taking run
// (e2e/take.pictures.ts) in place of the AI (Step 87). Nothing here is written by
// hand: each question comes from evals/cases.json and each answer and quote from the
// report's own row for that case, word for word. tests/recorded-replies.test.ts checks it.
// Paths start at the repo's top folder, where both vitest and Playwright run.

/** The report the replies come from: a practice run of version 3 on 8 Dec 2026 (not counted). */
export const REPORT_FILE = "docs/evals/2026-12-08-v3-practice-3/2026-12-08-v3-practice.json";
/** Claude Sonnet 5.5's run of 15 Dec 2026, the model that answers today: the README's phone picture replays it (Step 113). */
export const SONNET_REPORT_FILE = "docs/step-93/compare-sonnet.json";
export const CASES_FILE = "evals/cases.json";

type Row = {
  id: string;
  outcome: string;
  reason: string | null;
  answer: string | null;
  cited_ids: string[];
  quotes: { article_id: string; quote: string }[];
};

/** What /api/answer sends for an answered question (lib/answer.ts AnswerResult). */
export type RecordedAnswer = {
  outcome: "answered";
  answer: string;
  cited_ids: string[];
  quotes: { article_id: string; quote: string }[];
};
/** What /api/answer sends when the AI was unsure. The report keeps no summary, so the question stands in for it, as it does in lib/answer.ts when the AI gives none. */
export type RecordedHandover = { outcome: "handover"; reason: string; summary: string };

export type Recorded = { id: string; question: string; reply: RecordedAnswer | RecordedHandover };

const readJson = (file: string) => JSON.parse(readFileSync(join(process.cwd(), file), "utf8"));

/** The recorded question and reply for one eval case. Throws when the report has no usable AI reply for it. */
export const recorded = (id: string): Recorded => from(REPORT_FILE, id);

/** The same, from Claude Sonnet 5.5's run. */
export const recordedSonnet = (id: string): Recorded => from(SONNET_REPORT_FILE, id);

function from(report: string, id: string): Recorded {
  const question: string = readJson(CASES_FILE).cases.find((c: { id: string }) => c.id === id)?.question;
  const row: Row | undefined = readJson(report).rows.find((r: Row) => r.id === id);
  if (!question || !row) throw new Error(`${id} is not in the case file and the report`);
  if (row.outcome === "answered" && row.answer) {
    return { id, question, reply: { outcome: "answered", answer: row.answer, cited_ids: row.cited_ids, quotes: row.quotes } };
  }
  if (row.outcome === "handover" && row.reason === "ai_unsure") {
    return { id, question, reply: { outcome: "handover", reason: row.reason, summary: question } };
  }
  throw new Error(`${id} has no recorded AI reply that can be shown`);
}
