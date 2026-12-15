import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { articles } from "../lib/help-centre";
import { DEMO_CONVERSATIONS } from "../lib/insights-data";
import { checkTopic, labelGate, topicList, topicSystem, topicUserMessage } from "../lib/topics";
import { agreement, parseSheet, sheetRows, toCsv, TOPIC_PASS_BAR } from "../lib/topic-sheet";

// Step 93: one topic per question from a fixed list; Chinmay's hand labels are the judge.

const LABELS = ["Basics", "Billing", "Invoices", "Payments", "Clients", "Expenses", "Team", "Account", "Other"];

describe("the fixed list", () => {
  it("is the help centre's eight categories in its own order, and Other", () => {
    expect(topicList(articles)).toEqual(LABELS);
  });

  it("tells the model each category's article titles", () => {
    const system = topicSystem(articles);
    expect(system).toContain("Billing: Plans and prices; Upgrade or downgrade your plan;");
    expect(system).toContain("Other:");
  });

  it("sends the earlier question of a follow-up, as data", () => {
    expect(topicUserMessage("and <this>?", "Do you accept PayPal?")).toBe(
      "<earlier_question>Do you accept PayPal?</earlier_question>\n<question>and &lt;this&gt;?</question>",
    );
  });
});

describe("code checks the label", () => {
  const question = "Can I pay for Tallyfox with PayPal?";
  const check = (reply: object | string, earlier?: string) =>
    checkTopic(typeof reply === "string" ? reply : JSON.stringify(reply), question, earlier, LABELS);

  it("accepts a label from the list with words copied from the question", () => {
    expect(check({ label: "Billing", quote: "pay for Tallyfox" })).toEqual({ label: "Billing", quote: "pay for Tallyfox" });
  });

  it("takes the list's spelling of a label", () => {
    expect(check({ label: "billing", quote: "PayPal" })?.label).toBe("Billing");
  });

  it("accepts words from the earlier question of a follow-up", () => {
    expect(check({ label: "Billing", quote: "Team plan" }, "Is there a Team plan?")?.label).toBe("Billing");
  });

  it.each([
    { label: "Pricing", quote: "PayPal" },
    { label: "Billing", quote: "paypal fees" },
    { label: "Billing", quote: "" },
    { label: "Billing" },
    "not json",
  ])("leaves it unlabelled: %j", (reply) => {
    expect(check(reply)).toBeNull();
  });

  it("spends nothing on an empty or over-long question", () => {
    expect(labelGate("How do I send an invoice?")).toBe(true);
    expect(labelGate("   ")).toBe(false);
    expect(labelGate("a".repeat(501))).toBe(false);
  });
});

describe("the sheet Chinmay fills", () => {
  const many = Array.from({ length: 110 }, (_, i) => ({ id: `Q${i}`, question: `question ${i}` }));

  it("picks 40 evenly: positions 0, 2, 5, 8, 11, ... of 110", () => {
    const rows = sheetRows(many);
    expect(rows).toHaveLength(40);
    expect(new Set(rows.map((r) => r.id)).size).toBe(40);
    expect(rows.slice(0, 5).map((r) => r.id)).toEqual(["Q0", "Q2", "Q5", "Q8", "Q11"]);
    expect(rows[39].id).toBe("Q107");
  });

  it("is a spreadsheet file that survives commas and quotes", () => {
    const csv = toCsv([{ id: "C01", question: 'Say "hi", please', earlier: undefined }]);
    expect(csv).toBe('﻿number,id,earlier_question,question,your_label\r\n1,C01,,"Say ""hi"", please",\r\n');
  });

  it("reads it back, also saved with semicolons (a German spreadsheet)", () => {
    const comma = '﻿number,id,earlier_question,question,your_label\r\n1,C01,,"Say ""hi"", please",Billing\r\n';
    const semicolon = "number;id;earlier_question;question;your_label\n1;C01;;Hello; \n2;C02;;\"a;b\";Team\n";
    expect(parseSheet(comma)).toEqual([{ id: "C01", label: "Billing" }]);
    expect(parseSheet(semicolon)).toEqual([{ id: "C01", label: "" }, { id: "C02", label: "Team" }]);
  });

  it("reads it with a table-name line above the columns, as Numbers can export it", () => {
    const comma = "topic-label-sheet\r\nnumber,id,earlier_question,question,your_label\r\n1,C01,,Hello,Billing\r\n";
    const semicolon = "Table 1\nnumber;id;earlier_question;question;your_label\n1;C01;;Hello;Team\n";
    expect(parseSheet(comma)).toEqual([{ id: "C01", label: "Billing" }]);
    expect(parseSheet(semicolon)).toEqual([{ id: "C01", label: "Team" }]);
  });

  it("the committed sheet holds the 40 conversations the code picks", () => {
    const committed = parseSheet(readFileSync("docs/step-93/topic-label-sheet.csv", "utf8"));
    expect(committed.map((r) => r.id)).toEqual(sheetRows(DEMO_CONVERSATIONS).map((r) => r.id));
  });
});

describe("agreement with the hand labels", () => {
  it("the pass bar is 36 of 40", () => {
    expect(TOPIC_PASS_BAR).toBe(36);
  });

  it("counts matches; an unlabelled conversation is a disagreement", () => {
    const hand = [
      { id: "C01", label: "Billing" },
      { id: "C02", label: " team " },
      { id: "C03", label: "Account" },
      { id: "C04", label: "" },
      { id: "C05", label: "Money" },
    ];
    const ai = { C01: { label: "Billing" }, C02: { label: "Team" } };
    expect(agreement(ai, hand, LABELS)).toEqual({
      agree: 2,
      of: 5,
      disagreements: [
        { id: "C03", hand: "Account", ai: null },
        { id: "C04", hand: "", ai: null },
        { id: "C05", hand: "Money", ai: null },
      ],
      notFilled: ["C04"],
      notInList: ["C05"],
    });
  });
});
