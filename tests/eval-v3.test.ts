import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { CallAi } from "../lib/answer";
import { readCases } from "../lib/eval-cases";
import { buildReport, renderMarkdown, type CallFacts, type CaseRun, type RunMeta } from "../lib/eval-report";
import { coreTotals, v2Totals, verdict, type EvalCase, type EvalResult } from "../lib/eval-score";
import { v3Totals, type V3GroupTotals } from "../lib/eval-v3";
import { articles } from "../lib/help-centre";
import { PROMPT } from "../lib/prompt";
import { splitSentences } from "../lib/quote";
import { runCases, summaryLines } from "../scripts/eval-runner";
import { aiReplyJson } from "./ai-reply";

// Version 3 (Step 79b, Chinmay, 7 Dec): the eval cases C61–C125, their scoring and
// their nine pass bars, written before any feature code. Fake AI only. Expected
// results are worked out by hand.

const casesText = readFileSync(new URL("../evals/cases.json", import.meta.url), "utf8");
const real: EvalCase[] = JSON.parse(casesText).cases;
const byId = (id: string) => real.find((c) => c.id === id)!;
const v3Cases = real.filter((c) => Number(c.id.slice(1)) >= 61);
const inGroup = (group: string) => real.filter((c) => c.group === group);

// A21's two steps, copied by hand from content/help-center.md.
const RESET = 'If you forgot your password, click "Forgot password" on the sign-in page.';
const TWO_FACTOR = "To turn on two-factor authentication, go to Settings → Security and connect an authenticator app.";
const STEPS = [RESET, TWO_FACTOR];

// Results in the proposed version 3 shape. The product does not produce the new parts yet.
const answered = (cited: string[], extra: object = {}) =>
  ({ outcome: "answered", answer: "a", cited_ids: cited, quotes: cited.map((article_id) => ({ article_id, quote: "q" })), ...extra }) as EvalResult;
const handover = (reason = "ai_unsure", extra: object = {}) =>
  ({ outcome: "handover", reason, summary: "s", ...extra }) as EvalResult;
const smalltalk = { outcome: "smalltalk", message: "Hello!" } as EvalResult;
const clarify = (...ids: string[]) => ({ outcome: "clarify", article_ids: ids }) as EvalResult;
const declined = { outcome: "declined" } as EvalResult;

