import type { Metadata } from "next";
import { articles } from "@/lib/help-centre";
import { groupByCategory, priceNotesById, titlesById } from "@/lib/help-page";
import { SiteNav } from "../components/site-nav";
import { SiteFooter } from "../components/site-footer";
import { ChatWidget } from "./chat-widget";

export const metadata: Metadata = {
  title: "Tallyfox Help Centre · FirstLine demo",
  description: "A fictional help centre with the FirstLine AI support widget.",
};

export default function DemoPage() {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <SiteNav current="/demo" />
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-4">
          <h1 className="text-xl font-semibold">Tallyfox Help Centre</h1>
          <span className="rounded-full border border-line bg-bg px-3 py-1 text-xs font-medium text-ink-2">
            Fictional company: demo for FirstLine
          </span>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        {/* The chat comes first in the page, as it is on screen on a phone, so the keyboard and a screen
            reader meet it first; on a wide screen it sits in the right column (Step 120, finding 25). */}
        <aside className="min-w-0 lg:sticky lg:top-6 lg:col-start-2 lg:row-start-1 lg:self-start">
          <ChatWidget titles={titlesById(articles)} priceNotes={priceNotesById(articles)} />
        </aside>

        <main className="flex min-w-0 flex-col gap-6 lg:col-start-1 lg:row-start-1">
          {groupByCategory(articles).map((group) => (
            <section key={group.category} aria-labelledby={`cat-${group.category}`}>
              <h2 id={`cat-${group.category}`} className="mb-2 text-lg font-semibold">
                {group.category}
              </h2>
              <div className="divide-y divide-line rounded-card border border-line bg-surface shadow-sm dark:shadow-none">
                {group.articles.map((article) => (
                  <details key={article.id} id={article.id} className="group scroll-mt-4">
                    <summary className="cursor-pointer list-none px-4 py-3 font-medium hover:bg-bg focus-visible:outline-2 focus-visible:outline-accent">
                      <span aria-hidden className="mr-2 inline-block text-ink-2 transition-transform group-open:rotate-90">
                        ›
                      </span>
                      {article.title}
                    </summary>
                    <p className="px-4 pb-4 pl-9 text-sm leading-6 whitespace-pre-line text-ink-2">
                      {article.body}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
