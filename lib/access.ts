// The access code in front of the whole site (owner decision 30 Nov, Step 37: PRD Q7).
// Plain code, no AI. Never logs, stores or prints the code or the cookie value.
//
// - The code comes from the env var DEMO_ACCESS_CODE, trimmed at both ends. Missing
//   or shorter than 16 characters after trimming: the site is closed to everyone
//   (fail closed).
// - A typed code is also trimmed at both ends (spaces, tabs, line breaks), so a code
//   pasted with a space still works (owner decision a, 30 Nov, Step 38).
// - The cookie holds an HMAC of a fixed text, keyed with the code: it never holds
//   the code, and a new code makes every old cookie invalid.
// - Every comparison is in constant time (both sides are hashed to 32 bytes first).

import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ACCESS_COOKIE = "firstline_access";
export const MIN_CODE_LENGTH = 16;
export const COOKIE_MAX_AGE = 30 * 24 * 60 * 60; // 30 days, in seconds

/** The pages and routes that open without the code (besides Next.js's own files, see proxy.ts). */
/** /try is the guided try (Step 121): saved answers only, nowhere to type, no AI. */
export const OPEN_PATHS: readonly string[] = ["/impressum", "/privacy", "/try", "/access", "/access/enter", "/access/forget"];

/** The access code (trimmed at both ends), or null when the site must stay closed. */
export function accessCode(fromEnv: string | undefined): string | null {
  const code = typeof fromEnv === "string" ? fromEnv.trim() : "";
  return code.length >= MIN_CODE_LENGTH ? code : null;
}

/** The cookie value for a code. */
export function cookieValue(code: string): string {
  return createHmac("sha256", code).update("firstline_access v1").digest("base64url");
}

const digest = (text: string) => createHash("sha256").update(text, "utf8").digest();

/** Constant-time comparison of two texts of any length. */
export function sameText(a: string, b: string): boolean {
  return timingSafeEqual(digest(a), digest(b));
}

/** Whether a typed code is the right one (spaces, tabs and line breaks at both ends are ignored). */
export function codeMatches(given: unknown, code: string): boolean {
  return typeof given === "string" && sameText(given.trim(), code);
}

/** The firstline_access value from a Cookie header, or null. */
export function readAccessCookie(cookieHeader: string | null): string | null {
  for (const part of (cookieHeader ?? "").split(";")) {
    const eq = part.indexOf("=");
    if (eq !== -1 && part.slice(0, eq).trim() === ACCESS_COOKIE) return part.slice(eq + 1).trim();
  }
  return null;
}

/** Whether a request with this Cookie header may see the site. */
export function hasAccess(cookieHeader: string | null, codeFromEnv: string | undefined): boolean {
  const code = accessCode(codeFromEnv);
  const cookie = readAccessCookie(cookieHeader);
  return code !== null && cookie !== null && sameText(cookie, cookieValue(code));
}

/** The Set-Cookie header after the right code. */
export function accessCookieHeader(code: string, secure: boolean): string {
  return `${ACCESS_COOKIE}=${cookieValue(code)}; Path=/; Max-Age=${COOKIE_MAX_AGE}; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}

/** The Set-Cookie header that deletes that cookie again ("Forget the code", Step 115). */
export function clearedAccessCookieHeader(secure: boolean): string {
  return `${ACCESS_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}

/**
 * Where to go after the code: the asked-for page, but only a path on this site.
 * Anything else (another site, "//host", backslashes, a scheme, the gate itself) → "/".
 */
export function safeNext(raw: unknown): string {
  if (typeof raw !== "string" || !raw.startsWith("/")) return "/";
  const base = "https://this-site.invalid";
  let url: URL;
  try {
    url = new URL(raw, base);
  } catch {
    return "/";
  }
  const path = `${url.pathname}${url.search}`;
  if (url.origin !== base || path.startsWith("//") || path.includes("\\")) return "/";
  if (url.pathname === "/access" || url.pathname.startsWith("/access/")) return "/";
  return path;
}

/** The 401 for /api/answer without access. */
export function accessNeededResponse(): Response {
  return Response.json({ error: "access_code_needed" }, { status: 401 });
}
