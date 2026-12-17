import { accessCode, accessCookieHeader, codeMatches, safeNext } from "@/lib/access";

// The gate form posts here (owner decision 30 Nov, Step 37). Right code: one
// cookie, then back to the asked-for page. Wrong code: back to the gate with the
// wrong-code message, no cookie. Code not set or too short: the closed gate.
// Never logs, stores or prints the code or the cookie value.

const seeOther = (location: string, setCookie?: string) =>
  new Response(null, {
    status: 303,
    headers: { location, "cache-control": "no-store", ...(setCookie ? { "set-cookie": setCookie } : {}) },
  });

/** Opened directly (a refresh, a pasted link) there is nothing to show here, so it goes to the front door (Step 112). */
export function GET() {
  return seeOther("/access");
}

export async function POST(request: Request) {
  let given: unknown;
  let next: unknown;
  try {
    const form = await request.formData();
    given = form.get("code");
    next = form.get("next");
  } catch {
    given = undefined;
  }
  const code = accessCode(process.env.DEMO_ACCESS_CODE);
  if (code === null) return seeOther("/access");
  const target = safeNext(next);
  if (!codeMatches(given, code)) {
    return seeOther(`/access?${new URLSearchParams({ error: "wrong", next: target })}`);
  }
  return seeOther(target, accessCookieHeader(code, process.env.NODE_ENV === "production"));
}
