// LEGAL_PLACEHOLDER: the privacy text (lib/site-copy.ts PRIVACY) is an approved draft that still
// has [bracketed] placeholders for the Vercel and Groq facts. This marker stays until Step 40.
// `npm run check:launch` fails while this marker or any "[" placeholder is here. Do not deploy publicly until it passes.
import type { Metadata } from "next";
import { PRIVACY } from "@/lib/site-copy";
import { SiteFooter } from "../components/site-footer";
import { SiteNav } from "../components/site-nav";

export const metadata: Metadata = {
  title: "Privacy · FirstLine demo",
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-900">
      <SiteNav />
      <main className="mx-auto w-full max-w-3xl px-4 py-8 leading-7">
        <h1 className="text-2xl font-semibold tracking-tight">{PRIVACY.title}</h1>
        <p className="mt-4">{PRIVACY.intro}</p>
        {PRIVACY.sections.map((section) => (
          <section key={section.heading} className="mt-8 flex flex-col gap-3">
            <h2 className="text-lg font-semibold">{section.heading}</h2>
            {section.blocks.map((block, i) =>
              block.kind === "p" ? (
                <p key={i}>{block.text}</p>
              ) : block.kind === "bullets" ? (
                <ul key={i} className="list-disc space-y-2 pl-6">
                  {block.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : null,
            )}
          </section>
        ))}
      </main>
      <SiteFooter />
    </div>
  );
}
