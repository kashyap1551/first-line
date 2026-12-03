# Security review (Step 43, 30 Nov 2026)

A read-only review of the `quality` branch after the security headers (commit `c0bd3e5`). No code was changed for this review, no AI calls were made, and no secret was printed: for secrets only "found / not found" was recorded. The checks against a running site used `next start` and `next dev` on spare ports with invented values (an invented access code, the fake key, `AI_ENABLED=false`), and each server was stopped afterwards.

## Summary

No high-severity findings. One medium finding (cost and availability abuse by someone who has the code) and four low ones. Everything else checked out. A fifth low one was added on 1 Dec (Step 51: the scan can't check for the live access code).

| Severity | What could happen | How likely for this invite-only demo | Fix options | Needs Chinmay's decision? |
|---|---|---|---|---|
| Medium | **Someone with the code scripts `/api/answer`** and uses up the Groq project's daily allowance (about 100 questions a day), so the demo says "busy" for everyone until the next day. It also uses part of the Groq organisation's daily tokens, which Career Co-pilot shares. No money can be lost: the Groq free tier has no card attached. | Low: it needs an invited person to misbehave, or the code to leak. | (1) Now, by hand: set `AI_ENABLED=false` or change the code in Vercel (minutes). (2) A rate-limit rule in Vercel's firewall for `/api/answer` (low effort, dashboard only; check what the plan allows). (3) A server-side limit per cookie or per IP, with a small store such as Upstash Redis (medium effort, about half a day; a new outside service means a privacy-page update). (4) A site-wide daily cap on AI calls in the same store (medium). | Decided 30 Nov: accepted for now. No limit, no Vercel firewall rule, no new outside service. Brakes: `AI_ENABLED=false` or a new code. Revisit if the code leaks or the demo says "busy" without reason. |
| Low | **One shared code, one shared cookie, no way to cancel one person.** A forwarded code or a copied cookie works for anyone for up to 30 days. The only way to cancel access is to change the code, which logs everyone out. | Low: the people invited are known. | (1) Keep as is and change the code if it spreads (checklist step 9). (2) Shorter cookie life, e.g. 7 days (low effort). (3) A separate code per invited person (medium effort). | Decided 30 Nov: keep the 30-day cookie. |
| Low | **No limit on wrong codes** at `/access/enter`. With a truly random code, guessing is hopeless; with a made-up phrase it is much easier. | Very low with a random code. | (1) Use a random code: 20+ random characters, or 5 random words from a word list (no code change). (2) A Vercel firewall rate-limit rule on `/access/enter` (low effort). | Decided 30 Nov: the real code is the strong password the Passwords app suggests (random, about 20 characters); never a made-up phrase, never the E2E code in `e2e/env.ts`. |
| Low | **A customer steers the AI** (prompt injection) into writing a misleading answer, as long as it cites one of the 3 given articles and copies a real sentence from it. Only the person asking sees it, in their own browser (it could still be screenshotted). | Low: only harms the asker's own view. | (1) Accept: the code already stops the worst cases (see the notes for g). (2) More checks on the answer text, e.g. a length cap or rejecting web addresses and numbers that aren't in the article (medium effort). | Decided 30 Nov: accepted (a second code check after the AI is already in the README's next steps). |
| Low | **Same-site subdomains** (only if the site moves to a subdomain of chinmaykashyap.com): any other subdomain counts as the "same site", so a page there could make a visitor's browser call `/api/answer` with their cookie (it still couldn't read the reply). On `*.vercel.app` this can't happen. | Very low: Chinmay controls his own subdomains. | (1) Keep no untrusted pages on other subdomains. (2) Cookie `SameSite=Strict` (low effort, but a visitor arriving from a link in an email would see the gate once more). | Decided 30 Nov: accepted (only Chinmay's own subdomains of chinmaykashyap.com). |
| Low (added 1 Dec) | **The scan can't check for the live access code.** By rule the live code is only in Vercel and the Passwords app, not in `.env.local`, so `npm run scan` has nothing to compare against and can't catch the real code being pasted into a file or commit. | Very low: the code is a long random password that is never pasted anywhere. | (1) Accept. If the code ever leaks: change it in Vercel and redeploy (checklist step 9). | Decided 1 Dec, accepted. |
| Info | Public build files (`/_next/static`, downloadable without the code) contain only the browser code and the approved on-screen wording. No key, no variable names, no AI instructions, no help-centre text, no eval or held-out questions. | – | – | No |
| Info | Git history (74 commits, every branch): no key-shaped text, no `.env` file ever committed. | – | – | No |
| Info | The gate: only the legal pages, the gate itself, Next.js's own files, the favicon and the five leftover `.svg` files in `public/` open without the code. Redirects after the code always stay on this site. | – | Optional tidy-up: delete the five unused `.svg` files. | Decided 30 Nov: the five files deleted (Step 44); the gate's path rule unchanged. |
| Info | Other websites can't use a visitor's cookie to call `/api/answer` (SameSite=Lax) and can't read its replies (no CORS). Framing is refused (Part A). | – | – | No |
| Info | No HTML or script injection: no `dangerouslySetInnerHTML`, `innerHTML`, `eval` or `new Function` in our code; all text is shown as plain text. The new Content Security Policy blocks injected scripts as a second line of defence. | – | – | No |
| Info | Very large requests are turned away quickly (5 MB in 7–45 ms); Vercel refuses anything over 4.5 MB before our code runs. | – | – | No |
| Info | The only server log line is `ai_call_failed` with the error type and HTTP status: never a question, an answer, a key or the code. | – | – | No |
| Info | `npm audit`: 0 known vulnerabilities (all packages, and production only). | – | – | No |
| Info | The security headers are served as intended by `next start`; `Strict-Transport-Security` is added by Vercel and must be checked after deploy (checklist step 8). | – | – | No |

