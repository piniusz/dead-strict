# Dead Strict · Classic 2.0 technical audit

**Review only. Leave main and production untouched.** The implementation is [fe742ea](https://github.com/piniusz/dead-strict/commit/fe742ea680f3e801732614e21c8a121550255b5e) on [feat/classic-2](https://github.com/piniusz/dead-strict/tree/feat/classic-2). [Compare with 06cac10](https://github.com/piniusz/dead-strict/compare/06cac105fb870b8fb46eedae789433304f5707d3...fe742ea680f3e801732614e21c8a121550255b5e) to isolate this round. Comparing with main also includes the earlier General, accessories and Classic 2.0 work.

**Please return a verdict per area, the smallest reproduction for each failure, expected and actual saved values, and the first affected week.** Use fictional plans and isolated storage. The [programming brief](https://github.com/piniusz/dead-strict/blob/feat/classic-2/docs/classic2-programming-audit.md) contains the expected cycle and coaching assumptions.

## Retest the findings from 06cac10 first

All three findings reproduced before the fixes. Please check the saved result, reload, and compare the next prescription. The Adaptive change is on this branch only. The published revision still has F1.

### F1 · Reopening the cycle after a break

Use 90 kg bodyweight, three days, weighted chin-ups and weighted dips, 1 kg increments. Start the heavy tests at +30 × 6 and +25 × 6. Gain one rep at weeks 4 and 8. Close week 16 with **Keep current test**. Reopen separate copies 19, 20, 21 and 22 days after closing, without logging any new visits. All numbers are added kg in chin / dip order.

| Engine and delay | Heavy 3 × 3 | Volume 3 × 6 |
| --- | --- | --- |
| Adaptive, preview through day 20 | +32 / +27 | +21 / +17 |
| Adaptive, days 21 and 22 | +30 / +25 | +21 / +17 |
| Classic 2.0, preview through day 20 | +33 / +28 | +22 / +14 |
| Classic 2.0, days 21 and 22 | +30 / +25 | +22 / +14 |

`adaptiveWeighted` now uses the lower of the test-based starting weight and the previous adjusted working weight after the break. Once a slot has new work, its own history applies. `tests/adaptive-continuity.mjs` also covers 88 and 92 kg weigh-ins and station limits. Try a skipped volume day and a late first visit. The parity comparison uses standard weekly forecasts. This specific post-break outcome intentionally changes.

### F2 · Changing vest mode during a deep-box trial

Use the 2 / 8 / 5 wall and box fixture below. Set a 2.5 kg first wearable weight, 1 kg step and 4 kg limit. Week 7 completes 4/4/3 at BW. Log week 9 as prescribed. Week 10 should show two sets of four at +2.5 kg, then three at BW. In **Plan → Box loads**, turn off between-set changes. In a separate copy select fixed vest. Each should restore 4/4/3 at BW immediately and after reload.

`classic2Box` selects the latest recovered full visit at the available load, within the current retest ceiling. `tests/ui/classic2-setup.cjs` exercises both controls. `tests/classic2-retests.mjs` separates the earned total from a higher mixed total, and checks a weaker test.

### F3 · A harder floor rep in a mixed prescription

In week 7 change only the first target from 11 cm to 0 in Quick log. Finish 1/2/2/1 with the final three sets at 12 cm. The saved first row must read Floor and the others Raised target. Expect Progress and a clear comparison for progression. The trial remains prescribed at 11 cm. After the week 8 gain, week 9 opens with two singles at 11 cm and two doubles at 12 cm.

`classic2MeasuredRows` checks each row's direction and difficulty individually. The exact model check still excludes a departure from the prescription. `tests/classic2.mjs` also rejects incorrect directions, a 13 cm back-off and mismatched hand marks.

### Optional Friday safety check

Stop Friday technique singles for pain at 3 or 4 out of 10. Preserve the saved report. The optional singles stay off the next preview until a later regular wall session has a clean recovery check. A light visit or an unanswered check cannot restore them. The test covers both scores in `tests/classic2.mjs`. Check stronger symptom and pause rules separately.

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
git diff --stat 06cac10..fe742ea -- web tests
npm ci --prefix tests/ui --ignore-scripts
npm run build
npm run validate
node tests/adaptive-continuity.mjs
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
| Training guide commands | 53/53 passed, including all 18 cases in the three-cycle test |
| UI interaction suites | 32/32 passed individually from the UI runner list, including setup, calibration and per-set logging |
| Classic comparison | 723 plans, 11,568 weekly prescriptions matched 17a384f |
| Adaptive comparison | 284 plans, 4,544 weekly prescriptions matched 93d7de5 |
| Classic 2.0 schedule sweep | 820 combinations exercised at weeks 1, 4, 12 and 15 |
| Long runs | 18 selected pairings × 48 weeks with flat retests and reloaded reviews, plus the improving three-cycle wall example |

The sweep samples four weeks of each pairing. The long runs cover every specific goal level and General across selected pairings. UI checks use an automated DOM environment. A physical Android PWA, actual vest handling and athlete outcomes remain unverified.
