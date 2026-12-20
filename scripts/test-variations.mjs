import assert from 'node:assert/strict'
import { catalog } from '../web/catalog.js'
import { doseLedger, outcomeLedger, fatigueReport } from './learning-node.mjs'
import {
  executionModifiers, slotPurposes, stageSlots, wallPartialSlots, variationCatalog,
  variationMetadata, sessionTags, matchesSeries
} from '../web/learning-variations.js'

assert.equal(catalog.length, 54)
assert.deepEqual(Object.values(wallPartialSlots).map(slot => slot.slotPurpose), slotPurposes)
assert.throws(() => { wallPartialSlots.deep.slotPurpose = 'primary' }, TypeError)
assert.throws(() => stageSlots('wall', 'partial', { day: 'other' }), TypeError)
assert.throws(() => stageSlots('', 'partial', {}), TypeError)
const graduation = stageSlots('wall-hspu', 'full', { deep: 'secondary-volume' })
assert.equal(graduation.deep.slotPurpose, 'secondary-volume')
assert.equal(wallPartialSlots.deep.slotPurpose, 'secondary-strength')
assert.equal(new Set(variationCatalog.map(item => item.id)).size, variationCatalog.length)
for (const item of variationCatalog) {
  assert.ok(catalog.some(entry => entry.id === item.baseId && !entry.returnOnly))
  assert.ok(item.execution && item.purpose && item.equipment && item.jointConsiderations)
  assert.ok(item.calibration && item.evidenceQuality && item.exitCriteria)
  assert.ok(item.eligibleSlots.every(slot => slotPurposes.includes(slot) && slot !== 'primary'))
  assert.deepEqual(item.reference, { baseId: item.baseId, execution: executionModifiers(),
    samePhysicalSetup: true, recent: true, healthy: true, familiarization: false, maxHops: 1 })
  const log = { snapshot: { variationId: item.id, slotPurpose: item.eligibleSlots[0] } }
  const meta = variationMetadata(log, { id: item.baseId }, 'day')
  assert.equal(meta.valid, true)
  assert.deepEqual(meta.execution, item.execution)
  assert.throws(() => { item.execution.pauseSec = 10 }, TypeError)
}
for (const invalid of [{ pauseSec: -1 }, { pausePos: 2 }, { tempo: {} }, { deadStop: 1 }, { rom: '' }, { speed: 2 }]) {
  assert.equal(executionModifiers(invalid), null)
}
assert.deepEqual(executionModifiers({ pausePos: 'bottom', pauseSec: 2 }),
  executionModifiers({ pauseSec: 2, pausePos: 'bottom' }))

const name = 'Wall HSPU partials'
const testKey = name + ' • 12 cm head target · Hands on floor'
function press(week, day, metadata = {}, depth = 12) {
  return {
    workoutDate: new Date(Date.UTC(2026, 0, 5 + 7 * (week - 1) + day)).toISOString().slice(0, 10),
    actual: '4,4,4', firstRir: '2', lastRir: '1', standardSet: 'on', modelValue: depth,
    form: 'yes', complete: 'yes', joints: 'ok', discomfort: 0, slow: 'no',
    snapshot: { n: name, testKey, s: 3, rir: 2, handHeight: 0,
      model: { key: 'wall-floor', kind: 'depth', rate: 2, bw: 100, partial: true }, ...metadata }
  }
}
function record(log) {
  return doseLedger({ logs: { '1-0-0': log } })[0].records[0]
}
const legacy = record(press(1,0))
assert.equal(legacy.setup, '["wall-primary",null,null,0]')
assert.equal(legacy.variation, null)
const slot = wallPartialSlots.deep
const key = metadata => record(press(1,0,metadata)).setup
const variations = [
  {}, { pauseSec: 1, pausePos: 'bottom' }, { pauseSec: 2, pausePos: 'bottom' },
  { pauseSec: 2, pausePos: 'middle' }, { tempo: '3-0-X-0' }, { deadStop: true }, { rom: 'reduced' }
]
const keys = variations.map(execution => key({ ...slot, execution }))
assert.equal(new Set(keys).size, variations.length)
assert.equal(key({ ...slot, execution: { pausePos: 'bottom', pauseSec: 2 } }), keys[2])
for (const change of [{ goalId: 'other' }, { stageId: 'full' }, { slotId: 'other' },
  { slotPurpose: 'secondary-volume' }, { targetCm: 15 }]) {
  assert.notEqual(key({ ...slot, ...change }), key(slot))
}
for (const change of [{ variationId: 'unknown' }, { variationId: 'box-bottom-pause' },
  { slotPurpose: 'unknown' }, { execution: { pauseSec: -1 } },
  { variationId: 'wall-reduced-range', slotPurpose: 'primary' }]) {
  const row = record(press(1,0,{ ...slot, ...change }))
  assert.equal(row.capacity.reason, 'Invalid variation metadata')
  assert.equal(row.sets, 3)
  assert.notEqual(row.setup, legacy.setup)
}
const plan = { planId: 'fiction', c: { kg: 100 }, logs: {} }
for (const week of [1,2,3]) {
  plan.logs[week + '-0-0'] = press(week,0,wallPartialSlots.wall)
  plan.logs[week + '-2-0'] = press(week,2,{ ...slot, variationId: 'wall-reduced-range' },16)
  plan.logs[week + '-2-0'].firstRir = String(4 - week)
}
const before = structuredClone(plan)
const [primary, secondary] = outcomeLedger(plan)[0].lifts
assert.notEqual(primary.setup, secondary.setup)
assert.equal(primary.repsPerWeek, 0)
assert.equal(secondary.repsPerWeek, -1)
assert.equal(secondary.variation.targetCm, 16)
assert.equal(secondary.variation.execution.rom, 'reduced')
assert.deepEqual(secondary.samples.map(row => row.key), ['1-2-0','2-2-0','3-2-0'])
assert.deepEqual(fatigueReport(plan)[0].lifts.map(row => row.consistency.spread), [0,1])
assert.deepEqual(doseLedger(plan).map(row => row.sets), [6,6,6])
assert.deepEqual(plan, before)
const untagged = { logs: { '1-0-0': press(1,0), '1-2-0': press(1,2,{},16) } }
assert.equal(outcomeLedger(untagged)[0].lifts.length, 2)
assert.equal(fatigueReport(untagged)[0].lifts.length, 2)

