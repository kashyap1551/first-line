// Step 121 (night of 27 Dec): the guided try without a code. Twelve prepared questions, each
// with the saved answer of a counted test run, shown with the chat's own code. It asks no AI
// and has nowhere to type. Counts worked out by hand from the list in docs/rounds/STEP-121.md.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { billingSummary } from "../lib/billing";
import { addEvent, eventFromResponse, passToTeam, setFeedback, type ChatEvent } from "../lib/chat-store";
import { guidedSteps, offered } from "../lib/guided-try";
import { OPEN_PATHS } from "../lib/access";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const cases = JSON.parse(read("evals/cases.json")).cases as { id: string; question: string }[];
const run = JSON.parse(read("docs/step-93/compare-sonnet.json")) as {
  meta: { date: string; model: string };
  rows: { id: string; outcome: string; answer: string | null; reason: string | null }[];
};

const IDS = ["C10", "C03", "C02", "C98", "C91", "C106", "C37", "C29", "C112", "C81", "C118", "thanks"];
const steps = guidedSteps();
const step = (id: string) => steps.find((s) => s.id === id)!;

describe("the prepared questions", () => {
  it("are these twelve, in this order", () => {
    expect(steps.map((s) => s.id)).toEqual(IDS);
  });

  it("are worded as in evals/cases.json", () => {
    for (const s of steps.filter((s) => s.id !== "thanks")) {
      expect(s.question, s.id).toBe(cases.find((c) => c.id === s.id)!.question);
    }
    expect(step("thanks").question).toBe("Thanks, that helped!");
  });

  it("carry the run's saved outcome and answer, unchanged", () => {
    for (const s of steps.filter((s) => s.id !== "thanks")) {
      const row = run.rows.find((r) => r.id === s.id)!;
      expect(s.body.outcome, s.id).toBe(row.outcome);
      if (s.body.outcome === "answered") expect(s.body.answer).toBe(row.answer);
      if (s.body.outcome === "handover") expect(s.body.reason).toBe(row.reason);
    }
  });

  it("say whether an AI wrote it (8) or code decided (4), with the run's date", () => {
    expect(run.meta).toMatchObject({ date: "2026-12-15", model: "claude-sonnet-5-5" });
    expect(steps.filter((s) => s.source === "Saved answer from a test run with Claude Sonnet 5.5, 15 Dec 2026.").map((s) => s.id)).toEqual([
      "C10", "C03", "C02", "C98", "C91", "C106", "C37", "C81",
    ]);
    expect(steps.filter((s) => s.source === "Decided by code, no AI.").map((s) => s.id)).toEqual(["C29", "C112", "C118", "thanks"]);
  });

  it("offer the follow-up only after the question it follows, and each question once", () => {
    expect(offered(steps, []).map((s) => s.id)).toEqual(IDS.filter((id) => id !== "C98"));
    expect(offered(steps, ["C02"]).map((s) => s.id)).toEqual(IDS.filter((id) => id !== "C02"));
    expect(offered(steps, ["C02", "C98"]).map((s) => s.id)).toEqual(IDS.filter((id) => id !== "C02" && id !== "C98"));
  });
});

describe("pressing all twelve: the bill and the inbox", () => {
  const now = new Date("2026-12-27T12:00:00Z");
  const pressed = steps.reduce<ChatEvent[]>(
    (events, s) => addEvent(events, eventFromResponse(s.id, now.toISOString(), s.question, s.body)),
    [],
  );

  it("six answered, five handed over, one reply from code; nothing billed yet", () => {
    const summary = billingSummary(pressed, now, 50);
    expect([summary.unconfirmed, summary.handedOver, summary.resolved, summary.firstLineBillCents]).toEqual([6, 5, 0, 0]);
    expect(pressed.filter((e) => e.outcome === "smalltalk")).toHaveLength(1);
  });

  it("two Yes, one No and one pass: €1.00, seven for the team, two unverified", () => {
    const yes = setFeedback(setFeedback(pressed, "C10", "yes"), "C03", "yes");
    const after = passToTeam(setFeedback(yes, "C02", "no"), "C106");
    const summary = billingSummary(after, now, 50);
    expect([summary.resolved, summary.firstLineBillCents, summary.handedOver, summary.unconfirmed]).toEqual([2, 100, 7, 2]);
  });
});

describe("the guard stays closed", () => {
  const files = ["app/try/page.tsx", "app/try/guided-try.tsx", "app/demo/bot-message.tsx", "lib/guided-try.ts"];

  it("the page opens without the code", () => {
    expect(OPEN_PATHS).toContain("/try");
  });

  it.each(files)("%s sends nothing and has nowhere to type", (file) => {
    const source = read(file);
    for (const way of [/fetch\(/, /\/api\/answer/, /<input/, /<textarea/, /<form/, /contentEditable/, /localStorage/, /sendBeacon/, /WebSocket/]) {
      expect(source, String(way)).not.toMatch(way);
    }
  });
});
