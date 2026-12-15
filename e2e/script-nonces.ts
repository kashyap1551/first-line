// The rule the browser test (headers.e2e.ts) applies to the scripts of one page load (Step 95, point 4).
//
// Why it is not simply "every script in the page has the nonce": once a page has loaded, Next.js's chunk
// loader adds `<script async src="/_next/static/chunks/...">` elements for client code it needs (for the
// page itself and for the pages its links point to). A script that another script adds has no nonce: the
// policy's 'strict-dynamic' is what allows it (and the browser reports any script it blocks, which the error
// watcher in fixtures.ts turns into a failure). Whether the loader had added them yet when a test looked was a
// race, and the old check failed on it about one full run in three. So:
//   1. what the SERVER sent: every <script> tag in the HTML carries this load's nonce (cannot race);
//   2. what the BROWSER has, whenever it is looked at: every script that was in that HTML still has the
//      nonce, and every other script is a Next.js chunk (no nonce, or this load's, never another).

export type BrowserScript = { src: string | null; nonce: string };

const CHUNK = /^\/_next\/static\/chunks\/[^/?]+\.js(\?.*)?$/;

/** What is wrong with the scripts of one page load; an empty list means nothing. */
export function scriptNonceProblems({ html, scripts, nonce }: { html: string; scripts: BrowserScript[]; nonce: string }): string[] {
  const sent = [...html.matchAll(/<script\b[^>]*>/g)].map((m) => m[0]);
  const problems: string[] = [];
  if (sent.length === 0) problems.push("the server sent no script");
  for (const tag of sent) if (!tag.includes(`nonce="${nonce}"`)) problems.push(`the server sent ${tag} without this load's nonce`);
  const sentSources = new Set(sent.map((tag) => /\ssrc="([^"]*)"/.exec(tag)?.[1]).filter((src) => src !== undefined));
  for (const { src, nonce: found } of scripts) {
    if (src === null || sentSources.has(src)) {
      if (found !== nonce) problems.push(`${src ?? "an inline script"} was sent with the nonce, but has "${found}" in the browser`);
    } else if (!CHUNK.test(src)) {
      problems.push(`${src} was added in the browser (not a Next.js chunk), with the nonce "${found}"`);
    } else if (found !== "" && found !== nonce) {
      problems.push(`${src} was added in the browser with the nonce "${found}"`);
    }
  }
  return problems;
}
