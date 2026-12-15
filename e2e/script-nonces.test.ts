import { describe, expect, it } from "vitest";
import { scriptNonceProblems } from "./script-nonces";

// Step 95, point 4: the rule the browser test applies to the scripts of one page load. Worked out by hand.
//   - Every <script> tag in the HTML the server sent carries this load's nonce.
//   - In the browser, a script that was in that HTML still has the nonce; any other script is one Next.js's
//     chunk loader added later from /_next/static/chunks/, and has no nonce or this load's, never another.
// The two chunk files below are the real kind of file: /_next/static/chunks/2egpyterfjyjn.js.

const N = "MzMwOGMwZDMtYTgwOS00ZDNjLWE0ZTYtMTY3YmFhMDkxMzVm";
const OTHER = "YmY5MmU2MGUtMjdiNy00MThhLThhNzItNzRiNGMyNjE2YzYz";
const HTML = [
  `<html><head><script src="/_next/static/chunks/a.js" async="" nonce="${N}"></script>`,
  `<script src="/_next/static/chunks/b.js?dpl=1" async="" nonce="${N}"></script></head>`,
  `<body><script nonce="${N}">self.__next_f.push([1,"x"])</script></body></html>`,
].join("");
const SERVED = [
  { src: "/_next/static/chunks/a.js", nonce: N },
  { src: "/_next/static/chunks/b.js?dpl=1", nonce: N },
  { src: null, nonce: N },
];
const problems = (scripts: { src: string | null; nonce: string }[], html = HTML) => scriptNonceProblems({ html, scripts, nonce: N });

describe("scripts of one page load and their nonces", () => {
  it("everything the server sent has the nonce, and the browser still has it: no problem", () => {
    expect(problems(SERVED)).toEqual([]);
  });

  it("scripts the chunk loader added after the load, with no nonce or with this load's nonce: no problem (the Step 95 cause)", () => {
    expect(
      problems([
        ...SERVED,
        { src: "/_next/static/chunks/2egpyterfjyjn.js", nonce: "" },
        { src: "/_next/static/chunks/2j0rq59lbf_5_.js", nonce: "" },
        { src: "/_next/static/chunks/1elud1o77e445.js", nonce: N },
      ]),
    ).toEqual([]);
  });

  it("a script tag the server sent without a nonce is a problem, named", () => {
    const html = HTML.replace(` nonce="${N}"></script></head>`, `></script></head>`);
    expect(problems(SERVED, html)).toEqual([`the server sent <script src="/_next/static/chunks/b.js?dpl=1" async=""> without this load's nonce`]);
  });

  it("a script tag the server sent with another nonce is a problem", () => {
    const html = HTML.replace(`<script nonce="${N}">`, `<script nonce="${OTHER}">`);
    expect(problems(SERVED, html)).toEqual([`the server sent <script nonce="${OTHER}"> without this load's nonce`]);
  });

  it("a page the server sent with no script at all is a problem", () => {
    expect(problems([], "<html><body>hi</body></html>")).toEqual(["the server sent no script"]);
  });

  it("a script from the server that has lost its nonce in the browser is a problem", () => {
    expect(problems([{ src: "/_next/static/chunks/a.js", nonce: "" }, SERVED[1]!, SERVED[2]!])).toEqual([
      '/_next/static/chunks/a.js was sent with the nonce, but has "" in the browser',
    ]);
  });

  it("an inline script from the server with no nonce in the browser is a problem", () => {
    expect(problems([SERVED[0]!, SERVED[1]!, { src: null, nonce: "" }])).toEqual(['an inline script was sent with the nonce, but has "" in the browser']);
  });

  it("a script added in the browser with another page's nonce is a problem", () => {
    expect(problems([...SERVED, { src: "/_next/static/chunks/c.js", nonce: OTHER }])).toEqual([
      `/_next/static/chunks/c.js was added in the browser with the nonce "${OTHER}"`,
    ]);
  });

  it("a script added in the browser from anywhere but the chunk folder is a problem, even with no nonce", () => {
    expect(problems([...SERVED, { src: "/evil.js", nonce: "" }, { src: "https://example.com/x.js", nonce: "" }, { src: null, nonce: "" }])).toEqual([
      '/evil.js was added in the browser (not a Next.js chunk), with the nonce ""',
      'https://example.com/x.js was added in the browser (not a Next.js chunk), with the nonce ""',
      'an inline script was sent with the nonce, but has "" in the browser',
    ]);
  });
});
