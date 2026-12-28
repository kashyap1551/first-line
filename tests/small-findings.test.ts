import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createEventStore, questionsLeft, STORAGE_KEY, type ChatEvent } from "../lib/chat-store";
import { articlesFromCsv, articlesFromText } from "../lib/own-articles";
import { EXAMPLE_TEXT } from "../lib/own-example";

// Step 129: the small findings of the walk (Step 126). Worked out by hand.

describe("keyboard mashing is not an article", () => {
  const NOT_WORDS = "These don't look like real words, so nothing was used.";

  it.each([
    "asdkjhasd qweqwe zxczxc lkjlkj.", // what the walker typed
    "jfklsdjf sdfsdf dfgdfg",
    "# Help\nsdkfjsd fkjsdhf kjsdhfk sdkjfh.",
  ])("refused: %s", (text) => {
    expect(articlesFromText(text)).toEqual({ articles: [], problems: [NOT_WORDS] });
  });

  it.each([
    "Delivery takes 3 days.",
    "Öffnungszeiten: Montag bis Freitag, 9 bis 18 Uhr.",
    "VPN, DNS and SSL are set up by us.",
    "Angstschweiß ist kein Rückgabegrund für Herbstschluss-Angebote.",
    "Nur 5 € pro Stück.",
    "返品は30日以内です。",
    "Rhythm and myths: Łódź, Smörgåsbord and naïve Zürich.",
    "asdfghjkl is what people type, but this sentence is about passwords.",
  ])("goes in: %s", (text) => {
    expect(articlesFromText(text).articles).toHaveLength(1);
  });

  it("in a table too", () => {
    expect(articlesFromCsv("title,text\nzxcvb,qwrtp sdfgh jklzx").articles).toEqual([]);
  });

  it("the example and the paid test's articles still go in", () => {
    expect(articlesFromText(EXAMPLE_TEXT).articles).toHaveLength(8);
    const dir = join(__dirname, "../content/own-test");
    for (const file of readdirSync(dir).filter((name) => name.endsWith(".md"))) {
      expect(articlesFromText(readFileSync(join(dir, file), "utf8")).articles.length, file).toBeGreaterThan(0);
    }
  });
});

describe("the day's questions, after the record is cleared", () => {
  const NOON = new Date(2026, 11, 28, 12, 0);
  const asked = (id: string, at: Date, outcome: ChatEvent["outcome"] = "answered"): ChatEvent => ({
    id,
    at: at.toISOString(),
    question: "q",
    outcome,
    feedback: null,
  });
  const storage = () => {
    const kept = new Map<string, string>();
    return {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, value),
      removeItem: (key: string) => void kept.delete(key),
    };
  };

  it("a counting record remembers how many were asked today, and only that", () => {
    const tab = storage();
    const store = createEventStore(() => tab, { keepsCount: true });
    // Three questions and one greeting: three count.
    store.save([asked("1", NOON), asked("2", NOON), asked("3", NOON), asked("4", NOON, "smalltalk")]);
    store.clearAll(NOON);
    expect(store.load()).toEqual([]);
    expect(tab.getItem(STORAGE_KEY)).toBeNull();
    expect(store.carried(NOON)).toBe(3);
    expect(questionsLeft(store.load(), NOON, store.carried(NOON))).toBe(17);
    // Two more, cleared again: five. A new store over the same tab (a reload) knows it too.
    store.save([asked("5", NOON), asked("6", NOON)]);
    store.clearAll(NOON);
    expect(createEventStore(() => tab, { keepsCount: true }).carried(NOON)).toBe(5);
    expect(tab.getItem(`${STORAGE_KEY}:asked`)).toBe('{"day":"2026-12-28","n":5}');
  });

  it("the next day it starts at nothing", () => {
    const tab = storage();
    const store = createEventStore(() => tab, { keepsCount: true });
    store.save([asked("1", NOON)]);
    store.clearAll(NOON);
    expect(store.carried(new Date(2026, 11, 29, 0, 1))).toBe(0);
  });

  it("the demo's record keeps nothing after it is cleared, as the privacy page says", () => {
    const tab = storage();
    const store = createEventStore(() => tab);
    store.save([asked("1", NOON)]);
    store.clearAll(NOON);
    expect(store.carried(NOON)).toBe(0);
    expect(tab.getItem(`${STORAGE_KEY}:asked`)).toBeNull();
  });
});
