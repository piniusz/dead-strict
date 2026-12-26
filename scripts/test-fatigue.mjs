import assert from 'node:assert/strict'
import { fatigueReport, outcomeLedger } from './learning-node.mjs'
import { fatiguePeriods } from '../web/learning-fatigue.js'

function fixture(values, month = 0) {
  const state = { planId: 'fiction', c: { kg: 99 }, logs: {} }
  for (const [index, first] of values.entries()) {
    const week = index + 1 + Math.floor(index / 3)
    state.logs[week + '-0-0'] = {
      workoutDate: new Date(Date.UTC(2026, month, 5 + 7 * (week - 1))).toISOString().slice(0, 10),
      actual: '4,4,4', firstRir: String(first), lastRir: '2', standardSet: 'on', modelValue: 12,
      form: 'yes', complete: 'yes', joints: 'ok', discomfort: 0, slow: 'no',
      snapshot: { n: 'Wall HSPU partials', s: 3, rir: 2, handHeight: 0,
        testKey: 'Wall HSPU partials • 12 cm head target · Hands on floor',
        model: { key: 'wall-floor', kind: 'depth', rate: 2, bw: 99, partial: true } }
    }
  }
  return state
}

const lift = state => fatigueReport(state)[0].lifts[0]
assert.deepEqual(fatiguePeriods({ doses: [], periods: [] }), [])
assert.deepEqual(fatigueReport({}), [])
const stable = fixture([2,2,2])
const original = structuredClone(stable)
const outcomes = outcomeLedger(stable)
const [report] = fatigueReport(stable)
assert.deepEqual(stable, original)
assert.deepEqual(outcomeLedger(stable), outcomes)
assert.deepEqual(fatigueReport(stable), [report])
assert.equal(report.mode, 'consistency only')
assert.equal(report.accuracy, null)
const clean = report.lifts[0]
assert.equal(clean.observations[0].firstRir, '2')
assert.equal(clean.observations[0].lastRir, '2')
assert.equal(clean.fatigue.status, 'no repeated signal')
assert.equal(clean.entering.spread, null)
assert.deepEqual(clean.consistency, { sessions: 3, df: 2, spread: 0, uncertaintyWeight: 1 })
const sparse = lift(fixture([2,2]))
assert.equal(sparse.consistency.spread, null)
assert.equal(sparse.consistency.uncertaintyWeight, null)
assert.equal(sparse.fatigue.status, 'insufficient evidence')
const decline = lift(fixture([3,2,2]))
assert.equal(decline.fatigue.status, 'possible fatigue')
assert.deepEqual(decline.fatigue.declines, ['2-0-0','3-0-0'])
assert.equal(lift(fixture([3,1,3])).fatigue.status, 'no repeated signal')
const drops = fixture([3,3])
for (const log of Object.values(drops.logs)) log.lastRir = '1'
assert.deepEqual(lift(drops).fatigue.reserveDrops, ['1-0-0','2-0-0'])
assert.equal(lift(drops).fatigue.status, 'possible fatigue')
const noisy = fixture([1,3,2,3,2,2])
const blocks = fatigueReport(noisy)
assert.equal(blocks[0].lifts[0].consistency.spread, 1)
assert.equal(blocks[1].lifts[0].entering.uncertaintyWeight, 0.5)
assert.equal(blocks[1].lifts[0].fatigue.status, 'no repeated signal')
assert.deepEqual(blocks[0], fatigueReport(fixture([1,3,2]))[0])
const saved = fixture([1,3,2])
saved.planId = 'previous'
const next = fixture([3,2,2], 1)
const history = { active: next, saved: [{ state: saved }, { state: structuredClone(saved) }] }
assert.equal(fatigueReport(history).length, 2)
assert.equal(fatigueReport(history)[1].lifts[0].entering.spread, 1)
history.active = fixture([3,2,2], 4)
assert.equal(fatigueReport(history)[1].lifts[0].entering.spread, null)

