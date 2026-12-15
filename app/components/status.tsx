import { STATUS_LABELS, type StatusKind } from "@/lib/status-label";

// The one place that draws the three status colours (Step 87), so each keeps one meaning:
// accent = confirmed (billed), amber = unverified (not billed), indigo = handed to the team.

const DOT: Record<StatusKind, string> = {
  confirmed: "bg-accent",
  unverified: "bg-unverified",
  handover: "bg-handover",
};

const FILL: Record<StatusKind | "neutral", string> = {
  confirmed: "fill-accent",
  unverified: "fill-unverified",
  handover: "fill-handover",
  neutral: "fill-ink-2",
};

/**
 * A thin bar for a share of a whole (Step 93). Decoration only: the number is written next
 * to it. Drawn in SVG because the security policy blocks inline styles.
 */
export function StatusBar({ kind = "neutral", percent }: { kind?: StatusKind | "neutral"; percent: number }) {
  return (
    <svg aria-hidden className="block h-2 w-full">
      <rect width="100%" height="8" rx="4" className="fill-line" />
      {percent > 0 && <rect width={`${percent}%`} height="8" rx="4" className={FILL[kind]} />}
      {/* Square at the start, rounded at the end. */}
      {percent >= 3 && <rect width="4" height="8" className={FILL[kind]} />}
    </svg>
  );
}

/** A small coloured dot. Decoration only: the words next to it carry the meaning. */
export function StatusDot({ kind }: { kind: StatusKind }) {
  return <span aria-hidden className={`inline-block size-2 shrink-0 rounded-full ${DOT[kind]}`} />;
}

/** A dot and its label, for a reply or a list item. */
export function Status({ kind, label = STATUS_LABELS[kind] }: { kind: StatusKind; label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2">
      <StatusDot kind={kind} />
      {label}
    </span>
  );
}
