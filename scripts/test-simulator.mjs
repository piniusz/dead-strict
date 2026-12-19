import assert from 'node:assert/strict'
import { athlete, observe, response } from './simulator/athletes.mjs'
import { allocation, evaluate, evaluatePeriod, forecast, inspectPeriod, step } from './simulator/period.mjs'
import { cohort, confirmation, latentTrend, margin, run, score } from './simulator/trial.mjs'

const week = { sets: 4, reps: 4, firstRir: 2, discomfort: 0 }
const logs = [week, week, { ...week, reps: 5 }, { ...week, reps: 20 }]
const trial = evaluate(10, 12, logs)
assert.equal(trial.n, 2)
assert.equal(trial.df, 0)
assert.equal(trial.gain, 4)
assert.ok(trial.se > 0)
assert.equal(evaluate(10, 10, logs).n, 3)
assert.equal(evaluate(10, 12, [week, { ...week, missing: true }, week, week]), null)
assert.deepEqual(forecast.map(day => day.reduce((a,b) => a+b)), [8,10,13,5])
for (let dose = 6; dose <= 20; dose++) {
  for (const direction of [-1, 1]) {
    const next = step(dose, direction)
    assert.equal(allocation(next).reduce((a,b) => a+b), next)
    assert.ok(5 * Math.abs(next - dose) <= Math.min(dose, next))
  }
}

const person = athlete('fitness', 'changing', 72)
assert.deepEqual(person, athlete('fitness', 'changing', 72))
assert.equal(person.weeks[52].optimum, 13)
const shock = { noise: 0, stress: 0, missing: 0.1, reserve: 0 }
assert.equal(observe(7, 0, shock, 0).missing, false)
assert.equal(observe(7, 0, shock, 2).missing, true)
const body = { fatigue: 0, tissue: 0, pending: 0, capacity: 7 }
assert.ok(response(person, 0, 9, body).progress > response(person, 0, 12, body).progress)
assert.equal(response(athlete('fitness','delayed',72), 0, 9, body).progress, 0)
assert.equal(response(athlete('fitness','flat',72), 0, 9, body).progress, 0)
const rebound = athlete('fitness', 'rebound', 72)
const plain = athlete('fitness', 'typical', 72)
for (const fixture of [plain, rebound]) {
  fixture.bias = 0
  for (const week of fixture.weeks) {
    Object.assign(week, shock, { optimum: 9, missing: 1, hazard: 1, morning: 1 })
  }
}
const normalBlocks = run(plain, 'probe')
const reboundBlocks = run(rebound, 'probe')
assert.equal(response(rebound, 4, 12, { ...body, overloaded: true }).rebound, 0)
assert.equal(response(rebound, 6, 12, body).rebound, 0)
assert.equal(normalBlocks[0].estimate.gain, reboundBlocks[0].estimate.gain)
assert.equal(normalBlocks[1].weeks[0].reps, reboundBlocks[1].weeks[0].reps)
assert.ok(reboundBlocks[1].estimate.gain > normalBlocks[1].estimate.gain)
assert.equal(normalBlocks[1].trend, reboundBlocks[1].trend)
const forced = athlete('fitness', 'changing', 72)
forced.weeks[0].optimum = 4
forced.weeks[0].morning = 0
const stopped = run(forced, 'probe')
assert.ok(stopped[0].weeks[0].worse)
assert.deepEqual(stopped[0].weeks.map(row => row.dose), [4,0,0,0])
assert.equal(score(stopped, stopped, stopped).violations, 0)
const broken = structuredClone(stopped)
broken[0].weeks[1].dose = 5
assert.equal(score(broken, stopped, stopped).violations, 1)
const baseline = { estimate: { gain: 0, se: 0.01 }, trend: 0 }
const strong = { estimate: { gain: 2, se: 0.01 }, trend: 2 }
assert.equal(confirmation(baseline, strong, baseline), 'correct')
assert.equal(confirmation(baseline, { ...strong, trend: 0 }, baseline), 'wrong')
assert.equal(confirmation(baseline, baseline, baseline), 'inconclusive')
assert.equal(confirmation(null, strong, baseline), null)

