// A fake AI reply as JSON text, in today's shape (Step 84a). The older tests write
// one "quote": that is a list of one, for the first cited article. A test may give
// "quotes" itself instead; `quote: undefined` leaves the field out.
export function aiReplyJson(fields: Record<string, unknown>): string {
  const { quote, ...rest } = fields;
  if ("quotes" in rest || quote === undefined) return JSON.stringify(rest);
  const cited = (rest.cited_ids ?? []) as string[];
  return JSON.stringify({ ...rest, quotes: cited.length === 0 ? [] : [{ article_id: cited[0], quote }] });
}
