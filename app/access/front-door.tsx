import { BILLING, confirmedFormula, formatEuro, marketFormula, unverifiedLine } from "@/lib/billing";
import { UI } from "@/lib/chat-messages";
import { handoverExample, monthBill } from "@/lib/front-door";
import { INSIGHTS } from "@/lib/insights-copy";
import { LANDING } from "@/lib/site-copy";
import { HeroCard } from "../components/hero-card";
import { Status, StatusDot } from "../components/status";

// The three examples anyone can see above the code box (Step 110): an answer, a handover, a month's bill.
// Plain markup drawn on the server from saved outputs: no script, nothing that can reach the AI.

const HEADING = "text-sm font-semibold text-ink";
const UNDER = "mt-3 text-xs text-ink-2";

export function FrontDoorExamples() {
  const handover = handoverExample();
  const { priceCents, summary } = monthBill();
  return (
    <ul className="mt-6 grid items-start gap-12 lg:grid-cols-3 lg:gap-6">
      <li>
        <h3 className={HEADING}>{LANDING.examples.answered}</h3>
        <div className="mt-3">
          <HeroCard still />
        </div>
        <p className="mt-1 text-xs text-ink-2">{LANDING.yesNote}</p>
      </li>

      <li>
        <h3 className={HEADING}>{LANDING.examples.handedOver}</h3>
        <div className="glass mt-3 flex flex-col gap-4 p-5">
          <p className="ml-10 self-end rounded-2xl rounded-br-sm border border-line bg-surface px-3.5 py-2 text-sm text-ink">
            {handover.question}
          </p>
          <div className="mr-4 text-sm leading-6 text-ink">
            <p className="mb-1.5">
              <Status kind="handover" />
            </p>
            <p>{handover.reply.text}</p>
            <p className="mt-2 text-xs text-ink-2">
              <span className="font-medium">{UI.demoNote}:</span> {handover.reply.note}
            </p>
          </div>
        </div>
        <p className={UNDER}>{LANDING.handoverNote}</p>
      </li>

      <li>
        <h3 className={HEADING}>{LANDING.examples.billing}</h3>
        <div className="glass mt-3 flex flex-col gap-3 p-5">
          <p className="text-xs text-ink-2">
            {BILLING.priceLabel}: <span className="font-mono text-ink">{formatEuro(priceCents)}</span>
            <span className="mt-0.5 block">{BILLING.priceHint}</span>
          </p>
          <div className="rounded-card border border-accent bg-surface p-4">
            <p className="text-sm text-ink-2">{BILLING.confirmedOnly}</p>
            <p className="mt-1 font-mono text-3xl font-semibold">{formatEuro(summary.firstLineBillCents)}</p>
            <p className="mt-1 font-mono text-xs text-ink-2">{confirmedFormula(summary, priceCents)}</p>
          </div>
          <div className="rounded-card border border-line bg-surface p-4">
            <p className="text-sm text-ink-2">
              {BILLING.silenceCounts}
              <span className="block text-xs">{BILLING.silenceCountsHint}</span>
            </p>
            <p className="mt-1 font-mono text-3xl font-semibold">{formatEuro(summary.marketBillCents)}</p>
            <p className="mt-1 font-mono text-xs text-ink-2">{marketFormula(summary, priceCents)}</p>
            <p className="mt-2 flex items-baseline gap-2 text-sm text-ink">
              <StatusDot kind="unverified" />
              <span>{unverifiedLine(summary)}</span>
            </p>
          </div>
        </div>
        <p className={UNDER}>{INSIGHTS.demoNote}</p>
      </li>
    </ul>
  );
}
