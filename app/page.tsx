import type { Metadata } from "next";
import Link from "next/link";
import { HeroCard } from "./components/hero-card";
import { SiteFooter } from "./components/site-footer";
import { SHARE } from "./share-metadata";

// The home page (Step 87): always dark, a soft green glow behind the hero card, a fade at
// the bottom of the hero. The headline and lines are the approved ones, unchanged.

const LINK =
  "font-medium text-accent underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export const metadata: Metadata = SHARE;

export default function Home() {
  return (
    <div className="theme-dark relative flex min-h-screen flex-col overflow-hidden bg-bg text-ink">
      <div aria-hidden className="hero-glow pointer-events-none absolute inset-x-0 top-0 h-[44rem]" />
      <main className="relative flex flex-1 items-center">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:gap-16 lg:py-24">
          <div className="max-w-xl">
            <h1 className="text-5xl font-semibold tracking-tight">FirstLine</h1>
            <p className="mt-5 text-lg leading-8 text-ink">
              An AI support agent that answers from your help articles, hands over when unsure, and
              bills only when a customer confirms it helped.
            </p>
            <p className="mt-3 text-base text-ink-2">
              Built as a product-management portfolio project with a fictional company, Tallyfox.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                href="/demo"
                className="inline-block rounded-lg bg-accent px-5 py-2.5 font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Try the demo
              </Link>
              <Link href="/how-it-works" className={LINK}>
                How it&apos;s measured
              </Link>
              <a href="https://github.com/kashyap1551/first-line" className={LINK}>
                See the code on GitHub
              </a>
            </div>
          </div>
          <HeroCard />
        </div>
        <div aria-hidden className="hero-fade pointer-events-none absolute inset-x-0 bottom-0 h-32" />
      </main>
      <SiteFooter />
    </div>
  );
}
