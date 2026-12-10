"use client";

import { useEffect, useState } from "react";
import { markDone, quoteTexts, type ChatEvent } from "@/lib/chat-store";
import { INBOX, inbox, teamReason, waitingText } from "@/lib/team-inbox";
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

function Card({ event, now }: { event: ChatEvent; now: Date }) {
  const saidNo = event.reason === "customer_said_no";
  const summary = event.summary?.trim();
  return (
    <li className="rounded-card border border-line bg-surface p-4 shadow-sm dark:shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {event.urgent && (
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
      <p className="mt-3 text-xs font-medium text-ink-2">
        Customer&apos;s question
      </p>
      <p className="whitespace-pre-wrap text-ink">{event.question}</p>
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
      <div className="mt-3">
        {event.done ? (
          <p className="text-sm text-accent">Done</p>
        ) : (
          <button
            type="button"
            onClick={() => store.save(markDone(store.load(), event.id))}
            className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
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
            className={`rounded-full border px-4 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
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
            <Card key={event.id} event={event} now={now} />
          ))}
        </ul>
      )}
    </div>
  );
}
