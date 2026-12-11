import { TOPICS } from "./answer";

// The reply shapes Claude is held to (structured outputs). The answer step still checks
// every reply itself (lib/answer.ts); this only asks for the same shape up front.
// The API wants "additionalProperties: false" on every object.

const text = { type: "string" };

export const ANSWER_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["status", "language", "answer", "cited_ids", "quotes", "handover_summary", "topic", "unanswered"],
  properties: {
    status: { type: "string", enum: ["answered", "needs_human", "off_topic"] },
    language: text,
    answer: text,
    cited_ids: { type: "array", items: text },
    quotes: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["article_id", "quote"],
        properties: { article_id: text, quote: text },
      },
    },
    handover_summary: text,
    topic: { type: "string", enum: [...TOPICS] },
    unanswered: text,
  },
};
