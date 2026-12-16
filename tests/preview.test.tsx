import { existsSync } from "node:fs";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AccessGate } from "../app/access/gate-view";
import nextConfig from "../next.config";
import { config as proxyConfig } from "../proxy";

// Step 87 put three screenshots of the demo on the access page, served without the code. Step 110b
// (16 Dec) took them away: their bill (€1.50 against €2.00) contradicted the front door's example
// (€18.00 against €26.50). This checks that they stay gone: not on the page, not in public/, and no
// exception left for them at the gate. The heading "No code? Here is what it does" stays, over the examples.

const FILES = ["preview-demo.jpg", "preview-team.jpg", "preview-billing.jpg"];
const file = (path: string) => new URL(`../${path}`, import.meta.url);

afterEach(() => vi.unstubAllEnvs());

describe("the access page without the screenshots", () => {
  it.each([
    ["with the code box", "invented-gate-code-for-tests-01"],
    ["with the demo closed", undefined],
  ])("%s: no picture and no heading for them, and the approved heading over the examples", async (_, code) => {
    vi.stubEnv("DEMO_ACCESS_CODE", code);
    const html = renderToStaticMarkup(await AccessGate({ searchParams: Promise.resolve({}) }));
    expect(html).not.toMatch(/<img|<figure|\/preview\//);
    expect(html).not.toContain("Screens from the live demo");
    expect(html).toMatch(/<h2[^>]*>No code\? Here is what it does<\/h2>/);
  });
});

describe("the screenshots are not served either", () => {
  it.each(FILES)("public/preview/%s is deleted", (name) => {
    expect(existsSync(file(`public/preview/${name}`))).toBe(false);
  });

  it("the README's top picture, in docs/, is kept", () => {
    expect(existsSync(file("docs/pictures/preview-demo.jpg"))).toBe(true);
  });
});

describe("the gate has no exception for /preview/ any more", () => {
  it.each([...FILES.map((name) => `/preview/${name}`), "/preview", "/preview/anything-else", "/previews/preview-demo.jpg", "/demo", "/api/answer"])(
    "the gate runs on %s",
    (url) => {
      expect(unstable_doesMiddlewareMatch({ config: proxyConfig, nextConfig, url })).toBe(true);
    },
  );
});
