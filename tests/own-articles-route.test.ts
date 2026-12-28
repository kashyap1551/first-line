import { inspect } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../app/api/answer/route";
import { cookieValue } from "../lib/access";
import { AiHttpError, AiInvalidOutputError } from "../lib/ai-errors";
import { callGroq } from "../lib/groq";
import { ownArticlesOn } from "../lib/own-setting";
import { OWN_PROMPT } from "../lib/prompt";
import { aiReplyJson } from "./ai-reply";

// Step 124: the answer route with a visitor's own articles. A fake AI, no network.
// The setting is off unless it says exactly "true"; nothing the visitor sent is logged.

vi.mock("../lib/groq", () => ({ callGroq: vi.fn() }));
const fakeGroq = vi.mocked(callGroq);

const CODE = "invented-gate-code-for-own-tests";
const MARKER = "MARKER-9q2z";
const delivery = { id: "A01", title: `Delivery ${MARKER}`, body: `We deliver in 3 days. ${MARKER}` };
const own = { articles: [delivery], first: ["A01"], second: ["A01"] };
const QUESTION = `How long does delivery take ${MARKER}`;

const reply = (fields: object = {}) =>
  aiReplyJson({
    status: "answered",
    language: "en",
    answer: "Delivery takes 3 days.",
    cited_ids: ["A01"],
    quote: "We deliver in 3 days.",
    handover_summary: "",
    unanswered: "",
    topic: "none",
    ...fields,
  });

async function post(body: unknown, { cookie = true } = {}) {
  const response = await POST(
    new Request("http://localhost/api/answer", {
      method: "POST",
      headers: { "content-type": "application/json", ...(cookie ? { cookie: `firstline_access=${cookieValue(CODE)}` } : {}) },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
  return { status: response.status, json: await response.json() };
}

let logged: string[];
beforeEach(() => {
  vi.stubEnv("AI_ENABLED", "true");
  vi.stubEnv("AI_PROVIDER", "groq");
  vi.stubEnv("DEMO_ACCESS_CODE", CODE);
  vi.stubEnv("OWN_ARTICLES_ENABLED", "true");
  logged = [];
  for (const method of ["log", "info", "warn", "debug", "error", "trace"] as const) {
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      logged.push(args.map((a) => (typeof a === "string" ? a : inspect(a, { depth: 9 }))).join(" "));
    });
  }
});
afterEach(() => {
  expect(logged.join("\n")).not.toContain("9q2z");
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  fakeGroq.mockReset();
});

describe("the setting", () => {
  it("is on only when it says exactly true", () => {
    expect(ownArticlesOn("true")).toBe(true);
    for (const value of [undefined, "", "TRUE", "True", "1", "yes", "on", " true", "true "]) {
      expect(ownArticlesOn(value), String(value)).toBe(false);
    }
  });

  it.each([undefined, "false", "1", "TRUE"])("off (%s): the articles are refused and no AI is asked", async (value) => {
    vi.stubEnv("OWN_ARTICLES_ENABLED", value);
    const { status, json } = await post({ question: QUESTION, own });
    expect([status, json]).toEqual([403, { error: "own_articles_off" }]);
    expect(fakeGroq).not.toHaveBeenCalled();
  });

  it("off: a large body is refused as before", async () => {
    vi.stubEnv("OWN_ARTICLES_ENABLED", undefined);
    const { status } = await post({ question: QUESTION, padding: "a".repeat(30_000) });
    expect(status).toBe(413);
  });

  it("still needs the access code", async () => {
    const { status } = await post({ question: QUESTION, own }, { cookie: false });
    expect(status).toBe(401);
    expect(fakeGroq).not.toHaveBeenCalled();
  });
});

describe("with the setting on", () => {
  it("answers from the visitor's article, with the instructions for a visitor's articles (Step 127)", async () => {
    fakeGroq.mockResolvedValue(reply());
    const { status, json } = await post({ question: QUESTION, own });
    expect(status).toBe(200);
    expect(json).toEqual({ outcome: "answered", answer: "Delivery takes 3 days.", cited_ids: ["A01"], quotes: [{ article_id: "A01", quote: "We deliver in 3 days." }] });
    const request = fakeGroq.mock.calls[0][0];
    expect(request.system).toBe(OWN_PROMPT);
    expect(request.user).toContain(`We deliver in 3 days. ${MARKER}`);
    expect(request.user).not.toContain("Tallyfox");
  });

  it("hands over when the quote is not in the article", async () => {
    fakeGroq.mockResolvedValue(reply({ quote: "We deliver in 1 day." }));
    const { json } = await post({ question: QUESTION, own });
    expect(json).toEqual({ outcome: "handover", reason: "quote_not_found", summary: QUESTION });
  });

  it("never sends the invented company's safety steps", async () => {
    const { json } = await post({ question: `Someone hacked my account ${MARKER}`, own: { articles: [], first: [], second: [] } });
    expect(json).toEqual({ outcome: "handover", reason: "security", summary: `Someone hacked my account ${MARKER}`, urgent: true });
  });

  it("refuses articles it can't take", async () => {
    const { status, json } = await post({ question: QUESTION, own: { ...own, articles: [{ ...delivery, body: MARKER.repeat(500) }] } });
    expect([status, json.outcome]).toEqual([400, "rejected"]);
    expect(fakeGroq).not.toHaveBeenCalled();
  });

  it("takes a request bigger than the demo's, up to 200,000 bytes", async () => {
    fakeGroq.mockResolvedValue(reply());
    const big = Array.from({ length: 8 }, (_, i) => ({ id: `A0${i + 1}`, title: "Delivery", body: `We deliver in 3 days. ${"word ".repeat(700)}` }));
    const ids = ["A01", "A02", "A03", "A04", "A05"];
    expect((await post({ question: QUESTION, own: { articles: big, first: ids, second: ids } })).status).toBe(200);
    expect((await post({ question: QUESTION, own, padding: MARKER.repeat(20_000) })).status).toBe(413);
  });

  it("a request without articles over 20,000 bytes is still refused", async () => {
    expect((await post({ question: QUESTION, padding: MARKER.repeat(2_000) })).status).toBe(413);
  });

  it.each([
    ["the AI is busy", () => fakeGroq.mockRejectedValue(new AiHttpError(503))],
    ["the AI's reply is refused twice", () => fakeGroq.mockRejectedValue(new AiInvalidOutputError())],
    ["the AI's reply isn't JSON", () => fakeGroq.mockResolvedValue(`not json ${MARKER}`)],
    ["an error that carries the text", () => fakeGroq.mockRejectedValue(new Error(`${MARKER} ${delivery.body}`))],
  ])("logs nothing of the question or the articles when %s", async (_, arrange) => {
    arrange();
    await post({ question: QUESTION, own });
  });

  it("logs nothing of them for a broken request", async () => {
    await post(`{"question":"${MARKER}","own":{`);
    await post({ question: "x", own: MARKER });
  });
});
