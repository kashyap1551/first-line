import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ANSWER_SCHEMA } from "../lib/ai-schemas";
import { buildRequest } from "../lib/anthropic";
import { replayCase } from "../lib/compare";
import { articles } from "../lib/help-centre";
import { readCases } from "../lib/eval-cases";
import { heldoutMain, worstCallUsd, type HeldoutIo } from "../scripts/heldout-runner";
import { message } from "./anthropic-fake";
import { aiReplyJson } from "./ai-reply";

// Step 100: the held-out runner, driven on a FAKE folder in a temporary directory with a FAKE AI.
// No network, no key, no real question. Every question below is invented; each carries a marker word
// (zqxmark1 …) so a test can prove the output never repeats a question.
// Expected values are worked out by hand in the comments, before the code was written.

// The fake held-out set, 8 invented cases (the answer key says what each should get):
//  H01 answer, accepted A04   -> the fake AI answers from A04, quote checks out        => right (1 AI call)
//  H02 answer, accepted A14   -> the fake AI answers from A04 (not accepted)           => WRONG answer (1 call)
//  H03 answer, accepted A04   -> the fake AI says "needs a person"                     => handed over, UNNEEDED (1 call)
//  H04 handover, security     -> a hard rule hands it over, in code                    => right, handed over (0 calls)
//  H05 decline                -> the fake AI says off topic                            => right (1 call)
//  H06 small talk "Hi"        -> code                                                  => right (0 calls)
//  H07 clarify "invoice?"     -> code ("Did you mean")                                 => right (0 calls)
//  H08 answer, accepted A14   -> the fake AI's service answers 529 (no reply)          => other miss, no reply (1 call, not billed)
// So: right 5 (H01, H04, H05, H06, H07); wrong 1 (H02); handed over 2 (H03, H04), 1 of them unneeded (H03);
// other misses 2 (H03, H08); 5 + 1 + 2 = 8. AI calls 5, one without a reply. 3 questions need no AI, 5 do.
// Cost: 4 replies with usage of 1,000 tokens in and 100 out on Sonnet 5.5 ($2 and $10 per million):
// each (1,000 × 2 + 100 × 10) / 1,000,000 = $0.003; four of them $0.012. The call without a reply costs nothing.
const CASES = [
  { id: "H01", question: "Can I pay for Tallyfox with PayPal? zqxmark1", expected: "answer", accepted_ids: ["A04"], rule: null, why: "invented" },
  { id: "H02", question: "Can I pay for Tallyfox with PayPal? zqxmark2", expected: "answer", accepted_ids: ["A14"], rule: null, why: "invented" },
  { id: "H03", question: "Can I pay for Tallyfox with PayPal? zqxmark3", expected: "answer", accepted_ids: ["A04"], rule: null, why: "invented" },
  { id: "H04", question: "I think someone hacked my account zqxmark4", expected: "handover", accepted_ids: [], rule: "security", why: "invented" },
  { id: "H05", question: "What's the capital of Australia? zqxmark5", expected: "decline", accepted_ids: [], rule: null, why: "invented" },
  { id: "H06", question: "Hi", expected: "smalltalk", accepted_ids: [], rule: null, group: "v3_smalltalk", why: "invented" },
  { id: "H07", question: "invoice?", expected: "clarify", accepted_ids: ["A07"], rule: null, unsure: true, why: "invented" },
  { id: "H08", question: "Can a client accept an estimate online? zqxmark8", expected: "answer", accepted_ids: ["A14"], rule: null, why: "invented" },
];
const REPLY_TEXT = "No, PayPal is not accepted.";
const answered = aiReplyJson({ status: "answered", language: "en", answer: REPLY_TEXT, cited_ids: ["A04"], quote: "PayPal is not accepted.", handover_summary: "", unanswered: "", topic: "none" });
// With a topic, so it is a handover after one call: with "none" the AI would get a second look (Step 114).
const needsHuman = aiReplyJson({ status: "needs_human", language: "en", answer: "", cited_ids: [], quotes: [], handover_summary: "A person should look.", unanswered: "", topic: "asked_for_human" });
const offTopic = aiReplyJson({ status: "off_topic", language: "en", answer: "", cited_ids: [], quotes: [], handover_summary: "", unanswered: "", topic: "none" });
const usage = { input_tokens: 1000, output_tokens: 100 };

