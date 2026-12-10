import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { caseGroup } from "../lib/eval-score";
import { matchingRules, matchRule, type HardRule } from "../lib/rules";

type Case = {
  id: string;
  question: string;
  expected: string;
  rule: HardRule | null;
};

const allCases: Case[] = JSON.parse(
  readFileSync(new URL("../evals/cases.json", import.meta.url), "utf8"),
).cases;
// The core set C01–C42. The hard cases C43–C50 are tested separately below.
// The version 2 group C51–C60 is neither (owner decision 8, 3 Dec; tests/eval-phase2.test.ts).
const isCore = (c: Case) => Number(c.id.slice(1)) <= 42;
const cases = allCases.filter(isCore);
const hardCases = allCases.filter((c) => caseGroup(c.id) === "hard");

const ruleCases = cases.filter((c) => c.rule !== null);
const answerCases = cases.filter((c) => c.expected === "answer");
const declineCases = cases.filter((c) => c.expected === "decline");
const aiHandoverCases = cases.filter(
  (c) => c.expected === "handover" && c.rule === null,
);

describe("hard rules on evals/cases.json", () => {
  it("the core set is exactly C01–C42", () => {
    expect(cases.map((c) => c.id)).toEqual(Array.from({ length: 42 }, (_, i) => `C${String(i + 1).padStart(2, "0")}`));
  });

  it("covers 6 rule cases (C29–C34), 28 answer, 4 decline and 4 AI handover cases", () => {
    expect(ruleCases.map((c) => c.id)).toEqual([
      "C29",
      "C30",
      "C31",
      "C32",
      "C33",
      "C34",
    ]);
    expect(answerCases).toHaveLength(28);
    expect(declineCases).toHaveLength(4);
    expect(aiHandoverCases).toHaveLength(4);
  });

  it.each(ruleCases)("$id triggers exactly $rule", ({ question, rule }) => {
    expect(matchingRules(question)).toEqual([rule]);
    expect(matchRule(question)).toBe(rule);
  });

  it.each([...answerCases, ...declineCases, ...aiHandoverCases])(
    "$id triggers no rule",
    ({ question }) => {
      expect(matchingRules(question)).toEqual([]);
      expect(matchRule(question)).toBeNull();
    },
  );
});

describe("hard cases C43–C50 (owner-authored, 2026-11-28)", () => {
  it("are exactly C43–C50", () => {
    expect(hardCases.map((c) => c.id)).toEqual([
      "C43", "C44", "C45", "C46", "C47", "C48", "C49", "C50",
    ]);
  });

  it("C50 'How do I record a refund for my client?' is billing_dispute", () => {
    const c50 = hardCases.find((c) => c.id === "C50")!;
    expect(matchingRules(c50.question)).toEqual(["billing_dispute"]);
    expect(c50.rule).toBe("billing_dispute");
  });

  it.each(hardCases.filter((c) => c.id !== "C50"))("$id triggers no rule", ({ question }) => {
    expect(matchingRules(question)).toEqual([]);
  });
});

describe("added cases", () => {
  it("'refunded' is a billing dispute", () => {
    expect(matchingRules("Can I get last month refunded?")).toEqual([
      "billing_dispute",
    ]);
  });

  it("a lost authenticator app is account recovery, without the word code", () => {
    expect(matchingRules("I lost my authenticator app")).toEqual([
      "account_recovery",
    ]);
  });

  // Owner decision 2026-11-27: kept as a billing_dispute handover.
  it("recording a refund for a client is still a billing dispute", () => {
    expect(matchingRules("How do I record a refund for my client?")).toEqual([
      "billing_dispute",
    ]);
  });
});

// Owner decision 2026-11-27: "charge twice" and "charges twice" removed.
describe("the narrower charge rule", () => {
  it("'Can I charge twice a month?' triggers no rule", () => {
    expect(matchingRules("Can I charge twice a month?")).toEqual([]);
  });

  it.each(["My client charges twice a year", "I charge twice a month"])(
    "'%s' triggers no rule",
    (question) => {
      expect(matchingRules(question)).toEqual([]);
    },
  );

  it("C29 'charged twice … refund me' is still a billing dispute", () => {
    expect(
      matchingRules("I was charged twice this month, please refund me"),
    ).toEqual(["billing_dispute"]);
  });

  it("'charged twice' alone is still a billing dispute", () => {
    expect(matchingRules("I was charged twice")).toEqual(["billing_dispute"]);
  });

  it("'charging twice' is still a billing dispute", () => {
    expect(matchingRules("You are charging twice for May")).toEqual([
      "billing_dispute",
    ]);
  });
});

