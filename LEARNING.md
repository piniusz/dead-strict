# Dead Strict learning layer

## Phase 1 — exercise identity

The only implemented phase is the catalog. No application script imports it.
The asset packer includes all files under web, so a build includes catalog.js
and changes the service worker build hash. The current engine, safety checks,
log keys, storage format, prescriptions and screens are unchanged.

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

### Backup audit

Phase 1 closed with no prior training history to migrate. Phase 2 owns
the automatic audit once logs exist.
The optional read-only check visits active and saved plans, counting stored
records rather than unique sessions. Snapshots are a subset of logs.
Unknown labels are grouped by section. Unnamed records, including some
positional retests, are reported separately. Either condition exits nonzero
for review. Keep private backups and audit data outside the repository.

## Agreed design for later phases

These are constraints for future work. There is no learning or proposal code
in this commit. Stop after each phase for review. Keep existing safety rules
authoritative, including pauses at discomfort ≥5/10 or worse mornings,
return stages, elbow protocol, equipment limits and no cramming.

2. **Ledgers and audit.** Preserve raw RIR, dates, readiness, joint checks,
   setup, bodyweight, hard sets (0–4 RIR), exposures, per-period costs,
   priorities, time, available days and shared joint budgets. Record rehab,
   return, deficit, deload and setup changes separately. Keep pulling in
   Protect during rehab and exclude rehab from healthy estimates. Record prior
   dose, direction, weeks since change, post-deload flag and entering trend.
   Audit missingness before modelling.
3. **Simulator.** Simulate one pattern and volume only in Node, about
   100 athletes over two years, with fitness-fatigue and separate tissue
   tolerance/hazard generators. Hold out one family and seeds. Include typical,
   flat, optimal, delayed, rebound and changing responses, biased RIR, stress,
   plateaus and fatigue-related missing logs. Compare cooldowns of one and two
   blocks. Check regret against oracle and engine, time above/below optimum,
   intervention rate, wrong conclusions after confirmation, adaptation lag,
   interval coverage and zero safety violations. Defer chronological replay against the existing
   engine and stability checks until about 8–12 weeks of real logs exist.
   Use prospective experiments for counterfactual comparisons.
4. **Fatigue and RIR.** Use comparable-session spread for uncertainty.
   Keep raw values. Report accuracy only with paired AMRAP benchmarks.
5. **Volume experiments.** Vertical push only, one experiment program-wide,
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
6. **Shadow review.** One comparison table and evidence counts per dose.
   Show supported, equivalent, worse, over budget, untested or insufficient
   evidence. Prefer the lowest supported or equivalent dose. No prescription
   changes without explicit opt-in.
