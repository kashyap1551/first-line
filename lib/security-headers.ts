// Security headers (Step 43). The Content Security Policy is built the way the
// Next.js guide says (node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md):
// proxy.ts makes a fresh nonce for every request and puts the policy on the request
// (so Next.js stamps the nonce on its own scripts) and on the response.

/** A fresh, unpredictable nonce (the guide's way: a random UUID, base64-encoded). */
export function newNonce(): string {
  return Buffer.from(crypto.randomUUID()).toString("base64");
}

/**
 * The Content Security Policy for one response. Development adds 'unsafe-eval' (React
 * needs it there only) and allows inline styles without a nonce, because Next.js's own
 * development tools insert inline styles without one (a nonce would make browsers ignore
 * 'unsafe-inline'). Production keeps the nonce for styles too. Development also leaves out
 * upgrade-insecure-requests (Chinmay's decision, 1 Dec, Step 45): Safari's engine doesn't
 * exempt http://localhost from it, so the dev site wouldn't load in Safari. Production keeps it.
 */
export function contentSecurityPolicy(nonce: string, dev: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    dev ? "style-src 'self' 'unsafe-inline'" : `style-src 'self' 'nonce-${nonce}'`,
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

// The fixed headers (X-Frame-Options and the rest) are in next.config.ts.
