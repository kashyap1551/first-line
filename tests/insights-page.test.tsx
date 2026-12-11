import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GapCard } from "../app/insights/gap-card";
import InsightsPage from "../app/insights/page";
import { INSIGHTS } from "../lib/insights-copy";

// Step 93: the /insights page, rendered to HTML (no browser, no network, no AI).

const textOf = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

describe("/insights", () => {
  const html = renderToStaticMarkup(<InsightsPage />);
  const text = textOf(html);

  it("says the data is demo data with invented days and clicks", () => {
    expect(text).toContain("The days and the Yes/No clicks are invented");
  });

  it("shows the funnel: asked, answered, confirmed Yes, handed over, unverified", () => {
    const funnel = textOf(/<section aria-labelledby="funnel-heading"[\s\S]*?<\/section>/.exec(html)![0]);
    expect(funnel).toContain("Asked 110 Answered 53 · 48% Customer confirmed Yes 36 · 33% Handed over 50 · 45% Unverified (no click) 17 · 15%");
    expect(funnel).toContain("7 off-topic questions were turned away.");
  });

  it("says plainly that topics are not labelled yet", () => {
    expect(text).toContain(INSIGHTS.topics.notRun);
  });

  it("shows handover reasons by week", () => {
    expect(text).toContain("13–19 Nov");
    expect(text).toContain("AI couldn't answer from the help articles");
  });

  it("lists the eight gap groups with no draft yet, and offers no way to publish", () => {
    expect(text.match(/No draft yet\./g)).toHaveLength(8);
    expect(text).toContain("Do you have a discount for non-profits?");
    expect(html).not.toMatch(/<button[^>]*>\s*(?:Publish|Approve)/i);
  });

  it("sends nothing to an AI: the page's files import no provider", () => {
    for (const file of ["app/insights/page.tsx", "app/insights/gap-card.tsx", "app/insights/wrong-note.tsx"]) {
      expect(readFileSync(file, "utf8")).not.toMatch(/anthropic|ai-provider|lib\/groq|fetch\(/);
    }
  });
});

describe("a draft on the page", () => {
  const draft = {
    title: "Discounts for non-profits",
    questions: ["Do you have a discount for non-profits?"],
    facts: [{ sentence: "Tallyfox has three plans.", article_id: "A02", quote: "Tallyfox has three plans." }],
    to_fill_in: ["Is there a discount for non-profits?"],
    removed: { facts: 2, questions: 0, open: 0 },
    grade: { flagged: [{ number: 1, words: "three" }], unchecked: [] },
  };
  const text = textOf(
    renderToStaticMarkup(
      <GapCard
        number={1}
        gap={{ id: "gap-C125", questions: [{ id: "C125", question: "Do you have a discount for non-profits?", closest: null }] }}
        titles={{ A02: "Plans and prices" }}
        draft={draft}
      />,
    ),
  );

  it("is marked as a draft that needs approval, with each sentence's source", () => {
    expect(text).toContain("Draft, needs approval");
    expect(text).toContain("Tallyfox has three plans.");
    expect(text).toContain("Source: A02 Plans and prices");
    expect(text).toContain("Is there a discount for non-profits?");
  });

  it("says what code left out and what the checker doubts", () => {
    expect(text).toContain("2 sentences left out: the source could not be checked.");
    expect(text).toContain("Please check: this may say more than its source (three).");
  });
});
