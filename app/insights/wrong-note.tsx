"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { createNoteStore, NOTE_MAX, NOTES_KEY } from "@/lib/insight-notes";
import { INSIGHTS } from "@/lib/insights-copy";

// "This is wrong": a note on something the AI or the code produced. Kept in this browser.

const store = createNoteStore(() => window.localStorage);

function subscribe(onChange: () => void) {
  const unsubscribe = store.subscribe(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key === NOTES_KEY || e.key === null) store.reload();
  };
  window.addEventListener("storage", onStorage);
  // The page may have been left and visited again, after "Clear demo data".
  store.reload();
  return () => {
    unsubscribe();
    window.removeEventListener("storage", onStorage);
  };
}

const BUTTON =
  "rounded-lg border border-line bg-surface px-3 py-1 text-xs font-medium text-ink hover:border-accent focus-visible:outline-2 focus-visible:outline-accent";

export function WrongNote({ item, about }: { item: string; about: string }) {
  const notes = useSyncExternalStore(subscribe, store.load, () => null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const fieldId = useId();
  if (notes === null) return null;
  const saved = notes[item];
  const copy = INSIGHTS.wrong;

  if (open) {
    return (
      <form
        className="mt-2 flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          store.save(item, text, new Date().toISOString());
          setOpen(false);
        }}
      >
        <label htmlFor={fieldId} className="text-xs font-medium">
          {copy.field}
        </label>
        <textarea
          id={fieldId}
          value={text}
          maxLength={NOTE_MAX}
          rows={2}
          onChange={(e) => setText(e.target.value)}
          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-2 focus:outline-accent"
        />
        <div className="flex gap-2">
          <button type="submit" className={BUTTON}>
            {copy.save}
          </button>
          <button type="button" className={BUTTON} onClick={() => setOpen(false)}>
            {copy.cancel}
          </button>
        </div>
      </form>
    );
  }

  const edit = () => {
    setText(saved?.note ?? "");
    setOpen(true);
  };

  if (saved) {
    return (
      <div className="mt-2 text-xs text-ink-2">
        <p>
          {copy.saved} <span className="text-ink">{saved.note}</span>
        </p>
        <div className="mt-1 flex gap-2">
          <button type="button" className={BUTTON} onClick={edit}>
            {copy.edit}
          </button>
          <button type="button" className={BUTTON} onClick={() => store.save(item, "", new Date().toISOString())}>
            {copy.remove}
          </button>
        </div>
      </div>
    );
  }

  return (
    <button type="button" className={`${BUTTON} mt-2`} aria-label={`${copy.button}: ${about}`} onClick={edit}>
      {copy.button}
    </button>
  );
}
