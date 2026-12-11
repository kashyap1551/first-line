import Link from "next/link";

const LINKS = [
  { href: "/demo", label: "Customer view" },
  { href: "/team", label: "Team inbox" },
  { href: "/team/billing", label: "Billing" },
  { href: "/insights", label: "Insights" },
  { href: "/how-it-works", label: "How it works" },
] as const;

/** current is left out on pages that aren't in the nav (/impressum, /privacy). */
export function SiteNav({ current }: { current?: (typeof LINKS)[number]["href"] }) {
  return (
    <nav aria-label="Demo pages" className="border-b border-line bg-surface text-sm text-ink-2">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-1 gap-y-1 px-4 py-2">
        {LINKS.map((link, i) => (
          <span key={link.href} className="flex items-center gap-1">
            {i > 0 && <span aria-hidden>·</span>}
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
        <Link
          href="/"
          className="ml-auto rounded px-2 py-1 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          About FirstLine
        </Link>
      </div>
    </nav>
  );
}
