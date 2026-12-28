"use client";

import { UI, type BotReply } from "@/lib/chat-messages";
import { CHAT } from "@/lib/chat-states";
import { statusOf } from "@/lib/status-label";
import { showCited } from "../components/cited";
import { Status } from "../components/status";

// One reply in the chat, drawn the same way in the real chat and in the guided try (Step 121).
// Draws only: it sends nothing.

/** Opens the cited article on the help page before the link scrolls to it. */
function openArticle(id: string) {
  const el = document.getElementById(id);
  if (el instanceof HTMLDetailsElement) el.open = true;
}

/** The demo's own remark, set apart so it can't be read as part of what a customer is told. */
export function HandledNote({ children }: { children: string }) {
  return (
    <div className="mt-3 rounded-lg border border-dashed border-line px-2.5 py-1.5 text-xs text-ink-2">
      <p className="font-semibold">{CHAT.demoOnly}</p>
      <p>
        <span className="font-medium">{UI.handledNote}:</span> {children}
      </p>
    </div>
  );
}

export function Bubble({ from, children }: { from: "customer" | "bot"; children: React.ReactNode }) {
  return from === "customer" ? (
    <div className="ml-8 self-end rounded-2xl rounded-br-sm border border-line bg-surface px-3 py-2 text-sm whitespace-pre-wrap text-ink wrap-anywhere">
      {children}
    </div>
  ) : (
    <div className="mr-4 max-w-full self-start py-1 text-sm leading-6 text-ink wrap-anywhere">
      {children}
    </div>
  );
}

const QUOTE_BLOCK = "border-l-2 border-accent py-0.5 pl-3 text-ink-2";

const CHOICE_BUTTON =
  "rounded-full border border-line px-3 py-1 max-lg:min-h-11 text-left text-sm hover:bg-bg focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:text-ink-2 disabled:hover:bg-transparent";

function PassButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`mt-3 ${CHOICE_BUTTON}`}>
      {label}
    </button>
  );
}

