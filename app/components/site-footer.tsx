import Link from "next/link";
import { FOOTER } from "@/lib/site-copy";

/** The footer on every page (wording approved by Chinmay on 30 Nov): whose project it is, invented company, nothing for sale, not affiliated, legal links. */
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-zinc-200 bg-white text-sm text-zinc-600">
      <p className="mx-auto max-w-6xl px-4 py-4">
        {FOOTER.text}{" "}
        {FOOTER.links.map((link, i) => (
          <span key={link.href}>
            {i > 0 && <span aria-hidden> · </span>}
            <Link
              href={link.href}
              className="underline underline-offset-2 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-indigo-600"
            >
              {link.label}
            </Link>
          </span>
        ))}
      </p>
    </footer>
  );
}
