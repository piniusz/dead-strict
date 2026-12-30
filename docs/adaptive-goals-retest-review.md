# Dead Strict · Weekly weigh-ins and recovery after a weak closing test

**Review only.** Check [`feat/adaptive-goals`](https://github.com/piniusz/dead-strict/tree/feat/adaptive-goals). Please report separate verdicts for weekly weigh-ins, the closing preview and the week 5 return. Leave main and production untouched.

- [Weekly weigh-ins and Classic step-ups · f06388e](https://github.com/piniusz/dead-strict/commit/f06388ee92ec7d48bd9d2a8a809dc2605aabe8e6)
- [Closing preview and week 5 recovery · 473ab65](https://github.com/piniusz/dead-strict/commit/473ab65bbdf23d82149a53609c21a5fa5b84141c)
- [Implementation changes since 497461c](https://github.com/piniusz/dead-strict/compare/497461c3747974b9abc56c3e139eb5e5c05dd252...473ab65bbdf23d82149a53609c21a5fa5b84141c)
- [Training guide](../COACHING.md#starting-the-next-adaptive-cycle) · [Earlier E1, E2, D and B1 cases](../docs/adaptive-goals-carry-review.md)

## Fixture

Use an isolated plan with fictional data. Choose Adaptive, three days, wall HSPU partials, weighted chin-up, Arms + Shoulders, 90 kg bodyweight, 5 wall reps at 12 cm, an 11 cm box deficit, 6 chins at +30 kg, 2.5 kg increments and a 220 kg combined pulling limit. Complete prescribed sets and confirm normal next-morning recovery. Retest at the same benchmark in weeks 4 and 8. Use a fresh copy for each variation. Weights below are added kg, heavy day first.

## 1 · Weekly weigh-ins

[Session comparisons](../web/engine.js#L2756) · [Classic effort check](../web/engine.js#L825) · [Adaptive regressions](../tests/adaptive-misses.mjs#L98) · [Classic regressions](../tests/step-up.mjs#L6)

1. Repeat weekly weights of 90.0, 90.4 and 89.7 kg. Separately try losing 0.3 kg each week and gaining 0.25 kg each week, recording the weekly average to the form’s nearest 0.1 kg. Expect **+32.5 / +22.5 in week 9** and **+35 / +25 in week 14** for all three series.
2. On the week 5 heavy day at +30, rate set one 0 RIR and miss two reps on each remaining set. Weigh 90.4 kg in week 6 and 89.7 kg in week 7. Complete the two lighter 2×2 visits at +20. Report stable 1/10 discomfort at the same elbow, with normal morning checks. Expect **3×3 at +27.5 in week 9**. Repeat using 3 RIR instead of discomfort.
3. In Classic with a weighted pull-up, complete two matched +25 sessions at 4 RIR, seven days apart, weighing 90.0 then 90.3 kg. Expect the **+27.5 step-up** with automatic effort adjustments both enabled and disabled.
4. Switch from belt to vest or change one set’s bodyweight away from its own prescription. Both must block the step-up. Changing weekly weight alone leaves otherwise valid sessions comparable. Each set still needs a correct total load.

## 2a · Closing preview

[Review form](../web/coach.js#L254) · [Real form and reload tests](../tests/ui/adaptive-cycle.cjs#L194)

Keep bodyweight at 90 kg. Confirm week 14 reached +35 / +25. Log **+30 × 2** in week 16 with **Form break**, then open Cycle review. Leave the flag checked. The verdict remains **Hold** and the card shows the impact on the next cycle before submission.

| Day | Last working load → Week 1 | Drop |
| --- | --- | --- |
| Heavy | +35 kg → +20 kg | 15 kg |
| Volume | +25 kg → +12.5 kg | 12.5 kg |

Select **Keep current test** under **Next step**. Both rows should immediately show unchanged loads. Switch back to the fresh test, confirm after recovery, save and reopen. Check that week 1 matches the lower preview and the wall target stays at 10 cm. Repeat with an unflagged two-rep result. As a separate check, keep the old test and change closing bodyweight to 91.5 kg. Expect +32.5 / +22.5.

## 2b · Restore a proven load once

[Saved benchmark](../web/adaptive.js#L648) · [Return logic](../web/adaptive.js#L425) · [Engine replay](../tests/adaptive-continuity.mjs#L194) · [Week 5 form](../tests/ui/adaptive-cycle.cjs#L256)

Start from each lower opening above. Train the first block with normal recovery. In the next week 4 review, try one row at a time and verify week 5 before saving and after reopening.

| Week 4 result or condition | Week 5 heavy / volume |
| --- | --- |
| Clean +30 × 6 at 90 kg | +35 / +25 |
| Clean +30 × 5 or × 8 | +35 / +25 |
| Clean +30 × 6 at 93 kg | +32.5 / +22.5 |
| Clean +30 × 6 at 85 kg | +35 / +25 |
| +30 × 2 or × 4 at 90 kg | +20 / +12.5 |
| Form break, slowing, missing test, unanswered check or five-week break | +20 / +12.5 |
| Clean +30 × 6 at 90 kg, station limit reduced to 120 kg | +20 / +25 |

The app remembers each day’s proven load and the benchmark behind the reduction. A clean, comparable week 4 retest within one rep at the same weight or 3% of estimated total strength can restore that load. The suggested +27.5 × 6 test after an unflagged two-rep result also qualifies at 90 kg. The first restored sessions use **3×3 heavy and 3×6 volume**. Further increases require ordinary training evidence. A missed opportunity in week 4 leaves normal progression in place. Earlier logs stay intact.

The saved benchmark is recorded when the cycle closes on this build. Cycles already closed on older builds lack that extra record.

## Verification

Run the [documented commands](../COACHING.md#verification) from a full checkout with Node 24 and commit `17a384f` available locally. For a focused review, use the commands below.

```sh
git fetch origin feat/adaptive-goals
git switch --detach 473ab65bbdf23d82149a53609c21a5fa5b84141c
npm run build
node tests/adaptive-misses.mjs
node tests/step-up.mjs
node tests/adaptive-continuity.mjs
node tests/classic-parity.mjs
npm ci --prefix tests/ui --ignore-scripts
node tests/ui/adaptive-cycle.cjs
npm run test:ui
```

| Check on Node 24.22.3 | Outcome |
| --- | --- |
| Documented build and checks | 48/48 passed |
| Isolated UI suites, run in parallel from the project list | 28/28 passed |
| Classic baseline comparison against main at 17a384f | 723 configurations and 11,568 prescriptions matched |
| Adaptive plan simulations | 284 combinations, 30 stage-specific cycles and four 48-week replays passed |
| Extra dip and pull-up replay | Both weekly roles restored independently when just one lift recovered |
| Chromium closing card at 320 and 390 CSS pixels | Light and dark themes passed overflow and Keep current test checks |

The Classic baseline comparison uses plans without logged workouts. The Classic offer after a weigh-in is an intentional change, tested with logged sets in the step-up suite. The closing-form tests use the app’s actual scripts and isolated browser storage with fictional data.
