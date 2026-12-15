import { describe, expect, it } from "vitest";
import { createEventStore, type StorageLike } from "../lib/chat-store";
import { createNoteStore, NOTES_KEY } from "../lib/insight-notes";

// Step 93: the "This is wrong" note is saved, in this browser only.

function memory(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}
const AT = "2026-12-11T10:00:00.000Z";

describe("notes", () => {
  it("saves a note and reads it back after a reload", () => {
    const storage = memory();
    createNoteStore(() => storage).save("gap-C49", "  This is not a gap.  ", AT);
    expect(createNoteStore(() => storage).load()).toEqual({ "gap-C49": { note: "This is not a gap.", at: AT } });
  });

  it("cuts a note to 500 characters, and an empty note removes it", () => {
    const storage = memory();
    const notes = createNoteStore(() => storage);
    notes.save("topic-C01", "x".repeat(600), AT);
    expect(notes.load()["topic-C01"].note).toHaveLength(500);
    notes.save("topic-C01", "   ", AT);
    expect(notes.load()).toEqual({});
  });

  it("ignores broken stored data and failing storage", () => {
    const storage = memory();
    storage.data.set(NOTES_KEY, '{"a":{"note":7}}');
    expect(createNoteStore(() => storage).load()).toEqual({});
    const failing = createNoteStore(() => {
      throw new Error("blocked");
    });
    expect(() => failing.save("a", "b", AT)).not.toThrow();
    expect(failing.load()).toEqual({ a: { note: "b", at: AT } });
  });

  it("Clear demo data deletes the notes too", () => {
    const storage = memory();
    createNoteStore(() => storage).save("gap-C49", "no", AT);
    createEventStore(() => storage).clearAll();
    expect(storage.data.has(NOTES_KEY)).toBe(false);
  });
});
