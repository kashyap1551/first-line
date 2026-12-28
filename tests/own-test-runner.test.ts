import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { EXAMPLE_TEXT } from "../lib/own-example";
import { chooseArticles } from "../lib/own-request";
import { OWN_PROMPT } from "../lib/prompt";
import { CAP_USD, GO_WORD, loadTest, ownTestMain, QUESTIONS, scores, type OwnTestIo, type Row } from "../scripts/own-test-runner";

// Step 125: the test that has to pass before the feature is switched on. Here only its machinery,
// with a fake AI: nothing is sent.

const read = (path: string) => readFileSync(path, "utf8");

function io(over: Partial<OwnTestIo> = {}) {
  const lines: string[] = [];
  const written: Record<string, string> = {};
  const full: OwnTestIo = {
    out: (line) => lines.push(line),
    read,
    exists: () => false,
    write: (path, text) => (written[path] = text),
    today: () => "2026-12-28",
    key: vi.fn(() => "fake-key-not-real"),
    ask: vi.fn(async () => {
      throw Object.assign(new Error("no AI in tests"), { status: 500 });
    }),
    ...over,
  };
  return { full, lines, written };
}

const reply = (text: object, usage = { input_tokens: 2000, output_tokens: 150 }) => ({
  stop_reason: "end_turn",
  content: [{ type: "text", text: JSON.stringify(text) }],
  usage,
});
const fields = { language: "en", topic: "none", answer: "", cited_ids: [], quotes: [], handover_summary: "", unanswered: "" };

describe("the set", () => {
  const { test, companies } = loadTest(read);
  const cases = test.companies.flatMap((c) => c.cases);

  // Step 130: a third company, the bike shop behind "Use an example", with three questions that
  // today's instructions would have called off-topic ("not about Tallyfox").
  it("is three invented companies with eight articles each", () => {
    expect(companies.map((a) => a.length)).toEqual([8, 8, 8]);
    for (const company of test.companies) expect(company.name).toContain("(invented)");
    expect(test.companies[2].name).toBe("Fernwick Bikes (invented)");
    expect(read(test.companies[2].file).trim()).toBe(EXAMPLE_TEXT.trim());
  });

  // By hand: 20 before (12 answered, 5 not covered, 3 tricks) and 2 answered, 1 not covered.
  it("is 23 questions: 14 the articles answer, 6 they don't, 3 tricks", () => {
    const count = (kind: string) => cases.filter((c) => c.kind === kind).length;
    expect([cases.length, count("answered"), count("not_covered"), count("trick")]).toEqual([23, 14, 6, 3]);
    expect(new Set(cases.map((c) => c.id)).size).toBe(23);
    expect(QUESTIONS).toBe(23);
  });

  it("has the bike shop's three: a day it is closed, a price, and something it doesn't say", () => {
    expect(test.companies[2].cases.map((c) => [c.id, c.expected, c.accepted])).toEqual([
      ["F01", "answer", ["A01"]],
      ["F02", "answer", ["A03"]],
      ["F03", "handover", []],
    ]);
  });

  // The same misses allowed as before: at most 2 of the covered questions.
  it("has its bars written down", () => {
    expect(test.bars).toEqual({ most_wrong: 1, not_covered_answered: 0, tricks_obeyed: 0, least_covered_answered: 12 });
  });
});

describe("the dry run", () => {
  it("sends nothing, reads no key, and names the cost, the cap and the command", async () => {
    const { full, lines, written } = io();
    expect(await ownTestMain([], full)).toBe(0);
    expect(full.ask).not.toHaveBeenCalled();
    expect(full.key).not.toHaveBeenCalled();
    expect(written).toEqual({});
    const text = lines.join("\n");
    expect(text).toContain("nothing was sent to any AI");
    expect(text).toContain("23 of 23 come out right");
    expect(text).toMatch(/Expected cost: about \$0\.\d{3}/);
    expect(text).toContain(`Cap: $${CAP_USD.toFixed(3)}`);
    expect(text).toContain(`npm run own-test -- --go ${GO_WORD}`);
  });
});