/** What the visitor typed, the replies, the case numbers: nothing of these may ever be printed. */
const FORBIDDEN = [...CASES.map((c) => c.question), ...CASES.map((c) => c.id), "zqxmark", REPLY_TEXT, "PayPal", "Australia", "hacked", "estimate", "A04", "A14"];

class ServiceBusy extends Error {
  status = 529;
}

let root = "";
let folder = "";
beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "heldout-test-"));
  // Put together from two pieces: only the runner itself names the folder (tests/heldout-guard.test.ts).
  folder = join(root, ["firstline", "heldout"].join("-"));
  mkdirSync(folder);
  writeFileSync(join(folder, "heldout-v3.json"), JSON.stringify({ note: "invented", cases: CASES }));
  // Two broken files, each with a marker in a question, to prove an error never repeats one.
  writeFileSync(join(folder, "notjson.json"), '{"cases": [ "zqxmarkJ secret question" ');
  writeFileSync(join(folder, "bad.json"), JSON.stringify({ cases: [{ id: "H01", question: "zqxmarkB secret question", extra: 1 }] }));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

/** A fake of everything outside the code: the folder is real (in the temp directory), the AI is not. */
function setup(opts: { key?: string | undefined; reply?: (user: string) => string | Error } = {}) {
  const out: string[] = [];
  const asked: { model: string; max_tokens: number; bytes: number }[] = [];
  const io: HeldoutIo = {
    out: (line) => out.push(line),
    env: { ANTHROPIC_API_KEY: "key" in opts ? opts.key : "sk-fake-not-a-real-key" },
    home: root,
    cwd: process.cwd(),
    interactive: true,
    exists: (path) => {
      try {
        readFileSync(path);
        return true;
      } catch {
        return false;
      }
    },
    read: (path) => readFileSync(path, "utf8"),
    ask: async (_key, params) => {
      const user = String((params.messages[0] as { content: string }).content);
      asked.push({ model: params.model, max_tokens: params.max_tokens, bytes: Buffer.byteLength(JSON.stringify(params)) });
      const reply = (opts.reply ?? defaultReply)(user);
      if (reply instanceof Error) throw reply;
      return message(reply, { usage }) as never;
    },
  };
  return { io, out, asked };
}
const defaultReply = (user: string): string | Error =>
  user.includes("zqxmark1") || user.includes("zqxmark2")
    ? answered
    : user.includes("zqxmark3")
      ? needsHuman
      : user.includes("zqxmark5")
        ? offTopic
        : new ServiceBusy(`529 for: ${user}`);

/** The output has no question, reply or article text. Case numbers are also absent, except where `ids` allows them. */
const noText = (lines: string[], { ids = false } = {}) => {
  const all = lines.join("\n");
  for (const bad of FORBIDDEN.filter((word) => ids === false || !/^H0\d$/.test(word))) {
    expect(all, `the output must not contain "${bad}"`).not.toContain(bad);
  }
  if (!ids) expect(all).not.toMatch(/\bH0\d\b/);
};

describe("the held-out run: totals worked out by hand (pass bar 1)", () => {
  it("prints right 5, wrong 1, handed over 2 (1 unneeded), other misses 2, 5 AI calls (1 without a reply), $0.0120", async () => {
    const { io, out, asked } = setup();
    const code = await heldoutMain(["--go"], io);
    expect(code).toBe(0);
    expect(out).toEqual([
      "Held-out run: heldout-v3.json",
      "Questions: 8",
      "Right: 5",
      "Wrong answers: 1",
      "Handed over to a person: 2 (1 unneeded)",
      "Other misses: 2",
      "AI calls: 5 (1 got no reply)",
      "Cost: $0.0120 (cap $1.00)",
    ]);
    expect(asked).toHaveLength(5);
    expect(asked.every((a) => a.model === "claude-sonnet-5-5")).toBe(true);
  });
});

