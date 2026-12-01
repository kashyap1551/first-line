# Step 40 worksheet: the 5 privacy placeholders

For Chinmay (1 Dec 2026, Step 48). Not legal advice.

**Step 40 is done (1 Dec).** The final text of each placeholder, in Chinmay's wording, is in the "Done 1 Dec:" line under it, and is on the page (`PRIVACY` in `lib/site-copy.ts`, pinned in `tests/site-pages.test.tsx`). The ready sentences below are kept as a record of the draft options; their "(to confirm: …)" blanks were never filled, because Chinmay wrote the final wording himself.

How to use it: for each placeholder, check the facts where it says, then pick (or adapt) one of the ready sentences, delete every "(to confirm)" once the fact is checked, and give the final wording to Claude in Step 40. The ready sentences use only what [privacy-facts.md](privacy-facts.md) and [../deploy-checklist.md](../deploy-checklist.md) already say. They must not contain "[" or "]", or `npm run check:launch` keeps failing.

The dashboards change over time, so where the exact clicks aren't known for sure, this sheet says "check in the dashboard" and names what to look for.

---

## 1. What Groq keeps with Zero Data Retention on

**Placeholder now** (end of the "Groq, for the AI answer" bullet under "Where it goes"):
> [What Groq keeps even with Zero Data Retention on: from Groq settings]

Found 1 Dec (live check 18, checked by Claude in Chrome, read-only): Groq console, Settings → Data Controls (an organisation setting, so it covers every project): "Inference APIs ZDR" Enabled; "Global ZDR" Disabled; Batch and Fine-tuning storage On (FirstLine uses neither). Groq's page "Your Data in GroqCloud" (https://console.groq.com/docs/your-data): usage metadata is always kept and never contains inputs or outputs; with ZDR on, inputs and outputs are not kept for reliability and abuse monitoring (otherwise up to 30 days); any kept data is in Google Cloud in the US.

**Done 1 Dec:** the old sentence "Zero Data Retention is turned on for this project at Groq." and the placeholder are replaced by: "Zero Data Retention is switched on for our AI requests, so Groq doesn't keep your question or the answer. Groq still keeps usage records (how much the service was used), which never contain your question or the answer." The bullet still ends with "Groq may process requests outside the EU, and any data it keeps is stored in the US."

**Where to find the answer:**
1. Check in the Groq console: the `first-line` project's settings, the data controls / Zero Data Retention setting. Confirm it is still on (Chinmay's record: turned on 27 Nov 2026).
2. Groq's own documents: its privacy policy and its page about data retention for GroqCloud. Look for what is kept even with Zero Data Retention on (usage counts, request details, abuse-monitoring records) and for how long.
3. Also note where Groq processes requests (the checklist box "Before going live"). Recorded so far: no country is guaranteed on our plan; any kept data is stored in the US.

**Ready sentences (pick what matches):**
- A, if Groq keeps only usage counts: "Groq still keeps usage records for the project, such as the number of requests and tokens, but not your question (to confirm), for (to confirm: how long)."
- B, if Groq may also keep request details or abuse-monitoring records: "Even with Zero Data Retention on, Groq may keep some request details for abuse monitoring (to confirm: which), for (to confirm: how long)."
- C, if Groq keeps nothing beyond what A says: delete the placeholder and keep A as the only sentence.

---

## 2. Cookies from the host

**Placeholder now** (end of the "One cookie only" bullet under "What we don't do"):
> [Confirm in Vercel settings that the host adds no cookies of its own]

Found 1 Dec: confirmed by Chinmay. The only cookie on the live site is `firstline_access`, the site's own. Vercel adds none.

**Done 1 Dec:** placeholder deleted. The bullet already says "One cookie only".

**Where to find the answer:**
1. Check in the Vercel dashboard that the toolbar, Web Analytics and Speed Insights are off for production (the checklist box "Web Analytics, Speed Insights and the toolbar are off for production, and Vercel adds no cookies of its own").
2. Then check on the live site itself, after entering the code, in a private window:
   - Chrome: View → Developer → Developer Tools → Application tab → Storage → Cookies → the site's address.
   - Safari: Develop → Show Web Inspector → Storage tab → Cookies (the Develop menu needs Safari → Settings → Advanced → "Show features for web developers").
   - Expected: only `firstline_access`.

**Ready sentences:**
- A, if only `firstline_access` is there: delete the placeholder. The bullet already says "One cookie only", which is then confirmed.
- B, if another cookie shows up: don't write a sentence for it. Turn off what sets it, or ask Claude to describe it in Step 40: whether a second cookie needs consent is a legal judgement, not something this sheet can write.

---

## 3. Web Analytics and Speed Insights

**Placeholder now** (end of the "No analytics or tracking" bullet under "What we don't do"):
> [Confirm in Vercel settings that Web Analytics and Speed Insights are off]

