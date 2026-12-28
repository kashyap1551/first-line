"use client";

import { useId, useState } from "react";
import {
  BILLING,
  DEFAULT_PRICE_CENTS,
  billedChats,
  billingSummary,
  confirmedFormula,
  formatEuro,
  marketFormula,
  formatPercent,
  handedOverChats,
  monthName,
  parseEuroToCents,
  unverifiedLine,
} from "@/lib/billing";
import { quoteTexts, type ChatEvent, type Reason } from "@/lib/chat-store";
import { BILL } from "@/lib/chat-states";
import { reference } from "@/lib/handover-info";
import { WAITING } from "@/lib/status-label";
import { OWN } from "@/lib/own-copy";
import { monthlyCost } from "@/lib/own-cost";
import Link from "next/link";
import { teamReason } from "@/lib/team-inbox";
import { Status } from "../../components/status";
import { useOwnArticles } from "../../components/chat-source";
import { formatTime, useEvents } from "../../components/use-events";

// The numbers and wording live in lib/ (tested). This file only draws them.

type Rule = "confirmed" | "market";

function Tile({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-card border border-line bg-surface p-4 shadow-sm dark:shadow-none">
      <p className="text-sm text-ink-2">{label}</p>
      <p className="mt-1 font-mono text-2xl font-semibold text-ink">{value}</p>
      {children}
    </div>
  );
}

/** One chat in a list under the bill, with the answer and its quotes when there was one. */
function Chat({ chat, children }: { chat: ChatEvent; children: React.ReactNode }) {
  return (
    <li className="rounded-card border border-line bg-surface p-4 text-sm shadow-sm wrap-anywhere dark:shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {children}
        {/* The customer's own reference, so a complaint can be matched to its line (Step 122). */}
        <p className="text-xs text-ink-2">
          {reference(chat.id)} · <time dateTime={chat.at}>{formatTime(chat.at)}</time>
        </p>
      </div>
      <p className="mt-1 font-medium text-ink">{chat.question}</p>
      {chat.answer !== undefined && <p className="mt-1 text-ink-2">{chat.answer}</p>}
      {quoteTexts(chat).map((quote, i) => (
        <blockquote key={i} className="mt-2 border-l-2 border-accent py-0.5 pl-3 text-ink-2">
          {quote}
        </blockquote>
      ))}
    </li>
  );
}

/** On a visitor's own bill: their two numbers, the price above, and what that comes to (Step 131). */
function MonthCost({ priceCents }: { priceCents: number }) {
  const [questions, setQuestions] = useState("500");
  const [share, setShare] = useState("50");
  const questionsId = useId();
  const shareId = useId();
  const cost = monthlyCost(questions, share, priceCents);
  const field = (id: string, label: string, value: string, set: (value: string) => void) => (
    <div>
      <label htmlFor={id} className="block text-sm">
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        value={value}
        onChange={(e) => set(e.target.value)}
        className="mt-1 w-32 max-lg:min-h-11 rounded-lg border border-line bg-surface px-3 py-1.5 font-mono text-ink focus:border-accent focus:outline-2 focus:outline-accent"
      />
    </div>
  );
  return (
    <fieldset className="rounded-card border border-line bg-surface p-4">
      <legend className="px-1 text-sm font-medium">{OWN.costTitle}</legend>
      <div className="flex flex-wrap gap-4">
        {field(questionsId, OWN.costQuestions, questions, setQuestions)}
        {field(shareId, OWN.costShare, share, setShare)}
      </div>
      <p role="status" className={`mt-3 font-mono ${cost ? "text-xl font-semibold text-ink" : "text-sm text-danger"}`}>
        {cost ? OWN.costResult(cost.solved, formatEuro(priceCents), formatEuro(cost.cents)) : OWN.costBad}
      </p>
      <p className="mt-1 text-xs text-ink-2">{OWN.costNote}</p>
    </fieldset>
  );
}

/** The line about chats nobody confirmed, also shown in the guided try (Step 121). */
export function UnverifiedNote({ children }: { children: React.ReactNode }) {
  return <p className="mt-2 text-sm text-unverified">{children}</p>;
}

