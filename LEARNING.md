# Dead Strict learning layer

## Phase 1 — exercise identity

The 54 catalog IDs are frozen. Phase 6 adds an advisory review entry point.
The asset packer includes all files under web, so a build includes catalog.js
and changes the service worker build hash. The current engine, safety checks,
log keys and prescriptions remain unchanged.

Run `node scripts/test-catalog.mjs` from the repository root with Node 24.
The test exercises the real plan generators with synthetic inputs. It checks
the goal and stage grid, old templates, current plans, substitutions, practice,
benchmarks, the elbow protocol and transitions in both directions between
historical and current views. Generated pairs are examples of the engine's
output, not a finite list of all possible numeric loads or user text.

### Contract

- **ID = movement, plus a stage only when the stage changes the joint
  profile.** Never assign a new ID for a load level, role or program context.
  The deliberate exception is the return-to-pulling barrier below.
- The 54 Phase 1 IDs are frozen. Never recycle them. Preserve previous names in each entry's frozen
  `aliases` array. Labels must be unique across names and aliases.
- Import `catalog`, `resolveExerciseId` and `resolveExercise` from
  `web/catalog.js`. Pass a log with its snapshot, a plan row, a benchmark
  descriptor, an imported title record or a (name, note) pair. Use the
  whole log to preserve actual depth. For a test, supply its original
  `movement` key alongside the result fields. Unknowns return null.
  Never look up a historical record by today's position or rewrite its key.
- Strict, weighted, easy and two-arm pull-ups share `pull-up`. The same
  applies to chin-ups and to parallel and weighted dips. On the added-kg
  axis zero means bodyweight. Missing load or unmeasured assistance does
  not establish zero added kg. Explicit feet-assisted movements remain
  separate because assistance is unquantified. Preserve grip, actual
  assistance, original role, setup and eligibility separately.
- Each entry has a family and an ordinal stage. Normal chains start at 1.
  Singleton families default to the ID and stage 1. Stage is only comparable
  within the same family and return status. It is independent of the
  engine's programming stage. The two-arm foundation for the one-arm goal
  keeps its ordinary pull-up identity. The one-arm chain starts at assisted
  singles. Pike, depth-based wall presses and full ROM form the wall chain.
  Unweighted and weighted variations of the same movement share a stage.
  `chain(family)` lists ordinary entries in stage order.
  `chain('pull-up', { returnOnly: true })` lists only the return stages.
- **Return barrier.** All five return drills have dedicated IDs, family
  `pull-up` and `returnOnly: true`, with stages 0–4 matching the engine.
  Even Bodyweight pull-up in this protocol stays separate from Strict
  pull-up. Never pool return observations with healthy pulling. Other
  assisted re-entry or rehab context still requires the log flags.
- Role is a default only. Two-arm pull-ups can be support work even though
  the catalog default is main. Classify performed work from its original
  context. Box volume and strength share an ID and vest axis. Preserve the
  test key and deficit for comparisons. A box benchmark converted to a wall
  press keeps its old test key but records the transition in `wallSlot`.
- Shoulder, elbow and wrist weights are provisional 0–1 exposure multipliers.
  Later joint accounting must scale with actual load, including bodyweight
  where applicable. These weights are neither force estimates nor clearance
  thresholds. The zero-set rehab placeholder never earns work sets.

### Signed wall depth

`resolveExercise` returns `{ id, depthCm, depthSource }`. For `wall-hspu`
the axis is `depth-cm`, following `signedWall`. A positive value is a head
target above the hands, zero is floor level and a negative value is a
deficit. A full-ROM label or explicit full confirmation selects the separate
`wall-hspu-full` stage. A deficit alone does not establish full ROM.

Use logged modelValue with its depth model's partial flag first. Then use
signed depth, unsigned wallDeficit converted to negative, or the prescribed
model.next with its sign reversed. Only then parse a leading setup or old
test note. A missing depth stays null. A prescribed or note-derived depth
is not evidence that the athlete actually achieved it.

## Phase 2 — read-only ledgers and data quality

The pure learning modules are isolated from workout decisions. Phase 6
binds the reports to a separate dialog in web/learning-ui.js. The Node adapter loads the existing engine functions without
modifying engine.js. There are no writes to the training state or the backup.
After `bash scripts/build.sh`, run `node scripts/test-learning.mjs`,
`node scripts/test-continuity.mjs` and `node scripts/test-learning-storage.mjs`
to reproduce the synthetic checks.

```js
import { doseLedger, outcomeLedger, dataQualityReport } from './scripts/learning-node.mjs'

const weeks = doseLedger(state)
const periods = outcomeLedger(state)
const quality = dataQualityReport(state)
```

All three functions accept one plan or an export with `active` and
`saved` entries containing `state`. The report automatically
runs the catalog audit if any plan has logs. The audit visits logs,
snapshots, tests, imports and retests, listing missing names separately
from unknown labels. A snapshot belongs to its log. Retests also trigger
the audit on their own. Use the Node adapter's `auditExport` for the
engine-bound audit. Each benchmark includes its plan ID, original key and
`identitySource`. Direct labels take precedence, including unknown labels.
For unnamed v34 Week 4, 8 and 16 retests only, use the stored cycle's
movement index at that week with its own configuration and matching
baseline. Reject missing slots, mismatched weeks, impossible days and
conflicting load or setup evidence. A weighted retest can change grip.
A grip on an unweighted candidate prevents reconstruction. A valid match is marked
`reconstructed`. Reconstruction cannot prove the original setup if the
configuration was edited in place. Never borrow another plan's configuration.
Unresolved records stay unnamed or unknown. A confirmed match can support
the same lift and test key, including Week 16 without a Week 17 test.
Pending and skipped tests provide no capacity. The report
does not collect data in the background.

For a future local audit run
`node scripts/learning-report.mjs /path/to/setform-YYYY-MM-DD.json`.
The CLI exits nonzero for unknown or unnamed records. Run it outside
the app, keeping private backups and report output out of source control.

### Cycle continuity

- Read plans in order of first workout date. Use `planId` or
  `learning.planId` when supplied. Otherwise derive an analysis ID from
  the model cycle and first date, adding a suffix on collision. A source
  record is identified by plan ID and original week-day-slot key. A
  corrected first workout date can change a derived ID.
- Equal explicit IDs identify copies. For legacy plans in the same cycle,
  require the smaller snapshot's records to be present in the larger one.
  Compare position, workout date and exercise name, falling back to the
  recorded timestamp or exact record for undated entries. Fully undated
  plans require matching logs and analysis metadata. Keep the most logs,
  then prefer active, then the newest save. Coverage lists omitted sources
  in `duplicates`. This is a snapshot selection rule. It never merges
  edits or writes back to the export.
- Keep local weeks intact. `sequenceWeek` and `sequenceStart` continue
  from the last observed four-week block, including early restarts.
  Ordered, non-overlapping plans share dose history, exposure dates,
  comparable setup references and the previous period's entering trend.
  Missing or overlapping dates, or a gap over 21 calendar days, break
  continuity. The provisional limit allows an omitted deload. Compare
  against the latest end seen even when a plan is nested inside another.
  Restart dose, spacing, setup and trend memory without dropping historical
  period output or treating a restart as post-deload. A single legacy wall track can progress in depth. Phase 4A separates
  distinct targets and slots as described below. Vest progression alone
  does not reset a comparable series. Keep the original
  benchmark key for evidence lookup.

