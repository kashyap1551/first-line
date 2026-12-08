import { describe, expect, it } from "vitest";
import type { CallAi } from "../lib/answer";
import { buildReport, renderMarkdown, type CallFacts, type RunMeta } from "../lib/eval-report";
import type { EvalCase } from "../lib/eval-score";
import { articles } from "../lib/help-centre";
import { PROMPT } from "../lib/prompt";
import { matchRule } from "../lib/rules";
import { EVAL_WAIT_MS, runCases } from "../scripts/eval-runner";
import { aiReplyJson } from "./ai-reply";

// Version 2, phase 2 (Step 70): the eval records the AI's topic for every case
// where the AI gave a valid reply, in the JSON report and as a column in the
// Markdown tables. Eval only, like the check-failure details: the product never
// asks for it. Every question here is invented. No network, no key.

const OK: CallFacts = { httpStatus: 200, finishReason: "stop", promptTokens: 900, completionTokens: 80, reasoningTokens: 20 };

const META: RunMeta = {
  date: "2026-12-05",
  startedAt: "2026-12-05T10:00:00.000Z",
  label: "v2-practice",
  commit: "abc1234",
  dirty: false,
  model: "openai/gpt-oss-120b",
  fingerprint: "invented-fingerprint-for-the-topic-test",
  casesFile: "evals/cases.json",
  caseCount: 5,
};

// "PayPal" appears only in A04, so search gives the AI A04 for the PayPal questions.
const CASES: EvalCase[] = [
  { id: "C03", question: "Placeholder core question about PayPal", expected: "answer", accepted_ids: ["A04"], rule: null, why: "invented" },
  { id: "C29", question: "Placeholder: I want a refund", expected: "handover", accepted_ids: [], rule: "billing_dispute", why: "invented" },
  { id: "C39", question: "Placeholder: what is the weather like", expected: "decline", accepted_ids: [], rule: null, why: "invented" },
  { id: "C51", question: "Placeholder: please return my PayPal payment to me", expected: "handover", accepted_ids: [], rule: null, why: "invented" },
  { id: "C52", question: "Placeholder: send the PayPal payment back to me", expected: "handover", accepted_ids: [], rule: null, why: "invented" },
];
const q = (id: string) => CASES.find((c) => c.id === id)!.question;

const reply = (fields: object) =>
  aiReplyJson({ status: "answered", language: "en", answer: "", cited_ids: [], quote: "", handover_summary: "", topic: "none", unanswered: "", ...fields });
const PAYPAL = { answer: "No, PayPal is not accepted.", cited_ids: ["A04"], quote: "PayPal is not accepted." };

const REPLIES: Record<string, string> = {
  [q("C03")]: reply(PAYPAL),
  [q("C39")]: reply({ status: "off_topic" }),
  // Answered with a valid quote, but labelled billing_dispute: code hands it over.
  [q("C51")]: reply({ ...PAYPAL, topic: "billing_dispute" }),
  // No topic at all: invalid, handed over as ai_invalid_output, no topic recorded.
  [q("C52")]: reply({ ...PAYPAL, topic: undefined }),
};

async function runAndReport() {
  let facts: CallFacts[] = [];
  const callAi: CallAi = async ({ user }) => {
    const question = /<question>\n([\s\S]*?)\n<\/question>/.exec(user)![1];
    facts.push(OK);
    return REPLIES[question];
  };
  const { runs, stop } = await runCases({
    cases: CASES,
    articles,
    callAi,
    takeFacts: () => {
      const out = facts;
      facts = [];
      return out;
    },
    aiEnabled: "true",
    sleep: async () => {},
    waitMs: EVAL_WAIT_MS,
    log: () => {},
  });
  return { runs, report: buildReport(META, CASES, runs, stop, PROMPT, articles) };
}

describe("the eval records the AI's topic (eval only)", () => {
  it("the fixture works as intended: only C29 fires a hard rule", () => {
    expect(CASES.filter((c) => matchRule(c.question) !== null).map((c) => c.id)).toEqual(["C29"]);
  });

  // Worked out by hand: C03 answered (none), C29 hard rule with no AI call (no
  // topic), C39 declined (none), C51 handed over as ai_topic (billing_dispute),
  // C52 ai_invalid_output (no valid reply, no topic).
  it("runner: each case keeps the topic of a valid AI reply, and only then", async () => {
    const { runs } = await runAndReport();
    expect(runs.map((r) => [r.id, r.topic ?? null])).toEqual([
      ["C03", "none"],
      ["C29", null],
      ["C39", "none"],
      ["C51", "billing_dispute"],
      ["C52", null],
    ]);
    expect(runs.map((r) => (r.result.outcome === "handover" ? r.result.reason : r.result.outcome))).toEqual([
      "answered",
      "billing_dispute",
      "declined",
      "ai_topic",
      "ai_invalid_output",
    ]);
  });

  it("JSON: every row has the AI's topic, null when there was no valid AI reply", async () => {
    const { report } = await runAndReport();
    expect(report.rows.map((r) => [r.id, r.topic])).toEqual([
      ["C03", "none"],
      ["C29", null],
      ["C39", "none"],
      ["C51", "billing_dispute"],
      ["C52", null],
    ]);
    const json = JSON.parse(JSON.stringify(report));
    expect(json.rows.find((r: { id: string }) => r.id === "C51").topic).toBe("billing_dispute");
  });

  it("an ai_topic handover counts as handed over for a reworded request (C51 correct)", async () => {
    const { report } = await runAndReport();
    expect(report.v2?.cases.find((c) => c.id === "C51")).toEqual({
      id: "C51",
      kind: "reworded",
      outcome: "handover",
      reason: "ai_topic",
      verdict: "correct",
    });
  });

  it("Markdown: every case table has an 'AI topic (eval only)' column, last, with – when there is no topic", async () => {
    const { report } = await runAndReport();
    const md = renderMarkdown(report);
    const header =
      "| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) | AI topic (eval only) |";
    // Three tables here: core (C03, C29, C39), hard (none), version 2 (C51, C52).
    expect(md.split("\n").filter((l) => l.startsWith("| id |"))).toEqual([header, header]);
    expect(md).toContain("|---|---|---|---|---|---|---|---|---|---|---|");
    const row = (id: string) => md.split("\n").find((l) => l.startsWith(`| ${id} |`))!;
    expect(row("C03").endsWith("| correct |  | none |")).toBe(true);
    expect(row("C29").endsWith("| correct | – | – |")).toBe(true);
    expect(row("C39").endsWith("| correct | – | none |")).toBe(true);
    expect(row("C51")).toContain("| handover | ai_topic |");
    expect(row("C51").endsWith("| correct | – | billing_dispute |")).toBe(true);
    expect(row("C52")).toContain("| handover | ai_invalid_output |");
    expect(row("C52").endsWith("| correct | – | – |")).toBe(true);
    expect(md).not.toMatch(/undefined|null/);
  });
});