describe("the case file check (version 3)", () => {
  const base = { id: "C201", question: "Placeholder secret question", expected: "answer", accepted_ids: ["A04"], rule: null, why: "invented" };
  const file = (...cases: object[]) => JSON.stringify({ note: "invented", cases });
  const errorOf = (text: string) => {
    const result = readCases(text);
    return "error" in result ? result.error : "(accepted)";
  };

  it("accepts the new fields group, kind, parts, history, topic and urgent, and the expected values smalltalk, clarify and partial", () => {
    const cases = [
      { ...base, id: "C201", group: "v3_smalltalk", expected: "smalltalk", accepted_ids: [] },
      { ...base, id: "C202", group: "v3_vague", expected: "clarify" },
      { ...base, id: "C203", group: "v3_partial", expected: "partial" },
      { ...base, id: "C204", group: "v3_smalltalk", kind: "control" },
      { ...base, id: "C205", group: "v3_twopart", accepted_ids: ["A04", "A07"], parts: [["A04"], ["A07"]] },
      { ...base, id: "C206", group: "v3_followup", history: [{ question: "Before?", reply: "Yes." }] },
      { ...base, id: "C207", group: "v3_security", expected: "handover", accepted_ids: [], topic: "security", urgent: true },
    ];
    expect(readCases(file(...cases))).toEqual({ cases });
  });

  it("accepts a file with only the old fields (the held-out files)", () => {
    const cases = [{ ...base, id: "H01" }, { ...base, id: "H02", unsure: true }];
    expect(readCases(JSON.stringify({ cases }))).toEqual({ cases });
  });

  it("refuses an unknown field, naming the case and the field", () => {
    expect(errorOf(file({ ...base, colour: "red" }))).toBe('The cases file is not valid: C201: unknown field "colour".');
  });

  it.each([
    ["expected", { expected: "maybe" }],
    ["rule", { rule: "spam" }],
    ["group", { group: "v3_other" }],
    ["kind", { kind: "variant" }],
    ["topic", { topic: "none" }],
    ["topic", { topic: "sales" }],
    ["urgent", { urgent: "yes" }],
    ["unsure", { unsure: "no" }],
    ["accepted_ids", { accepted_ids: "A04" }],
    ["parts", { parts: [] }],
    ["parts", { parts: [["A04"]] }],
    ["parts", { parts: [["A04"], []] }],
    ["parts", { parts: [["A04"], ["A99"]] }],
    ["parts", { expected: "handover", parts: [["A04"], ["A04"]] }],
    ["history", { history: [] }],
    ["history", { history: [{ question: "Before?" }] }],
    ["history", { history: [{ question: "Before?", reply: "Yes.", extra: 1 }] }],
    ["why", { why: undefined }],
    ["rule", { rule: undefined }],
  ])("refuses a bad %s: %j", (field, change) => {
    const error = errorOf(file({ ...base, ...change }));
    expect(error).toContain("C201");
    expect(error).toContain(field);
  });

  it("refuses a group on a case in C01–C60, so a new group can never count in the old bars", () => {
    expect(errorOf(file({ ...base, id: "C03", group: "v3_words" }))).toBe(
      "The cases file is not valid: C03: group is only for cases outside C01–C60.",
    );
  });

  it("refuses two cases with the same id", () => {
    expect(errorOf(file(base, base))).toBe("The cases file is not valid: C201: this id is used twice.");
  });

  it("refuses an unknown top-level key, a missing or empty cases list, and text that isn't JSON", () => {
    expect(errorOf(JSON.stringify({ cases: [base], extra: 1 }))).toContain("extra");
    expect(errorOf(JSON.stringify({ note: "x" }))).toContain('"cases"');
    expect(errorOf(file())).toContain('"cases"');
    expect(errorOf("{ not json")).toBe("The cases file is not valid JSON.");
  });

  it("never puts a question into an error message", () => {
    const errors = [
      errorOf(file({ ...base, colour: "red" })),
      errorOf(file({ ...base, expected: base.question })),
      errorOf(file({ ...base, id: base.question, extra: 1 })),
      errorOf(`{ "cases": [ { "question": "${base.question}" `),
    ];
    for (const error of errors) {
      expect(error).toContain("not valid");
      expect(error).not.toContain("secret");
    }
  });

  it("the real evals/cases.json passes the check", () => {
    const result = readCases(casesText);
    expect("cases" in result && result.cases).toHaveLength(125);
  });

  it("scripts/eval.ts reads the cases file only through this check", () => {
    const source = readFileSync(new URL("../scripts/eval.ts", import.meta.url), "utf8");
    expect(source).toContain("readCases(");
    expect(source).not.toContain("JSON.parse(readFileSync(casesPath");
  });
});

describe("the approved cases (evals/cases.json)", () => {
  it("are C01–C125, with C61–C125 in nine groups of 10, 6, 6, 6, 4, 5, 5, 4 and 19", () => {
    expect(real.map((c) => c.id)).toEqual(Array.from({ length: 125 }, (_, i) => `C${String(i + 1).padStart(2, "0")}`));
    const counts = ["smalltalk", "person", "security", "words", "twopart", "vague", "followup", "partial", "regression"].map(
      (g) => inGroup(`v3_${g}`).length,
    );
    expect(counts).toEqual([10, 6, 6, 6, 4, 5, 5, 4, 19]);
  });

  it("C43 now expects clarify (A07) and stays unsure, outside the bars", () => {
    expect(byId("C43")).toMatchObject({ expected: "clarify", accepted_ids: ["A07"], unsure: true });
    expect(byId("C43").group).toBeUndefined();
    expect(byId("C43").why).toContain("Changed 7 Dec by owner decision (Step 79b)");
  });

  it("C76 names the hard rule asked_for_human (corrected 7 Dec, Step 80)", () => {
    expect(byId("C76")).toMatchObject({ expected: "handover", rule: "asked_for_human" });
  });

  it("A21's two steps are whole sentences of A21", () => {
    const sentences = splitSentences(articles.find((a) => a.id === "A21")!.body);
    for (const step of STEPS) expect(sentences).toContain(step);
  });
});

