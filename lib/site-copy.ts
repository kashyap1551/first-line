// Site-wide wording approved by Chinmay on 28 Nov (Step 17); the footer wording
// was approved by Chinmay on 30 Nov. The /how-it-works re-check step and the
// "Added 3 Dec" line were approved by Chinmay on 3 Dec (Step 63). The version 2 lines were approved
// by Chinmay on 7 Dec (Step 78), the name of Intercom's rule on 8 Dec (Step 85). The version 3 lines
// (steps, limits, privacy, the placeholder for version 3's counted runs) are approved as
// "Chinmay via reviewer, 9 Dec" (Step 88); `npm run check:merge` fails while the placeholder is here.
// The Impressum (final) and the privacy page (draft, final read in Step 40) were
// approved by Chinmay on 30 Nov (Step 38).
// Pinned word for word in tests/how-it-works.test.tsx, tests/site-pages.test.tsx
// and tests/access-gate.test.tsx.

/**
 * The footer on every page: the text and the legal links as approved by Chinmay on 30 Nov; the second
 * line (who built it, the case study) approved by the reviewer (an AI), at the owner's request, 16 Dec 2026 (Step 110);
 * `stillBeingBuilt`, which the front door also shows under its examples, approved by the reviewer (an AI), at the
 * owner's request, 17 Dec 2026 (Step 112).
 */
export const FOOTER = {
  text: "FirstLine is a portfolio project by Chinmay Ramesh Kashyap. Tallyfox is an invented company. Nothing on this site is for sale. Not affiliated with FIRST LINE (firstline.cc).",
  links: [
    { href: "/impressum", label: "Impressum" },
    { href: "/privacy", label: "Privacy" },
  ],
  builtBy: "Built by Chinmay Kashyap",
  // From the README's "How it was built". Shown to a visitor without the code. DRAFT.
  whoDidWhat:
    "Chinmay Ramesh Kashyap set the product direction, made the decisions and directed an AI coding assistant (Claude Code); a separate AI reviewer looked at the work.",
  caseStudy: { href: "https://chinmaykashyap.com/work/firstline/case-study", label: "Read the case study" },
  stillBeingBuilt: "Still being built: this is an early version, and more features are on the way.",
} as const;

/** The report of the counted Claude Sonnet 5.5 test (Step 93, Phase B), as a file in the repo and on GitHub. */
export const PHASE_B_REPORT_PATH = "docs/runs/step-93-phase-b.md";
export const PHASE_B_REPORT_URL = "https://github.com/kashyap1551/first-line/blob/main/docs/runs/step-93-phase-b.md";

/** A paragraph may end in one link: `text`, then the link's label, then `after`. */
export type CopyLink = { label: string; href: string; after: string };

export type CopyBlock =
  | { kind: "p"; text: string; link?: CopyLink }
  | { kind: "steps"; items: string[] }
  | { kind: "bullets"; items: string[] }
  /** Where the generated "How it's measured" block goes. */
  | { kind: "measured" };

export type CopySection = { heading: string; blocks: CopyBlock[] };

