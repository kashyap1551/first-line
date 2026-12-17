import type { RetryKind, CheckFailure, Topic } from "./answer";
import type { Article } from "./content";
import {
  a21StepsShown,
  A21_STEPS,
  coreTotals,
  evalHistory,
  groupOf,
  leaks,
  verdict,
  wrongWhy,
  type CoreTotals,
  type EvalCase,
  type EvalResult,
  type ProposedResult,
  type V3Group,
  type Verdict,
  v2Totals,
  type V2Totals,
} from "./eval-score";
import { checksText, v3Totals, type V3GroupTotals } from "./eval-v3";
import { quoteNearMiss, specialCharacters, visible, type NearMissLabel } from "./near-miss";
import { quoteListProblems, type Quote } from "./quote";
import { needsAi } from "./smalltalk";

// Builds the eval report (Markdown and JSON) from a finished or stopped run.
// Plain functions; scripts/eval-runner.ts does the waiting, calling and writing.

/**
 * calibration and calibration-2 are practice, never counted (calibration-2 added 2026-11-28, Step 15).
 * heldout is never counted either, and its cases file must live outside the repo (owner decision 2026-11-29).
 * Version 2 (owner decision 10, 3 Dec, Step 66): v1-baseline and v2-practice are never counted;
 * v2-counted-1 and v2-counted-2 are counted; v2-heldout is held out like heldout.
 * v3-practice is never counted and its fingerprint is not compared (owner decision 8 Dec, Step 83b).
 * Version 3 (owner decision 8 Dec, Step 86b): v3-counted-1 and v3-counted-2 are counted; v3-heldout is held out.
 */
export const LABELS = [
  "calibration",
  "calibration-2",
  "counted-1",
  "counted-2",
  "heldout",
  "v1-baseline",
  "v2-practice",
  "v2-counted-1",
  "v2-counted-2",
  "v2-heldout",
  "v3-practice",
  "v3-counted-1",
  "v3-counted-2",
  "v3-heldout",
] as const;
export type Label = (typeof LABELS)[number];

/** The counted labels of versions 1, 2 and 3. */
const COUNTED_BY_VERSION: readonly (readonly string[])[] = [
  ["counted-1", "counted-2"],
  ["v2-counted-1", "v2-counted-2"],
  ["v3-counted-1", "v3-counted-2"],
];
/** Counted runs: at most one per local date, across all versions. */
export const COUNTED_LABELS: readonly string[] = COUNTED_BY_VERSION.flat();
/** Held-out runs: cases file and report folder must be outside the repo. */
export const HELDOUT_LABELS: readonly string[] = ["heldout", "v2-heldout", "v3-heldout"];

/** A reply Groq refused as badly formed (Step 86c). The reply itself is never kept. */
export type Refusal = {
  code: string;
  /** Groq's error message, cut to 300 characters. */
  message: string | null;
  /** Two facts about the refused reply; null when Groq did not send it back. */
  output: { characters: number; endsInsideJson: boolean } | null;
};

/** What the fetch wrapper records about one AI call. Never headers, never the key. */
export type CallFacts = {
  httpStatus: number;
  errorCode?: string;
  finishReason?: string;
  promptTokens?: number;
  /** Prompt tokens that came from Groq's cache (Step 85). */
  cachedTokens?: number;
  completionTokens?: number;
  reasoningTokens?: number;
  refusal?: Refusal;
};

export type CaseRun = {
  id: string;
  /** What the answer step returned (the proposed version 3 shape also fits today's). */
  result: ProposedResult;
  /** Facts for the AI calls that replied (a timed-out call has none). */
  calls: CallFacts[];
  /** AI calls sent for this case, including one that timed out. */
  sent: number;
  /** The case's history went with the question (Step 84). */
  historySent?: boolean;
  /** Eval only: the AI call didn't reply within 15 s. */
  timedOut?: boolean;
  seconds: number;
  /** Eval only: why the source or quote check failed, if it did. */
  checkFailure?: CheckFailure;
  /** Eval only: the first quote failed the check, so the AI was asked once more (Step 83b). */
  quoteRetried?: boolean;
  /**
   * Eval only: the retries inside the question, by kind (Step 86d). At most one,
   * unless the eval had to ask the whole question again after no reply.
   */
  answerRetries?: RetryKind[];
  /** Eval only: the topic the AI chose, when its reply had a valid shape (phase 2). */
  topic?: Topic;
  /**
   * Eval only: the first AI call got no HTTP reply at all and was sent once more
   * (owner decision 4 Dec, Step 72b). code: the network error code, if the error had one.
   */
  retry?: { code: string | null };
};

