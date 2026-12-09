// The example conversation on the home page's hero card (Step 87). A real reply from a
// practice run of version 3 on 8 Dec 2026 (docs/evals/2026-12-08-v3-practice-3), case C10,
// copied word for word; tests/home-hero.test.tsx checks it against the report. Not counted,
// not a claim about how often FirstLine answers well: one reply, shown as an example.

export const HERO = {
  question: "How do I bill a client every month automatically?",
  answer:
    "To set up automatic monthly billing, go to Invoices → Recurring → New schedule, select the client and line items, and choose monthly as the billing frequency.",
  quote: "Go to Invoices → Recurring → New schedule. Choose the client, the line items and how often to bill: weekly, monthly, quarterly or yearly.",
  articleId: "A10",
  articleTitle: "Recurring invoices",
} as const;