## Notes, item by item

### a) Secrets in the full git history
All 74 commits on every branch (`main`, `launch`, `eval-counted`, `quality` and their copies on GitHub) were searched for five key shapes: the Groq key shape from `scripts/scan.mjs`, plus OpenAI-style keys, GitHub tokens, AWS access keys and private-key blocks. **Not found**, in any commit. No `.env` file was ever committed. (`npm run scan` only looks at commits not yet pushed; this was a one-off check of everything.)

### b) Public build files
`npm run build`, then a search of all 28 files in `.next/static` (0.9 MB). These files are served without the code, because the gate skips Next.js's own files.
- The Groq key value from `.env.local`: **not found**. The access code: not in `.env.local`, so it can't be in the build either (it is only ever read on the server).
- The names `GROQ_API_KEY`, `DEMO_ACCESS_CODE` and `AI_ENABLED`: not found.
- The AI instructions (`lib/prompt.ts`): 0 of 13 long lines found. Help-centre articles: 0 of 26 texts and 0 of 25 titles. Eval questions: 0 of 50. Held-out questions: 0 of 10. The Groq address, the hard-rule word list and the cookie's name: not found.
- What *is* public: the browser code and the approved on-screen wording of the chat, team inbox and billing pages (for example "Did this solve it?" and the hard-rule notes), plus the fonts. That's the same text any visitor sees anyway. **It doesn't matter.**

### c) The gate
- **Open without the code:** `/impressum`, `/privacy`, `/access`, `/access/enter` (the `OPEN_PATHS` list); everything under `/_next/` (Next.js's own files); `/favicon.ico`; and any `.svg` file at the top level. In `public/` those were the five leftover files from the Next.js starter (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`), harmless but unused; deleted in Step 44 (Chinmay's decision), so `public/` is now empty. Everything else, including `/api/answer`, needs the code. `/api/answer` also checks the cookie itself, so a mistake in the gate's path list can't open the AI.
- **The redirect after the code (`safeNext`):** `//evil.example`, `/\evil.example`, `https://evil.example`, and a tab or line break before a second slash all go to `/`. A tab or line break inside a path is removed by the browser's own address rules (`/de⇥mo` becomes `/demo`). `/%2F%2Fevil.example` and `/%5Cevil.example` are kept as they are, but they stay paths on this site (browsers don't decode them into another address), so they lead to a missing page, not to another website.
- **Guessing the code:** there is no limit on wrong codes. How long guessing would take (on average, half of all possible codes):

  | The code | Possible codes | At 1,000 guesses a second | At 1,000,000 a second |
  |---|---|---|---|
  | 20 random characters (a–z, A–Z, 0–9) | 7 × 10^35 | about 10^25 years | about 10^22 years |
  | 20 random lowercase letters | 2 × 10^28 | about 3 × 10^17 years | about 3 × 10^14 years |
  | 5 random words from a 7,776-word list | 3 × 10^19 | about 450 million years | about 450,000 years |
  | 4 random words from a 7,776-word list | 4 × 10^15 | about 58,000 years | about 58 years |

  A server on Vercel would answer far fewer than a million guesses a second. A made-up phrase (not random) can be much weaker than any of these, which is why the checklist should say "random". The 16-character minimum checks the length, not the randomness.
