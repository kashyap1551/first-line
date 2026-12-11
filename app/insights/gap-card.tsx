import type { Draft, Grade } from "@/lib/gap-draft";
import type { Gap } from "@/lib/gaps";
import { INSIGHTS } from "@/lib/insights-copy";
import { WrongNote } from "./wrong-note";

// One gap group: the customers' questions and, when there is one, the draft article.
// There is no publish button, on purpose.

export type CheckedDraft = Draft & { grade?: Grade };

export function GapCard({
  number,
  gap,
  titles,
  draft,
}: {
  number: number;
  gap: Gap;
  titles: Record<string, string>;
  draft?: CheckedDraft;
}) {
  const copy = INSIGHTS.gaps;
  const heading = copy.group(number, gap.questions.length);
  const article = (id: string) => `${id} ${titles[id] ?? ""}`.trim();

  return (
    <article className="rounded-card border border-line bg-surface p-4 shadow-sm dark:shadow-none">
      <h3 className="text-sm font-semibold">{heading}</h3>
      <ul className="mt-2 flex flex-col gap-2">
        {gap.questions.map((q) => (
          <li key={q.id}>
            <p className="text-sm break-words">{q.question}</p>
            <p className="text-xs text-ink-2">
              {copy.closest}: {q.closest ? article(q.closest) : copy.noArticle}
            </p>
          </li>
        ))}
      </ul>

      {draft ? (
        <div className="mt-3 border-t border-line pt-3">
          <p className="inline-block rounded border border-line px-2 py-0.5 text-xs font-semibold">{copy.draft}</p>
          <h4 className="mt-2 text-sm font-semibold">{draft.title}</h4>
          <p className="mt-1 text-xs text-ink-2">{copy.draftNote}</p>
          <ul className="mt-2 flex flex-col gap-2">
            {draft.facts.map((fact, i) => {
              const doubt = draft.grade?.flagged.find((f) => f.number === i + 1);
              return (
                <li key={i} className="text-sm">
                  <p>{fact.sentence}</p>
                  <p className="text-xs text-ink-2">
                    {copy.source}: {article(fact.article_id)} · “{fact.quote}”
                  </p>
                  {doubt && <p className="text-xs font-medium">{copy.doubt(doubt.words)}</p>}
                </li>
              );
            })}
          </ul>
          {draft.to_fill_in.length > 0 && (
            <>
              <p className="mt-3 text-xs font-semibold">{copy.fillIn}</p>
              <ul className="mt-1 list-disc pl-5 text-sm">
                {draft.to_fill_in.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </>
          )}
          {draft.removed.facts > 0 && <p className="mt-2 text-xs text-ink-2">{copy.removed(draft.removed.facts)}</p>}
        </div>
      ) : (
        <p className="mt-3 text-xs text-ink-2">{copy.noDraft}</p>
      )}

      <WrongNote item={gap.id} about={heading} />
    </article>
  );
}