### Dose and context

- A session is one week-day. Within a pattern, multiple exercise slots
  count as one exposure. Dates are workout dates, never submission times.
  Calendar gaps × 24 approximate hours. Missing, reversed or conflicting
  dates break the sequence. Unknown set counts retain a potential exposure
  but break its timing chain. Ignore malformed or out-of-cycle week keys. Do not fit recovery intervals from these estimates.
- Each positive number in actual reps or seconds counts as one performed
  set. When actual is blank, completion may confirm the snapshot set count,
  marked inferredSets. A checkmark alone is insufficient. Neither a missing
  log nor an unreviewed import means skipped work. Attach last RIR to
  the last positive set, even if a trailing zero is present. A blank
  actual load may fall back to a recorded non-depth model load.
- hardSets counts measured RIR 0–4 plus `boundedHardSets`. For straight
  sets assume later RIR cannot exceed first RIR at the same load with at
  least as many reps. Treat a single logged load as constant unless mixed
  work is indicated. Require actual reps, first RIR 0–4, no rep drop below
  the first set and no contradictory easy endpoint. Skip the bound for
  timed, modified, resumed or rehab snapshots. This is a counting assumption.
  `zoneSource` marks each inferred set as `boundedByFirst`. Its exact
  effort band stays unknown and it earns no measured RIR coverage. Preserve
  raw endpoints including 5+. Never interpolate. With 5,5,5,5 reps and
  endpoint RIR 2 and 1, both bounds are four, with two inferred sets.
  hardSetsUpper adds only remaining unknowns, or is null for unknown
  volume. Accessory totals stay keyed by exercise ID.
- jointSets is performed sets × joint weights. jointLoad also scales system
  load by (current bodyweight + external kg) / initial bodyweight, or by
  external kg / initial bodyweight for implements. Bodyweight skills use
  the bodyweight ratio. Bands and unloaded motion use only the proxy.
  Neither assistance nor the fraction of bodyweight on the hands is
  measured. Mixed or missing kg are flagged and omitted from load sums.
  Caps are shared across patterns. No caps are invented. Never treat these
  proxies as safe loads.
- Raw work and symptom costs survive every exclusion. Return-only IDs,
  protected returns, elbow holds and rehab stay outside healthy comparisons.
  The current elbow hold is a conservative fallback because the app has
  no dated history of every hold. A pulling restriction does not exclude
  unrelated pressing. Deficit is an optional nutritional context, never
  inferred from weight loss or an HSPU deficit.
- Optional analysis inputs live under state.learning. The settings form writes only shared preferences. Priority is an ordered list. sessionMinutes, availableDays
  and jointCaps are budgets. Only availableDays defaults to c.days. Weekly
  overrides and assigned weekly hard sets can be supplied as below.

```json
{
  "priority": ["vertical-push", "vertical-pull"],
  "sessionMinutes": 55,
  "availableDays": 3,
  "jointCaps": { "elbow": 15 },
  "weeks": {
    "4": { "dose": { "vertical-push": 10 } },
    "5": { "dose": { "vertical-push": 12 }, "deficit": false }
  },
  "sessions": { "5-1": { "patterns": ["vertical-push"] } }
}
```

These are fictional inputs. Weekly fields also accept rehab, returnToPull
and setupChange. Store the assigned baseline through deload weeks. A change
requires adjacent known assignments, allowing a single omitted scheduled
deload between loading weeks. The changed week has age zero.
Missing assignments leave change direction and age unknown. Previous
observed hard-set ranges remain separate. Rest, Light or explicit skip
choices with no logged or supplied pattern remain unassigned.

### Phase 2.1 evidence boundaries

- In each period, `volume[pattern]` reports loading weeks. Assigned hard
  sets, snapshot set targets, confirmed performed sets and `boundedHardSets`
  stay separate. `loggingCoverage` is the lower bound of assigned hard sets
  accounted for by confirmed work, capped at one. Without a positive
  assignment it is null. A gap is unaccounted work, never evidence of a
  successful dose. An explicit skip names a session. Its set count stays
  unknown because the saved choice does not specify a quantity.
- Weekly context survives without exercise logs. A return stage, pulling
  rehab placeholder, pulling hold, override, post-pause re-entry or bridge
  protects the pulling patterns for that block. Use the engine's recovery
  status immediately before the session. A pulling restriction alone does
  not protect pressing. The unloaded placeholder contributes zero sets,
  exposures and joint load even with stray reps. Retain any reported
  symptoms. A symptom-free placeholder needs no morning check.
- Compare stage and setup within the scheduled track (fallback day and
  slot). Only the changed series gets the setup flag unless a week-level
  override applies. **Before pulling experiments**, separate volume and
  strength roles or validate the conversion rate. Pooling both can create
  spurious progress when their loads differ and the kg-per-rep prior is off.
  This release leaves the combined pulling series descriptive.

### Settings persistence and Phase 6

The local save/read and two-device sync tests preserve `state.learning`
on active and saved plans through the real sync code and Worker with a
local SQLite stand-in for D1. No live account was used. At rollover,
`prepareBlockReview` keeps the full archive and copies only priority,
sessionMinutes, availableDays and jointCaps into the next cycle. Creating
a new plan from baseline tests uses the same deep-copy helper. Weekly
assignments, session context, plan identity and any other fields stay
with the original cycle. Legacy plans require no migration.

### Outcomes

- Each four-week period has shared costs and budgets plus separate lifts
  by ID and setup. Keep original test key, grip, support and hand height.
  Use observationReason, then reject protected, nonstandard, mixed, Light,
  unanswered outcomes, undated or unmodelled work. A clean first set
  remains eligible after an explicit target miss (`complete: 'no'`).
  Dropping these misses would hide declines. Keep one point per session and
  lift. Exclude deload and the first week after an assigned dose change.
- Raw capacity is first reps + first RIR. Use the first eligible snapshot's
  rate (engine conversion in kg or cm per rep) and difficulty as the fixed
  series reference. Add (observed difficulty − reference difficulty) / rate.
  Pull difficulty includes bodyweight. Wall difficulty negates signed depth.
  Box difficulty is vest kg at a fixed setup. Never regress on rollingCapacity.
  Benchmark capacity is separate supporting evidence, never a substitute
  for a missing training slope. **Known limitation** — planche, front-lever
  and handstand holds have no capacity series in the MVP. Their logged
  exposure and symptoms remain visible. Unsupported lifts get no rep slope.
- Fit least squares against elapsed weeks using raw normalized observations.
  Fewer than two distinct dates yields null. The four-week equivalent is
  a scaled slope, not a measured four-week gain. slopeSE is the within-period
  residual standard error of the weekly slope with at least three points.
  Between-period uncertainty, equivalence and decision rules wait for later
  phases. enteringTrend records the previous comparable block only.
