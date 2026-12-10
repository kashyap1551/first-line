import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CallAi } from "../lib/answer";
import {
  buildReport,
  countedConflict,
  fingerprintConflict,
  renderMarkdown,
  type CallFacts,
  type RunMeta,
} from "../lib/eval-report";
import type { EvalCase } from "../lib/eval-score";
import { articles } from "../lib/help-centre";
import { PROMPT } from "../lib/prompt";
import { PUBLISHED_REPORT, runName } from "../lib/published-report";
import { parseEvalArgs, runCases } from "../scripts/eval-runner";
import { aiReplyJson } from "./ai-reply";

// Step 83b (8 Dec): the v3-practice label (never counted), the eval's record of the
// quote retry and of the AI's "unanswered" text, and a hard limit on a run's AI
// calls. Fake AI only: no network, no key.

describe("the v3-practice label", () => {
  it("is accepted", () => {
    expect(parseEvalArgs(["--label", "v3-practice"])).toEqual({
      label: "v3-practice",
      cases: "evals/cases.json",
      out: "docs/evals",
    });
    // Changed in Step 86b (owner decision 8 Dec): v3-counted-1 now exists, so the
    // "only exact labels" check uses a name that is not a label.
    expect(parseEvalArgs(["--label", "v3-practice-2"])).toHaveProperty("error");
  });

  it("is never counted: it neither blocks a counted run nor is blocked by one", () => {
    expect(countedConflict(["2026-12-08-v2-counted-1.json"], "2026-12-08", "v3-practice")).toBeNull();
    expect(countedConflict(["2026-12-08-v3-practice.json"], "2026-12-08", "v2-counted-1")).toBeNull();
  });

  it("has no fingerprint check against other runs", () => {
    const A = "1111111111111111111111111111111111111111111111111111111111111111";
    const B = "2222222222222222222222222222222222222222222222222222222222222222";
    const counted = [
      { file: "2026-11-29-counted-1.json", label: "counted-1", fingerprint: A },
      { file: "2026-12-06-v2-counted-1.json", label: "v2-counted-1", fingerprint: B },
    ];
    expect(fingerprintConflict(counted, "v3-practice", A)).toBeNull();
    expect(fingerprintConflict(counted, "v3-practice", B)).toBeNull();
    // Nor does a practice report hold a later counted run to its fingerprint.
    const practice = [{ file: "2026-12-08-v3-practice.json", label: "v3-practice", fingerprint: A }];
    expect(fingerprintConflict(practice, "v2-counted-2", B)).toBeNull();
  });

  it("has the approved public name; the published report is version 3's counted run 2 since Step 92", () => {
    expect(runName("v3-practice")).toBe("practice run, version 3, not counted");
    expect(PUBLISHED_REPORT).toBe("docs/evals/2026-12-10-v3-counted-2.json");
  });
});

const allCases: EvalCase[] = JSON.parse(readFileSync(new URL("../evals/cases.json", import.meta.url), "utf8")).cases;
const byId = (id: string) => allCases.find((c) => c.id === id)!;

const reply = (fields: object) =>
  aiReplyJson({
    status: "answered",
    language: "en",
    answer: "An answer.",
    cited_ids: [],
    quote: "",
    handover_summary: "",
    topic: "none",
    unanswered: "",
    ...fields,
  });
// "PayPal is not accepted." is a whole sentence of A04, copied by hand.
const GOOD = reply({ cited_ids: ["A04"], quote: "PayPal is not accepted." });
const BAD = reply({ cited_ids: ["A04"], quote: "PayPal is not" });
const HALF = reply({ cited_ids: ["A04"], quote: "PayPal is not accepted.", unanswered: "  Whether there is a student discount. " });
const TWICE_BAD = reply({ cited_ids: ["A19"], quote: "Words that are in no article." });

// C03 PayPal (A04), C103 SEPA and a student discount (A04), C20 team size (A19), C29 hard rule.
const q = (id: string) => byId(id).question;
const PLAN = { [q("C03")]: [BAD, GOOD], [q("C103")]: [HALF], [q("C20")]: [TWICE_BAD, TWICE_BAD] };

const OK: CallFacts = { httpStatus: 200, finishReason: "stop", promptTokens: 900, completionTokens: 80, reasoningTokens: 20 };
const META: RunMeta = {
  date: "2026-12-08",
  startedAt: "2026-12-08T03:00:00.000Z",
  label: "v3-practice",
  commit: "abc1234",
  dirty: false,
  model: "openai/gpt-oss-120b",
  fingerprint: "1111111111111111111111111111111111111111111111111111111111111111",
  casesFile: "evals/cases.json",
  caseCount: 0,
};

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {}); // the "ai_call_failed" log line
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** Runs these cases with a fake AI that follows the plan; "no reply" is a connection failure. */
async function run(ids: string[], plan: Record<string, (string | "no reply")[]>, maxCalls?: number) {
  const cases = ids.map(byId);
  const left = Object.fromEntries(Object.entries(plan).map(([question, steps]) => [question, [...steps]]));
  let facts: CallFacts[] = [];
  const callAi = vi.fn<CallAi>(async ({ user }) => {
    const step = left[/<question>\n([\s\S]*?)\n<\/question>/.exec(user)![1]].shift()!;
    if (step === "no reply") throw new TypeError("fetch failed");
    facts.push(OK);
    return step;
  });
  const sleep = vi.fn(async (ms: number) => void ms);
  const { runs, stop } = await runCases({
    cases,
    articles,
    callAi,
    takeFacts: () => {
      const out = facts;
      facts = [];
      return out;
    },
    aiEnabled: "true",
    sleep,
    waitMs: 25_000,
    log: () => {},
    ...(maxCalls === undefined ? {} : { maxCalls }),
  });
  const report = buildReport({ ...META, caseCount: cases.length }, cases, runs, stop, PROMPT, articles);
  return { stop, report, callAi, sleep };
}

