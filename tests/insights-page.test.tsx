import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { GapCard } from "../app/insights/gap-card";
import InsightsPage from "../app/insights/page";
import { INSIGHTS } from "../lib/insights-copy";

// Step 93: the /insights page, rendered to HTML (no browser, no network, no AI).

// The label and draft files are filled by a paid script. The tests give their own, empty
// here and filled in the last block, so they hold before and after that run.
const files = vi.hoisted(() => ({
  labels: { labels: {} as Record<string, { label: string; quote: string }> },
  drafts: { drafts: [] as Record<string, unknown>[] },
}));
vi.mock("@/content/insights/topic-labels.json", () => ({ default: files.labels }));
vi.mock("@/content/insights/gap-drafts.json", () => ({ default: files.drafts }));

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
    expect(funnel).toContain("Asked 110 Answered 53 · 48% Customer confirmed Yes 36 · 33% Handed over 50 · 45% Waiting for a Yes or No 17 · 15%");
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

// Last, because it fills the two files for this test file's one copy of the page.
describe("/insights once the script has run", () => {
  it("counts the topics and shows the draft in its gap, the other seven still without one", () => {
    files.labels.labels.C125 = { label: "Billing", quote: "discount" };
    files.drafts.drafts.push({
      gapId: "gap-C125",
      title: "Discounts for non-profits",
      questions: ["Do you have a discount for non-profits?"],
      facts: [{ sentence: "Tallyfox has three plans.", article_id: "A02", quote: "Tallyfox has three plans." }],
      to_fill_in: [],
      removed: { facts: 0, questions: 0, open: 0 },
      grade: { flagged: [], unchecked: [] },
    });
    const text = textOf(renderToStaticMarkup(<InsightsPage />));

    expect(text).not.toContain(INSIGHTS.topics.notRun);
    expect(text).toContain("Billing · “discount”");
    // 110 questions, one of them labelled.
    expect(text).toContain("Not labelled 109");
    expect(text).toContain("Discounts for non-profits");
    expect(text.match(/Draft, needs approval/g)).toHaveLength(1);
    expect(text.match(/No draft yet\./g)).toHaveLength(7);
  });
});
