// Step 120 (security bar): text from strangers is never put into a page as HTML. React escapes
// text it is given; these are the ways around that, and none may appear in the site's code.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? sources(join(dir, entry.name)) : /\.(ts|tsx)$/.test(entry.name) ? [join(dir, entry.name)] : [],
  );

const UNSAFE = /dangerouslySetInnerHTML|\.innerHTML|\.outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function\(/;

describe("no raw HTML from text", () => {
  const files = [...sources("app"), ...sources("lib"), "proxy.ts"];

  it("looks at the site's code", () => {
    expect(files.length).toBeGreaterThan(30);
  });

  it("finds no way of writing text as HTML or running it", () => {
    expect(files.filter((file) => UNSAFE.test(readFileSync(file, "utf8")))).toEqual([]);
  });
});