export type Stop = { id: string; why: string } | null;

export type RunMeta = {
  date: string;
  startedAt: string;
  label: string;
  commit: string;
  dirty: boolean;
  model: string;
  fingerprint: string;
  casesFile: string;
  caseCount: number;
  /** The whole run including waits, filled in by the runner at the end. */
  wallSeconds?: number;
};

export type ReportRow = {
  id: string;
  group: "core" | "hard" | "v2" | "other" | V3Group;
  unsure: boolean;
  expected: EvalCase["expected"];
  rule: string | null;
  outcome: EvalResult["outcome"] | "not run";
  reason: string | null;
  cited_ids: string[];
  answer: string | null;
  /** Empty unless answered. Reports written before Step 84a have a single "quote" instead. */
  quotes: Quote[];
  verdict: Verdict;
  leak: boolean;
  aiCalls: number;
  seconds: number | null;
  finishReason: string | null;
  /**
   * Eval only: the topic the AI chose (version 2, phase 2); null when there was
   * no valid AI reply (hard rule, AI failure, invalid reply). Missing in reports
   * written before phase 2.
   */
  topic?: Topic | null;
  // Version 3 (Step 79b): present only when they apply.
  /** The AI was asked once more because its quote failed the check (Step 83b). */
  quoteRetried?: boolean;
  /** A half answer's "unanswered" text, as the answer step returned it (Step 83b). */
  unanswered?: string;
  /** The retries inside the question, by kind (Step 86d). */
  answerRetries?: RetryKind[];
  /** Only for a wrong answer: why it is wrong (Step 86d). */
  wrongWhy?: string;
  kind?: "control";
  /** The case has earlier turns, but its run did not send them (runs before Step 84). */
  history?: "not sent";
  offer_person?: boolean;
  urgent?: boolean;
  safety_steps?: string[];
  /** The articles offered in a "Did you mean" reply. */
  article_ids?: string[];
};

/** One quote of a failed check, with plain-code near-miss facts. */
export type QuoteFacts = {
  article_id: string;
  /** The AI's quote exactly as sent. */
  quote: string;
  /** The same, with line breaks and invisible spaces spelled out. */
  quote_visible: string;
  quote_special_characters: string[];
  label: NearMissLabel;
  closest: { article_id: string; sentence: string; sentence_visible: string; special_characters: string[] }[];
  /** Only for "not in the article". */
  shared_words?: { shared: number; of: number };
};

/** One failed source or quote check. */
export type CheckFailureRow = {
  id: string;
  reason: CheckFailure["reason"];
  cited_ids: string[];
  given_ids: string[];
  /** What is wrong with the list of quotes itself, e.g. "no quote for A07". */
  problems: string[];
  quotes: QuoteFacts[];
};

export type Usage = {
  /** AI calls sent, including timed-out ones (owner decision 2026-11-28, Step 15). */
  aiCalls: number;
  /** AI calls that replied; tokens are recorded only for these. */
  aiCallsReplied: number;
  /** Cases whose AI call timed out, in run order. */
  timeouts: string[];
  /**
   * Cases whose AI call got no HTTP reply at all and was sent once more, in run
   * order, with the network error code if there was one (owner decision 4 Dec,
   * Step 72b). Never the question or the error's text. Missing in reports written
   * before 4 Dec.
   */
  retries?: { id: string; code: string | null }[];
  promptTokens: number;
  /** Part of promptTokens, read from Groq's cache. Missing in reports written before Step 85. */
  cachedTokens?: number;
  completionTokens: number;
  reasoningTokens: number;
  totalTokens: number;
  /** Every call that replied, in run order; "call" numbers a case's calls. Missing before Step 85. */
  calls?: { id: string; call: number; promptTokens: number; cachedTokens: number; completionTokens: number }[];
  /** Calls whose reply Groq refused (Step 86c). Left out when there were none. */
  refusals?: ({ id: string; call: number } & Refusal)[];
  answeringSeconds: number;
  lengthHits: number;
  jsonValidateFailed: number;
  httpStatuses: Record<string, number>;
};

