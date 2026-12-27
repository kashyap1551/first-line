import type { Metadata } from "next";
import Link from "next/link";
import { guidedSteps } from "@/lib/guided-try";
import { articles } from "@/lib/help-centre";
import { priceNotesById, titlesById } from "@/lib/help-page";
import { TRY } from "@/lib/try-copy";
import { SiteFooter } from "../components/site-footer";
import { SHARE } from "../share-metadata";
import { GuidedTry } from "./guided-try";

// The guided try without a code (Step 121). Open to everyone (lib/access.ts): it shows saved
// answers only, has nowhere to type and asks no AI.

export const metadata: Metadata = {
  ...SHARE,
  title: `${TRY.title} · FirstLine demo`,
  description: TRY.intro,
};

export default function TryPage() {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-4">
          <Link href="/" className="inline-block py-1 text-sm text-accent underline underline-offset-2 hover:text-ink">
            {TRY.back}
          </Link>
          <h1 className="mt-1 text-2xl font-semibold">{TRY.title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-2">{TRY.intro}</p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-6">
        <GuidedTry steps={guidedSteps()} titles={titlesById(articles)} priceNotes={priceNotesById(articles)} />
      </main>
      <SiteFooter />
    </div>
  );
}
