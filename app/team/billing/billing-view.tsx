"use client";

import { useId, useState } from "react";
import {
  BILLING,
  DEFAULT_PRICE_CENTS,
  billingSummary,
  formatEuro,
  formatPercent,
  parseEuroToCents,
  unverifiedLine,
} from "@/lib/billing";
import { quoteTexts, type Reason } from "@/lib/chat-store";
import { teamReason } from "@/lib/team-inbox";
import { Status } from "../../components/status";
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

export function BillingView() {
  const events = useEvents();
  const [priceText, setPriceText] = useState("0.50");
  const [priceCents, setPriceCents] = useState(DEFAULT_PRICE_CENTS);
  const [rule, setRule] = useState<Rule>("confirmed");
  const priceId = useId();
  const priceHintId = useId();
  const priceErrorId = useId();

  if (events === null) return <p className="text-sm text-ink-2">Loading…</p>;

  const s = billingSummary(events, new Date(), priceCents);
  const priceValid = parseEuroToCents(priceText) !== null;
  const reasons = Object.entries(s.byReason) as [Reason, number][];
  const price = formatEuro(priceCents);

  const bills = [
    {
      rule: "confirmed" as const,
      label: BILLING.confirmedOnly,
      cents: s.firstLineBillCents,
      formula: `${s.resolved} resolved × ${price}`,
    },
    {
      rule: "market" as const,
      label: BILLING.silenceCounts,
      hint: BILLING.silenceCountsHint,
      cents: s.marketBillCents,
      formula: `(${s.resolved} resolved + ${s.unconfirmed} unconfirmed) × ${price}`,
    },
  ];

  return (
    <div className="flex flex-col gap-8">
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
              className="w-28 rounded-lg border border-line bg-surface px-3 py-1.5 font-mono text-ink focus:border-accent focus:outline-2 focus:outline-accent aria-invalid:border-danger"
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
                className={`cursor-pointer rounded-md px-3 py-1.5 text-sm has-focus-visible:outline-2 has-focus-visible:outline-accent ${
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
                <p className="mt-2 text-sm text-unverified">{unverifiedLine(s)}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="unverified-heading">
        <h2 id="unverified-heading" className="text-lg font-semibold">
          Unverified chats ({s.unconfirmed})
        </h2>
        <p className="mb-3 text-sm text-ink-2">Answered, but the customer clicked neither Yes nor No.</p>
        {s.unverified.length === 0 ? (
          <p className="text-sm text-ink-2">None this month.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {s.unverified.map((e) => (
              <li key={e.id} className="rounded-card border border-line bg-surface p-4 text-sm shadow-sm dark:shadow-none">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Status kind="unverified" />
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