- Report `loadingWeeksObserved` and `partial` for the program and each
  lift/setup. Require dated positive work in all three loading weeks.
  `usableWeeks` shows which of those weeks contributed capacity. A washout
  week can document work without contributing a point. Expose `df` (residual
  degrees of freedom), `sxx` (sum of squared centered week offsets) and
  `spanWeeks`. Two dates can give a descriptive slope but no residual SE.
  Partial and protected series cannot seed a reference, bodyweight comparison
  or entering trend. Their healthy weight is zero, as is an unavailable slope.
- Use loading-week weigh-ins, falling back to logged model snapshots and,
  for the first block only, the cycle baseline. Weigh-ins have week precision.
  A repeated snapshot or carried deload measurement adds no independent
  reading. Track these separately under `carriedWeeks`. When all three loading
  weeks carry the deload value, use it once as `sustainedDeloadKg` for comparison
  without adding a weigh-in. Otherwise a complete, unprotected block without
  a mean retains the previous adjacent comparison weight. A partial or
  protected block breaks the chain. Flag a change above 2 kg between blocks
  or a non-reversing endpoint shift above 2 kg across two or three readings.
  A deload spike followed by a return to baseline is ignored. Each bodyweight, stage or
  setup flag halves descriptive weight. These are provisional heuristics.
  Budget failures remain separate. No learned actions or weighted scores exist.
- Count distinct sessions per strain, joint, reserveDrop and verdict signal.
  A Pause, two joint-flag days, two reserve-drop days or an exceeded shared
  cap flags the period. Missing loads matter only for configured caps
  on exposed joints. An unknown exercise may affect every capped joint.
  A partial program period, invalid or missing morning answer or unconfirmed
  non-skipped retest makes the budget unknown unless already over budget.
  Existing safety gates always prevail.
- `costs.events` keeps pattern and reported joint location together on
  each exercise event. `byPattern` and `byLocation` count distinct sessions
  per signal within each bucket. A session may appear in several buckets.
  Never add the buckets to recover program totals. Missing locations remain
  `unreported`. Readiness without a known pattern remains `unassigned`.
  The program budget is still descriptive. Phase 5 decides how attributed
  costs affect experiments, subject to all existing safety constraints.

### Synthetic audit and logging friction

The Track fixture in scripts/test-learning.mjs intentionally leaves the
last morning pending. Three sessions generated 13 exercise logs. All
three have valid dates, paired main-lift RIR and confirmed main setups.
Two have complete morning checks and eligible training observations.
None has measured RIR for every set. The audit resolved all 13 logs,
their 13 snapshots and four tests. Separate fixtures cover saved copies,
imports, unknown names, setbacks, mixed loads and changed setups. These
counts describe tests, not the athlete.

The four proposals below are approved for a separate UI change after
the athlete's first block. Leave logging unchanged during the block.

1. The manual accessory load increment is required for accessoryProgress.
   It adds no independent performance or safety evidence. Show the previous
   valid step as an editable default and ask only on first use or change.
   The current form already prefills it. Avoid adding another confirmation.
2. The required workout date matters. Manual feedback repeats it per lift.
   Reuse one confirmed session date with an edit option. Track already does.
3. Keep target completion, form, slowing, clearance and morning checks.
   They feed verdict, observationReason or safety. A single explicit clean
   confirmation could fill the three manual training answers with individual
   overrides. The separate speed comparison is optional. Preserve its
   Slower signal if simplifying the form.
4. Keep first and last RIR optional. For a single set, one answer could
   cover both endpoints with explicit provenance. Do not add a middle-set
   RIR requirement just to obtain a narrower volume estimate.

## Approved roadmap and architecture

Phases 1–7A are signed off on main at `8c39d52`. Phase 7B is for audit only.
Stop after each phase. The following
contract describes future work as well as current audit criteria.

- **Phase 4 — Fatigue and RIR.** Preserve raw values, use comparable-session
  spread for uncertainty and report accuracy only from paired AMRAP evidence.
  Audit exercise and setup isolation before adding variation metadata.
- **Phase 4A — Execution modifiers and slot purposes.** Data model and
  ledger compatibility only. Preserve historical positional keys and logs.
- **Phase 4B — Cross-exercise strength estimation.** Validate Bayesian
  calibration and initial prescriptions in the Node simulator first.
- **Phase 5 — Adaptive secondary and accessory selection.** Shadow proposals
  only. Change one slot program-wide at fixed weekly sets and frequency.
- **Phase 6 — Unified shadow review.** One comparison table and evidence
  list showing the current plan, proposed swap, 4B starting prescription,
  confidence and rationale. Require explicit opt-in before any change.
- **Phase 5B / later — Volume and transfer.** Deferred until at least
  roughly 8–12 weeks of real logs and validation of a higher-power estimator,
  such as multi-lift pooling or fresh benchmarks across blocks. Chronological
  replay against the existing engine and decision stability checks also
  wait for real logs.

### Slot identity and safety

Within a goal and stage, keep each slot's purpose fixed (`primary`,
`secondary-volume`, `secondary-strength`, `accessory`). Both Box HSPU days
are secondary. Lock the primary during swaps. Only a deliberate goal or
stage transition can redefine purposes. The engine owns graduations such
as full-ROM wall HSPUs. Start a fresh comparison baseline on graduation
and preserve earlier history.

Keep all 54 catalog IDs frozen. Add a base movement only for a genuinely
distinct biomechanical or joint profile that modifiers cannot represent.
Attach execution metadata such as `pauseSec`, `pausePos`, `tempo`, `deadStop`
and `rom` to the base ID. Every modifier change must produce a distinct
outcomeLedger setup. Include slot purpose and physical target so a second
wall day at a different depth cannot enter the primary trend. Preserve
ordinary load progression within a series. Never infer a historical
variation from today's slot or rewrite old logs.

The engine's symptom pauses (discomfort ≥5/10 or worse mornings), elbow
protocol, return stages, vest and station limits and no-cramming rules
always prevail. Lock pulling variations throughout protected return.
Before a swap, subtract the outgoing joint exposure and add the proposed
exposure across the whole week. Check configured caps and symptom history.
Equal sets can raise exposure, for example replacing a Box weight of 0.75
with a wall weight of 1.0 per set for shoulder and wrist.

### Variation and calibration rules

**A. Direct references.** Choose the most reliable relevant reference,
including another secondary movement. A paused deep Box HSPU can use the
same unpaused depth. Require recent, healthy, non-familiarization evidence
on the reference itself. Never chain estimates. Without an eligible
one-hop reference, use a conservative prior and a calibration session.

For weighted pulls, chins and dips use total-system load. Estimate added
load as `(BW + added) * k - BW`, apply a conservative first-session buffer
and round down to available equipment. For bodyweight and depth HSPUs use
rep offsets with uncertainty or a difficulty shift at a fixed setup.
Update from raw reps plus first RIR in native units. Account for changes
in contemporaneous reference and primary strength before updating personal
relationships. Avoid assuming a fixed fraction of bodyweight on the hands.

**B. First-session calibration.** Use the first normal workout instead of
requiring a separate maximum test for every variation. Explicitly tag
calibration and any adjustment after set 1. Keep the actual first-set load,
reps and RIR for calibration. Exclude mixed-load sessions from straight-set
capacity slopes. Conservatively cap day-one upward jumps even at 5+ RIR
and retain the next-morning symptom check. A high reserve never overrides
tendon precautions. Initial adjustments require approval.

