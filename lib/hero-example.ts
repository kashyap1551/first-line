// The example conversation on the home page's hero card (Step 87, changed in Step 97). A
// real reply from the Claude Sonnet 5.5 comparison run of 15 Dec 2026
// (docs/step-93/compare-sonnet.json), case C10, copied word for word;
// tests/home-hero.test.tsx checks it against the report. Until Step 97 it was a Groq-era
// reply from 8 Dec. Not counted, not a claim about how often FirstLine answers well: one
// reply, shown as an example.

export const HERO = {
  question: "How do I bill a client every month automatically?",
  answer:
    "Use recurring invoices: go to Invoices → Recurring → New schedule, choose the client, line items and how often to bill (monthly is an option). Each invoice can be sent automatically or saved as a draft for you to check first. This is available on Solo and Team.",
  quote: "Choose the client, the line items and how often to bill: weekly, monthly, quarterly or yearly.",
  articleId: "A10",
  articleTitle: "Recurring invoices",
} as const;