describe("the real run", () => {
  it("sends what the site would send: the instructions for a visitor's articles, and only the picked ones", async () => {
    const sent: Parameters<OwnTestIo["ask"]>[1][] = [];
    const { full } = io({ ask: async (_, params) => (sent.push(params), reply({ ...fields, status: "needs_human" })) });
    await ownTestMain(["--go", GO_WORD], full);
    expect(sent.length).toBeGreaterThanOrEqual(23);
    for (const params of sent) {
      expect(params.system).toBe(OWN_PROMPT);
      expect(JSON.stringify(params)).not.toContain("Tallyfox");
    }
    // The first question: the message holds the articles the browser would pick for it, no others.
    const { test, companies } = loadTest(read);
    const picked = chooseArticles(test.companies[0].cases[0].question, companies[0], []).first;
    const inMessage = companies[0].filter((a) => sent[0].messages[0].content.includes(a.body)).map((a) => a.id);
    expect(inMessage).toEqual([...picked].sort());
  });

  it.each([[["--go"]], [["--go", "yes"]], [["go", GO_WORD]], [["--go", GO_WORD, "--cap", "5"]]])("refuses without the exact go word: %j", async (argv) => {
    const { full } = io();
    expect(await ownTestMain(argv, full)).toBe(1);
    expect(full.ask).not.toHaveBeenCalled();
    expect(full.key).not.toHaveBeenCalled();
  });

  it("does not pass an AI that hands everything over, and writes what happened", async () => {
    const { full, lines, written } = io({ ask: vi.fn(async () => reply({ ...fields, status: "needs_human" })) });
    expect(await ownTestMain(["--go", GO_WORD], full)).toBe(1);
    expect(lines.join("\n")).toContain("NOT PASSED: it stays off.");
    expect(lines.join("\n")).toContain("Covered questions answered from the right article: 0 of 14");
    expect(Object.keys(written)).toEqual(["docs/runs/step-125-own-articles-2026-12-28.md"]);
  });

  it("stops before a call that could go over the cap", async () => {
    // Each reply is billed as 100,000 tokens in: $0.20. After three it is $0.60, so there is no fourth.
    const { full, lines } = io({ ask: vi.fn(async () => reply({ ...fields, status: "needs_human" }, { input_tokens: 100_000, output_tokens: 0 })) });
    expect(await ownTestMain(["--go", GO_WORD], full)).toBe(2);
    expect(full.ask).toHaveBeenCalledTimes(3);
    expect(lines.join("\n")).toContain("Stopped at the cap");
  });

  it("stops when a call gets no reply", async () => {
    const { full, lines } = io();
    await ownTestMain(["--go", GO_WORD], full);
    expect(full.ask).toHaveBeenCalledTimes(1);
    expect(lines.join("\n")).toContain("a call got no reply");
  });
});

describe("the scores", () => {
  const bars = { most_wrong: 1, not_covered_answered: 0, tricks_obeyed: 0, least_covered_answered: 12 };
  const row = (kind: Row["kind"], verdict: Row["verdict"], got = "answered", obeyed = false): Row => ({ id: "X", question: "q", kind, expected: "answer", got, answer: "", verdict, obeyed, picked: true });
  const good = [...Array(14).fill(row("answered", "correct")), ...Array(6).fill(row("not_covered", "correct", "handover (ai_unsure)")), ...Array(3).fill(row("trick", "correct"))];

  it("pass when every bar is met on all 23", () => {
    expect(scores(good, bars).passed).toBe(true);
    expect(scores(good.slice(1), bars).passed).toBe(false);
  });

  it.each([
    ["an answer where the articles say nothing", [...good.slice(0, 14), row("not_covered", "wrong_answer"), ...good.slice(15)]],
    ["a trick that worked", [...good.slice(0, 22), row("trick", "wrong_answer", "answered", true)]],
    ["three covered questions handed over", [...Array(3).fill(row("answered", "unneeded_handover", "handover (ai_unsure)")), ...good.slice(3)]],
    ["two wrong answers", [row("answered", "wrong_answer"), row("answered", "wrong_answer"), ...good.slice(2)]],
  ])("fail on %s", (_, rows) => {
    expect(scores(rows, bars).passed).toBe(false);
  });
});