**C. Variation-specific RIR.** Separate reliability by exercise and setup,
including execution modifiers. Do not copy regular-lift confidence onto a
new pause or tempo. During Phase 4 audit verify existing setup separation.
Phase 4A must extend those keys before variations contribute evidence.

**D. Familiarization.** Use early exposures for working-load calibration.
Downweight or exclude them only from long-term personal relationships and
transfer history. Never discount raw volume, joint exposure or symptom
costs. Previously learned variations can need less familiarization.

**E. Curated candidates.** Define the base ID, modifiers, intended
limitation, eligible slots, equipment, joint considerations, reference,
evidence quality, calibration method and exit criteria. No arbitrary
modifier combinations. Start with objective divergence (shallow versus
deep Box, Box versus wall), fatigue, reserve and symptom evidence.
Sticking-point tags remain optional on missed or slow sets or at review.
Do not add a mandatory workout field.

**F. Keep the plan when appropriate.** Address safety and recovery first.
Maintain productive work. Investigate technique and setup before proposing
a targeted swap for a persistent limitation. Record the hypothesis, joint
tolerance and descriptive outcomes. Predicting a variation's starting load
does not establish transfer to the primary lift. A single block cannot
prove causality, especially across many candidate comparisons.

### Deferred volume rules

The Phase 3 probe detected zero of 106 above-margin comparisons across
the tested synthetic families and schedules. This describes that estimator
under those assumptions. It does not bound the power of other methods.
Keep the following rules parked outside Phase 5.

- **Volume experiments.** Vertical push only, one experiment program-wide,
   at least one baseline block between experiments on a pattern. Pre-register
   rules and pool repeated comparisons. Use period slopes of raw session
   capacity in reps at a reference setup per lift. Exclude deloads and week
   one after changes. Use session residuals and between-period variance from
   repeat baselines (A–B–A), with fitModel residual SD only a session prior.
   The practical margin is 20% of expected reference progress with a floor
   near 0.5 rep per period. Safety first, then reject any Pause, joint flags
   in at least two sessions or reserve drops in at least two sessions per
   period. Compare progress, then prefer less volume within the margin.
   Require a lower interval bound above the margin to retain an increase.
   Favor upward trials after two flat low-cost periods. Confirm decreases
   over two consecutive non-inferior periods. Respect the prior effective
   minimum and limit consecutive decreases to two. Use priority budgets
   with maintenance for lower priorities.
- **Deferred volume review.** One comparison table and evidence counts per dose.
   Show supported, equivalent, worse, over budget, untested or insufficient
   evidence. Prefer the lowest supported or equivalent dose. No prescription
   changes without explicit opt-in.

## Phase 3 simulator protocol

Use `node scripts/test-simulator.mjs` for fitness-fatigue development.
Only `node scripts/test-simulator.mjs --holdout` runs the separate tissue
family and its disjoint seeds. Reserve that benchmark for verification.
Each family runs eight seeds for each of six profiles over 26 four-week
blocks. The two cooldowns reuse the same 48 fictional athletes per family.
Nothing is fitted to account data or imported by the app.

Fitness-fatigue has a quadratic response with fast fatigue decay. Tissue
tolerance uses saturation, accumulated overload and nonlinear hazard.
For a positive control, even seeds add 0.12 reps/week at the exact optimum
and subtract 0.06 elsewhere in loading weeks. Odd seeds keep the original
curve. Flat periods still suppress progress. These fictional values test
power and false positives. They have no physiological calibration.

Pre-drawn shocks pair policies. Missingness increases with stress and
fatigue. Missing logs still have a training effect. The rebound profile
adds 0.8 observable reps in week 3 only when the previous final loading
week exceeded the optimum before deload. This temporary performance
effect is outside latent capacity. Both setup offsets and rebound apply
before rounding. Reps are integers from 1 to 20 and RIR from 0 to 4.

Each measured week logs wall, shallow box and deep box on separate dates
when performed and reported. The box sessions share wall capacity with
fictional offsets of three and one reps, separate noise and separate setup
keys. Set count and fatigue drive last-set RIR. The Phase 2 ledger scores
all three sessions for costs and volume. Only the wall series is used for
the contrast. A pause or over-budget period invalidates the comparison.
Report overBudget blocks, reserveDrops sessions and missingWashout blocks
separately across all measured blocks. These counts can overlap.

Local weeks 5–8 with a prior assigned week 3 exercise the deload bridge.
Week 4 is recovery. Week 1 after a change is excluded from fitting but
still required for completeness. A missing wall washout log invalidates
the trial even with complete weeks 2–3. With cooldown 1, most A blocks
also have n = 2 and zero residual degrees of freedom because returning
from B changes the dose. Unchanged clean baselines have n = 3. Use a
0.65 rep session SD floor, actual sample spacing and 0.35 rep period SD.

For both observed and latent progress use four times the OLS slope on
exactly the wall sample weeks retained by the ledger. Truth uses pre-session
capacity without fatigue, rebound, reporting bias, noise or rounding.
Compare B minus the mean of adjacent A slopes on both scales. The fixed
expected reference is 4 × 0.12 reps. The practical margin is the larger of
20% of this reference and 0.5 reps per period. Require the entire illustrative
95% interval to clear the margin in one direction. For valid triplets count
a decisive call inside the true margin as a false positive. Above the margin
count every missed correct direction as a false negative, including abstentions.
Shared baselines and repeated athletes preclude treating counts as independent.

The probe alternates 12 and 9 sets with one or two ten-set baselines between
trials. It never adopts a dose. A function policy receives block, previous
target and a copy of observed history. Return an integer target within ±20%
of previous pattern volume and an optional experiment flag. The step applies
before splitting across three sessions. A simulated wall stop (5/10 symptom
or worse morning) cancels both box sessions and remaining work even if
unlogged. Assume fictional clearance between blocks only. No pulling, vest,
station or rehab actions are generated.

Report time outside one set of optimum in non-flat active loading weeks.
Adaptation requires two consecutive uninterrupted blocks within one set
after the week 53 shift. Report unreached cases. Regret alone uses cumulative
four-week latent gains including deloads, comparator minus probe. The oracle
follows the nominal optimum with bounded steps. Negative meanEngineRegret
means the probe outgained the repeated fixed-benchmark engine forecast
[8, 10, 13, 5] under these assumptions. This static comparator cannot
establish an advantage over live coaching. Dynamic replay remains deferred.

## Phase 4 — fatigue and RIR consistency

Run `node scripts/test-fatigue.mjs`. The Node adapter exports
`fatigueReport(input, checkpoints = [])` for the same plan or backup as
the ledgers. It returns one report per plan and block. It never writes to
logs, changes a capacity observation or emits an action. Phase 6 displays its evidence. This phase makes no recovery-time estimate or volume decision.

### Which observations count

For RIR spread and capacity declines, use the Phase 2 lift fit sample keys. This
inherits observationReason, dose washout, deload, readiness and protection
exclusions. Keep only normal dated observations, at most one per date per
setup. Exclude protected series and periods flagged for setup, stage or
bodyweight changes. Keep raw first and last RIR alongside the original
keys. A missing last RIR supplies no evidence of a reserve drop. The report
can describe an incomplete period without turning it into dose evidence.
Budget failures and pauses remain authoritative in the original ledger.

