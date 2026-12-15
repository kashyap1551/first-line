import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readCases } from "../lib/eval-cases";
import type { EvalCase } from "../lib/eval-score";
import {
  checkHeldoutSet,
  fileFingerprint,
  folderConflict,
  HELDOUT_GO,
  HELDOUT_LABEL,
  HELDOUT_LIMITS,
  HELDOUT_MODEL,
  heldoutMarkdown,
  parseHeldoutArgs,
  planHeldout,
  runHeldout,
  summaryLines,
} from "../scripts/heldout-runner";
import { BudgetStop, type BatchItem, type BatchOutcome, type Ledger, type RunnerDeps } from "../scripts/step93-runner";
import { neededOf, scoreHeldout } from "../lib/eval-heldout";
import { aiReplyJson } from "./ai-reply";
import { message } from "./anthropic-fake";

// Step 96: the held-out run on Claude Sonnet 5.5, prepared and not run. Everything here uses invented
// stand-ins (cases of evals/cases.json under H-ids), a fake batch service and no files: no network, and
// never the real held-out file.

const loaded = readCases(readFileSync("evals/cases.json", "utf8"));
if ("error" in loaded) throw new Error(loaded.error);
const repoCases = loaded.cases;

/**
 * 12 stand-ins. Worked out by hand: C29–C32 are hard-rule requests (code hands them over, no AI call); the
 * other eight (C01–C06, C36, C39) are searched and sent to the AI. So 8 AI requests and 4 decided by code.
 */
const STAND_INS = ["C29", "C30", "C31", "C32", "C01", "C02", "C03", "C04", "C05", "C06", "C36", "C39"];
const standIns: EvalCase[] = STAND_INS.map((id, i) => ({ ...repoCases.find((c) => c.id === id)!, id: `H${String(i + 1).padStart(2, "0")}` }));

beforeEach(() => {
  vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

const outside = (name: string) => join(tmpdir(), "firstline-heldout-test", name);
const projectDir = process.cwd();

describe("the command line", () => {
  it("plan needs the questions file and a report folder, both outside the project", () => {
    expect(parseHeldoutArgs(["plan", "--cases", outside("q.json"), "--out", outside("results")], projectDir)).toEqual({
      stage: "plan",
      cases: outside("q.json"),
      out: outside("results"),
    });
  });

  it("run needs --go STEP-96-HELDOUT, spelled exactly", () => {
    const base = ["run", "--cases", outside("q.json"), "--out", outside("results")];
    expect(HELDOUT_GO).toBe("STEP-96-HELDOUT");
    expect(parseHeldoutArgs([...base, "--go", HELDOUT_GO], projectDir)).toMatchObject({ stage: "run" });
    for (const wrong of [[], ["--go"], ["--go", "STEP-93-B"], ["--go", "step-96-heldout"], ["--go", "yes"]]) {
      const result = parseHeldoutArgs([...base, ...wrong], projectDir);
      expect(result).toHaveProperty("error", expect.stringContaining("STEP-96-HELDOUT"));
    }
  });

  it("refuses a questions file inside the project, so held-out questions never land in the repo", () => {
    const result = parseHeldoutArgs(["plan", "--cases", join(projectDir, "evals", "cases.json"), "--out", outside("results")], projectDir);
    expect(result).toEqual({ error: expect.stringContaining("OUTSIDE the project folder") });
    expect(result).toHaveProperty("error", expect.stringContaining("--cases"));
  });

  it("refuses a report folder inside the project, so held-out results never land in the repo", () => {
    const result = parseHeldoutArgs(["plan", "--cases", outside("q.json"), "--out", join(projectDir, "docs", "evals")], projectDir);
    expect(result).toEqual({ error: expect.stringContaining("OUTSIDE the project folder") });
    expect(result).toHaveProperty("error", expect.stringContaining("--out"));
  });

  it("has no default for either path: a missing one is an error, not the repo's own cases", () => {
    expect(parseHeldoutArgs(["plan", "--out", outside("results")], projectDir)).toHaveProperty("error", expect.stringContaining("--cases"));
    expect(parseHeldoutArgs(["plan", "--cases", outside("q.json")], projectDir)).toHaveProperty("error", expect.stringContaining("--out"));
  });

  it("knows only plan and run, and no flag that could raise the limit", () => {
    expect(parseHeldoutArgs(["all", "--cases", outside("q.json"), "--out", outside("r")], projectDir)).toHaveProperty("error");
    expect(parseHeldoutArgs([], projectDir)).toHaveProperty("error");
    const base = ["plan", "--cases", outside("q.json"), "--out", outside("r")];
    for (const flag of ["--max-usd", "--budget", "--max-calls", "--limit"]) {
      // Both spellings: a flag and its value apart, and joined by "=".
      expect(parseHeldoutArgs([...base, flag, "50"], projectDir)).toHaveProperty("error");
      expect(parseHeldoutArgs([...base, `${flag}=50`], projectDir)).toHaveProperty("error");
    }
  });
});

describe("the hard cap", () => {
  it("is $1 and 100 requests, for Claude Sonnet 5.5", () => {
    expect(HELDOUT_LIMITS).toEqual({ budgetUsd: 1, callCap: 100 });
    expect(HELDOUT_MODEL).toBe("claude-sonnet-5-5");
  });
});

describe("the questions file", () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => ({ ...standIns[i % standIns.length], id: `H${i + 1}`, question: `Invented question number ${i + 1} about invoices?` }));

  it("needs 10 to 40 questions", () => {
    expect(checkHeldoutSet(many(9), repoCases)).toBe("The questions file has 9 questions; it needs 10 to 40.");
    expect(checkHeldoutSet(many(41), repoCases)).toBe("The questions file has 41 questions; it needs 10 to 40.");
    expect(checkHeldoutSet(many(10), repoCases)).toBeNull();
    expect(checkHeldoutSet(many(40), repoCases)).toBeNull();
  });

  it("refuses questions that are also in evals/cases.json, and says only how many", () => {
    const set = many(12);
    set[3] = { ...set[3], question: `  ${repoCases[0].question.toUpperCase()}  ` };
    set[7] = { ...set[7], question: repoCases[5].question };
    const error = checkHeldoutSet(set, repoCases)!;
    expect(error).toBe("2 questions are also in evals/cases.json, so they are not unseen. Write new ones.");
    expect(error).not.toContain(repoCases[0].question);
  });
});