- **Cancelling access:** the cookie is the same for every visitor (a check value made from the code) and lasts 30 days. The only way to cancel it is to change the code, which logs everyone out (checklist step 9).

### d) Other websites
- **Calling `/api/answer` with a visitor's cookie:** the cookie is `SameSite=Lax`, so the browser sends it only when the visitor opens a page of the site themselves, never with a request that another website makes in the background (a `fetch` or a hidden form). Without the cookie, `/api/answer` gives 401 and makes no AI call.
- **Reading the reply:** the site sends no CORS permission, so another website's page can't read anything from it.
- **Framing:** refused by `frame-ancestors 'none'` and `X-Frame-Options: DENY` (Part A, tested in `e2e/headers.e2e.ts`).
- One caveat: "same site" means the same registrable domain. On `*.vercel.app` every project is its own site. On a custom subdomain of chinmaykashyap.com, the other subdomains would count as the same site (see the table).

### e) Cost abuse by someone with the code
- **What limits them today:** not the widget's 20-a-day count, which lives in the browser and can be reset. What limits them are the Groq project limits recorded in DECISIONS (2026-11-28): 10 requests a minute, 300 a day, 4,000 tokens a minute and 100,000 tokens a day. That's roughly 100 questions a day at about 1,000 tokens each. The organisation limits (30 requests a minute, 1,000 a day, 8,000 tokens a minute, 200,000 tokens a day) are shared with Career Co-pilot. When a limit is hit, every visitor sees "The demo is busy right now."
- **No money at risk:** the Groq free tier has no card attached, so it can't produce a bill (deploy checklist, step 11). Vercel's own plan limits on function calls also apply.
- **Emergency brakes:** `AI_ENABLED=false` or a new code in Vercel (checklist steps 9 and 10).
- **Options to limit it**, none built:
  1. A rate-limit rule in Vercel's firewall for `/api/answer`, for example a few calls a minute per IP address. Low effort (dashboard only); check which rules the plan includes.
  2. A server-side limit per cookie or per IP. Needs a small shared store, because serverless functions remember nothing between requests (for example Upstash Redis). Medium effort (about half a day with tests); a new outside service also means a privacy-page update.
  3. A site-wide daily cap on AI calls (for example 80 a day), kept in the same kind of store. Medium effort; it protects the shared Groq organisation limits.

### f) Injected HTML or scripts
- The search for `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval(` and `new Function` in `app/`, `lib/` and `proxy.ts` found nothing. The only hit is a comment in `lib/chat-store.ts` explaining why zod is told not to use `new Function` (Part A).
- **Help-centre text** is read from `content/help-center.md` at build time and put on the page as plain text (`{article.body}` in `app/demo/page.tsx`), so any `<` or `>` in it is shown as a character, never run.
- **AI answers, quotes, questions and summaries** are put on the page the same way, as plain text in React, in the chat, the inbox and the billing page.
- **Second line of defence:** since Part A, the Content Security Policy would block any injected script, because it would have no nonce.

### g) A customer steering the AI (prompt injection)
What the code checks (`lib/answer.ts`): the reply must be valid JSON in the expected shape; its language must be English; it must cite at least one article, and only from the 3 it was given; and the quote must be one or two whole sentences copied from a cited article. **The answer text itself is not checked.**

