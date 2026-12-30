# Dead Strict · Adaptive closing review after a cut or flagged test

> This brief covers `497461c`. See the [weekly weigh-in and retest review](adaptive-goals-retest-review.md) for updated comparisons and week 5 recovery.

**Review only.** Check [`feat/adaptive-goals`](https://github.com/piniusz/dead-strict/tree/feat/adaptive-goals). Please give a separate verdict for E1 and E2. Leave main and production untouched.

- [Implementation `a49419a`](https://github.com/piniusz/dead-strict/commit/a49419a6b74be35fe360b359ada5824e1d56b5ac)
- [Changes since `fee6515`](https://github.com/piniusz/dead-strict/compare/fee65154015ecc32561ecda8570299d325aff209...a49419a6b74be35fe360b359ada5824e1d56b5ac)
- [Training guide](../COACHING.md#starting-the-next-adaptive-cycle) · [Previous review at `fee6515`](https://github.com/piniusz/dead-strict/blob/fee65154015ecc32561ecda8570299d325aff209/docs/adaptive-goals-carry-review.md)

The 85 kg expectation changes in this round. The D1–D4 and B1 cases below remain regression checks.

## Fixture

Use an isolated profile and fictional data. Select **Adaptive, three days, Wall HSPU partials, Weighted chin-up, Arms + Shoulders**. Use 90 kg bodyweight, 5 wall reps at a 12 cm head target, 11 cm box deficit, 6 chins at +30 kg, 2.5 kg steps, a 220 kg combined station limit and a 15 kg vest limit. Log prescribed work and confirm normal recovery the next morning. Keep the tests unchanged in weeks 4 and 8.

Make a copy before each change. In the clean first cycle, week 14 has a 10 cm working target and +35 kg heavy and +25 kg volume chins. All weights below refer to added weight unless labeled total. Verify the targets after saving and reopening the app.

## E1 · Keep proven work after a cut

[Weighted targets](../web/adaptive.js#L422) · [Closing comparison](../web/adaptive.js#L623) · [Matched sessions](../web/engine.js#L2753) · [Regression tests](../tests/adaptive-continuity.mjs#L199)

Use a separate copy of the clean cycle for each row. Log the week 16 test, open **Close this cycle**, verify both the measured test bodyweight and the current bodyweight, then confirm and save. Check the first week before and after reopening.

| Weigh-ins | Final chin test | Chin review | Heavy / volume | Wall |
| --- | --- | --- | --- | --- |
| W6 88.5 kg, W10 87 kg, W14 86 kg | +30 × 6 at 86 kg | Advance | +35 / +25 kg | 10 cm |
| No mid-cycle change | +30 × 6 at 85 kg | Advance | +35 / +25 kg | 10 cm |

Each weighted day uses the bodyweight at its own last successful working load. Calculate the decline against that weight, scale total load, subtract current bodyweight once, round to the equipment increment and cap at the earned added load. With no intervening weigh-in, the heavy calculation is 125 × 115/120 − 85 ≈ 34.79 kg. At 2.5 kg increments that gives +35 kg.

The Adaptive review compares equipment and technique across verified sessions. A scheduled weigh-in alone can no longer trigger “The latest setup needs a second matched session.” Changing from belt to vest still can. A set with a mismatched bodyweight must still fail validation. Classic comparisons and the two-session test for increasing weight within a cycle stay unchanged.

For a separate check, log week 14 volume work at 90 kg, weigh in at 86 kg before the heavy session, and then finish the cycle at 86 kg. With +30 × 6, expect +35 heavy and +25 volume. With +30 × 2, expect +22.5 heavy and +12.5 volume. The archived volume workout should still record 90 kg.

## E2 · Keep the last verified benchmark on Hold

[Tracked tests, closing form and reload](../tests/ui/adaptive-cycle.cjs#L183) · [Review decision](../web/adaptive.js#L1051) · [Carry into week 1](../web/adaptive.js#L658)

Start at 90 kg. In each copy log just the indicated week 16 benchmark with the tracker. Leave the recorded flag checked in the review. Keep the current test for the other movement. Confirm the review on a later day, archive, then reopen. Check both the benchmark date and the next prescriptions.

| Week 16 test | Review on tested lift | Heavy / volume | Wall |
| --- | --- | --- | --- |
| Chin +30 × 6, Slower / grind | Hold | +35 / +25 kg | 10 cm |
| Chin +32.5 × 6, heavier than prescribed | Hold | +35 / +25 kg | 10 cm |
| Chin +30 × 6, Form break | Hold | +35 / +25 kg | 10 cm |
| Wall 5 reps at 12 cm, Form break | Hold | +35 / +25 kg | 10 cm |
| Chin +30 × 2, Form break | Hold | +20 / +12.5 kg | 10 cm |

Hold keeps the previous benchmark. A low result with a comparable setup can still reduce working weight. Two reps with a different grip cannot establish that decline. A heavier unprescribed result cannot raise the next load. After a five-week break, the flagged six-rep example returns to +30 / +20 kg and 12 cm.

## D1 · Keep current test

[Closing form and reload](../tests/ui/adaptive-cycle.cjs#L104) · [Activity dates](../web/adaptive.js#L648)

1. Complete weeks 1–16 and omit the week 16 test cards. Open the closing review. Leave **Keep current test** selected on both cards.
2. Check that the review shows Advance, save it and reopen the app. Expect the same 10 cm working target, +35 kg heavy and +25 kg volume. The wall test and practice stay at 12 cm.
3. Enter a week 1 weigh-in seven days later at 90 kg. The week 8 benchmark date must not cause a reset. Try a five-week break instead. Expect 12 cm and +30/+20 kg.
4. Repeat with a gap before the final test and a delayed closing review without fresh tests. Check the 21-day threshold. Misses and taper visits establish that training continued, even when they cannot earn a higher load.

## D2 · Ordinary variation and larger changes

[Closing comparison](../web/adaptive.js#L623) · [Working weight](../web/adaptive.js#L422) · [Classic comparison](../web/engine.js#L601)

| One change from the clean first cycle | Wall working target | Heavy chin | Volume chin |
| --- | --- | --- | --- |
| Wall 4 reps and chin +30 × 5 | 10 cm | +35 kg | +25 kg |
| 91.5 kg at the closing review or before the first visits | 10 cm | +32.5 kg | +22.5 kg |
| 93 kg, same +30 × 6 | 10 cm | +32.5 kg | +22.5 kg |
| 98 kg before the first visits | 10 cm | +27.5 kg | +17.5 kg |
| Wall 1 rep and chin +30 × 2 | 11 cm singles | +20 kg | +12.5 kg |
| 85 kg at retest with +30 × 6 | 10 cm | +35 kg | +25 kg |

The closing review checks the last prescribed and opening benchmarks using Classic’s one-rep and 3% tolerances. An out-of-tolerance decline uses the larger measured drop once. The plan scales the last proven total load, subtracts current bodyweight once, then rounds to the equipment step. A stronger test or weight loss alone earns no added load. The old test’s added weight no longer caps the working weight.

For +30 × 2 at 90 kg, estimated total strength changes from 144 kg to 128 kg. The heavy target becomes 125 × 128/144 − 90, which rounds to +20 kg. The volume target starts from 115 kg total and rounds to +12.5 kg. Confirm that the real two reps are saved and the next test is suggested at +27.5 kg.

Also check that a weigh-in after logging the volume day affects the unopened heavy day only. At 1.25 kg increments the 91.5 kg case gives +33.75/+23.75 kg. After a successful cycle at 93 kg and another gain to 96 kg, expect +35/+25 kg. With three clean cycles at 90 kg, a one-rep decline at the closing review still leaves +45/+35 kg and 6 cm. A two-rep decline in both tests gives +37.5/+27.5 kg and 7 cm singles.

As an extra control, pair weighted dips with weighted pull-ups at 90 kg. Start with +25 kg dips and +30 kg pulls for six reps. Each of the four weekly slots should retain its own earned load across two cycles with either Keep or a one-rep drop. A 3 kg gain then reduces each by 2.5 kg with this equipment.

## D3 · Missing one rep in week 14

[Slot selection](../web/adaptive.js#L658) · [Continuity tests](../tests/adaptive-continuity.mjs)

Miss only the last rep of the final heavy set, then keep the later tests unchanged. The new heavy trial did not succeed. Expect +32.5 kg heavy and +25 kg volume in cycle 2. Repeat in cycle 2 to obtain +37.5/+30 kg in cycle 3. Separately miss the last volume rep only. The already proven volume work should retain +25 kg after cycle 1 and +30 kg after cycle 2. The heavy day stays intact. A pending rebuild may cost one increment. A temporary 2×2 load cannot become the working baseline.

## B1 · Two stable recovery sessions

[Recovery logic](../web/adaptive.js#L323) · [Positive and negative cases](../tests/adaptive-misses.mjs#L166)

On the week 5 heavy day at +30 kg, log 0 RIR on set one and two reps short on the others. In weeks 6 and 7 complete 2×2 at +20 kg. Run once with matching elbow discomfort of 1/10 both times and once with 3 RIR on every set both times. Confirm normal recovery after each. Week 8 stays a test week. Expect 3×3 at +27.5 kg in week 9, with full sets through week 14 under the same feedback. Verify weighted pull-ups, chins and dips in both weekly roles.

Only full, matched work on two different days qualifies. Missing morning checks, a stopped set, a change in symptom location, worsening symptoms, 2/10 discomfort, only 2 RIR, extra support or underloading must block this exception. A clean, fully recovered lighter visit after an ordinary miss still permits the original retry.

## D4 · Wall misses separated by a reduced session

[Wall backoff](../web/adaptive.js#L489)

Earn 11 cm in weeks 7–9. Miss full work in week 10, complete the lighter week 11 sets and miss full work again in week 12. Expect 12 cm in weeks 13–14 and at rollover. Also verify two consecutive misses. As a control, complete the full week 12 prescription and miss week 13. The full success clears the earlier miss and week 14 stays at 11 cm.

## Reproduce the checks

Use a clean checkout with Node 24 and the published baseline `17a384f` available locally. The [training guide](../COACHING.md#verification) lists the full verification commands.

```sh
git fetch origin feat/adaptive-goals
git switch --detach a49419a6b74be35fe360b359ada5824e1d56b5ac
npm run build
node tests/adaptive-continuity.mjs
node tests/adaptive-misses.mjs
node tests/classic-parity.mjs
npm ci --prefix tests/ui --ignore-scripts
node tests/ui/adaptive-cycle.cjs
npm run test:ui
```

| Verification on Node 24.22.3 | Result |
| --- | --- |
| Documented build and verification commands | 48/48 passed |
| UI interaction suites, run in parallel using the project’s suite list | 28/28 passed |
| Classic comparison against `17a384f` | 723 configurations and 11,568 weekly prescriptions, zero differences |
| Adaptive plan coverage | 284 combinations and 30 stage-specific 16-week cycles passed |
| Consecutive cycles | Four 48-week replays passed, including form, depth and retest setbacks |
| Extra paired dip and pull-up check | Both weekly roles held their earned loads through a cut, slow reps, form flags and heavier tests |
| Form Lab attachment | Passed in the documented run and three additional runs |
| Syntax and Git whitespace checks | Passed |

The simulations use fictional data. Interface checks use isolated DOM sessions. Weekly set budgets, nutrition phases, Classic programming and test dates stay unchanged.
