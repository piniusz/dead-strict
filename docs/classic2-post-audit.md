# Dead Strict · Classic 2.0 follow-up to fe742ea

Review the prescriptions and saved results on `feat/classic-2` before merging. Treat the week-by-week gains as fictional test inputs. For each issue, report the first affected week, exercise, exact settings, recorded sets, expected and actual next visit, and whether reloading changes it.

## Reference athlete

Use three days per week, 90 kg, wall partials, General pulling, Arms and Shoulders, a 1 kg vest step and a 15 kg limit. Test two wall reps at a 12 cm head target. Test eight shallow box reps at a 12 cm deficit and five deep box reps at 22 cm, both at bodyweight with a one-second pause. A smaller wall number and a larger box deficit make the movement harder.

For the improving simulation, confirm recovery after each workout and add one rep to each test in weeks 4, 8 and 16. Log the displayed reserve except for four singles at a newly earned wall depth. Record two reps in reserve on the first and last of those singles. RIR means clean reps left in reserve.

| Week 14 | Wall head target | Shallow box | Deep box |
| --- | --- | --- | --- |
| Cycle 1 | 2/2/1/1 at 11 cm | 3 × 8 at bodyweight | 3 × 3 at +3 kg |
| Cycle 2 | Three singles at 9 cm, one double at 10 cm | 3 × 10 at bodyweight | 3 × 4 at +7 kg |
| Cycle 3 | 2/2/1/1 at 8 cm | 3 × 10 at +1 kg | 3 × 5 at +11 kg |

Cycle 2 ends partway through a depth change. Only 10 cm is established for every set. The closing review preserves the split. Cycle 3 first loads shallow box in week 5 at 3 × 8 with +1 kg.

## What to check

| Item | Expected behavior | Regression suite |
| --- | --- | --- |
| 1 · Reserve evidence | At least two readings at or above the benchmark can expose optimistic RIR. Clearing a conflict and raising confidence need two exact readings with median error below one rep. A conflict with zero successful checks survives rollover. | classic2-retests |
| 2 · Interrupted ramps | After a successful Explore, a Hold on the first two-set Establish repeats two top sets. A Hold on a third top set after a clean pair repeats the pair. A safety reduction still takes precedence. An all-set microload can repeat after a reserve Hold. | classic2, classic2-weighted |
| 3 · Skill checks | Week 1 is the baseline. A carried or skipped week 12 leaves the week 8 and week 16 test pair intact. A held fresh check breaks the pair. | classic2-skills |
| 4 · Deep box reserve | At +3 kg in week 11, estimated capacity is about 5.7. Rounding down after reserving two gives three reps. Recording 3 RIR on deep first sets from week 9 supports four reps at +3 kg. Both paths retain 2 RIR through week 14. | classic2 |
| 5 · Wall grade | Four clean singles at 11 cm with 2/2/2/1 RIR earn Progress. Doubles need two recovered visits with adjusted first RIR and last RIR both at least two, and no lower rating in between. | classic2 |
| 6 · Reviews | With flat tests at 2/8/5 and estimates of 4/10/7, the discount rises from one to two. Week 12 says Repeat and explains the hold. Accurate flat tests keep zero bias and give a plateau message after three comparable results including the baseline. | classic2-retests |
| 7 · Isolation | The standard three-day plan builds curls from 4 to 5 to 6 to 7 weekly sets across loading weeks. Triceps get four, lateral raises four or up to six after week 4, rear delts two. All use 2 RIR. The existing wall plus weighted chin specialization with both priorities can reach 7/7/10/5 and 0–1 final RIR. Recovery and taper doses use previous work capped at opening volume. | classic2-isolation, imported by classic2 |
| 8 · Friday safety | Discomfort, a form break, a pain stop or an unanswered check holds the next primer. Resolve its own check and complete a later regular Monday with normal recovery. An on-time clean check keeps the ordinary preview. A late check alone cannot restore the primer. | classic2 |
| 9 · Layoff | Compare reopening 20 and 21 days after closing. At 21 days, heavy and volume work use two sets at 3 RIR with the lower of the adjusted carry and tested start. Re-enter isolation weights. After normal recovery, week 2 resumes three sets. Check Adaptive and Classic 2.0. | adaptive-continuity |
| 10 · Skills | Two comparable 10-second checks support a 0.5 cm lean step at 5/8/8 seconds. A discrete shape requires two 12-second checks and builds 3/8/8 → 4/8/8 → 5/8/8 → 5/5/8 → 5/5/5. Both require two recovered 3 × 8-second visits. A stable or improved assisted double continues work at tested support. Lighter support requires three tested reps. | classic2-skills |
| 11 · Later cycles and smaller fixes | Verify the equipment, closing prompts, back-offs and rep transitions below. | classic2, classic2-retests, classic2-weighted, classic2-skills, adaptive-continuity, UI classic2-sets |

### Additional cases for item 11

- After two clean shallow 3 × 10 visits with estimated capacity of 13 or more, check a vest trial. If wall or deep box earns a new trial that week, shallow waits. Log Friday before Wednesday, reopen, and check that only one new pressing trial appears.
- At a fixed, unavailable or exhausted vest, deep box reps can build to eight. Check the first increase beyond 3 × 5 and a weaker retest.
- A closing review recommends updating the wall baseline at two centimetres of established progress or eight test reps. The deep box prompt starts at ten bodyweight test reps. The app keeps the current benchmark until the athlete changes it.
- Heavy weighted Explore uses three-rep back-offs when the estimated cost exceeds one rep. At a smaller cost, low first-set reserve offers a change from four to three reps on untouched back-offs. Check accept, undo, a missed top set, and a missed back-off. The original targets stay in the log.
- Five bodyweight singles regroup into 2/1/1/1 before a sixth rep is added. A weighted exercise with zero added load reads Bodyweight.

## Questions for the programming review

1. Does the reserve rule give enough deep pressing work when the athlete can complete three clean reps but a fourth would leave under two in reserve?
2. Do two strict checks before doubles balance fatigue and specificity for an athlete whose final single often reaches 1 RIR?
3. Is the difference between normal shoulder work and the weighted chin specialization justified by total pressing exposure?
4. Which change would you prioritize after three comparable flat tests with good recovery? Give the dose, expected benefit and cost.

The simulations verify prescription logic and carryover. They cannot establish real training outcomes, equipment comfort or physical Android behavior.
