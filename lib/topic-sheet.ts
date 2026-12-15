// The topic pass bar (Step 93): the sheet Chinmay labels by hand, and how it is compared.
// The 40 conversations are picked by code before any AI label exists.

export const SHEET_SIZE = 40;
/** At least 36 of the 40 (90%). docs/AI-UPGRADE.md. */
export const TOPIC_PASS_BAR = 36;

export type SheetRow = { id: string; question: string; earlier?: string };

/** 40 conversations spread evenly over the list. */
export const sheetRows = (list: SheetRow[]): SheetRow[] =>
  Array.from({ length: SHEET_SIZE }, (_, i) => list[Math.floor((i * list.length) / SHEET_SIZE)]).map(
    ({ id, question, earlier }) => ({ id, question, earlier }),
  );

const field = (value: string) => (/[",;\r\n]|^\s|\s$/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);
// The mark at the start tells a spreadsheet the file is UTF-8.
const BOM = "﻿";

export const toCsv = (rows: SheetRow[]) =>
  BOM +
  [
    ["number", "id", "earlier_question", "question", "your_label"],
    ...rows.map((r, i) => [String(i + 1), r.id, r.earlier ?? "", r.question, ""]),
  ]
    .map((cells) => `${cells.map(field).join(",")}\r\n`)
    .join("");

/** Splits spreadsheet text into rows of cells ("quoted" cells may hold separators). */
function cells(text: string, separator: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (char === '"' && cell === "") quoted = true;
    else if (char === separator) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      rows.push([...row, cell]);
      row = [];
      cell = "";
    } else cell += char;
  }
  return cell !== "" || row.length > 0 ? [...rows, [...row, cell]] : rows;
}

/** The filled sheet: each conversation's id and hand label. Comma or semicolon separated. */
export function parseSheet(text: string): { id: string; label: string }[] {
  const whole = text.startsWith(BOM) ? text.slice(1) : text;
  // Numbers can put a table-name line above the columns: start at the line that names them.
  const body = whole.slice(Math.max(0, whole.search(/^.*your_label.*$/m)));
  const separator = body.split(/\r?\n/, 1)[0].includes(";") ? ";" : ",";
  const [header, ...rows] = cells(body, separator);
  const id = header.indexOf("id");
  const label = header.indexOf("your_label");
  if (id === -1 || label === -1) throw new Error('The sheet needs the columns "id" and "your_label"');
  return rows.flatMap((row) => (row[id] ? [{ id: row[id], label: (row[label] ?? "").trim() }] : []));
}

export function agreement(
  ai: Partial<Record<string, { label: string }>>,
  hand: { id: string; label: string }[],
  labels: string[],
) {
  let agree = 0;
  const disagreements: { id: string; hand: string; ai: string | null }[] = [];
  const notFilled: string[] = [];
  const notInList: string[] = [];
  for (const row of hand) {
    const written = row.label.trim();
    const known = labels.find((l) => l.toLowerCase() === written.toLowerCase());
    if (written === "") notFilled.push(row.id);
    else if (!known) notInList.push(row.id);
    const picked = ai[row.id]?.label ?? null;
    if (known && picked === known) agree++;
    else disagreements.push({ id: row.id, hand: written, ai: picked });
  }
  return { agree, of: hand.length, disagreements, notFilled, notInList };
}
