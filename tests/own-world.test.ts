import { describe, expect, it } from "vitest";
import { whose, type Whose } from "../lib/own-world";

// Step 128: whose tickets and bill the menu's "Team inbox" and "Billing" show while own articles
// are switched on. Worked out by hand.

describe("whose record the menu pages show", () => {
  it.each<[string, boolean, string | null, Whose]>([
    ["nothing of the visitor's yet: the demo's", false, null, "demo"],
    ["nothing yet, whatever the address says", false, "own", "demo"],
    ["own articles or tickets: theirs", true, null, "own"],
    ["the demo chat's link, or the demo's button, asks for the demo's", true, "demo", "demo"],
    ["an unknown word in the address changes nothing", true, "other", "own"],
  ])("%s", (_, hasOwn, asked, shown) => {
    expect(whose(hasOwn, asked)).toBe(shown);
  });
});
