"use client";

import { useEffect, useState } from "react";
import { markDone, quoteTexts, type ChatEvent } from "@/lib/chat-store";
import { replyFor } from "@/lib/chat-messages";
import { aboutLine, factsLine } from "@/lib/handover-info";
import { chatAround, followsUrgent, INBOX, inbox, teamReason, waitingText } from "@/lib/team-inbox";
import { StatusDot } from "../components/status";
import { formatTime, store, useEvents } from "../components/use-events";

// The decisions and wording live in lib/ (tested). This file only draws them.

/** The time now, refreshed every 30 s so an inbox left open keeps counting. */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** Other messages of the same chat: what the customer wrote and, shortened to its first words, the reply. */
function Turns({ label, turns }: { label: string; turns: ChatEvent[] }) {
  if (turns.length === 0) return null;
  return (
    <div className="mt-3 border-l-2 border-line pl-3 text-sm">
      <p className="text-xs font-medium text-ink-2">{label}</p>
      {/* Not a list of its own: each card is one item of the inbox's list. */}
      <div className="mt-1 flex flex-col gap-2">
        {turns.map((turn) => (
          <div key={turn.id}>
            <p className="whitespace-pre-wrap text-ink">
              <span className="text-ink-2">Customer: </span>
              {turn.question}
            </p>
            <p className="text-ink-2">
              <span>FirstLine: </span>
              <span>{turn.answer ?? replyFor(turn, {}).text}</span>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Card({
  event,
  events,
  now,
  onDone = () => store.save(markDone(store.load(), event.id)),
}: {
  event: ChatEvent;
  events: ChatEvent[];
  now: Date;
  /** What "Mark done" does: by default it changes the stored record. */
  onDone?: () => void;
}) {
  const about = aboutLine(event);
  const followUp = followsUrgent(events, event.id);
  const around = chatAround(events, event.id);
  // A later handover has its own card, so it isn't repeated under this one.
  const after = around.after.filter((e) => e.outcome !== "handover");
  const saidNo = event.reason === "customer_said_no";
  const summary = event.summary?.trim();
  return (
    <li className="rounded-card border border-line bg-surface p-4 shadow-sm dark:shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {(event.urgent || followUp) && (
            <span className="rounded-full bg-danger px-2 py-0.5 text-xs font-semibold text-bg">
              {INBOX.urgent}
            </span>
          )}
          <p className="inline-flex items-center gap-2 text-sm font-medium text-ink">
            <StatusDot kind="handover" />
            {event.reason ? teamReason(event.reason) : "Handed over"}
          </p>
        </div>
        <p className="text-xs text-ink-2">
          <span className="font-medium">{waitingText(event.at, now)}</span> ·{" "}
          <time dateTime={event.at}>{formatTime(event.at)}</time>
        </p>
      </div>
      <p className="mt-1 text-xs text-ink-2">
        {about && <span className="font-semibold text-ink">{about}</span>}
        {about && " · "}
        <span>{factsLine(event)}</span>
      </p>
      {followUp && <p className="mt-1 text-xs font-semibold text-danger">Follows an urgent message</p>}
      <Turns label="Earlier in this chat" turns={around.before} />
      <p className="mt-3 text-xs font-medium text-ink-2">
        Customer&apos;s question
      </p>
      <p className="whitespace-pre-wrap text-ink wrap-anywhere">{event.question}</p>
      {summary && summary !== event.question.trim() && (
        <>
          <p className="mt-3 text-xs font-medium text-ink-2">
            Summary
          </p>
          <p className="text-sm text-ink-2">{summary}</p>
        </>
      )}
      {saidNo && event.answer !== undefined && (
        <div className="mt-3 rounded-lg bg-bg p-3 text-sm">
          <p className="text-xs font-medium text-ink-2">
            FirstLine&apos;s answer (the customer clicked No)
          </p>
          <p className="text-ink">{event.answer}</p>
          {quoteTexts(event).map((quote, i) => (
            <blockquote key={i} className="mt-2 border-l-2 border-accent py-0.5 pl-3 text-ink-2">
              {quote}
            </blockquote>
          ))}
        </div>
      )}
      <Turns label="Written after this" turns={after} />
      <div className="mt-3">
        {event.done ? (
          <p className="text-sm text-accent">Done</p>
        ) : (
          <button
            type="button"
            onClick={onDone}
            className="rounded-lg bg-accent px-3 py-1.5 max-lg:min-h-11 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Mark done
          </button>
        )}
      </div>
    </li>
  );
}

export function TeamInbox() {
  const events = useEvents();
  const [show, setShow] = useState<"open" | "done">("open");
  const now = useNow();

  if (events === null) return <p className="text-sm text-ink-2">Loading…</p>;

  const { open, done } = inbox(events);
  if (open.length + done.length === 0) {
    return <p className="rounded-card border border-dashed border-line bg-surface p-6 text-ink-2">{INBOX.empty}</p>;
  }
  const shown = show === "open" ? open : done;

  return (
    <div>
      <div role="group" aria-label="Show handovers" className="mb-4 flex gap-2">
        {(
          [
            ["open", `Open (${open.length})`],
            ["done", `Done (${done.length})`],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={show === value}
            onClick={() => setShow(value)}
            className={`rounded-full border px-4 py-1.5 max-lg:min-h-11 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              show === value
                ? "border-accent bg-accent text-on-accent"
                : "border-line bg-surface text-ink-2 hover:bg-bg"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="text-sm text-ink-2">
          {show === "open" ? "No open handovers." : "Nothing marked done yet."}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((event) => (
            <Card key={event.id} event={event} events={events} now={now} />
          ))}
        </ul>
      )}
    </div>
  );
}
