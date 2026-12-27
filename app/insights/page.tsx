import type { Metadata } from "next";
import draftsFile from "@/content/insights/gap-drafts.json";
import labelsFile from "@/content/insights/topic-labels.json";
import { findGaps } from "@/lib/gaps";
import { articles } from "@/lib/help-centre";
import { titlesById } from "@/lib/help-page";
import { funnel, reasonsByWeek, share, topTopics, WEEKS } from "@/lib/insights";
import { INSIGHTS } from "@/lib/insights-copy";
import { DEMO_CONVERSATIONS } from "@/lib/insights-data";
import type { StatusKind } from "@/lib/status-label";
import type { TopicLabel } from "@/lib/topics";
import { SiteFooter } from "../components/site-footer";
import { SiteNav } from "../components/site-nav";
import { StatusBar, StatusDot } from "../components/status";
import { GapCard, type CheckedDraft } from "./gap-card";
import { WrongNote } from "./wrong-note";

// The team's dashboard (Step 93). Every number is counted here by code from the demo set;
// the labels and drafts come from files made by a separate script. No AI is asked here.

export const metadata: Metadata = { title: "Insights · FirstLine demo", description: INSIGHTS.subtitle };

const labels = labelsFile.labels as Partial<Record<string, TopicLabel>>;
const drafts = draftsFile.drafts as (CheckedDraft & { gapId: string })[];

const CARD = "rounded-card border border-line bg-surface p-4 shadow-sm dark:shadow-none";

function BarRow({ label, value, percent, kind }: { label: string; value: string; percent: number; kind?: StatusKind }) {
  return (
    <li>
      <p className="flex items-baseline justify-between gap-3 text-sm">
        <span className="inline-flex items-center gap-1.5">
          {kind && <StatusDot kind={kind} />}
          {label}
        </span>
        <span className="font-mono">{value}</span>
      </p>
      <div className="mt-1">
        <StatusBar kind={kind} percent={percent} />
      </div>
    </li>
  );
}

