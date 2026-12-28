"use client";

import { useId, useMemo, useState, useSyncExternalStore } from "react";
import type { Article } from "@/lib/content";
import { priceNotesById, titlesById } from "@/lib/help-page";
import { addArticles, articlesFromFile, articlesFromText, LIMITS, looksGerman, size, type OwnArticle, type Parsed } from "@/lib/own-articles";
import { OWN } from "@/lib/own-copy";
import { EXAMPLE_TEXT } from "@/lib/own-example";
import { OWN_CATEGORY } from "@/lib/own-request";
import { useCited } from "../components/cited";
import { ChatWidget } from "../demo/chat-widget";
import { TeamInbox } from "../team/team-inbox";
import { BillingView } from "../team/billing/billing-view";
import { OwnRecords } from "../components/own-provider";
import { articleStore, ownEvents as events } from "../components/own-records";

// The decisions are in lib/ (tested). This file only draws them. Everything the visitor adds is
// kept in this tab's sessionStorage, and nothing here sends it anywhere: only the chat does, and
// only the articles picked for a question.

const PRIMARY =
  "rounded-lg bg-accent px-4 py-1.5 max-lg:min-h-11 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-2";
const SECONDARY =
  "rounded-lg border border-accent px-3 py-1.5 max-lg:min-h-11 text-sm font-semibold text-accent hover:bg-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const QUIET = "py-1 max-lg:min-h-11 text-sm text-ink-2 underline underline-offset-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent";
const FIELD =
  "w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-accent focus:outline-2 focus:outline-accent aria-invalid:border-danger";
const CARD = "rounded-card border border-line bg-surface p-4 shadow-sm dark:shadow-none";

type Report = { added: number; problems: string[] };

/** Splits, adds what fits, and says what happened. */
function addParsed(parsed: Parsed[]): Report & { allFit: boolean } {
  const drafts = parsed.flatMap((p) => p.articles);
  const result = addArticles(articleStore.load(), drafts);
  articleStore.save(result.set);
  // Said once for the lot, however many files it was (Step 131).
  const german = result.added > 0 && looksGerman(drafts.map((d) => `${d.title} ${d.body}`).join(" ")) ? [OWN.german] : [];
  return { added: result.added, problems: [...german, ...parsed.flatMap((p) => p.problems), ...result.problems], allFit: result.problems.length === 0 };
}