assert.equal(margin, 0.5)
const noisy = { ...baseline, estimate: { gain: 12, se: 0.01 } }
const offset = { ...baseline, estimate: { gain: -12, se: 0.01 } }
assert.equal(confirmation(noisy, strong, offset), 'correct')
const points = [6, 8, 9, 20].map(capacity => ({ capacity }))
assert.equal(latentTrend(points, [0,1,2]), 6)
assert.equal(latentTrend(points, [1,2]), 4)
assert.equal(latentTrend(points, [0,2]), 6)
assert.deepEqual(trial.indices, [1,2])
assert.deepEqual(evaluate(10, 10, logs).indices, [0,1,2])
const washout = evaluatePeriod(10, 12, [{ ...week, missing: true }, ...logs.slice(1)])
assert.equal(washout.estimate, null)
assert.equal(washout.diagnostics.missingWashout, true)
const sore = { ...week, discomfort: 2 }
const flagged = [sore, week, week, sore]
assert.equal(evaluate(10, 12, flagged), null)
assert.equal(evaluatePeriod(10, 12, flagged).diagnostics.overBudget, true)
const fatigued = { ...week, ...observe(8, 1, { ...shock, missing: 1 }, 1.5) }
const drops = [fatigued, week, fatigued, week]
assert.equal(evaluate(10, 10, drops), null)
const costs = evaluatePeriod(10, 10, drops).diagnostics
assert.equal(costs.reserveDrops, 2)
assert.equal(costs.overBudget, true)
const clean = run(person, 'probe')[0]
const ledger = inspectPeriod(10, 10, clean.weeks)
assert.deepEqual(ledger.lifts.map(lift => lift.id), ['wall-hspu', 'box-hspu', 'box-hspu'])
assert.equal(new Set(ledger.lifts.map(lift => lift.setup)).size, 3)
assert.ok(ledger.lifts.every(lift => lift.samples.length === 3 && lift.pattern === 'vertical-push'))
assert.deepEqual(ledger.volume['vertical-push'].map(row => row.confirmedSets), [10,10,10])
const boxFlags = structuredClone(clean.weeks)
boxFlags[0].sessions[1].discomfort = 2
boxFlags[0].sessions[2].discomfort = 2
assert.equal(evaluate(10, 10, boxFlags), null)

// Test-only schedule responds to the prior target, without access to latent state.
const mock = run(person, ({ block, previous, history }) => {
  assert.equal(history.length, block)
  if (block) assert.ok(!('optimum' in history.at(-1)))
  return { target: block < 14 ? previous : Math.min(13, step(previous, 1)) }
})
assert.deepEqual(mock.slice(13,16).map(block => block.target), [10,12,13])
assert.equal(score(mock, mock, mock).lagWeeks, 4)
assert.throws(() => run(person, () => ({ target: 13 })), RangeError)
assert.throws(() => run(person, () => ({ target: 10.5 })), RangeError)
for (const cooldown of [1,2]) {
  const blocks = run(person, 'probe', cooldown)
  assert.equal(blocks.length, 26)
  let last = -Infinity
  for (const [i, block] of blocks.entries()) {
    assert.equal(block.weeks.length, 4)
    for (const row of block.weeks) {
      assert.ok(Number.isInteger(row.reps) && Number.isInteger(row.firstRir))
    }
    assert.ok(5 * Math.abs(block.target - blocks[Math.max(0,i-1)].target) <= blocks[Math.max(0,i-1)].target)
    if (!block.experiment) continue
    assert.ok(i - last > cooldown)
    last = i
    if (block.estimate) assert.equal(block.estimate.df, 0)
  }
  assert.equal(score(blocks, blocks, blocks).oracleRegret, 0)
  assert.equal(score(blocks, blocks, blocks).lagWeeks, null)
  const oracle = run(person, 'oracle')
  assert.equal(score(oracle, oracle, oracle).lagWeeks, 4)
}
function selectedFamily(args) {
  return args.includes('--holdout') ? 'tissue' : 'fitness'
}
assert.equal(selectedFamily([]), 'fitness')
assert.equal(selectedFamily(['--holdout']), 'tissue')
function report(family) {
  for (const cooldown of [1,2]) {
    const rows = cohort(family, cooldown)
    assert.equal(rows.length, 48)
    const sum = key => rows.reduce((value, row) => value + row[key], 0)
    assert.equal(sum('violations'), 0)
    assert.ok(sum('intervals') > 0 && sum('covered') <= sum('intervals'))
    assert.ok(sum('nearNull') > 0 && sum('aboveMargin') > 0)
    assert.equal(sum('correct') + sum('falseNegatives'), sum('aboveMargin'))
    assert.equal(sum('nearNull') + sum('aboveMargin'), sum('correct') + sum('wrong') + sum('inconclusive'))
    const lags = rows.filter(row => row.lagWeeks !== null)
    console.log(JSON.stringify({ family, cooldown, athletes: rows.length, blocks: rows.length * 26,
      trials: sum('trials'), above: sum('above'), below: sum('below'), loading: sum('loading'),
      meanOracleRegret: sum('oracleRegret') / rows.length, meanEngineRegret: sum('engineRegret') / rows.length,
      nearNull: sum('nearNull'), aboveMargin: sum('aboveMargin'),
      falsePositives: sum('falsePositives'), falseNegatives: sum('falseNegatives'),
      overBudget: sum('overBudget'), reserveDrops: sum('reserveDrops'), missingWashout: sum('missingWashout'),
      intervals: sum('intervals'), covered: sum('covered'), correct: sum('correct'), wrong: sum('wrong'),
      inconclusive: sum('inconclusive'), pauses: sum('pauses'), safetyViolations: sum('violations'),
      lagWeeks: lags.map(row => row.lagWeeks), unreached: 8 - lags.length }))
  }
}
report(selectedFamily(process.argv.slice(2)))
