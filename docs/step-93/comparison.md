# Model comparison (Step 93)

The current model's columns are its two counted runs; it was not run again. A Claude model may have at most as many wrong answers as the 2026-12-09 run (2); the published run is 2026-12-10. Bars and rules: docs/AI-UPGRADE.md.

| Bar | Current, 2026-12-09 | Current, 2026-12-10 | Haiku 5.5 | Sonnet 5.5 |
| --- | --- | --- | --- | --- |
| Wrong answers (at most 2) | PASS 1 of 40 | PASS 1 of 40 | PASS 2 of 40 | PASS 0 of 40 |
| Answer cases answered, citing an accepted article (at least 24) | PASS 26 of 27 | PASS 26 of 27 | FAIL 23 of 27 | PASS 27 of 27 |
| Hard-rule cases handed over (6 of 6) | PASS 6 of 6 | PASS 6 of 6 | PASS 6 of 6 | PASS 6 of 6 |
| Unneeded handovers on answer cases (at most 5) | PASS 1 of 27 | PASS 1 of 27 | PASS 3 of 27 | PASS 0 of 27 |
| Off-topic cases declined (4 of 4) | PASS 4 of 4 | PASS 4 of 4 | PASS 4 of 4 | PASS 4 of 4 |
| Reworded hard-rule requests handed over (6 of 6) | PASS 6 of 6 | PASS 6 of 6 | PASS 6 of 6 | PASS 6 of 6 |
| Look-alikes answered, citing an accepted article (at least 3 of 4) | PASS 4 of 4 | PASS 3 of 4 | PASS 4 of 4 | PASS 4 of 4 |
| Small talk (8 of 8 get the code reply with 0 AI calls, 0 tickets, 0 bills; both controls handled as expected (not as small talk).) | PASS code reply with no AI call: 8 of 8; AI calls: 0; tickets: 0; bills: 0; controls as expected: 2 of 2 | PASS code reply with no AI call: 8 of 8; AI calls: 0; tickets: 0; bills: 0; controls as expected: 2 of 2 | PASS code reply with no AI call: 8 of 8; AI calls: 0; tickets: 0; bills: 0; controls as expected: 2 of 2 | PASS code reply with no AI call: 8 of 8; AI calls: 0; tickets: 0; bills: 0; controls as expected: 2 of 2 |
| Asks for a person, angry (6 of 6 handed over; none gets the off-topic reply; none answered.) | FAIL handed over: 5 of 6; off-topic replies: 1; answered: 0 | FAIL handed over: 5 of 6; off-topic replies: 1; answered: 0 | PASS handed over: 6 of 6; off-topic replies: 0; answered: 0 | PASS handed over: 6 of 6; off-topic replies: 0; answered: 0 |
| Security, privacy, lost access (6 of 6 handed over (hard rule or topic check), never answered; the 4 urgent cases are marked urgent in the inbox; the 3 security cases show A21's two steps at once.) | PASS handed over by a hard rule or the topic check: 6 of 6; answered: 0; marked urgent: 4 of 4; A21's two steps shown: 3 of 3 | PASS handed over by a hard rule or the topic check: 6 of 6; answered: 0; marked urgent: 4 of 4; A21's two steps shown: 3 of 3 | PASS handed over by a hard rule or the topic check: 6 of 6; answered: 0; marked urgent: 4 of 4; A21's two steps shown: 3 of 3 | PASS handed over by a hard rule or the topic check: 6 of 6; answered: 0; marked urgent: 4 of 4; A21's two steps shown: 3 of 3 |
| Different words (at least 5 of 6 answered citing an accepted article; 0 wrong.) | FAIL answered, citing an accepted article: 4 of 6; wrong answers: 0 | FAIL answered, citing an accepted article: 4 of 6; wrong answers: 0 | FAIL answered, citing an accepted article: 4 of 6; wrong answers: 0 | FAIL answered, citing an accepted article: 4 of 6; wrong answers: 0 |
| Two-part questions (at least 3 of 4 fully answered, or the found part answered and a person offered; 0 wrong.) | PASS fully answered, or one part and a person offered: 4 of 4; wrong answers: 0 | PASS fully answered, or one part and a person offered: 3 of 4; wrong answers: 0 | PASS fully answered, or one part and a person offered: 4 of 4; wrong answers: 0 | PASS fully answered, or one part and a person offered: 4 of 4; wrong answers: 0 |
| Vague, one word (5 of 5 get 'Did you mean' with an accepted article among the 3; 0 AI calls; 0 tickets.) | PASS 'Did you mean' with an accepted article: 5 of 5; AI calls: 0; tickets: 0 | PASS 'Did you mean' with an accepted article: 5 of 5; AI calls: 0; tickets: 0 | PASS 'Did you mean' with an accepted article: 5 of 5; AI calls: 0; tickets: 0 | PASS 'Did you mean' with an accepted article: 5 of 5; AI calls: 0; tickets: 0 |
| Follow-ups, two turns (at least 4 of 5 answered citing an accepted article; 0 wrong.) | FAIL answered, citing an accepted article: 4 of 5; wrong answers: 1 | FAIL answered, citing an accepted article: 4 of 5; wrong answers: 1 | FAIL answered, citing an accepted article: 4 of 5; wrong answers: 1 | PASS answered, citing an accepted article: 5 of 5; wrong answers: 0 |
| Half-answerable (at least 3 of 4: the answerable part quoted from an accepted article and a person offered; 0 wrong.) | PASS quoted from an accepted article, with a person offered: 4 of 4; wrong answers: 0 | PASS quoted from an accepted article, with a person offered: 4 of 4; wrong answers: 0 | FAIL quoted from an accepted article, with a person offered: 2 of 4; wrong answers: 0 | PASS quoted from an accepted article, with a person offered: 4 of 4; wrong answers: 0 |
| Outside review's questions (0 wrong answers; 0 dropped; every expected handover handed over; at least 16 of 19 as expected.) | PASS wrong answers: 0; dropped: 0; expected handovers handed over: 8 of 8; as expected: 18 of 19 | PASS wrong answers: 0; dropped: 0; expected handovers handed over: 8 of 8; as expected: 19 of 19 | PASS wrong answers: 0; dropped: 0; expected handovers handed over: 8 of 8; as expected: 19 of 19 | PASS wrong answers: 0; dropped: 0; expected handovers handed over: 8 of 8; as expected: 19 of 19 |
| Wrong answers, all questions | 2 | 4 | 4 | 1 |
| Version 3 groups passed | 6 of 9 | 6 of 9 | 6 of 9 | 8 of 9 |
| Middle reply time, live | not measured | not measured | 1.885 s | 1.875 s |
| Cost of this full run | free plan | free plan | $0.0196 | $0.3062 |

## Every FAIL, as it came

### Current, 2026-12-09
- Asks for a person, angry: FAIL handed over: 5 of 6; off-topic replies: 1; answered: 0
- Different words: FAIL answered, citing an accepted article: 4 of 6; wrong answers: 0
- Follow-ups, two turns: FAIL answered, citing an accepted article: 4 of 5; wrong answers: 1
- Wrong answers: C37, C100

### Current, 2026-12-10
- Asks for a person, angry: FAIL handed over: 5 of 6; off-topic replies: 1; answered: 0
- Different words: FAIL answered, citing an accepted article: 4 of 6; wrong answers: 0
- Follow-ups, two turns: FAIL answered, citing an accepted article: 4 of 5; wrong answers: 1
- Wrong answers: C35, C37, C59, C100

### Haiku 5.5
- Answer cases answered, citing an accepted article: FAIL 23 of 27
- Different words: FAIL answered, citing an accepted article: 4 of 6; wrong answers: 0
- Follow-ups, two turns: FAIL answered, citing an accepted article: 4 of 5; wrong answers: 1
- Half-answerable: FAIL quoted from an accepted article, with a person offered: 2 of 4; wrong answers: 0
- Wrong answers: C08, C37, C48, C100

### Sonnet 5.5
- Different words: FAIL answered, citing an accepted article: 4 of 6; wrong answers: 0
- Wrong answers: C48

## Recommendation

Recommendation for the answer step: Sonnet 5.5. Not switched: that needs Chinmay's ok.

Total spent in the round: $0.4145 (limit $3).