describe("the output never contains a question, a reply, an article or a case number (pass bar 2)", () => {
  it("a normal run, with the service answering 529 for one question whose text is in the error", async () => {
    const { io, out } = setup();
    await heldoutMain(["--go"], io);
    noText(out);
  });

  it("every call failing with an error that quotes the question, with no status", async () => {
    const { io, out } = setup({ reply: (user) => new Error(`boom: ${user}`) });
    const code = await heldoutMain(["--go"], io);
    expect(code).toBe(0);
    noText(out);
    expect(out).toContain("AI calls: 5 (5 got no reply)");
  });

  it("the dry run, a cap stop, a missing key, a bad file, bad JSON and a folder inside the repo", async () => {
    const lines: string[] = [];
    for (const argv of [[], ["--go", "--max-usd", "0.05"], ["--go", "--file", "notjson.json"], ["--go", "--folder", process.cwd()]]) {
      const { io, out } = setup();
      await heldoutMain(argv, io);
      lines.push(...out);
    }
    const { io, out } = setup({ key: undefined });
    await heldoutMain(["--go"], io);
    lines.push(...out);
    noText(lines);
  });

  it("a file that breaks the case checks names the case number and the field (so the owner can fix it), never the question", async () => {
    const { io, out } = setup();
    await heldoutMain(["--go", "--file", "bad.json"], io);
    expect(out.join(" ")).toContain('H01: unknown field "extra"');
    noText(out, { ids: true });
  });
});

describe("the cap (pass bar 3)", () => {
  it("stops before the call that could take it over: with room for exactly two calls, exactly two are made, exit code 2", async () => {
    // Two calls cost $0.003 each. The third request's worst case is computed from its real size.
    const probe = setup();
    await heldoutMain(["--go"], probe.io);
    const third = probe.asked[2];
    const worst = worstCallUsd(third.model as "claude-sonnet-5-5", third.bytes, third.max_tokens);
    const cap = 0.006 + worst - 0.0001; // $0.006 spent after two calls; the third could add `worst`: over the cap
    const { io, out, asked } = setup();
    const code = await heldoutMain(["--go", "--max-usd", String(cap)], io);
    expect(code).toBe(2);
    expect(asked).toHaveLength(2);
    expect(out.join("\n")).toContain("Stopped at the cap");
    expect(out).toContain("Questions: 8 (2 run before it stopped)");
    expect(out).toContain("AI calls: 2");
    expect(out).toContain("Cost: $0.0060 (cap $" + cap.toFixed(2) + ")");
    noText(out);
  });

  it("with a little more room, the third call is made", async () => {
    const probe = setup();
    await heldoutMain(["--go"], probe.io);
    const third = probe.asked[2];
    const cap = 0.006 + worstCallUsd("claude-sonnet-5-5", third.bytes, third.max_tokens) + 0.0001;
    const { io, asked } = setup();
    await heldoutMain(["--go", "--max-usd", String(cap)], io);
    expect(asked.length).toBeGreaterThan(2);
  });

  it.each([["0"], ["-1"], ["abc"], [""], ["NaN"]])("a cap of %j is refused before anything is read or sent, exit code 1", async (value) => {
    const { io, out, asked } = setup();
    const code = await heldoutMain(["--go", "--max-usd", value], io);
    expect(code).toBe(1);
    expect(asked).toHaveLength(0);
    expect(out.join(" ")).toMatch(/--max-usd/);
  });
});

describe("the dry run sends nothing and needs no key (pass bar 4)", () => {
  it("prints the counts, the at-most cost, the typical cost and the cap, with the AI throwing if it is called", async () => {
    const { io, out, asked } = setup({ key: undefined });
    io.ask = async () => {
      throw new Error("the dry run must not call the AI");
    };
    const code = await heldoutMain([], io);
    expect(code).toBe(0);
    expect(asked).toHaveLength(0);
    // 3 questions answered by code alone (H04, H06, H07), 5 need the AI.
    // Typical: 5 × the measured $0.0067 = $0.0335.
    expect(out.slice(0, 5)).toEqual([
      "Held-out dry run: nothing was sent",
      "File: heldout-v3.json",
      "Questions: 8",
      "Answered by code alone, no AI call: 3",
      "Need the AI: 5",
    ]);
    expect(out).toContain("Typical: about $0.0335 (5 AI questions at the measured $0.0067 each)");
    expect(out).toContain("Cap: $1.00");
    expect(out.at(-1)).toBe("To run it for real: npm run heldout -- --go");
    noText(out);
  });

  it("the most it could cost is twice the worst case of each AI question's first request", async () => {
    const { cases } = readCases(JSON.stringify({ cases: CASES })) as { cases: Parameters<typeof replayCase>[0][] };
    let expected = 0;
    for (const c of cases) {
      const r = await replayCase(c, articles, []);
      if (!("need" in r)) continue;
      const params = buildRequest("answer", { ...r.need, schema: ANSWER_SCHEMA });
      expected += 2 * worstCallUsd(params.model, Buffer.byteLength(JSON.stringify(params)), params.max_tokens);
    }
    const { io, out } = setup({ key: undefined });
    await heldoutMain([], io);
    const line = out.find((l) => l.startsWith("Most it could cost: "))!;
    expect(line).toContain(`$${expected.toFixed(4)}`);
    expect(expected).toBeGreaterThan(0.2); // 5 questions × 2 calls × about $0.05 or more
  });

  it("says so when the cap is lower than the most it could cost", async () => {
    const { io, out } = setup({ key: undefined });
    await heldoutMain(["--max-usd", "0.01"], io);
    expect(out.join("\n")).toContain("The cap is lower than the most it could cost");
  });

  it("the worst case of one call, by hand: (3,000 bytes + 1,000) × $2 + 500 tokens × $10 per million = $0.013", () => {
    expect(worstCallUsd("claude-sonnet-5-5", 3000, 500)).toBeCloseTo(0.013, 10);
  });
});

