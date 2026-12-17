import { clearedAccessCookieHeader, readAccessCookie } from "@/lib/access";

// "Forget the code" on the front door posts here (Step 115). It deletes the one cookie and goes to the
// code box. Only a request that carries the cookie gets it deleted: the cookie is SameSite=Lax, so a form
// on another site doesn't send it and can't sign a visitor out. Never logs, stores or prints the cookie.

const seeOther = (location: string, setCookie?: string) =>
  new Response(null, {
    status: 303,
    headers: { location, "cache-control": "no-store", ...(setCookie ? { "set-cookie": setCookie } : {}) },
  });

/** Opened directly, there is nothing to do here: the front door, with nothing deleted. */
export function GET() {
  return seeOther("/access");
}

export function POST(request: Request) {
  if (readAccessCookie(request.headers.get("cookie")) === null) return seeOther("/access");
  return seeOther("/access#code", clearedAccessCookieHeader(process.env.NODE_ENV === "production"));
}
