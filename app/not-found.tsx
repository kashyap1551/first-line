import Link from "next/link";
import { SiteFooter } from "./components/site-footer";
import { SiteNav } from "./components/site-nav";

// The page for an address that does not exist. Next.js's built-in one has no <main> and
// does not use the site's colours.

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <SiteNav />
      <main className="mx-auto w-full max-w-3xl px-4 py-16">
        <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
        <p className="mt-3">
          <Link
            href="/"
            className="underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Go to the start page
          </Link>
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
