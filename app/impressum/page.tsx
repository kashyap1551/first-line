// LEGAL_PLACEHOLDER: this page is a placeholder until PRD Q7 is decided.
// `npm run check:launch` fails while this marker is here. Do not deploy publicly until it passes.
import type { Metadata } from "next";
import { LEGAL_PLACEHOLDER_TEXT } from "@/lib/site-copy";
import { SiteFooter } from "../components/site-footer";
import { SiteNav } from "../components/site-nav";

export const metadata: Metadata = {
  title: "Impressum · FirstLine demo",
};

export default function ImpressumPage() {
  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-900">
      <SiteNav />
      <main className="mx-auto w-full max-w-3xl px-4 py-8">
        <p>{LEGAL_PLACEHOLDER_TEXT}</p>
      </main>
      <SiteFooter />
    </div>
  );
}