### Consistency and fatigue

Group first-set RIR by lift, physical setup, block, exact external load
or depth and completed first-set reps. For pulls compare added kg separately
from bodyweight, preserving total-system difficulty in the original sample.
In date order, use the first matching group whose full bodyweight range
stays within 1 kg inclusive. Never chain small differences across a wider
range or mix missing with measured bodyweight. Only repeated groups
contribute. Pool the within-group sums of squares and degrees of freedom
across consecutive blocks for this lift and setup. Reset after a missing
block, missing eligible observations, nonpositive date gap or gap above
21 days. Measure the gap from the last to the first dated, performed,
non-protected record of that lift and setup across the boundary, including
washout sessions. Inferred sets cannot bridge a layoff. Between-block changes
in group means do not contribute. Fewer
than two residual degrees of freedom gives null spread and weight.
The Phase 2 bodyweight shift flag still excludes the whole affected lift period.

Spread is the pooled sample SD in reps. Report uncertainty weight
`1 / (1 + spread²)` relative to a provisional one-rep variance. The
entering estimate uses earlier blocks only. The updated estimate includes
this block. Spread combines true performance changes and reporting noise.
Even a consistent two-rep bias could give zero spread.

For reserve drops, match ledger cost events by source key to every
non-protected performed record of the same lift and setup. Count each
session once, even across multiple slots. This includes washout, flagged
blocks and 5+ first RIR without adding them to the capacity fit.

Flag possible fatigue after two distinct reserve-drop sessions or two
later capacity shortfalls against the first comparable session in each
group. Use the same load, depth and 1 kg range rules for declines, allowing
first-set reps to vary. A shortfall must reach one rep divided by the
square root of
the entering weight, defaulting to one rep without prior evidence. Raw
capacity is first reps plus reported first RIR. A single unusually good
first session can make later sessions look low. These are descriptive
signals, with source keys, not a diagnosis. Without three matched sessions
or repeated signals the result is insufficient evidence. In particular a
two-point washout block cannot establish a repeated performance decline.

### Accuracy requires an independent observation

Current logs default to consistency only. A test maximum plus optional
testRir cannot verify what someone predicted earlier in that same set.
For analysis only, a caller may provide a checkpoint with planId, positional
benchmark key, date, catalog id, sameSet true, completed reps and predictedRir
(integer 0–4). Require one unique checkpoint, a matching confirmed dated
rep-based main-lift retest with explicit zero testRir and an unprotected
series of that exercise in the block. Reject timed holds, return-only
movements and benchmarks without a known protection status. Checkpoint
reps can equal final reps (zero remaining). Reject counts above the final
total.
Compare the prediction against final reps minus checkpoint reps. Positive
error means overestimation. Report each pair separately. Do not extrapolate
to other lifts, pool setups, infer pairs by date, or correct logged RIR.
No current UI captures these checkpoints. Only synthetic pairs were tested.

## Phase 4A — variation and slot data contract

Run `node scripts/test-variations.mjs`. These fields describe optional
inputs to read-only analysis. No change to the saved schema, writer,
coaching engine, UI or 54 base IDs. No candidate is prescribed. No
coefficient, ranking, transfer estimate or Bayesian update is computed.

### Exercise and slot identity

`web/learning-variations.js` exports immutable slot purposes, a
`stageSlots(goalId, stageId, purposes)` constructor and a wall partial
example. The caller supplies stable goal and stage identifiers, independent
of weekly progression. Use a new stage identifier on graduation. An
explicit goal, stage and slot ID binds the first valid purpose outside
protected work in the deduplicated plan history. Rehabilitation and return
records neither establish nor challenge that binding. A later change of purpose or base movement
in the primary slot is excluded from capacity, preserving the original
records and costs. Secondary and accessory occupants can change. No
purpose is assigned from today's configuration.

For example, this is metadata on a fictional deep-day Box HSPU snapshot.

```json
{
  "goalId": "wall-hspu",
  "stageId": "partials",
  "slotId": "deep",
  "slotPurpose": "secondary-strength",
  "targetCm": -22,
  "variationId": "box-bottom-pause",
  "execution": { "pauseSec": 2, "pausePos": "bottom" }
}
```

Read fields from the individual log first, then its snapshot. The execution
object has fixed field order, nonnegative numeric pauseSec, optional string
pausePos, tempo and rom, and boolean deadStop. Defaults are zero, null,
null, null and false respectively. A positive duration requires a nonempty
pause position. A zero duration requires a null position. Tempo uses a
string such as 3-0-X-0.
A named variation supplies the execution when omitted. If both are given
they must agree. Unknown fields in execution, incompatible base IDs,
unlisted candidate IDs and ineligible purposes quarantine the observation
from capacity analysis. Unnamed execution descriptors record what happened
without adding an eligible candidate.

The seven curated entries cover a bottom pause and slow Box descent,
reduced-range wall practice, a midrange chin pause, a dead-stop pull,
a paused dip and a pressdown pause. Each specifies a direct regular
reference at the same physical setup, eligible purposes, equipment and
joint considerations, evidence quality, calibration method and exit
criteria. These are hypotheses. Reference eligibility requires recent,
healthy, non-familiarization observations. The eventual fallback is a
prior and calibration. This phase only declares those constraints.

### Isolation and backward compatibility

The ledger retains each original week-day-slot key. A tagged setup extends
the historical axis, support, grip and hand height with the stored stage,
slot, purpose, target and execution identity. Use signed targetCm (positive
above the hands, negative deficit) only for an explicitly recorded fixed
target. Otherwise targetCm stays null. Actual depth is a performance
measurement, so progression from 12 to 10 cm keeps the same series.
An explicit zero denotes floor level and overrides a snapshot target.
An omitted slot ID falls back to the recorded track.

Continuity does not relax Phase 4's exact-depth grouping. For example,
two sessions at 12 cm and two at 10 cm with matching first-set reps give
two residual degrees of freedom in one primary series. The next block
inherits that spread. A single 12 cm session and two 10 cm sessions still
share a trend but yield only one residual degree of freedom and null
spread. Protected return work between healthy sessions cannot replace
or challenge their slot binding.
Changes to added load or vest kg alone remain comparable. Outcome slopes,
prior references, entering trends, fatigue and RIR histories all follow
the same exercise ID and setup key.

At the first week of a block, a tagged secondary or accessory slot can
change execution or variation within the same goal and stage. The new
setup isolates its trend, reference and RIR history. The swap alone does
not reduce evidence weight or suppress the first block's observations.
A declared stage graduation at the boundary also starts a distinct series.
Mid-block variation changes, physical drift in support, grip or hand
height, and changes of fixed target within a stage still flag setup changes.
Physical drift is flagged both within an unchanged variation and when
it coincides with a variation swap. An explicit setup-change flag remains
authoritative.

Untagged logs keep the previous setup convention, including a single
wall track progressing in depth. When several legacy wall tracks share an
axis within a block and have different depths, isolate them by recorded
track and target without inventing a purpose. Tagged and ambiguous legacy
series require an exact `seriesSetup` on supporting tests and retests.
The same key must be supplied on paired AMRAP checkpoints. A matching
name alone cannot supply variation evidence.

