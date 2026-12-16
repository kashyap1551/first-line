# Good morning, Chinmay

Nothing merged, nothing spent.

## Done
- **98** Walked the site as a support lead, fixed the top 5 problems (own branch).
- **99** The 24-hour Fin fact is back, with its source.
- **100** One command runs your held-out test.
- **101** AI cost: half a cent a question, about 2 cents per confirmed resolution (an estimate). Fin charges $0.99.
- **102** Every number in the README and PRD is right. One was wrong in your case study; fixed on your Mac.
- **103** User test kit, only on your Mac: `private/user-test/`
- **104** Flaky tests fixed. Everything passes three times in a row. Every page passes the accessibility scan on phone and desktop.

## Failed or not done
- I can't open pull requests from this Mac. The link below is filled in.
- The held-out test hasn't run. It needs your questions.
- I didn't open your held-out folder or `.env.local` myself, but the usual checks do: the secret scan reads both, the build loads `.env.local`. Nothing was printed.

## For you, in order
1. [Open the pull request](https://github.com/kashyap1551/first-line/compare/main...overnight-1216?quick_pull=1&title=Overnight%2016%20Dec%3A%20Steps%2099%20to%20104&body=One%20commit%20per%20step.%20Each%20step%20has%20its%20plan%2C%20pass%20bars%20and%20report%20in%20docs%2F.%0A%0A-%20%2A%2AStep%2099%2A%2A%20The%2024-hour%20%22assumed%20resolution%22%20fact%20is%20back%20in%20README%20and%20PRD%2C%20with%20its%20source.%20%28docs%2Fruns%2Fstep-99-report.md%29%0A-%20%2A%2AStep%20100%2A%2A%20%60npm%20run%20heldout%60%3A%20the%20held-out%20test%20run%20in%20one%20command.%20Prints%20totals%20only%2C%20has%20a%20cost%20cap.%20%28docs%2Fovernight%2Fstep-100.md%29%0A-%20%2A%2AStep%20101%2A%2A%20%60npm%20run%20cost-model%60%3A%20AI%20cost%20per%20question%2C%20per%20confirmed%20resolution%20and%20per%201%2C000%20conversations%2C%20next%20to%20Fin%27s%20%240.99.%20%28docs%2Fovernight%2Fstep-101.md%29%0A-%20%2A%2AStep%20102%2A%2A%20Every%20number%20in%20README%20and%20PRD%20traced%20to%20its%20source.%20None%20needed%20changing%3B%2023%20new%20tests%20pin%20them.%20%28docs%2Fovernight%2Fstep-102.md%29%0A-%20%2A%2AStep%20103%2A%2A%20User%20test%20kit%20for%205%20support%20leads.%20Plan%20and%20report%20only%3B%20the%20kit%20itself%20stays%20on%20the%20owner%27s%20Mac.%20%28docs%2Fovernight%2Fstep-103.md%29%0A-%20%2A%2AStep%20104%2A%2A%20Three%20flaky%20tests%20fixed%20at%20their%20causes%3B%20axe%20scan%20of%20every%20page%20at%20phone%20and%20desktop.%20%28docs%2Fovernight%2Fstep-104.md%29%0A%0A2%2C217%20unit%20tests%2C%20lint%2C%20type%20check%2C%20build%20and%20350%20browser%20tests%20pass%2C%20three%20times%20in%20a%20row.%20No%20AI%20calls%2C%20nothing%20spent.%20No%20change%20to%20how%20the%20live%20site%20behaves.%0A%0ANot%20included%3A%20Step%2098%20%28branch%20step-98-walk%29%2C%20which%20has%20a%20draft%20sentence%20waiting%20for%20approval.%0A%0A%F0%9F%A4%96%20Generated%20with%20%5BClaude%20Code%5D%28https%3A%2F%2Fclaude.com%2Fclaude-code%29%0A), click **Create pull request**, merge. Your live site won't change.
2. Step 98: read [one draft sentence](https://github.com/kashyap1551/first-line/blob/step-98-walk/lib/site-copy.ts#L85), then tell Claude "approved" or what to change. **Don't merge it before that, or the word DRAFT appears on your live site.** Merging it second shows a conflict in two notes files; Claude can fix that. I tested both together: all pass.
3. Write `~/firstline-heldout/heldout-v3.json`. Run `npm run heldout` (free), then `npm run heldout -- --go` (about $0.50).
4. If your case study is online, change "23-request" to "10-question".
5. Send `private/user-test/1-recruiting-message.md`.

Optional: [six outdated sentences to approve](overnight/step-102.md).
