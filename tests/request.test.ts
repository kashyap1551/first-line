import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { Article } from "../lib/content";
import {
  buildGroqRequest,
  GROQ_MODEL,
  GROQ_SEED,
  REQUEST_FINGERPRINT,
} from "../lib/groq-request";
import { buildUserMessage, PROMPT } from "../lib/prompt";

// One fixed example. It never changes; only the code that builds the request
// can change the fingerprint. (Step 84 added one earlier turn to it, once, so the
// history's block layout is pinned too.)
const EXAMPLE_QUESTION = "How do I pause a recurring invoice?";
const EXAMPLE_ARTICLES: Article[] = [
  {
    id: "T01",
    title: "Fixed test article one",
    category: "Test",
    body: "This is the first fixed sentence. This is the second fixed sentence.",
  },
  {
    id: "T02",
    title: "Fixed test article two",
    category: "Test",
    body: "This article is only here to pin the block layout.",
  },
];

const EXAMPLE_HISTORY = [{ question: "A fixed earlier question?", reply: "A fixed earlier reply." }];

const exampleMessage = () => buildUserMessage(EXAMPLE_QUESTION, EXAMPLE_ARTICLES, EXAMPLE_HISTORY);
const exampleBody = () => buildGroqRequest(PROMPT, exampleMessage());

describe("the request sent to Groq", () => {
  it("matches its pinned SHA-256 request fingerprint", () => {
    const json = JSON.stringify(exampleBody());
    const actual = createHash("sha256").update(json, "utf8").digest("hex");
    expect(actual).toBe(REQUEST_FINGERPRINT);
  });

  it("has every setting written out, worked out by hand", () => {
    expect(exampleBody()).toEqual({
      model: "openai/gpt-oss-120b",
      messages: [
        { role: "system", content: PROMPT },
        { role: "user", content: exampleMessage() },
      ],
      response_format: { type: "json_object" },
      temperature: 0,
      max_completion_tokens: 500,
      seed: GROQ_SEED,
      reasoning_effort: "low",
      include_reasoning: false,
    });
  });

  // Step 82: the only change to the instructions.
  it("tells the AI it gets up to 5 help articles", () => {
    expect(PROMPT).toContain(
      "You receive one customer question inside a <question> block and up to 5 help articles, each inside an <article> block.",
    );
  });

  it("uses the Career Co-pilot model and a fixed whole-number seed", () => {
    expect(GROQ_MODEL).toBe("openai/gpt-oss-120b");
    expect(Number.isInteger(GROQ_SEED)).toBe(true);
  });
});
