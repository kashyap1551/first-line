import Link from "next/link";
import { SiteFooter } from "./components/site-footer";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-900">
    <main className="flex flex-1 items-center justify-center px-4 py-24">
      <div className="max-w-xl">
        <h1 className="text-4xl font-semibold tracking-tight">FirstLine</h1>
        <p className="mt-4 text-lg leading-8 text-zinc-700">
          An AI support agent that answers from your help articles, hands over when unsure, and
          bills only when a customer confirms it helped.
        </p>
        <p className="mt-3 text-base text-zinc-600">
          Built as a product-management portfolio project with a fictional company, Tallyfox.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link
            href="/demo"
            className="inline-block rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            Try the demo
          </Link>
          <Link
            href="/how-it-works"
            className="font-medium text-indigo-700 underline underline-offset-4 hover:text-indigo-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            How it&apos;s measured
          </Link>
          <a
            href="https://github.com/kashyap1551/first-line"
            className="font-medium text-indigo-700 underline underline-offset-4 hover:text-indigo-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            See the code on GitHub
          </a>
        </div>
      </div>
    </main>
    <SiteFooter />
    </div>
  );
}
