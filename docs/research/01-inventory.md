# Dead Strict · Phase 1 exercise and coefficient inventory

**Baseline** [main at cb01372](https://github.com/piniusz/dead-strict/tree/cb01372aad9fc0520cf3c22adc987f9fda7bdb8c) · 22 December 2026

**Phase 1 scope** One athlete, upper body and related support work. The original inventory used repository inspection only. The [Phase 2 review](02-evidence.md) adds external evidence. No personal logs were fitted.

## What the app needs today

There are **54 base IDs**, including five protected return IDs and three wrist protocol IDs. Twelve alternate names resolve to existing IDs. Seven execution variants sit on top of the catalog. Of these, six have a numeric starting estimate and one requires direct calibration. **No code path estimates a strength ratio between two different base IDs or how much strength gained on A transfers to B.** The most immediately useful research concerns Box and wall HSPU variations. Weighted pull-up variations have a prior but the usual training slots cannot currently select it.

| Question | Quantity | Current use |
|---|---|---|
| How strong is B relative to A now? | Strength ratio = 1RM of B / 1RM of A, measured on the same basis at one point in time | No measured 1RM ratio table. Three variants use a ratio of estimated total-system capacities. |
| How much does B improve when training improves A? | Directional carryover, requiring observations of change over time with the training exposure identified | No numeric coefficient. The app can detect divergent trends and remember trial outcomes. Neither establishes transfer. |
| How many reps change at a given setup? | Rep offset, or kg/rep and cm/rep for a single exercise | Three variant offsets in shadow review. Separate live per-setup models. Different units from the two questions above. |

A correlation, a pair of similar exercises or a shared muscle group cannot supply carryover. A ratio of estimated capacities is a proxy, and the rep offsets below cannot be placed in a 1RM ratio matrix.

- [Exercise register](#exercise-register)
- [How the app records a result](#how-the-app-records-a-result)
- [Ranked pairs and current variant priors](#ranked-pairs-and-current-variant-priors)
- [How shadow estimates update](#how-shadow-estimates-update)
- [Live coefficients and related weights](#live-coefficients-and-related-weights)
- [Other relationships and carryover questions](#other-relationships-and-carryover-questions)
- [Review gate](#review-gate)

## Exercise register

[Catalog and resolver](../../web/catalog.js#L3-L231) supply the exact IDs, names, aliases, axes and joint weights. Equipment and units come from the [exercise templates](../../web/engine.js#L6-L95), [grip options](../../web/engine.js#L1628), [accessory slots](../../web/engine.js#L1214-L1235), [wrist protocol](../../web/engine.js#L1984-L1991) and [tracker](../../web/track.js#L27-L106). Equipment is usually a cue or an exercise name. Where a device is unspecified, a typical setup is marked as inferred. The catalog axis is the intended progression variable. It does not guarantee that the log contains a measurement.

**Load key**

- **BW** means bodyweight supplies resistance. For stage, assistance, depth and timed work, no BW kg are entered as the exercise load. Support, leverage or assistance can change how much is borne. There is no measured effective-BW fraction or conversion from seconds to kg.
- **+kg** means total external kg across the whole movement, excluding BW. Explicit zero means no added weight. Missing weight and assistance are distinct. Weighted pulling adds BW once for the total-system calculation. A vest value is the whole vest load.
- **DB** means the dumbbell used on one side, confirmed kg per hand. **Cable** means the setting on that exact machine and attachment, confirmed as displayed. Both exclude BW. The ordinary load field stores a single number. Device identity, mechanical advantage and laterality have no structured fields. Avoid transferring a stack setting to another machine. Entries marked “side unknown” lack a unilateral/bilateral cue.
- **S/E/W** lists the exact provisional shoulder, elbow and wrist exposure multipliers per set, in that order. [How joint exposure is calculated](#joint-exposure) explains BW inclusion in that separate calculation. These are unitless coaching weights.

### Vertical presses and support

| ID | Exercise and aliases | Equipment | Axis | Load and result | S/E/W |
|---|---|---|---|---|---|
| `pike-push-up` | Pike push-up | Floor, feet grounded | `leverage-stage` | Supported BW reps | 0.75 / 0.5 / 0.75 |
| `wall-hspu` | Wall HSPU · Wall HSPU partials · Deficit wall HSPU | Wall, head target or raised hands | `depth-cm` | BW reps at signed target or deficit in cm | 1 / 0.75 / 1 |
| `wall-hspu-full` | Full-ROM wall HSPU | Wall, hand supports as needed | `leverage-stage` | BW reps to shoulder level at hands, retain any depth | 1 / 1 / 1 |
| `box-hspu` | Box HSPU | Stable foot support, depth marker, optional vest | `vest-kg` | Supported BW reps at fixed deficit, +kg vest | 0.75 / 0.75 / 0.75 |
| `free-hspu` | Freestanding HSPU | Clear space, optional spotter or wall | `leverage-stage` | BW reps, assistance unspecified if used | 1 / 1 / 1 |
| `box-pike-shrug` | Box pike shrug | Box or stable foot support | `leverage-stage` | Supported BW reps | 0.5 / 0.25 / 0.5 |

### Planche and trunk support

| ID | Exercise and aliases | Equipment | Axis | Load and result | S/E/W |
|---|---|---|---|---|---|
| `planche-lean` | Planche lean | Grounded toes, hand surface unspecified | `leverage-stage` | Supported BW hold in seconds, lean varies | 1 / 0.75 / 1 |
| `planche-tuck` | Tuck planche | Parallettes, optional toe support | `leverage-stage` | BW hold in seconds | 1 / 0.75 / 0.5 |
| `planche-advanced-tuck` | Advanced tuck planche | Parallettes, optional toe support | `leverage-stage` | BW hold in seconds | 1 / 1 / 0.5 |
| `planche-straddle` | Straddle planche | Parallettes, optional toe support | `leverage-stage` | BW hold in seconds | 1 / 1 / 0.5 |
| `scapular-push-up` | Scapular push-up | Floor inferred | `leverage-stage` | Supported BW reps | 0.5 / 0.25 / 0.5 |
| `protracted-plank` | Protracted plank | Floor | `leverage-stage` | Supported BW hold in seconds | 0.5 / 0.25 / 0.5 |
| `hollow-hold` | Hollow body hold | Floor inferred | `leverage-stage` | BW hold in seconds | 0 / 0 / 0 |

### Bent-arm work, dips and balance

| ID | Exercise and aliases | Equipment | Axis | Load and result | S/E/W |
|---|---|---|---|---|---|
| `pseudo-planche-push-up` | Pseudo planche push-up | Toes down, hand surface unspecified | `leverage-stage` | Supported BW reps, lean varies | 1 / 0.75 / 1 |
| `bent-arm-planche` | Bent-arm planche hold | Foot support, hand surface unspecified | `assistance` | Supported BW hold in seconds | 1 / 1 / 0.75 |
| `ninety-assisted` | Assisted 90° push-up | Assistance method and hand surface unspecified | `assistance` | Assisted BW reps, help unquantified | 1 / 1 / 1 |
| `ninety` | 90° push-up | Hand surface unspecified | `leverage-stage` | BW reps, controlled return to handstand | 1 / 1 / 1 |
| `dip-assisted` | Feet-assisted dip | Parallel bars and foot support | `assistance` | Assisted BW reps, help unquantified | 0.5 / 0.5 / 0.25 |
| `dip` | Dip · Parallel bar dip · Weighted dip | Parallel bars, optional ballast | `added-kg` | BW reps or +kg, same tested load in skill work | 0.75 / 0.75 / 0.5 |
| `close-grip-push-up` | Close-grip push-up | Floor inferred | `leverage-stage` | Supported BW reps | 0.5 / 0.75 / 0.75 |
| `handstand-wall` | Wall handstand | Wall and floor inferred | `leverage-stage` | Wall-supported BW hold in seconds | 0.75 / 0.5 / 1 |
| `handstand-heel-pulls` | Wall heel pulls | Wall and floor inferred | `leverage-stage` | BW release reps | 0.75 / 0.5 / 1 |
| `handstand-free` | Freestanding handstand | Clear space, floor inferred | `leverage-stage` | BW hold in seconds | 0.75 / 0.5 / 1 |

### Levers, rows and vertical pulls

| ID | Exercise and aliases | Equipment | Axis | Load and result | S/E/W |
|---|---|---|---|---|---|
| `lever-tuck` | Tuck front lever | Suspended support, bar or rings unspecified | `leverage-stage` | BW hold in seconds, assistance allowed | 0.75 / 0.5 / 0.5 |
| `lever-advanced-tuck` | Advanced tuck front lever | Suspended support, bar or rings unspecified | `leverage-stage` | BW hold in seconds, assistance allowed | 1 / 0.75 / 0.5 |
| `lever-straddle` | Straddle front lever | Suspended support, bar or rings unspecified | `leverage-stage` | BW hold in seconds, assistance allowed | 1 / 1 / 0.5 |
| `lever-full` | Full front lever | Suspended support, bar or rings unspecified | `leverage-stage` | BW hold in seconds, assistance allowed | 1 / 1 / 0.5 |
| `ring-row` | Ring row | Rings, foot support | `leverage-stage` | Supported BW reps, angle varies | 0.5 / 0.5 / 0.25 |
| `pull-up-one-arm-assisted` | Assisted one-arm pull-up | Pull station, assistance method unspecified | `assistance` | Assisted BW reps per side, help unquantified | 1 / 1 / 0.75 |
| `pull-up-one-arm` | One-arm pull-up | Pull station, grip unspecified | `leverage-stage` | BW reps per side | 1 / 1 / 1 |
| `pull-up-assisted` | Feet-assisted pull-up | Pull station and foot support | `assistance` | Assisted BW reps, help unquantified | 0.5 / 0.5 / 0.5 |
| `pull-up` | Pull-up · Strict pull-up · Weighted pull-up · Easy pull-up · Two-arm pull-up | Tested bar, neutral handles or rings, optional ballast | `added-kg` | BW reps or +kg, total system = BW + added | 0.75 / 0.75 / 0.5 |
| `chin-up-assisted` | Feet-assisted chin-up | Pull station and foot support | `assistance` | Assisted BW reps, help unquantified | 0.5 / 0.5 / 0.5 |
| `chin-up` | Chin-up · Strict chin-up · Weighted chin-up · Easy chin-up · Two-arm chin-up | Tested bar, neutral handles or rings, optional ballast | `added-kg` | BW reps or +kg, total system = BW + added | 0.75 / 0.75 / 0.5 |

### Protected return and separate elbow protocol

| ID | Exercise and aliases | Equipment | Axis | Load and result | S/E/W |
|---|---|---|---|---|---|
| `return-unloaded` | Pulling rehab | None | `none` | Unloaded elbow movement, zero lifting sets | 0 / 0.25 / 0 |
| `return-cable` | Neutral cable pulldown | Cable, neutral grip | `added-kg` | Cable per side, very light | 0.25 / 0.25 / 0.25 |
| `return-rings` | Feet-assisted ring pull | Rings and foot support | `assistance` | Assisted BW reps, help unquantified | 0.5 / 0.5 / 0.25 |
| `return-bar` | Feet-assisted bar pull | Bar and foot support | `assistance` | Assisted BW reps, help unquantified | 0.5 / 0.5 / 0.5 |
| `return-bodyweight` | Bodyweight pull-up | Cleared pull station, grip unspecified | `leverage-stage` | BW reps only | 0.75 / 0.75 / 0.5 |
| `wrist-hold` | Wrist flexion hold | Supported forearm and opposite hand | `resistance` | Manual effort on one wrist in seconds, no kg or BW | 0 / 0.25 / 0.25 |
| `wrist-lowering` | Assisted band lowering | Light band under shoe and opposite hand | `resistance` | Assisted up, resisted lowering per wrist, no kg or BW | 0 / 0.25 / 0.5 |
| `wrist-curl` | Band wrist curl | Light band under shoe, fixed length | `resistance` | Band resistance per wrist, no kg or BW | 0 / 0.5 / 0.5 |

### Interchangeable accessory slots

| ID | Exercise and aliases | Equipment | Axis | Load and result | S/E/W |
|---|---|---|---|---|---|
| `pressdown` | Cable pressdown | Cable pulley, attachment unspecified | `added-kg` | Cable, side unknown | 0 / 0.75 / 0.25 |
| `triceps-overhead-cable` | Overhead cable triceps extension | Cable pulley, facing away | `added-kg` | Cable, side unknown | 0.5 / 0.75 / 0.25 |
| `triceps-overhead-dumbbell` | Overhead dumbbell triceps extension | Dumbbell | `added-kg` | DB per hand, each side | 0.5 / 0.75 / 0.5 |
| `raise-lateral` | Lateral raise | Dumbbell | `added-kg` | DB per hand, each side | 0.75 / 0 / 0.25 |
| `raise-lateral-cable` | Cable lateral raise | Low cable | `added-kg` | Cable per side | 0.75 / 0 / 0.25 |
| `raise-lateral-seated` | Seated dumbbell lateral raise | Seat and dumbbell | `added-kg` | DB per hand, each side | 0.75 / 0 / 0.25 |
| `curl-hammer` | Hammer curl | Dumbbell | `added-kg` | DB per hand, each side | 0.25 / 0.75 / 0.25 |
| `curl-cable` | Cable bicep curl | Low cable | `added-kg` | Cable, side unknown | 0.25 / 0.75 / 0.5 |
| `curl-dumbbell` | Dumbbell bicep curl | Dumbbell | `added-kg` | DB per hand, each side | 0.25 / 0.75 / 0.5 |
| `push-up-rings` | Ring push-up | Rings, floor fallback allowed, optional load | `added-kg` | Supported BW reps, +kg if loaded | 0.75 / 0.5 / 0.25 |
| `push-up-floor` | Floor push-up | Floor, optional external load | `added-kg` | Supported BW reps, +kg if loaded | 0.5 / 0.5 / 0.75 |
| `push-up-handles` | Handle push-up | Stable handles, optional external load | `added-kg` | Supported BW reps, +kg if loaded | 0.5 / 0.5 / 0.25 |

## How the app records a result

1. **Identity.** [The resolver](../../web/catalog.js#L146-L231) prefers the named snapshot over its benchmark key, strips setup text and recognizes named import titles. Unknown names remain unresolved. A Box key with `wallSlot` set to `volume` or `strength` resolves to `wall-hspu`. A confirmed `full` flag can promote the ID to `wall-hspu-full`. [Retests](../../web/learning-retests.js#L1-L38) can also use validated historical week/index context when no direct label exists. Return stages are separate even where a family or stage number overlaps a healthy exercise. [Export labels](../../web/workouts.js#L80-L98) can collapse multiple movements into one label. A ring push-up cue also allows a floor fallback. Confirm the apparatus actually used.
2. **Series.** [New eligible logs](../../web/integrations.js#L1-L76) save a snapshot in `state.logs[week-day-index]`. It can include `testKey`, `boxSetup`, `grip`, `handHeight` and `model`. Eligible new entries also carry `goalId`, `stageId`, `slotId` and `slotPurpose`. Edits and reviewed imports do not backfill missing slot identities. [The ledger](../../web/learning-records.js#L176-L238) groups using the normalized test or model key, support, grip, hand height and, where present, [execution and slot metadata](../../web/learning-variations.js#L74-L118). A change in execution can split a series even under one ID. The four accepted grip labels are overhand fixed bar, underhand fixed bar, neutral handles and rings. Do not deduce grip from the name alone.
3. **Work performed.** `actual` stores reps or seconds per set. [Track](../../web/track.js#L54-L102) usually saves first-set `actualLoad`, or `modelValue` for depth. Mixed loads are annotated in `notes` with `Per set ·`. Mixed accessory slots leave `actualLoad` blank. Mixed accepted step-ups have a dedicated `stepUpLoads` array. The analysis layer understands optional `setLoads`, but this revision has no universal per-set weight history. The [manual form](../../web/app.js#L497-L513) can record support as free text. Completion alone supplies no numeric weight or first-set reserve.
4. **Load and BW.** The ledger reads `actualLoad`, then a non-depth model's `modelValue`. It takes BW from `snapshot.model.bw`, falling back through [`bodyAt`](../../web/engine.js#L354-L357) to the latest weigh-in at or before that week and finally `c.kg`. Distinguish such fallback values from BW measured at the result. Tests in `state.tests` and retests in `state.benchmarks` can carry `max`, `kg`, `vest`, `depth`, `bw` and `testRir`, depending on the movement. A retained `doseTest` is a dosing reference, never a new measurement.
5. **Depth.** For wall work, `depthCm` is positive for a target above hand level, zero at hand level and negative for a deficit. Feedback stores the magnitude. `model.partial` supplies the sign and difficulty is `−depthCm`. A prescribed or parsed target is distinct from a logged depth. Box deficits are positive magnitudes, with separate volume and strength setups, defaulting to 11 and 22 cm. The calibrated Box variable is vest kg at each setup. Changing the support, the depth or the exercise requires separate evidence.

## Ranked pairs and current variant priors

This is a research priority order based on which decision could change for this athlete, how often the ordinary wall/weighted pull templates can reach it and whether a load can be compared. It is a qualitative assessment. The program itself uses [catalog order to break ties](../../web/learning-shadow.js#L210-L241). Each row runs from **regular A to variant B**. For the reverse question, whether training B improves A, see [carryover](#other-relationships-and-carryover-questions).

| Rank | A → B | Setup and eligible slot | Stored rule and current mean ± SD | What could use it |
|---|---|---|---|---|
| 1 | `box-hspu` → `box-bottom-pause` | Deep Box, 2 s pause at bottom, same support, depth and vest. `secondary-strength` | `rep-offset`, −2 ± 2 reps | Estimate first reps for a controlled turnaround, particularly if shallower Box grows while deep Box and wall stall. |
| 2 | `wall-hspu` → `wall-reduced-range` | Higher head target at identical hand height, wall and stable target. `secondary-strength` or `secondary-volume` | `difficulty-shift`, 0 ± 1.5 reps for that depth pair | Replace a growing Box slot when wall is flat and all comparable Box slots grow. The reference is the primary wall set. No Box-to-wall multiplier. |
| 3 | `box-hspu` → `box-slow-lowering` | Shallow Box, tempo `3-0-X-0`, same support, depth and vest. `secondary-volume` | `rep-offset`, −2 ± 2 reps | Estimate reps for controlled lowering when both primary and secondary work are flat. Needs a volume slot. |
| 4 | `pull-up` → `pull-dead-stop` | Dead stop, same station and grip. `secondary-strength` | `total-system-load`, 0.88 ± 0.08 | Relevant to the weighted pull goal. The standard plan assigns volume or primary slots instead. |
| 5 | `chin-up` → `chin-mid-pause` | 2 s pause at midpoint, same station and grip. `secondary-strength` | `total-system-load`, 0.88 ± 0.08 | Same slot limitation. No pull-up to chin-up prediction. |
| 6 | `dip` → `dip-bottom-pause` | 1 s pause at bottom, same rated bars and tolerated depth. `secondary-strength` | `total-system-load`, 0.88 ± 0.08 | Ordinary dip slots are primary or volume. Dips also lack a live model for comparable observations. |
| 7 | `pressdown` → `pressdown-pause` | 1 s lockout pause, same cable and attachment. `accessory` | `direct-calibration`, no numeric prior or SD | Requires a separately approved easy starting load. Usual accessory logs omit the first RIR and standardized setup needed to establish a plateau. |

**Provenance.** The [frozen variant catalog](../../web/learning-variations.js#L38-L72) declares the base, execution, equipment, slots and method. [`estimateStart`](../../web/learning-calibration.js#L139-L194) supplies three hard-coded parameter sets shared by six variants. [The design notes](../../LEARNING.md#L715-L804) call them coaching hypotheses for simulation. SD is the estimator's assumed uncertainty. It does not measure between-person variation. The zero wall offset is an explicit neutral starting bonus, whereas direct cable calibration has no estimate at all.

**Practical limits.** [Slot assignment](../../web/integrations.js#L37-L59), [capacity eligibility](../../web/learning-records.js#L148-L173) and [the review builder](../../web/learning-review.js#L56-L125) determine which candidates are reachable. The two-arm support pull in a one-arm plan is tagged strength but treated as an accessory in the ledger. It cannot supply the normal matching primary and secondary pull series. Box estimates require a nonempty support record. Blank `boxSetup` can prevent a numeric start. The wall substitution needs a valid hand height and explicit easier target. The [slot tests](../../scripts/test-slot-stamping.mjs#L125-L155) exercise the Box and pull cases.

## How shadow estimates update

[The learning review](../../web/learning-review.js#L56-L137) runs on a detached plan at W9 or W13. The [selection rules](../../web/learning-shadow.js#L24-L108) require two complete comparable blocks with matching weekly days and sets, a single flat primary within the goal/stage, clear safety checks, recovery and joint budgets. For main series, flat means both absolute slopes and the absolute change in block means are below 0.5 reps. Growing requires both slopes at least 0.5 reps per four weeks and a nondecreasing mean. Cable flatness instead requires identical positive load, reps and known reserve on standardized first sets. Only a secondary or accessory slot may change in a proposal.

### Observations and pairing

- [`calibrationEvidence`](../../web/learning-calibration.js#L16-L48) joins dose records to accepted fatigue observations by plan, source key, exercise and setup. Use only history available at the time. It excludes flagged or protected work, nonstandard setups, missing morning checks, modified first-set loads and invalid variation metadata. [Eligibility](../../web/learning-calibration.js#L51-L104) excludes familiarization, unsafe requests, unobserved values and prior predictions. There is a one-hop limit from regular to variant.
- A numeric estimate needs an eligible regular reference from the same base. Physical setup must match except for the intended wall depth change. Known goal/stage must agree. Observed variant rows also require the destination slot, purpose, goal and stage. HSPU observations must be within 1 kg of requested BW. Weighted rows need known nonnegative added kg and use each result's BW. A latest weighted reference must be within two capacity reps of the requested reps plus reserve.
- Consider observations 1–112 days before the request. Group references by series and, for the wall, by original depth. Use the latest per group, at most 21 days old, or 35 days if a variant observation within the last 7 days is within 28 days of the reference. Reject known reference spread above 2 reps. Within each group, pair targets to the nearest unused regular date within 7 days first, then 28. Each date is used at most once per side. These are nearby performance comparisons, with no inference about training effects.

### Arithmetic and storage

[Pair update](../../web/learning-calibration.js#L106-L133) and [starting prescription](../../web/learning-calibration.js#L139-L194) use the following coefficients. Let `r` be first-set reps plus explicit first-set reps in reserve (RIR), `g` the gap in days and `v = 0.5 + spread²` for each observation. Unknown entering RIR spread uses variance 2.25 inside that sum.

| Step | Current calculation |
|---|---|
| One observation of the relation | Weighted `y = [(BW + added) × (30 + r)]B / [(BW + added) × (30 + r)]A`. For Box or wall `y = rB − rA`. |
| Pair variance | `V = vA + vB + 0.25g + 0.5 max(g − 7, 0)`. Divide by 900 for weighted ratios. |
| Updated mean and SD | From initial `μ₀, σ₀`, precision `P = 1/σ₀² + Σ(1/V)`, mean `μ = (μ₀/σ₀² + Σ(y/V))/P`, SD `σ = 1/√P`. No pairs leaves the initial values. |
| Best reference series | Minimize `age/7 + vA + σ/σ₀`, adding half the absolute mismatch in requested capacity reps for weighted work. Age is in days. |
| Safety margin | `vRef = vA + 0.25 max(age − 21, 0)`. Margin `b = 1.5 √(σ² + vRef)`, dividing `vRef` by 900 inside the root for weighted work. |
| Weighted start | `S = (BW_A + added_A) × (30 + rA)/(30 + requested reps + reserve)`. Estimated added kg = `Sμ − current BW`. Subtract `Sb`, cap at station limit minus BW and round down to the increment. |
| HSPU start | Floor `rA + μ − reserve − b` after subtracting one more rep if unpaired. Cap at requested reps and retain the specified setup and vest. No universal conversion from cm to reps. |

Unsafe setup produces a hold. No reliable reference, a weighted start below BW or an HSPU start below one rep requires direct calibration. A requested reserve below two is ineligible. [The offline first-set check](../../web/learning-calibration.js#L196-L228) requires approval and clean feedback. It uses the smaller of capacity and reserve margins. A shortfall rescales the weighted system with the same 30-rep formula or removes at most three HSPU reps. At two or more spare reps it allows one increment bounded by 2.5 kg, 2% of system mass and the station limit, or one HSPU rep. It never calibrates a cable this way.

**Persistence boundary.** [`state.learning`](../../web/learn.js#L7-L30) holds preferences and optional weekly context such as dose and caps. The [settings form](../../web/learning-review.js#L19-L54) writes preferences. Priors live in source and the posterior is recomputed from eligible observations for each request. There is no stored per-pair posterior, range, literature reference or automatically applied swap. The [shadow path](../../web/learning-shadow.js#L161-L241) rejects variation work in the two loading blocks under review. Ordinary use cannot be assumed to generate the regular/variant pairs demonstrated by the offline estimator.

### Cold start reproduction

Ran [`estimateStart`](../../web/learning-calibration.js#L139-L194) unchanged on the Phase 1 revision with one eligible regular observation one day earlier, zero personal pairs, entering spread 0, BW 100 kg, five requested reps, two in reserve and all safety checks clear. These are synthetic inputs. Reference variance is still 0.5. The mean adjustment and the uncertainty buffer both apply. HSPU starts lose an additional rep until a personal pair exists.

| Case | Computation before rounding | Observed return |
|---|---|---|
| `pull-dead-stop`, `chin-mid-pause` and `dip-bottom-pause` | Reference +60 kg at seven capacity reps, so equivalent regular system load is 160 kg. The prior alone gives `160 × 0.88 − 100 = +40.8` kg. Subtract `160 × 1.5 × √(0.08² + 0.5/900) ≈ 20.016` kg. | Floor +20.784 kg to a 2.5 kg increment, with a nonbinding 200 kg total station limit. All three return `review` at **+20 kg**. This is 120/160 = **75% of total** after rounding, about 75.49% before rounding. |
| `box-bottom-pause` at 22 cm and `box-slow-lowering` at 11 cm, unchanged foot support and zero vest | `floor(r − 2 − 2 − 1.5 × √(2² + 0.5) − 1)`. At `r = 10` the pre-floor result is 1.818. | Both return `review` for **1 rep at 10**. All positive integer capacities through 9 return `calibrate`. |
| `wall-reduced-range`, floor to a 5 cm target at unchanged hand height | `floor(r + 0 − 2 − 1.5 × √(1.5² + 0.5) − 1)`. At `r = 7` the pre-floor result is 1.513. | Returns `review` for **1 rep at 7**. All positive integer capacities through 6 return `calibrate`. |

Here `r` is the regular first-set reps plus first RIR. A calibration request leaves the starting prescription to manual confirmation. These results isolate the estimator, regardless of whether the current UI can select the slot. Neither the prior nor the buffer was changed.

## Live coefficients and related weights

### Single-exercise starting rates

[`modelSpec`](../../web/engine.js#L1314-L1326) creates a key, starting slope and equipment step on demand. These slopes represent the change in difficulty associated with one rep at a fixed setup. They have no study attribution in the implementation. The same key can produce a different initial rate when configuration or the weighted benchmark changes.

| Exercise or setup | Key used for fitting | Starting coefficient and source |
|---|---|---|
| `box-hspu` volume | `box-volume-<deficit>` | `c.volumeRate` → `c.kgPerRep` → 2.5 vest kg/rep |
| `box-hspu` strength | `box-strength-<deficit>` | `c.strengthRate` → `c.kgPerRep` → 2.5 vest kg/rep |
| `wall-hspu` partial through floor | `wall-floor` | 1 cm/rep. Difficulty is negative head-target height, capped at floor. |
| `wall-hspu` primary deficit | `wall-primary` | 1 cm/rep of positive deficit |
| Wall work replacing a Box slot | `wall-volume` or `wall-strength` | 1 cm/rep of positive deficit, with separate limits |
| Weighted `pull-up` | Movement name and recorded grip | `min(8, (test BW + added kg)/30)` kg/rep, rounded to two decimals. Test BW falls back to `c.kg`. |
| Weighted `chin-up` | Movement name and recorded grip | Same formula with its own test and grip. No shared observations across names or grips. |

- [Defaults](../../web/engine.js#L5), [Box settings](../../web/sync.js#L20-L36) and [Box dosing](../../web/engine.js#L803-L876) identify the vest rates as user inputs or starting estimates. Base dosing clamps the configured rate to 0.5–5 kg/rep. Vest steps default to 2.5 kg and trials are limited to one available step no larger than 2.5 kg. Fixed vest and maximum load restrictions still apply. The model's separate override has different bounds.
- Weighted models require positive added kg and the return gate to permit the normal model. Standard increments default to 2.5 kg. Wall models use a 1 cm step. Wall changes wait for review. Timed holds, ordinary bodyweight pulls, dips, accessories, assistance and skill-stage changes have no separate fitted slope. A named full-ROM wall exercise has no independent full-ROM coefficient.

### What changes with logs

1. [Observation collection](../../web/engine.js#L1335-L1387) rebuilds training points from `snapshot.model`, `modelValue`, the first set and first RIR. Clean standardized first sets need 1–20 reps, explicit first RIR 0–4, date, recovery and comparable setup. The first set can qualify despite later issues under the existing checks. Confirmed dated tests with an explicit qualifying RIR may add `benchmarks[*].point`. A blank RIR cannot create that point. The rollover helper carries the latest 240 eligible historical points in `modelHistory` with cycle IDs.
2. [The slope fit](../../web/engine.js#L1388-L1437) takes up to 50 eligible dated points for the same key after a reset boundary. It pairs each at most once within a cycle, on distinct scheduled days, at different loads or depths and within 1 kg BW. The window is 14 days for weighted pulls and 21 days for Box or wall. Pull difficulty uses BW plus added weight. Let `x` be the change in difficulty in equipment steps, `y` the earlier minus later capacity in reps and `w = 2^(−age/84 − gap/28)`, in days relative to the newest point. Zero and reversed rep differences count.
3. With `β₀ = step/prior`, the fitted reps/step are `β = (Σwxy + 2β₀)/(Σwx² + 2)`. Keep the prior if `Σwx² = 0`, `Σwxy ≤ 0` or `β < 0.25β₀`. Otherwise convert back via `step/β`, bounded by 0.25–10 units/rep and 0.5–3 times the prior, then round to two decimals. The UI's coefficient confidence uses effective pairs, information, slope uncertainty and prediction errors. Its separate strength confidence uses recent prediction errors. Neither is a grade of published evidence.
4. [Model settings](../../web/review.js#L172-L201) persist by key in `modelSettings`. A user override of 0.25–10 wins over the fit. `enabled` and `from` gate application to upcoming work. `limit` constrains eligible wall slots. Reset uses `since` and preserves logs. The current rate, BW, prediction and target can be captured in a workout snapshot. A future fit is recomputed from observations.
5. [Capacity and target selection](../../web/engine.js#L1444-L1514) use the rate to express the test and recent sets at a common difficulty. The benchmark has weight 1. Up to five eligible recent observations within three weeks have weight `2 × 0.65^(weeks ago)` each. The ideal difficulty is `origin + (capacity − goal) × rate`. Actual trials and application are constrained by step, equipment, recovery, missed work and other checks. [An accepted in-block step-up](../../web/engine.js#L604-L645) can adjust the predicted reps by `−Δkg/rate`. The calculation reuses the fitted rate.

### Other load rules that can look like transfer

| Use | Existing rule and source |
|---|---|
| Weighted pull-up and chin-up estimates | [`estimated` and review](../../web/engine.js#L449-L484) use `(BW + added) × (1 + reps/30)`. [Progress](../../web/navigation.js#L139-L167) uses the recorded BW per result, completed test reps or eligible first-set reps plus reserve. Review compares tests at a common BW against the dosing benchmark. A one-rep drop at the same load or a decrease within 3% of estimated total is inside the review tolerance. |
| Normal weighted targets | [Weighted wave](../../web/engine.js#L539-L596) for a positive 4–8 rep weighted pull test uses volume/light/strength percentages of estimated total. Stages 0, 1 and 2 use 80/70/85, 83/70/86 and 86/72/88 percent respectively. Subtract current BW and round to the increment. [Legacy four-week code](../../web/engine.js#L316-L325) uses 80/70/85 and a 2.5 kg step. |
| Single preparation | [Peak](../../web/engine.js#L1676-L1714) caps total at the lower of estimated total and BW plus goal load. Across three weeks use 78/80/72% for volume, 65/65/60% for light and 86/89/82% for strength. Subtract BW and round down. The configurable goal is a percentage of BW, default 75% added. |
| Dips, skills and holds | [Initial calibration](../../web/engine.js#L325-L335) and [skill waves](../../web/engine.js#L554-L596) use fractions of the exercise's own maximum reps or seconds. Initial low/high fractions are 0.50/0.60, with 0.40 for light low. Later holds use 0.60/0.65 then 0.50/0.60. Later rep waves use 0.50/0.65 then 0.40/0.50 with rounding and special cases for low maxima. A weighted dip normally retains its tested kg. |
| Accessories | [`accessoryProgress`](../../web/engine.js#L1274-L1311) uses prior logs with the same exercise name. At the rep ceiling with enough reserve, it adds the logged step, default 1 kg, bounded to 0.25–10 kg. There is no load prediction from another slot choice and no machine identity check. |
| Weak-point trials | [Selection and memory](../../web/engine.js#L1844-L1893) rank ordered options with base scores 3, 2, 1 or 0 for cue only. Score = base + 4 per improvement − 2 per no improvement for that movement, limiter, cue and choice. `athleteMemory.trials` stores results. Inconclusive and joint-concern outcomes do not add wins or losses. These are selection scores. |

### Joint exposure

[The ledger](../../web/learning-records.js#L96-L110) calculates the following base units. [Weekly aggregation](../../web/learn.js#L32-L52) multiplies them by each register S/E/W value. Reference mass is `c.kg` with row BW as fallback. The weights are fixed in the catalog and [explicitly provisional](../../LEARNING.md#L50-L60).

| IDs or axis | Base units for completed sets |
|---|---|
| `pull-up`, `chin-up`, `dip`, `box-hspu`, `push-up-rings`, `push-up-floor`, `push-up-handles` | `sets × (BW + logged load) / reference mass` |
| All other `added-kg`, including the return cable | `sets × logged load / reference mass`, without doubling unilateral values |
| `resistance` and `none` | Set count only |
| Remaining depth, assistance and leverage work | `sets × BW / reference mass` |

Required missing inputs or mixed work generally leave exposure unknown. [Explicit mixed calibration arrays](../../web/learning-records.js#L189-L206) allow summing known loads set by set. The [shadow check](../../web/learning-shadow.js#L111-L142) removes outgoing work and adds the incoming base exercise at a ceiling across all three loading weeks. These exposure proxies cannot establish effective pressing mass for supported movements, strength ratios or injury risk.

### Descriptive learning weights

[Outcome trends](../../web/learning-outcomes.js#L88-L119) convert each sample to `raw reps + (difficulty − reference difficulty)/reference rate`. A linear slope in reps/week is multiplied by 4 for the period. [Healthy weight](../../web/learning-outcomes.js#L208-L245) is `0.5^(flag count)` when eligible and zero otherwise. [RIR consistency](../../web/learning-fatigue.js#L6-L18) uses `1/(1 + spread²)` when known. [`attachCarryover`](../../web/learn.js#L91-L117) tracks the previous assigned weekly dose for the same movement pattern, allowing a scheduled deload gap. It never predicts another exercise's gain.

## Other relationships and carryover questions

### Directional questions ranked by app impact

These are **questions for later review**, separate from the starting-load pairs. Each arrow means training A and measuring change in B independently. A later study would need to distinguish any training of B itself. None of these rows has an empirical carryover coefficient in this revision.

| Priority | Train A → observe B | Decision it could inform |
|---|---|---|
| 1 | Deep `box-hspu` → `wall-hspu` and separately `wall-hspu-full`. Repeat each comparison for shallow `box-hspu`. | Does improvement at either supported setup predict useful progress on the wall at a fixed target, or on a separately tested full-ROM standard? This is the live `wall-transfer` diagnostic. |
| 2 | Shallow `box-hspu` → deep `box-hspu` | The live `deep-lag` diagnostic asks whether shallow performance rises while the deeper setup stalls. Record actual depth, support and vest for both. |
| 3 | `box-bottom-pause` → regular deep Box and separately wall. `box-slow-lowering` → regular shallow Box and separately wall. `wall-reduced-range` → primary wall at the original depth. | Evaluate the three relevant HSPU trials. A change in the variant itself cannot stand in for improvement in the primary lift. |
| 4 | `pull-dead-stop` → regular `pull-up`. `chin-mid-pause` → regular `chin-up`. `dip-bottom-pause` → regular `dip`. | Would these secondary variations improve the matching strict primary on the same station and grip? The current slot limitations lower immediate impact. |
| 5 | Each chest option → wall or deep Box. Each triceps option, including `pressdown-pause` where eligible, → the specific pressing primary. Each biceps option → the specific pull or chin setup. | Weak-point choices for bottom, lockout or midrange work. Keep each intervention, target and actual equipment separate. A reported sticking point can guide a trial. Measure the outcome independently. |

[Live weak-point detection](../../web/engine.js#L1875-L1923) compares separate benchmark changes. [Shadow selection](../../web/learning-shadow.js#L83-L108) compares trends. Neither routine divides one exercise's gain by the other's. [Existing design notes](../../LEARNING.md#L349-L358) defer numerical transfer estimation. [Pressing guidance](../../COACHING.md#L46-L52) and [the wall transition](../../web/engine.js#L1042-L1064) preserve separate performance standards.

### Same-slot substitutions and possible strength comparisons

The four groups below exhaust the current interchangeable [accessory slots](../../web/engine.js#L1214-L1235). Within each row, each exercise can replace either of the others. The [weak-point map](../../web/engine.js#L1758-L1772) supplies a preference order, with actual selection subject to history, availability and safety. The app can ask for a fresh load for each name, so none of these pairs requires a conversion.

| Slot | IDs | Existing preference or restriction |
|---|---|---|
| Chest | `push-up-floor`, `push-up-handles`, `push-up-rings` | Floor → handles → rings for wall lag. Handles → floor → rings for deep lag or push bottom. Support and ROM prevent treating added kg as total resistance. |
| Triceps | `triceps-overhead-cable`, `pressdown`, `triceps-overhead-dumbbell` | Listed order for push lockout. No conversion between pulley setups, or from cable to DB. |
| Biceps | `curl-hammer`, `curl-cable`, `curl-dumbbell` | Listed order for pull middle or lockout. Hammer versus supinated DB is the comparison with the clearest common load unit, once execution is confirmed. |
| Side delts | `raise-lateral`, `raise-lateral-cable`, `raise-lateral-seated` | Manual choice. Standing versus seated DB has a common potential unit. No current weak-point preference. |

Weighted `pull-up` versus `chin-up` under documented grips is the most relevant additional total-mass comparison for the selected goals. The planner treats them as separate goals. [Strict singles](../../web/pathways.js#L153-L175) have a separate `singles` history with grip, date, kg and BW. A successful single can be submaximal. The current planner uses no pull/chin ratio, wall HSPU to dip ratio, universal grip multiplier or coefficient predicting a 90° push-up from a wall press. The [stage chains](../../web/catalog.js#L226-L231) describe order only. Keep planche, lever, balance, one-arm progression, assistance and all protected return work separate from kg conversions.

### Source status

The inspected source and documentation at the baseline revision give no published attribution for these coefficients. Phase 1 used no external publications. Phase 2 records study URLs, DOIs and full-text or abstract access separately in [evidence.csv](evidence.csv).

[Calibration fixtures](../../scripts/simulator/calibration.mjs#L31-L37) generate synthetic ratios from `0.85 + uniform() × 0.13` or offsets from `−4 + uniform() × 4`. The [trial simulator](../../scripts/simulator/trial.mjs#L53-L62) uses day offsets `[0, 3, 1]`. As the [simulation notes](../../LEARNING.md#L836-L867) state, these tests do not validate transfer. They supply no athlete priors. This inventory covers exercise relationships, load conversions, fitting, exposure and related decision weights. Unrelated UI, motion analysis, scheduling and simulator-only response parameters are outside that scope.

## Approved scope for Phase 2

- Keep the 54 IDs and seven variants, including weighted dips under `dip`. Include pull-up versus chin-up by grip at total system mass. Other lifts are indirect proxies with confidence capped at low.
- Use kg per dumbbell and the displayed setting of each specific cable setup. Cable curl, pressdown and overhead cable laterality remain unconfirmed. Keep machines, attachments and dumbbells separate.
- Keep rep offsets separate from strength ratios, longitudinal carryover and hypertrophy. Exclude planche, levers, balance, one-arm work, assisted work and rehab from this research.

See [Phase 2 findings](02-evidence.md) and [the evidence table](evidence.csv).
