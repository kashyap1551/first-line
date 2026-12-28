import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import HowItWorksPage from "../app/how-it-works/page";
import PrivacyPage from "../app/privacy/page";
import { draftLines, PRIVACY, privacyFor, privacyText } from "../lib/site-copy";

// Step 128: the privacy page says what is true for the setting that is on. Off, it is the approved
// text exactly (tests/site-pages.test.tsx pins it). On, these changes, written out here by hand.
// e2e/own.e2e.ts compares both with what really leaves the browser.

const COLLECTS_ON =
  'On the page "Your articles" you can also add your own help texts. They stay in your browser tab. With a question for the AI, the few articles picked for it go with the question.';
const GOES_ON =
  "Your own articles: up to 10 picked articles go to our server with one question, and up to 5 of them at a time on to Anthropic (or Groq, as backup), on the same terms as your question. Our server uses them for that one request only and doesn't save or log them.";
const RECORD_OFF = "Only your new question and the last 2 turns of the chat are sent to us; the rest of the record is never sent.";
const RECORD_ON = "Of this record, only your new question and the last 2 turns of the chat are sent to us; the rest of it is never sent.";
const OWN_STORAGE =
  'The page "Your articles" keeps your articles (and any text still in its box), and its own chat, tickets and bill, in this browser tab only (sessionStorage), with the number of questions you asked there today; they are gone when you close the tab. "Remove everything" on that page deletes them, all but that number.';

const lines = (on: boolean) => {
  const page = privacyFor(on);
  return [
    page.title,
    page.intro,
    ...page.sections.flatMap((s) => [s.heading, ...s.blocks.flatMap((b) => (b.kind === "p" ? [b.text] : b.kind === "bullets" || b.kind === "steps" ? b.items : []))]),
  ];
};

describe("the privacy text", () => {
  it("off: the approved text itself, unchanged", () => {
    expect(privacyFor(false)).toBe(PRIVACY);
    expect(lines(false).join("\n")).toBe(privacyText());
    expect(privacyText()).not.toMatch(/your own|Your articles|sessionStorage/i);
  });

  it("on: the sentences about own articles, each in its place", () => {
    const on = lines(true);
    const off = lines(false);
    const at = (text: string) => on.findIndex((line) => line.includes(text));

    // "What this demo collects": right after the first sentence of the first paragraph.
    expect(on[at("Only what comes from the chat:")]).toContain(`the last 2 turns of the same chat (see below). ${COLLECTS_ON} We don't ask for your name`);
    // "Where it goes": its own point, after our server's.
    expect(on[at("Our server on Vercel.") + 1]).toBe(GOES_ON);
    // Anthropic: not only the demo's articles.
    expect(on[at("Anthropic, for the AI answer.")]).toContain("together with up to 5 help articles (the demo's, or your own) and fixed instructions.");
    expect(on.join("\n")).not.toContain("5 of the demo's help articles");
    // "What stays in your browser": the record sentence no longer claims nothing else is sent.
    expect(on.join("\n")).toContain(RECORD_ON);
    expect(on.join("\n")).not.toContain(RECORD_OFF);
    expect(on[at(RECORD_ON) + 1]).toBe(OWN_STORAGE);

    // Nothing else changed: two new points, and three sentences.
    expect(on).toHaveLength(off.length + 2);
    expect(off.filter((line) => !on.includes(line))).toHaveLength(3);
  });

  it("keeps no draft mark that would stop a launch check", () => {
    expect(lines(true).filter((line) => line.includes("DRAFT:"))).toEqual([]);
    expect(draftLines()).toEqual([]);
  });
});

describe("/privacy follows the setting", () => {
  afterEach(() => vi.unstubAllEnvs());
  const page = () => renderToStaticMarkup(<PrivacyPage />).replaceAll("&quot;", '"').replaceAll("&#x27;", "'");

  it.each([undefined, "false", "TRUE", "1"])("off (%s): no trace of own articles", (value) => {
    vi.stubEnv("OWN_ARTICLES_ENABLED", value);
    expect(page()).not.toMatch(/your own help texts|Your articles|Your own articles|sessionStorage/);
  });

  it("on: says it", () => {
    vi.stubEnv("OWN_ARTICLES_ENABLED", "true");
    for (const sentence of [COLLECTS_ON, GOES_ON, OWN_STORAGE]) expect(page()).toContain(sentence);
  });
});

describe("How it works, its privacy list", () => {
  afterEach(() => vi.unstubAllEnvs());
  const page = () => renderToStaticMarkup(<HowItWorksPage />).replaceAll("&quot;", '"').replaceAll("&#x27;", "'");
  const ADDED =
    'On "Your articles", the few articles picked for a question are sent with it. Your articles, and that page\'s chat and bill, stay in this browser tab and are gone when you close it.';

  it("says it only while the setting is on", () => {
    vi.stubEnv("OWN_ARTICLES_ENABLED", "false");
    expect(page()).not.toContain("Your articles");
    vi.stubEnv("OWN_ARTICLES_ENABLED", "true");
    expect(page()).toContain(ADDED);
  });
});