export function BotMessage({
  reply,
  status,
  lead,
  urgentNow = [],
  facts,
  promises = [],
  source,
  articleLinks = true,
  anchor = "",
  canPick,
  onFeedback,
  onPass,
  onPick,
}: {
  reply: BotReply;
  /** The dot and label: confirmed, unverified or handed to the team (Step 87). */
  status: ReturnType<typeof statusOf>;
  /** A first sentence before the approved words (Step 120). */
  lead: string | null;
  /** What an urgent matter needs to hear before anything else: kept above the steps. */
  urgentNow?: string[];
  /** Reference and reply-by day, under the team line of a handover (Step 120). */
  facts: string | null;
  /** Said under the reference: where the team's reply will appear (Step 122). */
  promises?: string[];
  /** Who wrote a saved reply, in the guided try (Step 121). */
  source?: string;
  /** False where the page has no help articles to jump to: the titles are then plain words. */
  articleLinks?: boolean;
  /** Before an article's id in a link to it: /own's list uses its own names (Step 124). */
  anchor?: string;
  /** A picked title is a new question: not while waiting or at the daily limit. */
  canPick: boolean;
  onFeedback: (feedback: "yes" | "no") => void;
  onPass: () => void;
  onPick: (title: string) => void;
}) {
  const passed = reply.passed && (
    <>
      {reply.passed.typed && <Bubble from="customer">{reply.passed.typed}</Bubble>}
      <Bubble from="bot">
        <p>{reply.passed.text}</p>
        {facts && <p className="mt-1 text-ink-2">{facts}</p>}
        {facts && promises.map((line) => <p key={line} className="text-ink-2">{line}</p>)}
        <HandledNote>{reply.passed.note}</HandledNote>
      </Bubble>
    </>
  );
  // A typed yes can only come before a click on Yes, so its messages go first.
  const passedFirst = reply.passed?.typed !== undefined;
  // The reference goes under whichever message carries the team line.
  const factsHere = !reply.passed && !reply.followUp ? facts : null;
  return (
    <>
      <Bubble from="bot">
        {status && (
          <p className="mb-1.5">
            <Status kind={status.kind} label={status.label} />
          </p>
        )}
        {lead && <p className="mb-2">{lead}</p>}
        {urgentNow.map((line) => (
          <p key={line} className="mb-2">
            {line}
          </p>
        ))}
        <p className="whitespace-pre-wrap">{reply.text}</p>
        {reply.steps && (
          <ul className="mt-2 list-disc pl-5">
            {reply.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
        )}
        {reply.after && <p className="mt-2">{reply.after}</p>}
        {factsHere && <p className="mt-2 text-ink-2">{factsHere}</p>}
        {factsHere && promises.map((line) => <p key={line} className="text-ink-2">{line}</p>)}
        {reply.evidence && (
          <div className="mt-3">
            <p className="text-xs font-semibold text-ink-2">{reply.evidence.label}</p>
            {reply.evidence.quotes.map((item, i) => (
              <div key={i} className={i === 0 ? "mt-1" : "mt-2"}>
                <blockquote className={QUOTE_BLOCK}>{item.quote}</blockquote>
                {item.also && <blockquote className={`mt-1 ${QUOTE_BLOCK}`}>{item.also}</blockquote>}
                <ul className="mt-1 text-xs">
                  {item.sources.map((s) => (
                    <li key={s.id} className="flex items-baseline gap-2">
                      <span className="font-mono text-ink">{s.id}</span>
                      {articleLinks ? (
                        <a
                          href={`#${anchor}${s.id}`}
                          onClick={(click) => {
                            openArticle(`${anchor}${s.id}`);
                            // The visitor's own list says which sentence, and leads back (Step 129).
                            const quotes = [item.quote, ...(item.also ? [item.also] : [])];
                            if (anchor) showCited({ article: `${anchor}${s.id}`, quotes, from: click.currentTarget });
                          }}
                          className="inline-block py-1 text-accent underline underline-offset-2 hover:text-ink"
                        >
                          {s.title}
                        </a>
                      ) : (
                        <span className="py-1 text-ink-2">{s.title}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
        {reply.options && (
          <div className="mt-2 flex flex-col items-start gap-2">
            {reply.options.map((option) => (
              <button
                key={option.id}
                type="button"
                disabled={!canPick}
                onClick={() => onPick(option.title)}
                className={CHOICE_BUTTON}
              >
                {option.title}
              </button>
            ))}
          </div>
        )}
        {reply.offer && (
          <div className="mt-3">
            <p>{reply.offer.text}</p>
            {reply.offer.button && <PassButton label={reply.offer.button} onClick={onPass} />}
          </div>
        )}
        {reply.feedback && (
          <div
            role="group"
            aria-label={reply.feedback.question}
            className="mt-3 flex flex-wrap items-center gap-2"
          >
            <span className="text-sm font-medium">{reply.feedback.question}</span>
            {reply.feedback.given === null ? (
              <>
                <button
                  type="button"
                  aria-label={UI.yesLabel}
                  onClick={() => onFeedback("yes")}
                  className="rounded-full border border-line px-3 py-1 text-sm hover:bg-bg focus-visible:outline-2 focus-visible:outline-accent max-lg:min-h-11 max-lg:min-w-14"
                >
                  {UI.yes}
                </button>
                <button
                  type="button"
                  aria-label={UI.noLabel}
                  onClick={() => onFeedback("no")}
                  className="rounded-full border border-line px-3 py-1 text-sm hover:bg-bg focus-visible:outline-2 focus-visible:outline-accent max-lg:min-h-11 max-lg:min-w-14"
                >
                  {UI.no}
                </button>
              </>
            ) : (
              <span className="text-sm text-ink-2">
                {reply.feedback.given === "yes" ? UI.yes : UI.no}
              </span>
            )}
          </div>
        )}
        {reply.passButton && <PassButton label={reply.passButton} onClick={onPass} />}
        {source && <p className="mt-3 text-xs font-medium text-ink-2">{source}</p>}
        {reply.note && <HandledNote>{reply.note}</HandledNote>}
      </Bubble>
      {passedFirst && passed}
      {reply.followUp?.typed && <Bubble from="customer">{reply.followUp.typed}</Bubble>}
      {reply.followUp && (
        <Bubble from="bot">
          <p>{reply.followUp.text}</p>
          {!reply.passed && facts && <p className="mt-1 text-ink-2">{facts}</p>}
          {!reply.passed && facts && promises.map((line) => <p key={line} className="text-ink-2">{line}</p>)}
          <HandledNote>{reply.followUp.note}</HandledNote>
        </Bubble>
      )}
      {!passedFirst && passed}
    </>
  );
}
