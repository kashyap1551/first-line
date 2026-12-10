import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildReport, renderMarkdown, type CallFacts, type RunMeta } from "../lib/eval-report";
import type { EvalCase } from "../lib/eval-score";
import { groqCall } from "../lib/groq";
import { articles } from "../lib/help-centre";
import { PROMPT } from "../lib/prompt";
import { runCases } from "../scripts/eval-runner";
import { observeGroqCalls } from "../scripts/groq-observer";

// Step 86c (owner decision 8 Dec): when Groq refuses a reply as badly formed
// (json_validate_failed), the eval records the error code, Groq's message and,
// about the refused reply, only its length and whether it stops inside the JSON.
// The refused reply itself is never kept. Fake Groq only: nothing leaves this machine.

const allCases: EvalCase[] = JSON.parse(readFileSync(new URL("../evals/cases.json", import.meta.url), "utf8")).cases;
const pick = (...ids: string[]) => ids.map((id) => allCases.find((c) => c.id === id)!);

const MESSAGE = "Failed to generate JSON. Please adjust your prompt. See 'failed_generation' for more details.";
// Counted by hand: {  "status"  :  "answered"  ,  "answer"  :  "Zebra marker
//                  1 + 8 + 1 + 10 + 1 + 8 + 1 + 13 = 43 characters.
const CUT = '{"status":"answered","answer":"Zebra marker';
// {  "answer"  :  "Zebra"  }  =  1 + 8 + 1 + 7 + 1 = 18 characters.
const WHOLE = '{"answer":"Zebra"}';

