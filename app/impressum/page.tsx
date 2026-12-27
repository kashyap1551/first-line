// The Impressum: final wording approved by Chinmay on 30 Nov (Step 38), from lib/site-copy.ts.
// No address and no email (owner decision d, 30 Nov).
import type { Metadata } from "next";
import { IMPRESSUM } from "@/lib/site-copy";
import { SiteFooter } from "../components/site-footer";
import { SiteNav } from "../components/site-nav";
import { SHARE } from "../share-metadata";

export const metadata: Metadata = {
  ...SHARE,
  title: "Impressum · FirstLine demo",
};

export default function ImpressumPage() {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <SiteNav tryLink />
      <main className="mx-auto w-full max-w-3xl px-4 py-8 leading-7">
        <h1 className="text-2xl font-semibold tracking-tight">{IMPRESSUM.title}</h1>
        <p className="mt-4">{IMPRESSUM.text}</p>
      </main>
      <SiteFooter />
    </div>
  );
}
