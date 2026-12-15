Round STEP-94 "Answer on Claude Sonnet 5.5". Chinmay decided on 15 Dec: switch answering to Claude Sonnet 5.5 now (it met his rule in STEP-93-B). New branch step-94-sonnet from ai-upgrade. Save this round as docs/rounds/STEP-94.md first.
1. Make Sonnet 5.5 the answering model behind one setting, so it can be switched back to today's model in one change. Keep today's model as the fallback if Anthropic does not answer.
2. Update the privacy page in the same branch: it must name Anthropic as the AI provider for answers, with facts checked today on Anthropic's own docs (where data is processed, how long it is kept, whether it is used for training). Mark the new sentences DRAFT. The site must not go live on Sonnet with the old privacy text.
3. A spend guard: a daily limit of AI questions in code, and a note of what 100 and 1,000 questions cost.
4. Tests for all of it; npm run check and npm run e2e green. No real AI call in tests.
5. Write the exact steps Chinmay must do himself on Vercel (which setting, which key name; he types the key, never you) in the report.
Do not open .env files or ~/firstline-heldout. Commit and push after each step. Then report and stop.
