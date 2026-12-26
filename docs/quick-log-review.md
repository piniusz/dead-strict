# Dead Strict · Quick log review

Please review the changes on `fix/quick-log-progression` since `99118a5`. The [implementation diff](https://github.com/piniusz/dead-strict/compare/99118a50f5f10341eded8236b18a9b7597b470fc...29e5b3816bab87363c6daa866648a219ec8f01bb) ends at `29e5b38`. This handoff is a separate documentation commit. Keep the branch unmerged and the live app unchanged during review.

## Cases to check first

Use Wall HSPU and weighted pull-ups, three days a week, 90 kg bodyweight, and a +30 kg six-rep pull-up test. Use Quick log, confirm normal recovery the next morning, then add one clean rep to each available retest at the same setup. Retests open in Focus. Switch back to Quick log for any remaining regular sets.

| Scenario | Expected result |
| --- | --- |
| Load the [plan saved by build 9417244](../tests/ui/pre-v52.json) without `setupValues`. Complete eight weeks without editing setup. | All four lifts show **Advance** at both week 5 and week 9. |
| Complete the reps at 1 RIR against 2 RIR. | **Below target** appears without a weight reduction offer. The clean block advances. |
| On the first strength set of weeks 1 and 2, log one rep instead of two at the planned weight. Accept the reduction in one run and ignore it in another. | Both runs give **Repeat** then **Reduce**, a week 3 strength day of **2 × 2 at bodyweight**, and **Repeat** for pull-ups at week 5. Both withhold the week 4 pull-up retest and keep week 5 volume at 4 × 4 with +25 kg. |
| Complete every set at the prescribed load, 2.5 kg heavier, or a mix of the two. | All three runs give **Progress** and **Advance**. Week 5 volume is **5 × 3 at +32.5 kg** in each run. |
| Put one counted set below prescription, even after a heavier set, with all reps done. | **Hold** for that session. An unresolved final exposure gives **Repeat** with the affected visit and weight. |
| Complete the same work with a lower raised head target or a larger deficit within equipment limits. | The usual progression and trial eligibility apply. The next wall trial is still one centimetre from the prescribed depth. |
| Compare two equal training results in Progress. | **No change in training this block**. Missing results still say **Awaiting comparable results**. |

## Where to review

- [`6580503`](https://github.com/piniusz/dead-strict/commit/65805035e25d2d20428278443d77c1f7cceaa83e) reads blank pull and dip range as full and blank assistance as none in tests, references, saved sets and retests. It leaves stored history untouched. Explicit partial range, assistance and missing required measurements still block comparison.
- [`331c789`](https://github.com/piniusz/dead-strict/commit/331c7897f4b34f8dbfda8c7bf0f932ed235f75e2) limits the offer to missed reps and preserves the original miss when the remaining sets get lighter. Symptoms, form breaks and failed attempts retain priority.
- [`19415df`](https://github.com/piniusz/dead-strict/commit/19415dff5c816b07f0b8c2d05405534103bd43ce) compares each work set with the prescribed difficulty, including after an edit. Extra weight or depth never raises the starting point for the next step. Calibration and controlled comparisons still require matching measurements. An unplanned change to a retest load still needs review.
- [`29e5b38`](https://github.com/piniusz/dead-strict/commit/29e5b3816bab87363c6daa866648a219ec8f01bb) changes the wording for a flat result. Gains and losses retain their signs and units.

## Verification on `29e5b38`

- **41 of 41 project checks** and **22 of 22 UI suites** passed under Node.js 24.22.3. The project checks include the build, artifact validation, 663 paired schedules and the offline checks.
- **Eight synthetic profiles** completed in headless Chromium at 375 × 812. The legacy profile ran for eight weeks. The other seven covered prescribed, heavier, mixed and lighter sets, low reserve, and accepting or ignoring the offer. No live accounts or training records were used.
- Replayed **two histories saved by `99118a5`** from the older baseline. Weeks 5 and 9 previously showed **Repeat** with “Enter range”. Both now show **Advance** without changing the saved data.
- Checked **324 combinations** of easier, equal and harder sets across pull-ups, chin-ups, dips and HSPU. All 80 combinations that met the target progressed. All 244 containing an easier set held. These scenarios used full reps, normal recovery and no flags.

The browser runs, archived-history replays and 324-case sweep were additional local checks. The permanent regressions run with the repository tests.

## Reproduce the checks

Run from the repository root with Node.js 24 and the pinned UI dependencies.

```sh
npm ci --prefix tests/ui --ignore-scripts
node tests/ui/progression.cjs
node tests/measurement.mjs
node tests/ui/load.cjs
node tests/quick-log.mjs
node tests/ui/smoke.cjs
node tests/ui-progress.cjs
npm run build
npm run validate
npm run test:ui
```

The [full verification list](../COACHING.md#verification) includes progression across goals, recovery, effort adjustments, calibration and offline checks.
