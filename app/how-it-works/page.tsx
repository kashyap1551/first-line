import type { Metadata } from "next";
import { loadPublishedReport, measuredBlock } from "@/lib/published-report";
import { HOW_IT_WORKS, type CopyBlock } from "@/lib/site-copy";
import { SiteFooter } from "../components/site-footer";
import { SiteNav } from "../components/site-nav";

export const metadata: Metadata = {
  title: "How it works · FirstLine demo",
  description: "How FirstLine answers, hands over, bills and is measured.",
};

/** The generated "How it's measured" block, from the one published eval report. */
function Measured() {
  const block = measuredBlock(loadPublishedReport());
  return (
    <>
      <p>{block.latest}</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[32rem] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-300">
              {block.header.map((h) => (
                <th key={h} scope="col" className="py-2 pr-4 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((r) => (
              <tr key={r.measure} className="border-b border-zinc-200">
                <td className="py-2 pr-4">{r.measure}</td>
                <td className="py-2 pr-4 whitespace-nowrap">{r.result}</td>
                <td className="py-2 pr-4 whitespace-nowrap">{r.bar}</td>
                <td className="py-2 pr-4 font-semibold">{r.verdict}</td>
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
  if (block.kind === "p") return <p>{block.text}</p>;
  if (block.kind === "measured") return <Measured />;
  const items = block.items.map((item) => <li key={item}>{item}</li>);
  return block.kind === "steps" ? (
    <ol className="list-decimal space-y-2 pl-6">{items}</ol>
  ) : (
    <ul className="list-disc space-y-2 pl-6">{items}</ul>
  );
}

export default function HowItWorksPage() {
  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-900">
      <SiteNav current="/how-it-works" />
      <main className="mx-auto w-full max-w-3xl px-4 py-8 leading-7">
        <h1 className="text-2xl font-semibold tracking-tight">{HOW_IT_WORKS.title}</h1>
        {HOW_IT_WORKS.sections.map((section) => (
          <section key={section.heading} className="mt-8 flex flex-col gap-3">
            <h2 className="text-lg font-semibold">{section.heading}</h2>
            {section.blocks.map((block, i) => (
              <Block key={i} block={block} />
            ))}
          </section>
        ))}
        <p className="mt-10 text-sm text-zinc-600">{HOW_IT_WORKS.credit}</p>
      </main>
      <SiteFooter />
    </div>
  );
}