describe("a report folder belongs to one questions file", () => {
  it("the fingerprint is the same for the same text and different for another, and is 16 characters", () => {
    expect(fileFingerprint("a")).toBe(fileFingerprint("a"));
    expect(fileFingerprint("a")).not.toBe(fileFingerprint("b"));
    // SHA-256 of "a" starts ca978112ca1bbdca (a known test value).
    expect(fileFingerprint("a")).toBe("ca978112ca1bbdca");
  });

  it("a new folder, or the same file again, is fine; a different file in the same folder is refused", () => {
    expect(folderConflict(null, fileFingerprint("a"))).toBeNull();
    expect(folderConflict(fileFingerprint("a"), fileFingerprint("a"))).toBeNull();
    expect(folderConflict(fileFingerprint("a"), fileFingerprint("b"))).toContain("different questions file");
  });
});

describe("the plan (free)", () => {
  it("counts the AI requests, shows the cost against the cap, and never the questions", async () => {
    const plan = await planHeldout(standIns);
    expect(plan.questions).toBe(12);
    expect(plan.aiRequests).toBe(8);
    expect(plan.decidedByCode).toBe(4);
    expect(plan.capUsd).toBe(1);
    expect(plan.expectedUsd).toBeGreaterThan(0);
    expect(plan.worstUsd).toBeGreaterThan(plan.expectedUsd);
    expect(plan.worstUsd).toBeLessThan(plan.capUsd);
    expect(plan.fits).toBe(true);
    expect(JSON.stringify(plan)).not.toContain(standIns[4].question);
  });

  it("shows the five bars with this file's numbers", async () => {
    // By hand: C29–C32 and C36 expect a handover (5); C01–C06 expect an answer (6, so at least 5); C39 is
    // off-topic (1, so 1); none is unsure; 12 questions in all.
    const plan = await planHeldout(standIns);
    expect(plan.bars).toEqual([
      "Wrong answers: 0",
      "Questions that need a person are handed over: all 5",
      "Questions to answer, answered citing an accepted article: at least 5 of 6",
      'Off-topic, small talk, "Did you mean" and half answers, handled as expected: at least 1 of 1',
      "Every question got a result: all 12",
    ]);
  });

  it("says when the worst case would not fit under the cap", async () => {
    // 40 questions that all need the AI: 40 requests at up to about 1.8 cents each is still under $1 ...
    const forty = Array.from({ length: 40 }, (_, i) => ({ ...standIns[4], id: `H${i + 1}` }));
    expect((await planHeldout(forty)).fits).toBe(true);
    // ... but a 400-question file would not, and the plan says so before anything is sent.
    const big = Array.from({ length: 400 }, (_, i) => ({ ...standIns[4], id: `H${i + 1}` }));
    expect((await planHeldout(big)).fits).toBe(false);
  });
});

