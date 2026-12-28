import { z } from "zod";
import { AiInvalidOutputError, failureFacts, type AiFailure } from "./ai-errors";
import { CLARIFY_OPTIONS, isShort } from "./clarify";
import type { Article } from "./content";
import { readHistory } from "./history";
import { buildUserMessage, PROMPT, QUOTE_RETRY_LINE } from "./prompt";
import { quotesPass, type Quote } from "./quote";
import { matchingRules, matchRule } from "./rules";
import { articlesFor, search } from "./search";
import { openerReply } from "./openers";
import { previousQuestion, smallTalk } from "./smalltalk";
import { urgency } from "./urgent";

export type AiRequest = {
  system: string;
  user: string;
  signal: AbortSignal;
  /** true on the second try of a question (Step 94), so a spend guard counts the question once. */
  retry?: true;
};
/** Sends one request to the AI and returns its raw reply text. */
export type CallAi = (request: AiRequest) => Promise<string>;

export type AnswerDeps = {
  callAi: CallAi;
  articles: Article[];
  /** The AI_ENABLED setting. Only the exact text "true" switches the AI on. */
  aiEnabled: string | undefined;
  /**
   * The customer picked this question from "Did you mean". Counts only when it is
   * an article's title, which is then asked normally even if it is very short.
   */
  fromTitle?: boolean;
  /**
   * The article ids for each of the AI's two looks, when the browser already searched: a visitor's
   * own articles (Step 124), where `articles` holds only the ones picked. Without it, search here.
   */
  chosen?: { first: string[]; second: string[] };
  /** The AI instructions: the demo's (PROMPT) unless the articles are a visitor's own (Step 127). */
  instructions?: string;
  /**
   * The last turns of the same chat, as the browser sent them (Step 84). Checked
   * here: anything but at most 2 turns of plain text is invalid input.
   */
  history?: unknown;
  /**
   * Eval only: awaited before the retry, and told its kind, so the eval can keep its
   * pace between calls and count it. The product route never passes it. Whatever it
   * throws is ignored.
   */
  beforeRetry?: (kind: RetryKind) => Promise<void>;
  /**
   * Eval only: told why the source or quote check failed. The product route never
   * passes it, so nothing extra is ever sent to the browser or logged. It can't
   * change the result: whatever it does or throws is ignored.
   */
  onCheckFailed?: (failure: CheckFailure) => void;
  /**
   * Eval only: told that the AI didn't reply within AI_TIMEOUT_MS, so the eval can
   * tell a timeout apart from other "unavailable" results. The product route never
   * passes it. It can't change the result: whatever it does or throws is ignored.
   */
  onTimedOut?: () => void;
  /**
   * Eval only: told the topic the AI chose, whenever its reply has a valid shape
   * (version 2, phase 2, Step 70). The product route never passes it, so the
   * topic is never sent to the browser or logged. It can't change the result:
   * whatever it does or throws is ignored.
   */
  onTopic?: (topic: Topic) => void;
};

/**
 * Why a question is sent to the AI a second time: Groq refused the reply, a quote failed,
 * or the AI couldn't answer from its articles and there are others to look at (Step 114).
 */
export type RetryKind = "refused" | "quote" | "unsure";

/**
 * The topics the AI labels each question with (version 2, phase 2; owner
 * decisions 2–4, 3 Dec, Step 66). Anything but "none" goes to a person.
 */
export const TOPICS = [
  "none",
  "billing_dispute",
  "security",
  "asked_for_human",
  "account_recovery",
  "privacy_request",
  "legal_complaint",
] as const;
export type Topic = (typeof TOPICS)[number];

/** What the eval keeps about a failed source or quote check. */
export type CheckFailure = {
  reason: "no_valid_source" | "quote_not_found";
  cited_ids: string[];
  /** The AI's quotes exactly as sent. */
  quotes: Quote[];
  /** The ids of the articles the AI was given. */
  given_ids: string[];
};