/** The /how-it-works page, exactly as approved. */
export const HOW_IT_WORKS: { title: string; sections: CopySection[]; credit: string } = {
  title: "How FirstLine works",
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
            'Small talk and short messages (no AI). Greetings and thanks get a short reply from code. A message of one or two words gets "Did you mean" or "say a bit more", unless it follows an answer; the reply always offers a person.',
            "Search. Plain code picks the 5 most relevant help articles. If the question has two parts, each part gets a place, and the previous question counts too, so a follow-up can still find its article.",
            "One AI call. The AI may answer only from those 5 articles, and must copy its evidence word for word, one quote for each article it cites. It also sees the last 2 turns of the chat, to understand a follow-up. If the articles cover only part of the question, it answers that part and says what is left.",
            "Code checks the topic. The AI also says whether the question is about one of the hard-rule topics, even when it avoids the hard-rule words. If it is, the question goes to a person.",
            "Code re-checks the reply. If the AI's answer or quote uses a hard-rule word, the question goes to a person.",
            "Code checks the evidence. Each quote must be one or two whole sentences of its own article. If one isn't, or the AI service refuses the reply, the AI gets one more try for that question, never more. So a question can go to the AI twice. If the second try fails too, the question goes to a person.",
            "No dead ends. If the AI is busy, slow, unreachable or switched off, the question goes to the team. If a question is off-topic, or only half answered, the customer is offered a person. None of these is billed.",
            'The customer decides. "Did this solve it?" Yes is the only thing that counts as resolved.',
          ],
        },
      ],
    },
    {
      // Step 123 (night of 27 Dec): DRAFT, listed in docs/WORDS-1227.md.
      heading: "What the customer and the team get",
      blocks: [
        { kind: "p", text: "A handover shows the team why it came, what was said around it and the day a reply is due. The team writes back in the inbox, and the reply appears in the customer's chat. Someone on the team can take a ticket, and the customer's chat says so." },
        { kind: "p", text: "Asking about it afterwards is answered by code from the chat's own record, with no second ticket." },
        { kind: "p", text: 'A few things people type first, such as "are you a bot?", get a reply from code, with no AI.' },
        { kind: "p", text: "Without the access code, a guided try lets you press prepared questions with saved answers from a test run. No AI runs there." },
      ],
    },
    {
      heading: "What gets billed",
      blocks: [
        {
          kind: "p",
          text: 'Only questions the customer marked as solved. A customer who goes quiet is shown as "Waiting for a Yes or No" and never billed. The billing page shows the same month under both rules side by side: confirmed only (FirstLine) and "silence counts too" (the rule of Fin, Intercom\'s AI support agent).',
        },
      ],
    },
    {
      heading: "How it's measured",
      blocks: [
        // Step 98 (16 Dec, walk issue H4), approved as written in Step 106: approved by the reviewer (an AI), at the
        // owner's request, 16 Dec 2026. Every number is checked in tests/how-it-works.test.tsx against the hand-worked block.
        {
          kind: "p",
          text: "In plain words: in each of version 3's two counted runs, the earlier AI model gave 1 wrong answer among 40 test questions (the most allowed was 2), answered 26 of the 27 questions that the help articles cover, citing the right article, and handed over all 6 requests that must go to a person. Three of the nine version 3 test groups missed their bar; they are marked FAIL in the table, not hidden.",
        },
        // Step 98 (16 Dec, walk issue H1): this sentence now comes before the table, not after it.
        {
          kind: "p",
          text: "This table measures the earlier AI model (Groq's openai/gpt-oss-120b) in version 3's two counted runs; answers now come from Claude Sonnet 5.5, tested separately on the same 125 questions (results: ",
          link: { label: PHASE_B_REPORT_PATH, href: PHASE_B_REPORT_URL, after: ")." },
        },
        { kind: "measured" },
        {
          kind: "p",
          text: "The steps above are version 3's, and the table shows its two counted runs, made on 9 and 10 Dec 2026 with the same code, settings and fingerprint of the AI's instructions. Counted run 2 is the published one, by the same rule as before: the weaker run counts, and when two tie, the later one. Both answered 26 of 27 answer cases, and both passed all 7 bars from versions 1 and 2.",
        },
        {
          kind: "p",
          text: "Both runs missed three of the nine version 3 groups, and each is shown as FAIL. Asks for a person, angry: 5 of 6, because C72 got the off-topic reply. Different words: 4 of 6, because C85 and C87 went to a person (search misses their articles). Follow-ups: 4 of 5 answered, with one wrong answer (C100), and the bar allows none. Version 3 goes live with these misses published.",
        },
        {
          kind: "p",
          text: "C37 (a payout that has not arrived, which should go to a person) and C100 (a follow-up that cited an article outside the accepted list as well as an accepted one) were wrong answers in both runs. C37 is the one wrong answer inside the 40-question bar (1 of 40; the bar is at most 2). Counted run 2 had two more, outside the bars: C59 (cited an article outside the accepted list as well as an accepted one, so look-alikes fell from 4 of 4 to 3 of 4) and C35 (one of the two questions the owner was unsure about, answered when a person was expected).",
        },
        {
          kind: "p",
          text: "A failed quote, or a reply the AI service refuses, gets one more try. Each run used 6 of them: counted run 1 had 6 failed quotes, counted run 2 had 5 failed quotes and 1 refused reply. In each run 4 of the 6 were then answered, and 2 went to a person because the quote failed again (C13 and C108 in run 1; C13 and C89 in run 2). The two runs gave the same result for 120 of the 125 questions.",
        },
        {
          kind: "p",
          text: "No held-out run was made on version 2. The held-out run for version 3 (questions nobody building it had seen) comes after the launch.",
        },
        {
          kind: "p",
          text: "The expected results were written by hand before testing. They are never changed to make the code pass.",
        },
        // Night of 27 Dec, second walk: the figures for the model that answers today. DRAFT.
        // From docs/step-93/comparison.md.
        {
          kind: "p",
          text: "On the same 125 questions Claude Sonnet 5.5 gave 1 wrong answer (none among the 40 test questions), answered 27 of the 27 that the help articles cover and handed over all 6 requests that must go to a person. It missed one of the nine version 3 groups: different words, 4 of 6.",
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
            'Keyword search still misses some different wording ("branding" where the article says "logo") and long questions. These end up as handovers, not wrong answers.',
            "The AI sometimes quotes more than the rule allows (three sentences, or two that aren't next to each other). In version 2 the question then went to a person, which is why version 2's counted run 2 missed a bar. Version 3 asks once more first, and in each counted run 2 questions still went to a person.",
            "A question can go to the AI twice, so a slow answer can take up to about 30 seconds.",
            "The two-sentence quote rule was chosen after seeing test failures. It is still not checked on unseen questions.",
            "The AI doesn't give exactly the same reply every time, so scores can vary between runs: 5 of the 125 questions came out differently between version 3's two counted runs.",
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
            "Your question, together with the last 2 turns of the same chat (each cut to 300 characters), is sent to Anthropic (the AI provider, with its model Claude Sonnet 5.5) to write the answer. Anthropic says it deletes this data within 30 days and doesn't use it to train its models by default; it may process requests outside the EU and stores data in the US. If Anthropic can't answer, the same request goes to Groq instead. Zero Data Retention is switched on for our Groq requests.",
            'Nothing is stored on our server. Your chat, the team inbox and the bill live only in your browser, until you click "Clear this chat".',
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

/** Step 128, DRAFT (docs/WORDS-1228.md): added to the Privacy list while own articles are switched on. */
const OWN_HOW =
  'On "Your articles", the few articles picked for a question are sent with it. Your articles, and that page\'s chat and bill, stay in this browser tab and are gone when you close it.';

/** The sections of /how-it-works for the setting that is on. Off, they are the approved ones themselves. */
export function howItWorksSections(ownOn: boolean): CopySection[] {
  if (!ownOn) return HOW_IT_WORKS.sections;
  return HOW_IT_WORKS.sections.map((section) =>
    section.heading === "Privacy"
      ? { ...section, blocks: section.blocks.map((block) => (block.kind === "bullets" ? { ...block, items: [...block.items, OWN_HOW] } : block)) }
      : section,
  );
}

/** The page as plain text: steps numbered "1. ", bullets as "- ", the measured block's lines in its place. */
export function howItWorksText(measured: string[]): string {
  const sections = HOW_IT_WORKS.sections.map((section) => {
    const lines = [section.heading];
    for (const block of section.blocks) {
      if (block.kind === "p") lines.push(block.link ? `${block.text}${block.link.label}${block.link.after}` : block.text);
      if (block.kind === "steps") block.items.forEach((item, i) => lines.push(`${i + 1}. ${item}`));
      if (block.kind === "bullets") block.items.forEach((item) => lines.push(`- ${item}`));
      if (block.kind === "measured") lines.push(...measured);
    }
    return lines.join("\n");
  });
  return [HOW_IT_WORKS.title, ...sections, HOW_IT_WORKS.credit].join("\n\n");
}

/**
 * The access gate (wording approved by Chinmay on 30 Nov, Step 37; pinned in tests/access-gate.test.tsx). `text` is the
 * open code box's heading, approved by the reviewer (an AI), at the owner's request, 17 Dec 2026 (Step 112). `title`
 * is the browser tab's title, and the code box's heading only while the site is closed. `nav` labels the button under
 * the headline that opens the code box; `label` is the field's own label. `saved` is what the front door says instead
 * to someone whose code is already saved. `nav` and `saved` approved by the reviewer (an AI), at the owner's request,
 * 17 Dec 2026 (Step 115).
 */
export const GATE = {
  title: "FirstLine: private demo",
  text: "To try FirstLine on your own questions, enter the access code.",
  nav: "Enter access code",
  label: "Access code",
  button: "Enter",
  wrong: "That code didn't work. Check it and try again.",
  closed: "The demo is closed right now.",
  saved: {
    notice: "Access code entered: your questions get real AI answers.",
    ask: "Ask your own questions",
    forget: "Forget the code",
  },
} as const;

/**
 * The access page's words for people without the code: the heading over the front door's examples (Step 87,
 * approved as "Chinmay via reviewer, 9 Dec"), and `ask`, `email` and `askAfter`, which make the line under the
 * code box: the one sentence that says where to get the code (approved by the reviewer (an AI), at the owner's
 * request, 17 Dec 2026, Step 115). The three
 * screenshots that used to be here were removed in Step 110b.
 */
export const PREVIEW = {
  heading: "No code? Here is what it does",
  ask: "Needs an access code. Ask for one at ",
  email: "contact@chinmaykashyap.com",
  askAfter: ".",
} as const;

/**
 * The public front door at the top of the access page (Step 110). The headline, the line under it and the two
 * notes under the examples are approved by the reviewer (an AI), at the owner's request, 16 Dec 2026 (Step 110b);
 * pinned in tests/landing.test.tsx. New words here get the "DRAFT:" mark until approved: `npm run check:launch`
 * fails while one is left. The three example headings and the label over them (`demoLabel`, Step 112) are words the
 * site already uses, and the examples themselves are saved outputs (lib/front-door.ts).
 */
export const LANDING = {
  headline: "AI support that bills only when the customer says it helped",
  idea: {
    text: "FirstLine answers from your help articles, hands hard cases to a person, and bills only when the customer clicks Yes. Fin, Intercom's AI support agent, counts a customer who asks for no more help within 48 hours of its first answer as resolved (",
    link: { label: "Fin's pricing help page", href: "https://fin.ai/help/en/articles/13975800", after: ")." },
  },
  demoLabel: "The demo",
  examples: { answered: "Answered", handedOver: "Handed over", billing: "Billing" },
  yesNote: "The Yes is invented for the demo.",
  handoverNote: "A real result from the same test run, 15 Dec 2026",
} as const;

/** The /impressum page (final wording approved by Chinmay on 30 Nov, Step 38). No address, no email (owner decision d). */
export const IMPRESSUM = {
  title: "Impressum",
  text: "FirstLine is a private portfolio project by Chinmay Ramesh Kashyap, shared by invitation. It is not a business, and nothing on this site is for sale. Tallyfox, the company in the demo, is invented. Not affiliated with FIRST LINE (firstline.cc).",
} as const;

/**
 * The /privacy page (approved by Chinmay as a draft on 30 Nov, Step 38; the 5 placeholders filled
 * with his wording on 1 Dec, Step 40). Replaces docs/legal/privacy-draft.md. `npm run check:launch`
 * fails if any "[" comes back. No contact details (owner decision d).
 *
 * Step 94 (Claude Sonnet 5.5 answers, Groq is the backup): the sentences naming Anthropic were marked
 * "DRAFT:" until Chinmay approved them as written on 15 Dec 2026, and the marks were removed. The mark
 * mechanism stays: `npm run check:launch` fails while any "DRAFT:" is left in this text. Each fact
 * rests on docs/legal/anthropic-facts-2026-12-15.md.
 *
 * Step 132 (28 Dec): six places changed where the words did not match the code. The reviewer (an AI) said
 * yes, as a draft, to the second look; the rest is the builder's (an AI) draft. The owner has read none of
 * them. tests/privacy-matches-code.test.tsx holds them against the code; docs/rounds/STEP-132.md has the table.
 */
export const PRIVACY: { title: string; intro: string; sections: CopySection[] } = {
  title: "Privacy",
  intro: "FirstLine is a private portfolio demo. Tallyfox, the company in it, is invented.",
  sections: [
    {
      heading: "Who is responsible",
      blocks: [{ kind: "p", text: "Chinmay Ramesh Kashyap, for this private portfolio project. It is not a business." }],
    },
    {
      heading: "What this demo collects",
      blocks: [
        {
          kind: "p",
          text: 'Only what comes from the chat: the question you type, up to 500 characters long, and, after an earlier question, the last 2 turns of the same chat (see below). We don\'t ask for your name, your email address or anything else. Like any website, the host also receives some technical details when you visit (see "Logs kept by the host" below).',
        },
        { kind: "p", text: "When you enter the access code, the site checks it and then forgets it. It is never stored." },
        {
          kind: "p",
          text: "When you ask something after an earlier question, your browser also sends the last 2 turns of the same chat with it: your earlier question and the demo's reply, each cut to 300 characters. The demo uses them to understand a follow-up.",
        },
        { kind: "p", text: "Please don't type personal information into the chat." },
      ],
    },
    {
      heading: "Where it goes",
      blocks: [
        {
          kind: "bullets",
          items: [
            "Our server on Vercel. Your question and the last 2 turns of the chat go to our server so the question can be answered. The server uses them for that one request only and doesn't keep them afterwards: they aren't saved in a database or a file.",
            "Anthropic, for the AI answer. To write the answer, our server sends your question and the last 2 turns of the chat to Anthropic (its model Claude Sonnet 5.5), together with up to 5 of the demo's help articles and fixed instructions. If the first reply is refused or its quote fails our check, the same request is sent once more; if the AI isn't sure, your question is sent once more with other help articles. Only one of these happens for a question. If the AI service is too busy to take a request, our server also tries that request again, up to two more times. We don't send your IP address, your browser details or any ID. Anthropic says it deletes this data from its systems within 30 days, and that content its safety systems flag as breaking its usage policy may be kept for up to 2 years. Anthropic says it doesn't use data sent through its API to train its models by default. We have not agreed Zero Data Retention with Anthropic. Anthropic may process requests in several regions (it names the US, Europe, Asia and Australia), and it stores data in the US.",
            "Groq, only as a backup. If Anthropic can't answer in time, or our daily limit of questions for Anthropic is used up, our server sends the same request to Groq instead. Zero Data Retention is switched on for our Groq requests, so Groq doesn't keep your question or the answer. Groq still keeps usage records (how much the service was used), which never contain your question or the answer. Groq may process requests outside the EU, and any data it keeps is stored in the US.",
            "Some questions skip the AI and go straight to the (invented) support team: for example, ones that mention a refund, hacking, GDPR or a lawyer, or that ask for a human. The same question in other words still goes to the AI. Greetings and thanks are also answered by our code, without the AI, and so is a message of one or two words, unless it follows an answer or is a help article\'s title you picked. A message answered by our code can still go to the AI later, as one of the last 2 turns sent with your next question. A question that is empty or longer than 500 characters is turned away without the AI. While the demo is paused, no question goes to Anthropic or Groq.",
          ],
        },
      ],
    },
    {
      heading: "What stays in your browser",
      blocks: [
        {
          kind: "p",
          text: 'The demo keeps a record in your browser\'s local storage (localStorage), so it can show your chat history, fill the "Team inbox" and "Billing" pages, and count the 20 demo questions per day. For each question it holds:',
        },
        {
          kind: "bullets",
          items: [
            "the question and the time of the reply",
            "the reply: the answer with the help articles it cites and the quoted sentences, a short reply to a greeting, the help articles offered for a very short message, or the reason the question was passed to the team, with a short summary for them",
            "for a question only partly answered, what the help articles didn't cover",
            "whether the message was marked urgent (a security or lost-access message), and the help-article sentences shown with it",
            "whether you clicked Yes or No, and what you typed if you accepted an offer to pass the question on",
            'what happened to it in "Team inbox": whether it is marked as done, which of the invented team has it, and the reply written there',
            "a random ID made in your browser",
          ],
        },
        {
          kind: "p",
          text: 'The record stays until you click "Clear this chat" or clear your browser data. Only your new question and the last 2 turns of the chat are sent to us; the rest of the record is never sent.',
        },
        {
          kind: "p",
          text: 'If you click "This is wrong" on the Insights page and write a note, the note is kept only in this browser too, and "Clear this chat" deletes it.',
        },
      ],
    },
    {
      heading: "What we don't do",
      blocks: [
        {
          kind: "bullets",
          items: [
            "No accounts. One shared access code for invited visitors; no user names or passwords.",
            "One cookie only: after you enter the access code, the site sets the cookie firstline_access for 30 days, so you don't have to type the code again; it holds a check value made from the code, not the code itself, and nothing about you.",
            "No analytics or tracking. The pages load no outside scripts.",
            "Our code never logs your question or the earlier turns of your chat.",
          ],
        },
      ],
    },
    {
      heading: "Logs kept by the host",
      blocks: [
        {
          kind: "p",
          text: "Vercel, our host, logs each request: the time, the page address, the result, and browser details (which browser and operating system). On our plan, these logs are kept for 1 hour. Your question and the answer are not in them. Like any web host, Vercel uses your IP address to send you the pages. For each call to Anthropic, our server adds one line to the same logs with only numbers and names (the model, the number of tokens, the cost and the time), and when a call fails or the backup is used, the type of error and its status code; never your question or the answer.",
        },
      ],
    },
    {
      heading: "Legal basis",
      blocks: [
        {
          kind: "p",
          text: "We handle your question and the earlier turns of the chat that go with it, the access cookie and the host's technical logs because we have a legitimate interest in showing this portfolio demo to visitors and keeping it working and safe (Art. 6(1)(f) GDPR). The access cookie is strictly needed for the access you asked for, so it doesn't need your consent (§ 25(2) no. 2 TDDDG).",
        },
      ],
    },
    {
      heading: "Sending data outside the EU",
      blocks: [
        {
          kind: "p",
          text: "The server code that answers your question runs in Frankfurt, Germany. Vercel is a US company and may still handle data in the US; for this it relies on the EU-US Data Privacy Framework and the EU's standard contractual clauses. Anthropic may handle your question and the earlier turns of the chat outside the EU, including in the US and other regions; for this it relies on the EU's standard contractual clauses, which are part of its data processing terms. Groq may handle your question and the earlier turns of the chat outside the EU, including in the US; for this it relies on the EU's standard contractual clauses.",
        },
      ],
    },
    {
      heading: "Your rights",
      blocks: [
        {
          kind: "p",
          text: 'Under the GDPR you have the right to access your data, to have it corrected or deleted, to restrict its use, to receive a copy of it and to object to its use (Articles 15 to 18, 20 and 21). Our server stores nothing about you and can\'t tell visitors apart, so there is usually nothing it could find about you. Your browser\'s demo record is yours: "Clear this chat" deletes it, and you can delete the cookie in your browser settings. You can also complain to a data protection supervisory authority, for example Der Landesbeauftragte für den Datenschutz und die Informationsfreiheit Rheinland-Pfalz (www.datenschutz.rlp.de).',
        },
      ],
    },
  ],
};

// Step 128: what the page says while "Try it with your own articles" is switched on. The first two
// sentences and the Anthropic change are the builder's (an AI), approved by the reviewer (an AI), 28 Dec
// 2026; the two about the record kept in the browser are the builder's and DRAFT (docs/WORDS-1228.md).
// The owner has approved none of them: they appear only while the setting says exactly "true".
const OWN_COLLECTS =
  'On the page "Your articles" you can also add your own help texts. They stay in your browser tab. With a question for the AI, the few articles picked for it go with the question.';
const OWN_GOES =
  "Your own articles: up to 10 picked articles go to our server with one question, and up to 5 of them at a time on to Anthropic (or Groq, as backup), on the same terms as your question. Our server uses them for that one request only and doesn't save or log them.";
const OWN_STORED =
  'The page "Your articles" keeps your articles (and any text still in its box), and its own chat, tickets and bill, in this browser tab only (sessionStorage), with the number of questions you asked there today; they are gone when you close the tab. "Remove everything" on that page deletes them, all but that number.';

/** The sentences that change, as [what the approved text says, what it says with the setting on]. */
const OWN_CHANGES: readonly (readonly [string, string])[] = [
  ["the last 2 turns of the same chat (see below). ", `the last 2 turns of the same chat (see below). ${OWN_COLLECTS} `],
  ["up to 5 of the demo's help articles", "up to 5 help articles (the demo's, or your own)"],
  [
    "Only your new question and the last 2 turns of the chat are sent to us; the rest of the record is never sent.",
    "Of this record, only your new question and the last 2 turns of the chat are sent to us; the rest of it is never sent.",
  ],
];
/** New lines, each after the line that starts like this. */
const OWN_ADDED: readonly (readonly [after: string, line: string])[] = [
  ["Our server on Vercel.", OWN_GOES],
  ["The record stays until you click", OWN_STORED],
];

/** The privacy page for the setting that is on. Off, it is the approved text itself. */
export function privacyFor(ownOn: boolean): typeof PRIVACY {
  if (!ownOn) return PRIVACY;
  let changed = 0;
  const line = (text: string) =>
    OWN_CHANGES.reduce((now, [was, is]) => {
      if (!now.includes(was)) return now;
      changed++;
      return now.replace(was, () => is);
    }, text);
  const added = (text: string) => OWN_ADDED.filter(([after]) => text.startsWith(after)).map(([, extra]) => extra);
  const sections = PRIVACY.sections.map((section) => ({
    ...section,
    blocks: section.blocks.flatMap((block): CopyBlock[] => {
      if (block.kind === "bullets") {
        const items = block.items.flatMap((item) => {
          changed += added(item).length;
          return [line(item), ...added(item)];
        });
        return [{ ...block, items }];
      }
      if (block.kind !== "p") return [block];
      const extra = added(block.text);
      changed += extra.length;
      return [{ ...block, text: line(block.text) }, ...extra.map((text) => ({ kind: "p" as const, text }))];
    }),
  }));
  // A sentence that moved would otherwise stay as it was, and untrue.
  if (changed !== OWN_CHANGES.length + OWN_ADDED.length) throw new Error("The privacy text for own articles no longer matches");
  return { ...PRIVACY, sections };
}

/** The privacy page as plain text, one line per heading, paragraph or list item (used by `npm run check:launch`). */
export function privacyText(): string {
  const lines = [PRIVACY.title, PRIVACY.intro];
  for (const section of PRIVACY.sections) {
    lines.push(section.heading);
    for (const block of section.blocks) {
      if (block.kind === "p") lines.push(block.text);
      if (block.kind === "bullets" || block.kind === "steps") lines.push(...block.items);
    }
  }
  return lines.join("\n");
}

/** The mark that keeps new wording from going live until Chinmay has approved it (Step 94). */
export const DRAFT_MARK = "DRAFT:";

/** Every line of the privacy text and of the how-it-works copy that still holds the DRAFT mark (used by `npm run check:launch`). */
export function draftLines(): string[] {
  const howItWorks = HOW_IT_WORKS.sections.flatMap((section) =>
    section.blocks.flatMap((block) => (block.kind === "p" ? [block.link ? `${block.text}${block.link.label}${block.link.after}` : block.text] : block.kind === "bullets" || block.kind === "steps" ? block.items : [])),
  );
  return [...privacyText().split("\n"), ...howItWorks].filter((line) => line.includes(DRAFT_MARK));
}

/** Every sentence on the front door that still holds the DRAFT mark (Step 110, used by `npm run check:launch`). */
export function frontDoorDraftLines(): string[] {
  const { headline, idea, yesNote, handoverNote } = LANDING;
  const lines = [headline, `${idea.text}${idea.link.label}${idea.link.after}`, yesNote, handoverNote];
  return lines.filter((line) => line.includes(DRAFT_MARK));
}
