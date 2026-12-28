import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { ownArticlesOn } from "@/lib/own-setting";
import { BILLING } from "@/lib/billing";
import { BILL } from "@/lib/chat-states";
import { OWN } from "@/lib/own-copy";
import { useOwnArticlesOn } from "../../components/own-on";
import { SiteNav } from "../../components/site-nav";
import { SiteFooter } from "../../components/site-footer";
import { WhoseRecord } from "../../components/whose-record";
import { BillingView } from "./billing-view";

/** While own articles are on, the page may show the visitor's, so its description names no company. */
export async function generateMetadata(): Promise<Metadata> {
  await connection();
  return { title: "Billing · FirstLine demo", description: ownArticlesOn(process.env.OWN_ARTICLES_ENABLED) ? OWN.billAbout : BILLING.subtitle };
}

/** The line under the title, what gets billed, and the bill. */
function Bill({ subtitle, askOnOwn = false }: { subtitle: string; askOnOwn?: boolean }) {
  return (
    <>
      <p className="mt-1 text-sm text-ink-2">{subtitle}</p>
      {/* In the page itself, so it is there before the figures are read from the browser. */}
      <p className="mt-2 mb-6 max-w-2xl text-sm text-ink-2">{BILL.about}</p>
      <BillingView askOnOwn={askOnOwn} />
    </>
  );
}

export default function BillingPage() {
  const ownOn = useOwnArticlesOn();
  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <SiteNav current="/team/billing" />
      {/* Tall enough that the footer doesn't jump when the figures arrive (Step 120, finding 26). */}
      <main className="mx-auto min-h-screen w-full max-w-4xl px-4 py-8">
        <h1 className="text-2xl font-semibold">{BILLING.title}</h1>
        {ownOn ? (
          <Suspense fallback={<p className="mt-1 text-sm text-ink-2">{OWN.loading}</p>}>
            <WhoseRecord demo={<Bill subtitle={BILLING.subtitle} />} own={<Bill subtitle={OWN.billingSubtitle} askOnOwn />} />
          </Suspense>
        ) : (
          <Bill subtitle={BILLING.subtitle} />
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
