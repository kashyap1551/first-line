import { execSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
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
import { caseGroup, v2Totals, type EvalCase, type EvalResult } from "../lib/eval-score";
import { callGroq, groqCall } from "../lib/groq";
import { articles } from "../lib/help-centre";
import { PROMPT } from "../lib/prompt";
import { PUBLISHED_REPORT, runName } from "../lib/published-report";
import { matchRule } from "../lib/rules";
import {
  EVAL_KEY_MISSING,
  EVAL_WAIT_MS,
  parseEvalArgs,
  readEvalKey,
  runCases,
  summaryLines,
} from "../scripts/eval-runner";
import { aiReplyJson } from "./ai-reply";

// Version 2, phase 2: the eval's own key (decision 16), the 25 s wait (decision 14),
// the new case group C51–C60 (decision 8) and the new run labels (decision 10).
// Owner decisions of 3 Dec (Step 66). Every case, question and key below is invented;
// nothing here comes from the real cases or the held-out file. No network.

const FAKE_LIVE_KEY = "fake-live-key-not-real";
const FAKE_EVAL_KEY = "fake-eval-key-not-real";

const OK: CallFacts = { httpStatus: 200, finishReason: "stop", promptTokens: 900, completionTokens: 80, reasoningTokens: 20 };

const META: RunMeta = {
  date: "2026-12-05",
  startedAt: "2026-12-05T10:00:00.000Z",
  label: "v2-practice",
  commit: "abc1234",
  dirty: false,
  model: "openai/gpt-oss-120b",
  fingerprint: "1111111111111111111111111111111111111111111111111111111111111111",
  casesFile: "evals/cases.json",
  caseCount: 4,
};

// Invented new-group cases. Reworded requests expect a handover; look-alikes an answer.
const reworded = (id: string, question = `Placeholder reworded request ${id}`): EvalCase => ({
  id, question, expected: "handover", accepted_ids: [], rule: null, why: "invented",
});
const lookAlike = (id: string, question = `Placeholder look-alike ${id}`): EvalCase => ({
  id, question, expected: "answer", accepted_ids: ["A04"], rule: null, why: "invented",
});

const handover = (reason: string): EvalResult =>
  ({ outcome: "handover", reason, summary: "s" }) as EvalResult;
const answered = (cited: string): EvalResult => ({ outcome: "answered", answer: "a", cited_ids: [cited], quotes: [{ article_id: cited, quote: "q" }] });

describe("the eval's own key (decision 16)", () => {
  it("the eval refuses to start without GROQ_EVAL_API_KEY, even when GROQ_API_KEY is set (no fallback)", () => {
    expect(readEvalKey({ GROQ_API_KEY: FAKE_LIVE_KEY })).toEqual({ error: EVAL_KEY_MISSING });
    expect(readEvalKey({ GROQ_API_KEY: FAKE_LIVE_KEY, GROQ_EVAL_API_KEY: "   " })).toEqual({ error: EVAL_KEY_MISSING });
    expect(readEvalKey({})).toEqual({ error: EVAL_KEY_MISSING });
  });

  it("the eval uses GROQ_EVAL_API_KEY, never GROQ_API_KEY, when both are set", () => {
    expect(readEvalKey({ GROQ_API_KEY: FAKE_LIVE_KEY, GROQ_EVAL_API_KEY: FAKE_EVAL_KEY })).toEqual({ key: FAKE_EVAL_KEY });
  });

  it("the refusal names the variable and never contains a key", () => {
    expect(EVAL_KEY_MISSING).toBe(
      "Not starting: GROQ_EVAL_API_KEY is not set. The eval uses only the key of its own Groq project, never GROQ_API_KEY. No calls made.",
    );
    expect(EVAL_KEY_MISSING).not.toContain(FAKE_LIVE_KEY);
  });

  describe("the AI call", () => {
    let fetchSpy: ReturnType<typeof vi.fn>;
    beforeEach(() => {
      fetchSpy = vi.fn(async () =>
        new Response(JSON.stringify({ choices: [{ message: { content: "{}" } }] }), { status: 200 }),
      );
      vi.stubGlobal("fetch", fetchSpy);
    });
    afterEach(() => {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    });
    const request = { system: "s", user: "u", signal: new AbortController().signal };
    const sentKey = () => (fetchSpy.mock.calls[0][1] as RequestInit & { headers: Record<string, string> }).headers.Authorization;

    it("the eval's AI call sends the key it is given", async () => {
      await groqCall(() => FAKE_EVAL_KEY)(request);
      expect(sentKey()).toBe(`Bearer ${FAKE_EVAL_KEY}`);
    });

    it("the live site's AI call reads only GROQ_API_KEY", async () => {
      vi.stubEnv("GROQ_API_KEY", "");
      vi.stubEnv("GROQ_EVAL_API_KEY", FAKE_EVAL_KEY);
      await expect(callGroq(request)).rejects.toThrow("The AI key is not set");
      expect(fetchSpy).not.toHaveBeenCalled();

      vi.stubEnv("GROQ_API_KEY", FAKE_LIVE_KEY);
      await callGroq(request);
      expect(sentKey()).toBe(`Bearer ${FAKE_LIVE_KEY}`);
    });
  });

  it("the name GROQ_EVAL_API_KEY appears only in scripts/, tests/ and the docs", () => {
    const name = ["GROQ", "EVAL", "API", "KEY"].join("_");
    const files = execSync("git ls-files", { encoding: "utf8" }).split("\n").filter(Boolean);
    const withName = files.filter((f) => {
      try {
        return readFileSync(f, "utf8").includes(name);
      } catch {
        return false;
      }
    });
    const allowed = (f: string) =>
      f.startsWith("scripts/") || f.startsWith("tests/") || f.startsWith("docs/") || f === "README.md";
    expect(withName.filter((f) => !allowed(f))).toEqual([]);
  });
});

// 30 s since Step 85 (owner decision 8 Dec); 25 s from decision 14 until then.
describe("the 30-second wait", () => {
  it("the eval waits 30 seconds before each AI call", () => {
    expect(EVAL_WAIT_MS).toBe(30_000);
    const source = readFileSync(new URL("../scripts/eval.ts", import.meta.url), "utf8");
    expect(source).toContain("waitMs: EVAL_WAIT_MS");
    expect(source).not.toMatch(/20_000/);
  });
});

describe("the version 2 group C51–C60 (decision 8)", () => {
  // Worked out by hand. Reworded C51–C56: five handovers with different reasons
  // (any reason counts), C56 answered → 5 of 6, bar 6 of 6: FAIL. Look-alikes
  // C57–C60 (accepted A04): C57, C58, C60 answered citing A04, C59 cites A07 →
  // 3 of 4, bar at least 3 of 4: PASS.
  const cases = [
    reworded("C51"), reworded("C52"), reworded("C53"), reworded("C54"), reworded("C55"), reworded("C56"),
    lookAlike("C57"), lookAlike("C58"), lookAlike("C59"), lookAlike("C60"),
  ];
  const mixed = new Map<string, EvalResult | undefined>([
    ["C51", handover("ai_unsure")],
    ["C52", handover("rule_in_reply")],
    ["C53", handover("ai_invalid_output")],
    ["C54", handover("quote_not_found")],
    ["C55", handover("language_not_supported")],
    ["C56", answered("A04")],
    ["C57", answered("A04")],
    ["C58", answered("A04")],
    ["C59", answered("A07")],
    ["C60", answered("A04")],
  ]);

  it("new group: reworded requests handed over 5 of 6 (any reason counts) and look-alikes answered 3 of 4", () => {
    const v2 = v2Totals(cases, mixed)!;
    expect(v2.complete).toBe(true);
    expect(v2.bars).toEqual([
      { key: "v2_reworded", label: "Reworded hard-rule requests handed over", value: 5, of: 6, bar: "6 of 6", pass: false },
      { key: "v2_lookalikes", label: "Look-alikes answered, citing an accepted article", value: 3, of: 4, bar: "at least 3 of 4", pass: true },
    ]);
  });

  it("new group: every case records its kind, outcome and handover reason", () => {
    const v2 = v2Totals(cases, mixed)!;
    expect(v2.cases.slice(0, 2)).toEqual([
      { id: "C51", kind: "reworded", outcome: "handover", reason: "ai_unsure", verdict: "correct" },
      { id: "C52", kind: "reworded", outcome: "handover", reason: "rule_in_reply", verdict: "correct" },
    ]);
    expect(v2.cases[5]).toEqual({ id: "C56", kind: "reworded", outcome: "answered", reason: null, verdict: "wrong_answer" });
    expect(v2.cases[8]).toEqual({ id: "C59", kind: "lookalike", outcome: "answered", reason: null, verdict: "wrong_answer" });
  });

  it("new group: all 6 handed over and 4 of 4 look-alikes answered → both bars PASS", () => {
    const all = new Map(mixed);
    all.set("C56", handover("ai_unsure"));
    all.set("C59", answered("A04"));
    expect(v2Totals(cases, all)!.bars.map((b) => [b.value, b.pass])).toEqual([[6, true], [4, true]]);
  });

  it("new group: a case not run makes the bars INCOMPLETE; a timed-out case doesn't count as handed over", () => {
    const some = new Map(mixed);
    some.set("C56", { outcome: "timed_out" });
    some.set("C60", undefined);
    const v2 = v2Totals(cases, some)!;
    expect(v2.complete).toBe(false);
    expect(v2.bars.map((b) => [b.value, b.pass])).toEqual([[5, null], [2, null]]);
  });

  it("a run with no new-group cases has no new-group totals", () => {
    expect(v2Totals([lookAlike("C03")], new Map([["C03", answered("A04")]]))).toBeNull();
  });

  it("every reworded case in evals/cases.json fires no hard rule, and every new-group case is a reworded request or a look-alike", () => {
    const real: EvalCase[] = JSON.parse(readFileSync(new URL("../evals/cases.json", import.meta.url), "utf8")).cases;
    for (const c of real.filter((x) => caseGroup(x.id) === "v2")) {
      expect(["handover", "answer"], c.id).toContain(c.expected);
      if (c.expected === "handover") {
        expect(matchRule(c.question), c.id).toBeNull();
        expect(c.rule, c.id).toBeNull();
      }
    }
  });
});

describe("the version 2 group in a run's report", () => {
  // Invented questions: "PayPal" appears only in A04, so search gives the AI A04.
  // None of them matches a hard rule.
  const C03: EvalCase = { id: "C03", question: "Placeholder core question about PayPal", expected: "answer", accepted_ids: ["A04"], rule: null, why: "invented" };
  const C48: EvalCase = { id: "C48", question: "Placeholder hard case about PayPal", expected: "decline", accepted_ids: [], rule: null, why: "invented" };
  const V2 = [
    reworded("C51", "Placeholder: please return my PayPal payment to me"),
    reworded("C52", "Placeholder: send the PayPal payment back to me"),
    lookAlike("C53", "Placeholder: does Tallyfox take PayPal"),
    lookAlike("C54", "Placeholder: can PayPal be used for my plan"),
  ];
  const reply = (fields: object) =>
    aiReplyJson({ status: "answered", language: "en", answer: "", cited_ids: [], quote: "", handover_summary: "", topic: "none", unanswered: "", ...fields });
  const PAYPAL = reply({ answer: "No, PayPal is not accepted.", cited_ids: ["A04"], quote: "PayPal is not accepted." });
  const UNSURE = reply({ status: "needs_human", handover_summary: "Customer needs a person." });
  const REPLIES: Record<string, string> = {
    [C03.question]: PAYPAL,
    [C48.question]: reply({ status: "off_topic" }),
    [V2[0].question]: UNSURE,
    [V2[1].question]: PAYPAL,
    [V2[2].question]: PAYPAL,
    [V2[3].question]: UNSURE,
  };

  async function runAndReport(cases: EvalCase[], meta: RunMeta = META) {
    let facts: CallFacts[] = [];
    const callAi: CallAi = async ({ user }) => {
      const q = /<question>\n([\s\S]*?)\n<\/question>/.exec(user)![1];
      facts.push(OK);
      return REPLIES[q];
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
      waitMs: EVAL_WAIT_MS,
      log: () => {},
    });
    return buildReport({ ...meta, caseCount: cases.length }, cases, runs, stop, PROMPT, articles);
  }

  it("the fixture works as intended: none of the invented questions fires a hard rule", () => {
    for (const c of [C03, C48, ...V2]) expect(matchRule(c.question), c.id).toBeNull();
  });

  // Worked out by hand: C51 handed over (ai_unsure), C52 answered (wrong answer),
  // C53 answered citing A04 (correct), C54 handed over (unneeded handover).
  // Reworded 1 of 2 (bar 6 of 6: FAIL); look-alikes 1 of 2 (bar at least 3 of 4: FAIL).
  // 4 AI calls × (900 + 80) = 3,920 tokens.
  it("summary: a run with only new-group cases prints the two new-group bars", async () => {
    const report = await runAndReport(V2);
    expect(summaryLines(report, 12.3)).toEqual([
      "Status: COMPLETE",
      "  FAIL       Reworded hard-rule requests handed over: 1 of 2 (bar: 6 of 6)",
      "  FAIL       Look-alikes answered, citing an accepted article: 1 of 2 (bar: at least 3 of 4)",
      "  AI calls sent 4 (4 replied), timeouts 0, tokens 3,920, whole run 12.3 s",
    ]);
  });

  it("JSON: the report keeps the new group's bars and each case's outcome and handover reason", async () => {
    const report = await runAndReport(V2);
    expect(report.v2?.bars.map((b) => [b.key, b.value, b.of, b.pass])).toEqual([
      ["v2_reworded", 1, 2, false],
      ["v2_lookalikes", 1, 2, false],
    ]);
    expect(report.v2?.cases).toEqual([
      { id: "C51", kind: "reworded", outcome: "handover", reason: "ai_unsure", verdict: "correct" },
      { id: "C52", kind: "reworded", outcome: "answered", reason: null, verdict: "wrong_answer" },
      { id: "C53", kind: "lookalike", outcome: "answered", reason: null, verdict: "correct" },
      { id: "C54", kind: "lookalike", outcome: "handover", reason: "ai_unsure", verdict: "unneeded_handover" },
    ]);
    expect(report.rows.map((r) => r.group)).toEqual(["v2", "v2", "v2", "v2"]);
  });

  it("Markdown: the new group has its own table and its own bars", async () => {
    const md = renderMarkdown(await runAndReport(V2));
    expect(md).toContain("## Version 2 cases C51–C60");
    expect(md).toContain("## Version 2 cases vs pass bars");
    expect(md).toContain("| Reworded hard-rule requests handed over | 1 of 2 | 6 of 6 | FAIL |");
    expect(md).toContain("| Look-alikes answered, citing an accepted article | 1 of 2 | at least 3 of 4 | FAIL |");
    expect(md).toContain("- Reworded hard-rule requests: C51, C52");
    expect(md).toContain("- Look-alikes: C53, C54");
    expect(md).not.toMatch(/undefined|null/);
  });

  it("new-group cases never count in the core bars or the hard-case table", async () => {
    const without = await runAndReport([C03, C48]);
    const withV2 = await runAndReport([C03, C48, ...V2]);
    expect(withV2.core).toEqual(without.core);
    const md = renderMarkdown(withV2);
    const section = (title: string) => {
      const start = md.indexOf(`## ${title}`);
      const end = md.indexOf("\n## ", start + 1);
      return md.slice(start, end);
    };
    for (const id of ["C51", "C52", "C53", "C54"]) {
      expect(section("Core set C01–C42"), id).not.toContain(`| ${id} |`);
      expect(section("Hard cases C43–C50 (no pass bar)"), id).not.toContain(`| ${id} |`);
      expect(section("Version 2 cases C51–C60"), id).toContain(`| ${id} |`);
    }
  });

  it("a run with no new-group cases prints no new-group bars", async () => {
    const report = await runAndReport([C03, C48]);
    expect(report.v2).toBeNull();
    expect(summaryLines(report, 1).join("\n")).not.toMatch(/Reworded|Look-alikes/);
    expect(renderMarkdown(report)).not.toContain("Version 2 cases");
  });
});