Update 3 Dec (Step 62): the answer and quote are now checked for hard-rule words (rule_in_reply); nothing else in the answer text is checked.

**What a customer could get the bot to say:** almost anything in the answer text (up to the 500-token reply limit), as long as the AI also cites one of the 3 given articles and copies a real sentence from it. For example, a made-up discount or a rude reply, under a genuine quote. The AI's instructions tell it to treat the question as data and to mark attempts to change its instructions as off-topic, but that relies on the AI cooperating.

**What the code still stops:**
- An answer with no valid citation or quote goes to a person.
- Questions on the hard-rule topics (refunds, security, lost two-factor access, privacy requests, legal complaints, asking for a person) never reach the AI at all.
- Non-English replies are handed over.
- The answer is shown as plain text, so it can't run scripts or change the page.
- The AI has no tools and can't do anything; it only writes text.
- No other visitor can see it: every conversation lives only in the asker's own browser.

The realistic harm is a screenshot of the demo bot saying something false.

### h) Very large requests
Tested on `next start` with 5 MB requests (results above):
- `/api/answer` without the cookie: 401 straight away. The cookie is checked before the body is read.
- `/api/answer` with access: 400 "Questions must be 1 to 500 characters." (the question is checked before any AI call).
- `/access/enter` with a 5 MB code: 303 to the wrong-code page, with a short address.

Nothing was logged. On Vercel, request bodies over 4.5 MB are refused before our code runs.

### i) Logs
The site's code has exactly one log line: `console.error("ai_call_failed", facts)` in `lib/answer.ts`. `facts` is only the error type and, if there is one, the HTTP status (`lib/ai-errors.ts`: `timeout`, `invalid_output` 400, `rate_limit` 429, `http_error` with a status, or `error`). It never contains a question, an answer, a key or the code. Tests pin this (`tests/answer.test.ts`, `tests/api-answer.test.ts`, and the "never logged" test in `tests/access-gate.test.tsx`). `proxy.ts` and the gate log nothing. Vercel's own request logs (addresses, IP addresses) are outside our code and are covered by the privacy page's placeholders (Step 40).

### j) npm audit
`npm audit` (all packages): 0 vulnerabilities (0 critical, 0 high, 0 moderate, 0 low, 0 info). `npm audit --omit=dev` (production only): also 0.

### k) The headers as served by `next start`
- **Pages** (`/impressum` open, `/` showing the gate, `/demo` with access) get all of these:
  - `Content-Security-Policy` with a nonce: `default-src 'self'; script-src 'self' 'nonce-…' 'strict-dynamic'; style-src 'self' 'nonce-…'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests`
  - `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`, `Cross-Origin-Opener-Policy: same-origin`, `X-Robots-Tag: noindex, nofollow`
  - `Cache-Control: private, no-cache, no-store`
  - no `X-Powered-By`
- **The 401 from `/api/answer` and the static files:** the fixed headers but no policy. That's fine, because these aren't pages.
- **`Strict-Transport-Security`** is absent locally. Vercel adds it on the live site; check it after deploy (checklist step 8).

### Other things noticed
- **The invented E2E code** in `e2e/env.ts` is public in the repo on purpose. Never use it as the real code.
- **The real code is probably only in Vercel:** `npm run scan` can only check for the access code if it is also in `.env.local`, which it isn't on this Mac. So the scan can't catch the real code being pasted into a file. (Now a low finding in the table, decided 1 Dec: accepted.)
- **GitHub visibility not checked:** whether the GitHub repository is public wasn't checked (no GitHub tool on this Mac, and no outside requests were made). If it is public, the AI instructions, the help centre and the eval questions are public there anyway; the held-out questions are not in the repo.
- **A proxy-bypass bug class:** older Next.js versions had a bug that let a crafted request skip the proxy (middleware). This project's version, 16.4.6, is newer than that fix, and `/api/answer` checks the cookie itself anyway.
- **Shared browsers:** the conversation is kept in the visitor's own browser (localStorage). Anyone using the same browser profile can see it. The privacy page already says this, and "Clear demo data" deletes it.
