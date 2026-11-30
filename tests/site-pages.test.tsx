import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import DemoPage from "../app/demo/page";
import HowItWorksPage from "../app/how-it-works/page";
import ImpressumPage from "../app/impressum/page";
import Home from "../app/page";
import PrivacyPage from "../app/privacy/page";
import BillingPage from "../app/team/billing/page";
import TeamPage from "../app/team/page";

// Every page is rendered to HTML here (no browser, no network, no AI).

const PAGES: [string, () => ReactElement][] = [
  ["/", () => <Home />],
  ["/demo", () => <DemoPage />],
  ["/team", () => <TeamPage />],
  ["/team/billing", () => <BillingPage />],
  ["/how-it-works", () => <HowItWorksPage />],
  ["/impressum", () => <ImpressumPage />],
  ["/privacy", () => <PrivacyPage />],
];

// The footer, word for word (wording approved by Chinmay on 30 Nov; the
// "Not affiliated" line is the owner decision of 28 Nov, PRD Q8).
const FOOTER_TEXT =
  "FirstLine is a portfolio project by Chinmay Ramesh Kashyap. Tallyfox is an invented company. Nothing on this site is for sale. Not affiliated with FIRST LINE (firstline.cc). Impressum · Privacy";

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .replace(/ ([.,)])/g, "$1")
    .trim();

describe("the shared footer on every page", () => {
  it.each(PAGES)("footer: %s shows the shared footer, exactly", (_, page) => {
    const html = renderToStaticMarkup(page());
    const footers: string[] = html.match(/<footer[\s\S]*?<\/footer>/g) ?? [];
    expect(footers).toHaveLength(1);
    expect(text(footers[0])).toBe(FOOTER_TEXT);
    expect(footers[0]).toMatch(/<a[^>]*href="\/impressum"[^>]*>Impressum<\/a>/);
    expect(footers[0]).toMatch(/<a[^>]*href="\/privacy"[^>]*>Privacy<\/a>/);
  });
});

describe("navigation", () => {
  it.each(PAGES.filter(([path]) => path !== "/"))("%s: the nav has 'How it works' → /how-it-works", (_, page) => {
    expect(renderToStaticMarkup(page())).toMatch(/<a[^>]*href="\/how-it-works"[^>]*>How it works<\/a>/);
  });

  it("/how-it-works is marked as the current page in the nav", () => {
    expect(renderToStaticMarkup(<HowItWorksPage />)).toMatch(
      /<a[^>]*href="\/how-it-works"[^>]*aria-current="page"[^>]*>How it works<\/a>|<a[^>]*aria-current="page"[^>]*href="\/how-it-works"[^>]*>How it works<\/a>/,
    );
  });

  it("landing page: 'How it's measured' goes to /how-it-works, and 'Try the demo' still goes to /demo", () => {
    const html = renderToStaticMarkup(<Home />);
    expect(html).toMatch(/<a[^>]*href="\/how-it-works"[^>]*>How it&#x27;s measured<\/a>/);
    expect(html).toMatch(/<a[^>]*href="\/demo"[^>]*>Try the demo<\/a>/);
  });
});

describe("placeholder legal pages (PRD Q7 still open)", () => {
  it.each([
    ["/impressum", () => <ImpressumPage />, "app/impressum/page.tsx"],
    ["/privacy", () => <PrivacyPage />, "app/privacy/page.tsx"],
  ] as const)("%s says exactly 'This page is being prepared.' and its source has the LEGAL_PLACEHOLDER marker", (_, page, file) => {
    const main = /<main[\s\S]*?<\/main>/.exec(renderToStaticMarkup(page()))![0];
    expect(text(main)).toBe("This page is being prepared.");
    expect(readFileSync(new URL(`../${file}`, import.meta.url), "utf8")).toContain("LEGAL_PLACEHOLDER");
  });
});

describe("npm run check:launch (not part of the launch itself; tested here on temporary files)", () => {
  const script = new URL("../scripts/check-launch.mjs", import.meta.url).pathname;
  const run = (files: string[]) => {
    try {
      const out = execFileSync(process.execPath, [script, ...files], { encoding: "utf8", stdio: "pipe" });
      return { code: 0, out };
    } catch (error) {
      const e = error as { status: number; stdout: string; stderr: string };
      return { code: e.status, out: `${e.stdout}${e.stderr}` };
    }
  };

  it("fails (exit 1) and names the page while a page still has the marker; passes when none has it", () => {
    const dir = mkdtempSync(join(tmpdir(), "firstline-launch-"));
    try {
      const done = join(dir, "done.tsx");
      const todo = join(dir, "todo.tsx");
      writeFileSync(done, "export default function Page() { return <p>Real Impressum</p>; }\n");
      writeFileSync(todo, "// LEGAL_PLACEHOLDER\nexport default function Page() { return <p>This page is being prepared.</p>; }\n");

      const failing = run([done, todo]);
      expect(failing.code).toBe(1);
      expect(failing.out).toContain(todo);
      expect(failing.out).not.toContain(done);

      expect(run([done]).code).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("a README still marked DRAFT: fails (exit 1, named); without it, passes", () => {
    const dir = mkdtempSync(join(tmpdir(), "firstline-launch-"));
    try {
      const page = join(dir, "page.tsx");
      const draft = join(dir, "README-draft.md");
      const approved = join(dir, "README.md");
      writeFileSync(page, "export default function Page() { return <p>Real page</p>; }\n");
      writeFileSync(draft, "DRAFT: wording not yet approved by Chinmay\n\n# FirstLine\n");
      writeFileSync(approved, "# FirstLine\n");

      const failing = run(["--readme", draft, page]);
      expect(failing.code).toBe(1);
      expect(failing.out).toContain(draft);
      expect(failing.out).not.toContain(page);

      expect(run(["--readme", approved, page]).code).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("checks /impressum, /privacy and README.md by default", () => {
    const source = readFileSync(script, "utf8");
    expect(source).toContain('["app/impressum/page.tsx", "app/privacy/page.tsx"]');
    expect(source).toContain('"README.md"');
    expect(source).toContain('"DRAFT:"');
  });
});
