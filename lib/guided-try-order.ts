// Which prepared questions of the guided try can be pressed (Step 121). Its own file, so the
// page in the browser doesn't take the whole saved run with it.

export type GuidedStep = {
  /** The case in evals/cases.json, or "thanks". */
  id: string;
  question: string;
  /** What the test run got back, in the shape /api/answer sends. */
  body: Record<string, unknown>;
  /** Who wrote the reply: the AI in a test run, or code. Shown under it. */
  source: string;
  /** A follow-up: offered once this one has been asked. */
  after?: string;
  /** Said under the reply when the run's circumstances differ from what is on screen. */
  note?: string;
};

/** The questions still to press: not asked yet, and a follow-up only after its first question. */
export const offered = (steps: GuidedStep[], asked: string[]) =>
  steps.filter((s) => !asked.includes(s.id) && (s.after === undefined || asked.includes(s.after)));