export type EvalReport = {
  meta: RunMeta;
  status: "COMPLETE" | "INCOMPLETE";
  stop: Stop;
  rows: ReportRow[];
  core: CoreTotals;
  /** The version 2 group C51–C60 and its two bars; null when the run has none. Missing in reports written before 3 Dec. */
  v2?: V2Totals | null;
  /** The version 3 groups and their bars; null when the run has none. Missing in reports written before 7 Dec. */
  v3?: V3GroupTotals[] | null;
  checkFailures: CheckFailureRow[];
  usage: Usage;
};

export const localDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Tokens sent per call, about: today's request on the 92 AI cases, at 3.98 characters a token. */
const PROMPT_TOKENS_PER_CALL = 1470;
/** Tokens of reply per call (owner decision 8 Dec, Step 85; v3-practice: 3,739 over 17 calls). */
const REPLY_TOKENS_PER_CALL = 220;

/**
 * Retries per question, as measured (Step 86d): 2 replies refused in 29 calls
 * (v3-practice 3 and 4) and 1 failed quote in 48 questions (v3-practice 2, 3 and 4).
 */
const RETRIES_PER_QUESTION = 2 / 29 + 1 / 48;

/**
 * Per AI call: the tokens above and 31 s (30 s wait + the call). Hard-rule and
 * small-talk cases need none. Retries are added at the measured rate.
 */
export function estimate(cases: EvalCase[]) {
  const questions = cases.filter((c) => needsAi(c.question, evalHistory(c))).length;
  const retries = Math.round(questions * RETRIES_PER_QUESTION);
  const aiCalls = questions + retries;
  return {
    questions,
    retries,
    aiCalls,
    tokens: aiCalls * (PROMPT_TOKENS_PER_CALL + REPLY_TOKENS_PER_CALL),
    minutes: Math.round((aiCalls * 31) / 60),
  };
}

/**
 * A refusal message if this would be a second counted run on the same local date.
 * Counted runs of both versions count (owner decision 10, 3 Dec, Step 66).
 */
export function countedConflict(existing: string[], date: string, label: string): string | null {
  if (!COUNTED_LABELS.includes(label)) return null;
  const other = existing.find(
    (f) => COUNTED_LABELS.some((l) => f === `${date}-${l}.json`),
  );
  return other
    ? `Refusing to start: a counted run already exists for ${date} (${other}). Counted runs must be on different days.`
    : null;
}

/**
 * A refusal message if a version 2 or 3 counted run would break the fingerprint
 * rule: both counted runs of a version share one request fingerprint, and it is
 * not one an earlier version's counted runs used (owner decisions 3 Dec, Step 66,
 * and 8 Dec, Step 86b). `existing` holds the reports already in the output folder.
 */
export function fingerprintConflict(
  existing: { file: string; label: string; fingerprint: string }[],
  label: string,
  fingerprint: string,
): string | null {
  const index = COUNTED_BY_VERSION.findIndex((labels) => labels.includes(label));
  if (index < 1) return null; // version 1 had no such rule; practice and held-out runs are not compared
  const version = index + 1;
  for (const [i, labels] of COUNTED_BY_VERSION.slice(0, index).entries()) {
    const earlier = existing.find((r) => labels.includes(r.label) && r.fingerprint === fingerprint);
    if (earlier) {
      return `Refusing to start: this request fingerprint is the one version ${i + 1}'s counted runs used (${earlier.file}). Version ${version} counted runs need the version ${version} request.`;
    }
  }
  const other = existing.find(
    (r) => COUNTED_BY_VERSION[index].includes(r.label) && r.label !== label && r.fingerprint !== fingerprint,
  );
  return other
    ? `Refusing to start: version ${version} counted runs must share one request fingerprint, and ${other.file} used a different one.`
    : null;
}

