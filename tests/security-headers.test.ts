import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { getRewrittenUrl } from "next/experimental/testing/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contentSecurityPolicy } from "../lib/security-headers";
import nextConfig from "../next.config";
import { proxy } from "../proxy";

// Security headers (Step 43). No network, no AI. The code below is invented.

const N = "AbC123+/xyz=";
// Written out by hand from Chinmay's policy (Step 43), in his order.
const PRODUCTION =
  "default-src 'self'; script-src 'self' 'nonce-AbC123+/xyz=' 'strict-dynamic'; style-src 'self' 'nonce-AbC123+/xyz='; img-src 'self' blob: data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests";
// Development: 'unsafe-eval' in script-src (the Next.js CSP guide: React needs it in dev only),
// and style-src 'self' 'unsafe-inline' without a nonce, because Next.js's own development tools
// insert inline styles without one (a nonce would make browsers ignore 'unsafe-inline';
// Chinmay's rule for this case, Step 43). Production keeps the nonce.
// No upgrade-insecure-requests in development (Chinmay's decision, 1 Dec, Step 45): Safari's
// engine doesn't exempt http://localhost from it, so the dev site wouldn't load in Safari.
const DEVELOPMENT =
  "default-src 'self'; script-src 'self' 'nonce-AbC123+/xyz=' 'strict-dynamic' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

describe("the Content Security Policy text", () => {
  it("production: exactly the agreed policy with the nonce in script-src and style-src", () => {
    expect(contentSecurityPolicy(N, false)).toBe(PRODUCTION);
  });

  it("development: 'unsafe-eval' in script-src, inline styles allowed without a nonce, and no upgrade-insecure-requests", () => {
    expect(contentSecurityPolicy(N, true)).toBe(DEVELOPMENT);
  });

  it("never allows 'unsafe-inline' in script-src", () => {
    for (const dev of [false, true]) {
      const scriptSrc = contentSecurityPolicy(N, dev).split("; ").find((d) => d.startsWith("script-src"));
      expect(scriptSrc).not.toContain("unsafe-inline");
    }
  });
});

const CODE = "invented-csp-test-code-000001";
const SITE = "https://firstline.test";
const cookieFor = (code: string) => createHmac("sha256", code).update("firstline_access v1").digest("base64url");
const POLICY = /^default-src 'self'; script-src 'self' 'nonce-([A-Za-z0-9+/=]+)' 'strict-dynamic'; style-src 'self' 'nonce-\1'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests$/;

function through(path: string, cookie?: string) {
  return proxy(new NextRequest(`${SITE}${path}`, { headers: cookie ? { cookie: `firstline_access=${cookie}` } : {} }));
}

/** The nonce in the response's policy, after checking the whole policy and what Next.js is handed. */
function nonceOf(response: Response): string {
  const policy = response.headers.get("content-security-policy") ?? "";
  const match = POLICY.exec(policy);
  expect(match, `policy: ${policy}`).not.toBeNull();
  // The same policy and nonce are passed on to Next.js on the request, so it stamps its own scripts.
  expect(response.headers.get("x-middleware-request-content-security-policy")).toBe(policy);
  expect(response.headers.get("x-middleware-request-x-nonce")).toBe(match![1]);
  return match![1];
}

describe("proxy.ts sets the policy on every page response", () => {
  beforeEach(() => {
    vi.stubEnv("DEMO_ACCESS_CODE", CODE);
    vi.stubEnv("NODE_ENV", "production");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("an open page (/impressum) without the code gets the policy", () => {
    nonceOf(through("/impressum"));
  });

  it("a page with access (/team, valid cookie) gets the policy", () => {
    const response = through("/team", cookieFor(CODE));
    expect(response.headers.get("x-middleware-next")).toBe("1");
    nonceOf(response);
  });

  it("the gate shown in place of a page (/team, no cookie) gets the policy", () => {
    const response = through("/team");
    expect(getRewrittenUrl(response as never)).toBe(`${SITE}/access?next=%2Fteam`);
    nonceOf(response);
  });

  it("two requests get two different nonces", () => {
    expect(nonceOf(through("/impressum"))).not.toBe(nonceOf(through("/impressum")));
    expect(nonceOf(through("/team"))).not.toBe(nonceOf(through("/team")));
  });

  it("in development the policy also has 'unsafe-eval', and no upgrade-insecure-requests (Step 45)", () => {
    vi.stubEnv("NODE_ENV", "development");
    const policy = through("/impressum").headers.get("content-security-policy") ?? "";
    expect(policy).toMatch(/^default-src 'self'; script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; /);
    expect(policy).toMatch(/; frame-ancestors 'none'$/);
  });
});

describe("fixed headers on every route (next.config.ts)", () => {
  it("every route gets X-Robots-Tag and the five fixed security headers, exactly", async () => {
    expect(await nextConfig.headers?.()).toEqual([
      {
        source: "/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          // browsing-topics=() was in Chinmay's list; dropped because Chromium logs it as an
          // unrecognised feature (his rule for this case, Step 43).
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
          },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
    ]);
  });

  it("no X-Powered-By header (poweredByHeader: false)", () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });
});
