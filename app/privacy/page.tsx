// The privacy text comes from lib/site-copy.ts (PRIVACY), pinned word for word in tests/site-pages.test.tsx.
// With OWN_ARTICLES_ENABLED on, it also says what that page sends (privacyFor, Step 128).
import type { Metadata } from "next";
import { privacyFor } from "@/lib/site-copy";
import { useOwnArticlesOn } from "../components/own-on";
import { SiteFooter } from "../components/site-footer";
import { SiteNav } from "../components/site-nav";
import { SHARE } from "../share-metadata";

export const metadata: Metadata = {
  ...SHARE,
  title: "Privacy · FirstLine demo",
};

export default function PrivacyPage() {
  const privacy = privacyFor(useOwnArticlesOn());
  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <SiteNav tryLink />
      <main className="mx-auto w-full max-w-3xl px-4 py-8 leading-7">
        <h1 className="text-2xl font-semibold tracking-tight">{privacy.title}</h1>
        <p className="mt-4">{privacy.intro}</p>
        {privacy.sections.map((section) => (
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