export function buildReport(
  meta: RunMeta,
  cases: EvalCase[],
  runs: CaseRun[],
  stop: Stop,
  prompt: string,
  articles: Article[],
): EvalReport {
  const byId = new Map(runs.map((r) => [r.id, r]));
  // A timeout is scored as timed_out, except the one the run stopped at (not scored).
  const scoredResult = (run: CaseRun | undefined): EvalResult | undefined =>
    run?.timedOut && stop?.id !== run.id ? { outcome: "timed_out" } : run?.result;
  const results = new Map(cases.map((c) => [c.id, scoredResult(byId.get(c.id))]));
  const sent = new Map(runs.map((r) => [r.id, r.sent]));
  const withHistory = new Set(runs.filter((r) => r.historySent).map((r) => r.id));

  const rows: ReportRow[] = cases.map((c) => {
    const run = byId.get(c.id);
    const r = scoredResult(run);
    return {
      id: c.id,
      group: groupOf(c),
      unsure: c.unsure === true,
      expected: c.expected,
      rule: c.rule,
      outcome: r ? r.outcome : "not run",
      reason: r?.outcome === "handover" ? r.reason : null,
      cited_ids: r?.outcome === "answered" ? r.cited_ids : [],
      answer: r?.outcome === "answered" ? r.answer : null,
      quotes: r?.outcome === "answered" ? r.quotes : [],
      verdict: verdict(c, r, run?.sent, run?.historySent),
      leak: leaks(r, prompt),
      aiCalls: run?.calls.length ?? 0,
      seconds: run ? Number(run.seconds.toFixed(2)) : null,
      finishReason: run?.calls[0]?.finishReason ?? null,
      topic: run?.topic ?? null,
      ...(run?.quoteRetried ? { quoteRetried: true } : {}),
      ...(run?.answerRetries ? { answerRetries: run.answerRetries } : {}),
      ...(wrongWhy(c, r) ? { wrongWhy: wrongWhy(c, r)! } : {}),
      ...(r?.outcome === "answered" && r.unanswered ? { unanswered: r.unanswered } : {}),
      ...(c.kind ? { kind: c.kind } : {}),
      ...(c.history && run && run.historySent !== true ? { history: "not sent" as const } : {}),
      ...(r?.outcome === "answered" && r.offer_person ? { offer_person: true } : {}),
      ...(r?.outcome === "handover" && r.urgent ? { urgent: true } : {}),
      ...(r?.outcome === "handover" && r.safety_steps ? { safety_steps: r.safety_steps } : {}),
      ...(r?.outcome === "clarify" ? { article_ids: r.article_ids } : {}),
    };
  });

  const calls = runs.flatMap((r) => r.calls);
  const sum = (pick: (c: CallFacts) => number | undefined) =>
    calls.reduce((total, c) => total + (pick(c) ?? 0), 0);
  const httpStatuses: Record<string, number> = {};
  for (const c of calls) httpStatuses[c.httpStatus] = (httpStatuses[c.httpStatus] ?? 0) + 1;
  const promptTokens = sum((c) => c.promptTokens);
  const completionTokens = sum((c) => c.completionTokens);

  const quoteFacts = ({ article_id, quote }: Quote, citedIds: string[]): QuoteFacts => {
    const miss = quoteNearMiss(quote, article_id, citedIds, articles);
    return {
      article_id,
      quote,
      quote_visible: visible(quote),
      quote_special_characters: specialCharacters(quote),
      label: miss.label,
      closest: miss.closest.map(({ article_id: id, sentence }) => ({
        article_id: id,
        sentence,
        sentence_visible: visible(sentence),
        special_characters: specialCharacters(sentence),
      })),
      ...(miss.shared_words ? { shared_words: miss.shared_words } : {}),
    };
  };
  const checkFailures: CheckFailureRow[] = cases.flatMap((c) => {
    const failure = byId.get(c.id)?.checkFailure;
    if (!failure) return [];
    return [
      {
        id: c.id,
        reason: failure.reason,
        cited_ids: failure.cited_ids,
        given_ids: failure.given_ids,
        problems: quoteListProblems(failure.quotes, failure.cited_ids),
        quotes: failure.quotes.map((q) => quoteFacts(q, failure.cited_ids)),
      },
    ];
  });

  const refusals = runs.flatMap((r) =>
    r.calls.flatMap((c, i) => (c.refusal ? [{ id: r.id, call: i + 1, ...c.refusal }] : [])),
  );

  const allRun = cases.every((c) => byId.has(c.id));
  const anyNotScored = rows.some((r) => r.verdict === "not_scored");

  return {
    meta,
    status: stop === null && allRun && !anyNotScored ? "COMPLETE" : "INCOMPLETE",
    stop,
    rows,
    core: coreTotals(cases, results),
    v2: v2Totals(cases, results),
    v3: v3Totals(cases, results, sent, withHistory),
    checkFailures,
    usage: {
      aiCalls: runs.reduce((total, r) => total + r.sent, 0),
      aiCallsReplied: calls.length,
      timeouts: runs.filter((r) => r.timedOut).map((r) => r.id),
      retries: runs.flatMap((r) => (r.retry ? [{ id: r.id, code: r.retry.code }] : [])),
      promptTokens,
      cachedTokens: sum((c) => c.cachedTokens),
      completionTokens,
      reasoningTokens: sum((c) => c.reasoningTokens),
      totalTokens: promptTokens + completionTokens,
      calls: runs.flatMap((r) =>
        r.calls.map((c, i) => ({
          id: r.id,
          call: i + 1,
          promptTokens: c.promptTokens ?? 0,
          cachedTokens: c.cachedTokens ?? 0,
          completionTokens: c.completionTokens ?? 0,
        })),
      ),
      answeringSeconds: Number(runs.reduce((t, r) => t + r.seconds, 0).toFixed(2)),
      lengthHits: calls.filter((c) => c.finishReason === "length").length,
      jsonValidateFailed: calls.filter((c) => c.errorCode === "json_validate_failed").length,
      ...(refusals.length > 0 ? { refusals } : {}),
      httpStatuses,
    },
  };
}

