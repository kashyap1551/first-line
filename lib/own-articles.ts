// Step 124: "Try it with your own articles". How a visitor's text becomes help articles, in the
// browser. Plain code only: no AI, no network, nothing logged. Words for visitors are DRAFT.

import { splitSentences } from "./quote";

export const LIMITS = {
  articles: 20,
  characters: 40_000,
  /** One article. Longer ones are split: at most five go to the AI with a question. */
  article: 4_000,
  title: 120,
  fileBytes: 200_000,
} as const;

export type Draft = { title: string; body: string };
export type OwnArticle = Draft & { id: string };
/** `next` numbers the next article, so a number is never used twice. */
export type ArticleSet = { next: number; articles: OwnArticle[] };
export type Parsed = { articles: Draft[]; problems: string[] };

/** The characters that count towards the limit: titles and texts. */
export const size = (list: readonly Draft[]) => list.reduce((n, a) => n + a.title.length + a.body.length, 0);

const NOT_TEXT = "This doesn't look like text. It may be a picture, a PDF or a Word file: copy the words on the page instead.";
const WEB_CODE = "This looks like a web page's code. Copy the text you see on the page instead.";
const PICTURES = "Pictures can't be used, so they were left out.";
const NOT_WORDS = "These don't look like real words, so nothing was used.";

/** Control characters other than tab and line breaks, and the mark for a letter that couldn't be read. */
const UNREADABLE = /[^\P{Cc}\t\n\r]|\uFFFD/gu;

function looksBinary(text: string): boolean {
  if (text.startsWith("%PDF") || text.startsWith("PK\u0003\u0004") || text.includes("\u0000")) return true;
  return (text.match(UNREADABLE)?.length ?? 0) > text.length / 100;
}

/**
 * Keyboard mashing (Step 129): most of the words in Latin letters have no vowel, or five consonants
 * in a row. Short forms in capitals don't count. Each word counts once, so one odd word, however
 * often it stands there, is never enough. Real text in German stays far below half.
 */
function looksMashed(text: string): boolean {
  const words = [...new Set((text.match(/\p{Script=Latin}{3,}/gu) ?? []).filter((word) => word !== word.toUpperCase()))];
  const odd = words.filter((word) => {
    const plain = word.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
    return !/[aeiouyøæœı]/.test(plain) || /[^aeiouyøæœı]{5}/.test(plain);
  });
  return odd.length >= 2 && odd.length > words.length / 2;
}

/** Common short German words that English and French texts hardly have. */
const GERMAN = /^(der|die|das|und|ist|nicht|ein|eine|einen|sie|mit|für|auf|den|dem|zu|zum|wir|oder|werden|können|kann|unter|nach|bei)$/;

/**
 * Whether a text is mostly German (Step 131): at least three such words, and one word in six.
 * Only to say early that FirstLine answers in English; nothing is refused.
 */
export function looksGerman(text: string): boolean {
  const words = text.toLowerCase().match(/\p{L}+/gu) ?? [];
  const found = words.filter((word) => GERMAN.test(word)).length;
  return found >= 3 && found * 6 >= words.length;
}

const looksLikeWebCode = (text: string) =>
  /<!doctype html|<html[\s>]/i.test(text) || (text.match(/<\/(p|div|span|li|h[1-6]|a|ul|ol|table|tr|td)>/gi)?.length ?? 0) >= 3;

const LIST_ITEM = /^\s*(?:[-*•‣◦]|\d{1,3}[.)])\s+/;
const BULLET = /^\s*[-*•‣◦]\s+/;
const MARKDOWN_HEADING = /^ {0,3}#{1,6}\s+(.*?)[\s#]*$/;
const RULE_LINE = /^\s*([-*_=])(\s*\1){2,}\s*$/;
const ENDS_SENTENCE = /[.!?:]["'”’)\]]*$/;
const HAS_END_MARK = /[.!?:;,]["'”’)\]]*$/;
const QUESTION_PREFIX = /^(?:q|question)\s*\d*\s*[:.)]\s+/i;
const ANSWER_PREFIX = /^\s*(?:A|Answer)\s*[:.)]\s+/;

