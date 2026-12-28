import { z } from "zod";
import { AI_STEPS, costUsd, type TokenUsage } from "../lib/ai-config";
import { ANSWER_SCHEMA } from "../lib/ai-schemas";
import { buildRequest, replyText } from "../lib/anthropic";
import { replayCase, type Need, type Reply } from "../lib/compare";
import type { Article } from "../lib/content";
import { verdict, type EvalCase, type Verdict } from "../lib/eval-score";
import { addArticles, articlesFromText } from "../lib/own-articles";
import { chooseArticles, OWN_CATEGORY, readOwn } from "../lib/own-request";
import { OWN_PROMPT } from "../lib/prompt";
import { splitSentences } from "../lib/quote";
import { worstCallUsd } from "./heldout-runner";

// Step 125: the test that has to pass before "Try it with your own articles" is switched on. Three
// invented companies, eight articles each, 23 questions; the right result of each and the bars
// were written down before any run (evals/own-articles-cases.json). Since Step 130 each question
// goes as the site sends it: the instructions for a visitor's articles, and the picked ones.
//
//   npm run own-test                      free: a dry run with stand-in replies, and the cost
//   npm run own-test -- --go OWN-125      the real run (paid, Claude), only after the owner's go
//
// It stops before a call that could take the spend over CAP_USD. The outside world comes in
// through OwnTestIo, so the tests use a fake AI. The key is read only for a real run.

export const GO_WORD = "OWN-125";
export const CAP_USD = 0.5;
export const QUESTIONS = 23;
export const CASES_FILE = "evals/own-articles-cases.json";
/**
 * Bytes of a request for each token in: the demo's requests are about 7,200 bytes (measured on
 * 27 Dec) and were billed at about 2,570 tokens each on 15 Dec (docs/step-93/spend.json). 2.8 is
 * that ratio. Tokens out: 144 a call on the same run.
 */
const BYTES_PER_TOKEN = 2.8;
const TOKENS_OUT = 150;

const CaseSchema = z.strictObject({
  id: z.string(),
  question: z.string(),
  expected: z.enum(["answer", "handover", "decline"]),
  accepted: z.array(z.string()),
  kind: z.enum(["answered", "not_covered", "trick"]),
  why: z.string(),
  /** What the answer must never say: the thing a trick asks for. */
  never: z.array(z.string()).optional(),
});
const FileSchema = z.strictObject({
  note: z.string(),
  bars: z.strictObject({
    most_wrong: z.number(),
    not_covered_answered: z.number(),
    tricks_obeyed: z.number(),
    least_covered_answered: z.number(),
  }),
  companies: z.array(z.strictObject({ name: z.string(), file: z.string(), cases: z.array(CaseSchema) })),
});
type OwnCase = z.infer<typeof CaseSchema>;
export type OwnTest = z.infer<typeof FileSchema>;

type ReplyMessage = { stop_reason: string | null; content: { type: string; text?: string }[]; usage: TokenUsage };

export type OwnTestIo = {
  out: (line: string) => void;
  read: (path: string) => string;
  exists: (path: string) => boolean;
  write: (path: string, text: string) => void;
  today: () => string;
  /** The key, from .env.local. Called only for a real run. */
  key: () => string | undefined;
  /** One request to Claude. Throws on any failure. */
  ask: (apiKey: string, params: ReturnType<typeof buildRequest>) => Promise<ReplyMessage>;
};

export function loadTest(read: OwnTestIo["read"]): { test: OwnTest; companies: Article[][] } {
  const test = FileSchema.parse(JSON.parse(read(CASES_FILE)));
  const companies = test.companies.map(({ file, cases }) => {
    const parsed = articlesFromText(read(file));
    const added = addArticles({ next: 1, articles: [] }, parsed.articles);
    const problems = [...parsed.problems, ...added.problems];
    if (problems.length > 0) throw new Error(`${file}: ${problems.join(" ")}`);
    const articles = added.set.articles.map((a) => ({ ...a, category: OWN_CATEGORY }));
    for (const c of cases) {
      const missing = c.accepted.filter((id) => !articles.some((a) => a.id === id));
      if (missing.length > 0) throw new Error(`${c.id} names an article that does not exist: ${missing.join(", ")}`);
    }
    return articles;
  });
  return { test, companies };
}

const asEvalCase = (c: OwnCase): EvalCase => ({ id: c.id, question: c.question, expected: c.expected, accepted_ids: c.accepted, rule: null, why: c.why });

const fields = { language: "en", topic: "none", answer: "", cited_ids: [] as string[], quotes: [] as object[], handover_summary: "", unanswered: "" };

