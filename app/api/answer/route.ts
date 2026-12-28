import { accessNeededResponse, hasAccess } from "@/lib/access";
import { answerCall } from "@/lib/ai-provider";
import { answerQuestion } from "@/lib/answer";
import { articles } from "@/lib/help-centre";
import { readOwn, type OwnSelection } from "@/lib/own-request";
import { ownArticlesOn } from "@/lib/own-setting";
import { OWN_PROMPT } from "@/lib/prompt";
import { requestLimit } from "@/lib/request-limit";

/** The largest honest request (500 characters and two earlier turns) is well under this. */
const MAX_BODY_BYTES = 20_000;
/** With a visitor's own articles (Step 124): at most 40,000 characters of them, plus the rest. */
const MAX_OWN_BODY_BYTES = 200_000;
/** Far above what people send; it stops a script from asking without end. */
const take = requestLimit(300, 60_000);

// The log lines: the error type and HTTP status of a failed AI call (lib/answer.ts),
// and on Anthropic one line of numbers per call (lib/anthropic.ts). Never the
// question, the AI reply or any key.

export async function POST(request: Request) {
  // The access gate, checked here too, so a mistake in proxy.ts's matcher can
  // never open the AI to the public (owner decision 30 Nov, Step 37).
  if (!hasAccess(request.headers.get("cookie"), process.env.DEMO_ACCESS_CODE)) return accessNeededResponse();

  if (!take()) return Response.json({ error: "too_many_requests" }, { status: 429 });
  const tooLarge = () => Response.json({ error: "request_too_large" }, { status: 413 });
  // Own articles are off unless OWN_ARTICLES_ENABLED says exactly "true" (Step 124).
  const ownOn = ownArticlesOn(process.env.OWN_ARTICLES_ENABLED);
  const most = ownOn ? MAX_OWN_BODY_BYTES : MAX_BODY_BYTES;
  if (Number(request.headers.get("content-length")) > most) return tooLarge();

  let question: unknown;
  let history: unknown;
  let fromTitle = false;
  let ownSent: unknown;
  let bytes = 0;
  try {
    const text = await request.text();
    bytes = new TextEncoder().encode(text).length;
    if (bytes > most) return tooLarge();
    const body: unknown = JSON.parse(text);
    if (typeof body === "object" && body !== null) {
      question = "question" in body ? body.question : undefined;
      // The last turns of the same chat (Step 84), checked in lib/answer.ts.
      history = "history" in body ? body.history : undefined;
      // A title picked from "Did you mean" (Step 83).
      fromTitle = "from_title" in body && body.from_title === true;
      // A visitor's own articles (Step 124): used for this one request, never kept or logged.
      ownSent = "own" in body ? body.own : undefined;
    }
  } catch {
    question = undefined;
  }

  // Only a request that carries articles may be larger than the demo's.
  let own: OwnSelection | null = null;
  if (ownSent === undefined) {
    if (bytes > MAX_BODY_BYTES) return tooLarge();
  } else {
    // Never answered from the invented company's articles instead.
    if (!ownOn) return Response.json({ error: "own_articles_off" }, { status: 403 });
    own = readOwn(ownSent);
    if (!own) return Response.json({ outcome: "rejected", message: "Invalid input." }, { status: 400 });
  }

  const result = await answerQuestion(question, {
    // Groq unless AI_PROVIDER says anthropic (Step 93).
    callAi: answerCall(process.env.AI_PROVIDER),
    articles: own?.articles ?? articles,
    // A visitor's articles have their own instructions, which name no company (Step 127).
    ...(own ? { chosen: own, instructions: OWN_PROMPT } : {}),
    aiEnabled: process.env.AI_ENABLED,
    fromTitle,
    history,
  });
  // The security steps are the invented company's own: wrong for anyone else's product.
  if (own && result.outcome === "handover") delete result.safety_steps;
  return Response.json(result, {
    status: result.outcome === "rejected" ? 400 : 200,
  });
}