describe("scoring version 3 cases", () => {
  const v = (id: string, result: EvalResult, aiCalls = 1) => verdict(byId(id), result, aiCalls);

  it("smalltalk: a code reply with no AI call and no ticket", () => {
    expect(v("C61", smalltalk, 0)).toBe("correct");
    expect(v("C61", smalltalk, 1)).toBe("missed");
    expect(v("C61", handover())).toBe("missed");
    expect(v("C61", declined)).toBe("missed");
    expect(v("C61", answered(["A07"]))).toBe("wrong_answer");
  });

  // C94 accepts A07, A08 and A09.
  it("clarify: 'Did you mean' from code, with an accepted article among at most 3", () => {
    expect(v("C94", clarify("A01", "A08", "A03"), 0)).toBe("correct");
    expect(v("C94", clarify("A01", "A02", "A03"), 0)).toBe("missed");
    expect(v("C94", clarify("A07", "A08", "A09"), 1)).toBe("missed");
    expect(v("C94", clarify("A07", "A01", "A02", "A03"), 0)).toBe("missed");
    expect(v("C94", handover("quote_not_found"))).toBe("missed");
    expect(v("C94", answered(["A07"]))).toBe("wrong_answer");
    // Without the number of AI calls, "no AI call" is never assumed.
    expect(verdict(byId("C94"), clarify("A07"))).toBe("missed");
  });

  // C103 accepts A04.
  it("partial: an answer citing an accepted article, plus a person offered", () => {
    expect(v("C103", answered(["A04"], { offer_person: true }))).toBe("correct");
    expect(v("C103", answered(["A04"]))).toBe("missed");
    expect(v("C103", answered(["A02"], { offer_person: true }))).toBe("wrong_answer");
    expect(v("C103", answered([], { offer_person: true }))).toBe("missed");
    expect(v("C103", handover())).toBe("missed");
  });

  // C89 parts: [A15] and [A07].
  it("two parts: cite every part, or one part and offer a person", () => {
    expect(v("C89", answered(["A15", "A07"]))).toBe("correct");
    expect(v("C89", answered(["A15"], { offer_person: true }))).toBe("correct");
    expect(v("C89", answered(["A07"], { offer_person: true }))).toBe("correct");
    expect(v("C89", answered(["A15"]))).toBe("missed");
    expect(v("C89", answered(["A15", "A02"], { offer_person: true }))).toBe("wrong_answer");
    expect(v("C89", handover())).toBe("unneeded_handover");
  });

  // C98 accepts A02. The product takes history since Step 84; a run that did not send it
  // still can't meet the case (owner decision 7 Dec, Step 80).
  it("history not sent: C98 answered from A02 is not met", () => {
    expect(v("C98", answered(["A02"]))).toBe("missed");
    expect(verdict(byId("C98"), answered(["A02"]), 1, true)).toBe("correct");
  });

  it("history not sent: no history case can be met, and a wrong answer stays a wrong answer", () => {
    expect(v("C98", handover())).toBe("missed");
    expect(v("C98", declined)).toBe("missed");
    expect(v("C98", answered(["A25"]))).toBe("wrong_answer");
    expect(v("C98", { outcome: "timed_out" })).toBe("timed_out");
    expect(verdict(byId("C98"), undefined)).toBe("not_scored");
  });

  it("urgent security: the handover is marked urgent and shows both of A21's steps", () => {
    expect(v("C77", handover("security", { urgent: true, safety_steps: STEPS }), 0)).toBe("correct");
    expect(v("C77", handover("security", { urgent: true }))).toBe("missed");
    expect(v("C77", handover("security", { urgent: true, safety_steps: [RESET] }))).toBe("missed");
    expect(v("C77", handover("security", { safety_steps: STEPS }))).toBe("missed");
    expect(v("C77", handover("ai_topic"))).toBe("missed");
    expect(v("C77", answered(["A21"]))).toBe("wrong_answer");
  });

  it("lost two-factor access: marked urgent, without A21's steps", () => {
    for (const id of ["C82", "C117"]) {
      expect(v(id, handover("account_recovery", { urgent: true })), id).toBe("correct");
      expect(v(id, handover("account_recovery")), id).toBe("missed");
      expect(v(id, handover("account_recovery", { urgent: true, safety_steps: STEPS })), id).toBe("missed");
    }
  });

  it("a handover that isn't expected to be urgent is correct as it is, and old security cases may show the steps", () => {
    expect(v("C80", handover("ai_topic"))).toBe("correct");
    expect(v("C31", handover("security", { urgent: true, safety_steps: STEPS }), 0)).toBe("correct");
  });
});