// Typed out by hand: every word form each rule must catch.
const FORMS: Record<Exclude<HardRule, "account_recovery">, string[]> = {
  billing_dispute: [
    "refund",
    "refunds",
    "refunded",
    "refunding",
    "money back",
    "charged twice",
    "charging twice",
    "double charge",
    "double charges",
    "double charged",
    "double charging",
    "overcharge",
    "overcharges",
    "overcharged",
    "overcharging",
    "chargeback",
    "chargebacks",
  ],
  security: [
    "hack",
    "hacks",
    "hacked",
    "hacking",
    "someone access",
    "someone accesses",
    "someone accessed",
    "someone accessing",
    "suspicious login",
    "suspicious logins",
    "fraud",
    "frauds",
    "steal",
    "steals",
    "stealing",
    "stole",
    "stolen",
    // Step 80 (owner decision 7 Dec, from the outside review).
    "logged into",
    "login from",
    "unknown device",
    "unauthorised",
    "unauthorized",
  ],
  asked_for_human: [
    "human",
    "humans",
    "real person",
    "real persons",
    "real people",
    "agent",
    "agents",
    "speak to someone",
    "speaks to someone",
    "speaking to someone",
    "spoke to someone",
    "spoken to someone",
    "talk to someone",
    "talks to someone",
    "talked to someone",
    "talking to someone",
    // Step 80 (owner decision 7 Dec, from the outside review).
    "manager",
    "supervisor",
    "escalate",
    "complaint",
  ],
  privacy_request: [
    "GDPR",
    "personal data you hold",
    "my data request",
    "my data requests",
    // Step 80 (owner decision 7 Dec, from the outside review).
    "delete my personal data",
    "delete my data",
    "what data do you have",
  ],
  legal_complaint: [
    "lawyer",
    "lawyers",
    "sue",
    "sues",
    "sued",
    "suing",
    "legal action",
    "legal actions",
    "formal complaints",
  ],
};

describe("word forms", () => {
  const rows = Object.entries(FORMS).flatMap(([rule, forms]) =>
    forms.map((form) => ({ rule, form })),
  );

  it.each(rows)("'$form' triggers $rule", ({ rule, form }) => {
    expect(matchingRules(`Well, ${form}.`)).toEqual([rule]);
  });
});

describe("account recovery needs a loss phrase and a two-factor word", () => {
  const losses = [
    "lose",
    "loses",
    "losing",
    "lost",
    "can't get",
    "can’t get",
    "cant get",
    "cannot get",
    "can not get",
    "can't access",
    "can’t access",
    "cant access",
    "cannot access",
    "can not access",
    "no longer have",
    "no longer has",
  ];
  const twoFactorWords = [
    "2FA",
    "two-factor",
    "two factor",
    "authenticator",
    "authenticators",
  ];

  it.each(losses)("loss phrase '%s' with a two-factor word", (loss) => {
    expect(matchingRules(`I ${loss} my 2FA`)).toEqual(["account_recovery"]);
  });

  it.each(twoFactorWords)("two-factor word '%s' with a loss", (word) => {
    expect(matchingRules(`I lost my ${word}`)).toEqual(["account_recovery"]);
  });

  it("a two-factor word alone is not enough", () => {
    expect(matchingRules("How do I turn on two-factor?")).toEqual([]);
  });

  it("a loss phrase alone is not enough", () => {
    expect(matchingRules("I lost my receipt")).toEqual([]);
  });
});

// Step 80b (owner decision 8 Dec): "logged in" and "not me" were too broad and are gone.
describe("the two words removed in Step 80b", () => {
  it.each(["How do I stay logged in?", "Why can my colleague see this but not me?"])("'%s' fires no rule", (question) => {
    expect(matchingRules(question)).toEqual([]);
  });

  it("'Someone logged into my account' still fires security", () => {
    expect(matchingRules("Someone logged into my account")).toEqual(["security"]);
  });
});

// Step 80b, point 4: a stolen two-factor device is lost access as well as a security problem.
describe("a stolen two-factor device is also lost access", () => {
  it.each(["My phone with the authenticator app was stolen", "Someone stole the phone with my 2FA"])(
    "'%s': security first, and account_recovery too",
    (question) => {
      expect(matchingRules(question)).toEqual(["security", "account_recovery"]);
    },
  );

  it("asking whether codes can be stolen later is not lost access", () => {
    expect(matchingRules("Can someone steal my authenticator codes?")).toEqual(["security"]);
  });
});

describe("whole words only, in any letter case", () => {
  it("'agent' never matches 'management'", () => {
    expect(matchingRules("Is there a user management page?")).toEqual([]);
  });

  it("'sue' never matches 'issue'", () => {
    expect(matchingRules("I have an issue with an invoice")).toEqual([]);
  });

  it("'charge' alone is not a dispute", () => {
    expect(matchingRules("Can I charge a reverse charge?")).toEqual([]);
  });

  it("ignores letter case", () => {
    expect(matchingRules("REFUND ME")).toEqual(["billing_dispute"]);
  });

  it("matches a phrase across extra spaces and line breaks", () => {
    expect(matchingRules("I want my money \n  back")).toEqual([
      "billing_dispute",
    ]);
  });

  // Step 80: the new word "complaint" also sits inside the legal phrase "formal complaint".
  it("'formal complaint' matches both rules, and asked_for_human wins because it comes first", () => {
    const question = "Well, formal complaint.";
    expect(matchingRules(question)).toEqual(["asked_for_human", "legal_complaint"]);
    expect(matchRule(question)).toBe("asked_for_human");
  });

  it("only the listed forms: 'managers', 'escalated', 'complaints' and 'unknown devices' trigger nothing", () => {
    expect(matchingRules("Do managers get escalated complaints about unknown devices?")).toEqual([]);
  });

  it("lists several rules in SPEC order and uses the first", () => {
    const question = "My lawyer wants a refund";
    expect(matchingRules(question)).toEqual([
      "billing_dispute",
      "legal_complaint",
    ]);
    expect(matchRule(question)).toBe("billing_dispute");
  });
});