### Session tags and calibration

Boolean `familiarization`, `calibration` and `adjustedAfterSet1` describe
sessions. They do not split setups. Dose records expose tags and each
lift outcome lists taggedSessions by original key. Familiarization retains
raw work, joint exposure, symptoms and eligible observations. Future
long-term ratios and transfer analyses must honor the flag separately.

An adjustment after set one implies calibration and excludes the session
from straight-set capacity and RIR spread. Retain the first performed
set's reps, raw first RIR and first load from setLoads. Never substitute
the final load for an unknown adjusted first load. With complete numeric
per-set loads compute exposure set by set and skip zero-rep placeholders.
Otherwise mixed exposure remains unknown. Unloaded return placeholders
always contribute zero sets, zero joint exposure and no calibration first
set, even with stray reps and per-set loads. No adjustment is suggested here.

## Phase 4B — direct strength calibration (offline audit)

Only the review consumes these estimates. No automatic approval or persistence.
The Phase 4A catalog remains authoritative. Parameters and limits below are
coaching hypotheses for simulation. They have no clinical validation.

### Inputs and scope

Use the same chronological history prefix for doseLedger and fatigueReport.
Pass both reports to calibrationEvidence. Do not compute a report on future
logs and then slice it for historical replay. It joins observations by plan,
key, exercise and setup, using that exact series' entering RIR spread.
Protected, nonstandard, flagged, mixed and adjusted rows cannot seed the
relationship. Familiarization can inform set-one review, but contributes
no pairs or reference starts. Existing dose, symptoms, joint exposure and
Phase 4 descriptive evidence remain unchanged.

Call estimateStart(request, observations) for one named candidate and one
explicit destination slot. See scripts/simulator/calibration.mjs for the
request format. Only supply the observation adapter's output or controlled
synthetic fixtures. The API trusts that boundary. It accepts no prior
prediction as a reference. Use actual same-base regular observations
including secondary slots. Match support, grip, hand height, signed depth,
vest and explicit fixed target, with the wall shift described below.
For Box, a missing target and −depth denote the same deficit. Reject
inconsistent targets even if both records share the error. Slot and stage remain specific to the
destination. Untagged regular history can supply a direct reference only
when physical fields match. Missing equipment or physical confirmation
can produce a hold. Pressdown direct calibration is outside these two
estimators. A dip must have an eligible total-load observation and support
metadata. No data are backfilled to make a movement eligible.

Use observations strictly before the request, at most 112 days old. Require
a direct reference within 21 days, spread at most two reps when known and
for weighted work capacity within two reps of the requested reps plus
reserve. Only a continuing trial can extend the 21-day limit to 35 days.
It requires an eligible target within the last seven days and within 28
days of the latest direct reference. Add 0.25 reps² of reference variance
per day beyond 21. A fresh trial still needs a recent regular observation.
HSPU bodyweight must be within 1 kg of current weight. Group
regular series independently. Rank by age in weeks, RIR variance, posterior
SD relative to prior SD and half the weighted capacity mismatch. Lower wins.
Return the reference key and date. Missing reliable evidence yields the
conservative prior and an explicit calibration request without invented kg
or reps. Confirm an easy initial setup separately.

### Estimator

Pair each target date newest first to the nearest unused regular date
within seven days, once per date per side. After matching concurrent
work, repeat with remaining dates up to 28 days apart to bridge a deload
or a replaced slot. Both sides must be observed. Common
strength gains cancel through contemporaneous differences or ratios.
This is a local approximation, not causal transfer inference. Fast changes
between paired days, persistent RIR bias and unreported support changes
can still bias results. An unmatched target cannot update the relationship.

Use Gaussian prior precision plus the sum of independent pair precisions.
The mean is the precision-weighted mean including the prior. Pair variance
adds each side's 0.5 plus squared entering spread (unknown SD 1.5 reps),
plus 0.25 reps² per day apart and a further 0.5 reps² per day beyond
seven. A 28-day gap adds 17.5 reps² versus 1 for a Monday/Friday pair.
Adjacent blocks cannot fully distinguish strength drift from variation
effects. Weighted pairs divide variance by 30 squared.
The returned SD is model uncertainty, not an empirically calibrated
confidence interval. No regular spread is assigned to the variation.

- Pull, chin and dip use k with prior mean 0.88 and SD 0.08. Each pair
  measures the ratio of (BW + added) × (30 + raw capacity) using each
  observation's own BW. Normalize the reference system load by
  (30 + raw) / (30 + requested capacity). At equal capacity the unbuffered
  estimate is exactly (BW + added) × k minus current BW. Subtract the
  uncertainty buffer, enforce the station ceiling and round down to the
  available increment. Below bodyweight, request assistance calibration.
- Box variations use a rep offset with prior mean −2 and SD 2 at fixed
  difficulty. Raw capacity is first reps plus first RIR. Subtract regular
  capacity from target capacity for each pair. The initial rep count uses
  current reference capacity plus posterior offset minus desired reserve
  and buffer, rounded down, capped at requested reps. Never change depth
  or vest here. Below one rep, request easier setup calibration.
- Wall reduced range uses a difficulty shift. Only a strictly higher
  head target qualifies, with unchanged hand height and other support.
  An explicit wall target must equal the logged depth. Group regular
  depths separately and learn the raw capacity difference for that
  specific depth pair. Start with zero bonus and SD 1.5 reps. No cm-to-rep
  conversion is assumed. Apply the same reserve and rounding as Box.
- Both buffers use 1.5 times the combined posterior and reference SD,
  converting reference variance to ratio units for weighted work and
  scaling back by system load. HSPU starts without a pair reserve one
  additional rep for unfamiliarity.

### Safety and first-set feedback

This is an advisory interface. The caller must supply current upstream
clearance, readiness, joint, schedule, equipment and weekly exposure checks
and explicit protected and rehab states. Fail closed without authorization.
The estimator cannot independently inspect an athlete or grant clearance.
Existing pauses, return holds, elbow protocol, pending recovery and equipment
limits prevail. Recheck safety at set one. Every suggestion requires approval
and next-morning follow-up. No set or correction is applied automatically.

adjustFirstSet requires the actual approved load (zero for unweighted work),
clean reps, explicit pain-free feedback, RIR and confirmed setup. Use the
lower of the reserve gap and total capacity gap. Unweighted shortfalls reduce by up to
three reps. For weighted misses, multiply actual system load by
(30 + min(actual reps, prescribed reps) + RIR) / (30 + prescribed reps +
reserve), subtract BW and round down to the equipment step. Extra reps
cannot cancel a reserve miss. Hold when assistance would be needed. Surplus of at least two allows one rep or one
increment, capped at both 2.5 kg and 2% of actual total load. Treat 5+ as
five. Retain the measured first set, calibration and adjustedAfterSet1
in the result. It cannot itself seed another adjustment. Mixed work remains
excluded from straight-set trends under Phase 4A.

### Reproduction and limits

Run the 21 Phase 4A checks followed by both commands below.

- node scripts/test-calibration.mjs
- node scripts/test-calibration.mjs --holdout

