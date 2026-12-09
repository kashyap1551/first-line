import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readCases } from "../lib/eval-cases";
import { articles } from "../lib/help-centre";
import { PREVIEW } from "../lib/site-copy";
import { matchRule } from "../lib/rules";
import { search } from "../lib/search";

// Step 88: the version 3 merge list, the parts that are words. The wording is new and approved as
// "Chinmay via reviewer, 9 Dec". Every claim that code can check is checked against the code, so
// the README cannot say something the code doesn't do. Version 3's measured results are
// placeholders until its counted runs are done (npm run check:merge, tests/check-merge.test.ts).

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const README = read("README.md");
const lines = README.split("\n");
const PRD = read("docs/PRD.md").split("\n");
const CASES = (() => {
  const loaded = readCases(read("evals/cases.json"));
  if ("error" in loaded) throw new Error(loaded.error);
  return loaded.cases;
})();
const question = (id: string) => CASES.find((c) => c.id === id)!.question;

describe("README: version 3 in the steps and decisions (8 and 9 Dec)", () => {
  it("nothing still says 3 articles, one AI call, or lists the retry as a future step", () => {
    expect(README).not.toMatch(/top 3|3 most relevant|those 3 articles|from 3 articles/);
    expect(README).not.toContain("One AI call, answering");
    expect(README).not.toContain("Ask the AI once more when its quote fails the check");
    expect(README).not.toContain("planned for version 3");
    expect(README).not.toContain("one is planned for version 3");
  });

  it("Key product decisions: up to two AI calls and 5 articles, the quote per article, no dead ends, the memory", () => {
    expect(lines).toContain(
      "- **Up to two AI calls, answering only from 5 articles.** Plain code searches and picks the top 5; the AI may answer only from them, and also sees the last 2 turns of the chat. It gets one more try per question if its reply is refused or its quote fails the check. Why: the AI only reads and writes wording; plain code decides and counts.",
    );
    expect(lines).toContain(
      "- **Code checks each quote word for word.** Every answer must carry a quote for each article it cites, copied from that article, or the question goes to a person (after the one more try). Why: the evidence behind every answer can be checked by code, not taken on trust.",
    );
    expect(lines).toContain(
      "- **No dead ends.** When the AI is busy, slow, unreachable or switched off, the question becomes a ticket for the team; when a question is off-topic, a very short message or only half answered, the customer is offered a person. None of these is billed. Why: before version 3 a busy demo told the customer to try again in a minute and nothing reached the team.",
    );
    expect(lines).toContain(
      '- **The chat is remembered, a little.** The last 2 turns go with each question, so a follow-up like "which plans have that?" can be answered. Why: customers ask follow-ups. The cost: those turns go to the AI provider with the question (the privacy page says so).',
    );
  });

  it("the search-miss decision says which synonyms were added and why they prove little", () => {
    expect(lines).toContain(
      '- **An unneeded handover is the safer error.** When search misses the right article (a customer says "branding", the article says "logo"), the question goes to a person instead of being guessed. Why: wrong answers are the measure that matters most (SPEC); a handover is the safer error. Version 3 added 13 synonyms for known misses ("dollars", "backup"), so gains on those questions are not evidence about unseen questions: the held-out run is. C85 and C87 stay as misses.',
    );
  });

  it("the quote-rule decision says version 3 asks once more first", () => {
    expect(README).toContain("In version 3 the AI gets one more try first.");
  });
});

describe("README: the explanation of the demo without the code (Step 88, point 2)", () => {
  it("the live-demo line says the access page shows three pictures, and the gate page has exactly those three", () => {
    expect(lines).toContain(
      "**Live demo:** https://first-line-sand.vercel.app (invite-only; access code on request). The Impressum and Privacy pages open without the code. So does the access page, which shows three pictures of the demo: a question answered, the team inbox and the billing page.",
    );
    expect(PREVIEW.pictures).toHaveLength(3);
    expect(PREVIEW.pictures.map((p) => p.caption.split(":")[0])).toEqual(["The demo", "The team inbox", "Billing"]);
  });
});

describe("README: 'How it's measured' and the version 3 placeholders (Step 88, points 3 and 4)", () => {
  it("the version 3 run plan is a bullet, with the 65 new cases", () => {
    expect(lines).toContain(
      "- Version 3: practice runs on part of the questions (8 Dec 2026, not counted); then two counted runs with the same code, settings and fingerprint of the AI's instructions, and one held-out run. 65 cases (C61–C125) were added for version 3, so the answer key now has 125.",
    );
    expect(CASES).toHaveLength(125);
    expect(CASES.filter((c) => Number(c.id.slice(1)) >= 61)).toHaveLength(65);
    expect(CASES.at(-1)!.id).toBe("C125");
  });

  it("the placeholders are clearly marked, never a guess", () => {
    expect(lines).toContain(
      "**Version 3's counted runs: to come.** The table above is version 2, the last version measured. No version 3 result is published yet.",
    );
    expect(README).toContain("Version 2 had no held-out run. Version 3's held-out run: to come.");
    expect(README).toContain("Version 3's counted runs: to come.");
  });

  it("'How it's tested' is dated 9 Dec and no longer carries the 7 Dec numbers or the expected failures", () => {
    expect(lines).toContain("Numbers from 9 Dec 2026.");
    expect(lines).not.toContain("Numbers from 7 Dec 2026.");
    expect(README).not.toContain("956 automated tests");
    expect(README).not.toContain("61 browser tests");
    expect(README).not.toContain("are expected to fail");
    expect(lines).toContain(
      "- **The AI's answers** are measured separately, by the eval above. Version 2: two counted runs of the same 60 hand-written questions; counted run 1 passed all seven bars and counted run 2 missed one (answer cases 23 of 27, bar at least 24). Version 3's counted runs: to come.",
    );
  });
});

