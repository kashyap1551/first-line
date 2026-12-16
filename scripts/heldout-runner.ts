import { homedir } from "node:os";
import { join, resolve, sep } from "node:path";
import { AI_STEPS, ANTHROPIC_PRICES, costUsd, type AnthropicModel, type TokenUsage } from "../lib/ai-config";
import { ANSWER_SCHEMA } from "../lib/ai-schemas";
import { buildRequest, replyText } from "../lib/anthropic";
import { replayCase, type Reply } from "../lib/compare";
import { readCases } from "../lib/eval-cases";
import { verdict } from "../lib/eval-score";
import { articles } from "../lib/help-centre";

// Step 100: the held-out run, for the owner's own questions.
//
//   npm run heldout                 free: what it would do and the most it could cost (sends nothing)
//   npm run heldout -- --go         the real run (paid, Claude Sonnet 5.5)
//   options: --folder <path> (default ~/firstline-heldout)  --file <name> (default heldout-v3.json)
//            --max-usd <dollars> (default 1.00; the run stops before a call that could go over it)
//
// It reads the file when it runs and prints TOTALS ONLY: how many questions, right, wrong, handed
// over, the cost. Never a question, a reply, an article or a case number, on any path (errors
// included). It writes nothing to disk. "Right", "wrong" and "handed over" are decided by the same
// code as the published runs (verdict() in lib/eval-score.ts, the real answer step and quote check);
// the AI only writes the replies. All of the outside world comes in through HeldoutIo, so the
// tests (tests/heldout-runner.test.ts) use a fake folder and a fake AI.
//
// Step 105: this is the only file that names the folder, and the command reads it only when someone
// is at a terminal. tests/heldout-guard.test.ts holds both rules.

const FOLDER_NAME = "firstline-heldout";
const NO_TERMINAL = "This reads your held-out questions, so it only runs when you type it yourself in a terminal. Nothing was read.";
/** What the other scripts say when they are pointed at the folder. */
export const HELDOUT_REFUSED = "Refusing to start: that path is in your held-out folder. Only npm run heldout may read it.";

/**
 * True when `path` is the held-out folder or anything in it. Decided from the text of the path alone,
 * so asking never opens, lists or looks at the folder. Capitals are ignored, as a Mac's disk ignores them.
 */
export function isHeldoutPath(path: string, home: string = homedir()): boolean {
  return isInside(resolve(path).toLowerCase(), resolve(home, FOLDER_NAME).toLowerCase());
}

const DEFAULT_FILE = "heldout-v3.json";
const DEFAULT_CAP_USD = 1;
/** What the live server measured for one AI question on Claude (docs/SPEND-GUARD.md, lib/ai-config.ts). */
const MEASURED_USD_PER_AI_QUESTION = 0.0067;
/** Added to a request's size in the worst case: what the service puts around it. */
const OVERHEAD_TOKENS = 1000;
const OPTIONS = "Options: --go, --folder <path>, --file <name>, --max-usd <dollars>.";

type ReplyMessage = { stop_reason: string | null; content: { type: string; text?: string }[]; usage: TokenUsage };

/** Everything outside the code: files, the key, the AI and the screen. */
export type HeldoutIo = {
  out: (line: string) => void;
  env: Record<string, string | undefined>;
  home: string;
  cwd: string;
  /** True only when a person can type into this process. */
  interactive: boolean;
  exists: (path: string) => boolean;
  read: (path: string) => string;
  /** One request to Claude. Throws on any failure. */
  ask: (apiKey: string, params: ReturnType<typeof buildRequest>) => Promise<ReplyMessage>;
};

/** The most one call could cost: every byte of the request a token, plus the overhead, and a reply of maxTokens. */
export function worstCallUsd(model: AnthropicModel, requestBytes: number, maxTokens: number): number {
  const price = ANTHROPIC_PRICES[model];
  return ((requestBytes + OVERHEAD_TOKENS) * price.input + maxTokens * price.output) / 1_000_000;
}

