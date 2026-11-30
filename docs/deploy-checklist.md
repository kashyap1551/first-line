# Deploy checklist (internal, for Chinmay)

Not for the public site. Follow the steps in order. Anything marked **check in the Vercel dashboard** can't be verified from this repo.

## Before going live

Tick every box before the site goes public.

- [ ] Q7 decided (see DECISIONS 2026-11-30); Impressum and privacy page filled in and approved by Chinmay. Wording draft: [docs/legal/privacy-draft.md](legal/privacy-draft.md).
- [x] Footer label on every page: "FirstLine is a portfolio project by Chinmay Ramesh Kashyap. Tallyfox is an invented company. Nothing on this site is for sale." (approved by Chinmay on 30 Nov; built in fix c, pinned in tests/site-pages.test.tsx.)
- [ ] Vercel logs: what Vercel logs on its own for each request (for example IP address, browser details, page address, time) and how long it keeps them, including the `ai_call_failed` line. Check in the Vercel dashboard.
- [ ] Server region: which country or region the server code runs in. Check in the Vercel dashboard.
- [ ] Web Analytics, Speed Insights and the toolbar are off for production, and Vercel adds no cookies of its own. Check in the Vercel dashboard.
- [ ] Fonts not loaded from Google: on the live site, the browser's developer tools (Network tab) show no request to `fonts.googleapis.com` or `fonts.gstatic.com`.
- [ ] What Groq keeps with Zero Data Retention on (usage counts, request details, abuse-monitoring records) and for how long, and where Groq processes requests. Check in the Groq console and Groq's data policy.
- [ ] Data processing agreements: whether Vercel and Groq act as processors under one on our plans.

## Steps

1. **Launch check first.** Run `npm run check:launch`. It must pass. It fails while /impressum or /privacy is still a placeholder (PRD Q7) or README.md still starts with "DRAFT:". Don't go on until it passes.
2. **Main must hold the code.** Vercel deploys the production branch, `main`. `main` is at `c799cb3` (PR #3, `demo-widget`, merged 29 Nov), so the demo widget, team pages, eval runner and /how-it-works are already on `main`. On 30 Nov, `eval-counted` had 6 commits that are not on `main` yet (`git log --oneline main..eval-counted` shows the current list): the `heldout` eval label (`fd18397`, the only code change; eval only, not used by the site), the counted run 1 report and worksheet, and docs. Merge `eval-counted` into `main` with a pull request, only after your "go", before deploying.
3. **Run the checks on `main`:** `npm test`, `npm run lint`, `npx tsc --noEmit` and `npm run build` must pass.
4. **Create the Vercel project** from the GitHub repo `first-line`, framework Next.js, production branch `main`. Check in the Vercel dashboard: the detected framework, the build command (`npm run build`) and the Node.js version.
5. **Environment variables** (Vercel project settings → Environment Variables):
   - `GROQ_API_KEY`: type it into Vercel yourself. Never paste it into a chat, a file or a commit. Use a key from the Groq "first-line" project.
   - `AI_ENABLED` = `true`. Only the exact text `true` switches the AI on; anything else pauses the demo.
   - Check in the Vercel dashboard which environments get them (Production, Preview). Preview deployments with the key set would also make real AI calls.
   - Redeploy after adding or changing a variable; a running deployment doesn't pick up changes.
6. **Deployment Protection OFF for production, but only after step 1 passes** (SPEC: the public must be able to open the site without a login). Check in the Vercel dashboard where this setting is and that it applies to production only.
7. **Optional: custom subdomain** of chinmaykashyap.com (for example `firstline.chinmaykashyap.com`). Check in the Vercel dashboard (Domains) for the exact DNS record to add at your domain provider.
8. **After the deploy**, in a private browser window:
   - Open the live URL: it must open with no login.
   - Ask one question in /demo (one real AI call, about 1,000 tokens), e.g. "Can I pay for Tallyfox with PayPal?". Check the answer, the quote and the Yes/No buttons.
   - Open /how-it-works: the "How it's measured" table shows the published report.
   - Check the footer on a few pages: "FirstLine is a portfolio project by Chinmay Ramesh Kashyap. Tallyfox is an invented company. Nothing on this site is for sale. Not affiliated with FIRST LINE (firstline.cc). Impressum · Privacy", and Impressum and Privacy open the real pages (not "This page is being prepared.").
   - Glance at /team and /team/billing.
9. **To pause the demo:** set `AI_ENABLED` to `false` in Vercel and redeploy. The widget then says "The demo is paused right now." and no AI call is made.
10. **The real usage ceiling is Groq, not the widget.** The 20-questions-per-browser cap is only a soft cap (it lives in the browser; clearing demo data or another browser starts again), and `/api/answer` can be called directly without the widget. What actually limits use are the Groq project limits recorded in DECISIONS (2026-11-28): only `openai/gpt-oss-120b`; project / organisation limits of 10 / 30 requests per minute, 300 / 1,000 requests per day, 4,000 / 8,000 tokens per minute and 100,000 / 200,000 tokens per day; organisation limits shared with Career Co-pilot. At about 700–1,050 tokens per question that is roughly 100 questions a day for the project. When a limit is hit, visitors see "The demo is busy right now. Please try again in a minute." The free tier has no card attached, so it can't produce a bill. Eval runs use the same project limits (a full run is about 43,000 tokens).
