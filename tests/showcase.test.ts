import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The three showcase pictures (overnight run, 15 Dec). Sizes worked out by hand:
// 1440 x 900 at device scale 2 is 2880 x 1800; 390 x 844 at scale 3 is 1170 x 2532.

/** Width and height from a PNG's header: bytes 16-23. */
const pngSize = (file: string) => {
  const bytes = readFileSync(new URL(`../docs/pictures/showcase/${file}`, import.meta.url));
  expect(bytes.subarray(1, 4).toString("ascii"), `${file} is a PNG`).toBe("PNG");
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
};

describe("the showcase pictures", () => {
  it.each([
    ["desktop-hero.png", 2880, 1800],
    ["desktop-new.png", 2880, 1800],
    ["phone.png", 1170, 2532],
  ])("%s is %i x %i", (file, width, height) => {
    expect(existsSync(new URL(`../docs/pictures/showcase/${file}`, import.meta.url)), file).toBe(true);
    expect(pngSize(file)).toEqual([width, height]);
  });
});

describe("the README's new section", () => {
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  const lines = readme.split("\n");
  const start = lines.indexOf("## What is new in this version");
  const section = lines.slice(start + 1, lines.indexOf("## What I'm proud of")).join("\n");

  // Step 95 (15 Dec): the reviewer approved the section's words, so the "Draft words" line is gone.
  it("sits between How it works and What I'm proud of, and no longer says its words are a draft", () => {
    expect(start).toBeGreaterThan(lines.indexOf("## How it works"));
    expect(section).not.toMatch(/draft words|waiting for Chinmay's approval/i);
    expect(section.trim().split("\n")[0]).toMatch(/^- \*\*An Insights page for the support team\.\*\*/);
  });

  it("shows the three pictures", () => {
    for (const file of ["desktop-hero.png", "desktop-new.png", "phone.png"]) {
      expect(section).toContain(`docs/pictures/showcase/${file}`);
    }
  });
});