function AddPanel({ articles }: { articles: OwnArticle[] }) {
  const [text, setText] = useState(() => articleStore.draft());
  const [report, setReport] = useState<Report | null>(null);
  const boxId = useId();
  const hintId = useId();
  const fileId = useId();
  const used = size(articles);

  function keep(value: string) {
    setText(value);
    articleStore.saveDraft(value);
  }

  async function chooseFiles(input: HTMLInputElement) {
    const files = [...(input.files ?? [])];
    input.value = "";
    // Never more than one byte past the limit is read, however big the file is.
    const parsed = await Promise.all(
      files.map(async (file) => {
        try {
          return articlesFromFile(file.name, new Uint8Array(await file.slice(0, LIMITS.fileBytes + 1).arrayBuffer()));
        } catch {
          return { articles: [], problems: [`"${file.name}" was not used: it could not be read.`] };
        }
      }),
    );
    if (files.length > 0) setReport(addParsed(parsed));
  }

  return (
    <section aria-labelledby="add-heading" className={CARD}>
      <h2 id="add-heading" className="text-lg font-semibold">
        {OWN.addTitle}
      </h2>
      <p className="mt-1 text-sm text-ink-2">{OWN.limits}</p>
      <p className="mt-1 text-sm font-medium text-ink">{OWN.english}</p>

      <label htmlFor={boxId} className="mt-4 block text-sm font-medium">
        {OWN.pasteLabel}
      </label>
      <p id={hintId} className="text-xs text-ink-2">
        {OWN.pasteHint}
      </p>
      <textarea id={boxId} value={text} rows={7} aria-describedby={hintId} onChange={(e) => keep(e.target.value)} className={`mt-1 ${FIELD}`} />
      {text !== "" && (
        <p className="text-xs text-ink-2" role="status">
          {OWN.inBox(text.length)}
          {text.length > LIMITS.characters - used && <span className="block font-semibold text-danger">{OWN.tooMuch}</span>}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={text.trim() === ""}
          className={PRIMARY}
          onClick={() => {
            const done = addParsed([articlesFromText(text)]);
            setReport(done);
            // The box keeps the text unless all of it went in.
            if (done.added > 0 && done.allFit) keep("");
          }}
        >
          {OWN.add}
        </button>
        <button type="button" className={SECONDARY} onClick={() => setReport(addParsed([articlesFromText(EXAMPLE_TEXT)]))}>
          {OWN.example}
        </button>
      </div>
      <p className="mt-1 text-xs text-ink-2">{OWN.exampleHint}</p>

      <label htmlFor={fileId} className="mt-4 block text-sm font-medium">
        {OWN.files}
      </label>
      <p id={`${fileId}-hint`} className="text-xs text-ink-2">
        {OWN.filesHint}
      </p>
      <input
        id={fileId}
        type="file"
        multiple
        accept=".txt,.md,.markdown,.csv"
        aria-describedby={`${fileId}-hint`}
        onChange={(e) => void chooseFiles(e.target)}
        className="mt-1 block w-full max-lg:min-h-11 text-sm text-ink-2 file:mr-3 file:cursor-pointer file:rounded-lg file:border file:border-line file:bg-bg file:px-3 file:py-2 file:text-sm file:text-ink focus-visible:outline-2 focus-visible:outline-accent"
      />

      <p className="mt-4 text-sm text-ink-2">{OWN.used(used, articles.length)}</p>
      {report && (
        <div
          role="status"
          className={`mt-2 rounded-lg border bg-bg px-3 py-2 text-sm text-ink wrap-anywhere ${report.added === 0 ? "border-danger" : "border-line"}`}
        >
          <p className="font-semibold">{OWN.added(report.added)}</p>
          {report.problems.length > 0 && (
            <ul className="mt-1 list-disc pl-5">
              {report.problems.map((problem, i) => (
                <li key={i}>{problem}</li>
              ))}
            </ul>
          )}
          {report.added > 0 && articles.length > 0 && (
            <a href="#ask" className="mt-1 inline-block py-1 text-accent underline underline-offset-2 hover:text-ink lg:hidden">
              {OWN.goAsk}
            </a>
          )}
        </div>
      )}
    </section>
  );
}

function ArticleItem({ article, others, onRemove }: { article: OwnArticle; others: number; onRemove: () => void }) {
  const cited = useCited();
  const here = cited?.article === `own-${article.id}` ? cited : null;
  const [title, setTitle] = useState(article.title);
  const [body, setBody] = useState(article.body);
  const [said, setSaid] = useState<{ text: string; bad: "title" | "body" | null } | null>(null);
  const titleId = useId();
  const bodyId = useId();
  const saidId = useId();

  function save() {
    const next = { title: title.trim(), body: body.trim() };
    if (next.title === "" || next.title.length > LIMITS.title) return setSaid({ text: OWN.needTitle, bad: "title" });
    if (next.body === "" || next.body.length > LIMITS.article) return setSaid({ text: OWN.needBody, bad: "body" });
    const over = others + size([next]) - LIMITS.characters;
    if (over > 0) return setSaid({ text: OWN.noRoom(over), bad: "body" });
    const set = articleStore.load();
    articleStore.save({ ...set, articles: set.articles.map((a) => (a.id === article.id ? { ...a, ...next } : a)) });
    setSaid({ text: OWN.saved, bad: null });
  }

  return (
    <div className="relative">
      <details id={`own-${article.id}`} className="group scroll-mt-4">
        <summary className="flex cursor-pointer list-none items-baseline gap-2 py-3 pr-24 pl-4 hover:bg-bg focus-visible:outline-2 focus-visible:outline-accent">
          <span aria-hidden className="inline-block shrink-0 text-ink-2 transition-transform group-open:rotate-90">
            ›
          </span>
          <span className="shrink-0 font-mono text-xs text-ink-2">{article.id}</span>
          {/* The title wraps beside its number, with the length under it (Step 131). */}
          <span className="min-w-0 flex-1">
            <span className="font-medium wrap-anywhere">{article.title}</span>
            <span className="ml-2 text-xs whitespace-nowrap text-ink-2">{OWN.characters(article.body.length)}</span>
          </span>
        </summary>
        <div className="flex flex-col gap-2 px-4 pb-4">
          {here && (
            <div className="rounded-lg border border-line bg-bg px-3 py-2 text-sm">
              <p className="text-xs font-semibold text-ink-2">{OWN.quoted}</p>
              {here.quotes.map((quote) => (
                <blockquote key={quote} className="mt-1 border-l-2 border-accent pl-3 text-ink-2 wrap-anywhere">
                  {quote}
                </blockquote>
              ))}
              <button
                type="button"
                className={QUIET}
                onClick={() => {
                  // A cleared chat has no such link any more: then to the chat itself.
                  const to = here.from.isConnected ? here.from : document.getElementById("ask");
                  to?.scrollIntoView({ block: "center" });
                  to?.focus({ preventScroll: true });
                }}
              >
                {OWN.back}
              </button>
            </div>
          )}
          <label htmlFor={titleId} className="text-xs font-medium text-ink-2">
            {OWN.titleLabel}
          </label>
          <input id={titleId} value={title} aria-invalid={said?.bad === "title"} aria-describedby={saidId} onChange={(e) => setTitle(e.target.value)} className={`max-lg:min-h-11 ${FIELD}`} />
          <label htmlFor={bodyId} className="text-xs font-medium text-ink-2">
            {OWN.bodyLabel}
          </label>
          <textarea id={bodyId} value={body} rows={6} aria-invalid={said?.bad === "body"} aria-describedby={saidId} onChange={(e) => setBody(e.target.value)} className={FIELD} />
          <p id={saidId} role="status" className={`text-sm ${said?.bad ? "text-danger" : "text-accent"}`}>
            {said?.text}
          </p>
          <div>
            <button type="button" className={SECONDARY} onClick={save}>
              {OWN.save}
            </button>
          </div>
        </div>
      </details>
      {/* Beside the row, not inside it: removing needs no opening (Step 129). */}
      <button type="button" aria-label={OWN.removeNamed(article.title)} className={`absolute top-1.5 right-3 ${QUIET}`} onClick={onRemove}>
        {OWN.remove}
      </button>
    </div>
  );
}

function ArticleList({ articles, onRemovedAll }: { articles: OwnArticle[]; onRemovedAll: () => void }) {
  const [asking, setAsking] = useState(false);
  const [removed, setRemoved] = useState(false);
  /** The article removed last, and where it stood, so that one press can bring it back. */
  const [gone, setGone] = useState<{ article: OwnArticle; at: number } | null>(null);
  // Said until there are articles again.
  if (removed && articles.length > 0) setRemoved(false);
  const total = size(articles);
  const fits = gone !== null && articles.length < LIMITS.articles && total + size([gone.article]) <= LIMITS.characters;

  function remove(article: OwnArticle) {
    const set = articleStore.load();
    setGone({ article, at: set.articles.findIndex((a) => a.id === article.id) });
    articleStore.save({ ...set, articles: set.articles.filter((a) => a.id !== article.id) });
  }

  function bringBack() {
    if (!gone) return;
    const set = articleStore.load();
    articleStore.save({ ...set, articles: set.articles.toSpliced(gone.at, 0, gone.article) });
    setGone(null);
  }
  return (
    <section aria-labelledby="list-heading">
      <h2 id="list-heading" className="text-lg font-semibold">
        {OWN.listTitle}
      </h2>
      {gone && fits && (
        <p role="status" className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-ink">
          <span className="wrap-anywhere">{OWN.gone(gone.article.title)}</span>
          <button type="button" className={QUIET} onClick={bringBack}>
            {OWN.undo}
          </button>
        </p>
      )}
      {articles.length === 0 ? (
        <>
          <p role="status" className="mt-1 text-sm text-accent">
            {removed ? OWN.removed : ""}
          </p>
          <p className="mt-1 rounded-card border border-dashed border-line bg-surface p-4 text-sm text-ink-2">{OWN.listEmpty}</p>
        </>
      ) : (
        <>
          <p className="mt-1 mb-2 text-sm text-ink-2">{OWN.listHint}</p>
          <div className="divide-y divide-line rounded-card border border-line bg-surface shadow-sm dark:shadow-none">
            {articles.map((article) => (
              <ArticleItem key={article.id} article={article} others={total - size([article])} onRemove={() => remove(article)} />
            ))}
          </div>
          <div className="mt-2">
            {asking ? (
              <div role="group" aria-label={OWN.removeAll} className="flex flex-wrap items-center gap-3 text-sm">
                <span>{OWN.removeAllAsk}</span>
                <button
                  type="button"
                  className={QUIET}
                  onClick={() => {
                    articleStore.clearAll();
                    events.clearAll();
                    setAsking(false);
                    setRemoved(true);
                    setGone(null);
                    onRemovedAll();
                  }}
                >
                  {OWN.removeAllYes}
                </button>
                <button type="button" className={QUIET} onClick={() => setAsking(false)}>
                  {OWN.cancel}
                </button>
              </div>
            ) : (
              <button type="button" className={QUIET} onClick={() => setAsking(true)}>
                {OWN.removeAll}
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}

export function OwnView() {
  const set = useSyncExternalStore(articleStore.subscribe, articleStore.load, () => null);
  // A new number after "Remove everything" empties the paste box and its last report too.
  const [round, setRound] = useState(0);
  const articles: Article[] = useMemo(() => (set?.articles ?? []).map((a) => ({ ...a, category: OWN_CATEGORY })), [set]);

  if (set === null) return <p className="min-h-screen text-sm text-ink-2">Loading…</p>;

  return (
    <OwnRecords>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-6">
          <AddPanel key={round} articles={set.articles} />
          {!articleStore.kept() && (
            <p role="status" className="text-sm text-ink-2">
              {OWN.notKept}
            </p>
          )}
          <ArticleList articles={set.articles} onRemovedAll={() => setRound((n) => n + 1)} />
        </div>
        <section id="ask" aria-labelledby="ask-heading" className="min-w-0 scroll-mt-4 lg:sticky lg:top-6 lg:self-start">
          <h2 id="ask-heading" className="mb-2 text-lg font-semibold">
            {OWN.askTitle}
          </h2>
          <ChatWidget titles={titlesById(articles)} priceNotes={priceNotesById(articles)} />
        </section>
      </div>
      <section id="team" aria-labelledby="team-heading" className="mt-10 max-w-3xl scroll-mt-4">
        <h2 id="team-heading" className="mb-3 text-lg font-semibold">
          {OWN.teamTitle}
        </h2>
        <TeamInbox />
      </section>
      <section id="bill" aria-labelledby="own-bill-heading" className="mt-10 max-w-3xl scroll-mt-4">
        <h2 id="own-bill-heading" className="mb-3 text-lg font-semibold">
          {OWN.billTitle}
        </h2>
        <BillingView />
      </section>
    </OwnRecords>
  );
}
