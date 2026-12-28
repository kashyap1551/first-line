"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { OWN } from "@/lib/own-copy";
import { whose } from "@/lib/own-world";
import { OwnRecords } from "./own-provider";
import { useHasOwn } from "./own-records";

/**
 * "Team inbox" and "Billing" while own articles are switched on (Step 128): the visitor's once they
 * have anything of their own, with the demo's one press away. Used inside a Suspense boundary.
 */
export function WhoseRecord({ demo, own }: { demo: React.ReactNode; own: React.ReactNode }) {
  const hasOwn = useHasOwn();
  const asked = useSearchParams().get("of");
  const path = usePathname();
  // On the server nobody knows what the tab holds: nothing of either is drawn yet.
  if (hasOwn === null) return <p className="mt-1 text-sm text-ink-2">{OWN.loading}</p>;
  const shown = whose(hasOwn, asked);
  return (
    <>
      {hasOwn && (
        <div role="group" aria-label={OWN.showing} className="my-3 flex flex-wrap items-center gap-2 text-sm">
          <span aria-hidden className="text-ink-2">
            {OWN.showing}:
          </span>
          {(
            [
              ["own", OWN.yours],
              ["demo", OWN.theirs],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={shown === value}
              // Next follows the address without asking the server again.
              onClick={() => window.history.replaceState(null, "", value === "demo" ? `${path}?of=demo` : path)}
              className={`rounded-full border px-4 py-1.5 max-lg:min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                shown === value ? "border-accent bg-accent text-on-accent" : "border-line bg-surface text-ink-2 hover:bg-bg"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {shown === "own" ? <OwnRecords>{own}</OwnRecords> : demo}
    </>
  );
}