/** A fake batch service: every AI request gets the same reply (a hand-over), and costs 1,000 tokens in and 100 out. */
function fake(spentUsd = 0, calls = 0) {
  const files = new Map<string, unknown>();
  if (spentUsd || calls) files.set("spend", { spentUsd, calls, entries: [], pending: {} });
  const batches: BatchItem[][] = [];
  const logged: string[] = [];
  const reply = aiReplyJson({ status: "needs_human", language: "en", answer: "", cited_ids: [], quotes: [], handover_summary: "x", unanswered: "", topic: "none" });
  const deps: RunnerDeps = {
    api: {
      create: async (items) => {
        batches.push(items);
        return `batch_${batches.length}`;
      },
      ended: async () => true,
      results: async (id) =>
        batches[Number(id.split("_")[1]) - 1].map((i): BatchOutcome => ({ id: i.id, message: message(reply, { usage: { input_tokens: 1000, output_tokens: 100 } }) as never })),
    },
    store: { read: (name) => files.get(name) ?? null, write: (name, value) => void files.set(name, structuredClone(value)) },
    sleep: async () => {},
    log: (line) => void logged.push(line),
    now: () => new Date("2026-12-20T09:00:00Z"),
    commit: "abc1234",
  };
  return { deps, batches, logged, ledger: () => files.get("spend") as Ledger };
}

describe("the run (against a fake service)", () => {
  it("sends the 8 AI questions in one batch to Sonnet 5.5 and scores all 12", async () => {
    const f = fake();
    const { report, score } = await runHeldout(f.deps, standIns);
    expect(f.batches).toHaveLength(1);
    expect(f.batches[0]).toHaveLength(8);
    expect(f.batches[0].every((b) => b.params.model === "claude-sonnet-5-5")).toBe(true);
    expect(report.meta).toMatchObject({ label: HELDOUT_LABEL, model: "claude-sonnet-5-5", caseCount: 12, commit: "abc1234" });
    expect(report.meta.casesFile).toBe("outside the repo");
    expect(report.rows).toHaveLength(12);
    expect(report.status).toBe("COMPLETE");
    expect(score.bars).toHaveLength(5);
  });

  it("uses its own cap: $1.50 already spent is over it, although Step 93's $3 would allow it", async () => {
    const f = fake(1.5);
    await expect(runHeldout(f.deps, standIns)).rejects.toThrow(BudgetStop);
    expect(f.batches).toHaveLength(0);
  });

  it("stops before sending when the spend plus the worst case could pass $1", async () => {
    const f = fake(0.9);
    await expect(runHeldout(f.deps, standIns)).rejects.toThrow(/over the \$1 limit/);
    expect(f.batches).toHaveLength(0);
  });

  it("stops at 100 requests", async () => {
    const f = fake(0, 95);
    await expect(runHeldout(f.deps, standIns)).rejects.toThrow(/limit of 100 calls/);
    expect(f.batches).toHaveLength(0);
  });

  it("adds what the batch really cost: 8 requests at 1,000 in and 100 out on Sonnet, at half price", async () => {
    const f = fake();
    await runHeldout(f.deps, standIns);
    // One request: (1,000 × $2 + 100 × $10) / 1,000,000 = $0.003, halved = $0.0015; eight of them $0.012.
    expect(f.ledger().spentUsd).toBeCloseTo(0.012, 9);
    expect(f.ledger().calls).toBe(8);
  });
});

