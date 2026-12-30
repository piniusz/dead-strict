# Dead Strict · Review of the six Adaptive changes

**Review only. Leave main and production untouched.** Please return a verdict for each item, then list any remaining blockers with steps, expected and actual results, and file references. First try to reproduce the weighted-load and rollover failures from the previous review.

- [Branch `feat/adaptive-goals`](https://github.com/piniusz/dead-strict/tree/feat/adaptive-goals)
- [Implementation `7225a70`](https://github.com/piniusz/dead-strict/commit/7225a7036eb7e7938f384c7c8661d9f69386938a)
- [Changes since the reviewed `98189fa`](https://github.com/piniusz/dead-strict/compare/98189fa04f277b4ed2f12ed5b8627bfc10236aef...7225a7036eb7e7938f384c7c8661d9f69386938a)
- [Full branch compared with main `17a384f`](https://github.com/piniusz/dead-strict/compare/17a384f...feat/adaptive-goals)

Use a fresh local profile and fictional data. Choose **Adaptive · 3 days**, **Wall HSPU → Wall partials**, **Weighted chin-up → Weighted**, **Arms + Shoulders**. Use 90 kg bodyweight, five wall reps at a 12 cm head target, an 11 cm box deficit, six clean chins at +30 kg, a 220 kg combined station limit and 2.5 kg increments. For the weighted box run set a verified 15 kg vest limit in Goal settings. For the second run set it to zero. Log work as prescribed and record normal recovery on a later morning unless the case says otherwise.

## 1. Weighted misses and retries

[Recovery logic](../web/adaptive.js#L322) · [Regression tests](../tests/adaptive-misses.mjs)

- On the heavy chin day in week 2, log the first set at 0 RIR and finish the other sets two reps short. Keep form good and report no pain. Week 3 should be 2×2 at +20 kg. Week 4 stays a test week. After a successful reduced visit and normal morning check, week 5 should be 3×3 back at +30 kg.
- Miss again on that retry. Week 6 should rebuild at +27.5 kg for triples. The temporary +20 kg must never become the working baseline.
- Repeat the isolated miss in weeks 5 and 9. Complete the next ordinary reduced visit. Expect the original added load two ordinary visits after the miss. Follow all three runs through week 14. The working load should be at least the load missed.
- Check heavy and volume slots separately on pull-ups, chin-ups and dips. The lighter slot retries with 3×6. Try an unconfirmed morning, an easier recovery visit, a lowered equipment limit, pain and a failed attempt. Safety and equipment checks take priority.

## 2. Three consecutive cycles

[Box progression](../web/adaptive.js#L459) · [Rollover](../web/adaptive.js#L511) · [48-week tests](../tests/adaptive-continuity.mjs)

Complete three cycles using the rollover action each time. Keep the same successful retests. Compare weeks 1 and 14, the last regular week before the taper. These are simulated prescriptions for this fixture. Individual performance determines actual increases.

| Cycle | Wall working target, W1 → W14 | Wall retests | Heavy chin, W1 → W14 | Volume chin, W1 → W14 | Box vest in W14 | Without a vest in W14 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 12 → 10 cm | 12 cm | +30 → +35 kg | +20 → +25 kg | +2.5 kg | 1 s pause |
| 2 | 10 → 8 cm | 12 cm | +35 → +40 kg | +25 → +30 kg | +5 kg | 2 s pause |
| 3 | 8 → 6 cm | 12 cm | +40 → +45 kg | +30 → +35 kg | +7.5 kg | 3 s pause |

A lower head target means a deeper HSPU. Only a clean, recovered working prescription earns a starting height. Practice and tests keep the fixed reference. Weighted work carries each slot’s proven load.

Two matched visits of eight actual reps on every box set earn one vest step under the Classic equipment and capacity checks. If no step fits, the prescription uses a one-second longer active pause above the target, capped at three seconds. The deficit stays fixed. A failed trial returns to the previous difficulty. A changed setup requires fresh evidence. Check the three-set box variant with General pulling too. It must retain progress when its first 3×8 lands in week 14.

Check that a manually lighter day cannot lower subsequent wall depth, vest load or chin weight. Confirm weeks 4, 8 and 16 keep the original tests, week 12 still depends on recovery and week 15 remains a taper. Compare archived logs before and after reload.

## 3. Arms and shoulder specialization

[Set allocation](../web/adaptive.js#L134) · [Effort checks](../tests/ui/adaptive-effort.cjs)

The higher volume applies to the wall HSPU and weighted chin pairing with **both Arms and Shoulders** selected. Other pairings retain their existing volume rules.

| Regular week | Curls | Triceps | Side delts | Rear delts |
| --- | --- | --- | --- | --- |
| 1 | 4 | 4 | 4 | 2 |
| 2 | 5 | 5 | 6 | 3 |
| 3 | 6 | 6 | 8 | 4 |
| 5 onward when recovered | 7 | 7 | 10 | 5 |

At full planned volume, Day 1 has three curl and five lateral raise sets. Day 2 has four pressdown and five reverse fly sets. Day 3 has four curl, three triceps extension and five lateral raise sets. With the original compound work, check 14, 15 and 15 sets.

Keep 2 RIR on earlier isolation sets. Only the final clean prescribed set gets the 0–1 RIR option. Verify Quick log, All sets, Focus, manual logging and export. A 0 RIR final set can succeed. An early grind, missed rep, pain report or form break must still affect grading.

## 4. Actual accessory load

[Load selection](../web/adaptive.js#L536) · [Progression cases](../tests/adaptive-nutrition.mjs)

Establish an 11 kg curl prescription with a 1 kg increment. Log all sets at 12 kg at the top of the range. Expect 12 kg on the next ordinary visit, then 13 kg after repeating the clean 12 kg result. Repeat with mixed loads, a changed setup or an early exhausted set. Those cases should not earn the increase. Confirm the original 11 kg prescription and the actual 12 kg result remain distinct in history.

## 5. Weigh-in wording and behavior

Open **Plan → Bodyweight**. A weigh-in can affect a starting target. At 90 kg the example starts volume chins at +20 kg. Before any volume visit, 91.7 kg can change that initial estimate to +17.5 kg. After a logged +20 kg visit, changing to 91.7 kg alone keeps +20 kg. With a 121 kg station limit, changing to 101.8 kg must hold that load. Existing logs remain intact.

## 6. Maintain, Bulk and Cut

[Phase rules](../web/adaptive.js#L21) · [Weigh-in dialog](../web/coach.js#L158) · [UI checks](../tests/ui/adaptive-nutrition.cjs)

- **Maintain** is the default. It follows the planned ramp with no extra volume.
- **Bulk** makes an optional offer from week 9. For example, log the same 5 kg for 16 reps on every lateral raise set in weeks 5, 6 and 7 with matched effort and normal recovery. In week 9 select Bulk. Decline the offer and expect 5 + 5 weekly side-delt sets. Accept it and expect 6 + 6. Only one muscle can receive the two-set bonus per block, capped at four extra weekly sets across the cycle. Check that edits to bodyweight never duplicate an acceptance.
- **Cut** keeps isolation weights steady. Try 16, 15 and 14 reps on comparable Day 1 lateral raise visits. After the first decline keep five sets. After the second, expect four. Day 3 stays at five if performance is steady. The floor is two. A technical or safety problem can still override the dose.
- Compare the original common sets in each weekly slot. Added sets cannot manufacture a rep gain. Test weeks, modified work and changed setups cannot earn offers. The phase persists until changed. Accepted extras apply only during Bulk and reset at rollover. Verify unchanged HSPU and chin prescriptions across modes at the same bodyweight and training history.

## Reproduce the checks

Use Node 24 from the repository root. The [training guide](../COACHING.md#verification) contains the full command list. The focused run is below. The parity comparison uses the local Git object for `17a384f`.

```sh
git fetch origin feat/adaptive-goals
git switch feat/adaptive-goals
git log -2 --oneline
npm run build
node tests/adaptive-misses.mjs
node tests/adaptive-continuity.mjs
node tests/adaptive-nutrition.mjs
node tests/classic-parity.mjs
npm ci --prefix tests/ui --ignore-scripts
npm run test:ui
```

### Results on the review branch

| Verification | Result |
| --- | --- |
| Build, artifact validation, offline cache, syntax and whitespace | Passed |
| Training guide verification commands | 47/47 passed |
| UI interaction suites | 28/28 passed |
| Classic comparison against published main | 723 plans, 11,568 full weekly projections, zero differences |
| Adaptive plan coverage | 284 valid level and direction combinations, 30 single-goal level cycles with General opposite |
| Multi-cycle evidence | Three consecutive 16-week cycles in each of three runs. Wall and chin with vest, wall and chin without vest, and wall with General pulling |
| Mobile layout | 40 Chromium screen checks at 320 and 390 CSS pixels in light and dark themes. No measured overflow or page errors |

The simulations use synthetic workouts. They test progression rules and persistence. They cannot establish an individual athlete’s optimal training volume. Mobile checks used Chromium with simulated screen sizes. No live training accounts, merge or deployment were involved.