type Args = { go: boolean; folder?: string; file: string; maxUsd: number };

function parseArgs(argv: string[]): Args | { error: string } {
  const args: Args = { go: false, file: DEFAULT_FILE, maxUsd: DEFAULT_CAP_USD };
  for (let i = 0; i < argv.length; i++) {
    const option = argv[i];
    if (option === "--go") args.go = true;
    else if (option === "--folder" || option === "--file" || option === "--max-usd") {
      const value = argv[++i];
      if (value === undefined) return { error: `${option} needs a value. ${OPTIONS}` };
      if (option === "--folder") args.folder = value;
      else if (option === "--file") args.file = value;
      else {
        const usd = value.trim() === "" ? NaN : Number(value);
        if (!Number.isFinite(usd) || usd <= 0) return { error: "--max-usd must be a number above 0, for example 1.00." };
        args.maxUsd = usd;
      }
    } else return { error: `An option was not recognised. ${OPTIONS}` };
  }
  return args;
}

const isInside = (path: string, parent: string) => path === parent || path.startsWith(parent.endsWith(sep) ? parent : parent + sep);
const usd = (n: number, places = 4) => `$${n.toFixed(places)}`;

type Totals = {
  questions: number;
  run: number;
  right: number;
  wrong: number;
  handedOver: number;
  unneeded: number;
  other: number;
  aiCalls: number;
  noReply: number;
  spent: number;
  stoppedAtCap: boolean;
};

function totalsLines(file: string, t: Totals, cap: number): string[] {
  return [
    `Held-out run: ${file}`,
    t.stoppedAtCap ? `Questions: ${t.questions} (${t.run} run before it stopped)` : `Questions: ${t.questions}`,
    `Right: ${t.right}`,
    `Wrong answers: ${t.wrong}`,
    `Handed over to a person: ${t.handedOver}${t.unneeded > 0 ? ` (${t.unneeded} unneeded)` : ""}`,
    `Other misses: ${t.other}`,
    `AI calls: ${t.aiCalls}${t.noReply > 0 ? ` (${t.noReply} got no reply)` : ""}`,
    `Cost: ${usd(t.spent)} (cap ${usd(cap, 2)})`,
    ...(t.stoppedAtCap
      ? [`Stopped at the cap: the next AI call could have taken the cost over ${usd(cap, 2)}, so the run ended early. Raise it with --max-usd to run the rest.`]
      : []),
  ];
}

/** The reply to one request, as the answer step wants it. Never keeps the request or the reply's text anywhere else. */
async function oneCall(io: HeldoutIo, key: string, params: ReturnType<typeof buildRequest>, worst: number) {
  let message: ReplyMessage;
  try {
    message = await io.ask(key, params);
  } catch (error) {
    // An error with an HTTP status was not billed; anything else may have been, so it counts at its worst case.
    const billed = typeof error === "object" && error !== null && "status" in error ? 0 : worst;
    return { reply: { failed: true } as Reply, usd: billed, failed: true };
  }
  const spent = costUsd(params.model, message.usage);
  try {
    return { reply: { text: replyText(message), usage: message.usage } as Reply, usd: spent, failed: false };
  } catch {
    return { reply: { invalid: true, usage: message.usage } as Reply, usd: spent, failed: false };
  }
}

