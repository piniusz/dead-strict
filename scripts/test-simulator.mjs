import assert from 'node:assert/strict'
import { athlete, observe, response } from './simulator/athletes.mjs'
import { allocation, evaluate, forecast, step } from './simulator/period.mjs'
import { cohort, confirmation, run, score } from './simulator/trial.mjs'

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
assert.equal(response(athlete('fitness','rebound',72), 4, 9, body).rebound, 0.8)
const forced = athlete('tissue', 'changing', 72)
forced.weeks[0].morning = 0
const stopped = run(forced, 'probe')
assert.ok(stopped[0].weeks[0].worse)
assert.deepEqual(stopped[0].weeks.map(row => row.dose), [10,0,0,0])
assert.equal(score(stopped, stopped, stopped).violations, 0)
const broken = structuredClone(stopped)
broken[0].weeks[1].dose = 5
assert.equal(score(broken, stopped, stopped).violations, 1)
const baseline = { estimate: { gain: 0, se: 0.01 }, gain: 0 }
const strong = { estimate: { gain: 2, se: 0.01 }, gain: 2 }
assert.equal(confirmation(baseline, strong, baseline), 'correct')
assert.equal(confirmation(baseline, { ...strong, gain: 0 }, baseline), 'wrong')
assert.equal(confirmation(baseline, baseline, baseline), 'inconclusive')
assert.equal(confirmation(null, strong, baseline), null)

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
for (const family of ['fitness', 'tissue']) {
  for (const cooldown of [1,2]) {
    const rows = cohort(family, cooldown)
    assert.equal(rows.length, 48)
    const sum = key => rows.reduce((value, row) => value + row[key], 0)
    assert.equal(sum('violations'), 0)
    assert.ok(sum('intervals') > 0 && sum('covered') <= sum('intervals'))
    const lags = rows.filter(row => row.lagWeeks !== null)
    console.log(JSON.stringify({ family, cooldown, athletes: rows.length, blocks: rows.length * 26,
      trials: sum('trials'), above: sum('above'), below: sum('below'), loading: sum('loading'),
      meanOracleRegret: sum('oracleRegret') / rows.length, meanEngineRegret: sum('engineRegret') / rows.length,
      intervals: sum('intervals'), covered: sum('covered'), correct: sum('correct'), wrong: sum('wrong'),
      inconclusive: sum('inconclusive'), pauses: sum('pauses'), safetyViolations: sum('violations'),
      lagWeeks: lags.map(row => row.lagWeeks), unreached: 8 - lags.length }))
  }
}