Found 1 Dec: "Not Enabled" in the Vercel dashboard (confirmed by Chinmay). Network check confirmed by Chinmay on 1 Dec: no requests to other sites, and none to /_vercel/ (where Vercel's analytics scripts would load).

**Done 1 Dec:** placeholder deleted. The bullet already says "No analytics or tracking. The pages load no outside scripts."

**Where to find the answer:**
1. Check in the Vercel dashboard: the project's Analytics and Speed Insights pages. Both must be off for production (deploy checklist, "Before going live").
2. Then on the live site: Developer Tools → Network tab, reload a page. No request should go to another site (the policy blocks outside scripts anyway), and none should look like an analytics or speed report (to confirm what Vercel's requests look like, if they appear).

**Ready sentences:**
- A, if both are off: delete the placeholder. The bullet already says "No analytics or tracking. The pages load no outside scripts."
- B, if either is on: turn it off (the checklist says both must be off for production), then use A. Don't describe it on the page instead.

---

## 4. Logs kept by the host

**Placeholder now** (the whole text of the section "Logs kept by the host"):
> [from Vercel settings]

Found 1 Dec: Vercel Hobby keeps runtime logs for 1 hour (from Vercel's docs; confirmed by live check 17b: in Vercel Logs on Hobby the longest time range is "Last hour"; 12 hours and 1 day need Pro, longer needs Observability Plus; the log list shows page addresses and a Vercel system line, no visitor text). Observability data for 12 hours is from Vercel's docs only, not checked, and not on the page.

Fields (live check 17, confirmed by Chinmay on 1 Dec): a Vercel log entry for `POST /api/answer` shows host, request ID, status, duration, user agent, function, time to first byte, start type, peak memory, and region (Frankfurt, fra1). It does not show the question, the answer or an IP address. The question text is not in the host's log, and our code keeps that true: `tests/no-visitor-logging.test.ts` fails if any path logs what a visitor types (Step 51).

**Note for the wording:** the host necessarily processes the visitor's IP address to deliver the page, so the privacy page must not claim the IP is never recorded. The panel not showing an IP doesn't prove Vercel never records one.

**Done 1 Dec:** "Vercel, our host, logs each request: the time, the page address, the result, and browser details (which browser and operating system). On our plan, these logs are kept for 1 hour. Your question and the answer are not in them. Like any web host, Vercel uses your IP address to send you the pages. When the AI can't be reached, our server adds one line to the same logs with only the type of error and its status code, never your question or the answer." The "What we don't do" bullet is shortened to "Our code never logs your question.", so the error-log sentence isn't said twice (Chinmay's decision).

**Where to find the answer:**
1. Check in the Vercel dashboard: the project's logs (runtime logs), and what each request's log entry shows (for example IP address, browser details, page address, time).
2. Vercel's documents for our plan: how long those logs are kept.
3. Where the one log line of our own code, `ai_call_failed` (only the error type and status code), ends up and for how long. It goes to the server's error output, which on Vercel ends up in Vercel's logs (privacy-facts.md).

**Ready sentences:**
- A: "Vercel, our host, logs each request on its own, for example the IP address, browser details, the page address and the time (to confirm which), and keeps these logs for (to confirm: how long on our plan)."
- B, add after A: "When the AI can't be reached, our server logs one line with only the type of error and its status code, never your question or the answer. It is kept in the same logs (to confirm)."
- C, if Vercel logs less than A says: shorten A to exactly what the dashboard shows. Don't list anything that isn't there.

---

## 5. Sending data outside the EU

**Placeholder now** (the whole text of the section "Sending data outside the EU"):
> [legal basis for transfers to the US by Vercel and Groq: from their terms, Step 39]

Found 1 Dec: Vercel says it is certified under the EU-US Data Privacy Framework and relies on the EU standard contractual clauses and the UK Addendum (https://vercel.com/kb/guide/is-vercel-certified-under-dpf). Groq's DPA, part of its Services Agreement since 15 Oct 2025, includes the EU standard contractual clauses; Groq's page "Your Data in GroqCloud" (https://console.groq.com/docs/your-data) says customers can rely on standard contractual clauses for transfers. The server code runs in `fra1` (Frankfurt), set in the Vercel dashboard.

**Done 1 Dec:** "The server code that answers your question runs in Frankfurt, Germany. Vercel is a US company and may still handle data in the US; for this it relies on the EU-US Data Privacy Framework and the EU's standard contractual clauses. Groq may handle your question outside the EU, including in the US; for this it relies on the EU's standard contractual clauses." Whether these mechanisms are enough is a legal judgement the page doesn't make; it only states what Vercel and Groq name.

**Where to find the answer:**
1. Vercel's and Groq's terms, privacy policies and data processing agreements (DPA): which transfer mechanism each one names for data going to the US, for example the EU-US Data Privacy Framework or standard contractual clauses (deploy checklist, "Before going live").
2. The Vercel server region (checklist box "Server region"; check in the Vercel dashboard). It decides whether the question itself leaves the EU on Vercel's side too, not just at Groq.
3. Whether Vercel and Groq act as processors under a DPA on our plans (checklist box "Data processing agreements"). This is a contract question.

**Ready sentences (only the facts; fill in what their terms say):**
- A: "Vercel and Groq may handle data in the US. For this, Vercel relies on (to confirm: the mechanism named in Vercel's terms) and Groq on (to confirm: the mechanism named in Groq's terms)."
- B, if both name the same one: "Vercel and Groq may handle data in the US. Both rely on (to confirm: the mechanism) for this."

**Needs a legal judgement, so not written here:** whether the mechanism they name is enough for this site, whether a DPA must be in place on our plans, and what the page must say if one of them names no mechanism. Decide these yourself (or with someone qualified) before writing the final sentence.

---

## After the five

- `npm run check:launch` must then find no "[" in the privacy text, and Step 40 also removes the LEGAL_PLACEHOLDER marker from `app/privacy/page.tsx`.
- Step 40 also updates the pinned text in `tests/site-pages.test.tsx` and needs Chinmay's final read of the whole page.
- Done 1 Dec (Step 40): no "[" left, the marker removed, `npm run check:launch` passes, the pinned text updated (plus a test that no "[" is left and one that runs the real `npm run check:launch`). Still to come: Chinmay's final read of the whole page, before the `go-live` → `main` pull request.
