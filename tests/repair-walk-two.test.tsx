// Step 122, from the second walk: a question about what is kept, a locked page opened without
// the code, and who built this, near the top.
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AccessGate } from "../app/access/gate-view";
import { openerReply } from "../lib/openers";
import { matchingRules } from "../lib/rules";

const plain = (html: string) => html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
const render = async (signedIn: boolean, params: Record<string, string> = {}) =>
  renderToStaticMarkup(await AccessGate({ searchParams: Promise.resolve(params), signedIn }));
const header = (html: string) => /<header[\s\S]*?<\/header>/.exec(html)![0];

beforeEach(() => vi.stubEnv("DEMO_ACCESS_CODE", "invented-gate-code-for-tests-01"));
afterEach(() => vi.unstubAllEnvs());

describe("asking what is kept is answered by code", () => {
  const ANSWER =
    'This chat is kept in your browser, not on our server, until you click "Clear this chat". Questions that go to the AI are sent to an AI service, which may keep them for a while. The Privacy page has the details.';
  it.each(["Where do you keep what I write here?", "do you store this", "is this saved?", "who can see this"])("%j", (q) => {
    expect(openerReply(q)).toBe(ANSWER);
  });

  it("a hard rule still comes first: this one goes to a person", () => {
    expect(matchingRules("what data do you have about me")).toEqual(["privacy_request"]);
  });

  it("a real question about data goes the normal way", () => {
    expect(openerReply("Where do I find my invoice data?")).toBeNull();
  });
});

describe("the front door", () => {
  const LOCKED = "That page needs the access code.";

  it("says so when a locked page was asked for, and offers the try", async () => {
    const html = header(await render(false, { next: "/team/billing" }));
    expect(plain(html)).toContain(LOCKED);
    expect(html).toContain('href="/try"');
  });

  it.each([[false, {}], [false, { next: "/" }], [false, { next: "https://example.com/x" }], [true, { next: "/team/billing" }]])(
    "says nothing of it otherwise (%j %j)",
    async (signedIn, params) => {
      expect(plain(await render(signedIn as boolean, params as Record<string, string>))).not.toContain(LOCKED);
    },
  );

  it("names who built it and links the case study near the top", async () => {
    const top = (await render(false)).split('id="preview"')[0];
    expect(plain(top)).toContain("Built by Chinmay Kashyap · Read the case study");
    expect(top).toContain('href="https://chinmaykashyap.com/work/firstline/case-study"');
  });
});
