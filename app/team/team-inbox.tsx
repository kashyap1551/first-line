"use client";

import { useEffect, useId, useState } from "react";
import { addReply, AGENTS, markDone, quoteTexts, REPLY_MAX, setTakenBy, untaken, type ChatEvent } from "@/lib/chat-store";
import { INBOX_REPLY, INBOX_TAKEN } from "@/lib/chat-states";
import { replyFor } from "@/lib/chat-messages";
import { aboutLine, factsLine } from "@/lib/handover-info";
import { OWN } from "@/lib/own-copy";
import { ownFacts, ownReply } from "@/lib/own-voice";
import { chatAround, followsUrgent, INBOX, inbox, teamReason, teamReasonHint, waitingText } from "@/lib/team-inbox";
import { StatusDot } from "../components/status";
import { useOwnArticles } from "../components/chat-source";
import { formatTime, useEvents, useStore } from "../components/use-events";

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
  const own = useOwnArticles();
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
              <span>{turn.answer ?? (own ? ownReply(replyFor(turn, {})) : replyFor(turn, {})).text}</span>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Which of the team has the ticket, so that two people don't answer it. */
function TakenBy({ value, onTake }: { value: string; onTake: (name: string | null) => void }) {
  const id = useId();
  return (
    <p className="mt-3 flex flex-wrap items-center gap-2 text-xs">
      <label htmlFor={id} className="font-medium text-ink-2">
        {INBOX_TAKEN.label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onTake(e.target.value || null)}
        aria-describedby={`${id}-hint`}
        className="rounded-lg border border-line bg-bg px-2 py-1.5 max-lg:min-h-11 text-sm text-ink focus-visible:outline-2 focus-visible:outline-accent"
      >
        <option value="">{INBOX_TAKEN.nobody}</option>
        {AGENTS.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
      <span id={`${id}-hint`} className="text-ink-2">
        {INBOX_TAKEN.hint}
      </span>
    </p>
  );
}

/** Writes one reply to the customer. It stays in this browser. */
function ReplyForm({ onReply }: { onReply: (text: string) => void }) {
  const [text, setText] = useState("");
  const id = useId();
  return (
    <form
      className="mt-3"
      onSubmit={(e) => {
        e.preventDefault();
        onReply(text);
      }}
    >
      <label htmlFor={id} className="text-xs font-medium text-ink-2">
        {INBOX_REPLY.label}
      </label>
      <textarea
        id={id}
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={REPLY_MAX}
        rows={2}
        aria-describedby={`${id}-hint`}
        className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-accent"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={`${id}-hint`} className="text-xs text-ink-2">
          {INBOX_REPLY.hint}
        </p>
        <button
          type="submit"
          disabled={!text.trim()}
          className="rounded-lg border border-accent px-3 py-1.5 max-lg:min-h-11 text-sm font-semibold text-accent hover:bg-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:border-line disabled:text-ink-2"
        >
          {INBOX_REPLY.send}
        </button>
      </div>
    </form>
  );
}

export function Card({
  event,
  events,
  now,
  onDone,
  onReply,
  onTake,
}: {
  event: ChatEvent;
  events: ChatEvent[];
  now: Date;
  /** What "Mark done" does: by default it changes the stored record. */
  onDone?: () => void;
  /** Keeps a reply to the customer. Without it there is no reply box (the guided try). */
  onReply?: (text: string) => void;
  /** Gives the ticket to one of the team. Without it there is no choice (the guided try). */
  onTake?: (name: string | null) => void;
}) {
  const store = useStore();
  const own = useOwnArticles();
  const done = onDone ?? (() => store.save(markDone(store.load(), event.id)));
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
          {event.reason && teamReasonHint(event.reason) && (
            <p className="w-full text-xs text-ink-2">{teamReasonHint(event.reason)}</p>
          )}
        </div>
        <p className="text-xs text-ink-2">
          <span className="font-medium">{waitingText(event.at, now)}</span> ·{" "}
          <time dateTime={event.at}>{formatTime(event.at)}</time>
        </p>
      </div>
      <p className="mt-1 text-xs text-ink-2">
        {about && <span className="font-semibold text-ink">{about}</span>}
        {about && " · "}
        <span>{own ? ownFacts(event) : factsLine(event)}</span>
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
      {onTake && !event.done && <TakenBy value={event.takenBy ?? ""} onTake={onTake} />}
      {event.teamReply ? (
        <div className="mt-3 rounded-lg border border-accent p-3 text-sm">
          <p className="text-xs font-medium text-ink-2">
            Your reply · <time dateTime={event.teamReply.at}>{formatTime(event.teamReply.at)}</time>
          </p>
          <p className="whitespace-pre-wrap text-ink wrap-anywhere">{event.teamReply.text}</p>
        </div>
      ) : (
        onReply && !event.done && <ReplyForm onReply={onReply} />
      )}
      <div className="mt-3">
        {event.done ? (
          <p className="text-sm text-accent">Done</p>
        ) : (
          <button
            type="button"
            onClick={done}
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
  const store = useStore();
  const own = useOwnArticles();
  const [show, setShow] = useState<"open" | "done">("open");
  const now = useNow();

  if (events === null) return <p className="text-sm text-ink-2">Loading…</p>;

  const { open, done } = inbox(events);
  if (open.length + done.length === 0) {
    return <p className="rounded-card border border-dashed border-line bg-surface p-6 text-ink-2">{own ? OWN.teamEmpty : INBOX.empty}</p>;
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
      {show === "open" && open.length > 0 && (
        <p role="status" className="mb-3 text-sm text-ink-2">
          {INBOX_TAKEN.count(untaken(events))}
        </p>
      )}
      {shown.length === 0 ? (
        <p className="text-sm text-ink-2">
          {show === "open" ? "No open handovers." : "Nothing marked done yet."}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((event) => (
            <Card
              key={event.id}
              event={event}
              events={events}
              now={now}
              onReply={(text) => store.save(addReply(store.load(), event.id, text, new Date().toISOString()))}
              onTake={(name) => store.save(setTakenBy(store.load(), event.id, name))}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