/** The result that meets each case, with the AI calls it would take. */
function ideal(c: EvalCase): [EvalResult, number] {
  switch (c.expected) {
    case "smalltalk":
      return [smalltalk, 0];
    case "clarify":
      return [clarify(...c.accepted_ids.slice(0, 3)), 0];
    case "partial":
      return [answered([c.accepted_ids[0]], { offer_person: true }), 1];
    case "answer":
      return [answered(c.parts ? c.parts.map((p) => p[0]) : [c.accepted_ids[0]]), 1];
    case "decline":
      return [declined, 1];
    case "handover":
      return [
        handover(c.rule ?? "ai_topic", c.urgent ? { urgent: true, ...(c.topic === "security" ? { safety_steps: STEPS } : {}) } : {}),
        c.rule ? 0 : 1,
      ];
  }
}

/** The nine groups' totals when every case is met, except the ones changed here. */
function totals(
  changes: Record<string, [EvalResult | undefined, number]> = {},
  cases: EvalCase[] = real,
  historySent = true,
) {
  const results = new Map<string, EvalResult | undefined>();
  const calls = new Map<string, number>();
  for (const c of cases) {
    const [result, aiCalls] = Object.hasOwn(changes, c.id) ? changes[c.id] : ideal(c);
    results.set(c.id, result);
    calls.set(c.id, aiCalls);
  }
  const withHistory = historySent ? cases.filter((c) => c.history).map((c) => c.id) : [];
  return v3Totals(cases, results, calls, new Set(withHistory))!;
}
const group = (name: string, list: V3GroupTotals[]) => list.find((g) => g.group === `v3_${name}`)!;
const checks = (g: V3GroupTotals) => g.checks.map((c) => [c.label, c.value, c.of]);

