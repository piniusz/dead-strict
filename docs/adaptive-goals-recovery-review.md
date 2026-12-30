# Dead Strict · Recovery and rollover review

> This brief describes the earlier `ff83f7d` review. Use the [current review](adaptive-goals-carry-review.md) for updated recovery and rollover expectations.

Please review **A–D** on [`feat/adaptive-goals`](https://github.com/piniusz/dead-strict/tree/feat/adaptive-goals). Keep main and production untouched. Please report a verdict per item with steps, expected and actual doses, and code references for any remaining issues.

- [Implementation `6bdf54c`](https://github.com/piniusz/dead-strict/commit/6bdf54c29f6b4f041944270692a0487c320ffc2d)
- [Diff from the reviewed `740bcb3`](https://github.com/piniusz/dead-strict/compare/740bcb328cc2785948ce2912446f7d3ef9810ace...6bdf54c29f6b4f041944270692a0487c320ffc2d)
- [Training guide](../COACHING.md) · [Earlier six-item review and clean-cycle controls](../docs/adaptive-goals-followup.md)

## Reproduction

Use an isolated profile with fictional data. Choose **Adaptive, three days, Wall HSPU partials, Weighted chin-up, Arms + Shoulders**. Use 90 kg bodyweight, 5 reps at a 12 cm head target, 11 cm box deficit, 6 chin-ups at +30 kg, 2.5 kg increments, a 220 kg combined station limit and a 15 kg vest limit. Log what is prescribed, record normal recovery on a later morning and repeat the same retest unless the case says otherwise.

Start each case from a fresh copy. The heavy chin prescription in week 5 is **3×4 at +30 kg**. A hard miss means 0 RIR on set one and two reps short on each remaining set. All kg values below are **added** weight. Rest, protected returns, severe symptoms and equipment limits still take priority. Save and reload between visits to verify that the stored history reproduces the same next target.

## A · A flagged visit cannot set the new working load

[Retry logic](../web/adaptive.js#L323) · [Dose selection](../web/adaptive.js#L404) · [Tests](../tests/adaptive-misses.mjs#L97) · [Quick log and reload](../tests/ui/adaptive-cycle.cjs#L141)

| Week 5 | Week 6 | Week 7 after clean work and a normal morning |
| --- | --- | --- |
| Complete all sets with one Form break | 2×2 at +0 kg | 3×3 at +27.5 kg |
| Stop after set one with Failed | 2×2 at +0 kg | 3×3 at +27.5 kg |
| Miss reps and report elbow 1/10 | 2×2 at +0 kg | 3×3 at +30 kg |
| Hard miss with the original morning unanswered | 2×2 at +0 kg | 3×3 at +30 kg |
| Hard miss with normal recovery | 2×2 at +20 kg | 3×3 at +30 kg |

The unanswered check still needs completing before a block review. Also flag a first trial at +32.5 kg after previously completing +30 kg. A mild pain report with a miss should return to +30 kg after clean recovery. Check primary and volume slots independently on weighted pull-ups, chins and dips. The volume slot resumes at 3×6.

## B · A second issue during recovery

Start from the week 5 hard miss with normal recovery. In week 6 complete 2×2 at +20 kg and report elbow 1/10. Week 7 remains an easier visit. With a normal week 7 and fixed week 8 tests, expect 3×3 at +30 kg in week 9. Repeat with a week 6 Form break. Expect bodyweight recovery and a week 9 return at +27.5 kg. Try 6/10 symptoms to verify that the movement pauses.

## C · Missing the reduced prescription

Cap achievable added weight at +15 kg from week 5. Expect week 6 at +20, week 7 at +17.5 and week 9 at +15 kg, each for 2×2. The first successful +15 kg visit with recovery allows 3×3 at +15 kg in week 10. Only proven regular work can carry that load to the next cycle.

- In week 6, record 2 then 0 reps without a stop flag. Expect the same one-step reduction as a one-rep miss. Explicitly choosing Failed follows the safety rule.
- Combine a week 6 rep miss with a week 7 Form break. After week 9 bodyweight work, confirm 2×2 at +17.5 kg in week 10 before 3×3 at +17.5 kg in week 11.
- A low-reserve finish, easier set or missing recovery check on a lighter visit cannot earn the return. A missed rep with good form on the ordinary retry drops the load by one increment. Severe symptoms still pause the movement.

## D · Conditional rollover and wall depth

[Carry eligibility](../web/adaptive.js#L577) · [Closing review](../web/adaptive.js#L971) · [Archive and rollover](../web/coach.js#L463) · [Wall backoff](../web/adaptive.js#L467) · [Tracker and rollover tests](../tests/adaptive-continuity.mjs#L107) · [Review form test](../tests/ui/adaptive-cycle.cjs#L104)

Begin from a clean cycle. Change just the condition shown. At the closing review choose **Change → Enter a fresh test** for the relevant lift. Check the headline, save, reopen week 1, then check week 4’s test card.

| Condition | Next cycle week 1 |
| --- | --- |
| Unchanged retests and continuous training | Wall 3×2 at 10 cm, heavy chin +35 kg, volume +25 kg |
| Wall 1 rep at 12 cm | Wall 3×1 at 12 cm, both chin loads unchanged |
| Chin +30 kg × 5 | Heavy +27.5 kg, volume +17.5 kg |
| Chin +30 kg × 2 | Heavy +17.5 kg, volume +7.5 kg, next test +27.5 kg |
| Chin +30 kg × 6 at 85 kg bodyweight | Heavy +30 kg, volume +20 kg |
| Weigh in at 98 kg after the 90 kg test and before either chin slot | Heavy +22.5 kg, volume +12.5 kg |
| Five-week interruption before the retests or before starting the new cycle | Wall at 12 cm, heavy +30 kg, volume +20 kg |

The comparison includes bodyweight and caps pull and chin test reps at eight for planning. It checks the cycle opening and latest prescribed benchmarks. A rise of at least half the configured load step above the proven bodyweight recalculates an unopened weighted slot. A 90.1 kg weigh-in on this fixture leaves both targets intact. Once a slot is logged, its saved prescription anchors subsequent visits. The interruption threshold is 21 days, consistent with the existing training-break review.

For **D2**, earn 11 cm in weeks 7–9. Miss each set at 11 cm in weeks 10 and 11. Expect 12 cm for weeks 12–14 and at the next rollover. Test and practice height remains 12 cm. A failed trial at a new height still reverts immediately.

## Four 48-week replays

Three clean replays cover a vest, no vest and three-set box work with General pulling. The clean weighted fixture retains the original week 14 results across cycles. Wall targets are 10, 8 and 6 cm. Heavy chins are +35, +40 and +45 kg.

The [fourth replay](../tests/adaptive-continuity.mjs#L264) combines a cycle 1 form flag, cycle 2 repeated wall misses and weaker final tests on both lifts. Cycle 3 starts with 12 cm singles and +17.5/+7.5 kg chins. Successful work and improved later tests reach 11 cm and +22.5/+12.5 kg by week 14. These are simulated prescriptions for this fixture.

## Verification

Use a separate clean checkout with Node 24. Run from the repository root. Ensure the local Git history contains the published baseline `17a384f`. The [training guide](../COACHING.md#verification) lists all 48 build and verification commands. The focused checks are below.

```sh
git fetch origin feat/adaptive-goals
git switch --detach 6bdf54c29f6b4f041944270692a0487c320ffc2d
git log -2 --oneline
npm run build
node tests/adaptive-misses.mjs
node tests/adaptive-continuity.mjs
node tests/classic-parity.mjs
npm ci --prefix tests/ui --ignore-scripts
node tests/ui/adaptive-cycle.cjs
npm run test:ui
```

| Check on Node 24.22.3 | Result |
| --- | --- |
| Documented build and verification commands | 48/48 passed |
| UI interaction suites, including Quick log and closing review | 28/28 passed |
| Classic comparison against `17a384f` | 723 configurations and 11,568 weekly prescriptions, zero differences |
| Adaptive coverage | 284 combinations and 30 stage-specific 16-week cycles passed |
| Consecutive cycles | Four independent 48-week replays passed |
| Syntax and Git whitespace checks | Passed |

Cut still keeps removed sets off after reps recover. Restoring those sets was optional and is outside A–D. The existing Cut rule, morning requirements for the arm and shoulder ramp, weekly layout and test schedule are unchanged. Tests use fictional logs and an isolated DOM. No live athlete data, merge or deployment was involved.