/** Markdown marks that would end up in a quote: bold, code and links keep their words only. */
const withoutMarks = (text: string) =>
  text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__)(?=\S)(.+?)(?<=\S)\1/g, "$2")
    .replace(/`([^`]*)`/g, "$1");

function cutTitle(title: string, max: number = LIMITS.title): string {
  return title.length <= max ? title : `${title.slice(0, max - 1)}…`;
}

const cleanTitle = (title: string) => cutTitle(withoutMarks(title).replace(/[\s:]+$/, "").trim());

/** A title for a text that has none: its first sentence, cut at a word after about 60 characters. */
function firstWords(body: string): string {
  const sentence = splitSentences(body)[0] ?? "";
  if (sentence.length <= 60) return sentence;
  const cut = sentence.slice(0, 60);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 20 ? cut.lastIndexOf(" ") : 59)}…`;
}

/** The text of one article, made ready to be quoted sentence by sentence. */
function tidy(lines: string[]): string {
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trimEnd();
    if (line.trim() === "") {
      if (out.length > 0 && out.at(-1) !== "") out.push("");
      continue;
    }
    let text = withoutMarks(line.replace(BULLET, "").replace(ANSWER_PREFIX, "")).trim();
    const next = lines[i + 1];
    // A line that ends a paragraph or a list entry is a sentence, with or without its full stop.
    if (text !== "" && !HAS_END_MARK.test(text) && (next === undefined || next.trim() === "" || LIST_ITEM.test(next))) text += ".";
    out.push(text);
  }
  return out.join("\n").trim();
}

/** A line a copied web page has around its text: a copyright line, or links side by side. */
const isPageChrome = (line: string) => {
  const text = line.trim();
  if (text.startsWith("©")) return true;
  return !/^[|#]/.test(text) && !/[.!?]/.test(text) && text.split(/\s[|·]\s/).length >= 3;
};

/** The text without such lines at its very top and bottom, and the lines taken off. */
function withoutPageChrome(text: string): { text: string; left: string[] } {
  const lines = text.split("\n");
  const taken: number[] = [];
  for (const indexes of [lines.keys(), [...lines.keys()].reverse()]) {
    for (const i of indexes) {
      if (lines[i].trim() === "") continue;
      if (!isPageChrome(lines[i])) break;
      taken.push(i);
    }
  }
  const gone = new Set(taken);
  return { text: lines.filter((_, i) => !gone.has(i)).join("\n"), left: [...gone].sort((a, b) => a - b).map((i) => lines[i].trim()) };
}

type Section = { title: string | null; lines: string[] };

/** Whether line `i` of a text without Markdown headings is a heading, and its words. */
function plainHeading(lines: string[], i: number): string | null {
  const text = lines[i].trim();
  if (text === "" || LIST_ITEM.test(lines[i])) return null;
  const next = lines.slice(i + 1).find((line) => line.trim() !== "");
  if (next === undefined) return null;
  if (QUESTION_PREFIX.test(text)) return text.replace(QUESTION_PREFIX, "");
  const before = i === 0 ? "" : lines[i - 1].trim();
  const afterBlank = before === "";
  if (text.endsWith("?") && text.length <= LIMITS.title && (afterBlank || ENDS_SENTENCE.test(before))) return text;
  const short = text.length <= 80 && text.split(/\s+/).length <= 10 && !/[.!?,;]$/.test(text);
  const hasText = (lines[i + 1] ?? "").trim() !== "" || ENDS_SENTENCE.test(next.trim()) || LIST_ITEM.test(next);
  return short && afterBlank && hasText ? text : null;
}

function sections(text: string): Section[] {
  let lines = text.split("\n");
  // "Title" with === or --- under it is a Markdown heading too.
  lines = lines.flatMap((line, i) => {
    const under = lines[i + 1] ?? "";
    if (/^\s*(=+|-{3,})\s*$/.test(under) && line.trim() !== "" && line.length <= LIMITS.title && !HAS_END_MARK.test(line.trim())) {
      return [`# ${line.trim()}`];
    }
    return RULE_LINE.test(line) ? [""] : [line];
  });
  const markdown = lines.some((line) => MARKDOWN_HEADING.test(line));
  const found: Section[] = [{ title: null, lines: [] }];
  for (let i = 0; i < lines.length; i++) {
    const heading = markdown ? (MARKDOWN_HEADING.exec(lines[i])?.[1] ?? null) : plainHeading(lines, i);
    if (heading === null) found.at(-1)!.lines.push(lines[i]);
    else found.push({ title: heading, lines: [] });
  }
  return found;
}

/** Pieces of at most LIMITS.article characters: at paragraphs, then sentences, then words. */
function parts(body: string): string[] {
  if (body.length <= LIMITS.article) return [body];
  const units = body.split(/\n\n+/).flatMap((paragraph) => {
    if (paragraph.length <= LIMITS.article) return [{ text: paragraph, gap: "\n\n" }];
    const sentences = paragraph.split(/(?<=[.!?])\s+/);
    return sentences.flatMap((sentence, i) => {
      const gap = i === 0 ? "\n\n" : " ";
      if (sentence.length <= LIMITS.article) return [{ text: sentence, gap }];
      const words = sentence.match(new RegExp(`[\\s\\S]{1,${LIMITS.article}}(?=\\s|$)|[\\s\\S]{1,${LIMITS.article}}`, "g"))!;
      return words.map((piece) => ({ text: piece.trim(), gap }));
    });
  });
  const out: string[] = [];
  let current = "";
  for (const { text, gap } of units) {
    const joined = current === "" ? text : `${current}${gap}${text}`;
    if (joined.length <= LIMITS.article) current = joined;
    else {
      out.push(current);
      current = text;
    }
  }
  return [...out, current].filter((part) => part !== "");
}

/**
 * A pasted text, split into articles by its headings. `name` titles a text that has no heading
 * at all (the file's name). `page` takes a copied page's menu and footer off.
 */
export function articlesFromText(raw: string, name?: string, page = true): Parsed {
  const nothing = (why: string): Parsed => ({ articles: [], problems: [why] });
  if (raw.trim() === "") return nothing("There is no text to use.");
  if (looksBinary(raw)) return nothing(NOT_TEXT);
  if (looksLikeWebCode(raw)) return nothing(WEB_CODE);
  if (!/\p{L}{2}/u.test(raw)) return nothing("There are no words in this text.");
  if (looksMashed(raw)) return nothing(NOT_WORDS);

  const problems: string[] = [];
  let text = raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").replaceAll("\t", " ").replace(UNREADABLE, "").normalize("NFC");
  const withoutPictures = text.replace(/!\[[^\]]*\]\([^)]*\)|<img\b[^>]*>/gi, "");
  if (withoutPictures !== text) problems.push(PICTURES);
  text = withoutPictures;
  if (page) {
    const stripped = withoutPageChrome(text);
    text = stripped.text;
    if (stripped.left.length > 0) {
      problems.push(`Left out as a page's menu or footer: ${stripped.left.map((line) => `"${cutTitle(line, 80)}"`).join(", ")}.`);
    }
  }

  const found = sections(text);
  const onlyOne = found.length === 1;
  const articles = found.flatMap((section) => {
    const body = tidy(section.lines);
    const heading = section.title === null ? null : cleanTitle(section.title);
    if (!/[\p{L}\p{N}]/u.test(body)) {
      if (heading) problems.push(`"${heading}" was not used: it has a title but no text.`);
      return [];
    }
    const title = heading || cleanTitle((onlyOne && name) || firstWords(body));
    const pieces = parts(body);
    if (pieces.length === 1) return [{ title, body }];
    return pieces.map((piece, i) => {
      const suffix = ` (part ${i + 1})`;
      return { title: `${cutTitle(title, LIMITS.title - suffix.length)}${suffix}`, body: piece };
    });
  });
  if (articles.length === 0 && problems.length === 0) problems.push("There are no words in this text.");
  return { articles, problems };
}