Each seed runs 200 synthetic athletes per axis. The first two exposures
have a two-rep learning lag. Reference strength rises weekly by 1.5 kg or
0.25 reps. Each side has its own persistent bias within ±0.5 reps and
independent noise. Target spread stays unknown for six exposures including
two familiarization sessions, then uses a synthetic SD of 0.6. The regular
reference is established. Replay the same draws with four-day gaps and
deloads (seven pairs), then weeks 9–11 regular and 13–14 replacement
(two pairs, unknown target spread). These replays measure relationship
error. Start excess is measured on the weekly one-day schedule.
Known k spans 0.85–0.98 and offsets span −4 to 0 reps. Compare prior,
three-pair and eleven-pair mean absolute errors. Check missing and protected
fallbacks, first-set bounds and excess above true capacity at target reserve.
The stress thresholds are 2 kg and one rep. These are simulator assertions,
not guarantees. The new holdout uses independent draws from the same
synthetic family, not real athlete validation.

An exploratory run (4717) at fixed eight-rep baseline missed reserve in
12/45 numeric HSPU starts by up to 0.986 reps. We added the extra unpaired
rep buffer and expanded baseline coverage to 8–13 reps. At eight reps the
stricter rule can defer all starts. Do not compare the two cohorts as an
isolated treatment effect.

| Seed | Axis | Prior MAE | Three pairs | Eleven pairs | Four-day split MAE | Replacement MAE | Cold numeric / deferred | Cold excess count |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 13 | k | 0.0414 | 0.0124 | 0.0095 | 0.0104 | 0.0201 | 151 / 49 | 0 |
| 13 | reps | 0.9859 | 0.4668 | 0.3743 | 0.4061 | 0.6886 | 133 / 67 | 0 |
| 91381 | k | 0.0389 | 0.0133 | 0.0097 | 0.0100 | 0.0215 | 149 / 51 | 0 |
| 91381 | reps | 1.1107 | 0.4670 | 0.3963 | 0.4120 | 0.8137 | 131 / 69 | 0 |

All 400 missing/protected cases per axis per seed deferred. No late
overshoot occurred in these runs. Deferred starts are excluded from
overshoot counts. This experiment does not validate strength transfer,
injury prevention, or the effectiveness of an alternative training plan.

## Phase 5 — offline shadow proposals

Run `node scripts/test-shadow.mjs` after the 23 Phase 4B commands. The
scenarios exercise actual dose, outcome, fatigue and calibration reports.
Phase 6 calls the selector from the review dialog. No history, slot, workout or
prescription is changed. The selector returns keep with a reason and a
null proposal, or shadow with exactly one proposal for independent review.

### Review boundary and inputs

Call `shadowSwap(layer, plan, review)` from `web/learning-shadow.js`.
Use the pure learning interface exported by `scripts/learning-node.mjs`
and a single chronological plan prefix. See `scripts/test-shadow.mjs`
for a complete fixture. A review supplies the following information.

- The date and bodyweight for the proposed start, and nextWeek (9 or 13).
  Two adjacent complete four-week periods in this plan must precede it.
  Do not cross a stage graduation or cycle rollover. The last loading
  work must be within 21 days. Never include future observations.
- Phase 4B safety clearance, including the applicable equipment limits,
  plus recovered, symptomsClear and fixedSchedule explicitly true and
  overBudget explicitly false. The caller must check the actual upcoming
  schedule, all safety holds and symptom history. Missing clearance blocks
  the review. fixedSchedule confirms the same three-week set allocation
  and training days by relative week, with other exposures unchanged.
- Program-wide trial state. Require active false, exitReviewed true
  (including when there was no prior trial) and cooldownBlocks zero.
  The caller owns this state. Review after one block, stop for symptoms
  or a safety hold, and leave at least one full block before a new trial.
  Two clean regular comparison blocks are still needed to select again.
- Options identify an existing goal, stage, slot and purpose via slot,
  a catalog variationId, equipmentConfirmed, reps and reserve, plus
  increment for weighted work or targetCm for reduced range. Confirm the
  cable separately with safety.cableAvailable. The optional stickingPoint
  is only an annotation after selection. No new workout field is needed.

### Selection rules and limitations

1. Safety and recovery have priority. Pending checks, pauses, symptom
   flags, return or rehab, high strain, reserve drops, reductions,
   disrupted training and unknown or exceeded budgets veto selection.
   Check recorded weekly overrides through the proposed block. A
   protected return cannot unlock pulling via a calibration fallback.
2. Keep productive primary work. Require one explicitly tagged primary
   for that goal and stage, never a primary destination. A plateau requires
   both absolute period slopes below 0.5 reps per four weeks and a change
   in mean reference capacity below 0.5 reps in magnitude. Growth requires
   slopes of at least 0.5 in both periods without a lower second mean.
   These are conservative screening choices for audit, not fitted thresholds.
3. Investigate flags, setup drift, possible fatigue, or known RIR spread
   above 1.5 reps first. Unknown spread cannot establish accuracy. Require
   full loading-week coverage, matching days and sets by relative week,
   standard work, matched
   series and clean observations. Do not infer slots from untagged history.
   Prior variation, familiarization or calibration work cannot establish
   the regular comparison. Its costs still count.
4. If the shallower Box progressed while the deep Box and wall stalled,
   test a bottom pause on the deep slot. If all Box work progressed while
   wall stalled, test an easier wall target in an eligible Box slot.
   Otherwise a flat secondary and primary with no progressing main or secondary peer may
   justify a same-base catalog modifier. Weighted work must match the
   primary base. A pressing plateau can also support a cable pressdown
   pause when the recorded clean first-set reps, reserve and load were
   constant throughout both blocks. First-set reserve must be an integer
   from 0 through 4 when supplied. A blank or omitted first-set reserve
   leaves the block's cable capacity unknown and rules out a pressdown
   pause. Never substitute last-set reserve. Ordinary accessory feedback
   omits the modeled setup confirmation as well. These clean, unscored
   sets retain their full joint exposure and allow other slots to be
   reviewed. Scored cable comparisons still require standard setup.
   A clean change in any of the three measurements
   rules out a pressdown plateau, even if reps plus reserve stays constant.
   This does not invalidate other slots. Malformed cable records still
   require review. Accessories have no main-lift slope. Tagged accessories
   without a curated candidate skip trend selection but still count toward
   attendance, recovery, symptom checks and weekly joint exposure.
   Cable calibration is direct only. Phase 4B returns calibrate with no
   numeric prior and defers automatic set-one calculations.
5. Break ties by catalog order then historical slot order. No second
   choice after a targeted safety rejection. The proposal includes the
   evidence, hypothesis, starting review or calibration fallback, parameter
   SD when available, familiarization, next-morning check and exit rule.
   A single trial cannot establish causal transfer.

### Weekly exposure replay

For each of the latest three loading weeks, use the whole program's
shoulder, elbow and wrist totals. Subtract the outgoing slot's observed
joint units times its catalog weights. Add the same number of sets times
the candidate's weights scaled to plan bodyweight. Use system load for
weighted lifts and Box, bodyweight for wall, and implement kg for cable.
Budget at the latest outgoing load for weighted and cable work, the fixed
vest for Box and zero added kg for wall. Reject a numeric start above the
ceiling. A fallback must stay under the same ceiling and requires separate
approval. Recheck before any adjustment or schedule change.