describe("README: Known limits, Known issues and Next steps after version 3", () => {
  it("the search limit names a miss that is still a miss (checked in code below)", () => {
    expect(lines).toContain(
      '- Keyword search still misses some different wording ("branding" where the article says "logo") and long questions. These end up as handovers, not wrong answers.',
    );
    expect(lines).toContain(
      "- A question can go to the AI twice (a refused reply or a failed quote), so a slow answer can take up to about 30 seconds.",
    );
  });

  it("Known issues: what version 3 does with the 6 Dec messages, checked on 9 Dec", () => {
    expect(lines).toContain("Version 3, checked on 9 Dec by running the same messages through the current code (no AI call):");
    expect(lines).toContain(
      '- "This is useless. I want to speak to a manager now." (C118) now fires a hard rule and goes to the team.',
    );
    expect(lines).toContain(
      '- "Someone logged into my account from another country." (C112) now fires the security rule: the handover is marked urgent.',
    );
    expect(lines).toContain(
      '- "Please delete all my personal data." (C120) still fires no hard rule. It depends on the AI\'s topic label, as in version 2.',
    );
    expect(lines).toContain(
      '- Search now finds the right article for "Can I invoice in US dollars?" (C16) and "Can my accountant get access to my account?" (C122), after synonyms were added for these known misses. "How do I put my company\'s branding on invoices?" (C85) still does not find its article.',
    );
    expect(lines).toContain(
      "- A busy demo now makes a ticket for the team instead of asking the customer to try again, and urgent handovers are marked in the team inbox.",
    );
  });

  it("Next steps: version 3 is built and waits for its measurement", () => {
    const start = lines.indexOf("## Next steps");
    const end = lines.findIndex((line, i) => i > start && line.startsWith("## "));
    const steps = lines.slice(start + 1, end).filter((line) => line !== "");
    expect(steps[0]).toBe(
      "- Measure version 3: two counted runs and a held-out set on the 125 questions. It is built (it offers a person instead of a dead end, answers greetings without the AI, finds articles worded differently, remembers the last two turns of a chat and asks the AI once more when a quote fails) but not yet measured.",
    );
    expect(steps).toHaveLength(4);
  });
});

describe("README: Run it locally lists the version 3 eval labels and the merge check", () => {
  it("the labels, with version 3's four", () => {
    expect(lines).toContain(
      "The eval labels are `calibration`, `calibration-2`, `counted-1`, `counted-2` and `heldout` (version 1), `v1-baseline`, `v2-practice`, `v2-counted-1`, `v2-counted-2` and `v2-heldout` (version 2), and `v3-practice`, `v3-counted-1`, `v3-counted-2` and `v3-heldout` (version 3); `--cases` and `--out` let a run use a question file and report folder outside the repo. A held-out run (`heldout`, `v2-heldout` or `v3-heldout`) is refused unless both `--cases` and `--out` are outside the repo.",
    );
  });

  it("the example run uses version 3's numbers (the runner's own estimate for the 125 cases)", () => {
    expect(README).toContain(
      "npm run eval -- --label v3-practice   # a real eval run of all 125 cases: about 100 AI calls, 169,000 tokens and 52 minutes; needs GROQ_EVAL_API_KEY",
    );
    expect(README).not.toContain("about 53 AI calls, 68,000 tokens and 23 minutes");
  });

  it("npm run check:merge is listed, next to check:launch", () => {
    expect(README).toContain(
      "npm run check:merge    # fails while a version 3 result is still a placeholder (\"to come\")",
    );
  });
});

describe("what the README says about version 3, checked against the code", () => {
  it("C118 (a manager) is a hard rule: asking for a person", () => {
    expect(matchRule(question("C118"))).toBe("asked_for_human");
  });

  it("C112 (a login from another country) is a hard rule: security", () => {
    expect(matchRule(question("C112"))).toBe("security");
  });

  it("C120 (delete all my personal data) is still no hard rule", () => {
    expect(matchRule(question("C120"))).toBeNull();
  });

  it("search finds A16 for C16 and A19 for C122, and still not A01 for C85 (and not A05 for C87)", () => {
    const top = (id: string) => search(question(id), articles).map((a) => a.id);
    expect(top("C16")[0]).toBe("A16");
    expect(top("C122")).toContain("A19");
    expect(top("C85")).not.toContain("A01");
    expect(top("C87")).not.toContain("A05");
    expect(top("C16")).toHaveLength(5);
  });
});

describe("PRD 4.1 (Step 88: points 3 and 4 say top 5 and up to two calls)", () => {
  it("point 3: the top 5 articles", () => {
    expect(PRD).toContain("3. Keyword search that picks the top 5 articles.");
  });

  it("point 4: answers only from those 5 articles, sees the last 2 turns, one more try", () => {
    expect(PRD).toContain(
      "4. One AI call (and one more try if its reply is refused or its quote fails the check) that answers only from those 5 articles and the last 2 turns of the chat. It must return the article ID and an exact supporting line for each article it cites, and code checks each line word for word (see 4.5). Plain code also re-checks the AI's answer and quote against the hard-rule words.",
    );
    expect(PRD.join("\n")).not.toMatch(/top 3|those 3 articles/);
  });
});