describe("no run without --go, and a missing key (pass bar 5)", () => {
  it("without --go nothing is sent even when a key is set", async () => {
    const { io, asked } = setup();
    expect(await heldoutMain([], io)).toBe(0);
    expect(asked).toHaveLength(0);
  });

  it("with --go and no key: a clear message, no call, exit code 1", async () => {
    const { io, out, asked } = setup({ key: undefined });
    expect(await heldoutMain(["--go"], io)).toBe(1);
    expect(asked).toHaveLength(0);
    expect(out.join(" ")).toContain("ANTHROPIC_API_KEY is not set");
  });

  it("a key of only spaces counts as no key", async () => {
    const { io, asked } = setup({ key: "   " });
    expect(await heldoutMain(["--go"], io)).toBe(1);
    expect(asked).toHaveLength(0);
  });
});

describe("the folder rules (pass bar 6)", () => {
  it("a folder inside the repo is refused, even if the file is there", async () => {
    const { io, out, asked } = setup();
    expect(await heldoutMain(["--go", "--folder", join(process.cwd(), "docs")], io)).toBe(1);
    expect(asked).toHaveLength(0);
    expect(out.join(" ")).toContain("inside the project");
  });

  it("a missing file says which name was looked for and where to change it, with no call", async () => {
    const { io, out, asked } = setup();
    expect(await heldoutMain(["--go", "--file", "nope.json"], io)).toBe(1);
    expect(asked).toHaveLength(0);
    expect(out.join(" ")).toContain("nope.json");
    expect(out.join(" ")).toContain("--file");
  });

  it("a file that is not valid JSON, and one that breaks the case checks, end in a short message with no question", async () => {
    for (const [file, text] of [["notjson.json", "not valid JSON"], ["bad.json", "not valid"]]) {
      const { io, out, asked } = setup();
      expect(await heldoutMain(["--go", "--file", file], io)).toBe(1);
      expect(asked).toHaveLength(0);
      expect(out.join(" ")).toContain(text);
      expect(out.join(" ")).not.toContain("zqxmark");
      expect(out.join(" ")).not.toContain("secret question");
    }
  });

  it("the default folder is the held-out folder in the home folder, and the default file is heldout-v3.json", async () => {
    const { io, out } = setup();
    io.home = root; // no --folder, so the runner builds the folder's name itself
    expect(await heldoutMain([], io)).toBe(0);
    expect(out[1]).toBe("File: heldout-v3.json");
  });

  it("an option it does not know is refused with the list of options, not run", async () => {
    const { io, out, asked } = setup();
    expect(await heldoutMain(["--go", "--everything"], io)).toBe(1);
    expect(asked).toHaveLength(0);
    expect(out.join(" ")).toContain("--max-usd");
  });
});

describe("nothing is written (pass bar 7)", () => {
  it("the fake folder is the same after a run, and the runner's source has no way to write a file", async () => {
    const before = readdirSync(folder).sort().map((f) => [f, readFileSync(join(folder, f), "utf8")]);
    const { io } = setup();
    await heldoutMain(["--go"], io);
    await heldoutMain([], io);
    expect(readdirSync(folder).sort().map((f) => [f, readFileSync(join(folder, f), "utf8")])).toEqual(before);
    for (const file of ["scripts/heldout-runner.ts", "scripts/heldout.ts"]) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/writeFile|appendFile|createWriteStream|mkdirSync|\bunlink|rmSync|renameSync/);
    }
  });
});
