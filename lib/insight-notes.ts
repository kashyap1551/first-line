import type { StorageLike } from "./chat-store";

// The "This is wrong" notes on the Insights page (Step 93). Kept in this browser only,
// like the rest of the demo's record, and deleted by "Clear demo data". Never sent.

export const NOTES_KEY = "firstline:v1:insight-notes";
export const NOTE_MAX = 500;

export type Note = { note: string; at: string };
export type Notes = Record<string, Note>;

function parseStored(raw: string | null): Notes {
  const json: unknown = raw === null ? {} : JSON.parse(raw);
  if (typeof json !== "object" || json === null || Array.isArray(json)) return {};
  return Object.fromEntries(
    Object.entries(json).filter(
      (entry): entry is [string, Note] => typeof entry[1]?.note === "string" && typeof entry[1]?.at === "string",
    ),
  );
}

/** When storage fails, the notes live in memory only. */
export function createNoteStore(getStorage: () => StorageLike | undefined) {
  let memory: Notes | null = null;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());

  function read(): Notes {
    try {
      return parseStored(getStorage()?.getItem(NOTES_KEY) ?? null);
    } catch {
      return {};
    }
  }

  return {
    load(): Notes {
      memory ??= read();
      return memory;
    },
    /** Saves the note about one item; an empty note removes it. */
    save(item: string, text: string, at: string) {
      const note = text.trim().slice(0, NOTE_MAX);
      const next = { ...this.load() };
      if (note === "") delete next[item];
      else next[item] = { note, at };
      memory = next;
      try {
        getStorage()?.setItem(NOTES_KEY, JSON.stringify(next));
      } catch {
        // Memory only.
      }
      notify();
    },
    reload() {
      memory = null;
      notify();
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
