# Dead Strict · Classic 2.0 technical audit

**Review only. Leave main and production untouched.** The implementation is [06cac10](https://github.com/piniusz/dead-strict/commit/06cac105fb870b8fb46eedae789433304f5707d3) on [feat/classic-2](https://github.com/piniusz/dead-strict/tree/feat/classic-2). [Compare with 5a8657e](https://github.com/piniusz/dead-strict/compare/5a8657e9818fc13bd088c6a3d73d7181485ed967...06cac105fb870b8fb46eedae789433304f5707d3) to isolate this round. Comparing with main also includes the earlier General, accessories and Classic 2.0 work.

**Please return a verdict per area, the smallest reproduction for each failure, expected and actual saved values, and the first affected week.** Use fictional plans and isolated storage. The [programming brief](https://github.com/piniusz/dead-strict/blob/feat/classic-2/docs/classic2-programming-audit.md) contains the expected cycle and coaching assumptions.

## Where to start

| Concern | Main files | Invariant worth attacking |
| --- | --- | --- |
| Weekly prescription | `web/classic2.js`, `web/classic2-progression.js`, `web/adaptive.js` | Read only prior eligible work. A mixed visit proves its assigned rows. A reduced visit cannot replace the working target. |
| Evidence and grades | `web/engine.js`, `web/integrations.js` | Compare actual reps, depth, weight, setup and system mass to each original row. A lighter back-off can be correct. |
| Tracker | `web/track.js`, `web/quick-log.js`, `web/session-ui.js`, `web/measures.js` | Paired logging, edits, calibration, undo, draft reload and manual entry retain row order and values. |
| Skills | `web/classic2-skills.js`, `web/adaptive.js` | Compare the intended support or shape of each row. Reject missing assistance, a broken line or an incomplete transition. |
| Settings and displays | `web/app.js`, `web/coach.js`, `web/pathways.js`, `web/sync.js`, `web/workouts.js`, `web/studio.js`, `web/review.js` | The same targets appear in Train, Plan, review, print and export. The vest grid and limits apply when the plan is reopened. |
| Offline startup | `web/index.html`, `web/sw.js` | Both load the new progression module. Existing plans retain their original engine and saved prescriptions. |

## High-value checks

1. **Start from the 2 / 8 / 5 fixture.** Choose Classic 2.0, three days, wall partials, General pulling, Arms and Shoulders, 90 kg, 1 kg increments and a 15 kg vest limit. Record two wall reps at a 12 cm head target and bodyweight box tests of eight at a 12 cm deficit and five at 22 cm. Log as prescribed at the displayed reserve, confirm recovery on a later morning and improve each test by one rep in weeks 4, 8 and 16. Use the same setup. Reload at every review.
2. **Check a real mixed visit.** Week 7 wall reps should be `[1,2,2,1]`, target heights `[11,12,12,12]`. The wall model uses signed difficulty `-11`. Tracker values are positive centimetres. The week 8 test stays at 12 cm. Week 9 opens at `[11,11,12,12]` with `[1,1,2,2]`. Make the second set 13 cm in week 7. That easier row must block credit. Also try a floor-level top set with a raised back-off.
3. **Check grading before and after reload.** A plain isolated miss on the first Explore set with the assigned back-offs completed should hold and return to proven work. Repeat with missed back-offs, form break, pain and a worse morning. Safety and ordinary miss handling must still apply. During Establish, accept a first-set adjustment and verify that untouched harder rows can change while already easier back-offs and logged rows stay intact. Undo and repeat in a superset.
4. **Try the vest edge cases.** Set minimum 2.5 kg, step 1 kg and limit 4 kg. Bodyweight, 2.5 and 3.5 are selectable. Reject 1, 3 and 4 kg. Turn off between-set changes during a pending vest trial, then switch to fixed vest or lower the limit. The stale split must disappear. A fresh deep-box maximum of two at bodyweight should remove an unsupported added load.
5. **Challenge the RIR correction.** On the same 2 / 8 / 5 plan, keep first-set reps plus reported RIR at 4 / 10 / 7. Retest flat. Expect 1 rep of correction after week 4, 2 after week 8 and 2 at rollover if the discrepancy persists. Inspect `model.bias`, `model.rirConfidence`, `calibration.bias` and `classic2Carry.reliability`. Raw log values stay intact. A later accurate test can clear the discount. Check unknown RIR, missing recovery, a changed setup, a submaximal test, an old date and a form flag. None should create a new correction.
6. **Cross-check slot identity.** Friday technique singles appear ahead of the deep box in the tracker but use a separate appended auxiliary ID. Verify existing log IDs, a partially saved Friday, a changed exercise order and an old branch plan. Primer sets must stay out of working-dose history, learning and the week 12 decline count. Symptom reports must still reach recovery handling.
7. **Exercise both directions.** Use a three-day weighted dip plus chin plan with 1 kg steps. The test fixture starts from +25 × 6 and +30 × 6. With improving retests the week 7 heavy trials are +28 and +33 with earlier loads for the two back-offs. Both directions may earn one new trial. Reload, log the later day first and confirm that a second trial in the same direction cannot appear.
8. **Challenge rollover.** End with a partly completed ramp, a weaker test, an unanswered check, a changed weigh-in or a break of at least 21 days. Distinguish the hardest completed row from the load or height proven for all sets. Compare closing preview, saved week 1 and reopened week 1. Check that the week 4 recovery path still works for a weighted slot skipped in week 5.

## Reproduce the automated checks

Use Node 24 and a trusted local checkout with the UI dependencies installed. These commands exercise the implementation locally.

```bash
git diff --stat 5a8657e..06cac10
npm ci --prefix tests/ui
npm run build
npm run validate
node tests/classic2.mjs
node tests/classic2-retests.mjs
node tests/classic2-weighted.mjs
node tests/classic2-skills.mjs
node tests/classic2-cycles.mjs
node tests/classic-parity.mjs
node tests/adaptive-parity.mjs
npm run test:ui
```

The parity scripts read commits 17a384f and 93d7de5 using Git. The full command list is in `COACHING.md`. To run its 53 Node commands under Bash, use the following loop in the repo root.

```bash
while read -r -a command; do
  "${command[@]}" || exit 1
done < <(grep '^node ' COACHING.md)
```

## Verification record

| Check | Result on Node 24.22.3 |
| --- | --- |
| Build, artifact validation, strict review | Passed, 17/17 strict checks |
| Training guide commands | 53/53 passed, including the 18-case cycles test split across three workers |
| UI interaction suites | 32/32 passed, including setup, calibration and per-set logging |
| Classic comparison | 723 plans, 11,568 weekly prescriptions matched 17a384f |
| Adaptive comparison | 284 plans, 4,544 weekly prescriptions matched 93d7de5 |
| Classic 2.0 schedule sweep | 820 combinations exercised at weeks 1, 4, 12 and 15 |
| Long runs | 18 selected pairings × 48 weeks with flat retests and reloaded reviews, plus the improving three-cycle wall example |

The sweep samples four weeks of each pairing. The long runs cover every specific goal level and General across selected pairings. UI checks use an automated DOM environment. A physical Android PWA, actual vest handling and athlete outcomes remain unverified.