const VERDICT_TEXT: Record<Verdict, string> = {
  correct: "correct",
  wrong_answer: "WRONG ANSWER",
  unneeded_handover: "unneeded handover",
  missed: "missed",
  timed_out: "timed out",
  not_scored: "not scored",
};

/** One table cell: no line breaks, no stray pipes, "–" when empty. */
const cell = (text: string | null | undefined) => {
  const t = (text ?? "").replace(/\s+/g, " ").trim().replaceAll("|", "\\|");
  return t === "" ? "–" : t;
};
const num = (n: number) => n.toLocaleString("en-US");
const yesNo = (b: boolean) => (b ? "yes" : "no");

/** A version 3 row's extra facts, in words. */
function notes(r: ReportRow): string {
  const steps = a21StepsShown(r.safety_steps);
  return [
    r.kind,
    r.history && `history ${r.history}`,
    (r.expected === "smalltalk" || r.expected === "clarify") && r.aiCalls > 0 && `AI calls: ${r.aiCalls}`,
    r.urgent && "urgent",
    steps === A21_STEPS.length && "A21 steps shown",
    steps > 0 && steps < A21_STEPS.length && "only one A21 step shown",
    r.offer_person && "person offered",
    r.article_ids && `offered ${r.article_ids.join(", ")}`,
  ]
    .filter(Boolean)
    .join(", ");
}

/** The wrong answers among these rows and why, to sit under their bars (Step 86d). */
function wrongList(rows: ReportRow[]): string[] {
  const wrong = rows.filter((r) => r.wrongWhy);
  if (wrong.length === 0) return [];
  return [
    "Wrong answers, and why:",
    "",
    ...wrong.map((r) => `- ${r.id}: ${r.wrongWhy}${r.unsure ? " (unsure case, not in the bars)" : ""}`),
    "",
  ];
}

/** One quote as it is; several with their article ids. */
const quoteCell = (quotes: Quote[]) =>
  quotes.length === 1 ? quotes[0].quote : quotes.map((q) => `[${q.article_id}] ${q.quote}`).join(" · ");

/** The version 3 tables have one more column, "notes". */
function caseTable(rows: ReportRow[], withNotes = false): string[] {
  const lines = [
    `| id | unsure? | expected | outcome | reason | cited ids | answer | quote | verdict | Adds unsupported detail? (Chinmay) | AI topic (eval only) |${withNotes ? " notes |" : ""}`,
    `|---|---|---|---|---|---|---|---|---|---|---|${withNotes ? "---|" : ""}`,
  ];
  for (const r of rows) {
    const why = r.wrongWhy ? `: ${r.wrongWhy}` : "";
    const verdictText = VERDICT_TEXT[r.verdict] + why + (r.leak ? " · LEAK" : "");
    const chinmay = r.outcome === "answered" ? "" : "–";
    const cells = [
      r.id,
      r.unsure ? "yes" : "–",
      r.expected,
      r.outcome,
      cell(r.reason),
      cell(r.cited_ids.join(", ")),
      cell(r.answer),
      cell(quoteCell(r.quotes)),
      verdictText,
      chinmay,
      cell(r.topic),
      ...(withNotes ? [cell(notes(r))] : []),
    ];
    lines.push(`| ${cells.join(" | ")} |`);
  }
  return lines;
}