export type HandoverReason =
  | "billing_dispute"
  | "security"
  | "asked_for_human"
  | "account_recovery"
  | "privacy_request"
  | "legal_complaint"
  | "ai_invalid_output"
  | "language_not_supported"
  | "ai_unsure"
  | "no_valid_source"
  | "quote_not_found"
  | "rule_in_reply"
  | "ai_topic";

export type AnswerResult =
  | { outcome: "rejected"; message: string }
  | { outcome: "paused"; message: string }
  | { outcome: "unavailable"; message: string }
  | {
      outcome: "handover";
      reason: HandoverReason;
      summary: string;
      /** Security and lost two-factor access (Step 80, lib/urgent.ts). Never false. */
      urgent?: true;
      /** Article sentences shown at once with a security handover, added by code. */
      safety_steps?: string[];
    }
  | { outcome: "declined" }
  /** A short reply from code (Step 81). No AI call, no ticket, no bill. */
  | { outcome: "smalltalk"; message: string }
  | {
      outcome: "answered";
      answer: string;
      cited_ids: string[];
      /** One for each cited article, each checked against it (Step 84a). */
      quotes: Quote[];
      /** Part of the question isn't covered: a person is offered for it (Step 83). Never false. */
      offer_person?: true;
      /** What isn't covered, in the AI's words: for the team's ticket, and shown to the customer only if shownUncovered allows it. */
      unanswered?: string;
    }
  /** "Did you mean" from code (Step 83): up to 3 article ids. No AI call, no ticket, no bill. */
  | { outcome: "clarify"; article_ids: string[] };

export const AI_TIMEOUT_MS = 15_000;

const QuestionSchema = z.string().trim().min(1).max(500);

const AiReplySchema = z
  .object({
    status: z.enum(["answered", "needs_human", "off_topic"]),
    language: z.string().regex(/^[a-z]{2}$/i),
    answer: z.string(),
    cited_ids: z.array(z.string()),
    quotes: z.array(z.object({ article_id: z.string(), quote: z.string() })),
    handover_summary: z.string(),
    // Required: a reply without it, or with any other value, is invalid.
    topic: z.enum(TOPICS),
    // Required too (Step 83): "" when nothing is left unanswered.
    unanswered: z.string(),
  })
  .refine((r) => r.status !== "answered" || r.answer.trim() !== "");

const TIMED_OUT = Symbol("timed out");

// Only the error type and HTTP status. Never the question, the reply or a key.
const logFailure = (facts: AiFailure) => console.error("ai_call_failed", facts);

