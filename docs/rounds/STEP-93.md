New round: STEP-93 "AI upgrade". Chinmay's instruction, given by pasting this. First save this whole message as docs/rounds/STEP-93.md, then work.

SHARED RULES
- Read CLAUDE.md and obey it. Never open or print .env* files or any key. Pushing the branch: allowed by this prompt. Merging: not allowed.
- Before writing AI code, read the current Claude API docs at platform.claude.com (TypeScript SDK @anthropic-ai/sdk, model IDs, effort, structured outputs/tool use, prompt caching, Message Batches). Don't rely on memory.
- Models: claude-haiku-5-5 (tagging, checks, extraction) and claude-sonnet-5-5 (reasoning, drafting). All model choices in one config file, one entry per AI step.
- Provider: add Anthropic next to the current provider. A setting AI_PROVIDER picks it; the default stays the current provider until Chinmay switches it. Key: ANTHROPIC_API_KEY, server-only; if missing, Anthropic steps fail closed with a clear message.
- Cost safety: max_tokens on every call; every prompt under 100,000 tokens; retry 429/529 with backoff, at most 2 calls at once; a daily call cap; one log line per AI call (step, prompt version, model, input/output tokens, US$ cost from a price table in code: Haiku $0.10/$0.50, Sonnet $2/$10 per million tokens, latency).
- Product rules: AI reads and writes, code decides and counts; every claim carries a quote that code verifies; input gate before spending tokens; calm output; a "this is wrong" button whose note is saved; honest descoping recorded in DECISIONS.
- Phase A (now): no paid AI calls. Build with demo data, mock AI in tests, no network in tests, check/e2e/check:launch/scan green. Write the PR/FAQ paragraph, pass bars and cut order in docs BEFORE any real run. Commit with Chinmay's noreply address, push, write docs/runs/step-93-report.md with the exact Phase B plan and estimated cost.
- Phase B: only after Chinmay types "go STEP-93-B" here. Real runs below, Message Batches API where results can wait. Stop before spend passes $3. Report exact cost. Don't change the production model or AI_PROVIDER default without his ok.

THIS ROUND (branch ai-upgrade from latest origin/main)
1. Anthropic provider as above for FirstLine's answer step.
2. Insights dashboard (team side, new page /insights): funnel (asked → answered → customer confirmed Yes → handed over → unverified), top topics, handover reasons over time. Topic: Haiku picks ONE label from a fixed list built from the help-centre categories; code counts. Demo data from the existing eval conversations.
3. Knowledge-gap finder: code groups handed-over questions where search found no fitting article; Sonnet drafts a help article for a group, quoting those customer questions word for word and citing existing articles for any fact. Shown as "Draft, needs approval"; nothing is published automatically.
4. Pass bars (write before Phase B): topic labels agree with Chinmay's hand labels on ≥ 90% of 40 conversations (he labels them; give him a sheet to fill); article drafts: 0 facts not found in existing articles or customer quotes (narrow grader + Chinmay reads 5).
Cut order: over-time chart → gap finder → dashboard. Never cut: the answer rules, hard rules, billing on confirmed Yes.
Phase B: (a) blind comparison on the existing 125 counted questions: current model vs Haiku 5.5 vs Sonnet 5.5, same bars as version 3, all FAIL groups reported as they come; (b) topic-label check; (c) 5 gap-article drafts. Recommend a model per step; the held-out run stays for later.