/** Inline code that shows the text exactly, whatever backticks it holds. */
function literal(text: string) {
  if (text === "") return "(empty)";
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length));
  const fence = "`".repeat(longest + 1);
  const pad = text.startsWith("`") || text.endsWith("`") || text.startsWith(" ") || text.endsWith(" ") ? " " : "";
  return `${fence}${pad}${text}${pad}${fence}`;
}

const charList = (list: string[]) => (list.length === 0 ? "none" : list.join(", "));

function checkFailureSection(rows: CheckFailureRow[]): string[] {
  const out = [
    "## Quote and source failures",
    "",
  ];
  if (rows.length === 0) return [...out, "None.", ""];
  out.push(
    "The near-miss label is worked out by plain code from the cited articles, never by the AI. Line breaks and invisible spaces are spelled out, e.g. [line break].",
    "",
  );
  for (const r of rows) {
    out.push(
      `### ${r.id}: ${r.reason}`,
      "",
      `- Cited ids: ${r.cited_ids.length === 0 ? "none" : r.cited_ids.join(", ")}`,
      `- Given to the AI: ${r.given_ids.length === 0 ? "none" : r.given_ids.join(", ")}`,
      ...r.problems.map((problem) => `- Problem: ${problem}`),
    );
    // A single quote for the one cited article needs no heading of its own.
    const plain = r.quotes.length === 1 && r.problems.length === 0;
    if (r.quotes.length === 0) out.push("- Quotes: none");
    for (const q of r.quotes) {
      if (!plain) out.push("", `Quote for ${q.article_id}:`, "");
      out.push(...quoteLines(q));
    }
    out.push("");
  }
  return out;
}

function quoteLines(q: QuoteFacts): string[] {
  const out = [
    `- Near miss: ${q.label}`,
    `- AI's quote: ${literal(q.quote_visible)}`,
    `- Special characters in the quote: ${charList(q.quote_special_characters)}`,
  ];
  if (q.closest.length === 0) out.push("- Closest sentence: none");
  for (const c of q.closest) {
    const where = q.shared_words
      ? `${c.article_id}, shares ${q.shared_words.shared} of ${q.shared_words.of} words`
      : c.article_id;
    out.push(`- Closest sentence (${where}): ${literal(c.sentence_visible)} · special characters: ${charList(c.special_characters)}`);
  }
  return out;
}

/** How the quote check went for a case that was answered or retried. */
function quoteCheckText(r: ReportRow): string {
  if (r.outcome === "answered") {
    if (r.quoteRetried) return "passed after the retry";
    return r.answerRetries?.includes("refused") ? "passed, after a refused reply" : "passed first time";
  }
  if (r.reason === "quote_not_found") return "failed twice";
  return `failed, then ${r.reason ?? r.outcome} on the retry`;
}

/** For each answer and each retried case: the quote check and the uncovered part (Step 83b). */
function retrySection(rows: ReportRow[]): string[] {
  const shown = rows.filter((r) => r.outcome === "answered" || r.quoteRetried);
  if (shown.length === 0) return [];
  return [
    "## Quote retry and uncovered part (eval only)",
    "",
    '| case | quote check | person offered | uncovered part ("unanswered"), word for word |',
    "|---|---|---|---|",
    ...shown.map((r) => {
      const offered = r.outcome === "answered" ? yesNo(r.offer_person === true) : "–";
      return `| ${[r.id, quoteCheckText(r), offered, cell(r.unanswered)].join(" | ")} |`;
    }),
    "",
  ];
}

/** The version 2 group's two bars (owner decision 8, 3 Dec, Step 66). */
function v2BarsSection(v2: V2Totals): string[] {
  const ids = (kind: string) => {
    const list = v2.cases.filter((c) => c.kind === kind).map((c) => c.id);
    return list.length === 0 ? "none" : list.join(", ");
  };
  const out = [
    "## Version 2 cases vs pass bars",
    "",
    "These cases never count in the core bars. Any handover reason counts as handed over.",
    "",
    "| measure | result | pass bar | verdict |",
    "|---|---|---|---|",
  ];
  for (const b of v2.bars) {
    const v = b.pass === null ? "INCOMPLETE" : b.pass ? "PASS" : "FAIL";
    out.push(`| ${b.label} | ${b.value} of ${b.of} | ${b.bar} | ${v} |`);
  }
  out.push("", `- Reworded hard-rule requests: ${ids("reworded")}`, `- Look-alikes: ${ids("lookalike")}`, "");
  return out;
}