const refusalBody = (error: Record<string, unknown>) => ({
  error: { type: "invalid_request_error", code: "json_validate_failed", message: MESSAGE, ...error },
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const logged: unknown[][] = [];
beforeEach(() => {
  logged.length = 0;
  for (const name of ["log", "info", "warn", "error", "debug"] as const) {
    vi.spyOn(console, name).mockImplementation((...args: unknown[]) => void logged.push(args));
  }
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** The facts the observer records for one reply from a fake Groq. */
async function observed(body: unknown, status = 400): Promise<CallFacts> {
  vi.stubGlobal("fetch", async () => json(body, status));
  const observer = observeGroqCalls();
  try {
    await fetch("https://groq.invalid/chat");
    return observer.takeFacts()[0];
  } finally {
    observer.restore();
  }
}

describe("what the eval keeps about a refused reply", () => {
  it("keeps the code, Groq's message, the length and that it stops inside the JSON", async () => {
    const facts = await observed(refusalBody({ failed_generation: CUT }));
    expect(facts.refusal).toEqual({
      code: "json_validate_failed",
      message: MESSAGE,
      output: { characters: 43, endsInsideJson: true },
    });
  });

  it("never keeps the refused reply itself", async () => {
    const facts = await observed(refusalBody({ failed_generation: CUT }));
    expect(JSON.stringify(facts)).not.toContain("Zebra");
  });

  it.each([
    ["a whole object", WHOLE, 18, false],
    ["an unclosed quote", '{"a":"b', 7, true],
    ["an unclosed brace", '{"a":"b"', 8, true],
    ["an unclosed list", '{"a":[', 6, true],
    ["a closing brace inside a string", '{"a":"}"', 8, true],
    ["an opening brace inside a string", '{"a":"{"}', 9, false],
    // {"a":"\"  : the quote after the backslash does not close the string.
    ["an escaped quote", '{"a":"\\"', 8, true],
    ["an empty reply", "", 0, false],
  ])("%s", async (_name, output, characters, endsInsideJson) => {
    const facts = await observed(refusalBody({ failed_generation: output }));
    expect(facts.refusal?.output).toEqual({ characters, endsInsideJson });
  });

  it("says so when Groq returns no refused reply", async () => {
    const facts = await observed(refusalBody({}));
    expect(facts.refusal).toEqual({ code: "json_validate_failed", message: MESSAGE, output: null });
  });

  it("drops a message that repeats the refused reply", async () => {
    const facts = await observed(refusalBody({ message: `Bad document: ${CUT}`, failed_generation: CUT }));
    expect(facts.refusal?.message).toBe("(not kept: it repeats the refused reply)");
    expect(JSON.stringify(facts)).not.toContain("Zebra");
  });

  it("keeps at most 300 characters of the message", async () => {
    const facts = await observed(refusalBody({ message: "x".repeat(400) }));
    expect(facts.refusal?.message).toBe("x".repeat(300));
  });

  it("keeps nothing of this kind for any other error", async () => {
    const facts = await observed({ error: { code: "rate_limit_exceeded", message: "Slow down." } }, 429);
    expect(facts).toMatchObject({ httpStatus: 429, errorCode: "rate_limit_exceeded" });
    expect(facts.refusal).toBeUndefined();
  });
});

const META: RunMeta = {
  date: "2026-12-08",
  startedAt: "2026-12-08T10:00:00.000Z",
  label: "v3-practice",
  commit: "abc1234",
  dirty: false,
  model: "openai/gpt-oss-120b",
  fingerprint: "0".repeat(64),
  casesFile: "evals/cases.json",
  caseCount: 2,
};

/** A whole run through the real Groq call, the observer and the report, with a fake Groq behind them. */
async function runThrough(replies: Response[], cases = pick("C01")) {
  vi.stubGlobal("fetch", async () => replies.shift()!);
  const observer = observeGroqCalls();
  try {
    const { runs, stop } = await runCases({
      cases,
      articles,
      callAi: groqCall(() => "fake-not-a-key"),
      takeFacts: observer.takeFacts,
      aiEnabled: "true",
      sleep: async () => {},
      waitMs: 0,
      log: () => {},
    });
    const report = buildReport({ ...META, caseCount: cases.length }, cases, runs, stop, PROMPT, articles);
    return { report, md: renderMarkdown(report) };
  } finally {
    observer.restore();
  }
}

// Changed in Step 86d: a refused reply is asked once more, so both belong to C01.
const TWO_REFUSALS = () => [
  json(refusalBody({ failed_generation: CUT }), 400),
  json(refusalBody({ message: "max completion tokens reached | before a valid document" }), 400),
];

describe("refused replies in the report", () => {
  it("the JSON report lists each refused call", async () => {
    const { report } = await runThrough(TWO_REFUSALS());
    expect(report.usage.refusals).toEqual([
      { id: "C01", call: 1, code: "json_validate_failed", message: MESSAGE, output: { characters: 43, endsInsideJson: true } },
      {
        id: "C01",
        call: 2,
        code: "json_validate_failed",
        message: "max completion tokens reached | before a valid document",
        output: null,
      },
    ]);
    expect(report.rows.map((r) => r.reason)).toEqual(["ai_invalid_output"]);
  });

  it("the Markdown report has a table of them", async () => {
    const { md } = await runThrough(TWO_REFUSALS());
    expect(md).toContain(
      [
        "## Replies Groq refused (eval only)",
        "",
        "The refused reply itself is never kept.",
        "",
        "| case | call | error code | Groq's message | refused reply returned | length in characters | stops inside the JSON |",
        "|---|---|---|---|---|---|---|",
        `| C01 | 1 | json_validate_failed | ${MESSAGE} | yes | 43 | yes |`,
        "| C01 | 2 | json_validate_failed | max completion tokens reached \\| before a valid document | no | – | – |",
        "",
      ].join("\n"),
    );
  });

  it("neither report holds any of the refused reply", async () => {
    const { report, md } = await runThrough(TWO_REFUSALS());
    expect(JSON.stringify(report)).not.toContain("Zebra");
    expect(md).not.toContain("Zebra");
  });

  it("the product's log of the refusal stays { type, status } only", async () => {
    await runThrough(TWO_REFUSALS());
    expect(logged).toEqual([
      ["ai_call_failed", { type: "invalid_output", status: 400 }],
      ["ai_call_failed", { type: "invalid_output", status: 400 }],
    ]);
  });

  it("a run with no refused reply has no such list or section", async () => {
    const { report, md } = await runThrough([], pick("C29"));
    expect(report.usage.refusals).toBeUndefined();
    expect(md).not.toContain("Replies Groq refused");
  });
});
