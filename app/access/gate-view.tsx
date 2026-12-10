import { accessCode, safeNext } from "@/lib/access";
import { GATE, PREVIEW } from "@/lib/site-copy";
import { SiteFooter } from "../components/site-footer";

// The gate page's content (owner decision 30 Nov, Step 37). Decided at request
// time: closed when the code is not set or too short, the wrong-code message
// after a wrong code, otherwise the form. The page that was asked for travels in
// a hidden field, so the visitor comes back to it.
// Step 87: dark, the code box in a glass card, and under it a section anyone can see,
// "No code? Here is what it does": three pictures and how to ask for the code. The pictures
// are served without the code (proxy.ts), and nothing on this page calls the AI.

type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export async function AccessGate({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const closed = accessCode(process.env.DEMO_ACCESS_CODE) === null;
  const wrong = first(params.error) === "wrong";
  const next = safeNext(first(params.next));

  return (
    <div className="theme-dark relative flex min-h-screen flex-col overflow-hidden bg-bg text-ink">
      <div aria-hidden className="hero-glow pointer-events-none absolute inset-x-0 top-0 h-[40rem]" />
      <main className="relative mx-auto w-full max-w-5xl px-6 py-16">
        <div className="glass mx-auto max-w-md p-7">
          <h1 className="text-2xl font-semibold tracking-tight">{GATE.title}</h1>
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
                <input
                  type="password"
                  id="access-code"
                  name="code"
                  required
                  autoComplete="off"
                  autoFocus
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

        <section id="preview" aria-labelledby="preview-heading" className="mt-20 scroll-mt-8">
          <h2 id="preview-heading" className="text-xl font-semibold tracking-tight">
            {PREVIEW.heading}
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
          <p className="mt-10 text-ink">
            {PREVIEW.ask}{" "}
            <a
              href={`mailto:${PREVIEW.email}`}
              className="font-medium text-accent underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {PREVIEW.email}
            </a>
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