for (const patch of [
  { firstRir: '5+' }, { firstRir: '' }, { joints: 'worse' }, { slow: 'yes' },
  { easy: true }, { form: 'no' }, { workoutDate: '' }, { standardSet: '' },
  { discomfort: 5 }, { setLoads: [1,2,3] }, { workoutDate: '2026-01-05' }
]) {
  const state = fixture([3,2,2])
  Object.assign(state.logs['2-0-0'], patch)
  assert.ok(lift(state).observations.length < 3)
  assert.equal(lift(state).fatigue.status, 'insufficient evidence')
}
for (const patch of [{ modelValue: 11 }, { actual: '5,5,5' }]) {
  const state = fixture([2,2,2])
  Object.assign(state.logs['2-0-0'], patch)
  assert.equal(lift(state).consistency.spread, null)
}
const varying = fixture([3,2,2])
varying.logs['2-0-0'].modelValue = 11
varying.logs['3-0-0'].modelValue = 10
assert.equal(lift(varying).fatigue.status, 'insufficient evidence')
const adjusted = fixture([3,2,2])
adjusted.learning = { weeks: { 2: { setupChange: true } } }
assert.equal(lift(adjusted).observations.length, 0)
const altered = fixture([3,2,2])
altered.readiness = { '2-0': 'light' }
assert.equal(lift(altered).observations.length, 2)
const washout = fixture([2,2,2,4,2,2])
washout.learning = { weeks: { 3: { dose: { 'vertical-push': 10 } }, 5: { dose: { 'vertical-push': 12 } } } }
const second = fatigueReport(washout)[1].lifts[0]
assert.deepEqual(second.observations.map(row => row.key), ['6-0-0','7-0-0'])
assert.equal(second.fatigue.status, 'insufficient evidence')

const mixed = fixture([2,2,2])
mixed.c.rehab = true
mixed.c.pull = 'pullup'
for (const [key, log] of Object.entries(mixed.logs)) {
  mixed.logs[key.replace('-0-0','-0-1')] = { ...log, snapshot: { n: 'Weighted pull-up', rehab: true } }
  for (const day of [1,2]) {
    const depth = day === 1 ? 11 : 22
    mixed.logs[key.replace('-0-0','-' + day + '-0')] = { ...log, modelValue: 0, firstRir: String(day),
      snapshot: { n: 'Box HSPU', testKey: 'Box HSPU • ' + depth + ' cm deficit',
        model: { kind: 'box', key: 'box-' + day, rate: 2, bw: 99 } } }
  }
}
const lifts = fatigueReport(mixed)[0].lifts
assert.equal(lifts.filter(row => row.id === 'box-hspu').length, 2)
assert.ok(lifts.filter(row => row.pattern === 'vertical-push').every(row => row.consistency.spread === 0))
assert.equal(lifts.find(row => row.protected).observations.length, 0)

const assessed = fixture([2,2,2])
const test = { movement: 'Wall HSPU partials', confirmed: true, mode: 'test',
  max: 7, depth: 12, date: '2026-01-28', testRir: '0' }
assessed.benchmarks = { '4-0': test }
const pair = { planId: 'fiction', key: '4-0', date: test.date, id: 'wall-hspu', sameSet: true, reps: 5, predictedRir: 3 }
const paired = fatigueReport(assessed, [pair])[0]
assert.equal(paired.mode, 'paired AMRAP')
assert.equal(paired.accuracy[0].actualRir, 2)
assert.equal(paired.accuracy[0].error, 1)
for (const changes of [{ planId: 'other' }, { key: '4-1' }, { id: 'box-hspu' }, { sameSet: false },
  { date: '2026-01-27' }, { reps: 8 }, { predictedRir: 2.5 }]) {
  assert.equal(fatigueReport(assessed, [{ ...pair, ...changes }])[0].accuracy, null)
}
assert.equal(fatigueReport(assessed, [pair, pair])[0].accuracy, null)
assert.equal(fatigueReport(assessed)[0].accuracy, null)
for (const changes of [{ testRir: '' }, { testRir: '1' }, { confirmed: false }, { skip: true }]) {
  assessed.benchmarks['4-0'] = { ...test, ...changes }
  assert.equal(fatigueReport(assessed, [pair])[0].accuracy, null)
}

