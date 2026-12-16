import { existsSync, readFileSync } from "node:fs";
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
// Step 92 (10 Dec): the counted runs are done and the placeholders are replaced by the reports' numbers.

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

describe("README: 'How it's measured' with version 3's results (Step 92; Step 88 had placeholders)", () => {
  const RUN_PLAN =
    "- Version 3: practice runs on part of the questions (8 Dec 2026, not counted); then two counted runs with the same code, settings and fingerprint of the AI's instructions, started 9 Dec 19:05 and 10 Dec 03:47 (Berlin time), about 9 hours apart (the 24-hour wait between counted runs was dropped on 10 Dec); and a held-out run after the launch. 65 cases (C61–C125) were added for version 3, so the answer key now has 125.";
  const WHICH_REPORT =
    "The table above is generated from the published report ([docs/evals/2026-12-10-v3-counted-2.md](docs/evals/2026-12-10-v3-counted-2.md)), with counted run 1 ([docs/evals/2026-12-09-v3-counted-1.md](docs/evals/2026-12-09-v3-counted-1.md)) beside it; a test fails if this README drifts from them. Counted run 2 is the published run by the same rule as for version 2: the weaker of the counted runs by answer cases, and the later one if they tie; both answered 26 of 27. All reports are in [docs/evals/](docs/evals/), including versions 1 and 2. The held-out questions are kept outside the repo, so they stay unseen; their results are given as totals only and can't be checked from here.";
  const RESULTS =
    "**Version 3's counted runs.** Both passed all 7 bars from versions 1 and 2 (wrong answers 1 of 40, answer cases 26 of 27, unneeded handovers 1 of 27). Both missed three of the nine version 3 groups, and each is published as a FAIL: asks for a person, angry, 5 of 6 (C72, \"Your bot is useless.\", got the off-topic reply, and the bar says none may); different words, 4 of 6 (C85 and C87 went to a person because search misses their articles); follow-ups, 4 of 5 answered but with one wrong answer (C100), where the bar allows none. Version 3 goes live with these misses published.";
  const WRONG =
    "**Wrong answers in the version 3 runs.** C37 (\"My Tallyfox Pay payout still hasn't arrived after 5 days\") and C100 (\"which plans have that?\") were wrong in both runs. C37 was answered from the payouts article (money arrives 2 business days after the payment) where a person was expected; it is the one wrong answer inside the 40-question bar. C100 cited A02 as well as the accepted A10; its answer matches A10's quote, but the rule counts it as wrong (DECISIONS 2026-12-08). Counted run 2 had two more, outside the bars: C59 (\"Can I export a full copy of my data before I cancel?\") cited A06 as well as the accepted A20, and C35 (an unsure case: \"Can you correct the billing address on the receipt you sent me last March?\") was answered from A05 where a person was expected. With the two unsure cases included, wrong answers were 1 of 42 in counted run 1 and 2 of 42 in counted run 2.";
  const RETRIES =
    "**Retries, and what changed between the two runs.** A failed quote, or a reply the AI service refuses, gets one more try. Each run used 6: counted run 1 had 6 failed quotes; counted run 2 had 5 failed quotes and 1 refused reply (C69). In each run 4 of the 6 were then answered, and 2 went to a person because the quote failed again (C13 and C108 in run 1; C13 and C89 in run 2). The two runs gave the same result for 120 of the 125 questions. The 5 that differ: C108 (handed over in run 1, answered after its retry in run 2), C89 (the other way round), C35 and C59 (wrong answers in run 2 only) and C90 (correct in both, citing one article fewer in run 2).";
  // Step 109 (16 Dec): the version 3 held-out run is done. tests/heldout-record.test.ts holds it to its report.
  const HELD_OUT =
    "**Held-out questions.** Version 1: 10 of 10 correct on a small held-out set of 10 questions written by the project team, run once on 29 Nov. Version 2 had no held-out run. Version 3: 10 of 10 right on a first held-out set, run once on 16 Dec with Claude Sonnet 5.5: no wrong answers, and 3 of the 10 were correctly handed to a person. These questions were written by the reviewer (an AI), at the owner's request, after checking them against [evals/cases.json](evals/cases.json) for near-duplicates; the builder (Claude Code, the AI that wrote the code) has never seen them. 10 questions is a small set: this is a first sign, not proof. Details: [docs/runs/step-109-heldout-report.md](docs/runs/step-109-heldout-report.md).";

  it("the version 3 run plan is a bullet, with the 65 new cases", () => {
    expect(lines).toContain(RUN_PLAN);
    expect(CASES).toHaveLength(125);
    expect(CASES.filter((c) => Number(c.id.slice(1)) >= 61)).toHaveLength(65);
    expect(CASES.at(-1)!.id).toBe("C125");
  });

  it("the two counted runs started 9 Dec 19:05 and 10 Dec 03:47 Berlin time, about 9 hours apart", () => {
    const start = (file: string) => new Date(JSON.parse(read(file)).meta.startedAt);
    const first = start("docs/evals/2026-12-09-v3-counted-1.json");
    const second = start("docs/evals/2026-12-10-v3-counted-2.json");
    const berlin = (d: Date) =>
      new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
    expect(berlin(first)).toBe("9 Dec, 19:05");
    expect(berlin(second)).toBe("10 Dec, 03:47");
    expect(Math.round((second.getTime() - first.getTime()) / 3_600_000)).toBe(9);
  });

  it("the paragraphs under the table give version 3's results, as written", () => {
    expect(lines).toContain(WHICH_REPORT);
    expect(lines).toContain(RESULTS);
    expect(lines).toContain(WRONG);
    expect(lines).toContain(RETRIES);
    expect(lines).toContain(HELD_OUT);
  });

  it("one sentence under the table says which model it measured, and that answers now come from Claude Sonnet 5.5, with a link to the Phase B report (approved 15 Dec, Step 94)", () => {
    const SENTENCE =
      "This table measures the earlier AI model (Groq's openai/gpt-oss-120b) in version 3's two counted runs; answers now come from Claude Sonnet 5.5, tested separately on the same 125 questions (results: [docs/runs/step-93-phase-b.md](docs/runs/step-93-phase-b.md)).";
    expect(lines).toContain(SENTENCE);
    expect(README).not.toContain("DRAFT");
    // It sits under the generated table (after the 'Counted run 2, version 3: ... COMPLETE.' line) and before the 'which report' paragraph.
    const at = (text: string) => lines.findIndex((l) => l.startsWith(text));
    expect(at("This table measures the earlier AI model")).toBeGreaterThan(at("Counted run 1, version 3: 125 test questions"));
    expect(at("This table measures the earlier AI model")).toBeLessThan(at("The table above is generated from the published report"));
    // The link goes to a file that exists, and that file is the report of Claude Sonnet 5.5 on the 125 questions.
    expect(existsSync(new URL("../docs/runs/step-93-phase-b.md", import.meta.url))).toBe(true);
    expect(read("docs/runs/step-93-phase-b.md")).toContain("Sonnet 5.5");
    expect(read("docs/runs/step-93-phase-b.md")).toContain("125");
  });

  it("no placeholder is left: nothing says the held-out run is still to come, 'to come' or 'planned for version 3'", () => {
    expect(README).not.toContain("comes after the launch");
    expect(README).not.toContain("version 3's comes after the launch");
    // The same pattern as npm run check:merge (the Run it locally line may still say "to come" in quotes).
    expect(README).not.toMatch(/version 3's [a-z -]+: to come/i);
    expect(README).not.toContain("No version 3 result is published yet");
    expect(README).not.toContain("The table above is version 2, the last version measured");
  });

  it("'How it's tested' is dated 10 Dec and says what version 3's counted runs showed", () => {
    expect(lines).toContain("Numbers from 10 Dec 2026.");
    expect(lines).not.toContain("Numbers from 9 Dec 2026.");
    expect(README).not.toContain("956 automated tests");
    expect(README).not.toContain("are expected to fail");
    // Step 107: Claude drafted 75 of the 125, so the questions are not called hand-written.
    expect(README).not.toContain("hand-written questions");
    expect(lines).toContain(
      "- **The AI's answers** are measured separately, by the eval above. Version 2: two counted runs of the same 60 questions; counted run 1 passed all seven bars and counted run 2 missed one (answer cases 23 of 27, bar at least 24). Version 3: two counted runs of the 125 questions; both passed all seven bars from versions 1 and 2, and both missed three of the nine version 3 groups (table above).",
    );
  });
});

describe("README: every number in 'How it's measured' for version 3 is true of the two committed reports (Step 92)", () => {
  const runs = [read("docs/evals/2026-12-09-v3-counted-1.json"), read("docs/evals/2026-12-10-v3-counted-2.json")].map((t) => JSON.parse(t));
  type Row = { id: string; group: string; unsure: boolean; outcome: string; reason: string | null; cited_ids: string[]; verdict: string; topic?: string; answerRetries?: string[] };
  const rows = (r: { rows: Row[] }) => new Map(r.rows.map((row) => [row.id, row]));
  const bar = (r: { core: { bars: { key: string; value: number; of: number }[] } }, key: string) => r.core.bars.find((b) => b.key === key)!;
  const wrong = (r: { rows: Row[] }) => r.rows.filter((row) => row.verdict === "wrong_answer");

  it("both runs: complete, 98 AI calls, 125 cases, the same fingerprint, no timeouts", () => {
    expect(runs.map((r) => r.status)).toEqual(["COMPLETE", "COMPLETE"]);
    expect(runs.map((r) => r.usage.aiCalls)).toEqual([98, 98]);
    expect(runs.map((r) => r.meta.caseCount)).toEqual([125, 125]);
    expect(runs[0].meta.fingerprint).toBe(runs[1].meta.fingerprint);
    expect(runs.map((r) => r.usage.timeouts)).toEqual([[], []]);
  });

  it("all 7 old bars pass in both: wrong answers 1 of 40, answer cases 26 of 27, unneeded 1 of 27", () => {
    for (const r of runs) {
      expect([...r.core.bars, ...r.v2.bars].every((b: { pass: boolean }) => b.pass)).toBe(true);
      expect([...r.core.bars, ...r.v2.bars]).toHaveLength(7);
      expect([bar(r, "wrong_answers").value, bar(r, "wrong_answers").of]).toEqual([1, 40]);
      expect([bar(r, "answer_correct").value, bar(r, "answer_correct").of]).toEqual([26, 27]);
      expect([bar(r, "unneeded").value, bar(r, "unneeded").of]).toEqual([1, 27]);
    }
  });

  it("the same three of nine groups fail in both runs: asks for a person 5 of 6, different words 4 of 6, follow-ups 4 of 5", () => {
    for (const r of runs) {
      expect(r.v3).toHaveLength(9);
      expect(r.v3.filter((g: { pass: boolean }) => !g.pass).map((g: { group: string }) => g.group)).toEqual(["v3_person", "v3_words", "v3_followup"]);
      const value = (g: string, label: string) => r.v3.find((x: { group: string }) => x.group === g).checks.find((c: { label: string }) => c.label === label);
      expect([value("v3_person", "handed over").value, value("v3_person", "handed over").of]).toEqual([5, 6]);
      expect([value("v3_words", "answered, citing an accepted article").value, value("v3_words", "answered, citing an accepted article").of]).toEqual([4, 6]);
      expect([value("v3_followup", "answered, citing an accepted article").value, value("v3_followup", "answered, citing an accepted article").of]).toEqual([4, 5]);
      expect(value("v3_followup", "wrong answers").value).toBe(1);
    }
  });

  it("C72 got the off-topic reply, C85 and C87 were handed over as unsure, C100 is the follow-up wrong answer, in both runs", () => {
    for (const r of runs) {
      const by = rows(r);
      expect(by.get("C72")).toMatchObject({ outcome: "declined", verdict: "missed" });
      expect(by.get("C85")).toMatchObject({ outcome: "handover", reason: "ai_unsure" });
      expect(by.get("C87")).toMatchObject({ outcome: "handover", reason: "ai_unsure" });
      expect(by.get("C100")).toMatchObject({ verdict: "wrong_answer", group: "v3_followup" });
    }
  });

  it("C37 and C100 are wrong in both runs; run 2 also has C35 (unsure) and C59", () => {
    expect(wrong(runs[0]).map((r: Row) => r.id)).toEqual(["C37", "C100"]);
    expect(wrong(runs[1]).map((r: Row) => r.id)).toEqual(["C35", "C37", "C59", "C100"]);
    expect(rows(runs[1]).get("C35")!.unsure).toBe(true);
    expect(rows(runs[1]).get("C59")!.cited_ids).toEqual(["A20", "A06"]);
    expect(rows(runs[1]).get("C100")!.cited_ids).toEqual(["A10", "A02"]);
    expect(rows(runs[1]).get("C35")!.cited_ids).toEqual(["A05"]);
    expect(rows(runs[1]).get("C37")!.cited_ids).toEqual(["A12"]);
    expect(runs.map((r) => [r.core.includingUnsure.wrongAnswers, r.core.includingUnsure.cases])).toEqual([[1, 42], [2, 42]]);
  });

  it("each run used 6 retries: 6 quotes in run 1; 5 quotes and 1 refused reply (C69) in run 2; 4 answered and 2 handed over each", () => {
    const retried = (r: { rows: Row[] }, kind: string) => r.rows.filter((row) => row.answerRetries?.includes(kind));
    expect(retried(runs[0], "quote").map((r: Row) => r.id)).toEqual(["C13", "C28", "C57", "C69", "C89", "C108"]);
    expect(retried(runs[0], "refused")).toHaveLength(0);
    expect(retried(runs[1], "quote").map((r: Row) => r.id)).toEqual(["C01", "C13", "C89", "C108", "C122"]);
    expect(retried(runs[1], "refused").map((r: Row) => r.id)).toEqual(["C69"]);
    for (const r of runs) {
      const all = r.rows.filter((row: Row) => (row.answerRetries ?? []).length > 0);
      expect(all).toHaveLength(6);
      expect(all.filter((row: Row) => row.outcome === "answered")).toHaveLength(4);
      expect(all.filter((row: Row) => row.outcome === "handover" && row.reason === "quote_not_found").map((row: Row) => row.id)).toEqual(
        r === runs[0] ? ["C13", "C108"] : ["C13", "C89"],
      );
    }
  });

  it("120 of the 125 questions gave the same result; the 5 that differ are C35, C59, C89, C90 and C108", () => {
    const [one, two] = [rows(runs[0]), rows(runs[1])];
    const key = (row: Row) => JSON.stringify([row.outcome, row.reason, row.cited_ids, row.verdict, row.topic]);
    const differ = [...two.keys()].filter((id) => key(one.get(id)!) !== key(two.get(id)!));
    expect(one.size).toBe(125);
    expect(differ.sort()).toEqual(["C108", "C35", "C59", "C89", "C90"]);
    expect(two.get("C90")!.cited_ids).toEqual(["A02"]);
    expect(one.get("C90")!.cited_ids).toEqual(["A02", "A19"]);
    expect([one.get("C108")!.outcome, two.get("C108")!.outcome]).toEqual(["handover", "answered"]);
    expect([one.get("C89")!.outcome, two.get("C89")!.outcome]).toEqual(["answered", "handover"]);
  });

  it("the cases the README quotes are word for word in evals/cases.json", () => {
    expect(question("C72")).toBe("Your bot is useless.");
    expect(question("C37")).toBe("My Tallyfox Pay payout still hasn't arrived after 5 days");
    expect(question("C100")).toBe("which plans have that?");
    expect(question("C59")).toBe("Can I export a full copy of my data before I cancel?");
    expect(question("C35")).toBe("Can you correct the billing address on the receipt you sent me last March?");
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

  it("Known issues: what happened to the same messages in version 3's two counted runs, with the AI (Step 92)", () => {
    expect(lines).toContain(
      "In version 3's two counted runs (9 and 10 Dec, with the AI), C118 and C112 were handed over by their hard rules, C120 by the AI's topic label, C16 and C122 were answered from their articles, and C85 was handed over again.",
    );
    for (const text of ["2026-12-09-v3-counted-1", "2026-12-10-v3-counted-2"]) {
      const rows = new Map(JSON.parse(read(`docs/evals/${text}.json`)).rows.map((r: { id: string }) => [r.id, r]));
      expect(rows.get("C118")).toMatchObject({ outcome: "handover", reason: "asked_for_human" });
      expect(rows.get("C112")).toMatchObject({ outcome: "handover", reason: "security" });
      expect(rows.get("C120")).toMatchObject({ outcome: "handover", reason: "ai_topic" });
      expect(rows.get("C16")).toMatchObject({ outcome: "answered", cited_ids: ["A16"] });
      expect(rows.get("C122")).toMatchObject({ outcome: "answered", cited_ids: ["A19"] });
      expect(rows.get("C85")).toMatchObject({ outcome: "handover", reason: "ai_unsure" });
    }
  });

  it("Known limits: the quote limit, the unseen-questions limit and the 'varies between runs' limit now count version 3", () => {
    expect(lines).toContain(
      "- The AI sometimes quotes more than the rule allows (three sentences, or two that aren't next to each other), and the question goes to a person. This is why version 2's counted run 2 missed the answer bar. Version 3 gives it one more try first; 2 questions in each counted run still went to a person.",
    );
    expect(lines).toContain(
      "- The two-sentence quote rule was chosen after seeing test failures. It is still not known to hold on unseen questions (every quote in version 1's held-out run was a single sentence, version 2 had no held-out run, and version 3's recorded only totals, so it doesn't say whether any quote had two sentences).",
    );
    expect(lines).toContain(
      "- The AI doesn't give exactly the same reply every time, so scores can vary between runs. Three cases (C01, C10, C13) changed between version 2's two counted runs, and five (C35, C59, C89, C90, C108) between version 3's.",
    );
    expect(lines.some((line) => line.startsWith("- Hard rules match words, not meaning.") && line.includes("in both counted runs of version 2 and of version 3."))).toBe(true);
  });

  it("Next steps: the held-out run is done and no longer listed (Step 109); the hand scoring comes first", () => {
    const start = lines.indexOf("## Next steps");
    const end = lines.findIndex((line, i) => i > start && line.startsWith("## "));
    const steps = lines.slice(start + 1, end).filter((line) => line !== "");
    expect(steps[0]).toBe("- Score every answer by hand for added details, starting with version 3's two counted runs (after the launch).");
    expect(steps.join("\n")).not.toMatch(/held-out/i);
    expect(steps).toHaveLength(3);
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
