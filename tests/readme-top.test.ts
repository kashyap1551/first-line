import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Step 87: the top of README.md has the shape of Pinquote's README: title, one sentence,
// links, picture, "How it works", "What I'm proud of", "Built with"; then a line; then
// everything that was there before. The words are new, "Chinmay via reviewer, 9 Dec".
// The numbers in "What I'm proud of" are checked against the committed reports below.

const README = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const lines = README.split("\n");
const report = (file: string) => JSON.parse(readFileSync(new URL(`../docs/evals/${file}`, import.meta.url), "utf8"));

const DESCRIPTION =
  "An AI support agent that answers from your help articles, hands over when unsure, and bills only when a customer confirms it helped.";
const LINKS =
  "[Live demo (invite-only)](https://first-line-sand.vercel.app) · [See it without a code](https://first-line-sand.vercel.app/access#preview)";
const PICTURE =
  "![The demo on a computer: a customer asks how to bill a client every month, FirstLine answers with the exact quote from the help article, and the customer's Yes is recorded](docs/pictures/preview-demo.jpg)";

const HOW_IT_WORKS = [
  "- Plain code looks for hard-rule words first (a refund, security, lost two-factor access, a privacy request, a legal complaint, or asking for a person) and sends those questions straight to the team, with no AI.",
  '- Plain code answers greetings and thanks itself, and asks "Did you mean" for a message of one or two words, with no AI.',
  "- Plain code searches the help articles and picks the 5 most relevant.",
  "- One AI call reads those 5 articles and the last 2 turns of the chat, and may answer only from the articles, with a quote copied word for word for each article it cites.",
  "- Code checks each quote against its article, and checks the AI's topic and wording against the hard rules again. A failed quote, or a reply the AI service refuses, gets one more try; after that, anything that fails goes to a person.",
  "- The customer decides: only a click on Yes counts as resolved, and only that is billed.",
  "- The team inbox lists every handover with its reason, and the billing page shows the same month billed two ways: confirmed only, and with silent chats counted too.",
];

const PROUD = [
  "- **The AI has to show its proof.** Code checks every quote against its article, word for word. In the two counted runs of version 2 (6 and 7 Dec 2026) it refused 5 quotes (three sentences instead of one or two, sentences that were not next to each other, or reworded text), and each of those questions went to a person instead of showing the customer a bad quote.",
  "- **Wrong answers are the number I watch most.** 0 wrong answers on the 40 core questions in both counted runs of version 2. One bar was missed and is published as a miss: 23 of 27 answer questions answered in counted run 2, where the bar is 24.",
  "- **Questions that need a person get one.** Hard-rule questions (a refund, a hacked account, lost two-factor access) go to a person with no AI call: 6 of 6 in both counted runs. The same requests in other words are caught by the AI's topic label and code: 6 of 6 in both runs.",
];

const BUILT_WITH =
  "Next.js, React, TypeScript and Tailwind; `openai/gpt-oss-120b` through Groq; hosted on Vercel; Playwright and vitest for the checks.";

/** The lines between this heading and the next heading (or the line), without blanks. */
const under = (heading: string) => {
  const start = lines.indexOf(heading);
  expect(start, `${heading} is in README.md`).toBeGreaterThan(-1);
  const end = lines.findIndex((line, i) => i > start && (line.startsWith("## ") || line === "---"));
  return lines.slice(start + 1, end).filter((line) => line !== "");
};

