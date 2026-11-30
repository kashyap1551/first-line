import { NextResponse, type NextRequest } from "next/server";
import { accessNeededResponse, hasAccess, OPEN_PATHS } from "@/lib/access";

// The access gate in front of every page and /api/answer (owner decision 30 Nov,
// Step 37: PRD Q7). Without a valid firstline_access cookie a page shows the gate
// (at the same address, so the visitor comes back to it), and /api/answer gives
// 401 before any AI call. Open without the code: /impressum, /privacy, the gate
// (/access, /access/enter) and Next.js's own and static files (see the matcher).
// Logs nothing.

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (OPEN_PATHS.includes(pathname)) return NextResponse.next();
  if (hasAccess(request.headers.get("cookie"), process.env.DEMO_ACCESS_CODE)) return NextResponse.next();
  if (pathname === "/api" || pathname.startsWith("/api/")) return accessNeededResponse();
  const gate = new URL("/access", request.url);
  gate.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.rewrite(gate);
}

// Runs on everything except Next.js's own files (/_next/...), the favicon and the
// .svg files in public/ at the top level.
export const config = {
  matcher: ["/((?!_next/|favicon\\.ico$|[^/]+\\.svg$).*)"],
};
