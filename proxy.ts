import { NextResponse, type NextRequest } from "next/server";
import { accessNeededResponse, hasAccess, OPEN_PATHS } from "@/lib/access";
import { ownArticlesOn } from "@/lib/own-setting";
import { contentSecurityPolicy, newNonce } from "@/lib/security-headers";

// The access gate in front of every page and /api/answer (owner decision 30 Nov,
// Step 37: PRD Q7). Without a valid firstline_access cookie a page shows the gate
// (at the same address, so the visitor comes back to it), and /api/answer gives
// 401 before any AI call. Open without the code: /impressum, /privacy, the gate
// (/access, /access/enter, /access/forget) and Next.js's own and static files (see the matcher).
// Logs nothing.
//
// Every response it passes on also gets the Content Security Policy with a fresh
// nonce (Step 43), set on the request too, so Next.js stamps the nonce on its own
// scripts (the Next.js CSP guide's way).

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const policy = contentSecurityPolicy(newNonce(), process.env.NODE_ENV === "development");
  const nonce = /'nonce-([^']+)'/.exec(policy)![1];
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", policy);
  const withPolicy = (response: NextResponse) => {
    response.headers.set("Content-Security-Policy", policy);
    return response;
  };

  if (OPEN_PATHS.includes(pathname) || hasAccess(request.headers.get("cookie"), process.env.DEMO_ACCESS_CODE)) {
    // Switched off, /own (Step 124) is an address that doesn't exist. Decided here, before the page
    // starts to be sent, so that the answer is a real 404.
    if (pathname === "/own" && !ownArticlesOn(process.env.OWN_ARTICLES_ENABLED)) {
      return withPolicy(NextResponse.rewrite(new URL("/no-such-page", request.url), { request: { headers: requestHeaders } }));
    }
    return withPolicy(NextResponse.next({ request: { headers: requestHeaders } }));
  }
  if (pathname === "/api" || pathname.startsWith("/api/")) return accessNeededResponse();
  const gate = new URL("/access", request.url);
  gate.searchParams.set("next", `${pathname}${search}`);
  return withPolicy(NextResponse.rewrite(gate, { request: { headers: requestHeaders } }));
}

// Runs on everything except Next.js's own files (/_next/...), the favicon and the .svg files
// in public/ at the top level.
export const config = {
  matcher: ["/((?!_next/|favicon\\.ico$|[^/]+\\.svg$).*)"],
};