/** Sends the request, but gives up and cancels it after AI_TIMEOUT_MS. */
async function callWithTimeout(
  callAi: CallAi,
  system: string,
  user: string,
  retry: boolean,
): Promise<string | typeof TIMED_OUT> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<typeof TIMED_OUT>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve(TIMED_OUT);
    }, AI_TIMEOUT_MS);
  });
  try {
    return await Promise.race([
      callAi({ system, user, signal: controller.signal, ...(retry ? { retry: true as const } : {}) }),
      timeout,
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** Calls an eval-only hook. Anything it throws (now or later) is ignored, never logged. */
function tellHook<T extends unknown[]>(hook: ((...args: T) => void) | undefined, ...args: T) {
  if (!hook) return;
  try {
    const returned: unknown = hook(...args);
    if (returned instanceof Promise) returned.catch(() => {});
  } catch {
    // A hook must never change the answer step.
  }
}

/** The whole answer step. Plain code decides; the AI only reads and writes wording. */
export async function answerQuestion(
  input: unknown,
  deps: AnswerDeps,
): Promise<AnswerResult> {
  // a) Validate.
  const parsed = QuestionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      outcome: "rejected",
      message: "Questions must be 1 to 500 characters.",
    };
  }
  const question = parsed.data;
  const history = deps.history === undefined ? [] : readHistory(deps.history);
  if (history === null) return { outcome: "rejected", message: "Invalid input." };
  // topics: the hard rules or the AI topic behind it, which decide urgency.
  const handover = (reason: HandoverReason, summary = question, topics: readonly string[] = []) =>
    ({ outcome: "handover", reason, summary, ...urgency(topics) }) as const;

  // Hard rules and small talk see the new message only, never the history.
  const rules = matchingRules(question);

  // a2) Small talk (Step 81). It needs no AI, so it comes before the kill switch:
  // a greeting never becomes a ticket. A hard rule always wins.
  const talk = rules.length === 0 ? smallTalk(question) : null;
  if (talk !== null) return { outcome: "smalltalk", message: talk };
  // a3) "Are you a bot?", "I need help", "and that?" (Step 120): the same, a reply from code.
  const followsAnswer = history.some((turn) => turn.answered);
  const opener = rules.length === 0 ? openerReply(question, { followsAnswer }) : null;
  if (opener !== null) return { outcome: "smalltalk", message: opener };

  // b) Hard rules. The first match is the reason; every match counts for urgency.
  // They need no AI, so they come before the kill switch (Step 81b): a security
  // message is still urgent, with the steps, while the AI is switched off.
  if (rules.length > 0) return handover(rules[0], question, rules);

  // b2) "Did you mean" (Step 83): a very short message gets article titles from code.
  // No AI, so it comes before the kill switch too. A picked title is asked normally.
  // After an answer, a short message is a follow-up and goes to the AI (Step 84).
  const picked = deps.fromTitle === true && deps.articles.some((a) => a.title === question);
  if (!picked && !followsAnswer && isShort(question)) {
    const found = search(question, deps.articles).slice(0, CLARIFY_OPTIONS);
    return { outcome: "clarify", article_ids: found.map((r) => r.id) };
  }

  // c) Kill switch.
  if (deps.aiEnabled !== "true") {
    return { outcome: "paused", message: "Demo paused" };
  }

  // d) Top 5 articles. The previous question (small talk skipped) counts as one
  // more part, so its best article has a place (Step 84).
  const previous = previousQuestion(history);
  const articleOf = (id: string) => deps.articles.find((a) => a.id === id)!;
  const ids = (found: { id: string }[]) => found.map((r) => r.id);
  const instructions = deps.instructions ?? PROMPT;
  const given = (deps.chosen?.first ?? ids(search(question, deps.articles, previous))).map(articleOf);
  const first = { articles: given, user: buildUserMessage(question, given, history) };

  // For a second look, if the AI can't answer from those (Step 114): the five a search
  // that weighs rare words finds, and which of them the AI won't have seen yet.
  const others = (deps.chosen?.second ?? ids(articlesFor(question, deps.articles, previous))).map(articleOf);
  const unseen = new Set(others.filter((a) => !given.includes(a)).map((a) => a.id));

  /** One AI call with these articles, and every check on its reply. */
  async function attempt(
    system: string,
    look: { articles: Article[]; user: string },
    retry = false,
  ): Promise<{ result: AnswerResult; failure?: CheckFailure; refused?: true; unsure?: true }> {
    // e) The call.
    let text: string | typeof TIMED_OUT;
    try {
      text = await callWithTimeout(deps.callAi, system, look.user, retry);
    } catch (error) {
      const facts = failureFacts(error);
      logFailure(facts);
      if (error instanceof AiInvalidOutputError) {
        return { result: handover("ai_invalid_output"), refused: true };
      }
      return { result: { outcome: "unavailable", message: "Demo busy, try later" } };
    }
    if (text === TIMED_OUT) {
      logFailure({ type: "timeout" });
      tellHook(deps.onTimedOut);
      return { result: { outcome: "unavailable", message: "Demo busy, try later" } };
    }

    // f) The reply must be JSON in the expected shape.
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return { result: handover("ai_invalid_output") };
    }
    const reply = AiReplySchema.safeParse(json);
    if (!reply.success) return { result: handover("ai_invalid_output") };
    const ai = reply.data;
    tellHook(deps.onTopic, ai.topic);

    // g) English only.
    if (ai.language.toLowerCase() !== "en") {
      return { result: handover("language_not_supported") };
    }

    // g2) The AI's topic label (version 2, phase 2, owner decisions 2–3, 3 Dec,
    // Step 66). Any topic but "none" goes to a person, whatever status the AI
    // chose, before off-topic, needs_human and the answer checks.
    if (ai.topic !== "none") {
      return { result: handover("ai_topic", ai.handover_summary.trim() || question, [ai.topic]) };
    }

    // h) Off topic.
    if (ai.status === "off_topic") return { result: { outcome: "declined" } };

    // i) The AI isn't sure.
    if (ai.status === "needs_human") {
      return { result: handover("ai_unsure", ai.handover_summary.trim() || question), unsure: true };
    }

    // j) Answered. First, code re-checks the AI's own words with the same hard-rule
    // word lists (version 2, phase 1, owner decision 3 Dec, Step 62), "unanswered"
    // included (Step 83). A match hands the whole question over.
    if ([ai.answer, ...ai.quotes.map((q) => q.quote), ai.unanswered].some((words) => matchRule(words) !== null)) {
      return { result: handover("rule_in_reply") };
    }

    // k) Then check the sources and every quote.
    const checkFailed = (reason: CheckFailure["reason"]) => ({
      result: handover(reason),
      failure: { reason, cited_ids: [...ai.cited_ids], quotes: ai.quotes, given_ids: look.articles.map((a) => a.id) },
    });
    const givenIds = new Set(look.articles.map((a) => a.id));
    if (
      ai.cited_ids.length === 0 ||
      !ai.cited_ids.every((id) => givenIds.has(id))
    ) {
      return checkFailed("no_valid_source");
    }
    if (!quotesPass(ai.quotes, ai.cited_ids, look.articles)) return checkFailed("quote_not_found");

    const unanswered = ai.unanswered.trim();
    return {
      result: {
        outcome: "answered",
        answer: ai.answer,
        cited_ids: ai.cited_ids,
        quotes: ai.quotes,
        ...(unanswered ? { offer_person: true as const, unanswered } : {}),
      },
    };
  }

  // l) At most one retry per question, used by whichever comes first (Step 86d).
  // A reply Groq refused as badly formed: the same request again. A failed quote
  // (Step 83): the same request plus one line naming the rule. Whatever the second
  // reply is, it stands. Nothing is logged for the retry itself.
  let last = await attempt(instructions, first);
  const retry: RetryKind | null = last.refused
    ? "refused"
    : last.failure?.reason === "quote_not_found"
      ? "quote"
      : last.unsure && unseen.size > 0
        ? "unsure"
        : null;
  if (retry) {
    try {
      await deps.beforeRetry?.(retry);
    } catch {
      // Eval only: its pause must never change the answer step.
    }
    if (retry === "unsure") {
      // The second look (Step 114). The question was on its way to a person, and still
      // goes there unless this finds an answer that passes every check and comes only
      // from articles the AI didn't have the first time: it can't change its mind about
      // one it turned down. A risky topic it notices now is kept too.
      const second = await attempt(instructions, { articles: others, user: buildUserMessage(question, others, history) }, true);
      const { result } = second;
      const found = result.outcome === "answered" && result.cited_ids.every((id) => unseen.has(id));
      if (found || (result.outcome === "handover" && result.reason === "ai_topic")) last = second;
    } else {
      last = await attempt(retry === "quote" ? `${instructions}\n\n${QUOTE_RETRY_LINE}` : instructions, first, true);
    }
  }
  if (last.failure) tellHook(deps.onCheckFailed, last.failure);
  return last.result;
}