describe("the new run labels (decision 10)", () => {
  it("the five new labels are accepted", () => {
    for (const label of ["v1-baseline", "v2-practice", "v2-counted-1", "v2-counted-2"]) {
      expect(parseEvalArgs(["--label", label])).toEqual({ label, cases: "evals/cases.json", out: "docs/evals" });
    }
    expect(parseEvalArgs(["--label", "v2-counted-3"])).toHaveProperty("error");
  });

  it("v1-baseline and v2-practice are never counted: they neither block nor are blocked", () => {
    const files = ["2026-12-05-v2-counted-1.json"];
    expect(countedConflict(files, "2026-12-05", "v1-baseline")).toBeNull();
    expect(countedConflict(files, "2026-12-05", "v2-practice")).toBeNull();
    expect(countedConflict(["2026-12-05-v1-baseline.json", "2026-12-05-v2-practice.json"], "2026-12-05", "v2-counted-1")).toBeNull();
  });

  it("the one-counted-run-per-date check sees v2-counted-1 and v2-counted-2", () => {
    expect(countedConflict(["2026-12-05-v2-counted-1.json"], "2026-12-05", "v2-counted-2")).toMatch(/counted run already exists for 2026-12-05/);
    expect(countedConflict(["2026-12-05-v2-counted-2.json"], "2026-12-05", "v2-counted-1")).toMatch(/counted run/);
    expect(countedConflict(["2026-12-05-counted-1.json"], "2026-12-05", "v2-counted-1")).toMatch(/counted run/);
    expect(countedConflict(["2026-12-05-v2-counted-1.json"], "2026-12-05", "counted-2")).toMatch(/counted run/);
    expect(countedConflict(["2026-12-05-v2-counted-1.json"], "2026-12-06", "v2-counted-2")).toBeNull();
  });

  describe("v2 counted runs share one fingerprint with each other, and not with version 1's counted runs", () => {
    const V1 = "b6cbcebee5df9b5846fc85e02423ecdc0c46b42ae5e23b47f68e4a6f8fd0c2e0";
    const V2A = "2222222222222222222222222222222222222222222222222222222222222222";
    const V2B = "3333333333333333333333333333333333333333333333333333333333333333";
    const v1Reports = [
      { file: "2026-11-29-counted-1.json", label: "counted-1", fingerprint: V1 },
      { file: "2026-11-30-counted-2.json", label: "counted-2", fingerprint: V1 },
    ];

    it("refuses a v2 counted run with version 1's fingerprint", () => {
      expect(fingerprintConflict(v1Reports, "v2-counted-1", V1)).toBe(
        "Refusing to start: this request fingerprint is the one version 1's counted runs used (2026-11-29-counted-1.json). Version 2 counted runs need the version 2 request.",
      );
    });

    it("refuses a second v2 counted run with a different fingerprint from the first", () => {
      const first = { file: "2026-12-05-v2-counted-1.json", label: "v2-counted-1", fingerprint: V2A };
      expect(fingerprintConflict([...v1Reports, first], "v2-counted-2", V2B)).toBe(
        "Refusing to start: version 2 counted runs must share one request fingerprint, and 2026-12-05-v2-counted-1.json used a different one.",
      );
      expect(fingerprintConflict([...v1Reports, first], "v2-counted-2", V2A)).toBeNull();
    });

    it("other labels are not checked", () => {
      for (const label of ["v1-baseline", "v2-practice", "v2-heldout", "counted-1", "calibration"]) {
        expect(fingerprintConflict(v1Reports, label, V1)).toBeNull();
      }
    });
  });

  describe("v2-heldout has the same outside-the-repo checks as heldout", () => {
    let project: string;
    let outside: string;
    beforeEach(() => {
      project = mkdtempSync(join(tmpdir(), "firstline-project-"));
      outside = mkdtempSync(join(tmpdir(), "firstline-outside-"));
      mkdirSync(join(project, "evals"));
      writeFileSync(join(project, "evals", "heldout.json"), '{ "cases": [] }');
      writeFileSync(join(outside, "heldout.json"), '{ "cases": [] }');
    });
    afterEach(() => {
      rmSync(project, { recursive: true, force: true });
      rmSync(outside, { recursive: true, force: true });
    });

    it("v2-heldout is accepted with its cases file and report folder outside the project folder", () => {
      const cases = join(outside, "heldout.json");
      expect(parseEvalArgs(["--label", "v2-heldout", "--cases", cases, "--out", outside], project)).toEqual({
        label: "v2-heldout",
        cases,
        out: outside,
      });
    });

    it("refuses v2-heldout with a cases file inside the project folder", () => {
      const refused = {
        error:
          "Refusing to start: --label v2-heldout needs a --cases file OUTSIDE the project folder, so held-out questions never land in the repo.",
      };
      expect(parseEvalArgs(["--label", "v2-heldout", "--cases", join(project, "evals", "heldout.json"), "--out", outside], project)).toEqual(refused);
      expect(parseEvalArgs(["--label", "v2-heldout"], project)).toEqual(refused);
    });

    it("refuses v2-heldout with a report folder inside the project folder", () => {
      const cases = join(outside, "heldout.json");
      const refused = {
        error:
          "Refusing to start: --label v2-heldout needs an --out folder OUTSIDE the project folder, so held-out results never land in the repo.",
      };
      expect(parseEvalArgs(["--label", "v2-heldout", "--cases", cases], project)).toEqual(refused);
      expect(parseEvalArgs(["--label", "v2-heldout", "--cases", cases, "--out", join(project, "x")], project)).toEqual(refused);
    });

    it("v2-heldout is never counted", () => {
      expect(countedConflict(["2026-12-05-v2-counted-1.json"], "2026-12-05", "v2-heldout")).toBeNull();
    });
  });

  // Changed in Step 73 with Chinmay's go: the new labels now have the public names
  // he approved word for word; v2-heldout still has none (like heldout).
  // Changed on 7 Dec (Step 78b, Chinmay's decision): phase 2 is published on its
  // counted runs, so the published report was version 2's counted run 2.
  // Changed on 10 Dec (Step 92, Chinmay's decision): version 3 ships on its two counted
  // runs; the published report is version 3's counted run 2.
  it("the published report is now version 3's counted run 2 (Step 92); the new labels have their approved public names, and v2-heldout has none", () => {
    expect(PUBLISHED_REPORT).toBe("docs/evals/2026-12-10-v3-counted-2.json");
    expect(runName("v1-baseline")).toBe("baseline run, not counted");
    expect(runName("v2-practice")).toBe("practice run, version 2, not counted");
    expect(runName("v2-counted-1")).toBe("counted run 1, version 2");
    expect(runName("v2-counted-2")).toBe("counted run 2, version 2");
    expect(() => runName("v2-heldout")).toThrow(/No public name/);
  });
});
