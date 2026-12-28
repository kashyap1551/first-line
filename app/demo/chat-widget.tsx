"use client";

import Link from "next/link";
import { Fragment, useEffect, useId, useRef, useState } from "react";
import {
  CAP_REACHED,
  UI,
  canSend,
  charCount,
  historyToSend,
  questionsLeftText,
  replyFor,
} from "@/lib/chat-messages";
import {
  addEvent,
  capReached,
  eventFromResponse,
  passToTeam,
  questionsLeft,
  repliesAfter,
  setFeedback,
  yesToOffer,
  type ChatEvent,
} from "@/lib/chat-store";
import { CHAT, INBOX_TAKEN, URGENT, asksToDelete, DATA_NOTES } from "@/lib/chat-states";
import { followUpAfterHandover, isFromRecord, openHandover, openHandovers } from "@/lib/follow-up";
import { openerKind } from "@/lib/openers";
import { factsLine, handoverLead, officeLine, reference } from "@/lib/handover-info";
import { OWN } from "@/lib/own-copy";
import { chooseArticles } from "@/lib/own-request";
import { finishOwnEvent, ownFacts, ownReply } from "@/lib/own-voice";
import { followsUrgent } from "@/lib/team-inbox";
import { statusOf } from "@/lib/status-label";
import { useOwnArticles } from "../components/chat-source";
import { useHasOwn } from "../components/own-records";
import { useEvents, useStore } from "../components/use-events";
import { BotMessage, Bubble, HandledNote } from "./bot-message";

// The decisions and wording live in lib/ (tested). This file only draws them.

// crypto.randomUUID only exists on https and localhost.
/** A line that opens below the screen, such as a question before deleting, is brought into view. */
const intoView = (el: HTMLElement | null) => {
  el?.scrollIntoView({ block: "nearest" });
};

