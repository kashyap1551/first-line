import Link from "next/link";
import { accessCode, safeNext } from "@/lib/access";
import { FOOTER, GATE, LANDING, PREVIEW } from "@/lib/site-copy";
import { TRY } from "@/lib/try-copy";
import { SiteFooter } from "../components/site-footer";
import { SiteNav } from "../components/site-nav";
import { FrontDoorExamples } from "./front-door";

// The gate page's content (owner decision 30 Nov, Step 37). Decided at request
// time: closed when the code is not set or too short, the wrong-code message
// after a wrong code, otherwise the form. The page that was asked for travels in
// a hidden field, so the visitor comes back to it.
// Step 110: the page is the public front door. From the top: the idea in a headline and
// a line under it, three examples made from saved outputs, then the code box. Nothing on
// this page calls the AI.
// Step 112: the code box is more than a screen down, so two links under the headline say at
// once what there is: the examples are the demo, the code box runs FirstLine on your own
// questions. Someone who already has the code also gets the site's menu, as a way back in.
// Step 115: someone who already has the code is told so under the headline, the second link opens the
// chat instead, and the code box gives way to a small "Forget the code".

type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

const LINK =
  "font-medium text-accent underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const DOOR =
  "flex h-full flex-col rounded-card border p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const MAIN = "border-accent bg-accent text-on-accent hover:bg-accent/90";
const SMALL_LINK =
  "rounded px-2 py-1 text-xs text-ink-2 underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
// The arrow is drawn by the style sheet, so the page's words stay exactly the approved ones.
const DOOR_LABEL = "text-xs font-semibold after:ml-1.5 after:content-['↓']";

export async function AccessGate({
  searchParams,
  signedIn = false,
}: {
  searchParams: Promise<SearchParams>;
  signedIn?: boolean;
}) {
  const params = await searchParams;
  const closed = accessCode(process.env.DEMO_ACCESS_CODE) === null;
  const wrong = first(params.error) === "wrong";
  const next = safeNext(first(params.next));
  const { idea } = LANDING;
  // Someone sent here from a locked page is told why (Step 122).
  const sentHere = !signedIn && next !== "/";

  return (
    <div className="theme-dark relative flex min-h-screen flex-col overflow-hidden bg-bg text-ink">
      <div aria-hidden className="hero-glow pointer-events-none absolute inset-x-0 top-0 h-[40rem]" />
      {signedIn && (
        <div className="relative">
          <SiteNav />
        </div>
      )}
      <main className="relative mx-auto w-full max-w-6xl px-6 py-14 sm:py-20">
        <header className="mx-auto max-w-3xl text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">{LANDING.headline}</h1>
          {signedIn && <p className="mt-4 font-medium text-accent">{GATE.saved.notice}</p>}
          {sentHere && (
            <p className="mt-4 font-medium text-ink">
              {TRY.locked}{" "}
              <Link href="/try" className={LINK}>
                {TRY.lockedLink}
              </Link>
            </p>
          )}
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-pretty text-ink">
            {idea.text}
            <a href={idea.link.href} className={LINK}>
              {idea.link.label}
            </a>
            {idea.link.after}
          </p>
          <ul className={`mx-auto mt-8 grid gap-3 ${closed ? "max-w-sm" : "sm:grid-cols-2"}`}>
            <li>
              <a href="#preview" className={`${DOOR} border-line bg-surface text-ink hover:border-accent`}>
                <span className={`${DOOR_LABEL} text-accent`}>{LANDING.demoLabel}</span>
                <span className="mt-1.5 font-semibold">{PREVIEW.heading}</span>
                <span className="mt-1 text-xs text-ink-2">{Object.values(LANDING.examples).join(" · ")}</span>
              </a>
            </li>
            {!closed && (
              <li>
                {signedIn ? (
                  <Link href="/demo" className={`${DOOR} ${MAIN} items-center justify-center text-center`}>
                    <span className="font-semibold">{GATE.saved.ask}</span>
                  </Link>
                ) : (
                  <a href="#code" className={`${DOOR} ${MAIN}`}>
                    <span className={DOOR_LABEL}>{GATE.nav}</span>
                    <span className="mt-1.5 font-semibold text-pretty">{GATE.text}</span>
                  </a>
                )}
              </li>
            )}
          </ul>
          {/* Step 121: the guided try, for anyone without the code. Under the two doors, which
              already fill a small phone's first screen. */}
          {!signedIn && (
            <Link href="/try" className={`${DOOR} mt-3 items-center border-accent bg-surface text-center text-ink hover:bg-bg`}>
              <span className="text-lg font-semibold text-accent">{TRY.door}</span>
              <span className="mt-1 text-sm text-ink-2">{TRY.doorText}</span>
            </Link>
          )}
          {signedIn && (
            <form method="post" action="/access/forget" className="mt-4">
              <button type="submit" className={SMALL_LINK}>
                {GATE.saved.forget}
              </button>
            </form>
          )}
        </header>

        {/* Step 122: who built it, near the top as well as in the footer. */}
        {!signedIn && (
          <p className="mt-4 text-center text-sm text-ink-2">
            {FOOTER.builtBy} ·{" "}
            <a href={FOOTER.caseStudy.href} className={`${LINK} inline-block py-1`}>
              {FOOTER.caseStudy.label}
            </a>
          </p>
        )}
        {!signedIn && <p className="mx-auto mt-2 max-w-xl px-4 text-center text-sm text-ink-2">{FOOTER.whoDidWhat}</p>}

        <section id="preview" aria-labelledby="preview-heading" className="mt-14 scroll-mt-8 sm:mt-20">
          <p className="text-xs font-semibold text-accent">{LANDING.demoLabel}</p>
          <h2 id="preview-heading" className="mt-1.5 text-xl font-semibold tracking-tight">
            {PREVIEW.heading}
          </h2>
          {!signedIn && (
            <Link href="/try" className={`${LINK} mt-2 inline-block py-2`}>
              {TRY.door}
            </Link>
          )}
          <FrontDoorExamples />
          <p className="mt-12 text-center text-sm text-ink-2">{FOOTER.stillBeingBuilt}</p>
        </section>

        {!signedIn && (
          <section id="code" aria-labelledby="code-heading" className="mt-20 scroll-mt-8">
            <div className="glass mx-auto max-w-md p-7">
              {closed ? (
                <>
                  <h2 id="code-heading" className="text-2xl font-semibold tracking-tight">
                    {GATE.title}
                  </h2>
                  <p className="mt-4">{GATE.closed}</p>
                </>
              ) : (
                <>
                  <h2 id="code-heading" className="text-xl font-semibold tracking-tight text-balance">
                    {GATE.text}
                  </h2>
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
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