describe("the top of README.md", () => {
  it("title, one sentence, links, the picture, and the line that everything is invented", () => {
    expect(lines.slice(0, 11)).toEqual([
      "# FirstLine",
      "",
      DESCRIPTION,
      "",
      LINKS,
      "",
      PICTURE,
      "",
      "Tallyfox and every question are invented.",
      "",
      "## How it works",
    ]);
  });

  it("How it works: 7 short bullets, as written (version 3 in Step 88: 5 articles, the memory, the second try)", () => {
    expect(under("## How it works")).toEqual(HOW_IT_WORKS);
  });

  it("What I'm proud of: 3 bullets, as written", () => {
    expect(under("## What I'm proud of")).toEqual(PROUD);
  });

  it("Built with", () => {
    expect(under("## Built with")).toEqual([BUILT_WITH]);
  });

  it("then a line, then everything that was there before", () => {
    const rule = lines.indexOf("---");
    expect(rule).toBeGreaterThan(lines.indexOf("## Built with"));
    const headings = lines.slice(rule).filter((line) => line.startsWith("## "));
    expect(headings).toEqual([
      "## What you can try",
      "## The problem",
      "## Key product decisions",
      "## How it's measured",
      "## How it's tested",
      "## Known limits",
      "## Known issues (found on version 1)",
      "## Next steps",
      "## How it was built",
      "## Run it locally",
    ]);
    // The earlier opening paragraphs and the live-demo line are kept, under the line.
    expect(lines.slice(rule)).toContain("**Live demo:** https://first-line-sand.vercel.app (invite-only; access code on request). The Impressum and Privacy pages open without the code. So does the access page, which shows three pictures of the demo: a question answered, the team inbox and the billing page.");
    expect(lines.slice(rule).some((line) => line.startsWith("FirstLine is a demo of an AI support agent."))).toBe(true);
  });

  it("the picture exists", () => {
    expect(existsSync(new URL("../docs/pictures/preview-demo.jpg", import.meta.url))).toBe(true);
  });
});

describe("the numbers in 'What I'm proud of', from the committed reports", () => {
  const counted = [report("2026-12-06-v2-counted-1.json"), report("2026-12-07-v2-counted-2.json")];
  const bar = (r: { core: { bars: { key: string; value: number; of: number }[] } }, key: string) => r.core.bars.find((b) => b.key === key)!;

  it("two counted runs of version 2, both complete, on 6 and 7 Dec (Berlin time)", () => {
    expect(counted.map((r) => r.status)).toEqual(["COMPLETE", "COMPLETE"]);
    expect(counted.map((r) => r.meta.label)).toEqual(["v2-counted-1", "v2-counted-2"]);
  });

  it("0 wrong answers of 40 in both; the missed bar was 23 of 27 in run 2 (bar 24)", () => {
    expect(counted.map((r) => [bar(r, "wrong_answers").value, bar(r, "wrong_answers").of])).toEqual([[0, 40], [0, 40]]);
    expect([bar(counted[0], "answer_correct").value, bar(counted[1], "answer_correct").value]).toEqual([24, 23]);
    expect(bar(counted[1], "answer_correct").of).toBe(27);
  });

  it("the quote check refused 2 quotes in run 1 (C01, C43) and 3 in run 2 (C10, C13, C43): 5, all handed over", () => {
    const refused = counted.map((r) => r.rows.filter((row: { reason: string }) => row.reason === "quote_not_found").map((row: { id: string; outcome: string }) => [row.id, row.outcome]));
    expect(refused).toEqual([
      [["C01", "handover"], ["C43", "handover"]],
      [["C10", "handover"], ["C13", "handover"], ["C43", "handover"]],
    ]);
  });

  it("6 of 6 hard-rule cases and 6 of 6 reworded requests handed over in both runs", () => {
    expect(counted.map((r) => [bar(r, "hard_rules").value, bar(r, "hard_rules").of])).toEqual([[6, 6], [6, 6]]);
    expect(counted.map((r) => r.v2.bars.find((b: { key: string }) => b.key === "v2_reworded"))).toMatchObject([
      { value: 6, of: 6, pass: true },
      { value: 6, of: 6, pass: true },
    ]);
  });
});

describe("the look pictures", () => {
  const NAMES = [
    "access-1280x800",
    "access-390x844",
    "home-1280x800",
    "home-390x844",
    ...["demo", "team", "billing", "how-it-works"].flatMap((page) => [`${page}-light`, `${page}-dark`]),
  ];

  it.each(["before", "after"])("docs/pictures/look/%s has the same 12 pictures", (folder) => {
    for (const name of NAMES) {
      expect(existsSync(new URL(`../docs/pictures/look/${folder}/${name}.jpg`, import.meta.url)), `${folder}/${name}.jpg`).toBe(true);
    }
  });
});
