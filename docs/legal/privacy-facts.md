# Privacy facts from the code (draft)

Draft facts for the privacy page. Not legal advice. The page wording is Chinmay's to approve.

Read from the code at commit `b561ba2` (branch `eval-counted`, 30 Nov 2026). Every row points to the file that shows it. Anything the code can't show is in the "Unknown" list at the end.

## What the site receives, where it goes, how long it stays

| Data | Where it goes | How long | Source file |
|---|---|---|---|
| **The chat question** (the only thing the site's own code reads from a visitor). The widget sends `{ question }` and nothing else. The server reads only the `question` field and ignores anything else in the request. It must be 1 to 500 characters after trimming spaces, or it is rejected without an AI call. | To the server route `/api/answer`, which works on it in memory during that one request. | Only while the request runs. Nothing on the server keeps it afterwards: no database, no file, no store between requests. | `app/demo/chat-widget.tsx` (the `fetch("/api/answer")` call), `app/api/answer/route.ts`, `lib/answer.ts` (`QuestionSchema`) |
| **The question, when a hard rule matches** (refund, security, asking for a person, lost two-factor access, privacy request, legal complaint). | Not sent to Groq. The server sends it straight back to the browser as the handover summary. | Only while the request runs (on the server). | `lib/answer.ts` (steps "c) Hard rules" and `handover`, whose default summary is the question), `lib/rules.ts` |
| **The question, in every other case** | Sent to Groq once, server to server: `POST https://api.groq.com/openai/v1/chat/completions`, model `openai/gpt-oss-120b`. The body holds the fixed AI instructions plus one message with the question (`<` and `>` swapped for look-alike codes) and the 3 help articles the search picked, and fixed settings (temperature, token limit, seed, reasoning settings, JSON reply). The only headers are the project's API key and the content type. No visitor IP, no browser details, no user id, no cookie. Not sent at all when the kill switch `AI_ENABLED` is not exactly `true`. | On our side, only while the request runs (15 s limit, no retries). On Groq's side: see the owner-recorded facts and the unknowns below. | `lib/groq.ts`, `lib/groq-request.ts`, `lib/prompt.ts` (`buildUserMessage`), `lib/answer.ts` (steps "b) Kill switch" and "e) One AI call") |
| **Groq's reply** (an answer, the cited article ids and a quote, or a handover summary) | Checked by plain code on the server, then sent back to the browser. Only `outcome` plus the answer, cited ids and quote, or the reason and summary (or a short fixed message for a rejected, paused or busy result). Nothing else from the reply is passed on. | Only while the request runs (on the server). | `lib/answer.ts` (steps f to j), `app/api/answer/route.ts` (`Response.json(result)`) |
| **Log line when the AI call fails** | One line, `ai_call_failed`, with only the error type and, if there is one, the HTTP status, e.g. `{ type: "timeout" }` or `{ type: "rate_limit", status: 429 }`. Never the question, the AI's reply or the key. It is the only log line in the site's code. It goes to the server's error output, which on Vercel ends up in Vercel's logs. | Set by Vercel, not by our code (see unknowns). | `lib/answer.ts` (`logFailure`), `lib/ai-errors.ts` (`AiFailure`), pinned by tests in `tests/answer.test.ts` and `tests/api-answer.test.ts` |
| **The browser's demo record** in localStorage, under the key `firstline:v1:events`. For each question: a random id made in the browser, the time the reply arrived, the question, the outcome, the handover reason, the answer, cited ids and quote or the summary, the Yes/No click, and the team's "done" mark. | Stays in the visitor's own browser. It is never sent to the server: the only request the widget makes sends the question alone. Why it exists: to show the chat history, to fill the "Team inbox" and "Billing" pages (the visitor plays both roles), and to count the 20 questions per day. If storage is blocked, it lives in the page's memory only. | No expiry in the code: kept until the visitor clicks "Clear demo data" (which deletes the key) or clears their browser data. Older days are counted out of the daily cap but not deleted. | `lib/chat-store.ts` (`STORAGE_KEY`, `ChatEvent`, `createEventStore`, `clearAll`, `questionsToday`), `app/components/use-events.ts` (`window.localStorage`), `app/demo/chat-widget.tsx` (`newId`, "Clear demo data") |
| **The price typed on the billing page** | Kept only in the page's memory (React state). Not saved anywhere and not sent anywhere. | Until the page is reloaded or closed (then it is back to €0.50). | `app/team/billing/billing-view.tsx` (`useState`) |
| **Page visits** (opening `/`, `/demo`, `/team`, `/how-it-works` and so on) | The site's own code reads nothing from these requests. They are handled by Next.js and the hosting. | Not decided by our code (see unknowns). | No page reads headers, cookies or the IP: search of `app/` and `lib/` |
| **Fonts** (Geist and Geist Mono) | Loaded with Next.js's built-in font tool `next/font/google`. Next.js documents that it downloads the fonts when the site is built and serves them from the site itself, so the visitor's browser doesn't contact Google. That is the framework's documented behaviour, not something our code shows (see unknowns). | – | `app/layout.tsx` |

## What the code provably does NOT do

- **No accounts or login.** No sign-in code, no login package, no cookies set or read. (`package.json` lists only `next`, `react`, `react-dom` and `zod` as dependencies; search of `app/` and `lib/` finds no cookie code.)
- **No cookies, no sessionStorage.** The only browser storage is the one localStorage key above. (`app/components/use-events.ts` is the only place that touches browser storage.)
- **No analytics, tracking, ads or third-party scripts.** No script tags, embeds, iframes, outside images or outside stylesheets in any page. No analytics package in `package.json` or `package-lock.json`. The only outside address anywhere in the site's code is Groq's, called from the server. (`app/layout.tsx`, `app/globals.css` (only `@import "tailwindcss"`, built into the site), search of `app/` and `lib/` for outside addresses)
- **No outside links to other sites** in the pages' code (search of `app/` and `lib/`).
- **No database and no files written** by the site. The only file reading is at build time (the help centre and one committed eval report), never visitor data. (`lib/help-centre.ts`, `lib/published-report.ts`; no file writing in `app/` or `lib/`)
- **The server reads no IP address, no headers and no cookies.** (`app/api/answer/route.ts` reads only the request body's `question` field.)
- **Nothing identifying is sent to Groq.** No IP, browser details, user id or the browser's record, only the question, the 3 articles and the fixed instructions. (`lib/groq.ts`, `lib/groq-request.ts`, `lib/prompt.ts`)
- **The question and the AI's reply are never logged.** (`lib/answer.ts`; tests in `tests/answer.test.ts` and `tests/api-answer.test.ts` check the exact log line.)
- **No automatic retries.** One AI call per question at most. (`lib/answer.ts`)
- **Only one server route** exists: `/api/answer`. The team inbox and billing pages run entirely in the browser from the localStorage record. (`app/api/answer/route.ts` is the only `route.ts`; there is no middleware file.)
- The widget shows the notice "Demo with a fictional company. Don't type personal information." (`lib/chat-messages.ts`, shown in `app/demo/chat-widget.tsx`)

## Owner-recorded facts (not shown by the code)

- **Groq Zero Data Retention turned on for the first-line project on 27 Nov 2026 (Chinmay's record).**
- Groq doesn't guarantee a processing country on our plan (global endpoint); any retained data is stored in the US (recorded by Chinmay, `docs/DECISIONS.md`, 2026-11-28, PRD Q6).

## Unknown: check in Vercel or Groq settings

- **What Vercel logs on its own** for every request (for example IP address, browser details, the page address, the time), and how long it keeps those logs on our plan.
- **Where the logged `ai_call_failed` line is stored** and for how long (Vercel's runtime logs).
- **Which country or region the server code runs in** on Vercel. Nothing in the code chooses a region.
- **Whether Vercel adds anything to the pages**: Web Analytics, Speed Insights, the preview toolbar or cookies of its own. None of this is in our code, but some can be turned on in the Vercel dashboard. Check they are off for the production site.
- **Whether the fonts really come from the site itself**, as Next.js documents. To check: open the live site with the browser's developer tools on the Network tab and confirm no request goes to `fonts.googleapis.com` or `fonts.gstatic.com`.
- **What Groq keeps even with Zero Data Retention on**, for example usage counts, request metadata or abuse-monitoring records, and for how long. Check in the Groq console and Groq's data policy.
- **Where Groq processes a request.** No country is guaranteed on our plan (owner record above).
- **Whether Vercel or Groq act as processors under a data processing agreement** on our plans. That is a contract question, not a code question.
