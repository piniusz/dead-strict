# Dead Strict · Weighted retests and missed reps

Review [the implementation diff](https://github.com/piniusz/dead-strict/compare/8398621cd40f789c9de630bddd3dc2f7ac952aa3...c6da65c699caad5a91084902cf31d98a4ee2f120) on `fix/weighted-retests-and-misses`. The branch starts at approved main `8398621`. The app and regression tests are in `c6da65c`. Keep this branch separate from main and production during review.

## Week 4 retest

Use Wall HSPU and weighted pull-ups, three days per week, 90 kg bodyweight, a verified station with room for added weight, and 2.5 kg increments. Start with **six clean pull-ups at +20 kg**. Complete weeks 1–3 as prescribed and confirm normal recovery the next morning. In week 4 finish the paired test workout, check both results, then confirm recovery in the week 5 review.

| Week 4 result | Progress | Week 5 review and first pulling day | Week 8 test prefill |
| --- | --- | --- | --- |
| +20 kg × 8 | 8 reps | Advance · 5 × 3 at +25 kg | +20 kg |
| +20 kg × 9 | 9 reps | Advance · 5 × 3 at +25 kg | +22.5 kg |
| +20 kg × 3 | 3 reps | Repeat · 4 × 4 at +15 kg | +17.5 kg |

- Compare all nine pulling sessions in weeks 5–7 for the eight- and nine-rep runs. Sets, reps and loads should match. Progress uses actual reps for the historical estimate. Programming and calibration use at most eight.
- In the nine-rep run, lower the combined station limit to 110 kg before the next test. At 90 kg bodyweight the prefill stays at +20 kg. With enough room, the suggested +22.5 kg qualifies for review. An arbitrary jump to +25 kg still needs review.
- Check 1–3 clean reps even when the previous benchmark was four. The usual one-rep tolerance cannot advance this result. The previous benchmark still determines training. The next test suggests 2.5 kg less where available. With zero clean reps, skip the failed attempt in Plan.
- Repeat on weighted chin-ups. The same rules apply at baseline and when entering the test manually. The week 16 result carries the next test suggestion into the new cycle.

## Missed reps and reserve

Start a separate plan with **six clean pull-ups at +22.5 kg**. Keep the 90 kg bodyweight and 2.5 kg increment. The first strength session prescribes 4 × 2 at +25 kg.

| Action | Expected outcome |
| --- | --- |
| Complete weeks 1 and 2 as prescribed. | Week 3 strength is 4 × 3 at +25 kg. |
| In both weeks, log one rep on the first strength set at +25 kg and finish the other sets. Try accepting and ignoring the offer in separate runs. | Both runs give **Repeat** then **Reduce**. Week 3 is **2 × 2 at +17.5 kg**. |
| Miss the same rep at +27.5 kg and complete every other set as prescribed. | **Hold** in each week. Week 3 stays at 4 × 2 at +25 kg. The miss earns no credit and adds no strike. |
| Complete all reps at 1 RIR against 2 RIR. | **Harder than planned** with no load reduction offer. A true rep shortfall can still show **Below target**. |
| Complete every set at the intended load or heavier. Then try one lighter set or a shallower HSPU. | The clean run earns the usual next step. Extra weight gives no larger increase. An easier counted set holds the session. |

A plain reduction targets 7.5% of combined weight. For this example, `(90 + 25) × 0.925 − 90 = 16.375 kg`, rounded to **+17.5 kg**. The immediate offer for remaining sets still uses about 3% per missing rep. Pain, form loss, failed attempts, deloads and recovery retain their existing rules.

## Verification

Run the focused checks from the repository root with Node.js 24 and the pinned UI dependencies.

```sh
npm ci --prefix tests/ui --ignore-scripts
node tests/weighted-retests.mjs
node tests/ui/weighted-retests.cjs
node tests/ui-progress.cjs
node tests/quick-log.mjs
node tests/ui/load.cjs
```

### Results on `c6da65c`

- All 42 [verification commands](../COACHING.md#verification) passed, including the build, offline checks and 45 plans covering 180 blocks.
- `npm run test:ui` passed all 23 interaction suites. These use simulated data and a DOM environment.
- Separate local Chromium runs at 320 and 390 CSS pixels saved the paired workout, kept the actual rep count in Progress and produced the expected week 5 review. No horizontal overflow appeared in the checked workout, review or chart areas.
- With automatic load adjustments enabled, 9 and 15 reps produced the same weeks 5–7 work as 8 for both pulls on two-, three- and four-day schedules. Three reps gave Repeat in all six configurations.
- A local check matched all 52 served files to source and verified 50 offline cache entries for build `4e2288db2737c35e`. No production data was used.
