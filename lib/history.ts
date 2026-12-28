import "./no-eval";
import { z } from "zod";

// The chat's memory (Step 84, owner decision 8 Dec): the widget sends the last 2
// turns of the same chat with a new question, and the server refuses anything
// else. Nothing is stored on the server and nothing here is ever logged.

export const HISTORY_TURNS = 2;
export const HISTORY_CHARS = 300;

/** One earlier turn: what the customer wrote, what the bot said, and whether that was an AI answer. */
export type Turn = { question: string; reply: string; answered: boolean };

// A control character other than a tab or a line break: not plain text.
const CONTROL = /[^\P{Cc}\t\n\r]/u;

const field = z
  .string()
  .max(HISTORY_CHARS)
  .refine((text) => !CONTROL.test(text));
const HistorySchema = z
  .array(z.strictObject({ question: field, reply: field, answered: z.boolean() }))
  .max(HISTORY_TURNS);

/** The history a browser sent, or null when it is not valid. */
export function readHistory(value: unknown): Turn[] | null {
  const parsed = HistorySchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/**
 * A text made ready to send: control characters become spaces, then at most
 * HISTORY_CHARS characters, without splitting an emoji in half.
 */
export function forHistory(text: string): string {
  const cut = text.replace(new RegExp(CONTROL, "gu"), " ").slice(0, HISTORY_CHARS);
  return /[\uD800-\uDBFF]$/.test(cut) ? cut.slice(0, -1) : cut;
}
