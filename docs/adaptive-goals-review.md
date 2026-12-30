# Dead Strict · Adaptive programming review

**Historical review for `98189fa`.** See the [follow-up review](adaptive-goals-followup.md) for revised load recovery, cycle rollover, the wall and weighted chin specialization, and nutrition phases.

**Review only. Leave main and production untouched.** Please return a verdict and severity-ranked findings with reproduction steps, expected and actual results, and file references. Give priority to training credit, safety, and whether saved workouts still open correctly.

- [Branch `feat/adaptive-goals`](https://github.com/piniusz/dead-strict/tree/feat/adaptive-goals)
- [Implementation `0fe971a`](https://github.com/piniusz/dead-strict/commit/0fe971a733f4ae3d895dff3fc7a96c5478343a39)
- [Implementation changes from main `17a384f`](https://github.com/piniusz/dead-strict/compare/17a384f3b4119a9f3a4172884afe43b1af4b877a...0fe971a733f4ae3d895dff3fc7a96c5478343a39)

## Start here

Fetch the named branch and verify ancestry before running the app.

```sh
git fetch origin feat/adaptive-goals
git switch feat/adaptive-goals
git merge-base --is-ancestor 17a384f HEAD
git diff --stat 17a384f...HEAD
```

Use an isolated browser profile with fictional data. Open **Set goals & restrictions → Adaptive · 3 days**. Choose each direction independently. A specific goal gets a benchmark and priority practice. General development uses rep ranges and recovered training history. Off removes that direction and its associated accessories. At least one direction must be active.

Adaptive is opt-in. Current plans keep Classic programming, including two- and four-day schedules. Starting another plan archives the current cycle. There is no database migration. Restore a backup in a separate test profile to check both paths.

## Primary acceptance case

Choose **Wall handstand push-up → Wall partials**, **General development** for pulling, and **Arms + Shoulders**. Use 90 kg bodyweight, five clean wall reps at a 12 cm head target, and an 11 cm box deficit. The box is support work with its own training history. Only the specific goal has a max test. Enable six weekly lateral raise sets after week 4 to reproduce the higher-volume example.

Use Quick log without extra confirmations for ordinary prescribed work. Set the actual implement weights for the first accessory session. Record normal recovery on a later morning. Keep at least two reps in reserve on primary work, three on light wall practice. Compare the following with the actual next workout after each save. The roadmap is an estimate.

| Week | Day 1 wall reps | Head target | Day 2 box reps | Day 3 wall at 12 cm | Weekly sets |
| --- | --- | --- | --- | --- | --- |
| 1 | 2/2/2 | 12 cm | 6/6/6 | 2/2 | 34 |
| 2 | 3/2/2 | 12 cm | 7/6/6 | 2/2 | 34 |
| 3 | 3/3/2 | 12 cm | 7/7/6 | 2/2 | 34 |
| 4 | 2/2 | 12 cm | — | Retest | 17 |
| 5–6 | 3/3/3 | 12 cm | 7/7/6 | 2/2 | 36 |
| 7 | 2/2/2 | 11 cm | 7/7/6 | 2/2 | 36 |
| 8 | 2/2 | 12 cm | — | Retest | 17 |
| 9 | 3/2/2 | 11 cm | 7/7/7 | 2/2 | 36 |
| 10 | 3/3/2 | 11 cm | 8/7/7 | 2/2 | 36 |
| 11–12 | 3/3/3 | 11 cm | 8/8/7 | 2/2 | 36 |
| 13 | 2/2/2 | 10 cm | 8/8/7 | 2/2 | 36 |
| 14 | 3/2/2 | 10 cm | 8/8/8 | 2/2 | 36 |
| 15 | 2/2 | 10 cm | 5/5 | 1/1 | 23 |
| 16 | 2/2 | 12 cm | — | Retest | 17 |

Totals include one set for each completed retest. Four weekly lateral raise sets are the default. With that choice the 36-set weeks stay at 34. On a normal week, check six direct curl sets, four triceps sets and two reverse fly sets. Practice and tests stay at the reference height when the primary training dose changes.

**Try to break this path.** Miss a rep on the week 7 trial. Week 9 should use 12 cm again. One successful session back at 12 cm cannot qualify for another trial. Repeat the run with low reserve, skipped sessions, changed support or a missing morning check. None should buy a harder target. Two comparable pressing setbacks should trim the six-set raise option. Two movements with repeated declines in weeks 9–11 should lighten week 12. There is no mandatory week 12 retest.

## All nine goals

Use a specific goal with General on the opposite side. The normal-week direct set budgets below use **Arms + Shoulders**. Values give curls, triceps, side delts and rear delts in that order. The upper end for raises requires opting in and earning it.

| Goal | Direct sets | What to verify |
| --- | --- | --- |
| Wall HSPU | 6 / 4 / 4–6 / 2 | Separate working depth, fixed reference and box work. Pike and full-depth stages stay distinct. |
| Weighted dip | 6 / 2 / 4–6 / 2 | Same apparatus and depth. Check dip support and combined limit independently of pulling. |
| Straddle planche | 4 / 2 / 4 / 2 | Stop clean time at loss of line. Match shape, support and lean. |
| 90° push-up | 4 / 2 / 4 / 2 | Score the lowering, transition and complete return. Eccentrics alone cannot pass. |
| Freestanding handstand | 6 / 4 / 4 / 2 | Record attempts, stable entries, controlled exits and best time. A long best hold alone cannot pass. |
| Weighted pull-up | 4 / 4 / 4–6 / 2 | Heavy and lighter sessions have separate ladders. Hold the grip and enforce the station limit. |
| Weighted chin-up | 2 / 4 / 4–6 / 2 | Same load rules with grip-specific history and fewer curls. |
| Front lever | 4 / 4 / 4 / 2 | Hold time counts at a matched leg shape, line and support. |
| One-arm pull-up | 0 / 4 / 4 / 2 | Record both sides. Score the weaker side and match assistance. Direct curls are omitted. |

## Other cases worth reproducing

1. **Weighted progression.** At 90 kg and a six-rep pull test with +30 kg, set a 2.5 kg increment and 220 kg station rating. Day 1 starts at +30 kg for 3/3/3, then 4/3/3 and 4/4/3. Two recovered 4/4/4 sessions earn +32.5 kg for triples in week 7. The lighter day starts at +20 kg and progresses separately. Lower the station rating to 120 kg and confirm no heavier target is offered. A bonus-heavy set cannot earn a larger jump.
2. **Two specific goals.** Use wall partials and weighted pull-ups. Push leads Day 1 and heavy pull leads Day 3. Pull tests on Day 2 and wall tests on Day 3 in weeks 4, 8 and 16. Save the deeper trial in week 7 and reload. The heavy pull should repeat +30 kg, with the next step available in week 9 if still earned.
3. **General and Off.** Start General in both directions. No baseline max or retest should be required, including at rollover. Reach the top of a range on all sets twice with matching setup and recovery. Confirm one load step and a return to the bottom of the range. Try Lats + Side delts and verify that Friday row volume shifts to pulldowns. Try Off and verify the abandoned direction disappears. Try Arms + Biceps and verify the overlap is prevented.
4. **Skill changes.** Two clean 10-second hold checks, two balance checks with at least four stable entries out of five and controlled exits, or two recovered visits of four assisted singles can justify a small new challenge. Changed leverage, assistance or skill stage needs a separate baseline. The app does not silently convert seconds or assistance between variations.
5. **Safety and persistence.** Report pulling pain after an earlier form reduction on another pulling lift. All related work should pause until manual release. Try reducing the station limit below a previously logged General pull-up. Preserve history and hold the next load. For pushing, check two recovered assisted visits, explicit clearance and light re-entry. A protected handstand return should require one supported effort. Check reloads, workout cancellation, reordered supersets, split sessions, edits, exports, offline use and JSON restore.
6. **Classic regression.** Load a pre-v52 plan with blank range and assistance. Check ordinary Quick log credit at weeks 5 and 9. Repeat with a lighter set, a harder set and a planned-weight miss followed by the lower-load offer. Confirm the original grade, next dose and review behavior. Try weighted pull retests below four reps and above eight.

## Code map

| Area | Files |
| --- | --- |
| Templates, weekly targets, evidence and recovery | [adaptive.js](../web/adaptive.js), [engine.js](../web/engine.js) |
| Setup and goal settings | [studio.js](../web/studio.js), [app.js](../web/app.js), [pathways.js](../web/pathways.js) |
| Logging, measured attempts and saves | [track.js](../web/track.js), [quick-log.js](../web/quick-log.js), [session-ui.js](../web/session-ui.js), [measures.js](../web/measures.js), [integrations.js](../web/integrations.js) |
| Scheduling, roadmap, review and progress | [workouts.js](../web/workouts.js), [coach.js](../web/coach.js), [review.js](../web/review.js), [navigation.js](../web/navigation.js) |

## Verification

Run the [full verification list](../COACHING.md#verification) from the repository root. The shorter path below covers the new engine tests and the entire interaction suite.

```sh
npm run build
node tests/per-set-targets.mjs
node tests/adaptive-skills.mjs
node tests/adaptive-goals.mjs --all-cycles
npm ci --prefix tests/ui --ignore-scripts
npm run test:ui
```

### Local results with Node 24.22.3

| Check | Result |
| --- | --- |
| Build, syntax and whitespace | Passed |
| Verification commands in the training guide | 44/44 passed, including offline, storage, simulator and calibration holdouts |
| Interaction suites | 26/26 passed, including three new Adaptive suites |
| Adaptive layout and test schedule | 284 valid level/direction combinations checked in weeks 1, 4, 12, 15 and 16 |
| Full Adaptive cycles | 30 levels with General on the opposite side, 480 simulated weeks, 120 successful reviews and 30 rollovers |
| HSPU example | All 48 session set totals, weekly rep targets, both earned depth changes and a failed trial checked |
| Chromium | 30 screen captures at 320 and 390 CSS pixels in light and dark mode. No measured overflow, page errors or selected programming/priority button contrast failures |

The level matrix and full-cycle checks cover different questions. The matrix checks generated plans and test placement. The cycle tests feed synthetic successful sessions and recovered mornings through the engine. Separate tests exercise misses, lighter work, missing checks, interrupted sets, pain pauses and skill failures.

**Regression checks worth keeping.** A first UI pass exposed a naming collision that hid the missed-rep load offer. The tracker helper now has its own name. The final tests also cover the week 15 taper, a saved dual-goal trial, protected returns, and retained loads above a newly lowered station limit.

**Scope of evidence.** The checks use fictional data. They verify software behavior. They cannot establish that this dosage is optimal for an individual. Browser checks cover Chromium with simulated mobile screens. Actual phones, live accounts, external training services and production are outside this run.
