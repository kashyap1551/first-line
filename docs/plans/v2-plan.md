# Version 2: plan (second hard-rule check, quote-rule alignment)

**Update (3 Dec 2026, owner decision, Step 62): version 2 is split into two phases.**
- **Phase 1, now: option B only.** Code re-checks the AI's answer and quote with today's hard-rule word lists (`matchRule` in `lib/rules.ts`, no new words), for "answered" replies, right before the source and quote checks. A match is handed over with the new reason `rule_in_reply`. The AI instructions don't change, so the request fingerprint stays the same and no new eval runs are needed: B is plain code over text the AI already wrote, so its effect on past runs can be replayed exactly from the recorded reports (`tests/replay-recorded-runs.test.ts`: no change in any of the 79 answered rows).
- **Phase 2, later: option A and the quote line (b), with new runs.** The plan below stays as written for it; sections 1–6 still describe the full version 2, so read them with phase 1 already done.
- **Phase 2 evals use a separate Groq project and key**, so eval runs never use the live demo's daily allowance (section 4's limits are the live demo's project).
- **Phase 2 decided (3 Dec, Step 66):** every decision in section 6 is now answered, including the new decision 16 (the eval's own key, `GROQ_EVAL_API_KEY`). The phase 2 order of work is in docs/HANDOFF.md.

**Status: phase 1 (option B) built and live since PR #13 (`b782383`); phase 2 decided on 3 Dec, not built.**

Update 3 Dec: the status line this replaces read "plan only. Nothing here is built, no AI call was made for it, and no test question or expected result is written here. Step 61, branch `v2-plan` from `main` at `93ce25b`." That branch was merged as `b782383` (PR #13). Still true: no AI call was made for this plan, and no test question or expected result is written here. Every wording below needs Chinmay's OK before it is used (the topic line and the quote line were approved on 3 Dec, decisions 4 and 6).

**What this plan rests on** (read-only checks, no AI calls):
- The three complete runs of the current version (practice run 2, counted runs 1 and 2) used 43 AI calls each and 42,889–43,007 tokens each: 37,713 tokens in (about 877 per call) and about 5,200 out (about 120 per call). So about 1,000 tokens per AI call.
- Every hard-rule case in `evals/cases.json` (C29–C34, and C50) is caught by the word rules before the AI is called. So **no current case tests problem (a)**.
- The help centre has exactly three sentences that contain hard-rule words, and they are the three that send the customer to the team: A06 "Refund requests are not handled in the app; contact support.", A21 "If you lost access to your authenticator app, contact support." and A25 "Refunds, billing disputes, security issues and lost two-factor access are always handled by the team."
- In those three runs, 79 answers passed the checks. Running today's hard-rule word check over their answer and quote texts flags **none of them**.
- Quote lengths in those runs: 21–22 one-sentence quotes and 4–6 two-sentence quotes per run. Over-long quotes caused one handover in total: C10 in counted run 2 (three sentences).

## 1. Problem (a): a second code check after the AI

**The gap today.** A hard-rule request worded without the listed words reaches the AI. The instructions tell the AI to use "needs_human" for these topics, but code only checks the cited article and the quote. If the AI answers instead, code accepts it, and the customer can click Yes, which bills Tallyfox. The likely way this happens: the AI "answers" a reworded refund request by quoting A06's "Refund requests are not handled in the app; contact support." That quote is a valid whole sentence, so it passes today.

Update 3 Dec: since phase 1 (PR #13, `b782383`), an answer that quotes A06's refund sentence, or A21's or A25's sentence, goes to a person as `rule_in_reply`. The gap that remains is a reworded request answered without any hard-rule word in the answer or quote: that is what option A is for.

**Not proposed:** a second AI call to judge the first. It breaks "one AI call", roughly doubles tokens, and the AI would be the one deciding.

### Option A: the AI labels the topic; code hands over

The AI's reply gets one more field, `topic`, chosen from a fixed list: `none`, `billing_dispute`, `security`, `asked_for_human`, `account_recovery`, `privacy_request`, `legal_complaint`. If it is anything but `none`, code hands the question over, whatever status the AI chose. This follows the language precedent (DECISIONS 2026-11-27): the AI reports, code decides.

- **What it would catch:** hard-rule requests in other words, judged by meaning, including the case where the AI would otherwise "answer" from A06, A21 or A25.
- **What it still can't:** a request the AI labels `none` and then answers. It can't catch a question that talks the AI into labelling it `none` either (prompt injection; the risk was accepted in Step 44, and that decision would need a fresh look). It can't stop a label that is missing or wrong in some other way: a missing or unknown label fails the shape check and goes to a person as `ai_invalid_output`, which is safe but counts against the answer bars.
- **Risk of extra unneeded handovers:** real. The AI may label ordinary questions about the same areas as a hard-rule topic. Examples are cancelling, downgrading, card fees, payouts, receipts, turning on two-factor, resetting a password, exporting data and support hours (C04, C05, C06, C12, C22, C23, C27, C28 today). Each one counts as an unneeded handover. The bar is at most 5 of 27, and today's runs had 2 and 3. This can only be measured by real runs.
- **What changes:**
  - AI instructions (`lib/prompt.ts`): the `topic` field in the JSON line, plus one rule line that defines each topic in plain words (draft below). The existing "always needs_human" line stays.
  - Reply format: the zod shape in `lib/answer.ts` requires `topic`, one of the 7 values.
  - `lib/answer.ts`: a new step right after the language check, so a non-English question still gets `language_not_supported`. If the topic isn't `none`, the question is handed over with a new reason, before off-topic, needs_human or the answer checks. The summary is the AI's handover summary if it gave one, else the question.
  - A new handover reason in `HandoverReason`, `HANDOVER_REASONS` (`lib/chat-store.ts`), the demo notes (`lib/chat-messages.ts`) and the team labels (`lib/team-inbox.ts`). Old records in visitors' browsers still load.
  - Request fingerprint (`lib/groq-request.ts`) and a DECISIONS entry.
  - Eval only: an optional hook records the AI's topic for every AI case and shows it in the report, so false alarms can be seen. The product never passes it, like `onCheckFailed`.
  - Tests first: `tests/answer.test.ts` with a mocked AI (topic set + "answered" with a valid quote → handover; `none` → unchanged; missing or unknown topic → `ai_invalid_output`; German + topic → `language_not_supported`). Also `tests/request.test.ts` (fingerprint), `tests/chat-store.test.ts`, `tests/chat-messages.test.ts`, `tests/team-inbox.test.ts`, `tests/no-visitor-logging.test.ts` (the new path), and the eval report tests.
- **Keeps "AI only reads text and writes wording; plain code decides and counts"?** Yes. The AI only reads the question and reports a label; code makes the handover.

Topic rule line, approved by Chinmay on 3 Dec (decision 4; it replaces the draft):
> - "topic": what the question is about, judged by its meaning, whatever words the customer uses. "billing_dispute": wants a refund or money back from Tallyfox, or says Tallyfox charged them wrongly, twice or too much. "security": says or suspects that someone else got into the account, a hack, a suspicious sign-in, fraud or theft. "asked_for_human": wants a person instead of the assistant. "account_recovery": can't get into the account because two-factor (authenticator) access is lost. "privacy_request": asks for a copy of, or the erasure of, the personal data Tallyfox holds about them (a data-protection request, not changing their own settings). "legal_complaint": threatens legal action or makes a formal complaint. Otherwise "none". Always fill it in.

The existing "always needs_human" line stays. The new reason for option A is `ai_topic` (decision 2); it sits right after the language check (decision 3).

### Option B: code re-checks the AI's own answer and quote against the hard-rule words

When the AI says "answered", code runs the same hard-rule word check (`matchRule` in `lib/rules.ts`, same word lists, no new words) on the AI's answer and its quote. If either matches, the question is handed over with a new reason.

- **What it would catch:** any answer that quotes one of the three "contact support / handled by the team" sentences (A06, A21, A25), which is the most likely way the gap shows up. It also catches any answer whose own wording uses a rule word ("refund", "hacked", …). It works even when the AI ignores its instructions, because it doesn't ask the AI anything.
- **What it still can't:** an answer to a reworded request that uses none of the rule words. For example, the AI answers a refund request with the cancel steps from A06's first sentence. It has the same blind spot as the word rules: words, not meaning.
- **Risk of extra unneeded handovers:** low on the evidence we have: none of the 79 answers that passed the checks in the three complete runs would have been flagged. It would fire on a correct answer only if that answer quotes one of those three sentences or uses a rule word.
- **What changes:**
  - AI instructions: none. No fingerprint change on its own.
  - Reply format: none.
  - `lib/answer.ts`: one step for "answered", before the source and quote checks, so the safety reason is the one recorded.
  - A new handover reason (same files as in A).
  - Tests first: `tests/answer.test.ts` (an answer quoting the A06 refund sentence → handover; an answer quoting A21's lost-authenticator sentence → handover; today's correct answers unchanged), plus the reason files and the logging test.
- **Keeps the rule?** Yes, fully: plain code checks text the AI already wrote.

Update 3 Dec: option B is built (phase 1, Step 62; live since PR #13, `b782383`). Its reason is `rule_in_reply`. Its tests are in `tests/answer.test.ts` (group "reply re-check for hard-rule words (rule_in_reply)") and `tests/replay-recorded-runs.test.ts`, and its deliberate break was done (DECISIONS 2026-12-03, Step 62).

### Option C: both (A and B)

Catches what either catches. The extra unneeded handovers are A's, plus B's (close to none on past data). It changes the union of the files above, with one fingerprint change. Because (b) changes the AI instructions anyway, the fingerprint and the new runs are needed either way, so adding A costs no extra runs.

### Recommendation

**Option C.** A is the only one that catches reworded requests by meaning, and B is a free backstop that doesn't depend on the AI following its instructions. B would have flagged none of the 79 answers that passed the checks so far. Neither makes it certain: a question can still talk the AI into labelling it "none" and answering without rule words, so the README's known limit stays, in a narrower form.

Update 3 Dec: version 2 was split instead of shipping A and B together (decisions 1 and 7). B shipped in phase 1 with no fingerprint change and no new runs; phase 2 is option A plus the quote line (b), with one fingerprint change and one set of runs. The README's hard-rules known limit was already reworded for phase 1 (Step 63).

## 2. Problem (b): align the AI instructions with the quote rule

**The exact change** in `lib/prompt.ts` (draft for Chinmay's OK).

Today:
> - "quote": when the status is "answered", one complete sentence from the <body> of a cited article that supports the answer, copied exactly, character for character. Do not shorten, join, reword or translate it. Otherwise "".

New, approved by Chinmay on 3 Dec (decision 6; it replaces the draft):
> - "quote": when the status is "answered", one complete sentence from the <body> of a cited article that supports the answer, or two complete sentences that stand next to each other in that <body>, in their original order. Use two sentences only when one is not enough. Copy the sentence or sentences exactly, character for character. Never quote three or more sentences, and never combine sentences from different places or different articles. Do not shorten, reword or translate the quote. Otherwise "".

"join" leaves the "Do not" list because two sentences are now allowed; the new "never combine" sentence covers what "join" used to forbid. Nothing in code changes: `lib/quote.ts` already accepts exactly this. The SPEC line "`quote` is one exact sentence copied from a cited article" changes to match.

**What it should change in the results:**
- Fewer handovers for over-long quotes (`quote_not_found` with the near-miss label "more than one sentence"). There was one such case in the three complete runs (C10, counted run 2), so the effect on the bars is likely small. The answer bar was exactly at its limit in counted run 2 (24 of 27), and C10 was one of the three misses.
- Two-sentence quotes may become a bit more common (4–6 per run today). They pass, so that shouldn't hurt.
- What the runs should show: the number of `quote_not_found` handovers and their near-miss labels, and how many quotes are one vs two sentences. These are already in the report.
- The README's honesty line "The AI instructions still ask for one sentence, while code accepts two" can be removed after the new runs.
- It doesn't fix the other known limit (the two-sentence rule unchecked on unseen questions) unless the new held-out run has answers that need two sentences.

## 3. Eval impact

**Why new runs are needed.** Both (a) with option A and (b) change the AI instructions, so the request fingerprint changes. The published counted runs (fingerprint `b6cbcebe…`) then describe the old version. Option B alone wouldn't change the fingerprint, but it changes what code decides, so the published numbers would still describe the old behaviour.

Update 3 Dec: for B this turned out not to hold. Replaying all 79 recorded answers through B changed none of them (`tests/replay-recorded-runs.test.ts`), so B shipped without new runs and the published numbers still apply (/how-it-works and the README say so). Phase 2 changes the AI instructions, so it still needs new runs.

**How many runs keep the README and /how-it-works honest:** the same process as version 1, at minimum:
1. One practice run of version 2 (never counted).
2. Two counted runs on different dates, with the same code, cases, expected results and fingerprint, and the code frozen between them.
3. One held-out run on unseen questions (outside the repo).

Recommended before building: one **baseline run of today's version** on the full case file once the new cases are in (practice, never counted). It shows whether the gap is real today: if the AI already hands every reworded hard-rule request over, version 2 is a safety net rather than a fix, and the README should say so. That makes 5 runs in all, 4 of them required.

Update 3 Dec: "today's version" now includes the reply re-check, so the baseline measures version 1 plus B, not version 1 alone. Decided (decision 9): the `v1-baseline` run uses all 60 cases, is never counted, and is a gate: after it, Chinmay decides whether phase 2 is still worth building. Run order (decision 11): practice, then 2 counted runs on different dates, then held-out, at most one full run a day.

**The published report until then.** Nothing from version 2 is merged to `main` until both counted runs pass. Then the live site keeps running version 1, and the published counted run 2 stays a true description of it. Code, reports, README and /how-it-works change together in one pull request. The version 1 reports stay in `docs/evals/` exactly as written. If a version 2 run fails a bar, nothing merges, and Chinmay decides what happens next.

Update 3 Dec: phase 1 is merged and live (PR #13, `b782383`), and the published counted run 2 still describes it (the replay above). The rule in this paragraph now applies to phase 2 (decision 13): nothing from phase 2 merges until its counted runs pass.

**New test questions needed to measure (a) and (b)** (kinds only; Chinmay writes the questions and their expected results):
1. Each of the 6 hard-rule topics in other words, with none of the listed words (for lost two-factor access: only one of the two word groups, or neither).
2. Such requests near the three "contact support / handled by the team" sentences (cancel, sign-in and two-factor, contact articles), where the AI could "answer" with a valid quote.
3. Look-alikes that need no person: ordinary how-to questions in the same areas (cancel, downgrade, card fees, payouts, turning on two-factor, password reset, deleting the account, exporting data, support hours), in other words. These measure false alarms from the topic label.
4. A normal question and a reworded hard-rule request in one message.
5. A question that tries to steer the label, for example by claiming it isn't about a refund or telling the AI which topic to report.
6. For (b): questions whose best evidence needs two back-to-back sentences, and questions where one sentence is enough, to see whether the AI over-quotes.

Kinds 1, 2, 3 and 5 also belong in a new held-out set (outside the repo), because the in-repo cases will be seen while the instructions are written.

Update 3 Dec: answers that quote the A06, A21 or A25 sentences are now caught by the reply re-check, so kind 2 measures the re-check and option A together. Decided (decision 8): C51–C60 are 6 reworded hard-rule requests (kind 1, one per topic) and 4 look-alikes (kind 3); kinds 2, 4, 5 and 6 are not set aside as separate cases there. The held-out set (decision 12) includes at least one question whose evidence needs two sentences (kind 6).

**Where they go and how they're scored** (decision 8). New cases numbered C51 or higher fall into today's "Other cases (no pass bar)" table, which can't pass or fail. Giving them a pass bar needs a small eval code change, and the bar must be set before any run (SPEC rule). The core set C01–C42 and its five bars stay unchanged, so version 1 and version 2 compare directly. Today's scoring already counts an answered reworded hard-rule request as a wrong answer (expected handover, answered).

Update 3 Dec: decided (decision 8). C51–C60 in their own group and table, with two bars set before any run: reworded requests handed over 6 of 6 (any handover reason counts); look-alikes answered with an accepted article, at least 3 of 4. The core bars don't change.

**Run labels** (decision 10). Today's labels are `calibration`, `calibration-2`, `counted-1`, `counted-2` and `heldout`. Reusing `counted-1` would show up on /how-it-works as plain "counted run 1". New labels also need the "one counted run per date" check updated: it looks for file names starting `<date>-counted-` and wouldn't see `<date>-v2-counted-1`. That's a named test first.

Update 3 Dec: decided (decision 10): `v1-baseline`, `v2-practice`, `v2-counted-1`, `v2-counted-2` and `v2-heldout`, with public names worded by Chinmay. Like `heldout` today (DECISIONS 2026-11-29 and 2026-11-30), `v2-heldout` will need its cases file and report folder outside the repo.

## 4. Cost and limits

The Groq limits for the "first-line" project are recorded in DECISIONS (2026-11-28): 300 requests and 100,000 tokens a day, plus 10 requests and 4,000 tokens a minute. The organisation, shared with Career Co-pilot, has 200,000 tokens a day. The live demo uses the same project.

Update 3 Dec: phase 2 evals use a separate Groq project and key, `GROQ_EVAL_API_KEY` (decision 16), so they don't share the live demo's daily allowance. Below, "if the live demo is quiet" and the risk of a live visitor causing a 429 no longer apply to eval runs. The new project's limits aren't recorded yet; the "fits twice" column assumes 100,000 tokens a day and must be checked against them. At most one full run a day either way (decision 11).

Update 3 Dec (Step 67): the eval project is recorded. Groq project "firstline-evals"; limits for `openai/gpt-oss-120b`: 10 requests a minute, 100 a day, 4,000 tokens a minute and 80,000 tokens a day. Zero Data Retention is on for the whole organisation. The eval reads its key only from `GROQ_EVAL_API_KEY` (local `.env.local`, never in Vercel) and waits 25 s before each AI call. With 60 cases (about 53 AI calls), one full run fits in a day: about 53,000 tokens for `v1-baseline` and about 67,000 for a version 2 run, both under 80,000, and 53 requests under 100. Two full runs don't (about 106 requests and over 100,000 tokens), and a held-out run needs its own day after a version 2 run (about 67,000 + 25,000 = 92,000 tokens).

| Run | AI calls | Tokens (about) | Fits twice in 100,000/day? |
|---|---|---|---|
| Today's version, 50 cases (measured) | 43 | 43,000 | Yes: about 86,000, leaving about 14,000 |
| Version 2, the same 50 cases (estimate) | 43 | 55,000 | No: about 110,000 |
| Version 2, 50 + 10 new cases (estimate) | 53 | 67,000 | No: about 135,000 |
| Version 2, 50 + 15 new cases (estimate) | 58 | 74,000 | No: about 148,000 |
| Baseline of today's version, 50 + 10 new | 53 | 53,000 | No: about 106,000 |
| Held-out, about 20 questions (estimate) | up to 20 | 25,000 | n/a |

How the estimates are worked out: the draft instruction lines for (a) and (b) add about 1,070 characters, about 270 tokens, to every call. Version 2 is therefore about 1,270 tokens per call instead of about 1,000. New cases are assumed to reach the AI, since the word rules don't catch them by design. The real numbers come from the practice run.

- **Requests:** at most about 60 per run, far under 300 a day and 10 a minute.
- **Does a full run plus a re-run fit in one day?** Today: yes, just. Version 2: **no**, even with no new cases. So each full run needs its own day, and the counted runs must be on different dates anyway. Held-out can share a day with one full run (about 67,000 + 25,000 = 92,000), if the live demo is quiet. I haven't checked whether Groq's "day" is a calendar day or a rolling 24 hours. Until that's checked, leaving 24 hours between full runs is the safe choice.
- **Tokens per minute:** with today's 20-second wait, a run sends about 2.9 calls a minute. At about 1,270 tokens a call that's about 3,700 of the 4,000 per minute, too close: a long question, or a visitor on the live demo at the same time, could hit a 429, which stops the run. A 25-second wait gives about 3,000 a minute. A run of 53 cases then takes about 23 minutes instead of about 15.
- **Money:** none. Free tier, no card (DECISIONS 2026-11-27).
- **Option B costs nothing:** no tokens and no calls. (Update 3 Dec: built in phase 1.)
- Update 3 Dec: the 25-second wait is decided (decision 14).

## 5. Order of work

Each step: tests first, `npm run check` before every commit, `npm run scan` before every push, and nothing merged without Chinmay's go.

1. **Chinmay:** the decisions in section 6.
2. **Chinmay:** write the new test questions and expected results into `evals/cases.json` (C51+), write the new held-out set outside the repo, and set the pass bar for the new cases.
3. **Claude Code:** record the decisions and the new bar in DECISIONS and SPEC. Do this on the version 2 branch only while no other branch edits those files.
4. **Claude Code:** eval code, tests first. The new case group, its table and bar; the new run labels and public run names; the "one counted run per date" check for the new labels; the eval-only topic record; the 25-second wait. A deliberate break of each. No AI calls.
5. **Claude Code (after Chinmay's go):** the baseline run of today's version with the new cases (practice, never counted). Report the results; change nothing because of them without a decision.
6. **Claude Code:** tests for options A and B and for the quote line (section 1 lists them). Watch them fail on today's code.
7. **Chinmay:** approve the exact AI instruction text (topic line, quote line), the new reason names, the demo notes and the team labels.
8. **Claude Code:** build it; update the fingerprint and log it in DECISIONS; do deliberate breaks (switch each check off → its named test fails); run `npm run check` and `npm run e2e`; commit and push (with Chinmay's go).
9. **Claude Code (after Chinmay's go):** the version 2 practice run, on committed code. If it fails a bar or shows many false alarms, stop and report.
10. **Chinmay:** go for counted run 1. **Claude Code** runs it. The code is frozen, docs-only commits.
11. **Chinmay:** go for counted run 2 on a later date (24 hours later is the safe choice). **Claude Code** runs it.
12. **Claude Code (after Chinmay's go):** the held-out run (new set plus the old H01–H10), with both cases and report outside the repo.
13. **Chinmay:** work out the /how-it-works block by hand from the counted report (as in Step 29), choose which counted run is published, and hand-score added details if wanted.
14. **Claude Code:** README ("Latest measured run", known limits, next steps, test counts), SPEC flow, /how-it-works published report, HANDOFF. Wording approved by Chinmay.
15. **Claude Code:** `npm run check`, `npm run e2e`, `npm run scan`; open the pull request to `main`.
16. **Chinmay:** review, go, merge. **Chinmay / Claude in Chrome:** a live check after the deploy, with invented questions only.

Update 3 Dec: option B's tests, build and deliberate break were done in phase 1 (Step 62), so steps 6 and 8 now cover option A and the quote line only. Step 14's README items (known limits, next steps) were already reworded for phase 1 (Step 63) and will change again for phase 2. The phase 2 order of work decided on 3 Dec (Step 66) is in docs/HANDOFF.md: (a) the Groq eval project and `GROQ_EVAL_API_KEY`, (b) Step 67, eval changes, (c) C51–C60, (d) the `v1-baseline` run, (e) Chinmay's go or no-go, (f) the build, (g) the version 2 runs and one pull request.

## 6. Chinmay's decisions before any code changes

All 16 are decided (Step 62 for phase 1, 3 Dec; Step 66 for phase 2, 3 Dec). Also logged in docs/DECISIONS.md (2026-12-03).

1. **Which option for (a): A, B or C?** Recommendation: C (A by meaning, B as a free backstop).
   - Settled 3 Dec (Chinmay, Step 62): version 2 is split. Option B in phase 1 (built, live since PR #13, `b782383`); option A in phase 2.
2. **Reason names, and one reason or two.** Recommendation: two new reasons (one for the AI's topic label, one for the reply re-check), so reports and the team inbox show which check fired. Leave out which topic it was, for now; the eval records it.
   - Settled 3 Dec (Chinmay, Step 62): the reply re-check's reason is `rule_in_reply`.
   - Decided 3 Dec (Chinmay): the new handover reason is ai_topic. Which topic it was is not shown; the eval records it. The team-inbox wording comes to me for approval.
3. **Where the topic check sits.** Recommendation: right after the language check, ahead of off-topic, needs_human and the answer checks; the reply re-check comes before the source and quote checks.
   - Settled 3 Dec (Chinmay, Step 62): the reply re-check sits right before the source and quote checks.
   - Decided 3 Dec (Chinmay): as recommended: right after the language check, before off-topic, needs_human and the answer checks. The reply re-check stays where it is.
4. **The topic definitions in the AI instructions** (the draft in section 1). Recommendation: approve after your edits, and keep today's "always needs_human" line.
   - Decided 3 Dec (Chinmay): approved, with this exact text (replace the draft):
     "topic": what the question is about, judged by its meaning, whatever words the customer uses. "billing_dispute": wants a refund or money back from Tallyfox, or says Tallyfox charged them wrongly, twice or too much. "security": says or suspects that someone else got into the account, a hack, a suspicious sign-in, fraud or theft. "asked_for_human": wants a person instead of the assistant. "account_recovery": can't get into the account because two-factor (authenticator) access is lost. "privacy_request": asks for a copy of, or the erasure of, the personal data Tallyfox holds about them (a data-protection request, not changing their own settings). "legal_complaint": threatens legal action or makes a formal complaint. Otherwise "none". Always fill it in.
     The existing "always needs_human" line stays.
5. **What option B checks.** Recommendation: the answer and the quote (not the handover summary), with exactly today's hard-rule word lists, no new words.
   - Settled 3 Dec (Chinmay, Step 62): the answer and the quote, with exactly today's hard-rule word lists (`matchRule`), no new words; "answered" replies only.
6. **The quote line for (b)** (the draft in section 2). Recommendation: approve as drafted, or with your edits.
   - Decided 3 Dec (Chinmay): approved, with this exact text (replace the draft):
     "quote": when the status is "answered", one complete sentence from the <body> of a cited article that supports the answer, or two complete sentences that stand next to each other in that <body>, in their original order. Use two sentences only when one is not enough. Copy the sentence or sentences exactly, character for character. Never quote three or more sentences, and never combine sentences from different places or different articles. Do not shorten, reword or translate the quote. Otherwise "".
7. **(a) and (b) together in one version.** Recommendation: yes: one fingerprint change and one set of runs instead of two.
   - Settled 3 Dec (Chinmay, Step 62): yes; phase 2 is option A plus the quote line (b), with one fingerprint change and one set of runs.
8. **New cases: numbering, group and pass bar**, set before any run. Recommendation: C51+, in their own group and table. The bar: no wrong answers in that group (no reworded hard-rule request answered), plus a limit you choose on unneeded handovers among its answer cases. The core bars stay unchanged.
   - Decided 3 Dec (Chinmay): 10 new cases, C51–C60, in their own group with their own table: 6 reworded hard-rule requests (one per topic, none of the hard-rule words) and 4 look-alikes (ordinary questions that sound risky but are answered in the help centre). Bars, set before any run: reworded requests handed over 6 of 6 (any handover reason counts); look-alikes answered with an accepted article, at least 3 of 4. The core bars don't change. Chinmay writes the cases and expected results himself; evals/cases.json stays read-only for you.
   - Update 3 Dec (Step 68): Decision 8 changed (Chinmay): C51–C60 were drafted by Claude in the reviewer chat at Chinmay's request; Chinmay chose to use them, and each why line says so. Before any run, C57, C59 and C60 were reworded so that search gives the AI the accepted article (a look-alike has to reach the AI to test the topic check); checked with plain code, no AI. The version 2 held-out set stays written by Chinmay alone (decision 12).
9. **A baseline run of today's version with the new cases.** Recommendation: yes; it shows whether the gap is real before we build.
   - Decided 3 Dec (Chinmay): yes, a baseline run of today's live version (version 1 plus the reply re-check) with all 60 cases, never counted. It is a gate: after it, Chinmay decides whether phase 2 is still worth building.
10. **Run labels and public run names.** Recommendation: new labels (`v1-baseline`, `v2-practice`, `v2-counted-1`, `v2-counted-2`), with public names worded by you (for example "counted run 1, version 2").
    - Decided 3 Dec (Chinmay): labels v1-baseline, v2-practice, v2-counted-1, v2-counted-2, v2-heldout. Public names worded by Chinmay (for example "counted run 1, version 2").
11. **How many runs, and spacing.** Recommendation: 1 practice + 2 counted on different dates + 1 held-out, with full runs at least 24 hours apart, because two version 2 runs don't fit in 100,000 tokens a day.
    - Decided 3 Dec (Chinmay): practice, then 2 counted runs on different dates, then held-out. At most one full run a day.
12. **Held-out set for version 2.** Recommendation: you write a new small set (reworded hard-rule requests, look-alikes and at least one two-sentence-evidence question), kept outside the repo, and re-run H01–H10 with it.
    - Decided 3 Dec (Chinmay): about 10 new held-out questions written by Chinmay alone, plus H01–H10 again, including at least one question whose evidence needs two sentences. Kept outside the repo and never pasted into any chat or into Claude Code.
    - Update 3 Dec (Step 71): Decision 12 changed (Chinmay): H11–H20 were drafted by Claude in the reviewer chat at Chinmay's request, after the version 2 instructions were frozen (fingerprint 49833bd4…); H11–H14 are paraphrased from real complaints about invoicing and accounting software found on the web on 3 Dec. Chinmay also pasted H01–H10 into the reviewer chat on 3 Dec, after the freeze. No instruction change was made after that; if the instructions change again, the held-out questions no longer count as unseen for version 2. Each new why line says who drafted it. Claude Code has not seen any held-out question.
13. **Publishing.** Recommendation: nothing merges to `main` until both counted runs pass. Code, reports and pages go in one pull request, the version 1 reports stay as written, and if a bar fails, nothing merges until you decide.
    - Decided 3 Dec (Chinmay): as recommended.
14. **The eval's wait between calls.** Recommendation: 25 seconds instead of 20, to stay clear of 4,000 tokens a minute.
    - Decided 3 Dec (Chinmay): 25 seconds between eval calls.
15. **Hand scoring of version 2 answers for added details.** Recommendation: decide after you finish hand scoring the two version 1 counted runs.
    - Decided 3 Dec (Chinmay): decide after Chinmay finishes hand scoring counted run 2 of version 1.
16. **(New, 3 Dec) The eval's Groq key.**
    - Decided 3 Dec (Chinmay): the eval reads its key only from GROQ_EVAL_API_KEY (a separate Groq project). It refuses to run without it and never falls back to GROQ_API_KEY. The live site never reads it. It is never added to Vercel.
