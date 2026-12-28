import type { Metadata } from "next";
import { loadPublishedReport, publishedBlock } from "@/lib/published-report";
import { HOW_IT_WORKS, howItWorksSections, type CopyBlock } from "@/lib/site-copy";
import { useOwnArticlesOn } from "../components/own-on";
import { SiteFooter } from "../components/site-footer";
import { SiteNav } from "../components/site-nav";

export const metadata: Metadata = {
  title: "How it works · FirstLine demo",
  description: "How FirstLine answers, hands over, bills and is measured.",
};

/**
 * Step 98 (walk issue H3): the page's table shows Verdict straight after Measure, because on a phone only the
 * first two columns fit and the verdict (PASS or FAIL) was off-screen. The header comes from the generated block
 * (measure, [earlier run,] result, pass bar, verdict: verdict last); this moves the last cell to second place.
 * The generated block itself, and so the README table, keep their order.
 */
function verdictSecond(header: string[]): string[] {
  const verdict = header[header.length - 1];
  return [header[0], verdict, ...header.slice(1, -1)];
}

/**
 * Step 98 (walk issue H2): a FAIL looked like a PASS. A FAIL is now red with a cross in front, a PASS keeps the
 * normal text colour with a tick in front, and the word stays, so colour is never the only sign. The symbols are
 * drawn by the style sheet ("before" content), not written into the text: the page's words stay exactly the
 * approved ones. The verdict is the published run's, which comes first in the text ("PASS (counted run 1: FAIL)");
 * anything else (INCOMPLETE) gets no symbol.
 */
function verdictStyle(verdict: string): string {
  if (verdict.startsWith("FAIL")) return "text-danger before:mr-1 before:content-['✕']";
  if (verdict.startsWith("PASS")) return "before:mr-1 before:content-['✓']";
  return "";
}

const CELL = "py-2 pr-4 max-md:block max-md:py-0.5 max-md:pr-0";
/** On a phone a value says which column it is, in the page's own type, before the number. */
const VALUE = "font-mono max-md:before:mr-2 max-md:before:font-sans max-md:before:text-xs max-md:before:text-ink-2 max-md:before:content-[attr(data-label)':']";

/** The generated "How it's measured" block, from the published eval report (and the run shown beside it). */
function Measured() {
  const block = publishedBlock(loadPublishedReport());
  const columns = verdictSecond(block.header);
  return (
    <>
      <p>{block.latest}</p>
      {/*
        * Focusable and named, so a keyboard can scroll the table where it is wider than the page. On a
        * phone (Step 133) every row is a small card instead, so that nothing is cut off; the header row
        * stays for screen readers, and the roles keep it a table when the boxes are laid out as blocks.
        */}
      <div
        className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        tabIndex={0}
        role="group"
        aria-label="Table of test results"
      >
        <table role="table" className="w-full border-collapse text-left align-top text-sm max-md:block md:min-w-[40rem]">
          <thead role="rowgroup" className="max-md:sr-only">
            <tr role="row" className="border-b border-line">
              {columns.map((h) => (
                <th role="columnheader" key={h} scope="col" className="py-2 pr-4 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup" className="max-md:block">
            {block.rows.map((r) => (
              <tr role="row" key={r.measure} className="border-b border-line max-md:block max-md:py-3">
                <td role="cell" className={`${CELL} max-md:font-semibold`}>
                  {r.measure}
                </td>
                <td role="cell" className={`${CELL} font-semibold ${verdictStyle(r.verdict)}`}>
                  {r.verdict}
                </td>
                {(r.earlier === undefined ? [r.result, r.bar] : [r.earlier, r.result, r.bar]).map((value, i) => (
                  <td role="cell" key={i} data-label={columns[i + 2]} className={`${CELL} ${VALUE}`}>
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>{block.summary}</p>
    </>
  );
}

function Block({ block }: { block: CopyBlock }) {
  if (block.kind === "p") {
    if (!block.link) return <p>{block.text}</p>;
    return (
      <p>
        {block.text}
        <a href={block.link.href} className="font-medium text-accent underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
          {block.link.label}
        </a>
        {block.link.after}
      </p>
    );
  }
  if (block.kind === "measured") return <Measured />;
  const items = block.items.map((item) => <li key={item}>{item}</li>);
  return block.kind === "steps" ? (
    <ol className="list-decimal space-y-2 pl-6">{items}</ol>
  ) : (
    <ul className="list-disc space-y-2 pl-6">{items}</ul>
  );
}

export default function HowItWorksPage() {
  const sections = howItWorksSections(useOwnArticlesOn());
  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <SiteNav current="/how-it-works" />
      <main className="mx-auto w-full max-w-3xl px-4 py-8 leading-7">
        <h1 className="text-2xl font-semibold tracking-tight">{HOW_IT_WORKS.title}</h1>
        {sections.map((section) => (
          <section key={section.heading} className="mt-8 flex flex-col gap-3">
            <h2 className="text-lg font-semibold">{section.heading}</h2>
            {section.blocks.map((block, i) => (
              <Block key={i} block={block} />
            ))}
          </section>
        ))}
        <p className="mt-10 text-sm text-ink-2">{HOW_IT_WORKS.credit}</p>
      </main>
      <SiteFooter />
    </div>
  );
}
