// How each browser words a refused frame, by browser AND operating system (Step 74b,
// Chinmay's decision of 3 Dec; split by system in Step 75a, his decision of 4 Dec).
// Exact values only. WebKit on macOS says "cancelled" (seen on this Mac, Step 74);
// WebKit on Linux says "Load request cancelled" (seen on GitHub's runner, runs #68
// and #69). Chromium says the same on both. Any other browser or system has no
// entry, so the test fails there with a message naming both.
const REFUSED_FRAME_WORDING: Record<string, Record<string, string>> = {
  chromium: {
    darwin: "net::ERR_BLOCKED_BY_RESPONSE",
    linux: "net::ERR_BLOCKED_BY_RESPONSE",
  },
  webkit: {
    darwin: "cancelled",
    linux: "Load request cancelled",
  },
};

/** The exact wording expected for this browser on this system (process.platform); throws for any other. */
export function refusedFrameWording(browserName: string, platform: string): string {
  const wording = REFUSED_FRAME_WORDING[browserName]?.[platform];
  if (wording === undefined) {
    throw new Error(`No refused-frame wording has been decided for ${browserName} on ${platform}.`);
  }
  return wording;
}
