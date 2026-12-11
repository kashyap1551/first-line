import { accessNeededResponse, hasAccess } from "@/lib/access";
import { answerCall } from "@/lib/ai-provider";
import { answerQuestion } from "@/lib/answer";
import { articles } from "@/lib/help-centre";

// The log lines: the error type and HTTP status of a failed AI call (lib/answer.ts),
// and on Anthropic one line of numbers per call (lib/anthropic.ts). Never the
// question, the AI reply or any key.

export async function POST(request: Request) {
  // The access gate, checked here too, so a mistake in proxy.ts's matcher can
  // never open the AI to the public (owner decision 30 Nov, Step 37).
  if (!hasAccess(request.headers.get("cookie"), process.env.DEMO_ACCESS_CODE)) return accessNeededResponse();

  let question: unknown;
  let history: unknown;
  let fromTitle = false;
  try {
    const body: unknown = await request.json();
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
