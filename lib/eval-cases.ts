import { z } from "zod";
import { TOPICS } from "./answer";
import { caseGroup, V3_GROUPS, type EvalCase } from "./eval-score";

// Checks a cases file before a run (Step 79b). An unknown field or value stops
// the eval before any AI call. Error messages name the case and the field only,
// never a question or a value, so a held-out question can't end up in a log.

/** The six hard-rule topics (the AI's topics without "none"). */
const HARD_TOPICS = TOPICS.filter((t) => t !== "none");

const articleIds = z.array(z.string().min(1));

const CaseSchema = z.strictObject({
  id: z.string().min(1),
  question: z.string().min(1),
  expected: z.enum(["answer", "handover", "decline", "smalltalk", "clarify", "partial"]),
  accepted_ids: articleIds,
  rule: z.enum(HARD_TOPICS).nullable(),
  why: z.string(),
  unsure: z.boolean().optional(),
  group: z.enum(V3_GROUPS).optional(),
  kind: z.literal("control").optional(),
  parts: z.array(articleIds.min(1)).min(2).optional(),
  history: z.array(z.strictObject({ question: z.string().min(1), reply: z.string().min(1) })).min(1).optional(),
  topic: z.enum(HARD_TOPICS).optional(),
  urgent: z.boolean().optional(),
});

const FileSchema = z.strictObject({
  note: z.string().optional(),
  cases: z.array(z.unknown()).min(1),
});

/** One line per problem zod found: the field's name, never its value. */
const problems = (error: z.ZodError) => [
  ...new Set(
    error.issues.flatMap((issue) =>
      issue.code === "unrecognized_keys" && issue.path.length === 0
        ? issue.keys.map((key) => `unknown field "${key}"`)
        : [`"${String(issue.path[0] ?? "case")}" is missing or has a value that is not allowed`],
    ),
  ),
];

/** The cases of a cases file's text, or what is wrong with it. */
export function readCases(text: string): { cases: EvalCase[] } | { error: string } {
  const invalid = (found: string[]) => ({ error: `The cases file is not valid: ${found.join("; ")}.` });

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    // Not the parser's own message: it quotes the file.
    return { error: "The cases file is not valid JSON." };
  }
  const file = FileSchema.safeParse(json);
  if (!file.success) return invalid(problems(file.error));

  const found: string[] = [];
  const seen = new Set<string>();
  file.data.cases.forEach((raw, i) => {
    const id = typeof raw === "object" && raw !== null && "id" in raw ? raw.id : undefined;
    // Only an id-shaped id is repeated back.
    const who = typeof id === "string" && /^[A-Z]\d{1,4}$/.test(id) ? id : `case ${i + 1}`;
    const add = (problem: string) => found.push(`${who}: ${problem}`);

    const parsed = CaseSchema.safeParse(raw);
    if (!parsed.success) return problems(parsed.error).forEach(add);
    const c = parsed.data;
    if (seen.has(c.id)) add("this id is used twice");
    seen.add(c.id);
    // A group on an old case would put it in two sets of bars.
    if (c.group !== undefined && caseGroup(c.id) !== "other") add("group is only for cases outside C01–C60");
    if (c.parts && c.expected !== "answer") add('"parts" is only for answer cases');
    if (c.parts && !c.parts.flat().every((a) => c.accepted_ids.includes(a))) {
      add('"parts" names an article that is not in accepted_ids');
    }
  });
  if (found.length > 0) return invalid(found);
  // The file's own objects, unchanged.
  return { cases: file.data.cases as EvalCase[] };
}