const newId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function ChatWidget({
  titles,
  priceNotes,
}: {
  titles: Record<string, string>;
  priceNotes: Record<string, string>;
}) {
  const events = useEvents();
  const store = useStore();
  // On /own the same chat is about the visitor's articles (Step 124); null in the demo.
  const own = useOwnArticles();
  // The demo's chat keeps its link to the demo's inbox, also in a tab with own articles (Step 128).
  const hasOwn = useHasOwn();
  const blocked = own !== null && own.length === 0;
  const [text, setText] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [cleared, setCleared] = useState(false);
  const [open, setOpen] = useState(true);
  /** Why the last question was not sent, if it wasn't (Step 120). */
  const [notice, setNotice] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  const [saving, setSaving] = useState(true);
  const logRef = useRef<HTMLDivElement>(null);
  const [justUrgent, setJustUrgent] = useState<string | null>(null);
  const inputId = useId();
  const counterId = useId();
  const bodyId = useId();

  const loaded = events !== null;
  const list: ChatEvent[] = events ?? [];
  const now = loaded ? new Date() : null;
  const carried = now ? store.carried(now) : 0;
  const left = now ? questionsLeft(list, now, carried) : null;
  const atCap = now ? capReached(list, now, carried) : false;
  const waiting = pending !== null;
  const sendable = loaded && !blocked && canSend(text, { capReached: atCap, waiting });

  // A typed yes adds messages to the last question, not a new one.
  const typedYes = list.at(-1)?.typedYes;

  // The end of the conversation, but never past the start of the newest question (Step 120, finding 11).
  // Only for an urgent answer that arrived now: resizing a loaded page would move it under the reader.
  const urgentOpen = list.some((e) => e.id === justUrgent && !e.done && !e.teamReply);
  const fromTeam = list.filter((e) => e.teamReply).length + list.filter((e) => e.takenBy).length;

  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    const end = log.scrollHeight - log.clientHeight;
    const newest = [...log.querySelectorAll<HTMLElement>("[data-turn]")].at(-1);
    const start = newest ? newest.getBoundingClientRect().top - log.getBoundingClientRect().top + log.scrollTop - 8 : end;
    log.scrollTop = typedYes ? end : Math.min(end, start);
    // The chat itself may be partly above the screen: bring the new question down to it.
    const above = typedYes || !newest ? 0 : newest.getBoundingClientRect().top;
    if (above < 0) window.scrollBy(0, above - 8);
    // What the team did (a reply, a ticket taken) adds to the chat too.
  }, [list.length, pending, typedYes, fromTeam]);

  /** After a click that adds a message, brings its end into view. The pressed button is gone, so the keyboard stays on that answer. */
  function showEndOf(id: string) {
    setTimeout(() => {
      const log = logRef.current;
      const turn = log?.querySelector<HTMLElement>(`[data-turn="${CSS.escape(id)}"]`);
      if (!log || !turn) return;
      // Focusable only while it holds the keyboard, so a click still lands on the conversation.
      turn.tabIndex = -1;
      turn.addEventListener("blur", () => turn.removeAttribute("tabindex"), { once: true });
      turn.focus({ preventScroll: true });
      const below = turn.getBoundingClientRect().bottom - log.getBoundingClientRect().bottom;
      if (below > 0) log.scrollTop += below + 8;
    });
  }

  useEffect(() => {
    const check = () => setSaving(store.canSave());
    check();
    return store.subscribe(check);
  }, [store]);

  // Still waiting after 8 seconds: say so.
  useEffect(() => {
    if (pending === null) return;
    const timer = setTimeout(() => setSlow(true), 8_000);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [pending]);

  // Leaving with something typed or unanswered asks first: it would be lost.
  const unsaved = text.trim() !== "" || waiting;
  useEffect(() => {
    if (!unsaved) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [unsaved]);

  const canPick = loaded && !blocked && !atCap && !waiting;

  /** Sends one question, with the last turns of the chat, and keeps what comes back. */
  /** A question that was not sent goes back into the box, with the reason. */
  function keep(question: string, why: string) {
    setText(question);
    setNotice(why);
    setPending(null);
  }

  async function submit(question: string, fromTitle: boolean) {
    if (!navigator.onLine) return keep(question, CHAT.offline);
    setNotice(null);
    setText("");
    setPending(question);
    const history = historyToSend(store.load(), titles, own ? ownReply : undefined);
    let body: unknown = null;
    const stop = new AbortController();
    // The server itself gives up after at most 30 s, so this long without a word means none is coming.
    const giveUp = setTimeout(() => stop.abort(), 45_000);
    try {
      const response = await fetch("/api/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          ...(fromTitle ? { from_title: true } : {}),
          ...(history.length > 0 ? { history } : {}),
          // Only the articles this question needs; none when code answers it.
          ...(own ? { own: chooseArticles(question, own, history, fromTitle) } : {}),
        }),
        signal: stop.signal,
      });
      if (response.status === 401) return keep(question, CHAT.accessEnded);
      if (response.status === 429) return keep(question, CHAT.tooMany);
      if (response.status === 403 && own) return keep(question, OWN.switchedOff);
      body = await response.json().catch(() => null);
    } catch {
      if (!navigator.onLine) return keep(question, CHAT.offline);
      body = null; // shown as "busy", and passed to the team
    } finally {
      clearTimeout(giveUp);
    }
    const received = eventFromResponse(newId(), new Date().toISOString(), question, body);
    const event = own ? finishOwnEvent(received, own) : received;
    store.save(addEvent(store.load(), event));
    if (event.urgent && event.safety_steps) setJustUrgent(event.id);
    setPending(null);
  }

  async function send() {
    if (!sendable) return;
    const question = text.trim();
    // A message that only asks after an open handover is answered from the record (Step 120).
    const followed = followUpAfterHandover(store.load(), question, new Date(), newId(), { own: own !== null });
    if (followed) {
      setText("");
      setNotice(null);
      store.save(followed);
      return;
    }
    // A yes to an offer to pass it on stays in the browser: nothing is sent or counted.
    const accepted = yesToOffer(store.load(), question);
    if (accepted) {
      setText("");
      store.save(accepted);
      return;
    }
    await submit(question, false);
  }

  return (
    <section
      aria-label={own ? OWN.chatHeader : UI.header}
      className="flex flex-col overflow-hidden rounded-card border border-line bg-bg shadow-sm lg:max-h-[calc(100vh-3rem)] dark:shadow-none"
    >
      <header className="flex items-start justify-between gap-3 border-b border-line bg-surface px-4 py-3">
        <div className="min-w-0 wrap-anywhere">
          <h2 className="font-semibold text-ink">{own ? OWN.chatHeader : UI.header}</h2>
          <p className="text-xs text-ink-2">{own ? OWN.chatNotice : UI.notice}</p>
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((o) => !o)}
          className="shrink-0 rounded px-2 py-1 text-xs text-ink-2 underline underline-offset-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          {open ? "Minimise" : "Open chat"}
        </button>
      </header>

      <div id={bodyId} hidden={!open} className="flex min-h-0 flex-1 flex-col">
        <div
          ref={logRef}
          role="log"
          aria-label="Conversation"
          aria-live="polite"
          // Reachable with Tab, so a keyboard user can scroll a long conversation (Step 42b).
          tabIndex={0}
          // On a phone the chat grows while an urgent matter is open, so its steps are not cut off.
          className={`flex min-h-48 flex-1 flex-col gap-3 overflow-y-auto p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent max-lg:flex-none ${urgentOpen ? "max-lg:h-[65vh]" : "max-lg:h-[45vh]"}`}
        >
          {!loaded && <p className="sr-only">{UI.loading}</p>}
          {/* Drawn by the server too, so a first visit has its words at once and nothing moves (Step 120). */}
          {list.length === 0 && !waiting && (
            <div className="text-sm text-ink-2">
              {cleared && <p className="mb-2 font-medium">{DATA_NOTES.cleared}</p>}
              <p>
                {own === null ? <>Ask anything about Tallyfox, for example &quot;Can I pay with PayPal?&quot;</> : blocked ? OWN.chatBlocked : OWN.chatHint}
              </p>
              <p className="mt-1">{CHAT.humanHint}</p>
            </div>
          )}
          {list.map((event, index) => {
            const waitsOnTeam =
              (event.outcome === "declined" || event.outcome === "clarify") &&
              openHandover(list.slice(0, index), new Date(event.at)) !== null;
            const handedOver = event.outcome === "handover";
            // More on an urgent matter already passed on: say again what can and can't be done.
            const moreOfUrgent =
              handedOver &&
              (followsUrgent(list.slice(0, index + 1), event.id) ||
                (event.urgent === true && list.slice(0, index).some((e) => e.urgent && !e.done)));
            const aboutUrgent = isFromRecord(event.message ?? "") && event.message?.includes("marked urgent");
            const stepsStand =
              ((moreOfUrgent && !event.safety_steps) || aboutUrgent) &&
              list.slice(0, index).some((e) => e.urgent && e.safety_steps && !e.done);
            return (
              <Fragment key={event.id}>
              <div data-turn={event.id} className="flex flex-col gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
                <Bubble from="customer">{event.question}</Bubble>
                <BotMessage
                  reply={own ? ownReply(replyFor(event, titles, priceNotes)) : replyFor(event, titles, priceNotes)}
                  status={statusOf(event)}
                  lead={
                    handedOver
                      ? (handoverLead(event) ?? (followsUrgent(list.slice(0, index + 1), event.id) ? CHAT.withUrgent : null))
                      : waitsOnTeam
                        ? CHAT.teamHasEarlier
                        : aboutUrgent
                          ? `${URGENT.nothingMore} ${(own ? null : officeLine(event.at)) ?? ""}`.trim()
                          : isFromRecord(event.message ?? "") && openerKind(event.question) === "frustration"
                            ? CHAT.sorry
                            : null
                  }
                  urgentNow={(handedOver && !event.teamReply
                    ? [
                        moreOfUrgent ? URGENT.nothingMore : null,
                        !own && (event.urgent || moreOfUrgent) ? officeLine(event.at) : null,
                        event.safety_steps ? URGENT.resetWarning : null,
                        stepsStand ? URGENT.stepsStand : null,
                      ]
                    : [stepsStand ? URGENT.stepsStand : null]
                  ).filter((line) => line !== null)}
                  facts={
                    !handedOver
                      ? null
                      : event.teamReply
                        ? `Reference ${reference(event.id)}.`
                        : own
                          ? ownFacts(event)
                          : factsLine(event)
                  }
                  promises={
                    handedOver && !event.teamReply
                      ? [
                          asksToDelete(event.question) ? (own ? OWN.removeYourself : DATA_NOTES.removeYourself) : null,
                          CHAT.replyComesHere,
                          own ? OWN.stays : URGENT.stays,
                        ].filter((line) => line !== null)
                      : []
                  }
                  anchor={own ? "own-" : undefined}
                  canPick={canPick}
                  onPick={(title) => void submit(title, true)}
                  onFeedback={(fb) => {
                    store.save(setFeedback(store.load(), event.id, fb));
                    showEndOf(event.id);
                  }}
                  onPass={() => {
                    store.save(passToTeam(store.load(), event.id));
                    showEndOf(event.id);
                  }}
                />
              </div>
              {/* What the team wrote back, at the time it was written (Step 122). */}
              {repliesAfter(list, index).map((ticket) => (
                <div
                  key={`reply-${ticket.id}`}
                  data-turn={`reply-${ticket.id}`}
                  className="max-w-[92%] self-start rounded-card border border-accent bg-surface px-4 py-3"
                >
                  <p className="text-xs font-semibold text-accent">
                    {own ? OWN.teamName : CHAT.teamName} · {reference(ticket.id)}
                  </p>
                  <p className="whitespace-pre-wrap text-sm text-ink wrap-anywhere">{ticket.teamReply!.text}</p>
                </div>
              ))}
              </Fragment>
            );
          })}
          {/* Said at the end of the chat, where the customer is looking. */}
          {openHandovers(list, new Date())
            .filter((ticket) => ticket.takenBy)
            .map((ticket) => (
              <div key={`taken-${ticket.id}`} data-turn={`taken-${ticket.id}`} className="text-xs text-ink-2">
                <p className="font-semibold">{reference(ticket.id)}</p>
                <p>{INBOX_TAKEN.customer}</p>
              </div>
            ))}
          {pending !== null && (
            <div data-turn="pending" className="flex flex-col gap-3">
              <Bubble from="customer">{pending}</Bubble>
              <p role="status" className="self-start text-sm text-ink-2 italic">
                {UI.waiting}
              </p>
              {slow && (
                <p role="status" className="self-start text-sm text-ink-2">
                  {CHAT.slow}
                </p>
              )}
            </div>
          )}
        </div>

        <form
          className="border-t border-line bg-surface p-3"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          {atCap && (
            <div role="status" className="mb-2 rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink">
              <p>{CAP_REACHED.text}</p>
              <HandledNote>{CAP_REACHED.note}</HandledNote>
            </div>
          )}
          {!saving && (
            <p role="status" className="mb-2 text-xs text-ink-2">
              {CHAT.notSaved}
            </p>
          )}
          {(notice || text.length > 500) && (
            <p role="status" className="mb-2 rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink">
              {text.length > 500 ? CHAT.tooLong : notice}
            </p>
          )}
          <label htmlFor={inputId} className="sr-only">
            {UI.inputLabel}
          </label>
          <textarea
            id={inputId}
            value={text}
            rows={3}
            disabled={!loaded || atCap || blocked}
            placeholder={own ? (blocked ? OWN.chatBlocked : OWN.chatPlaceholder) : UI.placeholder}
            aria-describedby={counterId}
            onChange={(e) => {
              setText(e.target.value);
              if (e.target.value === "") setNotice(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send();
              }
            }}
            className="w-full resize-none rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-accent focus:outline-2 focus:outline-accent disabled:opacity-60"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p id={counterId} className="text-xs text-ink-2">
              <span className={text.length > 500 ? "font-semibold text-danger" : ""}>
                {charCount(text)}
              </span>
              {left !== null && <> · {questionsLeftText(left)}</>}
            </p>
            <button
              type="submit"
              disabled={!sendable}
              className="rounded-lg bg-accent px-4 py-1.5 max-lg:min-h-11 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:bg-line"
            >
              {UI.send}
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-2">
            {confirmingClear ? (
              <span ref={intoView} role="group" aria-label={UI.clear} className="flex scroll-mb-4 items-center gap-2">
                <span>
                  {own ? OWN.clearTakes : DATA_NOTES.clearTakes} {UI.confirmClear}
                </span>
                <button
                  type="button"
                  aria-label="Yes, clear this chat"
                  onClick={() => {
                    store.clearAll();
                    setConfirmingClear(false);
                    setCleared(true);
                  }}
                  className="py-1 underline underline-offset-2 hover:text-ink"
                >
                  {UI.yes}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingClear(false)}
                  className="py-1 underline underline-offset-2 hover:text-ink"
                >
                  Cancel
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingClear(true)}
                className="py-1 underline underline-offset-2 hover:text-ink"
              >
                {UI.clear}
              </button>
            )}
            {/* Below the box, not inside the conversation, so Shift+Tab from the box still reaches the conversation. */}
            {own && list.some((e) => e.outcome === "answered") && (
              <a href="#bill" className="inline-block py-1 text-accent underline underline-offset-2 hover:text-ink">
                {OWN.billLink}
              </a>
            )}
            {list.some((e) => e.outcome === "handover") && (
              <Link href={own ? "#team" : hasOwn ? "/team?of=demo" : "/team"} className="inline-block py-1 text-accent underline underline-offset-2 hover:text-ink">
                {CHAT.teamLink}
              </Link>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
