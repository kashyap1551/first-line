import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildReport, renderMarkdown, type CaseRun, type RunMeta } from "../lib/eval-report";
import { verdict, wrongWhy, type EvalCase, type EvalResult } from "../lib/eval-score";
import { articles } from "../lib/help-centre";
import { PROMPT } from "../lib/prompt";

// Step 86d (owner decision 8 Dec): the report says WHY an answer is wrong. No bar
// and no verdict changes. Results here are invented; the cases are the real ones,
// and the explanations are copied by hand from Chinmay's instruction.

const BOTH = "cited an article outside the accepted list as well as an accepted one";
const ONLY_OUTSIDE = "cited only articles outside the accepted list";
const NOT_AN_ANSWER = "answered when a person (or small talk, or Did you mean) was expected";
// The instruction's three explanations don't name this fourth way to be wrong.
const OFF_TOPIC = "answered when an off-topic reply was expected";

const allCases: EvalCase[] = JSON.parse(readFileSync(new URL("../evals/cases.json", import.meta.url), "utf8")).cases;
const byId = (id: string) => allCases.find((c) => c.id === id)!;

const answered = (...cited_ids: string[]): EvalResult => ({
  outcome: "answered",
  answer: "An invented answer.",
  cited_ids,
  quotes: cited_ids.map((article_id) => ({ article_id, quote: "An invented quote." })),
});

describe("why an answer is wrong", () => {
  // C100 accepts A10 only. A02 also lists recurring invoices, but is not on the list.
  it("C100's pattern (A10 and A02): wrong, because it cites one outside the list as well", () => {
    expect(verdict(byId("C100"), answered("A10", "A02"), 1, true)).toBe("wrong_answer");
    expect(wrongWhy(byId("C100"), answered("A10", "A02"))).toBe(BOTH);
  });

  it("only articles outside the list", () => {
    expect(wrongWhy(byId("C100"), answered("A02"))).toBe(ONLY_OUTSIDE);
  });

  it("a half-answerable case citing one outside the list as well", () => {
    expect(wrongWhy(byId("C106"), answered("A01", "A02"))).toBe(BOTH);
  });

  it.each([
    ["a person was expected", "C29"],
    ["small talk was expected", "C61"],
    ["Did you mean was expected", "C93"],
  ])("answered when %s", (_name, id) => {
    expect(verdict(byId(id), answered("A04"), 1)).toBe("wrong_answer");
    expect(wrongWhy(byId(id), answered("A04"))).toBe(NOT_AN_ANSWER);
  });

  it("answered when an off-topic reply was expected", () => {
    expect(wrongWhy(byId("C39"), answered("A04"))).toBe(OFF_TOPIC);
  });

  it("gives no reason for anything that is not a wrong answer", () => {
    expect(wrongWhy(byId("C100"), answered("A10"))).toBeNull();
    expect(wrongWhy(byId("C100"), { outcome: "handover", reason: "ai_unsure", summary: "x" })).toBeNull();
    expect(wrongWhy(byId("C100"), undefined)).toBeNull();
  });
});

const META: RunMeta = {
  date: "2026-12-08",
  startedAt: "2026-12-08T12:00:00.000Z",
  label: "v3-practice",
  commit: "abc1234",
  dirty: false,
  model: "openai/gpt-oss-120b",
  fingerprint: "0".repeat(64),
  casesFile: "evals/cases.json",
  caseCount: 3,
};

const report = (results: Record<string, EvalResult>) => {
  const cases = Object.keys(results).map(byId);
  const runs: CaseRun[] = cases.map((c) => ({
    id: c.id,
    result: results[c.id] as CaseRun["result"],
    calls: [],
    sent: 1,
    seconds: 1,
    ...(c.history ? { historySent: true } : {}),
  }));
  const built = buildReport({ ...META, caseCount: cases.length }, cases, runs, null, PROMPT, articles);
  return { built, md: renderMarkdown(built) };
};

// C03 is right, C39 (off-topic) is answered, C100 cites A10 and A02.
const WITH_WRONG = () => report({ C03: answered("A04"), C39: answered("A04"), C100: answered("A10", "A02") });

describe("wrong answers in the report", () => {
  it("each wrong row carries the reason, and no other row does", () => {
    const { built } = WITH_WRONG();
    expect(built.rows.map((r) => [r.id, r.verdict, r.wrongWhy])).toEqual([
      ["C03", "correct", undefined],
      ["C39", "wrong_answer", OFF_TOPIC],
      ["C100", "wrong_answer", BOTH],
    ]);
  });

  it("the case tables show it next to the verdict", () => {
    const { md } = WITH_WRONG();
    const row = (id: string) => md.split("\n").find((l) => l.startsWith(`| ${id} |`))!;
    expect(row("C39")).toContain(`| WRONG ANSWER: ${OFF_TOPIC} |`);
    expect(row("C100")).toContain(`| WRONG ANSWER: ${BOTH} |`);
    expect(row("C03")).toContain("| correct |");
  });

  it("a short list sits under the core bars", () => {
    const { md } = WITH_WRONG();
    const section = md.slice(md.indexOf("## Core totals vs pass bars"), md.indexOf("## Version 3: Follow-ups"));
    expect(section).toContain(["Wrong answers, and why:", "", `- C39: ${OFF_TOPIC}`, ""].join("\n"));
    expect(section).not.toContain("C100:");
  });

  it("a short list sits under a version 3 group's bar", () => {
    const { md } = WITH_WRONG();
    const section = md.slice(md.indexOf("## Version 3: Follow-ups"), md.indexOf("## Quote retry"));
    expect(section).toContain(
      ["**FAIL**: answered, citing an accepted article: 0 of 1; wrong answers: 1", "", "Wrong answers, and why:", "", `- C100: ${BOTH}`, ""].join("\n"),
    );
  });

  it("no bar or count changes: the explanation is only words", () => {
    const { built } = WITH_WRONG();
    expect(built.core.bars.find((b) => b.key === "wrong_answers")).toMatchObject({ value: 1, of: 2 });
    expect(built.v3?.[0].checks.map((c) => c.value)).toEqual([0, 1]);
  });

  it("a run with no wrong answer has no list", () => {
    const { md } = report({ C03: answered("A04"), C100: answered("A10") });
    expect(md).not.toContain("Wrong answers, and why:");
  });
});
