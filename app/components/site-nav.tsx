import Link from "next/link";
import { Suspense } from "react";
import { OWN } from "@/lib/own-copy";
import { ownArticlesOn } from "@/lib/own-setting";
import { TRY } from "@/lib/try-copy";
import { useOwnArticlesOn } from "./own-on";

const LINKS = [
  { href: "/demo", label: "Customer view" },
  { href: "/team", label: "Team inbox" },
  { href: "/team/billing", label: "Billing" },
  { href: "/insights", label: "Insights" },
  { href: "/how-it-works", label: "How it works" },
] as const;

type NavProps = { current?: (typeof LINKS)[number]["href"] | "/own"; tryLink?: boolean };

/**
 * current is left out on pages that aren't in the nav (/impressum, /privacy). The menu shows at once;
 * which links it has is settled for each request (Step 128).
 */
export function SiteNav(props: NavProps) {
  return (
    <Suspense fallback={<Menu {...props} ownOn={ownArticlesOn(process.env.OWN_ARTICLES_ENABLED)} />}>
      <MenuNow {...props} />
    </Suspense>
  );
}

function MenuNow(props: NavProps) {
  return <Menu {...props} ownOn={useOwnArticlesOn()} />;
}

function Menu({ current, tryLink, ownOn }: NavProps & { ownOn: boolean }) {
  // Only while the setting is on (Step 124): otherwise no visitor sees a trace of the page.
  const links = ownOn ? [LINKS[0], { href: "/own", label: OWN.nav }, ...LINKS.slice(1)] : LINKS;
  // The "·" between two links belongs to the link after it and hangs 12px to its left. The row is pulled
  // 12px to the left inside a box that cuts off what sticks out, so the "·" of the first link on any
  // line (the menu wraps on a phone) is cut off and a line never starts with one. The 4px of padding
  // around keeps the focus outline and the underline of the current page from being cut.
  return (
    <nav aria-label="Demo pages" className="border-b border-line bg-surface text-sm text-ink-2">
      <div className="mx-auto max-w-6xl px-4 py-2">
        <div className="-m-1 overflow-hidden p-1">
          <div className="-ml-3 flex flex-wrap items-center gap-y-1">
            {links.map((link, i) => (
              <span key={link.href} className="relative pl-3">
                {i > 0 && (
                  <span aria-hidden className="absolute inset-y-0 left-0 flex w-3 items-center justify-center">
                    ·
                  </span>
                )}
                <Link
                  href={link.href}
                  aria-current={link.href === current ? "page" : undefined}
                  className={`rounded px-2 py-1 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent ${
                    link.href === current ? "font-semibold text-ink underline decoration-accent decoration-2 underline-offset-8" : ""
                  }`}
                >
                  {link.label}
                </Link>
              </span>
            ))}
            {/* On the legal pages, which anyone can open: the one demo that needs no code. */}
            {tryLink && (
              <span className="ml-auto pl-3">
                <Link href="/try" className="rounded px-2 py-1 text-accent underline underline-offset-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent">
                  {TRY.door}
                </Link>
              </span>
            )}
            <span className={`pl-3 ${tryLink ? "" : "ml-auto"}`}>
              <Link href="/" className="rounded px-2 py-1 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent">
                About FirstLine
              </Link>
            </span>
          </div>
        </div>
      </div>
    </nav>
  );
}
