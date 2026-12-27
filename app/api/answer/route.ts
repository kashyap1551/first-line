import { accessNeededResponse, hasAccess } from "@/lib/access";
import { answerCall } from "@/lib/ai-provider";
import { answerQuestion } from "@/lib/answer";
import { articles } from "@/lib/help-centre";
import { requestLimit } from "@/lib/request-limit";

/** The largest honest request (500 characters and two earlier turns) is well under this. */
const MAX_BODY_BYTES = 20_000;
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
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) return tooLarge();

  let question: unknown;
  let history: unknown;
  let fromTitle = false;
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) return tooLarge();
    const body: unknown = JSON.parse(text);
    if (typeof body === "object" && body !== null) {
      question = "question" in body ? body.question : undefined;
      // The last turns of the same chat (Step 84), checked in lib/answer.ts.
      history = "history" in body ? body.history : undefined;
      // A title picked from "Did you mean" (Step 83).
      fromTitle = "from_title" in body && body.from_title === true;
    }
  } catch {
    question = undefined;
  }

  const result = await answerQuestion(question, {
    // Groq unless AI_PROVIDER says anthropic (Step 93).
    callAi: answerCall(process.env.AI_PROVIDER),
    articles,
    aiEnabled: process.env.AI_ENABLED,
    fromTitle,
    history,
  });
  return Response.json(result, {
    status: result.outcome === "rejected" ? 400 : 200,
  });
}