/** `askOnOwn`: the visitor's bill on its own page, where the chat is elsewhere (Step 128). */
export function BillingView({ askOnOwn = false }: { askOnOwn?: boolean }) {
  const events = useEvents();
  const own = useOwnArticles();
  const [priceText, setPriceText] = useState("0.50");
  const [priceCents, setPriceCents] = useState(DEFAULT_PRICE_CENTS);
  const [rule, setRule] = useState<Rule>("confirmed");
  const priceId = useId();
  const priceHintId = useId();
  const priceErrorId = useId();

  if (events === null) return <p className="text-sm text-ink-2">Loading…</p>;

  const now = new Date();
  const s = billingSummary(events, now, priceCents);
  const billed = billedChats(events, now);
  const handedOver = handedOverChats(events, now);
  const priceValid = parseEuroToCents(priceText) !== null;
  const reasons = Object.entries(s.byReason) as [Reason, number][];
  const price = formatEuro(priceCents);

  const bills = [
    {
      rule: "confirmed" as const,
      label: BILLING.confirmedOnly,
      cents: s.firstLineBillCents,
      formula: confirmedFormula(s, priceCents),
    },
    {
      rule: "market" as const,
      label: BILLING.silenceCounts,
      hint: BILLING.silenceCountsHint,
      cents: s.marketBillCents,
      formula: marketFormula(s, priceCents),
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="-mb-4 text-sm">
        <p className="text-ink-2">{`${BILL.month}: ${monthName(now)}`}</p>
        <p className="font-medium text-ink">{`${BILL.toPay}: ${formatEuro(s.firstLineBillCents)}`}</p>
        {billed.length === 0 && own && !askOnOwn && <p className="mt-1 text-ink-2">{OWN.billEmpty}</p>}
        {billed.length === 0 && own && askOnOwn && (
          <p className="mt-1 text-ink-2">
            {OWN.billEmptyBefore}
            <Link href="/own" className="inline-block py-1 text-accent underline underline-offset-2 hover:text-ink">
              {OWN.nav}
            </Link>
            {OWN.billEmptyAfter}
          </p>
        )}
        {billed.length === 0 && !own && (
          <p className="mt-1 text-ink-2">
            Nothing is billed yet. Ask a question in the{" "}
            <Link href="/demo" className="inline-block py-1 text-accent underline underline-offset-2 hover:text-ink">
              customer view
            </Link>{" "}
            and choose Yes under the answer: it appears here.
          </p>
        )}
      </div>

      <section aria-label="Counts" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Tile label={BILLING.tiles.resolved} value={String(s.resolved)} />
        <Tile label={BILLING.tiles.unconfirmed} value={String(s.unconfirmed)} />
        <Tile label={BILLING.tiles.handedOver} value={String(s.handedOver)}>
          {reasons.length > 0 && (
            <ul className="mt-2 text-xs text-ink-2">
              {reasons.map(([reason, count]) => (
                <li key={reason}>
                  {count} · {teamReason(reason)}
                </li>
              ))}
            </ul>
          )}
        </Tile>
        <Tile label={BILLING.tiles.offTopic} value={String(s.offTopic)} />
        <Tile label={BILLING.tiles.notCounted} value={String(s.notCounted)}>
          <p className="mt-2 text-xs text-ink-2">{BILLING.notCountedHint}</p>
        </Tile>
        <Tile label="Resolution rate" value={formatPercent(s.resolutionRate)}>
          <p className="mt-2 text-xs text-ink-2">
            {s.resolved} resolved of {s.billable - s.offTopic} (off-topic left out)
          </p>
        </Tile>
      </section>

      <section aria-labelledby="bill-heading" className="flex flex-col gap-4">
        <h2 id="bill-heading" className="text-lg font-semibold">
          The bill
        </h2>
        <div>
          <label htmlFor={priceId} className="block text-sm font-medium">
            {BILLING.priceLabel}
          </label>
          <p id={priceHintId} className="text-xs text-ink-2">
            {BILLING.priceHint}
          </p>
          <div className="mt-1 flex items-center gap-1">
            <span aria-hidden className="text-ink-2">
              €
            </span>
            <input
              id={priceId}
              type="text"
              inputMode="decimal"
              value={priceText}
              aria-describedby={priceValid ? priceHintId : `${priceHintId} ${priceErrorId}`}
              aria-invalid={!priceValid}
              onChange={(e) => {
                setPriceText(e.target.value);
                const cents = parseEuroToCents(e.target.value);
                if (cents !== null) setPriceCents(cents);
              }}
              className="w-28 max-lg:min-h-11 rounded-lg border border-line bg-surface px-3 py-1.5 font-mono text-ink focus:border-accent focus:outline-2 focus:outline-accent aria-invalid:border-danger"
            />
          </div>
          {!priceValid && (
            <p id={priceErrorId} className="mt-1 text-xs text-danger">
              Enter a price from 0 to 9999.99, for example 0.50. The bills still use {price}.
            </p>
          )}
        </div>

        <fieldset>
          <legend className="text-sm font-medium">Billing rule</legend>
          <div className="mt-1 inline-flex rounded-lg border border-line bg-surface p-1">
            {bills.map((bill) => (
              <label
                key={bill.rule}
                className={`flex cursor-pointer items-center rounded-md px-3 py-1.5 max-lg:min-h-11 text-sm has-focus-visible:outline-2 has-focus-visible:outline-accent ${
                  rule === bill.rule ? "bg-accent text-on-accent" : "text-ink-2 hover:bg-bg"
                }`}
              >
                <input
                  type="radio"
                  name="billing-rule"
                  value={bill.rule}
                  checked={rule === bill.rule}
                  onChange={() => setRule(bill.rule)}
                  className="sr-only"
                />
                {bill.label}
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-2">{BILLING.marketNote}</p>
        </fieldset>

        <div className="grid gap-3 sm:grid-cols-2">
          {bills.map((bill) => (
            <div
              key={bill.rule}
              aria-current={rule === bill.rule ? "true" : undefined}
              className={`rounded-card border bg-surface p-4 shadow-sm dark:shadow-none ${
                bill.rule === "confirmed" ? "border-accent" : "border-line"
              } ${rule === bill.rule ? `ring-2 ${bill.rule === "confirmed" ? "ring-accent" : "ring-ink-2"}` : ""}`}
            >
              <p className="text-sm text-ink-2">
                {bill.label}
                {bill.hint && <span className="block text-xs">{bill.hint}</span>}
              </p>
              <p className="mt-1 font-mono text-3xl font-semibold">{formatEuro(bill.cents)}</p>
              <p className="mt-1 font-mono text-xs text-ink-2">{bill.formula}</p>
              {bill.rule === "market" && (
                <UnverifiedNote>{unverifiedLine(s)}</UnverifiedNote>
              )}
            </div>
          ))}
        </div>

        {own && <MonthCost priceCents={priceCents} />}
      </section>

      {billed.length > 0 && (
        <section aria-labelledby="billed-heading">
          <h2 id="billed-heading" className="text-lg font-semibold">
            {`${BILL.billed} (${billed.length})`}
          </h2>
          <p className="mb-3 text-sm text-ink-2">{BILL.billedHint}</p>
          <ul className="flex flex-col gap-3">
            {billed.map((chat) => (
              <Chat key={chat.id} chat={chat}>
                <Status kind="confirmed" />
              </Chat>
            ))}
          </ul>
        </section>
      )}

      {handedOver.length > 0 && (
        <section aria-labelledby="handed-heading">
          <h2 id="handed-heading" className="text-lg font-semibold">
            {`${BILL.handedOver} (${handedOver.length})`}
          </h2>
          <p className="mb-3 text-sm text-ink-2">{BILL.handedOverHint}</p>
          <ul className="flex flex-col gap-3">
            {handedOver.map((chat) => (
              <Chat key={chat.id} chat={chat}>
                <span className="text-xs font-medium text-ink-2">{chat.reason ? teamReason(chat.reason) : "Handed over"}</span>
              </Chat>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="unverified-heading">
        <h2 id="unverified-heading" className="text-lg font-semibold">
          {BILLING.waitingTitle} ({s.unconfirmed})
        </h2>
        <p className="mb-3 text-sm text-ink-2">Answered, but the customer clicked neither Yes nor No.</p>
        {s.unverified.length === 0 ? (
          <p className="text-sm text-ink-2">None this month.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {s.unverified.map((e) => (
              <li key={e.id} className="rounded-card border border-line bg-surface p-4 text-sm shadow-sm dark:shadow-none">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Status kind="unverified" label={WAITING} />
                  <time dateTime={e.at} className="text-xs text-ink-2">
                    {formatTime(e.at)}
                  </time>
                </div>
                <p className="mt-1 font-medium text-ink">{e.question}</p>
                <p className="mt-1 text-ink-2">{e.answer}</p>
                {quoteTexts(e).map((quote, i) => (
                  <blockquote key={i} className="mt-2 border-l-2 border-accent py-0.5 pl-3 text-ink-2">
                    {quote}
                  </blockquote>
                ))}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
