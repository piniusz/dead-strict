# Dead Strict · Classic 2.0 review

**Review only.** Leave main and production untouched.

| Item | Revision |
| --- | --- |
| Review branch | [feat/classic-2](https://github.com/piniusz/dead-strict/tree/feat/classic-2) |
| Implementation | [acc5ade](https://github.com/piniusz/dead-strict/commit/acc5adea4f21535cae5f412af97ee03926634c8f) |
| Direct parent | [a8e2d85](https://github.com/piniusz/dead-strict/commit/a8e2d85c336b53bba63bd78830360a75b7e15309) · Classic General and accessories |
| Main at branch creation | [93d7de5](https://github.com/piniusz/dead-strict/commit/93d7de558385c3e9ebdaeea7946f8b49e071125b) |

Use `git diff a8e2d85..acc5ade` to isolate Classic 2.0. Comparing with main also includes the General and accessory work.

## Start here

Open **Set goals & restrictions → Classic 2.0**. Existing Classic and Adaptive plans remain on their original engines. Switching the draft should leave the active plan and saved logs alone. Generating a new plan archives the current one. Use the local build and fictional data for these checks.

The key question for review is whether each new prescription follows from evidence available **before** the visit. Check the planned target, the saved sets, the morning response, the next comparable visit and the closing review. Repeat after reloading.

## Three-day reference case

Choose wall partials, General pulling, Arms and Shoulders, 90 kg, 1 kg vest increments and a 15 kg vest limit. Start at bodyweight with two wall reps at a 12 cm head target, eight paused box reps at a 12 cm deficit and five at a 22 cm deficit. Keep foot marks, hand positions and the one-second box pause consistent.

This example logs each prescription at target RIR, checks recovery on a later morning and adds one clean rep per specific retest at the original setup. BW means bodyweight. A smaller wall number is harder. The table shows pressing only. Review weeks include an early easy wall visit and a separate wall retest at 12 cm. The two box retests replace the usual work.

| Week | Day 1 wall | Day 2 box at 12 cm | Day 3 box at 22 cm | Review |
| --- | --- | --- | --- | --- |
| 1 | 3×1 at 12 cm | 3×5 at BW | 2×3 at BW |  |
| 2 | 4×1 at 12 cm | 6/5/5 at BW | 3/2/2 at BW |  |
| 3 | 5×1 at 12 cm | 6/6/5 at BW | 3/3/2 at BW |  |
| 4 | 2×1 at 14 cm | Retest | Retest | Fresh tests at original setups |
| 5 | 2/1/1/1 at 12 cm | 3×6 at BW | 3×3 at BW |  |
| 6 | 2/2/1/1 at 12 cm | 7/6/6 at BW | 4/3/3 at BW |  |
| 7 | 2/2/2/1 at 12 cm | 7/7/6 at BW | 4/4/3 at BW |  |
| 8 | 2×1 at 14 cm | Retest | Retest | Fresh tests at original setups |
| 9 | 4×2 at 12 cm | 3×7 at BW | 3×4 at BW |  |
| 10 | 4×2 at 12 cm | 8/7/7 at BW | 5/4/4 at BW |  |
| 11 | 3×1 at 11 cm (trial) | 8/8/7 at BW | 5/5/4 at BW | Check first set |
| 12 | 4×1 at 11 cm | 3×8 at BW | 3×5 at BW | No deload triggered |
| 13 | 5×1 at 11 cm | 3×8 at BW | 3×5 at BW |  |
| 14 | 2/1/1/1 at 11 cm | 3×5 at +1 kg (trial) | 3×5 at BW | Check first set |
| 15 | 2×1 at 13 cm | 2×3 at BW | 2×3 at BW | Taper |
| 16 | 2×1 at 13 cm | Retest | Retest | Fresh tests at original setups |

Over three consecutive 16-week simulations with improving tests, the last full week used the following targets. These are regression fixtures. They do not predict an athlete’s rate of progress.

| Cycle | Wall target | Shallow vest | Deep vest |
| --- | --- | --- | --- |
| 1 | 11 cm | +1 kg | BW |
| 2 | 10 cm | +2 kg | +2 kg |
| 3 | 9 cm | +3 kg | +5 kg |

## Review priorities

1. **Learning and rounding.** The app fits kilograms or centimetres per clean rep from comparable measured first sets and checks. Weighted pull-ups, chin-ups and dips use total mass. Box work separates the two deficits. Weekly work follows each slot independently. A change needs two clean recovered top visits at least seven days apart, the same setup, room for the planned reserve and an equipment check. A light or taper session cannot supply that evidence.
2. **Real first-set calibration.** Try Quick log, Focus, All sets and a paired round. On the first week or a new trial, omit RIR and check that the prompt can be skipped. At the requested reserve, leave the plan alone. At one RIR below target, offer a smaller load, easier depth or one fewer rep. At two or more RIR above target, allow an optional small increase only when eligible. Never deepen the wall mid-session. Manually edited, completed and partner sets must stay untouched. Check undo, correction, app reload and cancel.
3. **Original versus adjusted work.** A +7 kg box session with a 2.5 kg-per-rep estimate and one missing RIR offers +4 kg for the remaining sets on a 1 kg vest. At bodyweight the fallback is one fewer rep. Finishing the adjustment should give Hold. The saved first set may inform the model after recovery. The mixed visit cannot qualify as an ordinary top session. Missing one rep on set one still gives Repeat, whether the athlete accepts or ignores the reduction.
4. **Wall progression and trials.** With a flat two-rep test and no measured reserve, stop at five singles. Two matching first sets supporting capacity of three or a matching test can unlock doubles. Check a weaker fresh test, a rejected trial, a light visit and two missed working visits. A failed trial must return to the proven height. Keep the 12 cm benchmark fixed.
5. **Weighted retries and rollover.** Use 90 kg, +30 kg × 6 and 1 kg increments. Miss a rep on the heavy chin or pull-up day twice. Expect 2×2 at +21 kg with four RIR, then the original working weight after recovery. The +25 kg dip fixture uses +16 kg temporarily. Reject an earned +33 kg trial after +30 kg by logging zero reserve, then accept the lighter remaining sets. The next normal target returns to +30 kg. Check that a much weaker test limits the new dose and that closing load drops point to **Keep current test**. Confirm that preview and saved week 1 agree.
6. **All goal families.** Check assisted and strict rep work, Pike, full-range and freestanding HSPUs, handstands, planche, front lever, one-arm pull-ups and 90° transitions. Time clean holds and count controlled attempts, exits, both sides and completed transitions. Quality checks govern these skills. They do not receive invented kg or cm predictions.
7. **General work and priorities.** Both General directions bypass baseline tests. Check two, three and four days, including role order and reload. The reference case builds from 6/4/4/2 to 7/7/10/5 direct weekly sets for biceps, triceps, side delts and rear delts under good recovery. With specific weighted chins the starting curl total is four. Check that missing recovery blocks increases, that accessory progression uses logged weight, and that Bulk, Maintain and Cut affect isolation volume independently of main work.
8. **Safety and attendance.** Try a lighter week, a light day with a symptom report, a pain stop, an unanswered check, incomplete sets, different setup marks and an over-limit station. A lighter visit counts as attendance without changing the normal working load. Test week 12 both with and without repeated declines on two movements. Week 15 tapers. Test weeks are 4, 8 and 16.

## Model limits and implementation choices

- Low confidence limits box increases to one available step up to 1 kg. For weighted pulls and dips it allows one step up to 5 kg. Medium and high confidence cap increases at 3 and 5 kg. Wall trials are at most 1 cm, or 2 cm with high confidence. A step that does not fit the cap and reserve is held. A zero adjustable vest limit keeps box work at bodyweight.
- A 1 kg step is a rounding constraint. The synthetic high-confidence fixture fits approximately 2 kg per rep and earns a +5 kg shallow box trial. A 3 kg equipment limit caps it at +3 kg. A fixed vest stays at the tested weight. Changing the setup or omitting recovery prevents that larger jump.
- The model starts from estimates. Missing RIR supplies no measurement. The weight and depth models run automatically in Classic 2.0. General work learns from actual rep and load history. Technique work uses movement-specific rules. No plan is silently converted.
- Classic 2.0 reserves at most one harder modeled trial per week. In the example both box days qualify in week 14 and the earlier slot gets the trial. A new trial restarts at the lower end of the range. The optional assisted wall primer is a coaching cue before deep box work and adds no logged working sets.

## Reproduce locally

Use Node 24, a full Git checkout and a clean local working tree. Run the parity commands with the comparison commits available locally.

```bash
git fetch origin feat/classic-2
git switch feat/classic-2
npm ci --prefix tests/ui --ignore-scripts
npm run build
npm run validate
node tests/classic2.mjs
node tests/classic2-weighted.mjs
node tests/classic2-skills.mjs
node tests/ui/classic2-setup.cjs
node tests/ui/classic2-calibration.cjs
node tests/classic-parity.mjs
node tests/adaptive-parity.mjs
npm run test:ui
```

The full list of verification commands is in `COACHING.md`. The two Git parity scripts are additional checks.

## Where to look

| Files | Review focus |
| --- | --- |
| `web/classic2.js`, `web/classic2-skills.js` | Dose selection, trial limits, skill rules, rollback, carry and evidence |
| `web/engine.js`, `web/adaptive.js` | Shared measurement model, history, fatigue, retries, grading and equipment |
| `web/track.js`, `web/quick-log.js`, `web/session-ui.js`, `web/integrations.js` | First-set consent, per-set targets, actuals, snapshots, undo and reload |
| `web/studio.js`, `web/app.js`, `web/coach.js`, `web/review.js` | Mode choice, plan setup, explanations, checks and closing preview |
| `tests/classic2*.mjs`, `tests/ui/classic2-*.cjs` | Reproducible simulations and UI exercises |

## Verification results

| Check | Result |
| --- | --- |
| Node 24.22.3 build, artifact validation, syntax and whitespace | Passed |
| Documented Node commands in `COACHING.md` | 51/51 passed |
| UI suites listed in `tests/ui/run.cjs` | 31/31 passed, run individually in parallel |
| Classic 2.0 goal, stage and schedule combinations | 820 passed, checking weeks 1, 4, 12 and 15 |
| Full consecutive 16-week cycles with reloads | 3 passed on the reference case |
| Classic parity with `17a384f` | 723 plans, 11,568 projected weeks matched |
| Adaptive parity with `93d7de5` | 284 plans, 4,544 projected weeks matched |
| Headless Chromium mobile layouts | Passed at 320 and 390 px in light and dark themes |

The simulations exercise programming rules and persistence. They cannot establish training effectiveness. Mobile checks used desktop Chromium emulation. The installed Android app and production were outside this branch review.
