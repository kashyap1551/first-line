import type { Metadata } from "next";
import { BILLING } from "@/lib/billing";
import { BILL } from "@/lib/chat-states";
import { SiteNav } from "../../components/site-nav";
import { SiteFooter } from "../../components/site-footer";
import { BillingView } from "./billing-view";

export const metadata: Metadata = {
  title: "Billing · FirstLine demo",
  description: BILLING.subtitle,
};

export default function BillingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <SiteNav current="/team/billing" />
      {/* Tall enough that the footer doesn't jump when the figures arrive (Step 120, finding 26). */}
      <main className="mx-auto min-h-screen w-full max-w-4xl px-4 py-8">
        <h1 className="text-2xl font-semibold">{BILLING.title}</h1>
        <p className="mt-1 text-sm text-ink-2">{BILLING.subtitle}</p>
        {/* In the page itself, so it is there before the figures are read from the browser. */}
        <p className="mt-2 mb-6 max-w-2xl text-sm text-ink-2">{BILL.about}</p>
        <BillingView />
      </main>
      <SiteFooter />
    </div>
  );
}
