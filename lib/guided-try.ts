import run from "../docs/step-93/compare-sonnet.json";
import cases from "../evals/cases.json";
import type { GuidedStep } from "./guided-try-order";
import { smallTalk } from "./smalltalk";

// The guided try without a code (Step 121): an invented customer's questions, each with the
// saved reply of the test run with Claude Sonnet 5.5 of 15 Dec 2026. Read on the server; the
// browser gets only these twelve. Words are DRAFT (docs/WORDS-1227.md).

export { offered, type GuidedStep } from "./guided-try-order";

const FROM_RUN = "Saved answer from a test run with Claude Sonnet 5.5, 15 Dec 2026.";
const FROM_CODE = "Decided by code, no AI.";

const ORDER: { id: string; after?: string; note?: string }[] = [
  { id: "C10" },
  { id: "C03" },
  { id: "C02" },
  { id: "C98", after: "C02", note: "In the test run this followed a question about what the Solo plan costs." },
  { id: "C91" },
  { id: "C106" },
  { id: "C37" },
  { id: "C29" },
  { id: "C112" },
  { id: "C81" },
  { id: "C118" },
];

const THANKS = "Thanks, that helped!";

/** The saved row in the shape the chat receives. The run kept no summary, so it is the question. */
function step({ id, after, note }: (typeof ORDER)[number]): GuidedStep {
  const row = run.rows.find((r) => r.id === id);
  const question = cases.cases.find((c) => c.id === id)?.question;
  if (!row || question === undefined) throw new Error(`guided try: ${id} is not in the saved run`);
  const saved = row as Record<string, unknown> & typeof row;
  const body =
    row.outcome === "answered"
      ? {
          outcome: "answered",
          answer: row.answer,
          cited_ids: row.cited_ids,
          quotes: row.quotes,
          ...(saved.offer_person === true ? { offer_person: true, unanswered: saved.unanswered } : {}),
        }
      : {
          outcome: row.outcome,
          reason: row.reason,
          summary: question,
          ...(saved.urgent === true ? { urgent: true } : {}),
          ...(Array.isArray(saved.safety_steps) ? { safety_steps: saved.safety_steps } : {}),
        };
  return { id, question, body, source: row.aiCalls > 0 ? FROM_RUN : FROM_CODE, ...(after ? { after } : {}), ...(note ? { note } : {}) };
}

export function guidedSteps(): GuidedStep[] {
  const thanks = { outcome: "smalltalk", message: smallTalk(THANKS) };
  return [...ORDER.map(step), { id: "thanks", question: THANKS, body: thanks, source: FROM_CODE }];
}
