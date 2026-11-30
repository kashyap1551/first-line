// Site-wide wording approved by Chinmay on 28 Nov (Step 17); the footer wording
// was approved by Chinmay on 30 Nov. Pinned word for word in
// tests/how-it-works.test.tsx and tests/site-pages.test.tsx.

/** The footer on every page (wording approved by Chinmay on 30 Nov). */
export const FOOTER = {
  text: "FirstLine is a portfolio project by Chinmay Ramesh Kashyap. Tallyfox is an invented company. Nothing on this site is for sale. Not affiliated with FIRST LINE (firstline.cc).",
  links: [
    { href: "/impressum", label: "Impressum" },
    { href: "/privacy", label: "Privacy" },
  ],
} as const;

/** What the /impressum and /privacy pages say until PRD Q7 is decided. */
export const LEGAL_PLACEHOLDER_TEXT = "This page is being prepared.";

export type CopyBlock =
  | { kind: "p"; text: string }
  | { kind: "steps"; items: string[] }
  | { kind: "bullets"; items: string[] }
  /** Where the generated "How it's measured" block goes. */
  | { kind: "measured" };

export type CopySection = { heading: string; blocks: CopyBlock[] };

/** The /how-it-works page, exactly as approved. */
export const HOW_IT_WORKS: { title: string; sections: CopySection[]; credit: string } = {
  title: "HOW FIRSTLINE WORKS",
  sections: [
    {
      heading: "What this is",
      blocks: [
        {
          kind: "p",
          text: "FirstLine is a demo of an AI support agent. Tallyfox, its help centre and every question here are invented. Nothing is real except the code and the measurements.",
        },
      ],
    },
    {
      heading: "What happens to a question",
      blocks: [
        {
          kind: "steps",
          items: [
            "Hard rules first (no AI). Questions that mention a refund, a billing dispute, security, lost two-factor access, a privacy request or a legal complaint, or that ask for a person, go straight to the team. The check looks for words, so the same request in other words reaches the AI.",
            "Search. Plain code picks the 3 most relevant help articles.",
            "One AI call. The AI may answer only from those 3 articles, and must copy its evidence word for word.",
            "Code checks the evidence. The quote must be one or two whole sentences of the cited article. If it isn't, the question goes to a person.",
            'The customer decides. "Did this solve it?" Yes is the only thing that counts as resolved.',
          ],
        },
      ],
    },
    {
      heading: "What gets billed",
      blocks: [
        {
          kind: "p",
          text: 'Only questions the customer marked as solved. A customer who goes quiet is shown as "unverified" and never billed. The billing page shows the same month under both rules side by side: confirmed only (FirstLine) and "silence counts too" (a common market default).',
        },
      ],
    },
    {
      heading: "How it's measured",
      blocks: [
        { kind: "measured" },
        {
          kind: "p",
          text: "The expected results were written by hand before testing. They are never changed to make the code pass.",
        },
      ],
    },
    {
      heading: "Known limits",
      blocks: [
        {
          kind: "bullets",
          items: [
            "English only. Other languages go to a person.",
            'Keyword search misses different wording ("dollars" vs "USD") and long questions. These end up as handovers, not wrong answers.',
            "The two-sentence quote rule was chosen after seeing test failures. It is still not checked on unseen questions.",
            "The AI doesn't give exactly the same reply every time, so scores can vary between runs.",
          ],
        },
      ],
    },
    {
      heading: "Privacy",
      blocks: [
        {
          kind: "bullets",
          items: [
            "Don't type personal information. This is a demo.",
            "Your question is sent to Groq (the AI provider) to write the answer. Zero Data Retention is switched on for this project. Groq may process requests outside the EU, and any data it keeps is stored in the US.",
            'Nothing is stored on our server. Your chat, the team inbox and the bill live only in your browser, until you click "Clear demo data".',
            "If an AI call fails, the server logs only the error type and status code, never your question.",
            "The site is hosted on Vercel, which may keep standard access logs.",
            "Our code adds no accounts, no tracking and no analytics.",
          ],
        },
      ],
    },
  ],
  credit: "Built by Chinmay Ramesh Kashyap as a product-management portfolio project.",
};

/** The page as plain text: steps numbered "1. ", bullets as "- ", the measured block's lines in its place. */
export function howItWorksText(measured: string[]): string {
  const sections = HOW_IT_WORKS.sections.map((section) => {
    const lines = [section.heading];
    for (const block of section.blocks) {
      if (block.kind === "p") lines.push(block.text);
      if (block.kind === "steps") block.items.forEach((item, i) => lines.push(`${i + 1}. ${item}`));
      if (block.kind === "bullets") block.items.forEach((item) => lines.push(`- ${item}`));
      if (block.kind === "measured") lines.push(...measured);
    }
    return lines.join("\n");
  });
  return [HOW_IT_WORKS.title, ...sections, HOW_IT_WORKS.credit].join("\n\n");
}

/** The access gate (wording approved by Chinmay on 30 Nov, Step 37; pinned in tests/access-gate.test.tsx). */
export const GATE = {
  title: "FirstLine: private demo",
  text: "This is a private portfolio demo, shared by invitation. Enter the access code you were given.",
  label: "Access code",
  button: "Enter",
  wrong: "That code didn't work. Check it and try again.",
  closed: "The demo is closed right now.",
} as const;
