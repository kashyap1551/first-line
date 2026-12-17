import Link from "next/link";
import { FOOTER } from "@/lib/site-copy";

const LINK = "underline underline-offset-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent";

/** The footer on every page: whose project it is, invented company, nothing for sale, not affiliated, legal links, the case study, and that it is still being built. */
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-surface text-sm text-ink-2">
      <div className="mx-auto max-w-6xl px-4 py-4">
        <p>
          {FOOTER.text}{" "}
          {FOOTER.links.map((link, i) => (
            <span key={link.href}>
              {i > 0 && <span aria-hidden> · </span>}
              <Link href={link.href} className={LINK}>
                {link.label}
              </Link>
            </span>
          ))}
        </p>
        <p className="mt-2">
          {FOOTER.builtBy} ·{" "}
          <a href={FOOTER.caseStudy.href} className={LINK}>
            {FOOTER.caseStudy.label}
          </a>
        </p>
        <p className="mt-2">{FOOTER.stillBeingBuilt}</p>
      </div>
    </footer>
  );
}
