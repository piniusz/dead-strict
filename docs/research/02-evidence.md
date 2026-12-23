# Dead Strict · Phase 2 evidence review

22 December 2026 · [Exercise inventory](01-inventory.md) · [Finding-level data](evidence.csv)

**None of the six numeric variations has a usable direct estimate of the mean effect or its between-person spread.** The closest evidence for pressing comes from bench press. It gives conflicting answers about how many reps a pause costs and how best to predict that cost. The only directly studied exercise pair in this review concerns triceps growth. Whether those accessories improve a sticking point remains open.

| App decision | What the search established |
|---|---|
| First prescription for a variation | No matched HSPU rep offsets or weighted variant ratios. The [cold start examples](01-inventory.md#cold-start-reproduction) reproduce what the existing estimator does. They are separate from the empirical results. |
| Order of weak-point options | Two trials compare overhead cable extensions with pressdowns for muscle growth. No complete 3/2/1 order is supported by main-lift outcomes. |
| Transfer to the primary | A mixed program improved a timed wall HSPU test. Partial bench training sometimes improved full bench strength. No isolated transfer estimate for the requested pairs. |
| Weighted pull-up vs chin-up | No usable paired 1RM results by grip at total system mass. |

## How to read the evidence

This was a targeted search of indexed papers, PubMed, PMC, publisher and author copies, plus a screen of public lifting data and rules. It is not a registered systematic review. Searches combined exercise names and synonyms (including pike, feet-elevated, deficit, dead hang, lock-off and supinated) with 1RM, repetitions to failure, eccentric duration, pause, range, training, transfer and hypertrophy. Searches included null comparisons, alternative techniques and grip terminology in several languages. The conclusions describe sources located and opened by this review. A gap does not imply a zero effect.

The CSV contains **57 findings from 25 papers**. Related sets, groups, outcomes and anatomical sites often share people. Use `study_id` to identify them. The 53 indirect findings name the proxy and have a low confidence ceiling. The four direct findings cover two cable exercises under the studied conditions. No confidence ratings or starting coefficients are assigned here.

- **Ratio** is measured 1RM B divided by 1RM A at one point in time. The available summaries give ratios of group means. Exact moments of individual ratios require additional information. For A12–A14 the paired correlations allow a first-order approximation to the SD.
- **Rep offset** is B minus A in reps. `baseline_reps` gives A. For acute comparisons `percent_change` is `100 × (mean B / mean A − 1)`. A paper with only a direction has a blank numeric value. Reps are never converted into 1RM.
- **Carryover** rows record longitudinal evidence. Read `metric` and `unit` for the actual outcome, usually change in B after training A. Where available, `reported_data` gives A's gain and comparator results. A program that also trains B cannot isolate A's contribution. No row estimates improvement in B per unit gained on A.
- **Hypertrophy** describes tissue size only. A difference of growth percentages is in percentage points. For longitudinal rows the percent field gives a reported within-group change where applicable. A blank is unavailable or inapplicable.
- **Spread** belongs to `spread_for`. A vertical bar separates marginal SDs in the stated order. A pre/post SD pair cannot supply the SD of individual changes without covariance. Adjusted confidence intervals in B15–B16 remain CIs. No SE or CI was converted to a participant SD. Neither study precision nor test repeatability measures differences between people in their response.

The 54 IDs and seven variants in the inventory are unchanged. Keep dumbbells in kg per hand. The cable setting applies only to that machine and attachment. Laterality for cable curl, pressdown and overhead cable extension remains unconfirmed. No cable settings are converted. All proxy lifts below are indirect and capped at low.

## A · What changes on the day?

The comparison is regular → variation. Rep tests need matching support, hand height, range except for the intended depth change, load and effort. A weighted comparison needs the same setup, documented grip and bodyweight plus external load.

| App pair and required contrast | Closest observation, with CSV IDs | Direct mean / between-person spread |
|---|---|---|
| `box-hspu` → `box-bottom-pause`, deep Box with 2 s pause | A01 reports fewer bench reps with bottom rest. In A03–A04 a 2 s bench pause changed 8.3 to 6.8 reps in men and 7.4 to 8.5 in women. Both groups used less weight to match initial speed. | Missing / missing |
| `wall-hspu` → `wall-reduced-range`, higher target | A10t1 went from 16 to 28.4 reps for a top half bench at the same relative intensity, with different kg. Bottom half gave 23.4 (A10b1). A11s1 went from 23.3 to 25.8 when switching from a cambered to straight bar. Neither gives reps per cm. | Missing / missing |
| `box-hspu` → `box-slow-lowering`, shallow Box at 3-0-X-0 | A02 and A07 support fewer bench reps with slower lowering. First sets at 2 vs 6 s went from 11.2 to 9.5 close grip and 12.7 to 10.6 wide. A08–A09 found 38.2 regular, 38.6 slow and 51.3 fast floor push-ups with whole-cycle pacing. | Missing / missing |
| `pull-up` → `pull-dead-stop` | A14 compares a moving reversal to a static start on a Smith bench, 81.4 to 76.7 kg. The bar start height also changed. A regular strict pull single can already start motionless. | Missing / missing |
| `chin-up` → `chin-mid-pause`, 2 s at midpoint | No suitable 1RM contrast. A pause while supporting the body halfway up differs from resting a bar at the bottom. C08–C09 study training over time. | Missing / missing |
| `dip` → `dip-bottom-pause`, 1 s on the same bars | A05–A06 paused/touch-and-go bench ratios were 0.935 and 0.925. A12–A13 found 0.927 and 0.929. All used a 2 s chest pause. | Missing / missing |

In A03–A04 the condition-by-sex interaction persisted after log transformation. This cannot identify the cost at a fixed load. A15–A16 also show why tempo matters to interpretation. Bench 1RM was similar at volitional and 2 s lowering (121.4 vs 120.9 kg, p = .92), falling to 113.8 kg at 5 s. These are strength measurements only.

### Paired spread and the delta method

For A12–A14 it was possible to recover the approximate SD across people of **paired differences in bench kg** from published rounded inputs. The formula is `√(SD_A² + SD_B² − 2r × SD_A × SD_B)`. The correlation here reconstructs covariance within an acute paired test. It provides no evidence of transfer.

| Finding | A → B, kg | SD A, SD B, r | Mean difference, kg | SD of difference, kg |
|---|---|---|---:|---:|
| A12 | 66.1 → 61.3 | 18.4, 17.6, .98 | −4.8 | 3.687 |
| A13 | 32.3 → 30.0 | 6.7, 5.9, .96 | −2.3 | 1.950 |
| A14 | 81.4 → 76.7 | 13.8, 12.7, .98 | −4.7 | 2.867 |

The A12–A13 authors express the touch-and-go advantage in the reverse direction. The CSV divides the published paused mean by the touch-and-go mean. The kg SD alone is insufficient. The underlying paired summaries also allow an **approximate SD of individual ratios** using the delta method. For `q = mean_B / mean_A`, linearize `B/A` at the two means. Its fluctuation is approximately `(ΔB − q × ΔA) / mean_A`, which gives

`SD(B/A) ≈ √(SD_B² + q² × SD_A² − 2 × r × q × SD_A × SD_B) / mean_A`.

For example, A12 uses `q = 61.3 / 66.1`, giving `√(17.6² + q² × 18.4² − 2 × .98 × q × 18.4 × 17.6) / 66.1 ≈ 0.05306`. Repeating the calculation at the limits of rounding a correlation to two decimal places gives the following sensitivity check.

| Finding | q | Published r | SD at r − 0.005 | SD at published r | SD at r + 0.005 |
|---|---:|---:|---:|---:|---:|
| A12 | 0.92738 | 0.98 | 0.05918 | 0.05306 | 0.04613 |
| A13 | 0.92879 | 0.96 | 0.05716 | 0.05399 | 0.05063 |
| A14 | 0.94226 | 0.98 | 0.03550 | 0.03179 | 0.02760 |

Only `r` varies here. Means and SDs are held at their printed values. These endpoints show rounding sensitivity only. They carry no confidence level. The ratio SDs are first-order approximations that include test noise. They concern **external bench load** in two chest-pause samples (A12–A13) and a static brake start (A14). All three are indirect. Weighted pull-ups, chin-ups and dips use total system mass. These results do not justify changing the app's 0.08 prior SD. The CSV retains the paired kg differences in `spread`.

One further spread is recoverable for A03–A04 together. With two within-person conditions, the raw interaction test in the mixed ANOVA is the squared two-group t test on individual rep differences. From Table 2, `F(1,36) = 5.8`. The pooled within-sex SD of those differences is approximately `|−1.5 − 1.1| / √(5.8 × (1/19 + 1/19)) = 3.33 reps`. This uses rounded means and the common-variance model. It gives one pooled spread for bench at matched velocity, with no sex-specific SD. The CSV keeps each group's marginal SDs in `spread` and records this shared calculation in both rows.

Three related sources explain why a close match can fail. The [pull-up and dip reliability study](https://www.researchgate.net/publication/308111270_RELIABILITY_OF_PULL_UP_DIP_MAXIMAL_STRENGTH_TESTS) (full text) used a 2 s still hang and a 4 s dip descent without matching alternative conditions. The [climber study](https://pmc.ncbi.nlm.nih.gov/articles/PMC10540777/) (full text) compared jump techniques but did not test two weighted 1RMs with and without a dead stop. The [HSPU work compendium](https://pmc.ncbi.nlm.nih.gov/articles/PMC13749379/) (full text) models mechanical work and supplies no paired strict capacity tests.

### Is the rep difference proportional to baseline capacity?

**Unresolved for HSPU.** No study supplied matched HSPU observations over a range of starting capacities. As a sensitivity check, I compared the two models on published bench group means. Each comparison holds the protocol fixed within its own study.

For each cell take `A = baseline_reps` and `D = value = B − A`. Hold out each set position in turn, including both grips for that position in A07. On the remaining cells, estimate a fixed offset `d = mean(D)` and a proportional offset `p = Σ(A × D) / Σ(A²)`. Predict the omitted B cells with `A + d` and `A × (1 + p)`. Report the unweighted mean absolute error over the held-out cells, in reps. For the last row, leave out each cohort in turn.

| Data | Held-out unit | Fixed error | Percentage error |
|---|---|---:|---:|
| A07c1–5 and A07w1–5, descent time, 20 women | Set position, 10 cells | 0.285 | 0.121 |
| A10t1–3, full to top half, 10 men | Set position, 3 cells | 4.733 | 1.229 |
| A11s1–3, cambered to straight, 18 men | Set position, 3 cells | 0.967 | 0.768 |
| A17–A18, both phases slowed, 36 advanced and 32 novice men | First set by cohort, 2 cells | 0.000 | 0.472 |

Holding out a whole grip in A07 gave 0.228 vs 0.119 reps, or 0.400 vs 0.162 using first sets alone. The contrary result in A17–A18 comes from rounded means of 8 → 4 and 9 → 5. Both lost exactly four reps on those numbers. A pause effect was not pooled across the different loads and groups of A03–A04.

The first three rows mix fresh and fatigued sets from the **same participants**. A set average is a poor substitute for a new athlete. The ROM studies also change kg or bar geometry. The differences in the table quantify prediction of published averages only. A decisive test would need paired first sets from different baseline capacities at the same Box support, vest and depth, or the same pair of wall targets, with people or sessions held out.

The [acute tempo review](https://link.springer.com/article/10.1186/s13102-026-01848-w) (full text) emphasizes work, time under tension and protocol. [Sakamoto and Sinclair](https://pubmed.ncbi.nlm.nih.gov/16937964/) (abstract) found a larger speed effect at lower intensities. A [longitudinal tempo meta-analysis](https://pubmed.ncbi.nlm.nih.gov/40692176/) (abstract) reports uncertain maximal-strength effects. These studies address different outcomes and do not settle the HSPU model.

## B · Do the accessory choices predict a better primary lift?

The [weak-point map](../../web/engine.js#L1758-L1772) sets the starting order below. Each line reads from score 3 to 2 to 1. The question is whether choosing an option improves the specified primary more than choosing the others.

| Trigger | Current order | Evidence on strength transfer |
|---|---|---|
| Push lockout | Overhead cable → pressdown → overhead DB | No trial compared these options on wall, Box or dip lockout. |
| Wall transfer | Floor → handles → rings | No wall test comparing surfaces. |
| Deep lag or push bottom | Handles → floor → rings | No depth-matched Box test or evidence for reversing the first two places. |
| Pull middle or lockout | Hammer → cable → DB curl | No weighted pull-up or chin-up comparison among these options. |

### Longitudinal strength outcomes

**Triceps.** In B05–B07, lying barbell triceps presses alone improved their own 1RM by 23.2%. Bench change was +9.9% (p = .21). Combining both exercises gave +23.6% or +22.3% on bench depending on order, compared with +27.1% for bench alone. There was no significant between-group difference. In B15–B16 adding both triceps and curl work produced similar adjusted 10RM changes to compound training alone on bench (+10.6 vs +10.8 kg) and pulldown (+8.0 vs +8.2 kg). Neither study isolates a preferred cable option. I excluded a separate trained-women paper after reading the [publisher's expression of concern](https://www.mdpi.com/2075-4663/14/6/240) (full notice).

**Chest.** Band-resisted floor push-ups improved Smith bench 1RM by a reported 13.65% (B08). Sling push-up endurance rose 92% while bench changed by only 1.5 kg (p = .420, B09). Conversely, suspension training with a Yoak beat stable push-ups on an isometric chest press by a reported 9.2% (B11). That challenges a blanket preference for stability. The devices, loading, designs and outcomes differ. This is no basis for a floor-versus-rings effect size.

**Biceps.** B13 found greater gains on the specific 10RM exercise each arm trained, curl or row. B16 found no clear added pulldown benefit from bundled isolation work. Neither compared grip-specific vertical pulling. A [curl grip study](https://pmc.ncbi.nlm.nih.gov/articles/PMC13640259/) (full text) reports muscle activation, which cannot rank long-term strength gains.

### Muscle growth considered separately

- **Triceps, direct at the exercise level.** In 21 participants, 12 weeks of unilateral overhead cable work produced greater MRI volume growth than pressdowns for whole triceps (19.9% vs 13.9%) and long head (28.5% vs 19.6%). B01–B02 use the Results and figure. The Discussion prints 13.5% for the pressdown whole-muscle result. In B03–B04, nine women had numerically larger overhead gains at both ultrasound sites, with no clear difference (p = .618 and .641). Duration, range and measurement differed. Both trials tested strength in the trained exercise itself. Neither trial tested overhead DBs, paused pressdowns or main-lift performance.
- **Chest.** The sling trial found 16% greater elbow extensor thickness after training (B10). It lacked a stable comparison. That outcome cannot rank the options for chest growth.
- **Biceps.** B12 favored DB curls over rows for elbow flexor thickness (+11.06% vs +5.16%). B14 found similar changes for cable and barbell preacher curls (+7% vs +8%, p = .346). Neither ranks the three app curls. The [single- vs multi-joint meta-analysis](https://www.researchgate.net/publication/359785878_Hypertrophic_Effects_of_Single-_Versus_Multi-Joint_Exercise_of_the_Limb_Muscles_A_Systematic_Review_and_Meta-analysis) (abstract) found a trivial pooled size difference across a broader set of exercises. A broad average can obscure individual muscle and site effects.

## C · What improved after training?

Only longitudinal interventions enter this section. Evidence that A was trained, that A improved, and that B improved is identified separately. Without an isolated intervention and an independently measured outcome, there is no way here to attribute a share of B's improvement to A.

### Box to wall

C01–C02 give the closest wall outcome. Male collegiate gymnasts continued gymnastics and added six weeks of Smith shoulder press, dips and pull-ups or continued gymnastics alone. Ten per group completed the study. Values are mean changes ± SD of participants' changes.

| Group | Shoulder press 1RM, kg | Wall-facing HSPU, reps in 40 seconds |
|---|---:|---:|
| Conventional resistance training | +9.79 ± 4.65 | +4.70 ± 3.59 |
| Low-load blood flow restriction training | +7.13 ± 4.09 | +8.30 ± 3.74 |
| Gymnastics control | +2.71 ± 3.07 | +0.40 ± 1.78 |

Both active arms beat control on HSPU. The difference between the two active arms was unclear after baseline adjustment (p = .388). The test required speed, light foot contact and full extension. Its 15 cm sponge cue on an inversion stand cannot be translated to depth relative to the hands. Neither arm trained or tested Box. Dividing rep change by shoulder press gain would conflate the entire program, skill and endurance.

### Shallow to deep and partial to regular

No direct depth-transfer study was found. The closest longitudinal evidence comes from bench press.

| Finding | Trained variation and its own test | Change in full-range 1RM | What complicates the comparison |
|---|---|---|---|
| C03–C04 | Top two thirds +6.1 kg, top third +7.1 kg. Only the former was significant. | +5.0 and −0.2 kg respectively, neither significant. Full-training group +8.9 kg. | Different portions of the lift. The two comparisons share controls. |
| C05 | Progressively deeper partials, no independent partial test | +8.55 kg vs +7.82 kg with full training | Heavy partials changed depth each week. The study did not establish equivalence. |
| C06 | Lockout partials, no independent partial test | +24.33 lb vs +25.00 lb full | No clear group difference in men. Partial and full training differed in tempo and load. |
| C07 | Similar lockout protocol, no independent partial test | +16.88 lb vs +25.39 lb full | Full training was favored in this separate sample of women. Comparing trials cannot establish a sex difference. |

For C06 the partial arm's paired test gives `SD(change) = |24.33| × √15 / |−7.134| ≈ 13.209 lb`, using rounded data and 14 degrees of freedom. This is dispersion of changes in the full lift alone.

The [ROM meta-analysis by Pallarés and colleagues](https://pubmed.ncbi.nlm.nih.gov/34170576/) (abstract) favored full ROM for strength overall. [Wolf and colleagues](https://journal.iusca.org/index.php/Journal/article/download/182/250/1391) (full text, Figure 7) found a small, uncertain upper-body difference when mixing outcomes. The two syntheses pool different endpoints. Neither supplies a change in deep Box capacity for a given shallow Box gain.

### Pauses, dead stops and controlled lowering

C08–C09 followed climbers doing multi-angle 7 s lock-offs, explosive pulls and climbing. In the relevant arm (seven participants) strict weighted pull-up 1RM rose 2.2% (SD 3.6%) vs −1.5% (SD 3.2%) for controls. The 21.9% mean increase in maximum repetitions had no clear between-group effect. The training bundled different tasks, did not test a 2 s midpoint chin-up separately and did not establish the needed grip match. No attributable regular-lift gain was found for any of the paused app variants. Acute pause penalties in section A answer a different question.

## D · Weighted pull-up vs chin-up

The target is a pair of strict maximal singles in the same person. For fixed-bar overhand A and underhand B, the ratio would be `(BW_B + added_B) / (BW_A + added_A)`. Record grip orientation and width, bar or rings, dead-hang standard, finish, and BW at each test. Keep neutral handles and rotating rings separate. No usable estimate or spread was found. There is no D row in the CSV because none of the screened results supplied the requested contrast.

| Source screened | Reason excluded from the ratio |
|---|---|
| [Dickie et al.](https://pubmed.ncbi.nlm.nih.gov/28011412/) (abstract) | Grip orientations compared by EMG in 19 trained men. No paired maximal loads. |
| [Pronated grip-width study](https://pubmed.ncbi.nlm.nih.gov/32669057/) (abstract) | Fourteen trained men compared self-selected and shoulder-width grips, both pronated. No supinated test. |
| [Strength Level comparison](https://strengthlevel.com/strength-standards/pull-ups-vs-chin-ups/lb) (full page) | Separate aggregate standards lack individual pairings, common bodyweight and verified execution. |
| [ISF rulebook](https://streetlifting.am/docs/rules/ISF_EN_Technical_Rules_Book_Ver_3.1.pdf) (full text, edition 4.0, Figure 1) | Either pronated or supinated grip is permitted. A competition label alone cannot identify the grip. |
| [Incline prone row](https://reference-global.com/article/10.2478/bhk-2026-0028?tab=article) and [low-pulley row](https://revistaretos.org/index.php/retos/article/download/107771/79975) (both full text) | Indirect only. The first estimated 1RM from a rep test and found a width effect without a clear orientation effect. The second estimated some maxima from two or three reps on a pulley. Neither measured paired weighted vertical singles. |

## Pairs with no usable direct evidence

The following gaps remain even where a proxy or a related growth result is available.

| Question | Missing comparisons |
|---|---|
| Acute means and between-person spread | All six pairs in A. The seventh variant, `pressdown-pause`, is individually calibrated. No matched 1 s lockout estimate was found. |
| HSPU transfer | Shallow and deep Box each → wall at fixed target and separately → full wall. Shallow Box → deep Box. Paused deep Box → regular deep Box or wall. Slow shallow Box → regular shallow Box or wall. Reduced-range wall → original wall depth. |
| Weighted and cable transfer | Dead stop → regular pull-up. Midpoint pause → regular chin-up. Paused dip → regular dip. Paused pressdown → regular pressdown or pressing primary. |
| Weak-point transfer | Each floor, handle and ring push-up → wall or deep Box. Each overhead cable, pressdown and overhead DB option → the specific pressing primary. Each hammer, cable and DB curl → pull-up or chin-up. |
| Relative muscle growth | Overhead DB vs either cable triceps option, paused vs ordinary pressdown, all three push-up surface comparisons and all three curl option comparisons. |
| Grip strength ratio | Paired weighted pronated vs supinated 1RM at total system load, with width and station identified. |

## Source register

Finding IDs map to [evidence.csv](evidence.csv). Each row there records the opened URL, DOI, access level, exact location, design, population, units and limitations. The links below group rows by paper. Context reviews and excluded sources are linked where discussed and do not add independent observations.

| Findings | Study | Access |
|---|---|---|
| A01–A02 | Pryor et al. 2011 | [Abstract](https://pubmed.ncbi.nlm.nih.gov/21881531/) |
| A03–A06 | Deng et al. 2026 | [Publisher page → Download PDF](https://link.springer.com/article/10.1186/s13102-026-02311-6) · [Full text](https://link.springer.com/content/pdf/10.1186/s13102-026-02311-6_reference.pdf) |
| A07c1–5, A07w1–5 | Wilk et al. 2019 | [Full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC6724586/) |
| A08–A09 | Hsu et al. 2011 | [Full text](https://www.researchgate.net/publication/267995821_Effect_of_Push-up_Speed_on_Upper_Extremity_Training_until_Fatigue) |
| A10b1, A10t1–3 | Tsoukos et al. 2024 | [Full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC11057609/) |
| A11s1–A11s3 | Krzysztofik et al. 2021 | [Full text](https://www.nature.com/articles/s41598-021-94338-7.pdf) |
| A12–A13 | García-Ramos et al. 2021 | [Full text](https://www.researchgate.net/publication/349089046_Concentric-Only_Versus_Touch-and-Go_Bench_Press_One-Repetition_Maximum_in_Men_and_Women) |
| A14 | García-Ramos et al. 2018 | [Full text](https://www.researchgate.net/publication/318094025_Differences_in_the_Load-Velocity_Profile_Between_Four_Bench_Press_Variants) |
| A15–A16 | Wilk et al. 2020 | [Full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC7126254/) |
| A17–A18 | Maszczyk et al. 2020 | [Full text](https://www.termedia.pl/Journal/-78/pdf-35862-10?filename=10_1002_Article_corr.pdf) |
| B01–B02 | Maeo et al. 2023 | [Full text](https://onlinelibrary.wiley.com/doi/10.1080/17461391.2022.2100279) |
| B03–B04 | Stasinaki et al. 2018 | [Full text](https://www.mdpi.com/2411-5142/3/2/28) |
| B05–B07 | Brandão et al. 2020 | [Full text](https://paulogentil.com/pdf/Varying%20the%20Order%20of%20Combinations%20of%20Single-%20and%20Multi-Joint%20Exercises%20Differentially%20Affects%20Resistance%20Training%20Adaptations.pdf) |
| B08 | Calatayud et al. 2015 | [Full text](https://roderic.uv.es/bitstreams/9b37d667-9048-4ecb-81de-33572f0f9d02/download) |
| B09–B10 | Kohirumaki et al. 2019 | [Full text](https://paulogentil.com/pdf/TREINO%20DE%20FORC%CC%A7A/Hipertrofia/Suspended%20Push-up%20Training%20Augments%20Size%20of%20not%20only%20Upper%20Limb%20but%20also%20Abdominal%20Muscles.pdf) |
| B11 | Lima et al. 2018 | [Abstract](https://pubmed.ncbi.nlm.nih.gov/29979278/) |
| B12–B13 | Mannarino et al. 2021 | [Full text](https://paulogentil.com/pdf/Single-Joint%20Exercise%20Results%20in%20Higher%20Hypertrophy%20of%20Elbow%20Flexors%20Than%20Multijoint%20Exercise.pdf) |
| B14 | Nunes et al. 2020 | [Full text](https://res.mdpi.com/d_attachment/ijerph/ijerph-17-05859/article_deploy/ijerph-17-05859.pdf) |
| B15–B16 | Barbalho et al. 2018, men | [Full text](https://www.pagepressjournals.org/index.php/bam/article/download/7827/7612) |
| C01–C02 | Li et al. 2026 | [Full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC12925195/pdf/) |
| C03–C04 | Martínez-Cava et al. 2022 | [Full text](https://www.researchgate.net/profile/Alejandro-Belmonte-3/publication/336099330_Bench_Press_at_Full_Range_of_Motion_Produces_Greater_Neuromuscular_Adaptations_Than_Partial_Executions_After_Prolonged_Resistance_Training/links/5d90e1e992851c33e9488527/Bench-Press-at-Full-Range-of-Motion-Produces-Greater-Neuromuscular-Adaptations-Than-Partial-Executions-After-Prolonged-Resistance-Training.pdf?origin=publication_detail) |
| C05 | Landram et al. 2026 | [Full text](https://www.mdpi.com/2411-5142/11/1/72) |
| C06 | Massey et al. 2004 | [Full text](https://paulogentil.com/pdf/An%20Analysis%20of%20Full%20Range%20of%20Motion%20vs.%20Partial%20Range%20of%20Motion%20Training%20in%20the%20Development%20of%20Strength%20in%20Untrained%20Men.pdf) |
| C07 | Massey et al. 2005 | [Full text](https://paulogentil.com/pdf/Influence%20of%20Range%20of%20Motion%20in%20Resistance%20Training%20in%20Women%20-%20Early%20Phase%20Adaptations.pdf) |
| C08–C09 | Vigouroux and Devise 2024 | [Full text](https://www.mdpi.com/2306-5354/11/1/85/pdf) |