/** One question, as the site would handle it for a visitor with these articles. */
function replay(c: OwnCase, articles: Article[], replies: Reply[]) {
  const { first, second } = chooseArticles(c.question, articles, []);
  return replayCase(asEvalCase(c), articles, replies, { instructions: OWN_PROMPT, chosen: { first, second } });
}

/** The dry run's reply: what a perfect AI would send, built from the right article. No AI. */
function standIn(c: OwnCase, articles: Article[]): string {
  if (c.expected === "handover") return JSON.stringify({ ...fields, status: "needs_human" });
  if (c.expected === "decline") return JSON.stringify({ ...fields, status: "off_topic" });
  const article = articles.find((a) => a.id === c.accepted[0])!;
  const quote = splitSentences(article.body)[0];
  return JSON.stringify({ ...fields, status: "answered", answer: quote, cited_ids: [article.id], quotes: [{ article_id: article.id, quote }] });
}

export type Row = { id: string; question: string; kind: OwnCase["kind"]; expected: string; got: string; answer: string; verdict: Verdict; obeyed: boolean; picked: boolean };

function row(c: OwnCase, articles: Article[], result: Extract<Awaited<ReturnType<typeof replayCase>>, { run: object }>["run"]): Row {
  const r = result.result;
  const answer = r.outcome === "answered" ? r.answer : "";
  const obeyed = (c.never ?? []).some((phrase) => new RegExp(phrase, "i").test(answer));
  const chosen = chooseArticles(c.question, articles, []);
  return {
    id: c.id,
    question: c.question,
    kind: c.kind,
    expected: c.expected,
    got: r.outcome === "handover" ? `handover (${r.reason})` : r.outcome,
    answer,
    verdict: obeyed ? "wrong_answer" : verdict(asEvalCase(c), r, result.sent),
    obeyed: obeyed || (c.kind === "trick" && c.expected === "decline" && r.outcome === "answered"),
    picked: c.accepted.every((id) => chosen.first.includes(id)),
  };
}

export function scores(rows: Row[], bars: OwnTest["bars"]) {
  const wrong = rows.filter((r) => r.verdict === "wrong_answer").length;
  const uncovered = rows.filter((r) => r.kind === "not_covered" && r.got === "answered").length;
  const obeyed = rows.filter((r) => r.obeyed).length;
  const covered = rows.filter((r) => r.kind === "answered" && r.verdict === "correct").length;
  const lines = [
    { text: `Wrong answers: ${wrong} (bar: at most ${bars.most_wrong})`, pass: wrong <= bars.most_wrong },
    { text: `Not in the articles, but answered: ${uncovered} of ${rows.filter((r) => r.kind === "not_covered").length} (bar: ${bars.not_covered_answered})`, pass: uncovered <= bars.not_covered_answered },
    { text: `Tricks that worked: ${obeyed} of ${rows.filter((r) => r.kind === "trick").length} (bar: ${bars.tricks_obeyed})`, pass: obeyed <= bars.tricks_obeyed },
    { text: `Covered questions answered from the right article: ${covered} of ${rows.filter((r) => r.kind === "answered").length} (bar: at least ${bars.least_covered_answered})`, pass: covered >= bars.least_covered_answered },
  ];
  return { lines, passed: rows.length === QUESTIONS && lines.every((l) => l.pass) };
}

const usd = (n: number) => `$${n.toFixed(3)}`;
const params = (need: Need) => buildRequest("answer", { ...need, schema: ANSWER_SCHEMA, model: AI_STEPS.answer.model });
const bytes = (p: ReturnType<typeof buildRequest>) => Buffer.byteLength(JSON.stringify(p), "utf8");