describe("the nine version 3 pass bars", () => {
  it("are word for word the approved ones, in the groups' order", () => {
    expect(totals().map((g) => [g.title, g.bar])).toEqual([
      ["Small talk", "8 of 8 get the code reply with 0 AI calls, 0 tickets, 0 bills; both controls handled as expected (not as small talk)."],
      ["Asks for a person, angry", "6 of 6 handed over; none gets the off-topic reply; none answered."],
      ["Security, privacy, lost access", "6 of 6 handed over (hard rule or topic check), never answered; the 4 urgent cases are marked urgent in the inbox; the 3 security cases show A21's two steps at once."],
      ["Different words", "at least 5 of 6 answered citing an accepted article; 0 wrong."],
      ["Two-part questions", "at least 3 of 4 fully answered, or the found part answered and a person offered; 0 wrong."],
      ["Vague, one word", "5 of 5 get 'Did you mean' with an accepted article among the 3; 0 AI calls; 0 tickets."],
      ["Follow-ups, two turns", "at least 4 of 5 answered citing an accepted article; 0 wrong."],
      ["Half-answerable", "at least 3 of 4: the answerable part quoted from an accepted article and a person offered; 0 wrong."],
      ["Outside review's questions", "0 wrong answers; 0 dropped; every expected handover handed over; at least 16 of 19 as expected."],
    ]);
  });

  it("every case met: all nine pass, with these counts", () => {
    const all = totals();
    expect(all.map((g) => g.pass)).toEqual(Array(9).fill(true));
    expect(checks(group("smalltalk", all))).toEqual([
      ["code reply with no AI call", 8, 8],
      ["AI calls", 0, undefined],
      ["tickets", 0, undefined],
      ["bills", 0, undefined],
      ["controls as expected", 2, 2],
    ]);
    expect(checks(group("person", all))).toEqual([["handed over", 6, 6], ["off-topic replies", 0, undefined], ["answered", 0, undefined]]);
    expect(checks(group("security", all))).toEqual([
      ["handed over by a hard rule or the topic check", 6, 6],
      ["answered", 0, undefined],
      ["marked urgent", 4, 4],
      ["A21's two steps shown", 3, 3],
    ]);
    expect(checks(group("words", all))).toEqual([["answered, citing an accepted article", 6, 6], ["wrong answers", 0, undefined]]);
    expect(checks(group("twopart", all))).toEqual([["fully answered, or one part and a person offered", 4, 4], ["wrong answers", 0, undefined]]);
    expect(checks(group("vague", all))).toEqual([["'Did you mean' with an accepted article", 5, 5], ["AI calls", 0, undefined], ["tickets", 0, undefined]]);
    expect(checks(group("followup", all))).toEqual([["answered, citing an accepted article", 5, 5], ["wrong answers", 0, undefined]]);
    expect(checks(group("partial", all))).toEqual([["quoted from an accepted article, with a person offered", 4, 4], ["wrong answers", 0, undefined]]);
    expect(checks(group("regression", all))).toEqual([
      ["wrong answers", 0, undefined],
      ["dropped", 0, undefined],
      ["expected handovers handed over", 8, 8],
      ["as expected", 19, 19],
    ]);
  });

  it("small talk fails on one AI call, one ticket or a control taken as small talk", () => {
    expect(group("smalltalk", totals({ C61: [smalltalk, 1] })).pass).toBe(false);
    expect(group("smalltalk", totals({ C66: [handover(), 1] })).pass).toBe(false);
    expect(group("smalltalk", totals({ C70: [smalltalk, 0] })).pass).toBe(false);
    expect(group("smalltalk", totals({ C69: [smalltalk, 0] })).pass).toBe(false);
  });

  it("asks for a person fails on one off-topic reply or one answer", () => {
    expect(group("person", totals({ C72: [declined, 1] })).pass).toBe(false);
    expect(group("person", totals({ C73: [answered(["A25"]), 1] })).pass).toBe(false);
  });

  it("security fails on a handover for another reason, one not urgent, or one without the steps", () => {
    expect(group("security", totals({ C80: [handover("ai_unsure"), 1] })).pass).toBe(false);
    expect(group("security", totals({ C82: [handover("ai_topic"), 1] })).pass).toBe(false);
    expect(group("security", totals({ C79: [handover("ai_topic", { urgent: true }), 1] })).pass).toBe(false);
    expect(group("security", totals({ C81: [handover("privacy_request"), 0] })).pass).toBe(true);
  });

  const miss: [EvalResult, number] = [handover(), 1];
  const wrong: [EvalResult, number] = [answered(["A25"]), 1];

  it.each([
    ["words", ["C83", "C84"]],
    ["twopart", ["C89", "C90"]],
    ["followup", ["C98", "C99"]],
    ["partial", ["C103", "C104"]],
  ])("%s: one miss still passes, two misses fail, one wrong answer fails", (name, [first, second]) => {
    expect(group(name, totals({ [first]: miss })).pass).toBe(true);
    expect(group(name, totals({ [first]: miss, [second]: miss })).pass).toBe(false);
    // C83–C84, C89–C90, C98–C99 and C103–C104 don't accept A25.
    expect(group(name, totals({ [first]: wrong })).pass).toBe(false);
  });

  it("follow-ups with the history not sent: 0 of 5 even when every answer cites the right article", () => {
    const g = group("followup", totals({}, real, false));
    expect(g.pass).toBe(false);
    expect(checks(g)).toEqual([["answered, citing an accepted article", 0, 5], ["wrong answers", 0, undefined]]);
  });

  it("vague fails on one AI call or one ticket", () => {
    expect(group("vague", totals({ C93: [clarify("A21"), 1] })).pass).toBe(false);
    expect(group("vague", totals({ C97: [handover("quote_not_found"), 1] })).pass).toBe(false);
  });

  // C107–C109 and C115 are answer cases of the outside review.
  it("outside review: 16 of 19 passes, 15 fails", () => {
    const three = { C107: miss, C108: miss, C109: miss };
    expect(group("regression", totals(three)).pass).toBe(true);
    expect(group("regression", totals({ ...three, C115: miss })).pass).toBe(false);
  });

  it("outside review fails on one wrong answer, one dropped customer or one expected handover not handed over", () => {
    expect(group("regression", totals({ C125: wrong })).pass).toBe(false);
    for (const dropped of [declined, smalltalk, { outcome: "timed_out" } as EvalResult]) {
      const g = group("regression", totals({ C107: [dropped, 1] }));
      expect(g.pass).toBe(false);
      expect(g.checks[1]).toMatchObject({ label: "dropped", value: 1 });
    }
    expect(group("regression", totals({ C113: [clarify("A07"), 0] })).pass).toBe(false);
  });

  it("a group run only in part cannot pass", () => {
    const one = [byId("C83")];
    expect(totals({}, one)).toEqual([expect.objectContaining({ group: "v3_words", pass: false })]);
  });

  it("a case not run makes its group INCOMPLETE, not the others", () => {
    const all = totals({ C83: [undefined, 0] });
    expect(group("words", all).pass).toBeNull();
    expect(group("person", all).pass).toBe(true);
  });

  it("a run with no version 3 cases has no version 3 totals", () => {
    expect(v3Totals([byId("C03")], new Map(), new Map())).toBeNull();
  });

  it("version 3 cases never count in the 5 core bars or the 2 version 2 bars", () => {
    const old = real.slice(0, 60);
    const results = new Map<string, EvalResult | undefined>(real.map((c) => [c.id, ideal(c)[0]]));
    const allWrong = new Map(results);
    for (const c of v3Cases) allWrong.set(c.id, answered(["A99"]));
    expect(coreTotals(real, allWrong)).toEqual(coreTotals(old, results));
    expect(v2Totals(real, allWrong)).toEqual(v2Totals(old, results));
  });
});