/** Runs the command. Returns the exit code: 0 done, 1 a problem with the command or the file, 2 stopped at the cap. */
export async function heldoutMain(argv: string[], io: HeldoutIo): Promise<number> {
  const say = io.out;
  if (!io.interactive) {
    say(NO_TERMINAL);
    return 1;
  }
  const args = parseArgs(argv);
  if ("error" in args) {
    say(args.error);
    return 1;
  }

  const folder = resolve(args.folder ?? join(io.home, FOLDER_NAME));
  if (isInside(folder, resolve(io.cwd))) {
    say("That folder is inside the project. A held-out file must stay outside it: choose another folder with --folder <path>.");
    return 1;
  }
  const path = join(folder, args.file);
  if (!io.exists(path)) {
    say(`The file ${args.file} was not found in the folder. Name another file with --file <name>, or another folder with --folder <path>.`);
    return 1;
  }
  const key = io.env.ANTHROPIC_API_KEY?.trim();
  if (args.go && !key) {
    say("ANTHROPIC_API_KEY is not set (it belongs in .env.local), so nothing was sent.");
    return 1;
  }

  let text: string;
  try {
    text = io.read(path);
  } catch {
    say("The file could not be read.");
    return 1;
  }
  const loaded = readCases(text); // its messages name fields, never a question or a value
  if ("error" in loaded) {
    say(loaded.error);
    return 1;
  }
  const cases = loaded.cases;
  const model = AI_STEPS.answer.model;

  // Nothing a library prints may reach the screen while the questions are in memory.
  const saved = { log: console.log, error: console.error, warn: console.warn, info: console.info, debug: console.debug };
  console.log = console.error = console.warn = console.info = console.debug = () => {};
  try {
    const request = (need: { system: string; user: string }) => buildRequest("answer", { ...need, schema: ANSWER_SCHEMA, model });
    const bytes = (params: ReturnType<typeof buildRequest>) => Buffer.byteLength(JSON.stringify(params), "utf8");

    if (!args.go) {
      let byCode = 0;
      let needAi = 0;
      let atMost = 0;
      for (const c of cases) {
        const r = await replayCase(c, articles, []);
        if ("run" in r) byCode++;
        else {
          needAi++;
          const params = request(r.need);
          // The answer step makes at most two calls a question: the call and one retry.
          atMost += 2 * worstCallUsd(params.model, bytes(params), params.max_tokens);
        }
      }
      say("Held-out dry run: nothing was sent");
      say(`File: ${args.file}`);
      say(`Questions: ${cases.length}`);
      say(`Answered by code alone, no AI call: ${byCode}`);
      say(`Need the AI: ${needAi}`);
      say(`Most it could cost: ${usd(atMost)} (every AI question using its call and one retry, every reply at the longest allowed)`);
      say(`Typical: about ${usd(needAi * MEASURED_USD_PER_AI_QUESTION)} (${needAi} AI question${needAi === 1 ? "" : "s"} at the measured ${usd(MEASURED_USD_PER_AI_QUESTION)} each)`);
      if (args.maxUsd < atMost) say("The cap is lower than the most it could cost, so a run could stop early at the cap.");
      say(`Cap: ${usd(args.maxUsd, 2)}`);
      say("To run it for real: npm run heldout -- --go");
      return 0;
    }

    const t: Totals = { questions: cases.length, run: 0, right: 0, wrong: 0, handedOver: 0, unneeded: 0, other: 0, aiCalls: 0, noReply: 0, spent: 0, stoppedAtCap: false };
    questions: for (const c of cases) {
      const replies: Reply[] = [];
      for (;;) {
        const r = await replayCase(c, articles, replies);
        if ("run" in r) {
          const v = verdict(c, r.run.result, r.run.sent, r.run.historySent);
          t.run++;
          if (v === "correct") t.right++;
          else if (v === "wrong_answer") t.wrong++;
          else t.other++;
          if (r.run.result.outcome === "handover") t.handedOver++;
          if (v === "unneeded_handover") t.unneeded++;
          continue questions;
        }
        const params = request(r.need);
        const worst = worstCallUsd(params.model, bytes(params), params.max_tokens);
        if (t.spent + worst > args.maxUsd) {
          t.stoppedAtCap = true;
          break questions;
        }
        const call = await oneCall(io, key!, params, worst);
        t.aiCalls++;
        t.spent += call.usd;
        if (call.failed) t.noReply++;
        replies.push(call.reply);
      }
    }
    for (const line of totalsLines(args.file, t, args.maxUsd)) say(line);
    return t.stoppedAtCap ? 2 : 0;
  } finally {
    Object.assign(console, saved);
  }
}