export default function InsightsPage() {
  const f = funnel(DEMO_CONVERSATIONS);
  const stages: { label: string; count: number; kind?: StatusKind }[] = [
    { label: INSIGHTS.funnel.answered, count: f.answered },
    { label: INSIGHTS.funnel.confirmed, count: f.confirmed, kind: "confirmed" },
    { label: INSIGHTS.funnel.handedOver, count: f.handedOver, kind: "handover" },
    { label: INSIGHTS.funnel.unverified, count: f.unverified, kind: "unverified" },
  ];
  const labelled = DEMO_CONVERSATIONS.some((c) => labels[c.id]);
  const topics = topTopics(DEMO_CONVERSATIONS, labels);
  const reasons = reasonsByWeek(DEMO_CONVERSATIONS);
  const mostInAWeek = Math.max(1, ...reasons.flatMap((r) => r.weeks));
  const gaps = findGaps(DEMO_CONVERSATIONS, articles);
  const titles = titlesById(articles);

  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <SiteNav current="/insights" />
      <main className="mx-auto w-full max-w-4xl px-4 py-8">
        <h1 className="text-2xl font-semibold">{INSIGHTS.title}</h1>
        <p className="mt-1 text-sm text-ink-2">{INSIGHTS.subtitle}</p>
        <p className="mt-2 mb-8 text-sm text-ink-2">{INSIGHTS.demoNote}</p>

        <div className="flex flex-col gap-8">
          <section aria-labelledby="funnel-heading">
            <h2 id="funnel-heading" className="text-lg font-semibold">
              {INSIGHTS.funnel.heading}
            </h2>
            <p className="mt-1 text-xs text-ink-2">{INSIGHTS.funnel.hint}</p>
            <ul className={`${CARD} mt-3 flex flex-col gap-3`}>
              <BarRow label={INSIGHTS.funnel.asked} value={String(f.asked)} percent={100} />
              {stages.map((s) => (
                <BarRow
                  key={s.label}
                  label={s.label}
                  value={`${s.count} · ${share(s.count, f.asked)}%`}
                  percent={share(s.count, f.asked)}
                  kind={s.kind}
                />
              ))}
            </ul>
            <p className="mt-2 text-xs text-ink-2">{INSIGHTS.funnel.offTopic(f.offTopic)}</p>
          </section>

          <section aria-labelledby="topics-heading">
            <h2 id="topics-heading" className="text-lg font-semibold">
              {INSIGHTS.topics.heading}
            </h2>
            {labelled ? (
              <>
                <p className="mt-1 text-xs text-ink-2">{INSIGHTS.topics.how}</p>
                <ul className={`${CARD} mt-3 flex flex-col gap-3`}>
                  {topics.map((t) => (
                    <BarRow
                      key={t.topic ?? ""}
                      label={t.topic ?? INSIGHTS.topics.unlabelled}
                      value={String(t.count)}
                      percent={share(t.count, f.asked)}
                    />
                  ))}
                </ul>
                <details className="mt-3">
                  <summary className="cursor-pointer py-1 text-sm font-medium">{INSIGHTS.topics.each}</summary>
                  <ul className="mt-2 flex flex-col gap-3">
                    {DEMO_CONVERSATIONS.map((c) => (
                      <li key={c.id} className="text-sm">
                        <p className="break-words">{c.question}</p>
                        <p className="text-xs text-ink-2">
                          {labels[c.id] ? `${labels[c.id]!.label} · “${labels[c.id]!.quote}”` : INSIGHTS.topics.unlabelled}
                        </p>
                        {labels[c.id] && <WrongNote item={`topic-${c.id}`} about={c.question} />}
                      </li>
                    ))}
                  </ul>
                </details>
              </>
            ) : (
              <p className="mt-1 text-sm text-ink-2">{INSIGHTS.topics.notRun}</p>
            )}
          </section>

          <section aria-labelledby="reasons-heading">
            <h2 id="reasons-heading" className="text-lg font-semibold">
              {INSIGHTS.reasons.heading}
            </h2>
            {/* Focusable, so a keyboard can scroll it on a narrow screen. */}
            <div className={`${CARD} mt-3 overflow-x-auto`} tabIndex={0} role="group" aria-labelledby="reasons-heading">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="text-ink-2">
                    <th scope="col" className="py-1 pr-2 font-medium">
                      {INSIGHTS.reasons.reason}
                    </th>
                    {WEEKS.map((week) => (
                      <th key={week} scope="col" className="px-1 py-1 font-medium">
                        {week}
                      </th>
                    ))}
                    <th scope="col" className="py-1 pl-2 font-medium">
                      {INSIGHTS.reasons.total}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {reasons.map((r) => (
                    <tr key={r.reason} className="border-t border-line">
                      <th scope="row" className="py-2 pr-2 font-normal">
                        {r.label}
                      </th>
                      {r.weeks.map((n, i) => (
                        <td key={WEEKS[i]} className="px-1 py-2 align-top">
                          <span className="font-mono">{n}</span>
                          <div className="mt-1 min-w-8">
                            <StatusBar kind="handover" percent={share(n, mostInAWeek)} />
                          </div>
                        </td>
                      ))}
                      <td className="py-2 pl-2 align-top font-mono font-semibold">{r.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="gaps-heading">
            <h2 id="gaps-heading" className="text-lg font-semibold">
              {INSIGHTS.gaps.heading}
            </h2>
            <p className="mt-1 text-sm text-ink-2">{INSIGHTS.gaps.intro}</p>
            <div className="mt-3 flex flex-col gap-3">
              {gaps.length === 0 && <p className="text-sm text-ink-2">{INSIGHTS.gaps.none}</p>}
              {gaps.map((gap, i) => (
                <GapCard key={gap.id} number={i + 1} gap={gap} titles={titles} draft={drafts.find((d) => d.gapId === gap.id)} />
              ))}
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