/** The rows of a CSV text, or null when a quote is never closed. */
function csvRows(text: string, delimiter: string): string[][] | null {
  const rows: string[][] = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const row = rows.at(-1)!;
    if (quoted) {
      if (char !== '"') row[row.length - 1] += char;
      else if (text[i + 1] === '"') {
        row[row.length - 1] += '"';
        i++;
      } else quoted = false;
    } else if (char === '"' && row.at(-1)!.trim() === "") {
      row[row.length - 1] = "";
      quoted = true;
    } else if (char === delimiter) row.push("");
    else if (char === "\n") rows.push([""]);
    else row[row.length - 1] += char;
  }
  return quoted ? null : rows;
}

const TITLE_NAMES = ["title", "question", "heading", "topic"];
const TEXT_NAMES = ["text", "answer", "body", "content"];

/** A CSV table: one article for each row, with a title column and a text column. */
export function articlesFromCsv(raw: string): Parsed {
  if (raw.trim() === "") return { articles: [], problems: ["There is no text to use."] };
  if (looksBinary(raw)) return { articles: [], problems: [NOT_TEXT] };
  const text = raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").replace(UNREADABLE, "").normalize("NFC");
  const firstLine = text.split("\n")[0];
  const delimiter = firstLine.split(";").length > firstLine.split(",").length ? ";" : ",";
  const rows = csvRows(text, delimiter);
  if (!rows) return { articles: [], problems: ["The table has a quotation mark that is never closed, so nothing was used."] };

  const names = rows[0].map((cell) => cell.trim().toLowerCase());
  const titleAt = names.findIndex((n) => TITLE_NAMES.includes(n));
  const textAt = names.findIndex((n) => TEXT_NAMES.includes(n));
  const header = titleAt >= 0 && textAt >= 0;

  const problems: string[] = [];
  const articles: Draft[] = [];
  const skipped: number[] = [];
  const crooked: number[] = [];
  rows.forEach((row, i) => {
    if ((header && i === 0) || row.every((cell) => cell.trim() === "")) return;
    if (header && row.slice(names.length).some((cell) => cell.trim() !== "")) return crooked.push(i + 1);
    const title = (header ? row[titleAt] : row[0]) ?? "";
    const body = (header ? row[textAt] : row.slice(1).join(delimiter)) ?? "";
    if (title.trim() === "" || body.trim() === "") return skipped.push(i + 1);
    const made = articlesFromText(`# ${title.trim().replaceAll("\n", " ")}\n${body.replace(/^(\s*)#/gm, "$1")}`, undefined, false);
    articles.push(...made.articles);
    problems.push(...made.problems);
  });
  const rowList = (numbers: number[]) =>
    numbers.length === 1
      ? `Row ${numbers[0]} was`
      : `Rows ${numbers.slice(0, 5).join(", ")}${numbers.length > 5 ? ` and ${numbers.length - 5} more` : ""} were`;
  if (skipped.length > 0) problems.push(`${rowList(skipped)} not used: ${skipped.length === 1 ? "it needs" : "they need"} a title and a text.`);
  if (crooked.length > 0) problems.push(`${rowList(crooked)} not used: more columns than the first row. Put quotation marks around a text that has commas.`);
  return { articles, problems };
}