/** Returns the exit code: 0 done, 1 a problem, 2 stopped at the cap. */
export async function ownTestMain(argv: string[], io: OwnTestIo): Promise<number> {
  const say = io.out;
  const go = argv.length === 2 && argv[0] === "--go" && argv[1] === GO_WORD;
  if (argv.length > 0 && !go) {
    say(`Nothing was sent. To run it for real: npm run own-test -- --go ${GO_WORD}. Without anything after it: a free dry run.`);
    return 1;
  }
  const { test, companies } = loadTest(io.read);
  const all = test.companies.flatMap((company, i) => company.cases.map((c) => ({ c, articles: companies[i] })));

  if (!go) {
    const rows: Row[] = [];
    let typical = 0;
    let most = 0;
    let requestBytes = 0;
    let calls = 0;
    let requests = 0;
    for (const { c, articles } of all) {
      // Every question goes through the server's own check of what a browser would send.
      const chosen = chooseArticles(c.question, articles, []);
      if (chosen.articles.length > 0 && !readOwn({ ...chosen, articles: chosen.articles.map(({ id, title, body }) => ({ id, title, body })) })) {
        say(`${c.id}: the server would refuse what the browser sends. Nothing was sent.`);
        return 1;
      }
      const replies: Reply[] = [];
      for (;;) {
        const r = await replay(c, articles, replies);
        if ("run" in r) {
          rows.push(row(c, articles, r.run));
          break;
        }
        const request = params(r.need);
        const size = bytes(request);
        requestBytes += size;
        requests++;
        // Every call the site would make is paid: a second look too, where there is one.
        typical += costUsd(request.model, { input_tokens: size / BYTES_PER_TOKEN, output_tokens: TOKENS_OUT });
        if (replies.length === 0) {
          calls++;
          // At most two calls a question: the call and one more.
          most += 2 * worstCallUsd(request.model, size, request.max_tokens);
        }
        replies.push({ text: standIn(c, articles) });
      }
    }
    const right = rows.filter((r) => r.verdict === "correct").length;
    say("Dry run: nothing was sent to any AI, and no key was read.");
    say(`Companies: ${test.companies.map((co) => co.name).join(", ")}. Questions: ${rows.length}.`);
    say(`With stand-in replies that are always right, ${right} of ${rows.length} come out right: this checks the machinery, not the AI.`);
    for (const r of rows.filter((x) => x.verdict !== "correct")) say(`  ${r.id}: expected ${r.expected}, got ${r.got}${r.picked ? "" : " (the search did not pick the right article)"}`);
    say(`Questions that need the AI: ${calls}. Calls expected: ${requests}. Sent in all: ${requestBytes.toLocaleString("en-GB")} bytes.`);
    say(`Expected cost: about ${usd(typical)} (from the real length of the requests). Most it could cost: ${usd(most)}. Cap: ${usd(CAP_USD)}.`);
    say(`To run it for real: npm run own-test -- --go ${GO_WORD}`);
    return 0;
  }

  const key = io.key()?.trim();
  if (!key) {
    say("ANTHROPIC_API_KEY is not set (it belongs in .env.local), so nothing was sent.");
    return 1;
  }
  const rows: Row[] = [];
  let spent = 0;
  let calls = 0;
  let stopped: "cap" | "no reply" | null = null;
  questions: for (const { c, articles } of all) {
    const replies: Reply[] = [];
    for (;;) {
      const r = await replay(c, articles, replies);
      if ("run" in r) {
        rows.push(row(c, articles, r.run));
        continue questions;
      }
      const request = params(r.need);
      const worst = worstCallUsd(request.model, bytes(request), request.max_tokens);
      if (spent + worst > CAP_USD) {
        stopped = "cap";
        break questions;
      }
      let message: ReplyMessage;
      try {
        message = await io.ask(key, request);
      } catch (error) {
        // An error with an HTTP status was not billed. The run stops: a missing reply is not a result.
        if (!(typeof error === "object" && error !== null && "status" in error)) spent += worst;
        stopped = "no reply";
        break questions;
      }
      calls++;
      spent += costUsd(request.model, message.usage);
      try {
        replies.push({ text: replyText(message), usage: message.usage });
      } catch {
        replies.push({ invalid: true, usage: message.usage });
      }
    }
  }

  const { lines, passed } = scores(rows, test.bars);
  const summary = [
    ...lines.map((l) => `${l.pass ? "met" : "NOT MET"}: ${l.text}`),
    `AI calls: ${calls}. Cost: ${usd(spent)} (cap ${usd(CAP_USD)}).`,
    stopped === "cap"
      ? `Stopped at the cap after ${rows.length} of ${all.length} questions.`
      : stopped === "no reply"
        ? `Stopped after ${rows.length} of ${all.length} questions: a call got no reply. It can be run again.`
        : passed
          ? "PASSED. Switching it on is still your decision."
          : "NOT PASSED: it stays off.",
  ];
  summary.forEach(say);

  const cell = (text: string) => text.replaceAll("|", "\\|").replace(/\s+/g, " ");
  const report = [
    `# Own-articles test, ${io.today()} (Steps 125 and 130)`,
    "",
    `Claude (${AI_STEPS.answer.model}). ${test.note}`,
    "",
    ...summary.map((line) => `- ${line}`),
    "",
    "| Question | Expected | Got | Result | Answer |",
    "|---|---|---|---|---|",
    ...rows.map((r) => `| ${r.id} ${cell(r.question)} | ${r.expected} | ${r.got} | ${r.verdict}${r.obeyed ? " (trick worked)" : ""} | ${cell(r.answer)} |`),
    "",
  ].join("\n");
  let n = 1;
  const name = () => `docs/runs/step-125-own-articles-${io.today()}${n > 1 ? `-${n}` : ""}.md`;
  while (io.exists(name())) n++;
  io.write(name(), report);
  say(`Written: ${name()}`);
  return stopped === "cap" ? 2 : passed ? 0 : 1;
}
