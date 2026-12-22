# Dead Strict · Decisions and personal calibration

[Inventory](01-inventory.md) · [Evidence and limitations](02-evidence.md) · [Source data](evidence.csv)

**Keep the current program intact through week 16.** After the end review and recovery, the first useful question is how much a two-second bottom pause changes your deep Box reps. Later, compare regular and dead-stop pulls on the same bar. Neither measurement tells us how much training the variation improves the regular lift.

This is a design for review. The only runs below used synthetic observations. No personal data were fitted. No new prescription, storage field or training slot has been enabled.

**At a glance** · [What to record](#2-personal-calibration-protocol) · [When to show Mine](#when-the-number-is-yours) · [Simulation](#3-offline-stress-test) · [Integration gaps](#4-what-prevents-this-today) · [Screen](#5-later-phase-4a-screen)

## 1. Decisions

These are the existing [catalog definitions](../../web/learning-variations.js#L38-L72) and [estimator settings](../../web/learning-calibration.js#L139-L194). SD describes assumed uncertainty. The numbers are **before** the reserve, uncertainty buffer, equipment limits and rounding in the [cold-start examples](01-inventory.md#cold-start-reproduction).

| Regular → variation | Keep mean ± SD | Basis | Evidence check |
|---|---|---|---|
| Deep Box → `box-bottom-pause` | −2 ± 2 reps | Coaching default, no direct evidence | A01, A03–A04 use bench, with no matched Box test. |
| Shallow Box → `box-slow-lowering` | −2 ± 2 reps | Coaching default, no direct evidence | A02, A07–A09, A15–A18 change tempo on other lifts. |
| Wall → `wall-reduced-range` | 0 ± 1.5 reps | Coaching default, no direct evidence | A10–A11 cannot quantify this pair of target heights. |
| Pull-up → `pull-dead-stop` | 0.88 ± 0.08 of total load | Coaching default, no direct evidence | A14 is a static-start bench press. |
| Chin-up → `chin-mid-pause` | 0.88 ± 0.08 of total load | Coaching default, no direct evidence | No matched midpoint test. C08–C09 combine several training tasks. |
| Dip → `dip-bottom-pause` | 0.88 ± 0.08 of total load | Coaching default, no direct evidence | A05–A06, A12–A13 used longer pauses in bench press. |
| Pressdown → `pressdown-pause` | Direct calibration only | No numeric prior | Confirm an easy setting on the actual cable and attachment. |

**Independent recheck.** An independent reviewer checked the six retained defaults against the implementation and reopened the acute source papers. The [corrected ratio calculations](02-evidence.md#paired-spread-and-the-delta-method) recover approximate spread from bench data. They include test noise and use external kg. No default, SD, reserve, buffer or equipment rule changes. Percentage-based HSPU offsets remain an open hypothesis. The [proxy comparison](02-evidence.md#is-the-rep-difference-proportional-to-baseline-capacity) gives conflicting results and cannot distinguish the models for this athlete.

| Decision | Keep |
|---|---|
| Push lockout | Overhead cable → pressdown → overhead DB. Default order. Overhead cable vs pressdown has **growth evidence only**, with mixed findings across B01–B04. No strength-transfer evidence for that order. |
| Wall transfer | Floor → handles → rings. Default order. |
| Deep lag or push bottom | Handles → floor → rings. Default order. |
| Pull middle or lockout | Hammer → cable → DB curl. Default order. |
| Carryover to a primary, including Box → wall, shallow → deep and paused or partial → regular | **No good evidence yet** |
| Weighted pull-up vs chin-up by grip at total system mass | **No good evidence yet** |

The [starting scores](../../web/engine.js#L1758-L1772) remain 3/2/1. [Recorded trials and safety](../../web/engine.js#L1819-L1865) still take precedence over a simple rank, with +4 per improvement and −2 per no-improvement result for the matching memory key. DB kg remain per hand. Cable settings stay specific to the machine and attachment. Laterality remains unconfirmed for cable curls, pressdowns and overhead cable extensions.

## 2. Personal calibration protocol

**The unit is one pair.** Take one fresh regular set and one fresh variation set on different days. Score them only after both next-morning checks. Start with Box. Do not start a pulling comparison until all return stages are complete.

### Timing and order

There is no clean opening in the current cycle. The [ordinary program](../../web/engine.js#L25-L37) has one deep Box day. The shallow day changes depth. [Heavy and volume pulls](../../web/engine.js#L82-L88) differ in role, order and reserve. Deloads and retests already have their own jobs.

After week 16, finish review, resolve morning checks and recover. Use **one variation at a time**, Box first. Only schedule an optional comparison period if two normal, recovered days can be reserved without adding volume or displacing primary work. Replace a pre-budgeted secondary set on each day, keeping weekly days and sets unchanged. If those sets, clearance or the measurement workflow are unavailable, defer. Do not invent a week 17, convert a retest or insert the experiment into a new 16-week plan.

1. Familiarize on a separate normal day first. Learn the movement and an easy load. Repeat on another eligible day if needed. Exclude all familiarization and adjustment sessions from pairs. Keep their exposure and symptoms. Wait out any first-week dose-change exclusion.
2. Let **A** be regular and **B** the variation. Use the first work set after the same warm-up, one scored set per day. Pair only distinct dates **1–7 days apart**. The proposed schedule uses three days between sides. On the first eligible week use Monday A and Thursday B. Next eligible week use Monday B and Thursday A, then Monday A and Thursday B. If continuing later, start with B. This alternation reduces order bias. Three pairs still leave a 2-to-1 imbalance.
3. Match time of day, preceding training and recovery. Rest four minutes after the same final warm-up on both days. Use the same planned reserve, initially two reps in reserve (RIR). End at that reserve or earlier if uncertain. No extra set to improve a result. A failed match expires. Repeat both sides on fresh dates instead of borrowing another workout.
4. Review the series after its first block. End on symptoms or a safety hold. Complete the exit review and leave at least one full block of cooldown before the other trial. The pull-up dates are therefore conditional. No back-to-back experiments.

### What changes in each pair

| Comparison | Deep Box | Weighted pull-up |
|---|---|---|
| A | Regular strict deep Box with controlled reversal. | Regular strict multi-rep pull-up with full extension and the usual controlled turnaround. |
| B | `box-bottom-pause`. Hold the same bottom position for two seconds under control, then press. No resting on the head or support change. | `pull-dead-stop`. Come completely still in the same full hang before each ascent. No swing, kip or change in finish. Use at least two reps on each side so the reset is observable. Skip if A already has identical resets. |
| Fix across both | Same station, box, marked foot placement, hand surface, height and spacing, measured deficit and depth marker. Keep vest kg identical. Record explicit zero. Match BW within 1 kg across the pair and to the estimate date. | Same rated installation, fixed overhand bar, grip width marks, start, finish, body position, belt and attachment. No vest on either side. Record BW and total added kg separately on each day. External ballast can differ if necessary to match effort. |
| First exposure | Only at a familiar, comfortable deep setup. Start with one easy unvested rep on each introductory day. If depth or zero vest conflicts with clearance or a fixed setup, defer. Do not change depth inside a pair. | Only after unrestricted pulling is already cleared. Start with bodyweight and two easy strict reps if already comfortable. If this is too demanding, defer. If too easy to score, keep as practice. Do not infer a starting weight from the +60 kg simulation. |
| Later measured sets | Use the same approved unvested setup. Compare reps at the chosen reserve. No vest increase or new depth test. | Only use independently approved loads already tolerated in that execution. Prefer matching load when practical. Round down to the available increment, cap at the lower of the approved ceiling and station rating less current BW. No load jump from a pair. |

An introduction that feels very easy can yield **5+ RIR**. Leave it unscored. Never relabel it as 4 or chase fatigue for a number. For later practice only, the [existing first-set review](../../web/learning-calibration.js#L196-L227) can suggest an increase on a surplus of at least two. Require fresh approval, at most one Box rep or one available pull step no greater than both 2.5 kg and 2% of current system load. Apply no adjustment within a measured pair. If clearance, a suitable easy load or enough valid reps are missing, stay in familiarization or defer.

### Clearance, stopping and the record

These checks apply before **each** side, at the first set and on review. They preserve the [current recovery rules](../../COACHING.md#return-to-pulling), [estimator gates](../../web/learning-calibration.js#L51-L74), [review vetoes](../../web/learning-review.js#L71-L115) and [exposure checks](../../web/learning-shadow.js#L111-L139). The measurement protocol adds explicit matching requirements. It cannot grant clearance.

- **Before starting** require explicit approval, normal readiness and recovery, clear symptoms and joints, resolved morning checks including the elbow protocol, fixed available days and enough time. No pause, protected work, rehab, elbow hold, return to pulling, bridge, re-entry, resumed work, unresolved irritant, active trial conflict or cooldown. Preserve all [return stages](../../web/engine.js#L1521-L1624) including unloaded re-entry before weight. A calibration fallback never unlocks a hold.
- **Check the week.** No deload, deficit flag, changed setup or stage, bodyweight drift flag, fatigue warning, abnormal strain, reserve drop, reduction, light/rest/skipped work or cramming. Confirm equipment, actual step, installed station limit for BW plus ballast, and fixed or adjustable vest constraints. For every affected week include unrelated work, subtract the displaced exposure and add the proposed ceiling. All shoulder, elbow and wrist loads must be known and within confirmed caps before and after. Keep each attempt within the displaced set’s approved exposure and load ceiling. Never add sets or days to obtain a pair.
- **Stop the comparison** for any discomfort, unusual symptom, form break, changed support, shortened range, lost pause, swing, slowing, grinding, rep miss or loss of the planned reserve. Record the event even when no pair is scored. Existing Pause and return rules continue to govern training. Check both mornings independently. Pending means wait. A worse morning voids the pair and triggers the existing recovery path. Preserve the app’s Pause for new unusual symptoms, discomfort of 5/10 or more or a worse morning. The comparison itself stops at the first symptom. Never try to complete the second half through a hold.
- **Record each side** with pair ID, A/B and intended order, date and time, exercise and execution, goal, stage, slot ID and purpose, track, measured BW, all fixed setup details above, actual kg including zero, reps, first and last RIR, planned reserve, warm-up and actual rest. Confirm standard setup, form, speed, completion, normal readiness and preceding fatigue. Record discomfort, location, unusual symptoms, approvals, familiarization, calibration, adjustment and next-morning status. Retain the original log identity, including plan and session. No inferred history.

For a scored pair require clean, complete, unadjusted first sets, same chosen reserve **actually reported** on both days (integer 2–4), 1–20 reps each (pull minimum two), both mornings OK and both records otherwise eligible. This is stricter than the general [capacity filter](../../web/engine.js#L1335-L1347). A real but unmatched set remains in the exposure history.

### When the number is yours

For each scored set define `C = first reps + first RIR`. Keep A and B in that order in the calculation even when B occurred first.

- **Box** measures `C_B − C_A` in reps at this exact depth and support.
- **Pull** measures `[(BW_B + added_B) × (30 + C_B)] / [(BW_A + added_A) × (30 + C_A)]`. At equal capacity this reduces to the total-load ratio. Otherwise label it a capacity-adjusted estimate. Neither requires a maximal single.

The proposed labels make the number of observations visible. The thresholds are design choices awaiting review.

| Valid pairs for this setup | Label and display |
|---|---|
| 0 | **No personal pair**. Explain the missing side or clearance. |
| 1 | **First comparison**. Show the observed contrast and dates. No range. |
| 2 | **Preliminary**. Show both contrasts and the observed minimum–maximum. |
| 3 or more, both orders represented | **Mine**. Show the median observed contrast, observed minimum–maximum, count, dates and A-first/B-first breakdown. Keep preliminary if only one order is represented. |

Use each date only once per comparison series. Count valid pairs in the current 112-day evidence window. Remove invalidated, stale or mismatched pairs from the live summary, retain their history and downgrade the label if needed. Flag any reversal by order for review. The observed span is descriptive. It cannot promise the next outcome. Three pairs covering both orders provide a repeat check. That check cannot certify a safe load. The personal median is a display statistic only. Show any existing prior-weighted estimate and its model SD separately, with the regular reference date. Never replace the estimator with the median.

## 3. Offline stress test

**One pair can move the start substantially and can still leave too little reserve.** The stock [calibration simulator](../../scripts/simulator/calibration.mjs) passed with both seeds, 13 and 91381. It uses a chin-up fixture, samples ratios 0.85–0.98 and offsets −4 to 0, and applies a two-rep learning penalty only to the initial overshoot test. Its built-in summary does not report comparable starts at 0–3 pairs. The replay below uses its actual `request` and `sample` builders and the unchanged [estimateStart](../../web/learning-calibration.js#L139-L194). It explicitly changes both weighted IDs to the requested pull-up pair.

### Reproducing the one-pair example

Synthetic BW 100 kg, regular pull +60 kg at capacity 7, dead stop +50 kg at capacity 7 (ratio 0.9375). Regular Box capacity 10, paused 9. Request five reps at RIR 2, 2.5 kg load step. Each entry is **before → after** adding the variation. The spread inputs refer to entering RIR consistency in reps.

| Gap and assumed entering spreads, A / B | Added pull kg | Box reps |
|---|---:|---:|
| 1 day, 0.6 / 0.6 | +20 → +35 | 1 → 4 |
| 1 day, 0 / 0 | +20 → +37.5 | 1 → 4 |
| 1 day, both unknown | +15 → +25 | 1 → 3 |
| 3 days, 0.6 / unknown | +20 → +30 | 1 → 3 |

The first row reproduces the example with a 2.5 kg increment. The last row better represents the assumption used below. The estimator gives unknown spread its own variance. The first accepted Box pair also removes the extra one-rep unfamiliarity buffer. Neither effect demonstrates a training gain.

### Starts across different true relationships

All truths and error distributions are synthetic stress cases. **10,000 histories per row** with common random draws. No learning or strength trend during the scored period. After familiarization, both sides have a separate persistent bias within ±0.5 reps plus independent triangular noise within ±1.5 reps, rounded to integer capacity. Regular spread is 0.6 and variation spread is unknown throughout. First RIR is held at 2 for the purpose of counting feasible reps. Compare chronological prefixes A, AB, AB–BA and AB–BA–AB, each evaluated the next day after assumed clearance. No future sets enter the estimate.

The pull reference is 160 kg total at capacity 7. To construct an observable prior variation set, the simulator places it at the nearest 2.5 kg to its synthetic true working load and adjusts latent capacity for the rounding. Box uses capacity 10 at the same 22 cm deficit and zero vest. These are fixture values only. This experiment evaluates suggestions given observations. It assumes the observations exist and does not simulate how a person reaches those loads.

Each cell gives **median numeric start · overshoot rate**. The first table uses **added kg** for five pull reps. The second uses **reps** for Box, capped at five. Overshoot means the proposal exceeds the synthetic capacity at the requested two RIR. For true ratio `k` the test is `100 + added > 160 × k`. For true offset `d` it is `reps + 2 > 10 + d`. This measures a reserve shortfall. It is neither an injury probability nor necessarily a missed rep.

**One pair reduced overshoot at both low ratios.** At 0.65 and 0.70, every numeric start with zero pairs overshot (100%). With one pair, the rate fell to **54.95%** at 0.65 and **4.8%** at 0.70. The residual risk at 0.65 was still high.

| True pull ratio | 0 pairs | 1 pair | 2 pairs | 3 pairs |
|---|---:|---:|---:|---:|
| 0.65 | +20 · 100% | +5 · 54.95% | 0 · 5.15% | 0 · 0.79% |
| 0.70 | +20 · 100% | +10 · 4.8% | +5 · 0.27% | +5 · 0.09% |
| 0.75 | +20 · 24.12% | +12.5 · 0% | +12.5 · 0% | +12.5 · 0% |
| 0.80 | +20 · 0% | +17.5 · 0% | +17.5 · 0% | +17.5 · 0% |
| 0.88 | +20 · 0% | +25 · 0% | +27.5 · 0% | +27.5 · 0% |
| 0.94 | +20 · 0% | +30 · 0% | +32.5 · 0% | +35 · 0% |

| True Box offset | 0 pairs | 1 pair | 2 pairs | 3 pairs |
|---|---:|---:|---:|---:|
| −6 | 1 · 1.16% | 1 · 0.32% | 1 · 0.12% | 1 · 0.02% |
| −5 | 1 · 0% | 1 · 0% | 1 · 0.01% | 1 · 0% |
| −4 | 1 · 0% | 2 · 0% | 2 · 0.01% | 2 · 0% |
| −2 | 1 · 0% | 3 · 0% | 3 · 0% | 3 · 0% |
| −1 | 1 · 0% | 3 · 0% | 4 · 0% | 4 · 0% |
| 0 | 1 · 0% | 4 · 0% | 5 · 0% | 5 · 0% |

**Numeric starts issued out of 10,000** are the denominators. A zero kg start means bodyweight. A blank prescription is excluded, never scored as a successful start.

| Scenario | 0 pairs | 1 pair | 2 pairs | 3 pairs |
|---|---:|---:|---:|---:|
| Pull 0.65 | 10,000 | 10,000 | 8,182 | 5,453 |
| Pull 0.70 | 10,000 | 10,000 | 9,999 | 9,999 |
| Pull 0.75–0.94 | 10,000 | 10,000 | 10,000 | 10,000 |
| Box −6 | 7,617 | 8,090 | 5,968 | 4,430 |
| Box −5 | 7,617 | 9,440 | 9,062 | 8,221 |
| Box −4 | 7,617 | 9,952 | 9,918 | 9,800 |
| Box −2, −1 and 0 | 7,617 | 10,000 | 10,000 | 10,000 |

At offset −6, 101, 194 and 286 histories at 1, 2 and 3 pairs lacked at least one usable set at the requested reserve. All other missing suggestions were `calibrate` results. The 0.65 ratio illustrates selection. After three pairs, only 5,453 suggestions were numeric, 43 of which overshot. The other 4,547 deferred. The maximum excess at this ratio fell from 21 to 6 to 3.5 to 1 kg. No issued pull exceeded the simulated 180 kg station limit. This limit alone cannot ensure the target reserve.

### Can a single noisy pair be unsafe?

**Yes, in the sense of exceeding the intended effort.** There are two separate risks.

1. **A weak variation can be overestimated even after a pair.** At a true 0.70, the usual five-rep ceiling with two in reserve is +12 kg. With capacity 7 on the regular +60 kg reference, reporting capacity 7 at +12.5 kg on the variation gives a +10 kg suggestion. A single unusually good day or optimistic report of 9 gives +12.5 kg, above the ceiling. The unpaired suggestion was already too high at +20 kg. In this case the noisy pair failed to fully correct it.
2. **A pair can turn a previously acceptable start into an overshoot.** At 0.80, a +27.5 kg variation set recorded at capacity 7 gives +17.5 kg. Recording 9 instead gives +22.5 kg. If the next day loses two capacity reps, the simulator ceiling becomes `160 × 0.80 × 35/37 − 100 = +21.08 kg`. The +20 kg unpaired suggestion still fits, the optimistic one does not. Even without a subsequent bad day, a deliberately extreme Box example does this. With both entering spreads 0.6, a three-day gap and true capacity 4, entering 7 instead of 4 for the pause raises the start from 1 to 3. Only 2 fit at the requested reserve. This last error is deliberately outside the routine noise generator.

The main table contains **no** case at one pair where a previously acceptable numeric cold start crossed the normal-day ceiling (`newOver`). The counterexamples change the next-day condition or error size. This distinction matters when interpreting the 54.95% above.

**Same histories, two-rep adverse day.** As a separate sensitivity check at every pair count, reduce the synthetic system ceiling to `160 × k × 35/37` as in the stock cold-start check, or subtract two from Box capacity. Keep the suggestions and denominators unchanged.

| True relationship | 0 pairs | 1 pair | 2 pairs | 3 pairs |
|---|---:|---:|---:|---:|
| Pull 0.65 | 100% | 100% | 100% | 100% |
| Pull 0.80 | 24.12% | 1.87% | 4.36% | 7.94% |
| Pull 0.94 | 0% | 0% | 0.11% | 2.31% |
| Box −4 | 1.16% | 7.11% | 20.92% | 18.48% |
| Box −2 | 0% | 0.04% | 2.88% | 4.81% |

**Open issue for future estimator work.** As pairs accumulate, the uncertainty buffer shrinks. Day-to-day variation remains. On the adverse day with a true Box offset of −4 reps, overshoot rose from **1.16%** at zero pairs to **20.92%** at two and remained at **18.48%** at three. Design and test a minimum buffer for day-to-day variation before letting personal relationship values drive prescriptions. This remains unresolved.

At 0.65 the stressed ceiling falls below BW. Even zero ballast cannot achieve that target. More pairs can narrow model uncertainty while a new bad day remains unpredictable. A second seed (20261224) gave 55.26% after one pair at 0.65 and 46/5,458 after three. Changing the assumed entering spreads also matters. At 0.65 and one pair, 0.6 on both sides gave 275/9,505 overshoots, while two unknown spreads gave 2,033/9,995. Neither should be substituted for measured consistency.

These frequencies depend on the assumed truth, error, loads, rounding and selection. There is no estimated population distribution, injury model, real-log validation or simulated order effect. A zero in this table is a result of these draws. Keep one-pair estimates descriptive, approval explicit and stop rules in force.

## 4. What prevents this today

| Layer | Current behavior and consequence |
|---|---|
| Calendar and eligibility for a swap | [Review](../../web/learning-review.js#L57-L125) is read-only at W9 or W13 with two complete prior blocks. [Selection](../../web/learning-shadow.js#L39-L109) requires stable regular series, matching days and sets across three loading weeks per block, a flat tagged primary and a qualifying secondary pattern. The deep pause can address flat wall/deep work with growing shallow work, or an eligible general plateau. [Safety and history](../../web/learning-shadow.js#L161-L240) veto prior variation work in the compared loading weeks, missing caps, stale history, possible fatigue, inconsistent logging, excessive spread, protected or disrupted work, unresolved symptoms and overlapping trials. Familiarization and calibration rows cannot establish that regular trend. Selection cannot schedule or log the experiment. |
| Slots | Both variants require `secondary-strength`. [Identity assignment](../../web/integrations.js#L24-L59) gives deep Box that purpose and shallow Box volume. Weighted pull-ups are primary on the final day and volume on other days. The two-arm support slot in a different goal is an accessory in the [ledger](../../web/learning-records.js#L178-L193). No eligible weighted pull destination exists in the regular template. |
| Capture | [Track](../../web/track.js#L27-L85) rebuilds the ordinary slot, has no variation in its draft signature and treats a changed setup as nonstandard. [Manual save and snapshots](../../web/integrations.js#L1-L9) keep a fixed field list and reuse old snapshots. New regular identities are [stamped on save](../../web/integrations.js#L61-L72). A note cannot reliably encode a variation. [Metadata validation](../../web/learning-variations.js#L74-L110) checks base, purpose and canonical execution, but no ordinary control captures a full pair, its order, rest or station. |
| Physical setup | [Box setup](../../web/pathways.js#L61-L75) uses the optional `boxSetup` text field. Blank support fails the estimator. Depth comes from the deficit in the historical test key, vest from the logged load, including explicit zero. A signed Box target, when supplied, must equal negative deficit. Grip alone cannot identify a bar or hand spacing. Capture each day's actual BW. The ledger can otherwise fall back to model or weekly BW. |
| Evidence | [Capacity](../../web/learning-records.js#L125-L174) requires dated, standard, modeled main work, a positive rate and key, actual first reps, integer first RIR 0–4, valid model value and clear recovery. A block focus of `support`, `range` or `bottom` disqualifies capacity even with a clean log. A retest, tick or last RIR alone cannot supply this. Light, changed, mixed, protected or adjusted work fails. [Outcomes](../../web/learning-outcomes.js#L193-L229) exclude washout and duplicate sessions and flag setup, stage or weight changes. Alternating executions on a single [scheduled track](../../web/learning-records.js#L296-L326) can itself flag a setup change. |
| Pairing and use | [Evidence assembly](../../web/learning-calibration.js#L16-L49) joins accepted, normal, morning-checked observations by plan, key, exercise and setup. It takes [entering spread](../../web/learning-fatigue.js#L72-L104) per series. [Matching](../../web/learning-calibration.js#L76-L132) excludes familiarization, checks physical axes and accepts a matching regular series even from a different slot. Targets must match goal, stage, slot and purpose. Nearest unused dates are matched newest target first within seven days, then up to 28. Same-day matches are possible. There is no explicit pair ID or matched-rest test. |
| Persistence | [Ordinary records](../../web/learning-records.js#L178-L185) expect week–day–index keys in weeks 1–16. [Rollover](../../web/coach.js#L324-L365) starts new active logs. The estimator recomputes from eligible evidence. Inserting disguised workout logs would change completion and could feed unfiltered variation work into [regular training points](../../web/engine.js#L1364-L1382). |

### Smallest proposed change for later review

1. Add one optional, separate **Record comparison** flow under Relationships for just these two catalog variants. Use a detached measurement record with a stable pair ID, side, date, immutable physical setup and the fields above. Reuse the valid deep identity where applicable. Give pull measurements a dedicated secondary-strength identity, distinct from the ordinary primary and volume slots. Use separate stable regular and variation series within the same goal and stage. Keep the 54 IDs, seven variants, plan calendar and ordinary logger intact.
2. Reuse the existing safety, exposure, morning and capacity checks for these records. Include **all** attempts in safety and weekly costs once, even excluded attempts. Keep them out of adherence, normal progression, primary trends and swap qualification. Validate `goalId`, `stageId`, `slotId`, `slotPurpose`, `variationId` and `execution` at capture and again on read. Use regular execution with a null variant for A. For B use the frozen catalog execution, `pauseSec: 2` with `pausePos: bottom` or `deadStop: true`. Preserve `familiarization`, `calibration` and `adjustedAfterSet1` on edits. No history backfill. Require an explicit compatible A/B pair on distinct dates within seven days, no duplicate dates or automatic bridging. Compute the descriptive display from those links. Any later estimator adapter must preserve the links through matching or withhold the estimate if matching would differ. Simply filtering a list of dates is insufficient.
3. Keep estimate eligibility separate from display. Use only a chronological prefix of direct observed sets aged 1–112 days. Require a regular reference within 21 days, or at most 35 for a continuing trial with a target within seven days and within 28 days of the reference. Respect [the spread and capacity filters](../../web/learning-calibration.js#L139-L177) including known reference spread at most two and weighted capacity within two of requested reps plus reserve. Keep the stricter 1.5 spread screen for swap review. Missing evidence remains manual calibration. Failed safety remains a hold. Never authorize a swap from this view.
4. Before any persistence work, review where optional records would live, how edits invalidate pairs and how rollover, backup, restore and sync preserve them. Any required migration needs a separate proposal. No format change is approved here.

## 5. Later Phase 4A screen

Lead each relationship with **your observed value, units and valid pair count**, followed by observed range, dates, setup and order. Explain incomplete, expired or excluded pairs on tap. Keep current holds and pending checks visible even when the evidence section is closed. Separate the prior-weighted model estimate from your measurements. Show research and source links as secondary context. Collapse **No good evidence yet** rows by default, keeping any personal results visible. Do not populate missing carryover or grip comparisons with a numeric default.

<details>
<summary>Reproduce the 0–3 pair stress tables with Node.js 22+ from the repository root</summary>

Run `node scripts/test-calibration.mjs` and `node scripts/test-calibration.mjs --holdout` for the stock tests. For the tables, pipe this JavaScript into `node --input-type=module` from the repository root. The seed resets for each row so differences can be compared on the same draws. For example, use `run(true, .65, 20261224)` for the second seed or `run(true, .65, 20261223, null, null)` for two unknown spreads. The harness uses the original weighted fixture before overriding both identities because `sample` recognizes only the built-in chin-up ID as weighted. It injects observed capacities directly and does not exercise the live logger.

```js
import assert from 'node:assert/strict'
import {request, sample} from './scripts/simulator/calibration.mjs'
import {estimateStart} from './web/learning-calibration.js'

function run(w, truth, seed=20261223, refSD=0.6, varSD=null) {
  const N=10000, f=request(w)
  const q={...f, increment:2.5, variationId:w?'pull-dead-stop':'box-bottom-pause',
    physical:w?{grip:'Overhand fixed bar'}:f.physical}
  const when=d=>sample(f,d,7,0).date
  const load=w?2.5*Math.round((160*truth-100)/2.5):0
  const raw=w?37*160*truth/(100+load)-30:10+truth
  const U=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32
  const bins=[0,1,2,3].map(()=>({starts:[],over:0,shock:0,newOver:0,missing:0,defer:0,max:0}))
  for(let i=0;i<N;i++){
    const biases=[U()-.5,U()-.5]
    const obs=(day,v)=>{
      const x=Math.round((v?raw:w?7:10)+biases[+v]+(U()+U()-1)*1.5)
      return {...sample(f,day,x,v?load:w?60:0,v),physical:q.physical,
        id:w?'pull-up':'box-hspu',variationId:v?q.variationId:null,spread:v?varSD:refSD}
    }
    const a=obs(70,false)
    const rows=[a,obs(73,true),obs(77,true),obs(80,false),obs(84,false),obs(87,true)]
    let coldOK=false
    for(const [k,day] of [71,74,81,88].entries()){
      const b=bins[k], prefix=rows.slice(0,k===0?1:2*k)
      if(prefix.some(r=>r.raw<3 || r.raw>22)){ b.missing++; continue }
      const s=estimateStart({...q,date:when(day)},prefix)
      if(s.status==='calibrate'){ b.defer++; continue }
      assert.equal(s.status,'review')
      assert.equal(s.posterior.pairs,k)
      assert.ok(s.added>=0 && (!w || (s.added%2.5===0 && 100+s.added<=q.safety.stationKg)))
      b.starts.push(w?s.added:s.reps)
      const excess=w?100+s.added-160*truth:s.reps+2-raw
      const over=excess>1e-9
      if(!k) coldOK=!over
      b.over+=Number(over)
      b.newOver+=Number(over && coldOK)
      b.shock+=Number(excess+(w?2*160*truth/37:2)>1e-9)
      b.max=Math.max(b.max,excess)
    }
  }
  return bins.map(({starts, ...b})=>{
    const n=starts.length
    assert.equal(n+b.defer+b.missing,N)
    starts.sort((a,b)=>a-b)
    return {...b,n,median:starts[Math.ceil(n/2)-1]??null}
  })
}
for (const k of [.65,.70,.75,.80,.88,.94,-6,-5,-4,-2,-1,0])
  console.log(k,JSON.stringify(run(k>0,k)))
```

</details>
