import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CASES_FILE, REPORT_FILE, SONNET_REPORT_FILE, recorded, recordedSonnet } from "../e2e/recorded-replies";

// Step 87: the pictures on the access page and in the README are taken with a fake AI
// that gives back replies recorded in a committed eval report, word for word. These
// are the sentences copied by hand from docs/evals/2026-12-08-v3-practice-3 (the
// report) and evals/cases.json (the questions). No AI is called.

const C10_QUESTION = "How do I bill a client every month automatically?";
const C10_ANSWER =
  "To set up automatic monthly billing, go to Invoices → Recurring → New schedule, select the client and line items, and choose monthly as the billing frequency.";
const C10_QUOTE =
  "Go to Invoices → Recurring → New schedule. Choose the client, the line items and how often to bill: weekly, monthly, quarterly or yearly.";

describe("recorded replies", () => {
  it("the report is a practice run of 8 Dec 2026, not a counted run", () => {
    const meta = JSON.parse(readFileSync(REPORT_FILE, "utf8")).meta;
    expect(meta.label).toBe("v3-practice");
    expect(meta.date).toBe("2026-12-08");
  });

  it("C10 is the question and the reply, word for word", () => {
    expect(recorded("C10")).toEqual({
      id: "C10",
      question: C10_QUESTION,
      reply: {
        outcome: "answered",
        answer: C10_ANSWER,
        cited_ids: ["A10"],
        quotes: [{ article_id: "A10", quote: C10_QUOTE }],
      },
    });
  });

  it("C85: the AI was unsure, so the reply is a handover with the report's reason", () => {
    const { question, reply } = recorded("C85");
    expect(question).toBe("How do I put my company's branding on invoices?");
    expect(reply).toEqual({ outcome: "handover", reason: "ai_unsure", summary: question });
  });

  // Step 113: the README's phone picture shows the model that answers today. Copied by hand from
  // docs/step-93/compare-sonnet.json, case C10: the same reply as on the front door.
  it("C10 as Claude Sonnet 5.5 answered it on 15 Dec, word for word", () => {
    expect(JSON.parse(readFileSync(SONNET_REPORT_FILE, "utf8")).meta).toMatchObject({ date: "2026-12-15", model: "claude-sonnet-5-5" });
    expect(recordedSonnet("C10")).toEqual({
      id: "C10",
      question: C10_QUESTION,
      reply: {
        outcome: "answered",
        answer:
          "Use recurring invoices: go to Invoices → Recurring → New schedule, choose the client, line items and how often to bill (monthly is an option). Each invoice can be sent automatically or saved as a draft for you to check first. This is available on Solo and Team.",
        cited_ids: ["A10"],
        quotes: [{ article_id: "A10", quote: "Choose the client, the line items and how often to bill: weekly, monthly, quarterly or yearly." }],
      },
    });
  });

  it("the README's phone picture is taken with that reply, not the earlier model's", () => {
    const script = readFileSync("e2e/showcase.pictures.ts", "utf8");
    expect(script).toContain('recordedSonnet("C10")');
    expect(script).not.toContain('recorded("C10")');
  });

  it("every question is the case file's own question", () => {
    const cases: { id: string; question: string }[] = JSON.parse(readFileSync(CASES_FILE, "utf8")).cases;
    for (const id of ["C10", "C20", "C28", "C84", "C85", "C88"]) {
      expect(recorded(id).question).toBe(cases.find((c) => c.id === id)!.question);
    }
  });

  it("a case with no reply that can be shown throws, instead of making one up", () => {
    // C01 was refused by Groq twice in this report (ai_invalid_output): no reply to show.
    expect(() => recorded("C01")).toThrow("C01 has no recorded AI reply that can be shown");
    expect(() => recorded("C999")).toThrow("C999 is not in the case file and the report");
  });
});