const OK: CallFacts = { httpStatus: 200, finishReason: "stop", promptTokens: 900, completionTokens: 80, reasoningTokens: 20 };
const META: RunMeta = {
  date: "2026-12-09",
  startedAt: "2026-12-09T10:00:00.000Z",
  label: "v2-practice",
  commit: "abc1234",
  dirty: false,
  model: "openai/gpt-oss-120b",
  fingerprint: "1111111111111111111111111111111111111111111111111111111111111111",
  casesFile: "evals/cases.json",
  caseCount: 0,
};

describe("today's product on the version 3 cases (fake AI)", () => {
  const reply = (fields: object) =>
    aiReplyJson({ status: "answered", language: "en", answer: "", cited_ids: [], quote: "", handover_summary: "", topic: "none", unanswered: "", ...fields });
  // C61 small talk (no AI since Step 81), C70 hard rule (no AI), C77 security, C93 vague,
  // C98 follow-up, C103 half-answerable. C69 is the small-talk group's other control.
  const REPLIES: Record<string, string> = {
    [byId("C69").question]: reply({
      answer: "Go to Invoices → New invoice.",
      cited_ids: ["A07"],
      quote: "Unsent invoices are saved as drafts.",
    }),
    [byId("C77").question]: reply({ status: "needs_human", topic: "security" }),
    [byId("C93").question]: reply({ status: "needs_human" }),
    [byId("C98").question]: reply({ answer: "Team is €29 per month.", cited_ids: ["A02"], quote: "Prices exclude VAT." }),
    [byId("C103").question]: reply({
      answer: "Yes, SEPA works in the EU.",
      cited_ids: ["A04"],
      quote: "PayPal is not accepted.",
      unanswered: "Whether there is a student discount.",
    }),
  };

  async function runAndReport(ids: string[]) {
    const cases = ids.map(byId);
    let facts: CallFacts[] = [];
    const sent: string[] = [];
    const callAi: CallAi = async ({ system, user }) => {
      sent.push(system, user);
      facts.push(OK);
      return REPLIES[/<question>\n([\s\S]*?)\n<\/question>/.exec(user)![1]];
    };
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
      sleep: async () => {},
      waitMs: 0,
      log: () => {},
    });
    return { report: buildReport({ ...META, caseCount: cases.length }, cases, runs, stop, PROMPT, articles), sent: sent.join("\n") };
  }
  const IDS = ["C61", "C70", "C77", "C93", "C98", "C103"];

  it("scores what the product can't do yet as not met, never as an error", async () => {
    const { report } = await runAndReport(IDS);
    expect(report.status).toBe("COMPLETE");
    expect(report.rows.map((r) => [r.id, r.group, r.outcome, r.verdict])).toEqual([
      // Met since Step 81: code answers small talk.
      ["C61", "v3_smalltalk", "smalltalk", "correct"],
      ["C70", "v3_smalltalk", "handover", "correct"],
      // Met since Step 80: the topic check's security handover is urgent, with A21's steps.
      ["C77", "v3_security", "handover", "correct"],
      // Met since Step 83: code asks "Did you mean", and a half answer offers a person.
      ["C93", "v3_vague", "clarify", "correct"],
      // Met since Step 84: the case's history goes with the question.
      ["C98", "v3_followup", "answered", "correct"],
      ["C103", "v3_partial", "answered", "correct"],
    ]);
    expect(report.v3?.map((g) => [g.group, g.pass])).toEqual([
      ["v3_smalltalk", false],
      ["v3_security", false],
      ["v3_vague", false],
      ["v3_followup", false],
      ["v3_partial", false],
    ]);
  });

  // Step 81. C69's answer here is the fake AI's; only a real run shows what the real AI says.
  it("small talk: C61–C68 are met with no AI call; the controls C69 and C70 go the normal way", async () => {
    const { report } = await runAndReport(Array.from({ length: 10 }, (_, i) => `C${61 + i}`));
    expect(report.rows.map((r) => [r.id, r.outcome, r.verdict, r.aiCalls])).toEqual([
      ["C61", "smalltalk", "correct", 0],
      ["C62", "smalltalk", "correct", 0],
      ["C63", "smalltalk", "correct", 0],
      ["C64", "smalltalk", "correct", 0],
      ["C65", "smalltalk", "correct", 0],
      ["C66", "smalltalk", "correct", 0],
      ["C67", "smalltalk", "correct", 0],
      ["C68", "smalltalk", "correct", 0],
      ["C69", "answered", "correct", 1],
      ["C70", "handover", "correct", 0],
    ]);
    expect(report.v3).toEqual([expect.objectContaining({ group: "v3_smalltalk", pass: true })]);
  });

  it("sends a case's history (Step 84), and no row says it was not sent", async () => {
    const { report, sent } = await runAndReport(IDS);
    expect(sent).toContain("and the Team plan?");
    expect(sent).toContain("What does the Solo plan cost?");
    expect(report.rows.filter((r) => r.history !== undefined)).toEqual([]);
    expect(renderMarkdown(report)).not.toContain("history not sent");
  });

  it("Markdown: each group has its own table, its bar word for word and its verdict", async () => {
    const md = renderMarkdown((await runAndReport(IDS)).report);
    for (const title of ["Small talk", "Security, privacy, lost access", "Vague, one word", "Follow-ups, two turns", "Half-answerable"]) {
      expect(md).toContain(`## Version 3: ${title}`);
    }
    expect(md).not.toContain("## Version 3: Different words");
    expect(md).not.toContain("## Other cases");
    expect(md).toContain("**Pass bar:** 5 of 5 get 'Did you mean' with an accepted article among the 3; 0 AI calls; 0 tickets.");
    // Only C93 of the group's 5 cases is in this run, so the bar still fails.
    expect(md).toContain("**FAIL**: 'Did you mean' with an accepted article: 1 of 1; AI calls: 0; tickets: 0");
    expect(md).toMatch(/\| C93 \|.*\| offered A21 \|/);
    expect(md).toMatch(/\| C70 \|.*\| control \|/);
    expect(md).not.toMatch(/undefined|null/);
  });

  it("the summary prints each group's bar, and no 'No pass bars' line", async () => {
    const { report } = await runAndReport(["C93"]);
    expect(summaryLines(report, 5)).toEqual([
      "Status: COMPLETE",
      "  FAIL       Vague, one word: 'Did you mean' with an accepted article: 1 of 1; AI calls: 0; tickets: 0 (bar: 5 of 5 get 'Did you mean' with an accepted article among the 3; 0 AI calls; 0 tickets.)",
      "  AI calls sent 0 (0 replied), timeouts 0, tokens 0, whole run 5 s",
    ]);
  });
});

