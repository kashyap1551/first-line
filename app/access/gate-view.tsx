import { accessCode, safeNext } from "@/lib/access";
import { GATE, LANDING, PREVIEW } from "@/lib/site-copy";
import { SiteFooter } from "../components/site-footer";
import { FrontDoorExamples } from "./front-door";

// The gate page's content (owner decision 30 Nov, Step 37). Decided at request
// time: closed when the code is not set or too short, the wrong-code message
// after a wrong code, otherwise the form. The page that was asked for travels in
// a hidden field, so the visitor comes back to it.
// Step 110: the page is the public front door. From the top: the idea in a headline and
// one line, three examples made from saved outputs, the code box, then the three pictures
// from Step 87 (served without the code, see proxy.ts). Nothing on this page calls the AI.

type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

const LINK =
  "font-medium text-accent underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export async function AccessGate({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const closed = accessCode(process.env.DEMO_ACCESS_CODE) === null;
  const wrong = first(params.error) === "wrong";
  const next = safeNext(first(params.next));
  const { idea } = LANDING;

  return (
    <div className="theme-dark relative flex min-h-screen flex-col overflow-hidden bg-bg text-ink">
      <div aria-hidden className="hero-glow pointer-events-none absolute inset-x-0 top-0 h-[40rem]" />
      <main className="relative mx-auto w-full max-w-6xl px-6 py-14 sm:py-20">
        <header className="mx-auto max-w-3xl text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">{LANDING.headline}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-pretty text-ink">
            {idea.text}
            <a href={idea.link.href} className={LINK}>
              {idea.link.label}
            </a>
            {idea.link.after}
          </p>
        </header>

        <section id="preview" aria-labelledby="preview-heading" className="mt-14 scroll-mt-8 sm:mt-20">
          <h2 id="preview-heading" className="text-xl font-semibold tracking-tight">
            {PREVIEW.heading}
          </h2>
          <FrontDoorExamples />
        </section>

        <section id="code" aria-labelledby="code-heading" className="mt-20 scroll-mt-8">
          <div className="glass mx-auto max-w-md p-7">
            <h2 id="code-heading" className="text-2xl font-semibold tracking-tight">
              {GATE.title}
            </h2>
            {closed ? (
              <p className="mt-4">{GATE.closed}</p>
            ) : (
              <>
                <p className="mt-4 text-ink-2">{GATE.text}</p>
                {wrong && (
                  <p role="alert" className="mt-4 rounded-lg border border-danger px-3 py-2 text-danger">
                    {GATE.wrong}
                  </p>
                )}
                <form method="post" action="/access/enter" className="mt-6 flex flex-col gap-2">
                  <label htmlFor="access-code" className="font-medium">
                    {GATE.label}
                  </label>
                  {/* Takes the cursor only after a wrong code, which brings the message on screen.
                      On arrival it would scroll the visitor past the front door. */}
                  <input
                    type="password"
                    id="access-code"
                    name="code"
                    required
                    autoComplete="off"
                    autoFocus={wrong}
                    className="rounded-lg border border-line bg-bg px-3 py-2 text-ink focus-visible:outline-2 focus-visible:outline-accent"
                  />
                  <input type="hidden" name="next" value={next} />
                  <button
                    type="submit"
                    className="mt-2 rounded-lg bg-accent px-4 py-2 font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    {GATE.button}
                  </button>
                </form>
              </>
            )}
          </div>
          <p className="mx-auto mt-5 max-w-md text-center text-ink">
            {PREVIEW.ask}
            <a href={`mailto:${PREVIEW.email}`} className={LINK}>
              {PREVIEW.email}
            </a>
            {PREVIEW.askAfter}
          </p>
        </section>

        <section id="screens" aria-labelledby="screens-heading" className="mt-20">
          <h2 id="screens-heading" className="text-xl font-semibold tracking-tight">
            {LANDING.screensHeading}
          </h2>
          <ul className="mt-6 grid gap-8 lg:grid-cols-3">
            {PREVIEW.pictures.map((picture) => (
              <li key={picture.file}>
                <figure>
                  <a
                    href={`/preview/${picture.file}`}
                    target="_blank"
                    rel="noopener"
                    className="block overflow-hidden rounded-card border border-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    {/* A plain img: next/image adds an inline style, which the Content Security Policy blocks. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/preview/${picture.file}`}
                      alt={picture.alt}
                      width={1280}
                      height={800}
                      loading="lazy"
                      decoding="async"
                      className="h-auto w-full"
                    />
                  </a>
                  <figcaption className="mt-3 text-sm text-ink-2">{picture.caption}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