// A changed execution in the same slot cannot inherit a slope or RIR history.
const changed = { logs: {} }
for (const week of [1,2,3,5,6,7]) {
  const execution = week < 5 ? {} : { pauseSec: 2, pausePos: 'bottom' }
  changed.logs[week + '-2-0'] = press(week,2,{ ...slot, execution })
}
const periods = outcomeLedger(changed)
assert.notEqual(periods[0].lifts[0].setup, periods[1].lifts[0].setup)
assert.equal(periods[1].lifts[0].enteringTrend, null)
assert.equal(periods[1].lifts[0].reference.key, '5-2-0')
assert.equal(fatigueReport(changed)[1].lifts[0].entering.spread, null)

const conflict = { logs: {
  '1-0-0': press(1,0,slot),
  '2-0-0': press(2,0,{ ...slot, slotPurpose: 'primary' }),
  '3-0-0': press(3,0,graduation.deep)
} }
assert.deepEqual(doseLedger(conflict).map(group => group.records[0].capacity.reason),
  [null, 'Conflicting stage slot', null])
const locked = { logs: {
  '1-0-0': press(1,0,wallPartialSlots.wall),
  '2-0-0': press(2,0,{ ...wallPartialSlots.wall, n: 'Box HSPU' })
} }
assert.equal(doseLedger(locked)[1].records[0].capacity.reason, 'Conflicting stage slot')

// Do not attach an ambiguous primary benchmark to the replacement.
const benchmark = { movement: testKey, confirmed: true, mode: 'test',
  max: 7, depth: 12, date: '2026-01-28', testRir: '0' }
plan.benchmarks = { '4-0': benchmark }
const pair = { planId: plan.planId, key: '4-0', date: benchmark.date, id: 'wall-hspu',
  sameSet: true, reps: 6, predictedRir: 2 }
assert.equal(matchesSeries(primary, benchmark), false)
assert.equal(fatigueReport(plan, [pair])[0].accuracy, null)
benchmark.seriesSetup = primary.setup
assert.deepEqual(outcomeLedger(plan)[0].lifts.map(row => row.benchmarks.length), [1,0])
assert.equal(fatigueReport(plan, [{ ...pair, seriesSetup: secondary.setup }])[0].accuracy, null)
assert.equal(fatigueReport(plan, [{ ...pair, seriesSetup: primary.setup }])[0].accuracy[0].error, 1)

// Familiarization does not remove costs, volume, exposure or clean observations.
const early = press(1,0,slot)
early.familiarization = true
assert.equal(record(early).capacity.reason, null)
assert.equal(record(early).setup, key(slot))
early.discomfort = 2
const first = { logs: { '1-0-0': early } }
assert.equal(doseLedger(first)[0].jointLoad.wrist, 3)
assert.equal(outcomeLedger(first)[0].costs.jointFlags, 1)
assert.equal(outcomeLedger(first)[0].lifts[0].taggedSessions[0].familiarization, true)

const chin = press(1,0,{ n: 'Weighted chin-up', testKey: 'Weighted chin-up',
  goalId: 'chin-up', stageId: 'weighted', slotId: 'paused', slotPurpose: 'secondary-strength',
  variationId: 'chin-mid-pause', model: { key: 'chin', kind: 'pull', rate: 2.5, bw: 100 } })
chin.modelValue = 15
assert.equal(record(chin).setup, record({ ...chin, modelValue: 20 }).setup)
const trial = { ...chin, adjustedAfterSet1: true, familiarization: true, setLoads: [10,15,15] }
const row = record(trial)
assert.deepEqual(row.tags, { familiarization: true, calibration: true, adjustedAfterSet1: true,
  firstSet: { load: 10, reps: 4, firstRir: '2' } })
assert.equal(row.sets, 3)
assert.equal(row.boundedHardSets, 0)
assert.ok(Math.abs(row.jointUnits - 3.4) < 1e-10)
assert.equal(row.capacity.reason, 'Calibration load adjustment')
assert.equal(row.setup, record(chin).setup)
assert.equal(sessionTags({ ...trial, setLoads: undefined }, [4], 15).firstSet.load, null)
const combined = { logs: { '1-0-0': trial, '2-0-0': { ...chin, workoutDate: '2026-01-12' } } }
const [outcome] = outcomeLedger(combined)[0].lifts
assert.deepEqual(outcome.samples.map(sample => sample.key), ['2-0-0'])
assert.equal(outcome.taggedSessions[0].firstSet.load, 10)
assert.equal(fatigueReport(combined)[0].lifts[0].observations.length, 1)
assert.equal(record({ ...trial, setLoads: undefined }).jointUnits, null)
assert.equal(record({ ...trial, adjustedAfterSet1: false, calibration: true }).standard, false)
console.log('Verified frozen IDs, stage slots, variation isolation, benchmark attribution and calibration evidence')
