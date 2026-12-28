import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import DemoPage from "../app/demo/page";
import HowItWorksPage from "../app/how-it-works/page";
import ImpressumPage from "../app/impressum/page";
import Home from "../app/page";
import PrivacyPage from "../app/privacy/page";
import { privacyText } from "../lib/site-copy";
import BillingPage from "../app/team/billing/page";
import TeamPage from "../app/team/page";

// Every page is rendered to HTML here (no browser, no network, no AI).

const PAGES: [string, () => ReactElement][] = [
  ["/", () => <Home />],
  ["/demo", () => <DemoPage />],
  ["/team", () => <TeamPage />],
  ["/team/billing", () => <BillingPage />],
  ["/how-it-works", () => <HowItWorksPage />],
  ["/impressum", () => <ImpressumPage />],
  ["/privacy", () => <PrivacyPage />],
];

// The footer, word for word (wording approved by Chinmay on 30 Nov; the
// "Not affiliated" line is the owner decision of 28 Nov, PRD Q8; the last line is
// Step 112's, approved by the reviewer (an AI), at the owner's request, 17 Dec 2026).
const FOOTER_TEXT =
  "FirstLine is a portfolio project by Chinmay Ramesh Kashyap. Tallyfox is an invented company. Nothing on this site is for sale. Not affiliated with FIRST LINE (firstline.cc). Impressum · Privacy Built by Chinmay Kashyap · Read the case study Still being built: this is an early version, and more features are on the way.";

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .replace(/ ([.,)])/g, "$1")
    .trim();

describe("the shared footer on every page", () => {
  it.each(PAGES)("footer: %s shows the shared footer, exactly", (_, page) => {
    const html = renderToStaticMarkup(page());
    const footers: string[] = html.match(/<footer[\s\S]*?<\/footer>/g) ?? [];
    expect(footers).toHaveLength(1);
    expect(text(footers[0])).toBe(FOOTER_TEXT);
    expect(footers[0]).toMatch(/<a[^>]*href="\/impressum"[^>]*>Impressum<\/a>/);
    expect(footers[0]).toMatch(/<a[^>]*href="\/privacy"[^>]*>Privacy<\/a>/);
  });
});

