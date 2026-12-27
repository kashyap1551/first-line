# Deploy checklist (internal, for Chinmay)

Not for the public site. Follow the order at the top of "Steps" (the step numbers are names, not the order). Anything marked **check in the Vercel dashboard** can't be verified from this repo.

## Before going live

Tick every box before the site goes public.

**Status as of 1 Dec 2026** (added 2 Dec, Step 54, from docs/HANDOFF.md; "not recorded" where HANDOFF doesn't say). The site went live with PR #7 (`cdee072`) on 1 Dec; the link isn't shared yet.

- [x] Q7 decided: B, an access code in front of the whole site (DECISIONS 2026-11-30, Step 37; built in `2ab0742`).
- [x] Impressum: final wording approved by Chinmay on 30 Nov (Step 38), in `lib/site-copy.ts` (`IMPRESSUM`). No contact details (owner decision d).
- [x] Privacy page: wording approved as a draft on 30 Nov (Step 38), in `lib/site-copy.ts` (`PRIVACY`). Still to do (Step 40): fill in the five [bracketed] Vercel and Groq facts, Chinmay's final read, then remove the LEGAL_PLACEHOLDER marker from `app/privacy/page.tsx`.
  - **Status:** done 1 Dec: placeholders filled and the marker removed (Step 40, `1209ed2`), one more sentence (Step 52, `e86d35e`), live since PR #7. Chinmay read the whole page before merging PR #7 (1 Dec).
- [x] Footer label on every page: "FirstLine is a portfolio project by Chinmay Ramesh Kashyap. Tallyfox is an invented company. Nothing on this site is for sale." (approved by Chinmay on 30 Nov; built in fix c, pinned in tests/site-pages.test.tsx.)
- [x] Vercel logs: what Vercel logs on its own for each request (for example IP address, browser details, page address, time) and how long it keeps them, including the `ai_call_failed` line. Check in the Vercel dashboard.
  - **Status:** done 1 Dec (live checks 17 and 17b): the fields are listed in HANDOFF; no question, answer or IP address shown; the longest log range on Hobby is "Last hour".
- [x] Server region: which country or region the server code runs in. Check in the Vercel dashboard.
  - **Status:** done 1 Dec: `fra1` (Frankfurt) in the dashboard; also pinned in `vercel.json` (Step 54; in `main` since PR #8, `96eb6f8`, 2 Dec). Region check after PR #8 (Claude in Chrome, read-only, Vercel Request Logs): a request from Vercel's own screenshot robot (HeadlessChrome, US) was "Received in San Francisco, USA (sfo1)", its middleware (`proxy.ts`) ran there, and the page code was "Routed to Frankfurt, Germany (fra1)" for the function invocation. Requests from Germany are received in fra1. The Runtime Logs view labels such an entry with the region where the request arrived, so use the Request Logs view to see the function's region. This matches Vercel's docs (Step 54): middleware runs in all regions, functions in fra1.
- [x] Web Analytics, Speed Insights and the toolbar are off for production, and Vercel adds no cookies of its own. Check in the Vercel dashboard.
  - **Status:** done 1 Dec: Web Analytics and Speed Insights "Not Enabled" and no Vercel cookie (only `firstline_access`). The toolbar: live check 15 (filter "-domain:first-line-sand.vercel.app") showed no request to any other site on production, and the toolbar loads from vercel.live, so it doesn't run there (ticked 2 Dec, Step 55).
- [x] Fonts not loaded from Google: on the live site, the browser's developer tools (Network tab) show no request to `fonts.googleapis.com` or `fonts.gstatic.com`.
  - **Status:** done 1 Dec (live check 15: no rows for the filters "google" and "-domain:first-line-sand.vercel.app").
- [x] What Groq keeps with Zero Data Retention on (usage counts, request details, abuse-monitoring records) and for how long, and where Groq processes requests. Check in the Groq console and Groq's data policy.
  - **Status:** done 1 Dec (live check 18): "Inference APIs ZDR" Enabled; usage metadata always kept, never inputs or outputs; kept data in Google Cloud in the US.
- [ ] Data processing agreements: whether Vercel and Groq act as processors under one on our plans.
  - **Status:** not recorded (a contract question; the Step 40 worksheet names it as a legal judgement).
- [x] Legal basis for sending data to the US (Vercel, Groq): for example the EU-US Data Privacy Framework or standard contractual clauses. Check in their terms; the privacy page must name it.
  - **Status:** done 1 Dec: Vercel names the EU-US Data Privacy Framework and standard contractual clauses, Groq standard contractual clauses; the privacy page names them (Step 40). Whether they are enough is a legal judgement the page doesn't make.

## Steps

The real order (owner decision 1 Dec, Step 47):
- create the project (4)
- → check the Vercel and Groq facts ("Before going live")
- → Step 40 (fill in the privacy page)
- → the `go-live` pull request
- → step 1 passes
- → step 5 if not done yet
- → step 6
- → step 8

Steps 2 and 3 are already met for `main` (1 Dec); run step 3 again after the `go-live` pull request. Step 7 is optional, any time after step 4.

1. **Launch check.** Run `npm run check:launch` on `main`. It must pass before step 6 (Deployment Protection off) and before anyone gets the code. Steps 4 and 5 may be done earlier, while the site is still closed. It fails while /impressum or /privacy still has its LEGAL_PLACEHOLDER marker, while the privacy text in `lib/site-copy.ts` still has any "[" placeholder (it lists them), or while README.md still starts with "DRAFT:". It can only pass after Step 40, which needs facts from the Vercel dashboard (step 4).
   - **Status:** Passed on `go-live` on 1 Dec (Step 40), before PR #7; also on `after-launch` (= `main` `cdee072` plus Step 54) on 2 Dec. Note: HANDOFF records that the production URL already opened without a Vercel login at the live checks on 1 Dec, before Step 40, so step 6 came before step 1; only Chinmay had the code then.
2. **Main must hold the code.** Vercel deploys the production branch, `main`. Since 1 Dec `main` holds everything up to Steps 41–44 (PR #6, merge `a20190e`) and can be deployed as it is. The rest of the launch work is on `go-live` (Step 45 done, Step 40 next; `git log --oneline main..go-live` shows the list). It goes into `main` with a pull request, only after your "go", before step 6 (Deployment Protection off).
   - **Status:** done 1 Dec: PR #7 (`go-live` → `main`, `cdee072`).
3. **Run the checks on `main`:** `npm run check` must pass (tests, lint, type check, build).
   - **Status:** on `main` itself after PR #7: not recorded. On `after-launch` (made from `main` `cdee072`) on 2 Dec: `npm run check` passed.
4. **Create the Vercel project** from the GitHub repo `first-line`, framework Next.js, production branch `main`. Check in the Vercel dashboard: the detected framework, the build command (`npm run build`) and the Node.js version.
   - **Status:** done by 1 Dec: project "first-line", Hobby plan, deploying `main`. The detected framework, build command and Node.js version: not recorded.
5. **Environment variables** (Vercel project settings → Environment Variables):
   - `GROQ_API_KEY`: type it into Vercel yourself. Never paste it into a chat, a file or a commit. Use a key from the Groq "first-line" project.
   - `AI_ENABLED` = `true`. Only the exact text `true` switches the AI on; anything else pauses the demo.
   - `DEMO_ACCESS_CODE`: the access code for invited visitors (Step 37). Type it into Vercel yourself, never in a chat, a file or a commit. **It must be the strong password the Passwords app suggests** (random, about 20 characters; owner decision 30 Nov, Step 44): never a made-up phrase, and never the invented E2E code in `e2e/env.ts`. The site itself only checks for at least 16 characters. Spaces, tabs and line breaks at the start and end are ignored (Step 38), both in Vercel and when visitors type it; the 16 characters are counted after that. Give it to visitors yourself. If it is missing or shorter than 16 characters, the whole site is closed to everyone ("The demo is closed right now."); /impressum and /privacy still open.
   - `ANTHROPIC_API_KEY` (Step 94, Claude Sonnet 5.5 answers): type it into Vercel yourself, **Production only**, never in a chat, a file or a commit. Use the key of the FirstLine workspace in Anthropic's Console. Keep `GROQ_API_KEY` too: Groq is the backup. The exact steps are in `docs/runs/step-94-report.md`. **Not before Chinmay has approved the privacy wording** (`npm run check:launch` must pass).
   - `AI_PROVIDER` (Step 94, optional): unset or `anthropic` = Claude Sonnet 5.5 with Groq as the backup; `groq` = Groq alone, the one change back; any other value switches the AI off.
   - `OWN_ARTICLES_ENABLED` (Step 124): **leave it unset.** "Try it with your own articles" is on only when it says exactly `true`. Not before the AI's instructions and the privacy page are changed and the test of Step 125 has passed (`docs/HANDOFF.md`).
   - `GROQ_EVAL_API_KEY`: **never in Vercel.** Local only (`.env.local`), a separate Groq project for evals ("firstline-evals"). Only `npm run eval` reads it, and the eval never uses `GROQ_API_KEY` (owner decision 16, 3 Dec).
   - If you keep a copy in `.env.local` for testing, `npm run scan` checks that the value is in no tracked file and no unpushed commit (it prints file names only).
   - Check in the Vercel dashboard which environments get them (Production, Preview). Preview deployments with the key set would also make real AI calls.
   - Redeploy after adding or changing a variable; a running deployment doesn't pick up changes.
   - **Status:** done by 1 Dec: `AI_ENABLED`, `DEMO_ACCESS_CODE`, `GROQ_API_KEY`, set for Production only; redeployed.
6. **Vercel's Deployment Protection OFF for production, but only after step 1 passes.** The site's own access code is the gate (Step 37); Vercel's protection would put a Vercel login in front of it, which invited visitors don't have. Check in the Vercel dashboard where this setting is and that it applies to production only.
   - **Status:** off by 1 Dec (the production URL opens without a Vercel login, live checks 1 Dec); the date it was switched off: not recorded.
7. **Optional: custom subdomain** of chinmaykashyap.com (for example `firstline.chinmaykashyap.com`). Check in the Vercel dashboard (Domains) for the exact DNS record to add at your domain provider.
   - **Status:** not done (the live address is first-line-sand.vercel.app).
8. **After the deploy**, in a private browser window:
   - Open the live URL: the gate shows ("FirstLine: private demo"), with the footer and its Impressum and Privacy links.
   - Type a wrong code: "That code didn't work. Check it and try again.", and you stay on the gate.
   - Open /impressum and /privacy in the same private window, without the code: both open.
   - Without the code, `/api/answer` gives 401: in Terminal, `curl -i -X POST -H 'content-type: application/json' -d '{"question":"hi"}' https://<live address>/api/answer` shows `401` and `{"error":"access_code_needed"}` (no AI call).
   - Type the right code: you land on the page you asked for, and the other pages open.
   - Ask one question in /demo (one real AI call, about 1,000 tokens), e.g. "Can I pay for Tallyfox with PayPal?". Check the answer, the quote and the Yes/No buttons.
   - Open /how-it-works: the "How it's measured" table shows the published report.
   - Check the footer on a few pages: "FirstLine is a portfolio project by Chinmay Ramesh Kashyap. Tallyfox is an invented company. Nothing on this site is for sale. Not affiliated with FIRST LINE (firstline.cc). Impressum · Privacy", and Impressum and Privacy open the real pages (not "This page is being prepared.").
   - Glance at /team and /team/billing.
   - **Security headers (Step 43):** open the browser's developer tools → Network tab, reload a page and click the page's own request (the first row). Under "Response Headers" check: `Content-Security-Policy` starting with `default-src 'self'; script-src 'self' 'nonce-` (a different nonce on every reload), `X-Frame-Options: DENY`, and `Strict-Transport-Security` (Vercel adds this one itself; it is not in our code). Then the Console tab: no "Refused to…" messages. Expected and fine: Vercel's preview toolbar (vercel.live) is blocked by the policy, so it doesn't show; that's on purpose.
   - **Safari check (Step 45):** on the Mac in Safari (and on an iPhone if you have one at hand), in a private window: the gate, the code, one hard-rule question in /demo ("I want a refund": the team message, no AI call), /team and /team/billing, and the footer's Impressum and Privacy links. Safari's console shows no "Refused to…" messages. To see the console: Safari → Settings → Advanced → tick "Show features for web developers", then Develop → Show JavaScript Console. Why: the automated tests run in Chrome only, and Safari's engine couldn't be tested past the gate on the local http server (Step 44).
   - **Status:** done except Safari's console (1–2 Dec). Live checks 1 Dec: the gate, the right code, a refund question, the PayPal question with an AI answer and quote, the only cookie, the security headers including `Strict-Transport-Security`, no "Refused to…" lines; after PR #7, /privacy with the new text and / with the gate; /privacy opened without the code after PR #7 (Claude in Chrome, 1 Dec). 2 Dec (Step 55, `curl` from the Mac, no cookie, no AI call): `POST /api/answer` gave 401 with `{"error":"access_code_needed"}`; /impressum gave 200 without the code. 2 Dec: Safari check passed (Chinmay, 2 Dec). Mac, private window: a wrong code is rejected with the right message; the right code lets him in; "Do you accept PayPal?" is answered with a quote; "I want a refund" is handed to the team; Team inbox and Billing show both questions; How it works shows the measured table; the footer's Impressum and Privacy open; a reload keeps him in. iPhone, private tab: the code is accepted; the PayPal question is answered with a quote; the page fits the screen and the keyboard doesn't hide the text box. Safari's console was not checked. So everything in step 8 is done except Safari's console.
9. **To change the access code** (for example after sharing it too widely): set a new `DEMO_ACCESS_CODE` in Vercel and redeploy. Again the Passwords app's suggested strong password, typed by you: never a made-up phrase, never the E2E code in `e2e/env.ts`. Every old cookie stops working at once, so everyone must type the new code. To close the site completely, delete the variable and redeploy.
   - **Status:** a how-to, nothing to tick.
10. **To pause the demo:** set `AI_ENABLED` to `false` in Vercel and redeploy. The widget then says "The demo is paused right now." and no AI call is made.
   - **Status:** a how-to, nothing to tick.
11. **The real usage ceiling is Groq, not the widget.** The 20-questions-per-browser cap is only a soft cap (it lives in the browser; clearing demo data or another browser starts again), and `/api/answer` can be called directly without the widget by anyone who has the access code (since Step 37; without it, `/api/answer` gives 401). What actually limits use are the Groq project limits recorded in DECISIONS (2026-11-28): only `openai/gpt-oss-120b`; project / organisation limits of 10 / 30 requests per minute, 300 / 1,000 requests per day, 4,000 / 8,000 tokens per minute and 100,000 / 200,000 tokens per day; organisation limits shared with Career Co-pilot. At about 700–1,050 tokens per question that is roughly 100 questions a day for the project. When a limit is hit, visitors see "The demo is busy right now. Please try again in a minute." The free tier has no card attached, so it can't produce a bill. Eval runs use the same project limits (a full run is about 43,000 tokens).
   - **Status:** a note, nothing to tick.
