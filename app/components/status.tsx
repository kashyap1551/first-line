import { STATUS_LABELS, type StatusKind } from "@/lib/status-label";

// The one place that draws the three status colours (Step 87), so each keeps one meaning:
// accent = confirmed (billed), amber = unverified (not billed), indigo = handed to the team.

const DOT: Record<StatusKind, string> = {
  confirmed: "bg-accent",
  unverified: "bg-unverified",
  handover: "bg-handover",
};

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
