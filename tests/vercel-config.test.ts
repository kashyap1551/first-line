import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { privacyText } from "../lib/site-copy";

// Step 54 (owner decision, 1 Dec): the server region is pinned in vercel.json, so it
// can't change without a commit. The privacy page says the server code runs in Frankfurt.

const VERCEL_JSON = new URL("../vercel.json", import.meta.url);

describe("Vercel project settings in the repo", () => {
  it("the server region is pinned to Frankfurt (fra1), as the privacy page says", () => {
    expect(existsSync(VERCEL_JSON)).toBe(true);
    const config = JSON.parse(readFileSync(VERCEL_JSON, "utf8")) as { regions?: unknown };
    expect(config.regions).toEqual(["fra1"]);
    expect(privacyText()).toContain("The server code that answers your question runs in Frankfurt, Germany.");
  });
});
