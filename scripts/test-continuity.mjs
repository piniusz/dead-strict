import assert from 'node:assert/strict'
import { chain, catalog } from '../web/catalog.js'
import { doseLedger, outcomeLedger, dataQualityReport } from './learning-node.mjs'

const ids = catalog.map(entry => entry.id)
assert.deepEqual(chain('pull-up').map(entry => entry.id), ['pull-up-assisted', 'pull-up'])
assert.deepEqual(chain('pull-up', { returnOnly: true }).map(entry => entry.stage), [0, 1, 2, 3, 4])
assert.deepEqual(chain('planche').map(entry => entry.stage), [1, 2, 3, 4])
assert.deepEqual(chain('no-such-family'), [])
assert.deepEqual(catalog.map(entry => entry.id), ids)

function press(date, reps = 5, depth = 10) {
  return {
    workoutDate: date, actual: [reps, reps, reps, reps].join(','),
    firstRir: '2', lastRir: '1', standardSet: 'on', modelValue: depth,
    form: 'yes', complete: 'yes', joints: 'ok', slow: 'no',
    snapshot: {
      n: 'Wall HSPU partials', s: 4, rir: 2, handHeight: 0,
      testKey: 'Wall HSPU partials • ' + depth + ' cm head target · Hands on floor',
      model: { key: 'wall-floor', kind: 'depth', rate: 2, bw: 95, partial: true }
    }
  }
}

function probe(changes) {
  const log = { ...press('2026-01-02'), ...changes }
  return doseLedger({ logs: { '1-0-0': log } })[0]
}
const straight = probe({})
assert.equal(straight.hardSets, 4)
assert.equal(straight.hardSetsUpper, 4)
assert.equal(straight.boundedHardSets, 2)
assert.deepEqual(straight.records[0].zoneSource, ['reported', 'boundedByFirst', 'boundedByFirst', 'reported'])
assert.equal(straight.intensity.unknown, 2)
assert.equal(probe({ actual: '5, 6, 5, 6', setLoads: [2, 2, 2, 2] }).hardSets, 4)
assert.equal(probe({ lastRir: '' }).boundedHardSets, 3)
assert.equal(probe({ setLoads: [2, 2, 3, 4] }).records[0].standard, false)
for (const changes of [
  { actual: '5,4,5,5' }, { notes: 'Changed · Per set · 2, 2, 3, 4 kg' },
  { setLoads: [2, 2, 3, 4] }, { snapshot: { n: 'Tuck planche', r: '5s' } },
  { actual: '' }, { lastRir: '5+' }, { firstRir: '' }, { firstRir: '5+' }
]) {
  const row = probe(changes)
  assert.equal(row.boundedHardSets, 0)
  assert.equal(row.hardSetsUpper - row.hardSets, row.intensity.unknown)
}
assert.equal(probe({ actual: '5', lastRir: '2' }).hardSets, 1)

function cycle(start, week, dose, depth) {
  const state = { c: { kg: 95 }, logs: {}, learning: { weeks: {} } }
  for (let i = 0; i < 4; i++) {
    const date = new Date(Date.parse(start) + 604800000 * i).toISOString().slice(0, 10)
    state.logs[(week + i) + '-0-0'] = press(date, 5 + i, depth)
    state.learning.weeks[week + i] = { dose: { 'vertical-push': dose } }
  }
  return state
}
const first = cycle('2026-01-05', 13, 10, 10)
const next = cycle('2026-02-02', 1, 12, 8)
const third = cycle('2026-03-02', 1, 12, 8)
const earlierCopy = structuredClone(first)
delete earlierCopy.logs['16-0-0']
const backup = {
  active: third,
  saved: [next, earlierCopy, first, structuredClone(third)].map(state => ({ state }))
}
const original = structuredClone(backup)
const weeks = doseLedger(backup)
const periods = outcomeLedger(backup)
const quality = dataQualityReport(backup)
assert.deepEqual(backup, original)
assert.equal(quality.audit.counts.logs.total, 12)
assert.equal(quality.coverage.flatMap(plan => plan.duplicates).length, 2)
assert.equal(quality.coverage.at(-1).source, 'active')
assert.equal(weeks.length, 12)
assert.equal(new Set(weeks.map(row => row.planId)).size, 3)
assert.deepEqual(periods.map(block => block.sequenceStart), [13, 17, 21])
assert.equal(weeks[4].week, 1)
assert.equal(weeks[4].postDeload, true)
assert.equal(weeks[4].previousDose, 10)
assert.equal(weeks[4].changeDirection, 'up')
assert.equal(weeks[8].weeksSinceChange, 4)
assert.deepEqual(weeks[4].hoursBetweenExposures, [168])
assert.equal(periods[1].lifts[0].excluded['1-0-0'], 'First week after dose change')
assert.equal(periods[1].lifts[0].enteringTrend, 1)
assert.equal(periods[2].lifts[0].enteringTrend, 1)
assert.equal(periods[2].lifts[0].reference.planId, periods[0].planId)
assert.equal(periods[2].lifts[0].samples[0].planId, periods[2].planId)
assert.equal(periods[2].lifts[0].samples[0].reps, 8)
assert.equal(periods[2].lifts[0].samples[0].key, '1-0-0')

