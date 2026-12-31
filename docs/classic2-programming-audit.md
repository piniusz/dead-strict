# Dead Strict · Classic 2.0 programming review

**Review only.** Assess the programming in [fe742ea](https://github.com/piniusz/dead-strict/commit/fe742ea680f3e801732614e21c8a121550255b5e) on [feat/classic-2](https://github.com/piniusz/dead-strict/tree/feat/classic-2). Leave main and production untouched. The [technical audit](https://github.com/piniusz/dead-strict/blob/feat/classic-2/docs/classic2-technical-audit.md) covers software reproduction and storage.

**Please assess stimulus, fatigue, exercise transfer and the quality of the evidence required for each increase.** For each concern, give the athlete profile, the week that exposes it, your proposed prescription and the trade-off. Separate safety or progression blockers from coaching preferences.

## Four decisions to review after the 06cac10 audit

The original improving cycle below is unchanged. The new rules concern interrupted training, equipment changes, deeper-than-planned reps and a pain stop during practice.

| Scenario | Prescription to assess | Coaching question |
| --- | --- | --- |
| 21 or more days between cycle close and reopening | Use the easier of the test-based start and the last working load adjusted for current bodyweight. At 90 kg both heavy lifts ease back. The two volume lifts stay at their earlier weights. | Should a layoff also reduce the number of volume sets on the first visit? |
| Vest switch during a split | In the 2.5 kg minimum vest example, two sets of four at +2.5 kg followed by three at BW become 4/4/3 at BW. The athlete already completed this at BW. A weak test can still cap it. | Does preserving the earned rep count give enough stimulus when the vest is unavailable? |
| Week 7 top set touches the floor | A clean floor rep satisfies the 11 cm target. After the successful week 8 retest, prescribe two singles at 11 cm and two doubles at 12 cm. Keep the floor rep out of the exact 11 cm calibration. | Is one additional harder set a suitable increase after an unexpectedly deep single? |
| Pain stop on Friday practice | Keep the practice log. Hold further optional singles until a later regular wall visit and its morning check are clean. Other symptom precautions still apply. | Is that enough evidence to reintroduce the two easy singles? |

In the break simulation the athlete uses 1 kg increments and closes with **Keep current test**. From day 21 the heavy chin-up and dip return to +30 and +25 kg respectively. In Adaptive the volume pair stays at +21 and +17 kg. In Classic 2.0 it stays at +22 and +14 kg. A break alone cannot justify adding weight.

## What was programmed

A harder setting normally starts with one top set (**Explore**). Keep the remaining sets at proven difficulty. Each recovered visit moves one more set to the new setting (**Establish**). Once all sets use the new setting, **Consolidate** that work. The original setup remains the retest benchmark.

- One new trial per direction per week. An existing transition can continue alongside another lift. Weeks 13 and 14 allow more reps and completion of an existing transition. Week 15 tapers and week 16 retests. Week 12 stays a working week unless at least two movements show repeated declines.
- The model estimates kg or cm per rep from comparable training. Hardware determines which targets are selectable. Reject jumps estimated to cost more than two reps. A weight increase costing up to half a rep goes to all sets. A jump under 2.5% of bodyweight plus added weight can also go to all sets when estimated cost is at most one rep. Depth still uses a staged transition.
- A clean staged first set with at least two extra RIR above the goal, the rest of the prescription completed and recovery confirmed can move directly to all sets next visit. That shortcut changes the number of harder sets. The next increase in load or depth must be earned separately.
- An isolated first-set trial miss with successful back-offs holds the lift. Return to the proven setting. A missed back-off, broken form, symptoms or a failed regular dose follow their own effort and safety rules.
- A vest starts at the lightest wearable weight and advances in balanced increments within the configured limit. Between two positive weights the default minimum change is 3 kg. Removing the whole vest is allowed when mid-session changes are enabled. Disabling changes keeps one weight for the visit.

These cutoffs are coaching choices for review. The simulations show what the app prescribes. They cannot establish the training effect or the accuracy of an individual athlete's RIR.

## Reference athlete and actual first cycle

Three training days, Classic 2.0, wall partials, General pulling, Arms and Shoulders, 90 kg, 1 kg vest step and a 15 kg limit. Assume the first 1 kg is wearable. All baseline box work is bodyweight with a one-second pause. The wall maximum is two at a 12 cm head target. The shallow box maximum is eight at a 12 cm deficit and the deep box maximum is five at 22 cm.

The simulated athlete completes the prescription, reports the requested RIR, confirms recovery on a later morning and gains one rep in each retest. These gains are inputs to the simulation. The table shows pressing only. A smaller wall number is harder. A larger box deficit is harder. Slashes separate successive sets and BW means bodyweight. Test rows show the fresh tests that replace normal work.

| Week | Day 1 · wall head target | Day 2 · 12 cm box | Day 3 · wall practice | Day 3 · 22 cm box |
| --- | --- | --- | --- | --- |
| 1 | 3 × 1 at 12 cm | 3 × 5 BW | 2 × 1 at 14 cm | 2 × 3 BW |
| 2 | 4 × 1 at 12 | 6/5/5 BW | 2 × 1 at 14 | 3/3/2 BW |
| 3 | 5 × 1 at 12 | 6/6/5 BW | 2 × 1 at 14 | 3 × 3 BW |
| 4 | Test 3 at 12 | Test 9 BW | — | Test 6 BW |
| 5 | 2/1/1/1 at 12 | 3 × 6 BW | 2 × 1 at 14 | 3 × 3 BW |
| 6 | 2/2/1/1 at 12 | 7/6/6 BW | 2 × 1 at 14 | 3 × 3 +1 kg |
| 7 | 1 at 11, then 2/2/1 at 12 | 7/7/6 BW | 2 × 1 at 14 | 3 × 3 +1 kg |
| 8 | Test 4 at 12 | Test 10 BW | — | Test 7 BW |
| 9 | 2 × 1 at 11, then 2 × 2 at 12 | 3 × 7 BW | 2 × 1 at 14 | 3 × 4 +2 kg |
| 10 | 3 × 1 at 11, then 1 × 2 at 12 | 8/7/7 BW | 2 × 1 at 14 | 3 × 4 +2 kg |
| 11 | 4 × 1 at 11, 2 RIR | 8/8/7 BW | 2 × 1 at 13 | 3 × 4 +3 kg |
| 12 | 4 × 1 at 11, 2 RIR | 3 × 8 BW | 2 × 1 at 13 | 3 × 4 +3 kg |
| 13 | 2/1/1/1 at 11 | 3 × 8 BW | 2 × 1 at 13 | 3 × 4 +3 kg |
| 14 | 2/2/1/1 at 11 | 3 × 8 BW | 2 × 1 at 13 | 3 × 4 +3 kg |
| 15 | 2 × 1 at 13 | 2 × 4 BW | — | 2 × 2 BW |
| 16 | Test 5 at 12 | Test 11 BW | — | Test 8 BW |

**Wall decision.** The first two four-set visits starting with a double earn the week 7 trial if the model supports it. The successful trial survives week 8. At the new height the two full four-single visits must both support at least 2 RIR before doubles. An isolated optimistic single cannot unlock doubles. Friday practice uses a separate log and stays two centimetres easier than the established working height. A week 11 preview may show 14 cm until the first full Monday at 11 cm is confirmed. Practice can be skipped if tired.

**Shallow decision.** At the latest tested 10RM, 3 × 8 protects two reps of reserve. Week 16's 11RM is unknown in week 13. When the athlete instead reports 3 RIR on the first sets in weeks 10–12 with successful recovery, the tested alternative gives 9/8/8 and 9/9/8 in weeks 13 and 14. The cap is 3 × 10.

**Deep decision.** Two recovered three-set visits with at least three reps per set and sufficient predicted capacity permit a load trial. At the initial estimate of 2.5 kg per rep, +1 kg costs about 0.4 reps. The athlete keeps the vest on across all sets. The week 8 gain supports four reps at +2 kg. Changing the first wearable weight, measured response or reserve changes this example.

**Total fatigue.** General pulling and muscle priorities remain in the plan. With the reference athlete's recovery the week 5 direct set targets are seven biceps, seven triceps, ten lateral-delt and five rear-delt sets. The last isolation set can reach 0–1 RIR. Assess the triceps and shoulder contribution of all pressing before endorsing those targets for a two-rep wall athlete.

## Flat-retest challenge

The test holds actual maximums at 2 / 8 / 5. In the optimistic version, first-set reps plus reported RIR imply 4 / 10 / 7. The software compares at least two eligible readings to a comparable fresh test. A harder first set can provide a conservative lower bound. Easier work cannot prove performance at the test setting.

| Evidence | Observed outcome |
| --- | --- |
| Accurate readings and unchanged tests | Zero discount. RIR confidence reaches High after two agreeing checks. |
| First optimistic block, flat week 4 | Discount 1 RIR and hold new trials. |
| Same error, flat week 8 | Discount 2 RIR. Wall remains singles at 12 cm and both boxes stay at BW. |
| Same error through closing review | Next cycle begins with the two-rep discount. It does not keep accumulating. |
| Later accurate block and matching test | Clear the discount. Previously logged values remain unchanged. |
| Missing morning checks, flagged, stale or submaximal test | Exclude unreliable evidence from recalibration. |

The discount concerns confidence in estimated reserve. Repeating one setting does not identify the kg-per-rep or cm-per-rep slope. The test checks those rates separately. A poor objective test can still require easier work even when its quality excludes it from RIR calibration.

## Three consecutive cycles

The improving example below uses the same athlete and one additional rep per scheduled test at the original settings. These are week 14 prescriptions, followed by the closing review and restart.

| Cycle | Wall at week 14 | Shallow box | Deep box | Next opening wall work |
| --- | --- | --- | --- | --- |
| 1 | 2/2/1/1 at 11 cm | 3 × 8 BW | 3 × 4 +3 kg | 2/2/1/1 at 11 cm |
| 2 | 3 × 1 at 9 cm, then 1 × 2 at 10 cm | 3 × 10 BW | 3 × 5 +6 kg | Same mixed dose. Fully established height stays 10 cm. |
| 3 | 2/2/1/1 at 8 cm | 3 × 10 BW | 3 × 5 +10 kg | 2/2/1/1 at 8 cm |

A separate flat-test matrix ran 18 pairings for three consecutive cycles each, reloading after each review. It covered all goal levels and General across two-, three- and four-day schedules. The matrix checks usable prescriptions and continuity. It supplies no evidence that a specific volume or rate of progression is optimal.

## Other goals to audit

| Goal | Progression and question for review |
| --- | --- |
| Weighted pull-up, chin-up and dip | Heavier work builds to 3 × 4 twice and volume to 3 × 8 twice. A mixed heavy example is +33 × 3 then two sets of four at +30. Should the back-offs retain four reps when the first set costs more than predicted? |
| Planche and front lever | Two clean 10-second tests and two recovered 3 × 8-second visits can earn a harder shape or a 0.5 cm lean step. The harder hold goes 5/8/8, 5/5/8, then 5/5/5 seconds. Add one total second at a time. Is the next shape too large for any transition? |
| Assisted one-arm pulls and 90° push-ups | After two recovered visits of four clean singles, move one single at a time to an explicitly identified lighter support. Require the weaker side or a complete movement. A further support change needs a new baseline. |
| Balance, strict technical work and timed support | Use measured attempts, exits, complete reps or stable time. These goals have no automatic RIR shortcut to a harder skill. |
| Bodyweight strength, General and accessories | Use evidence-supported reps or double progression. Review cumulative elbow and shoulder work, exercise order and the interaction with specialization. |

**My assessment.** The most important follow-up is the fatigue cost of direct arm and delt work alongside three pressing exposures. Second is the reliability of two RIR estimates on inverted singles. Third is the vest and system-mass threshold on box work, where feet carry an unknown fraction of bodyweight. Those are the first three assumptions I would challenge with real logs before changing the weekly structure again.
