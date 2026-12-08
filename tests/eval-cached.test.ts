import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildReport, renderMarkdown, type CallFacts, type RunMeta } from "../lib/eval-report";
import type { EvalCase } from "../lib/eval-score";
import { groqCall } from "../lib/groq";
import { articles } from "../lib/help-centre";
import { PROMPT } from "../lib/prompt";
import { runCases } from "../scripts/eval-runner";
import { observeGroqCalls } from "../scripts/groq-observer";
import { aiReplyJson } from "./ai-reply";

// Step 85 (owner decision 8 Dec): the eval records how many input tokens of each
// call came from Groq's cache (usage.prompt_tokens_details.cached_tokens, 0 when
// absent). Fake AI only: no request leaves this machine.

const allCases: EvalCase[] = JSON.parse(readFileSync(new URL("../evals/cases.json", import.meta.url), "utf8")).cases;
const pick = (...ids: string[]) => ids.map((id) => allCases.find((c) => c.id === id)!);

// A sentence of A04 and one of A06, copied by hand.
const PAYPAL = aiReplyJson({
  status: "answered",
  language: "en",
  topic: "none",
  answer: "No, PayPal is not accepted.",
  cited_ids: ["A04"],
  quote: "PayPal is not accepted.",
  handover_summary: "",
  unanswered: "",
});
const cancel = (quote: string) =>
  aiReplyJson({
    status: "answered",
    language: "en",
    topic: "none",
    answer: "Cancel in Settings.",
    cited_ids: ["A06"],
    quote,
    handover_summary: "",
    unanswered: "",
  });
const GOOD_CANCEL = cancel("Go to Settings → Billing → Cancel plan.");
const BAD_CANCEL = cancel("Go to Settings");

/** What Groq sends back; `cached` undefined leaves the field out, as Groq may. */
const groqBody = (content: string, prompt: number, completion: number, cached?: number) => ({
  choices: [{ message: { content }, finish_reason: "stop" }],
  usage: {
    prompt_tokens: prompt,
    completion_tokens: completion,
    ...(cached === undefined ? {} : { prompt_tokens_details: { cached_tokens: cached } }),
  },
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const META: RunMeta = {
  date: "2026-12-08",
  startedAt: "2026-12-08T10:00:00.000Z",
  label: "v3-practice",
  commit: "abc1234",
  dirty: false,
  model: "openai/gpt-oss-120b",
  fingerprint: "4ccfc51bbf8722f7a2c4b68e7015fe0ed903700a1d89e6a5fceb159a55e8b920",
  casesFile: "evals/cases.json",
  caseCount: 2,
};

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** The facts the observer records for one reply from a fake Groq. */
async function observed(body: unknown, status = 200): Promise<CallFacts[]> {
  vi.stubGlobal("fetch", async () => json(body, status));
  const observer = observeGroqCalls();
  try {
    await fetch("https://groq.invalid/chat");
    return observer.takeFacts();
  } finally {
    observer.restore();
  }
}

describe("the observer", () => {
  it("records the cached input tokens from the reply body", async () => {
    const [facts] = await observed(groqBody("{}", 1500, 220, 1024));
    expect(facts).toMatchObject({ promptTokens: 1500, cachedTokens: 1024, completionTokens: 220 });
  });

  it("records 0 cached tokens when Groq leaves the field out", async () => {
    const [facts] = await observed(groqBody("{}", 1500, 220));
    expect(facts.cachedTokens).toBe(0);
  });

  it("records 0 cached tokens for an error reply with no usage", async () => {
    const [facts] = await observed({ error: { code: "rate_limit_exceeded" } }, 429);
    expect(facts).toMatchObject({ httpStatus: 429, cachedTokens: 0 });
  });

  it("never touches the request headers, where the key is", async () => {
    let headerReads = 0;
    vi.stubGlobal("fetch", async () => json(groqBody("{}", 10, 1, 0)));
    const observer = observeGroqCalls();
    await fetch("https://groq.invalid/chat", {
      method: "POST",
      get headers() {
        headerReads += 1;
        return { Authorization: "Bearer fake-not-a-key" };
      },
    });
    observer.restore();
    expect(headerReads).toBe(0);
  });
});

/** A whole run through the real Groq call, the observer and the report, with a fake Groq behind them. */
async function runThrough(replies: Response[], cases = pick("C03", "C06")) {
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

// C03: one call, 768 cached. C06: a bad quote (no cached field), then the retry with 1,280 cached.
const THREE_CALLS = () => [
  json(groqBody(PAYPAL, 1400, 210, 768)),
  json(groqBody(BAD_CANCEL, 1500, 200)),
  json(groqBody(GOOD_CANCEL, 1530, 230, 1280)),
];

describe("cached tokens in the report", () => {
  it("the JSON report has every call's tokens, cached included, and the run total", async () => {
    const { report } = await runThrough(THREE_CALLS());
    expect(report.usage.calls).toEqual([
      { id: "C03", call: 1, promptTokens: 1400, cachedTokens: 768, completionTokens: 210 },
      { id: "C06", call: 1, promptTokens: 1500, cachedTokens: 0, completionTokens: 200 },
      { id: "C06", call: 2, promptTokens: 1530, cachedTokens: 1280, completionTokens: 230 },
    ]);
    // 768 + 0 + 1,280 = 2,048.
    expect(report.usage.cachedTokens).toBe(2048);
    // Cached tokens are part of the prompt tokens, so the totals do not grow by them.
    expect(report.usage).toMatchObject({ promptTokens: 4430, completionTokens: 640, totalTokens: 5070 });
  });

  it("the Markdown token table has a cached column and a run total", async () => {
    const { md } = await runThrough(THREE_CALLS());
    expect(md).toContain(
      [
        "### Tokens per call",
        "",
        "Cached tokens are the part of the prompt that Groq read from its cache; they are not extra tokens.",
        "",
        "| case | call | prompt | cached | completion | total |",
        "|---|---|---|---|---|---|",
        "| C03 | 1 | 1,400 | 768 | 210 | 1,610 |",
        "| C06 | 1 | 1,500 | 0 | 200 | 1,700 |",
        "| C06 | 2 | 1,530 | 1,280 | 230 | 1,760 |",
        "| Run total | 3 calls | 4,430 | 2,048 | 640 | 5,070 |",
      ].join("\n"),
    );
  });

  it("a run with no AI call has no token table", async () => {
    const { report, md } = await runThrough([], pick("C29"));
    expect(report.usage).toMatchObject({ cachedTokens: 0, calls: [] });
    expect(md).not.toContain("### Tokens per call");
  });
});