const short = cycle('2026-01-05', 1, 10, 10)
delete short.logs['4-0-0']
delete short.learning.weeks[4]
const shortHistory = { active: next, saved: [{ state: short }] }
assert.equal(outcomeLedger(shortHistory)[1].lifts[0].enteringTrend, 1)
assert.equal(doseLedger(shortHistory)[3].previousDose, 10)
assert.deepEqual(doseLedger(shortHistory)[3].previousObservedRange, [4, 4])
const noAssignments = structuredClone(shortHistory)
delete noAssignments.active.learning
delete noAssignments.saved[0].state.learning
assert.deepEqual(doseLedger(noAssignments)[3].previousObservedRange, [4, 4])
assert.equal(doseLedger(noAssignments)[3].previousDose, null)
assert.equal(outcomeLedger(noAssignments)[1].lifts[0].enteringTrend, 1)

// The engine includes the changing vest load in the strength test title.
// The same deficit and support retain the original reference across cycles.
function boxCycle(start, modelCycle, vest, deficit) {
  const plan = cycle(start, 1, 10, 0)
  plan.modelCycle = modelCycle
  for (const log of Object.values(plan.logs)) {
    log.modelValue = vest
    log.snapshot = {
      n: 'Box HSPU', s: 4, rir: 2, boxSetup: 'Same bench',
      testKey: 'Box HSPU • ' + deficit + ' cm deficit · +' + vest + ' kg vest',
      model: { key: 'box-strength-' + deficit, kind: 'box', rate: 2, bw: 95 }
    }
  }
  return plan
}
const boxHistory = {
  active: boxCycle('2026-03-02', 2, 6, 14),
  saved: [
    { state: boxCycle('2026-02-02', 1, 6, 12) },
    { state: boxCycle('2026-01-05', 0, 4, 12) }
  ]
}
const boxPeriods = outcomeLedger(boxHistory)
assert.equal(boxPeriods[1].lifts[0].reference.planId, boxPeriods[0].planId)
assert.equal(boxPeriods[1].lifts[0].samples[0].reps, 8)
assert.equal(boxPeriods[2].lifts[0].reference.planId, boxPeriods[2].planId)
assert.equal(boxPeriods[2].lifts[0].enteringTrend, null)

const explicit = structuredClone(shortHistory)
explicit.active.planId = 'plan-2'
explicit.saved[0].state.planId = 'plan-1'
assert.deepEqual(outcomeLedger(explicit).map(block => block.planId), ['plan-1', 'plan-2'])
const overlapping = { active: { ...next, planId: 'other' }, saved: [{ state: { ...next, planId: 'same-date' } }] }
assert.equal(outcomeLedger(overlapping)[1].lifts[0].enteringTrend, null)
assert.equal(doseLedger(overlapping)[4].previousDose, null)
const undated = { logs: { '1-0-0': press('') } }
assert.equal(doseLedger({ active: undated, saved: [{ state: structuredClone(undated) }] }).length, 1)
const divergent = structuredClone(next)
divergent.logs['3-0-0'].workoutDate = '2026-02-20'
assert.equal(dataQualityReport({ active: next, saved: [{ state: divergent }] }).coverage.length, 2)
const differentCycle = { ...next, modelCycle: 2 }
assert.equal(dataQualityReport({ active: next, saved: [{ state: differentCycle }] }).coverage.length, 2)

const elbow = {
  actual: '4,4', joints: 'worse', discomfort: 5, location: 'Elbow',
  snapshot: { n: 'Feet-assisted ring pull', rehab: true }
}
const rehab = {
  c: { rehab: true, pull: 'pullup' },
  logs: {
    '1-0-0': press('2026-05-01'),
    '1-0-1': elbow,
    '1-0-2': elbow,
    '1-1-0': { ...elbow, joints: 'ok', discomfort: 2, complete: 'no' },
    '1-2-0': { ...press('2026-05-05'), firstRir: '3' }
  },
  readiness: { '2-1': 'rest' }
}
const costs = outcomeLedger(rehab)[0].costs
assert.equal(costs.budget, 'over budget')
assert.equal(costs.jointFlags, 2)
assert.equal(costs.pauses, 1)
assert.equal(costs.byPattern['vertical-pull'].worseMornings, 1)
assert.equal(costs.byPattern['vertical-pull'].jointFlags, 2)
assert.equal(costs.byPattern['vertical-push'].jointFlags, 0)
assert.equal(costs.byPattern['vertical-push'].pauses, 0)
assert.equal(costs.byPattern['vertical-push'].reserveDrops, 1)
assert.equal(costs.byPattern.unassigned.rest, 1)
assert.equal(costs.byLocation.Elbow.reduces, 1)
assert.equal(costs.byLocation.Elbow.pauses, 1)
assert.equal(costs.byLocation.Elbow.strainDays, 2)
assert.equal(costs.byLocation.unreported.reserveDrops, 1)
assert.equal(costs.events.find(event => event.key === '1-0-1').protected, true)
assert.equal(costs.byPattern['vertical-push'].budget, undefined)
console.log('Verified straight-set bounds, chronological continuity, copy deduplication and attributed costs')
