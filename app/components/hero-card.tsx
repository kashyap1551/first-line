import { HERO } from "@/lib/hero-example";
import { StatusDot } from "./status";

// The home page's hero card (Step 87): a recorded conversation in the chat widget's own
// style. Plain markup, no script, no call to anything: nothing here can reach the AI.
// The question, answer and quote are a real reply from a test run (lib/hero-example.ts).
// The one motion (the Yes press and the receipt line appearing once) is in globals.css,
// and does not happen when the visitor prefers reduced motion. `still` leaves it out: on the
// front door the card is one of three examples further down the page (Step 110).

export function HeroCard({ still = false }: { still?: boolean }) {
  return (
    <div>
      <section aria-label="Example conversation" className="glass flex flex-col gap-4 p-5">
        <p className="ml-10 self-end rounded-2xl rounded-br-sm border border-line bg-surface px-3.5 py-2 text-sm text-ink">
          {HERO.question}
        </p>
        <div className="mr-4 text-sm leading-6 text-ink">
          <p>{HERO.answer}</p>
          <blockquote className="mt-3 border-l-2 border-accent py-0.5 pl-3 text-ink-2">
            {HERO.quote}
            <span className="mt-1.5 block text-xs">
              <span className="font-mono text-ink">{HERO.articleId}</span> · {HERO.articleTitle}
            </span>
          </blockquote>
          <div role="group" aria-label="Did this solve it?" className="mt-4 flex flex-wrap items-center gap-2">
            <span className="font-medium">Did this solve it?</span>
            <span
              aria-current="true"
              className={`${still ? "" : "hero-yes "}rounded-full border border-accent bg-accent px-3 py-0.5 text-xs font-semibold text-on-accent`}
            >
              Yes
            </span>
            <span className="rounded-full border border-line px-3 py-0.5 text-xs text-ink-2">No</span>
          </div>
        </div>
        {/* The front door's narrow card has one part under the other, with no dot between (Step 129). */}
        <p
          className={`${still ? "flex-col items-start" : "hero-receipt flex-wrap items-center"} flex gap-x-2 gap-y-1 border-t border-line pt-3 text-xs text-ink-2`}
        >
          {/* Each dot stays with its own words when the line breaks (Step 120, finding 21). */}
          <span className="inline-flex items-center gap-2">
            <StatusDot kind="confirmed" />{" "}
            <span>
              Billed: <span className="font-mono text-ink">1</span> confirmed answer
            </span>
          </span>{" "}
          <span aria-hidden className={still ? "hidden" : ""}>
            ·
          </span>{" "}
          <span className="inline-flex items-center gap-2">
            <StatusDot kind="unverified" />{" "}
            <span>
              Not billed: <span className="font-mono text-ink">0</span> waiting for a Yes or No
            </span>
          </span>
        </p>
      </section>
      <p className="mt-3 text-xs text-ink-2">A real reply from a test run, 15 Dec 2026</p>
    </div>
  );
}
