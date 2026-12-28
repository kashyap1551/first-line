// Step 124: "Try it with your own articles". Behind the access code like the demo, and switched
// off unless OWN_ARTICLES_ENABLED says exactly "true": then there is no such page.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { OWN } from "@/lib/own-copy";
import { ownArticlesOn } from "@/lib/own-setting";
import { SiteFooter } from "../components/site-footer";
import { SiteNav } from "../components/site-nav";
import { OwnView } from "./own-view";

/** Read for each request, never when the site is built. */
async function on() {
  await connection();
  return ownArticlesOn(process.env.OWN_ARTICLES_ENABLED);
}

export async function generateMetadata(): Promise<Metadata> {
  return (await on()) ? { title: `${OWN.title} · FirstLine demo`, description: OWN.intro } : {};
}

export default async function OwnPage() {
  if (!(await on())) notFound();
  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <SiteNav current="/own" />
      <header className="border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-4">
          <h1 className="text-xl font-semibold">{OWN.title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-2">{OWN.intro}</p>
          {/* Said before anything can be pasted. */}
          <p className="mt-3 max-w-2xl text-sm font-medium text-ink">{OWN.privacy}</p>
          <p className="mt-1 max-w-2xl text-sm text-ink-2">{OWN.noSecrets}</p>
          <details className="mt-1 max-w-2xl text-sm text-ink-2">
            <summary className="cursor-pointer py-1 text-accent underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-accent max-lg:py-2.5">
              {OWN.more}
            </summary>
            <p className="mt-1">{OWN.privacyMore}</p>
            <p className="mt-1">{OWN.always}</p>
          </details>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-6">
        <OwnView />
      </main>
      <SiteFooter />
    </div>
  );
}