function weighed(weights, pull = false) {
  const state = fixture([3,2,2])
  for (const [index, bw] of weights.entries()) {
    const log = state.logs[(index + 1) + '-0-0']
    if (pull) {
      log.modelValue = 15
      log.snapshot = { n: 'Weighted pull-up', s: 3, grip: 'Overhand fixed bar',
        model: { key: 'pull-bar', kind: 'pull', rate: 2.5, bw } }
    } else log.snapshot.model.bw = bw
  }
  return state
}

for (const pull of [false, true]) {
  const jitter = weighed([99.1,98.9,99.2], pull)
  const result = lift(jitter)
  assert.equal(result.consistency.sessions, 3)
  assert.ok(Math.abs(result.consistency.spread - Math.sqrt(1 / 3)) < 1e-10)
  assert.deepEqual(result.fatigue.declines, ['2-0-0','3-0-0'])
  assert.equal(result.fatigue.status, 'possible fatigue')
  const identical = structuredClone(jitter)
  for (const log of Object.values(identical.logs)) log.firstRir = '2'
  assert.deepEqual(lift(identical).consistency, { sessions: 3, df: 2, spread: 0, uncertaintyWeight: 1 })
  jitter.logs['2-0-0'].modelValue += 0.5
  assert.equal(lift(jitter).consistency.spread, null)
  assert.equal(lift(jitter).fatigue.status, 'insufficient evidence')
  assert.equal(lift(weighed([99,98.5,99.5], pull)).consistency.sessions, 3)
  assert.equal(lift(weighed([99,98.4,99.6], pull)).consistency.spread, null)
  const shifted = lift(weighed([99,100,102], pull))
  assert.ok(shifted.flags.includes('Bodyweight shift'))
  assert.equal(shifted.observations.length, 0)
  assert.equal(shifted.fatigue.declines.length, 0)
}

function checkDrops(state, keys, block = 0) {
  for (const key of keys) {
    const log = state.logs[key]
    if (log.firstRir !== '5+') log.firstRir = '3'
    log.lastRir = '1'
  }
  const costs = outcomeLedger(state)[block].costs
  assert.equal(costs.reserveDrops, 2)
  assert.equal(costs.budget, 'over budget')
  const result = fatigueReport(state)[block].lifts[0]
  assert.deepEqual(result.fatigue.reserveDrops, keys)
  assert.equal(result.fatigue.status, 'possible fatigue')
  return result
}
const fivePlus = fixture(['5+',3,2])
assert.equal(checkDrops(fivePlus, ['1-0-0','2-0-0']).observations.length, 2)
assert.equal(checkDrops(weighed([99,100,102]), ['1-0-0','2-0-0']).observations.length, 0)
// Cost evidence survives even when no session qualifies for the slope.
const onlyDrops = checkDrops(fixture(['5+','5+']), ['1-0-0','2-0-0'])
assert.deepEqual(onlyDrops.observations, [])
assert.equal(onlyDrops.consistency.sessions, 0)
assert.deepEqual(onlyDrops.fatigue.declines, [])
const returning = weighed([99,99,99], true)
returning.c = { kg: 99, rehab: true, pull: 'pullup' }
for (const log of Object.values(returning.logs)) Object.assign(log, { firstRir: '3', lastRir: '1' })
assert.equal(lift(returning).protected, false)
for(const log of Object.values(returning.logs))log.snapshot.returning=true
assert.equal(lift(returning).protected, true)
assert.deepEqual(lift(returning).fatigue.reserveDrops, [])
const separate = structuredClone(mixed)
for (const log of Object.values(separate.logs)) log.firstRir = '3'
for (const key of ['1-1-0','2-2-0']) {
  Object.assign(separate.logs[key], { firstRir: '3', lastRir: '1' })
}
const boxes = fatigueReport(separate)[0].lifts.filter(row => row.id === 'box-hspu')
assert.deepEqual(boxes.map(row => row.fatigue.reserveDrops), [['1-1-0'], ['2-2-0']])
assert.ok(boxes.every(row => row.fatigue.status !== 'possible fatigue'))
const duplicate = fixture([3])
duplicate.logs['1-0-0'].lastRir = '1'
duplicate.logs['1-0-1'] = structuredClone(duplicate.logs['1-0-0'])
assert.equal(lift(duplicate).fatigue.reserveDrops.length, 1)
assert.equal(lift(duplicate).fatigue.status, 'insufficient evidence')