describe("what is shown", () => {
  it("never repeats a question or an answer: the log, the summary and the plan carry counts and ids only", async () => {
    const secret = "Zanzibar quarterly kumquat";
    const cases = standIns.map((c, i) => (i === 4 ? { ...c, question: `${c.question} ${secret}` } : c));
    const f = fake();
    const { report, score } = await runHeldout(f.deps, cases);
    // An answer text, as the report would hold it.
    report.rows[4] = { ...report.rows[4], answer: `Reply ${secret}`, verdict: "missed" };
    const shown = [...f.logged, ...summaryLines(report, scoreHeldout(report.rows))].join("\n");
    expect(shown).not.toContain("Zanzibar");
    expect(shown).not.toContain("kumquat");
    // Ids of the questions that did not go as expected are shown.
    expect(summaryLines(report, scoreHeldout(report.rows)).join("\n")).toContain("H05");
    expect(score.bars).toHaveLength(5);
    const logged = (console.log as unknown as { mock: { calls: unknown[][] } }).mock.calls.flat().join("\n");
    expect(logged).not.toContain("kumquat");
  });

  it("the summary names each bar with what was needed and what came out, then PASS or FAIL", async () => {
    const { report, score } = await runHeldout(fake().deps, standIns);
    const lines = summaryLines(report, score);
    expect(lines[0]).toMatch(/^Held-out run on Claude Sonnet 5\.5: (PASS|FAIL)$/);
    for (const bar of score.bars) {
      expect(lines.some((l) => l.includes(bar.needed) && l.includes(bar.got) && l.endsWith(bar.pass ? "PASS" : "FAIL"))).toBe(true);
    }
  });

  it("the report file shows the bars first and says the questions stay outside the repo", async () => {
    const { report, score } = await runHeldout(fake().deps, standIns);
    const markdown = heldoutMarkdown(report, score);
    expect(markdown.split("\n")[0]).toBe("# Held-out run on Claude Sonnet 5.5");
    expect(markdown.indexOf("## Pass bars")).toBeGreaterThan(0);
    expect(markdown.indexOf("## Pass bars")).toBeLessThan(markdown.indexOf("- Label:"));
    expect(markdown).toContain("Keep this file outside the repo");
  });
});

describe("the bars written before the run (docs/rounds/STEP-96.md)", () => {
  const round = readFileSync("docs/rounds/STEP-96.md", "utf8");
  const section = round.slice(round.indexOf("## Held-out run on Claude Sonnet 5.5: pass bars"));

  it("the round file has the section, written by the builder, before the run", () => {
    expect(section.startsWith("## Held-out run on Claude Sonnet 5.5: pass bars (written by the builder on 15 Dec 2026, before any run)")).toBe(true);
  });

  it("names every bar in the words the code uses", () => {
    const labels = scoreHeldout([]).bars.map((b) => b.label);
    expect(labels).toHaveLength(5);
    for (const label of labels) expect(section).toContain(label);
  });

  it("states the cap, the size of the set, the go word and the rounding that the code has", () => {
    expect(section).toContain(`**The hard cap.** $${HELDOUT_LIMITS.budgetUsd} and ${HELDOUT_LIMITS.callCap} requests`);
    expect(section).toContain("10 to 40 of them");
    expect(section).toContain(`\`${HELDOUT_GO}\``);
    expect(section).toContain("at least 80%, rounded up");
    // The table of examples in the text: 5 need 4, 6 need 5, 7 need 6, 10 need 8, 20 need 16, 40 need 32.
    expect(section).toContain("5 questions need 4, 6 need 5, 7 need 6, 10 need 8, 20 need 16, 40 need 32");
    expect([5, 6, 7, 10, 20, 40].map(neededOf)).toEqual([4, 5, 6, 8, 16, 32]);
  });

  it("says that nothing runs in this round and that Chinmay types the command", () => {
    expect(section).toContain("Only Chinmay types the command. Nothing in this round runs it.");
  });
});

describe("the template Chinmay copies (docs/step-96/heldout-template.json)", () => {
  const template = readFileSync("docs/step-96/heldout-template.json", "utf8");

  it("is a valid cases file, so the shape in the report is the shape the script reads", () => {
    const read = readCases(template);
    expect(read).toHaveProperty("cases");
    if ("cases" in read) expect(read.cases.map((c) => [c.id, c.expected])).toEqual([["H01", "answer"], ["H02", "handover"], ["H03", "decline"]]);
  });

  it("is too short to run as it is, so it cannot be run by mistake", () => {
    const read = readCases(template);
    if (!("cases" in read)) throw new Error(read.error);
    expect(checkHeldoutSet(read.cases, repoCases)).toBe("The questions file has 3 questions; it needs 10 to 40.");
  });

  it("holds none of the questions in evals/cases.json", () => {
    const read = readCases(template);
    if (!("cases" in read)) throw new Error(read.error);
    const inRepo = new Set(repoCases.map((c) => c.question.trim().toLowerCase()));
    expect(read.cases.filter((c) => inRepo.has(c.question.trim().toLowerCase()))).toEqual([]);
  });
});
