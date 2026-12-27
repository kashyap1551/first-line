"use client";

import { useEffect, useRef, useState } from "react";
import {
  BILLING,
  DEFAULT_PRICE_CENTS,
  billingSummary,
  confirmedFormula,
  formatEuro,
  marketFormula,
  unverifiedLine,
} from "@/lib/billing";
import { replyFor, UI } from "@/lib/chat-messages";
import { addEvent, eventFromResponse, markDone, passToTeam, setFeedback, type ChatEvent } from "@/lib/chat-store";
import { offered, type GuidedStep } from "@/lib/guided-try-order";
import { factsLine, handoverLead } from "@/lib/handover-info";
import { statusOf } from "@/lib/status-label";
import { inbox } from "@/lib/team-inbox";
import { TRY } from "@/lib/try-copy";
import { BotMessage, Bubble } from "../demo/bot-message";
import { UnverifiedNote } from "../team/billing/billing-view";
import { Card } from "../team/team-inbox";

// The guided try (Step 121). The record lives in this page only: nothing is sent or stored,
// and it is gone when the page is left. The decisions are the real chat's own (lib/).

const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const PANEL = "rounded-card border border-line bg-surface p-4 shadow-sm dark:shadow-none";
const JUMP =
  "inline-flex min-h-11 items-center rounded-full border border-accent px-3 text-sm font-medium text-accent hover:bg-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const TARGET = "scroll-mt-4 rounded-card focus:outline-2 focus:outline-offset-4 focus:outline-accent";
const BACK = "mt-2 inline-block py-2 text-sm text-accent underline underline-offset-2 hover:text-ink";
const QUESTION =
  "min-h-11 rounded-full border border-line bg-surface px-4 py-2 text-left text-sm hover:border-accent focus-visible:outline-2 focus-visible:outline-accent";

