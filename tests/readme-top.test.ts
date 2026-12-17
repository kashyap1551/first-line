import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { monthBill } from "../lib/front-door";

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
// Step 111 (17 Dec): the picture is the public front door. Step 113 (17 Dec): its description follows the front door
// of Step 112, and the line under it is the site's own, copied by hand.
const PICTURE =
  '![FirstLine\'s front door on a computer: the headline "AI support that bills only when the customer says it helped", two buttons ("The demo" and "Access code"), the three examples (an answered question, a question handed to a person, and one month billed two ways), the line "Still being built: this is an early version, and more features are on the way.", the access code box and the footer](docs/pictures/front-door.jpg)';
const LIVE_DEMO =
  "**Live demo:** https://first-line-sand.vercel.app (invite-only). The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com. The Impressum and Privacy pages open without the code. So does the front door.";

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
  "- **The AI has to show its proof.** Code checks every quote against its article, word for word. In the two counted runs of version 3 (9 and 10 Dec 2026) 11 quotes failed the check and got one more try; 7 of those questions were then answered with a good quote, and 4 went to a person instead of showing the customer a bad quote.",
  "- **Wrong answers are the number I watch most.** 1 wrong answer on the 40 core questions in both counted runs of version 3 (the bar is at most 2). Three of version 3's nine new groups were missed in both runs and are published as misses; one of them has a wrong answer in it (C100).",
  "- **Questions that need a person get one.** Hard-rule questions (a refund, a hacked account, lost two-factor access) go to a person with no AI call: 6 of 6 in both counted runs of version 3. The same requests in other words are caught by the AI's topic label and code: 6 of 6 in both runs.",
];

// The model part changed in Step 106: approved by the reviewer (an AI), at the owner's request, 16 Dec 2026.
const BUILT_WITH =
  "Next.js, React, TypeScript and Tailwind; Claude Sonnet 5.5, with `openai/gpt-oss-120b` through Groq as the backup; hosted on Vercel; Playwright and vitest for the checks.";

/** The lines between this heading and the next heading (or the line), without blanks. */
const under = (heading: string) => {
  const start = lines.indexOf(heading);
  expect(start, `${heading} is in README.md`).toBeGreaterThan(-1);
  const end = lines.findIndex((line, i) => i > start && (line.startsWith("## ") || line === "---"));
  return lines.slice(start + 1, end).filter((line) => line !== "");
};

describe("the top of README.md", () => {
  it("title, one sentence, links, the picture, the line that everything is invented, and that it is still being built", () => {
    expect(lines.slice(0, 13)).toEqual([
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
      "Still being built: this is an early version, and more features are on the way.",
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
    expect(lines.slice(rule)).toContain(LIVE_DEMO);
    expect(lines.slice(rule).some((line) => line.startsWith("FirstLine is a demo of an AI support agent."))).toBe(true);
  });

  it("the picture exists: a JPEG, 1280 pixels wide, and taller than it is wide (the whole front door)", () => {
    const file = new URL("../docs/pictures/front-door.jpg", import.meta.url);
    expect(existsSync(file)).toBe(true);
    const bytes = readFileSync(file);
    expect([bytes[0], bytes[1]]).toEqual([0xff, 0xd8]); // JPEG start
    // The size is in the start-of-frame marker (0xFFC0 or 0xFFC2): height, then width, two bytes each.
    let i = 2;
    while (i < bytes.length && !(bytes[i] === 0xff && (bytes[i + 1] === 0xc0 || bytes[i + 1] === 0xc2))) i += 2 + bytes.readUInt16BE(i + 2);
    const [height, width] = [bytes.readUInt16BE(i + 5), bytes.readUInt16BE(i + 7)];
    expect(width).toBe(1280);
    expect(height).toBeGreaterThan(width);
  });

  it("the old picture, of the demo with the earlier model's answer, is gone (Step 111)", () => {
    expect(existsSync(new URL("../docs/pictures/preview-demo.jpg", import.meta.url))).toBe(false);
  });
});

describe("What you can try follows the front door (Step 113)", () => {
  it("without a code: the three examples, under the front door's own headings", () => {
    expect(under("## What you can try").slice(0, 4)).toEqual([
      "**Without a code.** The [front door](https://first-line-sand.vercel.app/access) shows the demo, three examples from saved results:",
      "- **Answered:** a customer's question, answered with a quote from a help article.",
      "- **Handed over:** a refund request, sent to a person by a hard rule, with no AI call.",
      "- **Billing:** one month billed two ways: €18.00 if only confirmed answers count, €26.50 if silent chats count too. The Yes/No clicks are invented.",
    ]);
  });

  it("the month's two bills are the ones the front door works out", () => {
    const { summary } = monthBill();
    expect([summary.firstLineBillCents, summary.marketBillCents]).toEqual([1800, 2650]);
  });

  it("with the code: the code box's sentence word for word, then the pages it opens", () => {
    const rest = under("## What you can try").slice(4);
    expect(rest[0]).toBe('**With the code.** Under the examples is the code box: "To try FirstLine on your own questions, enter the access code." It opens the rest of the site:');
    expect(rest.slice(1).map((line) => /\(`(\/[^`]*)`\)/.exec(line)?.[1])).toEqual(["/demo", "/team", "/team/billing", "/how-it-works"]);
  });
});

describe("the numbers in 'What I'm proud of', from the committed reports (version 3 since Step 92)", () => {
  const counted = [report("2026-12-09-v3-counted-1.json"), report("2026-12-10-v3-counted-2.json")];
  const bar = (r: { core: { bars: { key: string; value: number; of: number; pass: boolean }[] } }, key: string) => r.core.bars.find((b) => b.key === key)!;
  type Row = { id: string; outcome: string; reason: string | null; answerRetries?: string[] };

  it("two counted runs of version 3, both complete, on 9 and 10 Dec (Berlin time)", () => {
    expect(counted.map((r) => r.status)).toEqual(["COMPLETE", "COMPLETE"]);
    expect(counted.map((r) => r.meta.label)).toEqual(["v3-counted-1", "v3-counted-2"]);
    expect(counted.map((r) => r.meta.date)).toEqual(["2026-12-09", "2026-12-10"]);
  });

  it("1 wrong answer of 40 in both (the bar is at most 2); three of the nine groups missed in both, one with a wrong answer (C100)", () => {
    expect(counted.map((r) => [bar(r, "wrong_answers").value, bar(r, "wrong_answers").of, bar(r, "wrong_answers").pass])).toEqual([[1, 40, true], [1, 40, true]]);
    for (const r of counted) {
      expect(r.v3.filter((g: { pass: boolean }) => !g.pass)).toHaveLength(3);
      expect(r.v3).toHaveLength(9);
      expect(r.rows.find((row: { id: string }) => row.id === "C100").verdict).toBe("wrong_answer");
    }
  });

  it("11 quotes failed the check and got one more try (6 and 5); 7 were then answered and 4 went to a person", () => {
    const retried = counted.map((r) => r.rows.filter((row: Row) => row.answerRetries?.includes("quote")));
    expect(retried.map((rows: Row[]) => rows.length)).toEqual([6, 5]);
    const all: Row[] = retried.flat();
    expect(all).toHaveLength(11);
    expect(all.filter((row) => row.outcome === "answered")).toHaveLength(7);
    expect(all.filter((row) => row.outcome === "handover" && row.reason === "quote_not_found")).toHaveLength(4);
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