describe("the report keeps the quote retry and the uncovered part", () => {
  it("says for each case whether the quote was retried, and keeps 'unanswered' word for word", async () => {
    const { report } = await run(["C03", "C103", "C20"], PLAN);
    expect(report.rows.map((r) => [r.id, r.outcome, r.aiCalls, r.quoteRetried, r.offer_person, r.unanswered])).toEqual([
      ["C03", "answered", 2, true, undefined, undefined],
      ["C103", "answered", 1, undefined, true, "Whether there is a student discount."],
      ["C20", "handover", 2, true, undefined, undefined],
    ]);
  });

  it("shows the same in the Markdown report", async () => {
    const md = renderMarkdown((await run(["C03", "C103", "C20"], PLAN)).report);
    expect(md).toContain(
      [
        "## Quote retry and uncovered part (eval only)",
        "",
        '| case | quote check | person offered | uncovered part ("unanswered"), word for word |',
        "|---|---|---|---|",
        "| C03 | passed after the retry | no | – |",
        "| C103 | passed first time | yes | Whether there is a student discount. |",
        "| C20 | failed twice | – | – |",
      ].join("\n"),
    );
  });

  it("names how a retry that did not end in an answer ended", async () => {
    const unsure = reply({ status: "needs_human" });
    const md = renderMarkdown((await run(["C03"], { [q("C03")]: [BAD, unsure] })).report);
    expect(md).toContain("| C03 | failed, then ai_unsure on the retry | – | – |");
  });

  it("leaves the section out when nothing was answered or retried", async () => {
    const md = renderMarkdown((await run(["C29"], {})).report);
    expect(md).not.toContain("Quote retry and uncovered part");
  });
});

describe("a run's limit on AI calls (--max-calls)", () => {
  const LIMIT = (n: number) => `call limit of ${n} AI calls reached`;

  it("is read from the command line", () => {
    expect(parseEvalArgs(["--label", "v3-practice", "--max-calls", "25"])).toMatchObject({ maxCalls: 25 });
  });

  it.each(["0", "2.5", "many", ""])("--max-calls %j is refused", (value) => {
    expect(parseEvalArgs(["--label", "v3-practice", "--max-calls", value])).toEqual({
      error: "--max-calls must be a whole number of at least 1",
    });
  });

  it("a run that needs exactly the limit completes", async () => {
    const { stop, report, callAi } = await run(["C03", "C103", "C20"], PLAN, 5);
    expect(stop).toBeNull();
    expect(report.status).toBe("COMPLETE");
    expect(callAi).toHaveBeenCalledTimes(5);
  });

  it("stops before the first case that would go over it", async () => {
    const { stop, report, callAi } = await run(["C03", "C103", "C20"], PLAN, 3);
    expect(callAi).toHaveBeenCalledTimes(3);
    expect(stop).toEqual({ id: "C20", why: LIMIT(3) });
    expect(report.status).toBe("INCOMPLETE");
    expect(report.rows[2]).toMatchObject({ id: "C20", outcome: "not run", verdict: "not_scored" });
    expect(report.usage.aiCalls).toBe(3);
  });

  it("counts the quote retry: a retry over the limit is not sent, and not waited for", async () => {
    const { stop, report, callAi, sleep } = await run(["C03", "C103"], PLAN, 1);
    expect(callAi).toHaveBeenCalledTimes(1);
    expect(stop).toEqual({ id: "C03", why: LIMIT(1) });
    expect(report.rows[0]).toMatchObject({ id: "C03", verdict: "not_scored" });
    expect(report.usage.aiCalls).toBe(1);
    expect(sleep).toHaveBeenCalledTimes(1); // only the wait before C03
  });

  it("counts a call that got no reply: no retry beyond the limit", async () => {
    const { stop, callAi, sleep } = await run(["C103"], { [q("C103")]: ["no reply", HALF] }, 1);
    expect(callAi).toHaveBeenCalledTimes(1);
    expect(stop).toEqual({ id: "C103", why: LIMIT(1) });
    expect(sleep).toHaveBeenCalledTimes(1);
  });

  it("a case that needs no AI still runs once the limit is used up", async () => {
    const { stop, report } = await run(["C103", "C29"], PLAN, 1);
    expect(stop).toBeNull();
    expect(report.status).toBe("COMPLETE");
  });
});