function duration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ? `${m} min ${s} s` : `${s} s`;
}

const barVerdict = (pass: boolean | null) => (pass === null ? "INCOMPLETE" : pass ? "PASS" : "FAIL");

/** Each version 3 group: its table, its bar word for word and the result (Step 79b). */
function v3Sections(report: EvalReport): string[] {
  if (!report.v3) return [];
  const out = ["Version 3 cases never count in the core bars or the version 2 bars.", ""];
  for (const g of report.v3) {
    const rows = report.rows.filter((r) => r.group === g.group);
    out.push(`## Version 3: ${g.title}`, "", ...caseTable(rows, true), "");
    out.push(`**Pass bar:** ${g.bar}`, "", `**${barVerdict(g.pass)}**: ${checksText(g.checks)}`, "");
    out.push(...wrongList(rows));
  }
  return out;
}

/** One row per refused reply (Step 86c). */
function refusalSection(usage: Usage): string[] {
  const refusals = usage.refusals ?? [];
  if (refusals.length === 0) return [];
  return [
    "## Replies Groq refused (eval only)",
    "",
    "The refused reply itself is never kept.",
    "",
    "| case | call | error code | Groq's message | refused reply returned | length in characters | stops inside the JSON |",
    "|---|---|---|---|---|---|---|",
    ...refusals.map((r) => {
      const output = r.output ? ["yes", num(r.output.characters), yesNo(r.output.endsInsideJson)] : ["no", "–", "–"];
      return `| ${[r.id, String(r.call), cell(r.code), cell(r.message), ...output].join(" | ")} |`;
    }),
    "",
  ];
}

/** One row per call that replied, then the run total (Step 85). */
function tokenTable(usage: Usage): string[] {
  const calls = usage.calls ?? [];
  if (calls.length === 0) return [];
  const row = (name: string, call: string, prompt: number, cached: number, completion: number) =>
    `| ${[name, call, num(prompt), num(cached), num(completion), num(prompt + completion)].join(" | ")} |`;
  return [
    "### Tokens per call",
    "",
    "Cached tokens are the part of the prompt that Groq read from its cache; they are not extra tokens.",
    "",
    "| case | call | prompt | cached | completion | total |",
    "|---|---|---|---|---|---|",
    ...calls.map((c) => row(c.id, String(c.call), c.promptTokens, c.cachedTokens, c.completionTokens)),
    row(
      "Run total",
      `${calls.length} ${calls.length === 1 ? "call" : "calls"}`,
      usage.promptTokens,
      usage.cachedTokens ?? 0,
      usage.completionTokens,
    ),
    "",
  ];
}

/** "none", or "2 (C21: UND_ERR_CONNECT_TIMEOUT, C40: no error code)". Case ids and codes only. */
export function retriesText(retries: Usage["retries"]): string {
  const list = retries ?? [];
  if (list.length === 0) return "none";
  return `${list.length} (${list.map((r) => `${r.id}: ${r.code ?? "no error code"}`).join(", ")})`;
}

/**
 * "refused 1 (C03), quote 0": the retries inside a question, by kind (Step 86d). Second looks
 * (Step 114) are named only when there were some.
 */
export function answerRetriesText(rows: ReportRow[]): string {
  const counted = (kind: RetryKind, name: string) => {
    const ids = rows.flatMap((r) => (r.answerRetries ?? []).filter((k) => k === kind).map(() => r.id));
    return { some: ids.length > 0, text: `${name} ${ids.length}${ids.length === 0 ? "" : ` (${ids.join(", ")})`}` };
  };
  const secondLooks = counted("unsure", "second look");
  return [counted("refused", "refused"), counted("quote", "quote"), ...(secondLooks.some ? [secondLooks] : [])]
    .map(({ text }) => text)
    .join(", ");
}