/** Text from a file: UTF-8, or else the older Windows encoding (German letters from Excel). */
function decode(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

export function articlesFromFile(name: string, bytes: Uint8Array): Parsed {
  const refuse = (why: string): Parsed => ({ articles: [], problems: [`"${name}" was not used: ${why}`] });
  const kind = /\.(txt|md|markdown|csv)$/i.exec(name)?.[1].toLowerCase();
  if (!kind) return refuse("only .txt, .md and .csv files can be read.");
  if (bytes.length === 0) return refuse("it is empty.");
  if (bytes.length > LIMITS.fileBytes) return refuse("it is bigger than 200 KB.");
  const stem = name.replace(/\.[^.]*$/, "").replace(/[-_]+/g, " ").trim();
  const parsed = kind === "csv" ? articlesFromCsv(decode(bytes)) : articlesFromText(decode(bytes), stem);
  return { articles: parsed.articles, problems: parsed.problems.map((problem) => `"${name}": ${problem}`) };
}

const number = (n: number) => n.toLocaleString("en-GB");

/** Adds as many of the new articles as the limits allow, and says which were left out and why. */
export function addArticles(set: ArticleSet, drafts: readonly Draft[]): { set: ArticleSet; added: number; problems: string[] } {
  const articles = [...set.articles];
  let next = set.next;
  const problems: string[] = [];
  const noRoom: string[] = [];
  /** Split articles one part of which did not fit: the parts after it stay out too. */
  const cutOff = new Set<string>();
  for (const { title, body } of drafts) {
    const split = /^(.*) \(part (\d+)\)$/.exec(title);
    if (split && cutOff.has(split[1])) continue;
    const length = title.length + body.length;
    const left = LIMITS.characters - size(articles);
    if (articles.some((a) => a.title === title && a.body === body)) problems.push(`"${title}" is already in your list.`);
    else if (articles.length >= LIMITS.articles) noRoom.push(title);
    else if (length > left && split) {
      cutOff.add(split[1]);
      problems.push(`"${split[1]}" is cut off: part ${split[2]} and the parts after it were not added, because there is no room left for them.`);
    } else if (length > left) {
      problems.push(`"${title}" was not added: it has ${number(length)} characters and only ${number(left)} are left of ${number(LIMITS.characters)}.`);
    } else articles.push({ id: `A${String(next++).padStart(2, "0")}`, title, body });
  }
  if (noRoom.length === 1) problems.push(`1 article was not added: there is room for ${LIMITS.articles} in all. It is "${noRoom[0]}".`);
  if (noRoom.length > 1) {
    problems.push(`${noRoom.length} articles were not added: there is room for ${LIMITS.articles} in all. The first one left out is "${noRoom[0]}".`);
  }
  return { set: { next, articles }, added: articles.length - set.articles.length, problems };
}
