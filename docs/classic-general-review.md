# Classic with General push, General pull and muscle priorities

Review branch `feat/classic-general-accessories` starts at `93d7de5`.

## What to verify

1. Open **Set goals & restrictions** or edit a draft in **More**. Stay in Classic. Each direction accepts a specific goal, General development or Off. Choose up to two non-overlapping muscle priorities. Switching styles should keep these selections. Existing plans and completed logs stay intact until you generate a new plan.
2. Select both General directions and preview each schedule. Two days combine push and pull. Three days use the Adaptive General layout. Four alternate push and pull. A single direction supports two or three days. Check that compounds precede isolation exercises, day order controls work and changing an accessory affects only the intended day from the effective week.
3. Start a General-only plan. There are no baseline or maximum tests. Open **Plan → Review block** after each fourth week. Verify that weeks 5, 9 and 13 unlock and the closing review can start the next cycle. Check Progress before logging and again after logging two weeks.
4. Choose two specific goals and **Arms + Shoulders**. Use wall partials and weighted chin-ups on three days to check the recovered ramp from 4/4/4/2 to 7/7/10/5 weekly sets for biceps, triceps, side delts and rear delts. With two specific goals, clearing priorities restores the former accessory controls.
5. Check **Plan → Bodyweight**. Maintain follows the base volume. In Bulk, log three comparable flat visits on a priority muscle and review the optional two weekly sets from week 9. In Cut, two consecutive rep drops across three comparable visits can trim a set, down to two. At rollover the phase and proven isolation weights carry forward. Accepted Bulk bonuses reset.
6. Confirm morning checks, held station loads, pain stops and saved workout edits. A General pull should respect the verified station limit for added weight. A pause in pulling should leave unaffected pressing available.

## Three-day example

Choose **Classic → Wall handstand push-up → Wall partials**, **General pull** and **Arms + Shoulders**. Use a wall result of 2 reps at a 12 cm head target, 8 bodyweight box reps at a 12 cm deficit and 5 at a 22 cm deficit. These are three separate tests. The two box variations retain their own Classic progressions.

| Day | Week 1 Classic pressing | General pulling | Muscle priorities |
| --- | --- | --- | --- |
| 1 | Wall partials 3 × 1 at 12 cm | Strict pull-up 3 × 6–10, assist as needed | Dumbbell curl 2 × 8–12, pressdown 2 × 10–15, lateral raise 2 × 12–20 |
| 2 | Box HSPU 3 × 5 at 12 cm | Ring row 3 × 8–12 | Hammer curl 2 × 10–15, reverse fly 2 × 12–20 |
| 3 | Box HSPU 2 × 3 at 22 cm | Neutral-grip pulldown 2 × 8–12, ring row 2 × 10–15 | Dumbbell curl 2 × 10–15, overhead cable extension 2 × 10–15, lateral raise 2 × 12–20 |

Classic keeps lighter weeks 4, 8, 12 and 16. Only the specific movements have retests in weeks 4, 8 and 16. Week 15 uses the Classic prescription. General exercises and muscle priorities use the rep ranges and actual logged weights. Two clean, recovered visits at the top of a range can earn one step.

## Reproduce

Use Node 24 and the [training guide](../COACHING.md#verification) for the full check list. The focused checks use fictional data. Classic parity requires the Git object for `17a384f`.

```sh
git fetch origin feat/classic-general-accessories
git switch feat/classic-general-accessories
npm run build
node scripts/validate-artifact.mjs
node tests/classic-general.mjs
node tests/classic-parity.mjs
npm ci --prefix tests/ui --ignore-scripts
node tests/ui/classic-setup.cjs
npm run test:ui
```

[Engine tests](../tests/classic-general.mjs) cover 820 combinations of goals, levels and schedules, full 16-week cycles with reloads, Classic strength comparisons, nutrition, accessory progression and recovery. [Interaction tests](../tests/ui/classic-setup.cjs) cover the three pressing tests, General-only schedules, exercise order, draft reload, variation changes, phase carry and block reviews.