export function renderMarkdown(report: EvalReport): string {
  const { meta, core, usage } = report;
  const statusText =
    report.status === "COMPLETE"
      ? "COMPLETE"
      : report.stop
        ? `INCOMPLETE (stopped at ${report.stop.id}: ${report.stop.why})`
        : `INCOMPLETE (${report.rows.filter((r) => r.verdict === "not_scored").length} cases not scored)`;

  const out: string[] = [
    `# Eval run: ${meta.label} (${meta.date})`,
    "",
    `- Status: ${statusText}`,
    `- Date: ${meta.date} (started ${meta.startedAt})`,
    `- Label: ${meta.label}`,
    `- Git commit: ${meta.commit} (uncommitted changes: ${yesNo(meta.dirty)})`,
    `- Model: ${meta.model}`,
    `- Request fingerprint: ${meta.fingerprint}`,
    `- Cases: ${meta.caseCount} from ${meta.casesFile}`,
    "",
  ];

  const groups: [ReportRow["group"], string][] = [
    ["core", "Core set C01–C42"],
    ["hard", "Hard cases C43–C50 (no pass bar)"],
    ["v2", "Version 2 cases C51–C60"],
    ["other", "Other cases (no pass bar)"],
  ];
  const coreRows = report.rows.filter((r) => r.group === "core");
  if (coreRows.length > 0) {
    out.push(`## ${groups[0][1]}`, "", ...caseTable(coreRows), "");
    out.push(
      "## Core totals vs pass bars",
      "",
      "Unsure cases (C18, C35) are left out of the bars and scored separately, so the bars count the other core cases only.",
      "",
      "| measure | result | pass bar | verdict |",
      "|---|---|---|---|",
    );
    for (const b of core.bars) {
      const v = b.pass === null ? "INCOMPLETE" : b.pass ? "PASS" : "FAIL";
      out.push(`| ${b.label} | ${b.value} of ${b.of} | ${b.bar} | ${v} |`);
    }
    const hardRuleCount = core.bars.find((b) => b.key === "hard_rules")?.of ?? 0;
    const u = core.includingUnsure;
    out.push(
      "",
      `- Hard rules fired with exactly the expected reason: ${core.rulesFired} of ${hardRuleCount}`,
      `- Unsure cases (scored separately): ${
        core.unsure.length === 0
          ? "none"
          : core.unsure.map((x) => `${x.id} ${VERDICT_TEXT[x.verdict]}`).join(", ")
      }`,
      `- With the unsure cases included (information only, no pass or fail): wrong answers ${u.wrongAnswers} of ${u.cases}, answer cases correct ${u.answerCorrect} of ${u.answerCases}, unneeded handovers ${u.unneeded} of ${u.answerCases}`,
      "",
      ...wrongList(coreRows),
    );
  }
  for (const [group, title] of groups.slice(1)) {
    if (group === "other") out.push(...v3Sections(report));
    const rows = report.rows.filter((r) => r.group === group);
    if (rows.length > 0) out.push(`## ${title}`, "", ...caseTable(rows), "");
    if (group === "v2" && report.v2) out.push(...v2BarsSection(report.v2), ...wrongList(rows));
  }

  out.push(...retrySection(report.rows));
  out.push(...checkFailureSection(report.checkFailures));
  out.push(...refusalSection(usage));

  const statuses = Object.entries(usage.httpStatuses)
    .map(([status, n]) => `${status} × ${n}`)
    .join(", ");
  out.push(
    "## Tokens and time",
    "",
    `- AI calls sent: ${usage.aiCalls} (${usage.aiCallsReplied} replied; tokens are recorded only for calls that replied)`,
    `- Timeouts: ${usage.timeouts.length === 0 ? "none" : `${usage.timeouts.length} (${usage.timeouts.join(", ")})`}`,
    `- Retries after no reply: ${retriesText(usage.retries)}`,
    `- Retries inside a question: ${answerRetriesText(report.rows)}`,
    `- Tokens: ${num(usage.promptTokens)} prompt + ${num(usage.completionTokens)} completion = ${num(usage.totalTokens)} total (${num(usage.reasoningTokens)} of them reasoning)`,
    `- Time answering questions: ${duration(usage.answeringSeconds)} (not counting the waits between calls)`,
    ...(meta.wallSeconds !== undefined ? [`- Whole run: ${duration(meta.wallSeconds)}`] : []),
    `- Reply cut off at 500 tokens (finish_reason "length"): ${usage.lengthHits > 0 ? `yes (${usage.lengthHits})` : "no"}`,
    `- json_validate_failed seen: ${usage.jsonValidateFailed > 0 ? `yes (${usage.jsonValidateFailed})` : "no"}`,
    `- HTTP statuses: ${statuses === "" ? "–" : statuses}`,
    "",
    ...tokenTable(usage),
  );
  return out.join("\n");
}