describe("navigation", () => {
  it.each(PAGES.filter(([path]) => path !== "/"))("%s: the nav has 'How it works' → /how-it-works", (_, page) => {
    expect(renderToStaticMarkup(page())).toMatch(/<a[^>]*href="\/how-it-works"[^>]*>How it works<\/a>/);
  });

  it("/how-it-works is marked as the current page in the nav", () => {
    expect(renderToStaticMarkup(<HowItWorksPage />)).toMatch(
      /<a[^>]*href="\/how-it-works"[^>]*aria-current="page"[^>]*>How it works<\/a>|<a[^>]*aria-current="page"[^>]*href="\/how-it-works"[^>]*>How it works<\/a>/,
    );
  });

  it("landing page: 'How it's measured' goes to /how-it-works, and 'Try the demo' still goes to /demo", () => {
    const html = renderToStaticMarkup(<Home />);
    expect(html).toMatch(/<a[^>]*href="\/how-it-works"[^>]*>How it&#x27;s measured<\/a>/);
    expect(html).toMatch(/<a[^>]*href="\/demo"[^>]*>Try the demo<\/a>/);
  });

  it("landing page: 'See the code on GitHub' goes to the repository, in the same tab (Step 85)", () => {
    const html = renderToStaticMarkup(<Home />);
    const link = /<a[^>]*>See the code on GitHub<\/a>/.exec(html)?.[0] ?? "";
    expect(link).toContain('href="https://github.com/kashyap1551/first-line"');
    expect(link).not.toContain("target=");
  });
});

/** The visible text of <main>, one line per heading, paragraph or list item. */
const mainLines = (html: string) =>
  (/<main[\s\S]*?<\/main>/.exec(html)?.[0] ?? "")
    .replace(/<(h1|h2|p|li)(?=[\s>])/g, "\n<$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line !== "");

const source = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

describe("/impressum (final wording approved by Chinmay on 30 Nov, Step 38)", () => {
  it("/impressum shows exactly the approved title and text", () => {
    expect(mainLines(renderToStaticMarkup(<ImpressumPage />))).toEqual([
      "Impressum",
      "FirstLine is a private portfolio project by Chinmay Ramesh Kashyap, shared by invitation. It is not a business, and nothing on this site is for sale. Tallyfox, the company in the demo, is invented. Not affiliated with FIRST LINE (firstline.cc).",
    ]);
  });

  it("/impressum is no longer a placeholder: no LEGAL_PLACEHOLDER marker, text comes from lib/site-copy.ts", () => {
    expect(source("app/impressum/page.tsx")).not.toContain("LEGAL_PLACEHOLDER");
    expect(source("app/impressum/page.tsx")).toContain('from "@/lib/site-copy"');
  });
});

describe("/privacy (draft wording approved by Chinmay on 30 Nov, Step 38; the 5 placeholders filled in Step 40, 1 Dec)", () => {
  // Word for word, written by hand from docs/legal/privacy-draft.md and Chinmay's changes of 30 Nov,
  // then the 5 placeholders and the two clash decisions of 1 Dec (Step 40), as Chinmay wrote them.
  // Step 132 (28 Dec): six places changed where the words did not match the code (docs/rounds/STEP-132.md).
  // The reviewer (an AI) said yes, as a draft, to the second look; the rest is the builder's draft. The owner has read none.
  const PRIVACY = [
    "Privacy",
    "FirstLine is a private portfolio demo. Tallyfox, the company in it, is invented.",
    "Who is responsible",
    "Chinmay Ramesh Kashyap, for this private portfolio project. It is not a business.",
    "What this demo collects",
    'Only what comes from the chat: the question you type, up to 500 characters long, and, after an earlier question, the last 2 turns of the same chat (see below). We don\'t ask for your name, your email address or anything else. Like any website, the host also receives some technical details when you visit (see "Logs kept by the host" below).',
    "When you enter the access code, the site checks it and then forgets it. It is never stored.",
    "When you ask something after an earlier question, your browser also sends the last 2 turns of the same chat with it: your earlier question and the demo's reply, each cut to 300 characters. The demo uses them to understand a follow-up.",
    "Please don't type personal information into the chat.",
    "Where it goes",
    "Our server on Vercel. Your question and the last 2 turns of the chat go to our server so the question can be answered. The server uses them for that one request only and doesn't keep them afterwards: they aren't saved in a database or a file.",
    // Step 94 (Claude Sonnet 5.5 answers, Groq is the backup): the new and changed sentences were marked DRAFT
    // and are approved as written by Chinmay on 15 Dec (the reviewer checked Anthropic's pages 1 to 3);
    // each rests on docs/legal/anthropic-facts-2026-12-15.md.
    "Anthropic, for the AI answer. To write the answer, our server sends your question and the last 2 turns of the chat to Anthropic (its model Claude Sonnet 5.5), together with up to 5 of the demo's help articles and fixed instructions. If the first reply is refused or its quote fails our check, the same request is sent once more; if the AI isn't sure, your question is sent once more with other help articles. Only one of these happens for a question. If the AI service is too busy to take a request, our server also tries that request again, up to two more times. We don't send your IP address, your browser details or any ID. Anthropic says it deletes this data from its systems within 30 days, and that content its safety systems flag as breaking its usage policy may be kept for up to 2 years. Anthropic says it doesn't use data sent through its API to train its models by default. We have not agreed Zero Data Retention with Anthropic. Anthropic may process requests in several regions (it names the US, Europe, Asia and Australia), and it stores data in the US.",
    "Groq, only as a backup. If Anthropic can't answer in time, or our daily limit of questions for Anthropic is used up, our server sends the same request to Groq instead. Zero Data Retention is switched on for our Groq requests, so Groq doesn't keep your question or the answer. Groq still keeps usage records (how much the service was used), which never contain your question or the answer. Groq may process requests outside the EU, and any data it keeps is stored in the US.",
    'Some questions skip the AI and go straight to the (invented) support team: for example, ones that mention a refund, hacking, GDPR or a lawyer, or that ask for a human. The same question in other words still goes to the AI. Greetings and thanks are also answered by our code, without the AI, and so is a message of one or two words, unless it follows an answer or is a help article\'s title you picked. A message answered by our code can still go to the AI later, as one of the last 2 turns sent with your next question. A question that is empty or longer than 500 characters is turned away without the AI. While the demo is paused, no question goes to Anthropic or Groq.',
    "What stays in your browser",
    'The demo keeps a record in your browser\'s local storage (localStorage), so it can show your chat history, fill the "Team inbox" and "Billing" pages, and count the 20 demo questions per day. For each question it holds:',
    "the question and the time of the reply",
    "the reply: the answer with the help articles it cites and the quoted sentences, a short reply to a greeting, the help articles offered for a very short message, or the reason the question was passed to the team, with a short summary for them",
    "for a question only partly answered, what the help articles didn't cover",
    "whether the message was marked urgent (a security or lost-access message), and the help-article sentences shown with it",
    "whether you clicked Yes or No, and what you typed if you accepted an offer to pass the question on",
    'what happened to it in "Team inbox": whether it is marked as done, which of the invented team has it, and the reply written there',
    "a random ID made in your browser",
    'The record stays until you click "Clear this chat" or clear your browser data. Only your new question and the last 2 turns of the chat are sent to us; the rest of the record is never sent.',
    // Step 95: the reviewer approved Chinmay's proposed sentence (overnight report, 15 Dec, point 5).
    'If you click "This is wrong" on the Insights page and write a note, the note is kept only in this browser too, and "Clear this chat" deletes it.',
    "What we don't do",
    "No accounts. One shared access code for invited visitors; no user names or passwords.",
    "One cookie only: after you enter the access code, the site sets the cookie firstline_access for 30 days, so you don't have to type the code again; it holds a check value made from the code, not the code itself, and nothing about you.",
    "No analytics or tracking. The pages load no outside scripts.",
    "Our code never logs your question or the earlier turns of your chat.",
    "Logs kept by the host",
    "Vercel, our host, logs each request: the time, the page address, the result, and browser details (which browser and operating system). On our plan, these logs are kept for 1 hour. Your question and the answer are not in them. Like any web host, Vercel uses your IP address to send you the pages. For each call to Anthropic, our server adds one line to the same logs with only numbers and names (the model, the number of tokens, the cost and the time), and when a call fails or the backup is used, the type of error and its status code; never your question or the answer.",
    "Legal basis",
    "We handle your question and the earlier turns of the chat that go with it, the access cookie and the host's technical logs because we have a legitimate interest in showing this portfolio demo to visitors and keeping it working and safe (Art. 6(1)(f) GDPR). The access cookie is strictly needed for the access you asked for, so it doesn't need your consent (§ 25(2) no. 2 TDDDG).",
    "Sending data outside the EU",
    "The server code that answers your question runs in Frankfurt, Germany. Vercel is a US company and may still handle data in the US; for this it relies on the EU-US Data Privacy Framework and the EU's standard contractual clauses. Anthropic may handle your question and the earlier turns of the chat outside the EU, including in the US and other regions; for this it relies on the EU's standard contractual clauses, which are part of its data processing terms. Groq may handle your question and the earlier turns of the chat outside the EU, including in the US; for this it relies on the EU's standard contractual clauses.",
    "Your rights",
    'Under the GDPR you have the right to access your data, to have it corrected or deleted, to restrict its use, to receive a copy of it and to object to its use (Articles 15 to 18, 20 and 21). Our server stores nothing about you and can\'t tell visitors apart, so there is usually nothing it could find about you. Your browser\'s demo record is yours: "Clear this chat" deletes it, and you can delete the cookie in your browser settings. You can also complain to a data protection supervisory authority, for example Der Landesbeauftragte für den Datenschutz und die Informationsfreiheit Rheinland-Pfalz (www.datenschutz.rlp.de).',
  ];

  it("/privacy shows exactly this wording, headings, paragraphs and list items in order", () => {
    expect(mainLines(renderToStaticMarkup(<PrivacyPage />))).toEqual(PRIVACY);
  });

  it("/privacy is no longer a placeholder: no LEGAL_PLACEHOLDER marker, text comes from lib/site-copy.ts", () => {
    expect(source("app/privacy/page.tsx")).not.toContain("LEGAL_PLACEHOLDER");
    expect(source("app/privacy/page.tsx")).toContain('from "@/lib/site-copy"');
  });

  it("the privacy text has no [ placeholder left (Step 40)", () => {
    expect(privacyText()).not.toContain("[");
    expect(privacyText()).not.toContain("]");
  });

  it("docs/legal/privacy-draft.md is marked as superseded by lib/site-copy.ts", () => {
    expect(source("docs/legal/privacy-draft.md").split("\n")[0]).toContain("SUPERSEDED");
    expect(source("docs/legal/privacy-draft.md").split("\n")[0]).toContain("lib/site-copy.ts");
  });
});

describe("no contact details on the legal pages (owner decision d, 30 Nov)", () => {
  it.each([
    ["/impressum", () => <ImpressumPage />],
    ["/privacy", () => <PrivacyPage />],
  ] as const)("%s shows no email address and no mailto link", (_, page) => {
    const html = /<main[\s\S]*?<\/main>/.exec(renderToStaticMarkup(page()))![0];
    expect(html).not.toContain("@");
    expect(html).not.toContain("mailto:");
  });
});

describe("npm run check:launch (not part of the launch itself; tested here on temporary files)", () => {
  const script = new URL("../scripts/check-launch.mjs", import.meta.url).pathname;
  const run = (files: string[]) => {
    try {
      const out = execFileSync(process.execPath, [script, ...files], { encoding: "utf8", stdio: "pipe" });
      return { code: 0, out };
    } catch (error) {
      const e = error as { status: number; stdout: string; stderr: string };
      return { code: e.status, out: `${e.stdout}${e.stderr}` };
    }
  };

  it("fails (exit 1) and names the page while a page still has the marker; passes when none has it", () => {
    const dir = mkdtempSync(join(tmpdir(), "firstline-launch-"));
    try {
      const done = join(dir, "done.tsx");
      const todo = join(dir, "todo.tsx");
      writeFileSync(done, "export default function Page() { return <p>Real Impressum</p>; }\n");
      writeFileSync(todo, "// LEGAL_PLACEHOLDER\nexport default function Page() { return <p>This page is being prepared.</p>; }\n");

      const failing = run([done, todo]);
      expect(failing.code).toBe(1);
      expect(failing.out).toContain(todo);
      expect(failing.out).not.toContain(done);

      expect(run([done]).code).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("a README still marked DRAFT: fails (exit 1, named); without it, passes", () => {
    const dir = mkdtempSync(join(tmpdir(), "firstline-launch-"));
    try {
      const page = join(dir, "page.tsx");
      const draft = join(dir, "README-draft.md");
      const approved = join(dir, "README.md");
      writeFileSync(page, "export default function Page() { return <p>Real page</p>; }\n");
      writeFileSync(draft, "DRAFT: wording not yet approved by Chinmay\n\n# FirstLine\n");
      writeFileSync(approved, "# FirstLine\n");

      const failing = run(["--readme", draft, page]);
      expect(failing.code).toBe(1);
      expect(failing.out).toContain(draft);
      expect(failing.out).not.toContain(page);

      expect(run(["--readme", approved, page]).code).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("privacy text with a [placeholder] fails (exit 1) and names app/privacy/page.tsx and the placeholders; without one, passes", () => {
    const dir = mkdtempSync(join(tmpdir(), "firstline-launch-"));
    try {
      const page = join(dir, "page.tsx");
      const todo = join(dir, "todo-copy.mjs");
      const done = join(dir, "done-copy.mjs");
      writeFileSync(page, "export default function Page() { return <p>Real page</p>; }\n");
      writeFileSync(
        todo,
        'export function privacyText() { return "Privacy\\nLogs kept by the host\\n[from Vercel settings]\\nCookies [Confirm in Vercel]"; }\n',
      );
      writeFileSync(done, 'export function privacyText() { return "Privacy\\nLogs kept by the host\\nVercel keeps logs (Art. 6(1)(f) GDPR)."; }\n');

      const failing = run(["--privacy-copy", todo, page]);
      expect(failing.code).toBe(1);
      expect(failing.out).toContain("app/privacy/page.tsx");
      expect(failing.out).toContain(todo);
      expect(failing.out).toContain("[from Vercel settings]");
      expect(failing.out).toContain("[Confirm in Vercel]");
      expect(failing.out).not.toContain(page);

      expect(run(["--privacy-copy", done, page]).code).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("a lone [ with no closing ] still counts as a placeholder", () => {
    const dir = mkdtempSync(join(tmpdir(), "firstline-launch-"));
    try {
      const copy = join(dir, "copy.mjs");
      writeFileSync(copy, 'export function privacyText() { return "Privacy\\nLogs kept by the host [from Vercel"; }\n');
      const failing = run(["--privacy-copy", copy]);
      expect(failing.code).toBe(1);
      expect(failing.out).toContain("app/privacy/page.tsx");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("checks /impressum, /privacy, the privacy text in lib/site-copy.ts and README.md by default", () => {
    const source = readFileSync(script, "utf8");
    expect(source).toContain('["app/impressum/page.tsx", "app/privacy/page.tsx"]');
    expect(source).toContain('"lib/site-copy.ts"');
    expect(source).toContain('"README.md"');
    expect(source).toContain('"DRAFT:"');
  });

  it("sentences marked DRAFT in the privacy or how-it-works copy fail the launch check (Step 94); without them it passes", () => {
    const dir = mkdtempSync(join(tmpdir(), "firstline-launch-"));
    try {
      const page = join(dir, "page.tsx");
      const draft = join(dir, "draft-copy.mjs");
      const approved = join(dir, "approved-copy.mjs");
      writeFileSync(page, "export default function Page() { return <p>Real page</p>; }\n");
      writeFileSync(
        draft,
        'export function privacyText() { return "Privacy\\nAnthropic keeps data."; }\n' +
          'export function draftLines() { return ["DRAFT: Anthropic says it deletes this data within 30 days. DRAFT: Second one.", "Our server: DRAFT: third"]; }\n',
      );
      writeFileSync(
        approved,
        'export function privacyText() { return "Privacy\\nAnthropic keeps data."; }\nexport function draftLines() { return []; }\n',
      );

      const failing = run(["--privacy-copy", draft, page]);
      expect(failing.code).toBe(1);
      // 3 marks in 2 lines: "DRAFT:" appears twice in the first line and once in the second.
      expect(failing.out).toContain(`${draft} (privacy, how-it-works and front-door text: 3 sentences still marked DRAFT, wording not yet approved)`);
      expect(failing.out).toContain("DRAFT: Anthropic says it deletes this data within 30 days.");
      // Each marked line is listed from its first mark on.
      expect(failing.out).toContain("    DRAFT: third");
      expect(failing.out).not.toContain(page);

      expect(run(["--privacy-copy", approved, page]).code).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("one marked sentence is named in the singular", () => {
    const dir = mkdtempSync(join(tmpdir(), "firstline-launch-"));
    try {
      const copy = join(dir, "copy.mjs");
      writeFileSync(
        copy,
        'export function privacyText() { return "Privacy"; }\nexport function draftLines() { return ["DRAFT: only one"]; }\n',
      );
      const failing = run(["--privacy-copy", copy]);
      expect(failing.code).toBe(1);
      expect(failing.out).toContain("1 sentence still marked DRAFT");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("checks the DRAFT marks of the real copy by default, through the draftLines export", () => {
    expect(readFileSync(script, "utf8")).toContain("draftLines");
  });

  it("a sentence marked DRAFT on the front door fails the launch check too (Step 110)", () => {
    const dir = mkdtempSync(join(tmpdir(), "firstline-launch-"));
    try {
      const copy = join(dir, "copy.mjs");
      writeFileSync(
        copy,
        'export function privacyText() { return "Privacy"; }\nexport function draftLines() { return []; }\n' +
          'export function frontDoorDraftLines() { return ["DRAFT: an invented headline"]; }\n',
      );
      const failing = run(["--privacy-copy", copy]);
      expect(failing.code).toBe(1);
      expect(failing.out).toContain("(privacy, how-it-works and front-door text: 1 sentence still marked DRAFT");
      expect(failing.out).toContain("DRAFT: an invented headline");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // Step 110: the front door came with new sentences marked DRAFT, so the real launch check failed on purpose
  // until Step 110b, when they were approved by the reviewer (an AI), at the owner's request, 16 Dec 2026: it passes.
  // Step 94: the Anthropic sentences were marked DRAFT, so the real launch check failed on purpose until
  // Chinmay approved them (15 Dec). They are approved and the marks are gone: it passes again, as in Step 40.
  // Step 98 (walk issue H4) added one DRAFT sentence, so it failed on purpose again. That sentence was approved
  // in Step 106 (by the reviewer (an AI), at the owner's request, 16 Dec 2026) and its mark is gone: it passes.
  it("npm run check:launch passes on the real files: both legal pages, the privacy, how-it-works and front-door text and README.md (Step 40, again after Steps 94, 106 and 110b)", () => {
    const result = run([]);
    expect(result.out).toContain("Launch check passed");
    expect(result.code).toBe(0);
  });

  it("both legal pages and README.md still pass the launch check (Step 40)", () => {
    const result = run(["--readme", "README.md", "app/impressum/page.tsx", "app/privacy/page.tsx"]);
    expect(result.out).toContain("Launch check passed");
    expect(result.code).toBe(0);
  });
});