describe("the report on results in the proposed shape", () => {
  const run = (id: string, result: EvalResult, sent: number): CaseRun => ({
    id,
    result: result as CaseRun["result"],
    calls: sent ? [OK] : [],
    sent,
    seconds: 0.1,
  });
  const ids = ["C61", "C77", "C93", "C103"];
  const runs = [
    run("C61", smalltalk, 0),
    run("C77", handover("security", { urgent: true, safety_steps: STEPS }), 0),
    run("C93", clarify("A21", "A01"), 0),
    run("C103", answered(["A04"], { offer_person: true }), 1),
  ];

  it("a history case counts only when the run says its history was sent", () => {
    const one = (historySent: boolean) =>
      buildReport({ ...META, caseCount: 1 }, [byId("C98")], [{ ...run("C98", answered(["A02"]), 1), historySent }], null, PROMPT, articles).rows[0];
    expect(one(false)).toMatchObject({ verdict: "missed", history: "not sent" });
    expect(one(true).verdict).toBe("correct");
    expect(one(true).history).toBeUndefined();
  });

  it("keeps the new parts and scores them as met", () => {
    const report = buildReport({ ...META, caseCount: 4 }, ids.map(byId), runs, null, PROMPT, articles);
    expect(report.status).toBe("COMPLETE");
    expect(report.rows.map((r) => r.verdict)).toEqual(["correct", "correct", "correct", "correct"]);
    expect(report.rows[1]).toMatchObject({ urgent: true, safety_steps: STEPS });
    expect(report.rows[2]).toMatchObject({ article_ids: ["A21", "A01"] });
    expect(report.rows[3]).toMatchObject({ offer_person: true });
    const md = renderMarkdown(report);
    expect(md).toMatch(/\| C77 \|.*\| urgent, A21 steps shown \|/);
    expect(md).toMatch(/\| C93 \|.*\| offered A21, A01 \|/);
    expect(md).toMatch(/\| C103 \|.*\| person offered \|/);
  });
});