export function GuidedTry({
  steps,
  titles,
  priceNotes,
}: {
  steps: GuidedStep[];
  titles: Record<string, string>;
  priceNotes: Record<string, string>;
}) {
  const [events, setEvents] = useState<ChatEvent[]>([]);
  /** The pressed questions, in order: the nth belongs to the nth record. */
  const [asked, setAsked] = useState<string[]>([]);
  const [show, setShow] = useState<"open" | "done">("open");
  const logRef = useRef<HTMLDivElement>(null);
  const choicesRef = useRef<HTMLDivElement>(null);
  const now = new Date();

  const left = offered(steps, asked);
  const tickets = inbox(events);
  const shown = show === "open" ? tickets.open : tickets.done;
  const bill = billingSummary(events, now, DEFAULT_PRICE_CENTS);

  // Where there is room for two columns (lg, measured in the visitor's own text size), the chat
  // has its own height, so it scrolls inside and the questions stay put. Otherwise it grows like
  // any chat, the questions follow the last reply, and the page goes to the new question. The
  // keyboard goes to the new reply on both: left on a question, one more press of Enter would send
  // one nobody chose.
  useEffect(() => {
    const log = logRef.current;
    const newest = log && [...log.querySelectorAll<HTMLElement>("[data-turn]")].at(-1);
    if (!log || !newest) return;
    newest.focus({ preventScroll: true });
    // The chat has its own scrolling box only in the two-column layout.
    if (getComputedStyle(log).overflowY === "auto") {
      const start = newest.getBoundingClientRect().top - log.getBoundingClientRect().top + log.scrollTop - 8;
      log.scrollTop = Math.min(log.scrollHeight - log.clientHeight, start);
    } else {
      newest.scrollIntoView({ block: "start" });
    }
  }, [asked.length]);

  function choose(step: GuidedStep) {
    setEvents(addEvent(events, eventFromResponse(newId(), new Date().toISOString(), step.question, step.body)));
    setAsked([...asked, step.id]);
  }

  /** Yes, No and pass take their own button away: the keyboard stays on that answer. */
  function change(next: ChatEvent[], id: string) {
    setEvents(next);
    setTimeout(() => logRef.current?.querySelector<HTMLElement>(`[data-turn="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }));
  }

  function startAgain() {
    setEvents([]);
    setAsked([]);
    setShow("open");
  }

  return (
    <div className="@container">
    <div className="grid grid-cols-1 gap-6 @min-[60rem]:grid-cols-[minmax(0,1fr)_minmax(0,420px)] @min-[60rem]:items-start">
      <section aria-label={UI.header} className="min-w-0 rounded-card border border-line bg-bg shadow-sm @min-[60rem]:sticky @min-[60rem]:top-4 @min-[60rem]:max-h-[calc(100vh-2rem)] @min-[60rem]:overflow-y-auto dark:shadow-none">
        <header className="rounded-t-card border-b border-line bg-surface px-4 py-3">
          <h2 className="font-semibold text-ink">{UI.header}</h2>
        </header>
        <div
          ref={logRef}
          role="log"
          aria-label="Conversation"
          aria-live="polite"
          tabIndex={0}
          className="flex min-h-40 flex-col gap-3 p-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent @min-[60rem]:h-[60vh] @min-[60rem]:min-h-56 @min-[60rem]:overflow-y-auto"
        >
          {events.length === 0 && <p className="text-sm text-ink-2">{TRY.start}</p>}
          {events.map((event, i) => {
            const step = steps.find((s) => s.id === asked[i]);
            const handedOver = event.outcome === "handover";
            return (
              <div key={event.id} data-turn={event.id} tabIndex={-1} className="flex scroll-mt-2 flex-col gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
                <Bubble from="customer">{event.question}</Bubble>
                <BotMessage
                  reply={replyFor(event, titles, priceNotes)}
                  status={statusOf(event)}
                  lead={handedOver ? handoverLead(event) : null}
                  facts={handedOver ? factsLine(event) : null}
                  source={step && [step.source, step.note].filter(Boolean).join(" ")}
                  articleLinks={false}
                  canPick={false}
                  onPick={() => {}}
                  onFeedback={(feedback) => change(setFeedback(events, event.id, feedback), event.id)}
                  onPass={() => change(passToTeam(events, event.id), event.id)}
                />
              </div>
            );
          })}
        </div>

        <div className="rounded-b-card border-t border-line bg-surface p-3">
          <div className="mb-2 flex min-h-11 flex-wrap items-center justify-between gap-x-4 text-xs text-ink-2">
          <p className="flex flex-wrap gap-2">
            <a href="#try-inbox" className={JUMP}>
              {`${TRY.inbox}: ${tickets.open.length} open`}
            </a>
            <a href="#try-bill" className={JUMP}>
              {`${TRY.bill}: ${formatEuro(bill.firstLineBillCents)}`}
            </a>
          </p>
            {asked.length > 0 && (
              <button type="button" onClick={startAgain} className="min-h-11 px-1 text-sm underline underline-offset-2 hover:text-ink">
                {TRY.again}
              </button>
            )}
          </div>
          {left.length > 0 && <p className="px-1 text-xs font-medium text-ink-2">{TRY.left(left.length)}</p>}
          <div ref={choicesRef} id="try-choices" tabIndex={-1} role="group" aria-label={TRY.choose} className="flex flex-wrap gap-2 p-1 @min-[60rem]:max-h-36 @min-[60rem]:overflow-y-auto">
            {left.map((step) => (
              <button key={step.id} type="button" onClick={() => choose(step)} className={QUESTION}>
                {step.question}
              </button>
            ))}
          </div>
          {left.length === 0 && <p className="text-sm text-ink-2">{TRY.allAsked}</p>}
        </div>
      </section>

      <div className="flex min-w-0 flex-col gap-6">
        <section id="try-inbox" tabIndex={-1} aria-labelledby="try-inbox-heading" className={TARGET}>
          <h2 id="try-inbox-heading" className="mb-2 text-lg font-semibold">
            {TRY.inbox}
          </h2>
          {tickets.open.length + tickets.done.length === 0 ? (
            <p className="rounded-card border border-dashed border-line bg-surface p-4 text-sm text-ink-2">{TRY.inboxEmpty}</p>
          ) : (
            <>
              <div role="group" aria-label="Show handovers" className="mb-3 flex gap-2">
                {(
                  [
                    ["open", `Open (${tickets.open.length})`],
                    ["done", `Done (${tickets.done.length})`],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={show === value}
                    onClick={() => setShow(value)}
                    className={`min-h-11 rounded-full border px-4 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      show === value ? "border-accent bg-accent text-on-accent" : "border-line bg-surface text-ink-2 hover:bg-bg"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <ul className="flex flex-col gap-3">
                {shown.map((event) => (
                  <Card key={event.id} event={event} events={events} now={now} onDone={() => setEvents(markDone(events, event.id))} />
                ))}
              </ul>
            </>
          )}
          <a href="#try-choices" className={BACK}>
            {TRY.toChoices}
          </a>
        </section>

        <section id="try-bill" tabIndex={-1} aria-labelledby="try-bill-heading" className={TARGET}>
          <h2 id="try-bill-heading" className="mb-2 text-lg font-semibold">
            {TRY.bill}
          </h2>
          <div className={`${PANEL} border-accent`}>
            <p className="text-sm text-ink-2">{BILLING.confirmedOnly}</p>
            <p className="mt-1 font-mono text-3xl font-semibold">{formatEuro(bill.firstLineBillCents)}</p>
            <p className="mt-1 font-mono text-xs text-ink-2">{confirmedFormula(bill, DEFAULT_PRICE_CENTS)}</p>
            <p className="mt-2 text-xs text-ink-2">{`${BILLING.priceHint}. ${TRY.billRule}`}</p>
          </div>
          <div className={`${PANEL} mt-3`}>
            <p className="text-sm text-ink-2">
              {BILLING.silenceCounts}
              <span className="block text-xs">{BILLING.silenceCountsHint}</span>
            </p>
            <p className="mt-1 font-mono text-3xl font-semibold">{formatEuro(bill.marketBillCents)}</p>
            <p className="mt-1 font-mono text-xs text-ink-2">{marketFormula(bill, DEFAULT_PRICE_CENTS)}</p>
            {bill.unconfirmed > 0 ? (
              <UnverifiedNote>{unverifiedLine(bill)}</UnverifiedNote>
            ) : (
              <p className="mt-2 text-sm text-ink-2">{TRY.difference}</p>
            )}
          </div>
          <a href="#try-choices" className={BACK}>
            {TRY.toChoices}
          </a>
        </section>
      </div>
    </div>
    </div>
  );
}