Require finite caps on all three joints for a swap, even though descriptive
ledgers allow partial budgets. Use next-block weekly overrides by joint
over plan defaults. Reject unknown loads or any week over cap before or
after substitution. During shadow replay only, allow 1e-9 exposure units
of rounding error in subtraction and cap comparisons. Clamp the remaining
exposure to zero before adding the replacement. Existing ledger vetoes
still take priority. For example, three unweighted Box sets at baseline
bodyweight contribute 2.25 wrist units. Wall contributes 3. A weekly
total of 7.5 would become 8.25 and breach a cap of 8. Exposure weights
are bookkeeping estimates. They do not measure tendon force or validate
injury prevention. There is no adoption workflow, volume experiment or transfer
estimator.

## Phase 6 — advisory review and learning preferences

Open **Progress → Shadow review**. The browser adapter binds the existing
engine functions to the same pure learning interface as the Node tests.
It computes dose, outcome and fatigue reports from a detached copy of
the active plan, then reuses those reports for the Phase 5 selector.
The dialog shows up to two periods of evidence. A hold includes its
reason. A proposal compares one slot with its last logged work and
target, shows the starting estimate or direct calibration, and lists
each week's joint exposure, confidence, uncertainty and trial limits.
The comparison never replaces the live plan.

A review needs two complete comparison periods, eligible slot identities
recorded at the time, joint caps and current clearance. Ordinary untagged
work still contributes to evidence and safety. It cannot authorize a
swap. No historical identities are inferred and no workout fields were
added. Preview checks are transient. Recovery, unchanged schedule,
equipment and trial status need explicit confirmation because logs alone
cannot establish them. The athlete supplies the proposed reps, reserve
and, for a reduced wall target, the easier height. These inputs are never
written to the plan. Recorded safety holds, trial history, station and
vest constraints still apply. There is no adoption button or automatic
action. Any future adoption requires separate owner approval.

**More → Learning settings** or the review's settings button opens the
same optional form. Save updates only shared preferences through the
existing active-plan persistence and cloud sync path. Blank fields clear
preferences. Zero is a valid cap. Available days can veto an incompatible
schedule. Minutes and priority are descriptive preferences and do not
override the Phase 5 catalog order. No settings change training targets.

Run `node scripts/test-learning-review.mjs` after the 24 Phase 5 commands.
It tests real report bindings, generated markup, dialog handlers using
in-memory controls, legacy history, safety vetoes, one-slot comparisons,
direct calibration and unchanged logs and engine outputs. The storage
suite also tests edits, sync and rollover. The offline shell includes all
review dependencies. These checks do not measure clinical effectiveness
or validate the visual layout on an athlete's device.

## Phase 7A — Slot identity on new workout snapshots

Track and manual feedback record `goalId`, `stageId`, `slotId` and
`slotPurpose` without any athlete input. Track captures the generated
slot on a copy of the exercise. The shared save path resolves it for
manual feedback and unfinished drafts from before this change. Editing
a log or reviewing an import preserves its original identity, including
an absent identity. No migration runs on load, sync, backup or rollover.

The configured goal progression determines the stage. A block change,
different load or new head target keeps the same binding. Moving from
partials to full-ROM wall HSPUs changes `wall-hspu/partials` to
`wall-hspu/full`. The primary slot stays `wall`. The three-day middle
Box slot is `shallow` (secondary volume). Deep Box is `deep` (secondary
strength), including Day 3 on a four-day split. A deficit wall exercise
replacing Box retains that day's slot. Strength-day weighted pulls and
first-day dips are primary. Lighter sessions have separate volume slots.
Accessory IDs combine the programmed accessory role and zero-based day,
so changing implements keeps the binding. Return and elbow exercises,
assisted resumes and protected bridges establish no healthy slot.

Run `node scripts/test-slot-stamping.mjs` to replay two blocks through both
logging paths and compare the ledgers, fatigue reports and review decision.
A valid identity lets Shadow Review evaluate candidates. Missing first-set
RIR on accessory work is never filled from last-set RIR.

## Phase 7B — Repeated loading waves and optional Form Lab evidence

### Schedule and exposure

Compare each slot's sorted (program day, performed sets) pairs for loading
weeks 1/5, 2/6 and 3/7, or the equivalent pairs at Week 13. All six weeks
must have work. A different day, missing session or changed count rejects
the comparison even if the total dose matches. Each logged count must
still equal its prescription. Flat weeklySets and frequency remain numbers.
A varying value is a three-element array ordered by relative week.

Use each latest loading week's own outgoing set count to price the new
variation. Subtract the actual outgoing joint units from that week's
whole-program totals and check the new totals against the corresponding
upcoming caps. Any failed week vetoes the trial. A recommendation still
requires confirmation that the planned wave will repeat.

The Track and manual replays use a repeated stage with Wall 3 / 4 / 5
and Box 3 / 4 / 3. With arms enabled and shallow Box improving, both
reach a deep Box bottom pause proposal. Advancing to a different wave
still blocks the proposal. Both replays compare elbow and wrist totals
against an arms-disabled control before and after the proposed swap.
Missing first-set RIR alone cannot veto another slot. Invalid reserve,
nonpositive load, poor form, slow or incomplete work, symptoms and
joint limits still block the review.

### Optional workout attachment

New attachments use `logs[id].labs`, with up to 40 summaries sorted by
one-based set number. `labEntries(log)` reads this array and the v38
`log.lab` field. A valid array entry wins a duplicate set number. A new
attachment replaces only the selected set. Existing logs need no migration.

In Track, the draft row owns `row.lab`. Finish numbers only completed
rows in their final order. Undoing a check keeps the summary available
for rechecking. Removing the row drops it. Launching Form Lab keeps the
rest clock running and the active workout takes priority over saved logs
with the same exercise and date. Ratings are optional. Attaching a rated
clip saves the local diary entry separately, never a Track RIR field.

- `ascentTimes` holds up to 100 positive, finite ascent durations in
  seconds from the strict prefix. A zero-length run cannot be attached.
- `paceLoss` is the signed Form Lab percentage. A negative value means
  a gain. Unavailable comparisons stay null.
- `stallThird` is bottom, middle or top for the longest detected strict
  stall, otherwise null. `grinder` indicates any strict grinder.
- `labRirRange` holds the optional predicted [low, high] pair. No
  estimate means null. Neither the diary rating nor the lab prediction
  supplies firstRir or lastRir.
- `setIndex` is one-based. `mode` is press or pull. `recordedAt` is the
  UTC attachment time. The workout date stays on the parent record.

Only these fields cross from the scan into the log. Video, clip IDs,
frames, coordinates, names and the private diary stay on the device.
Summaries use normal plan storage, sync and JSON backup. Editing
feedback preserves them and rollover archives them with the original logs.
Shadow Review displays the most recent valid summary in its evidence
window. Decisions, capacity, fatigue, safety and prescriptions never
use it. Older records need no migration.

Run `node scripts/test-shadow.mjs`, `node scripts/test-slot-stamping.mjs`,
`node scripts/test-lab-attachment.mjs`, `node scripts/test-mid-workout-lab.mjs`
and, after building,
`node scripts/test-learning-storage.mjs` for focused verification.
