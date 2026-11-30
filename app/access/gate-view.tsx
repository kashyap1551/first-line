import { accessCode, safeNext } from "@/lib/access";
import { GATE } from "@/lib/site-copy";
import { SiteFooter } from "../components/site-footer";

// The gate page's content (owner decision 30 Nov, Step 37). Decided at request
// time: closed when the code is not set or too short, the wrong-code message
// after a wrong code, otherwise the form. The page that was asked for travels in
// a hidden field, so the visitor comes back to it.

type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export async function AccessGate({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const closed = accessCode(process.env.DEMO_ACCESS_CODE) === null;
  const wrong = first(params.error) === "wrong";
  const next = safeNext(first(params.next));

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-900">
      <main className="mx-auto w-full max-w-md px-4 py-16">
        <h1 className="text-2xl font-semibold">{GATE.title}</h1>
        {closed ? (
          <p className="mt-4">{GATE.closed}</p>
        ) : (
          <>
            <p className="mt-4">{GATE.text}</p>
            {wrong && (
              <p role="alert" className="mt-4 rounded border border-red-300 bg-red-50 px-3 py-2 text-red-800">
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
                className="rounded border border-zinc-300 bg-white px-3 py-2 focus-visible:outline-2 focus-visible:outline-indigo-600"
              />
              <input type="hidden" name="next" value={next} />
              <button
                type="submit"
                className="mt-2 rounded bg-zinc-900 px-4 py-2 font-medium text-white hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                {GATE.button}
              </button>
            </form>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
