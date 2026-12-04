import { describe, expect, it } from "vitest";
import { refusedFrameWording } from "./refused-frame";

// How the browser words a refused frame, by browser AND operating system (Step 75a,
// Chinmay's decision of 4 Dec). Exact values only. Seen: WebKit on macOS "cancelled"
// (Step 74, this Mac); WebKit on Linux "Load request cancelled" (GitHub runs #68 and
// #69); Chromium "net::ERR_BLOCKED_BY_RESPONSE" on both.

describe("the refused-frame wording the browser test expects (Step 75a)", () => {
  it("WebKit on macOS: exactly 'cancelled'", () => {
    expect(refusedFrameWording("webkit", "darwin")).toBe("cancelled");
  });

  it("WebKit on Linux (the GitHub runner): exactly 'Load request cancelled'", () => {
    expect(refusedFrameWording("webkit", "linux")).toBe("Load request cancelled");
  });

  it("Chromium on macOS and on Linux: unchanged, exactly 'net::ERR_BLOCKED_BY_RESPONSE'", () => {
    expect(refusedFrameWording("chromium", "darwin")).toBe("net::ERR_BLOCKED_BY_RESPONSE");
    expect(refusedFrameWording("chromium", "linux")).toBe("net::ERR_BLOCKED_BY_RESPONSE");
  });

  it.each([
    ["webkit", "win32"],
    ["chromium", "win32"],
    ["webkit", "freebsd"],
  ])("%s on any other system (%s): fails with a message naming the browser and the system", (browser, system) => {
    expect(() => refusedFrameWording(browser, system)).toThrow(
      `No refused-frame wording has been decided for ${browser} on ${system}.`,
    );
  });

  it("any other browser: fails with a message naming the browser and the system", () => {
    expect(() => refusedFrameWording("firefox", "darwin")).toThrow(
      "No refused-frame wording has been decided for firefox on darwin.",
    );
  });
});