const boundary = fixture([1,3,2,3,3,2])
boundary.learning = washout.learning
boundary.logs['6-0-0'].workoutDate = '2026-02-10'
const onTime = checkDrops(boundary, ['5-0-0','6-0-0'], 1)
assert.equal(onTime.entering.spread, 1)
assert.deepEqual(onTime.observations.map(row => row.key), ['6-0-0','7-0-0'])
// An inferred completion cannot turn a 22-day gap into a 14-day gap.
const inferred = structuredClone(boundary)
inferred.logs['5-0-0'].actual = ''
assert.equal(fatigueReport(inferred)[1].lifts[0].entering.spread, null)
// Jan 19 to Feb 9 is exactly 21 days. One more day resets continuity.
boundary.logs['5-0-0'].workoutDate = '2026-02-09'
assert.equal(fatigueReport(boundary)[1].lifts[0].entering.spread, 1)
boundary.logs['5-0-0'].workoutDate = '2026-02-10'
boundary.logs['6-0-0'].workoutDate = '2026-02-17'
boundary.logs['7-0-0'].workoutDate = '2026-02-24'
assert.equal(fatigueReport(boundary)[1].lifts[0].entering.spread, null)

assessed.benchmarks['4-0'] = test
for (const predictedRir of [0,2]) {
  const [zero] = fatigueReport(assessed, [{ ...pair, reps: 7, predictedRir }])[0].accuracy
  assert.equal(zero.actualRir, 0)
  assert.equal(zero.error, predictedRir)
}
// Retired settings cannot invalidate a regular measured benchmark.
const healthyPull = weighed([99.1,98.9,99.2], true)
healthyPull.benchmarks = { '4-0': { ...test, movement: 'Weighted pull-up', depth: undefined, kg: 15 } }
const atLimit = { ...pair, id: 'pull-up', reps: 7, predictedRir: 2 }
assert.equal(fatigueReport(healthyPull, [atLimit])[0].accuracy[0].error, 2)
healthyPull.c = returning.c
assert.equal(fatigueReport(healthyPull, [atLimit])[0].accuracy[0].error, 2)
for (const log of Object.values(healthyPull.logs)) log.snapshot.returning = true
assert.equal(fatigueReport(healthyPull, [atLimit])[0].accuracy, null)
const unknown = { ...assessed, logs: {} }
assert.equal(fatigueReport(unknown, [pair])[0].accuracy, null)
for (const [movement, id] of [
  ['Weighted pull-up','pull-up'], ['Feet-assisted ring pull','return-rings'],
  ['Tuck planche','planche-tuck'], ['Tuck front lever','lever-tuck'],
  ['Wall handstand','handstand-wall'], ['Bent-arm planche hold','bent-arm-planche']
]) {
  const invalid = movement === 'Weighted pull-up' ? structuredClone(returning) : fixture([2,2,2])
  for (const log of Object.values(invalid.logs)) log.snapshot.n = movement
  invalid.benchmarks = { '4-0': { ...test, movement, depth: undefined } }
  assert.equal(outcomeLedger(invalid)[0].retests[0].id, id)
  assert.equal(fatigueReport(invalid, [{ ...pair, id }])[0].accuracy, null)
}
console.log('Verified RIR spread, weight tolerance, reserve costs, continuity and paired AMRAP boundaries')
