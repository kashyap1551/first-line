import { NextResponse, type NextRequest } from "next/server";
import { accessNeededResponse, hasAccess, OPEN_PATHS } from "@/lib/access";
import { contentSecurityPolicy, newNonce } from "@/lib/security-headers";

// The access gate in front of every page and /api/answer (owner decision 30 Nov,
// Step 37: PRD Q7). Without a valid firstline_access cookie a page shows the gate
// (at the same address, so the visitor comes back to it), and /api/answer gives
// 401 before any AI call. Open without the code: /impressum, /privacy, the gate
// (/access, /access/enter) and Next.js's own and static files (see the matcher).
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
    return withPolicy(NextResponse.next({ request: { headers: requestHeaders } }));
  }
  if (pathname === "/api" || pathname.startsWith("/api/")) return accessNeededResponse();
  const gate = new URL("/access", request.url);
  gate.searchParams.set("next", `${pathname}${search}`);
  return withPolicy(NextResponse.rewrite(gate, { request: { headers: requestHeaders } }));
}

// Runs on everything except Next.js's own files (/_next/...), the three preview pictures
// the access page shows to people without the code (/preview/..., Step 87), the favicon and
// the .svg files in public/ at the top level.
export const config = {
  matcher: ["/((?!_next/|preview/|favicon\\.ico$|[^/]+\\.svg$).*)"],
};
