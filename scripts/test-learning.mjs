import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { doseLedger, outcomeLedger, dataQualityReport } from './learning-node.mjs'
import { auditExport } from '../web/learning-quality.js'

const partial = { n: 'Wall HSPU partials', note: '9 cm head target' }
const fictionalExport = {
  format: 'Setform 1',
  active: {
    logs: { '1-0-1': { snapshot: partial }, '1-0-2': { n: 'Strict chin-up' } },
    tests: { 1: { 'Box HSPU • 11 cm deficit': { max: 7 }, 'Unknown exercise': {} } },
    imported: { '1-1-2': { title: 'Ring push-up · Day 2 Press' } },
    benchmarks: { '4-0': { skip: true } }
  },
  saved: [{ state: {
    logs: { '1-0-1': { snapshot: { n: 'Feet-assisted bar pull' } } },
    imported: { '4-1': { title: 'Weighted pull-up retest · Day 3' } }
  } }]
}
const original = structuredClone(fictionalExport)
const audit = auditExport(fictionalExport)
assert.deepEqual(fictionalExport, original)
assert.equal(audit.plans, 2)
assert.equal(audit.counts.logs.resolved, 3)
assert.equal(audit.counts.snapshots.resolved, 2)
assert.equal(audit.counts.tests.resolved, 1)
assert.equal(audit.counts.imported.resolved, 2)
assert.equal(audit.counts.benchmarks.unnamed, 1)
assert.deepEqual(audit.unresolved, { 'tests / Unknown exercise': 1 })
assert.throws(() => auditExport({}), /Expected a Dead Strict backup/)

assert.deepEqual(dataQualityReport(fictionalExport).audit, audit)
assert.deepEqual(dataQualityReport({ active: {}, saved: fictionalExport.saved }).audit.counts.logs.total, 1)
assert.equal(dataQualityReport({ logs: {}, tests: fictionalExport.active.tests }).audit, null)
assert.deepEqual(doseLedger({}), [])
assert.deepEqual(outcomeLedger({}), [])

const wallKey = 'Wall HSPU partials • 9 cm head target · Hands on floor'
function press(date, reps = 4, extra = {}) {
  const snapshot = {
    ...partial, testKey: wallKey, s: 3, rir: 2, handHeight: 0,
    model: { kind: 'depth', key: 'wall-floor', partial: true, rate: 2, bw: 100, next: -9 }
  }
  return {
    workoutDate: date, actual: [reps, reps, reps].join(', '), complete: 'yes',
    firstRir: '2', lastRir: '2', joints: 'ok', slow: 'no', form: 'yes',
    standardSet: 'on', modelValue: '9', ...extra,
    snapshot: { ...snapshot, ...extra.snapshot }
  }
}

const push = 'vertical-push'
const athlete = {
  c: { kg: 100, days: 3, push: 'wall', pull: 'pullup' },
  logs: {
    '1-0-0': press('2026-01-05'),
    '1-0-1': press('2026-01-05'),
    '1-2-0': press('2026-01-08'),
    '2-0-0': press('2026-01-12', 5),
    '3-0-0': press('2026-01-19', 6),
    '4-0-0': press('2026-01-26', 17),
    '5-0-0': press('2026-02-02', 16),
    '6-0-0': press('2026-02-09', 7),
    '7-0-0': press('2026-02-16', 7, { modelValue: '7' })
  },
  tests: {
    1: { [wallKey]: { max: 4, testRir: '1', depth: 9, date: '2026-01-04' } },
    5: { [wallKey]: { max: 14, depth: 9, date: '2026-02-01' } }
  },
  learning: {
    priority: [push, 'vertical-pull'], sessionMinutes: 55, availableDays: 3,
    jointCaps: { elbow: 15 },
    weeks: Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(week =>
      [week, { dose: { [push]: week < 5 ? 10 : 12 } }]))
  }
}
const before = structuredClone(athlete)
const weeks = doseLedger(athlete)
const periods = outcomeLedger(athlete)
assert.deepEqual(athlete, before)
assert.deepEqual(outcomeLedger(athlete), periods)
assert.equal(weeks[0].exposures, 2)
assert.deepEqual(weeks[0].hoursBetweenExposures, [72])
assert.deepEqual(weeks[1].hoursBetweenExposures, [96])
assert.equal(weeks[0].sets, 9)
assert.equal(weeks[0].hardSets, 9)
assert.equal(weeks[0].hardSetsUpper, 9)
assert.equal(weeks[0].intensity.unknown, 3)
assert.equal(weeks[0].jointLoad.elbow, 6.75)
assert.equal(weeks[0].bodyweight, 100)
assert.equal(weeks[3].deload, true)
assert.equal(weeks[4].postDeload, true)
assert.equal(weeks[4].changeDirection, 'up')
assert.equal(weeks[4].previousDose, 10)
assert.equal(weeks[5].weeksSinceChange, 1)
assert.equal(periods.length, 2)
assert.equal(periods[0].budgets[0].sessionMinutes, 55)
assert.equal(periods[0].budgets[0].priority[0], push)
const first = periods[0].lifts[0]
assert.equal(first.samples.length, 4)
assert.equal(first.excluded['1-0-1'], 'Repeated session')
assert.equal(first.excluded['4-0-0'], 'Recovery or modified work')
assert.ok(first.slopeSE > 0)
assert.deepEqual(first.benchmarks.map(test => test.reps), [5, 14])
const second = periods[1].lifts[0]
assert.equal(second.excluded['5-0-0'], 'First week after dose change')
assert.equal(second.enteringTrend, first.repsPerWeek)
assert.equal(second.samples[1].raw, 9)
assert.equal(second.samples[1].reps, 10)
assert.equal(second.repsPerWeek, 1)
assert.equal(second.repsPerPeriod, 4)
assert.equal(second.slopeSE, null)
assert.equal(second.healthyWeight, 1)

const problems = {
  c: athlete.c,
  readiness: { '1-1': 'rest', '2-0': 'light', '2-1': 'skip' },
  logs: {
    '1-0-0': press('2026-01-05', 4, { discomfort: 5, location: 'Elbow' }),
    '1-0-1': press('2026-01-05', 4, { joints: 'worse' }),
    '1-2-0': press('2026-01-07', 4, { complete: 'no', discomfort: 1 }),
    '2-0-0': press('2026-01-12'),
    '2-2-0': press('2026-01-15', 4, { joints: '' }),
    '3-0-0': press('2026-01-19', 4, { firstRir: '3', lastRir: '1' }),
    '3-2-0': press('2026-01-22', 4, { firstRir: '5+', lastRir: '0' })
  }
}
const bad = outcomeLedger(problems)[0]
assert.equal(bad.costs.strainDays, 3)
assert.equal(bad.costs.jointFlags, 2)
assert.equal(bad.costs.worseMornings, 1)
assert.equal(bad.costs.pauses, 1)
assert.equal(bad.costs.reduces, 1)
assert.equal(bad.costs.pending, 1)
assert.equal(bad.costs.rest, 1)
assert.equal(bad.costs.light, 1)
assert.equal(bad.costs.skipped, 1)
assert.equal(bad.costs.reserveDrops, 2)
assert.deepEqual(bad.costs.failures, ['Pause', 'Joint flags', 'Reserve drops'])
assert.equal(bad.costs.budget, 'over budget')
assert.equal(bad.lifts[0].excluded['2-0-0'], 'Readiness adjustment')
assert.equal(bad.lifts[0].excluded['2-2-0'], 'Recovery pending')
assert.equal(bad.lifts[0].samples.length, 1)
assert.equal(bad.lifts[0].repsPerWeek, null)
assert.equal(bad.lifts[0].healthyWeight, 0)
assert.equal(doseLedger(problems).at(-1).records.at(-1).firstRir, '5+')

const pullModel = { key: 'Weighted pull-up Rings', kind: 'pull', rate: 2.5, bw: 100 }
const pullSnapshot = { n: 'Weighted pull-up', testKey: 'Weighted pull-up • benchmark', grip: 'Rings', model: pullModel }
const mixed = {
  c: athlete.c,
  learning: { jointCaps: { elbow: 4 }, weeks: { 1: { deficit: true } } },
  logs: {
    '1-0-0': press('2026-01-05', 4, { snapshot: pullSnapshot, actualLoad: '20', modelValue: '20' }),
    '1-0-1': {
      snapshot: { n: 'Hammer curl', s: 2 }, aux: true, complete: 'yes',
      joints: 'ok', actualLoad: '10', lastRir: '0'
    },
    '1-0-2': press('2026-01-05'),
    '2-0-0': press('2026-01-12', 4, {
      snapshot: { ...pullSnapshot, model: { ...pullModel, bw: 103 } },
      actualLoad: '22', modelValue: '22'
    })
  }
}
const [curl, pull] = doseLedger(mixed)
assert.equal(curl.accessories['curl-hammer'].sets, 2)
assert.equal(curl.accessories['curl-hammer'].hardSets, 1)
assert.equal(curl.records[0].inferredSets, true)
assert.equal(pull.jointSets.elbow, 2.25)
assert.ok(Math.abs(pull.jointLoad.elbow - 2.7) < 1e-10)
assert.ok(pull.contexts.includes('deficit'))
const combined = outcomeLedger(mixed)[0]
assert.deepEqual(combined.budgets[0].exceeded, ['elbow'])
assert.equal(combined.costs.budget, 'over budget')
const weighted = combined.lifts.find(lift => lift.id === 'pull-up')
assert.equal(weighted.repsPerWeek, 2)
assert.equal(weighted.healthyWeight, 0.5)
assert.deepEqual(weighted.flags, ['Bodyweight shift'])
const rehab = structuredClone(mixed)
rehab.c.rehab = true
const protectedPull = outcomeLedger(rehab)[0].lifts.find(lift => lift.id === 'pull-up')
assert.equal(protectedPull.protected, true)
assert.equal(protectedPull.samples.length, 0)
assert.equal(protectedPull.healthyWeight, 0)
assert.ok(doseLedger(rehab).find(row => row.pattern === push).contexts.every(flag => flag !== 'protect'))
rehab.pullStart = 2
assert.ok(!doseLedger(rehab).at(-1).contexts.includes('protect'))
rehab.elbow = { q: { pull: 'wait', screen: 'clear' } }
assert.ok(doseLedger(rehab).at(-1).contexts.includes('protect'))

const incomplete = {
  logs: {
    '1-0-0': press('2026-02-30', 4, { firstRir: '', lastRir: '', standardSet: false }),
    '1-1-0': press('2026-01-07', 4, { actual: '4, 0, 4', snapshot: { modified: true } }),
    '2-0-0': { snapshot: { n: 'Unknown lift' }, actual: '', complete: 'no' },
    '2-1-0': { snapshot: { n: 'Hammer curl' }, actual: '6, 5', notes: 'Per set · 2, 3 kg' }
  }
}
const partialWeeks = doseLedger(incomplete)
assert.equal(partialWeeks[0].records[0].date, null)
assert.equal(partialWeeks[0].sets, 5)
assert.deepEqual(partialWeeks[0].hoursBetweenExposures, [])
assert.equal(partialWeeks[1].missingJointLoads, 1)
assert.equal(partialWeeks[2].hardSetsUpper, null)
const quality = dataQualityReport(incomplete)
assert.equal(quality.coverage[0].dated, 1)
assert.equal(quality.coverage[0].setupConfirmed, 1)
assert.equal(quality.coverage[0].morningChecked, 2)
assert.equal(quality.coverage[0].withRir, 1)
assert.equal(quality.coverage[0].comparable, 0)
assert.equal(quality.audit.unresolved['logs / Unknown lift'], 1)
assert.equal(quality.audit.unresolved['snapshots / Unknown lift'], 1)

assert.equal(doseLedger(rehab).at(-1).healthyHardSets, 0)
assert.equal(doseLedger(rehab).at(-1).protectedSets, 3)
assert.deepEqual(weeks[1].previousObservedRange, [9, 9])
const changed = structuredClone(athlete)
changed.logs['2-0-0'].snapshot.handHeight = 12
changed.logs['3-0-0'].snapshot.handHeight = 12
changed.logs['3-0-0'].snapshot.model.rate = 3
changed.logs['3-0-0'].snapshot.model.bw = 103
changed.learning.weeks[5].dose[push] = 8
changed.logs['5-0-0'].snapshot.n = 'Full-ROM wall HSPU'
assert.equal(doseLedger(changed)[4].changeDirection, 'down')
assert.ok(doseLedger(changed)[4].contexts.includes('stageChange'))
assert.ok(doseLedger(changed)[1].contexts.includes('setupChange'))
const setups = outcomeLedger(changed)[0].lifts
assert.equal(setups.length, 2)
assert.equal(setups[1].healthyWeight, 0.25)
assert.equal(outcomeLedger(changed)[1].lifts[0].flags[0], 'Stage change')
assert.equal(dataQualityReport(changed).coverage[0].pairedRir, 8)
const onlyRest = {
  c: athlete.c, readiness: { '3-1': 'rest' },
  learning: { sessions: { '3-1': { patterns: [push, 'biceps'] } } }
}
assert.equal(outcomeLedger(onlyRest)[0].costs.rest, 1)
assert.equal(outcomeLedger(onlyRest)[0].costs.budget, 'unknown')
assert.equal(doseLedger(onlyRest)[0].sets, 0)
assert.equal(doseLedger(onlyRest)[0].exposures, 0)

const noEvidence = {
  logs: {
    '1-0-0': press('2026-02-01', 5, { snapshot: { model: undefined } }),
    '1-1-0': press('2026-02-02', 3, { snapshot: { model: { kind: 'pull', rate: 1, key: 'x' } } }),
    '1-2-0': press('2026-02-03', 3, { actual: '4, xyz' }),
    '2-0-0': press('2026-02-04', 4, { actual: '4', firstRir: '5+', lastRir: '0' }),
    '2-1-0': press('2026-02-05', 4, { actual: '0' }),
    '3-1-0': press('2026-02-10', 4, { actual: '4', firstRir: '0', lastRir: '0' })
  },
  reviews: { 1: { [wallKey]: { focus: 'range' } } }
}
assert.equal(outcomeLedger(noEvidence)[0].lifts[0].samples.length, 0)
delete noEvidence.reviews
assert.equal(doseLedger(noEvidence)[0].records[0].capacity.reason, 'Missing conversion')
assert.equal(doseLedger(noEvidence)[0].records[1].capacity.reason, 'Unconfirmed difficulty')
assert.equal(doseLedger(noEvidence)[0].records[2].sets, null)
assert.equal(doseLedger(noEvidence)[1].hardSets, 0)
assert.equal(doseLedger(noEvidence)[1].sets, 1)
assert.equal(doseLedger(noEvidence)[2].hardSets, 1)

// Generate an actual Track-shaped backup with the classic scripts. Use no
// browser, network or real athlete data. Complete morning checks explicitly.
const code = ['engine', 'workouts', 'sync', 'pathways', 'coach', 'integrations', 'track']
  .map(name => readFileSync('web/' + name + '.js', 'utf8')).join('\n')
const track = new Function(code.split('function morningGroups(')[0] + `
  return { defaults, testsFor, trackItems, trackResult }
`)()
const c = { ...track.defaults, rehab: false, q: 3, stationKg: 250 }
const tests = {}
for (const lift of track.testsFor(c)) {
  const test = { max: 6, bw: c.kg, date: '2026-01-03' }
  if (lift.weighted) Object.assign(test, { kg: 25, grip: 'Overhand fixed bar' })
  if (lift.name === 'Wall HSPU partials') test.depth = c.block
  if (lift.name === 'Box HSPU') test.vest = 0
  tests[lift.key] = test
}
let demo = { c, week: 1, logs: {}, checks: {}, tests: { 1: tests }, reviews: {} }
for (const [i, date] of ['2026-01-05', '2026-01-07', '2026-01-09'].entries()) {
  const cards = track.trackItems(demo, 1, i)
  for (const card of cards) {
    for (const row of card.rows) row.done = true
    card.f.first = '3'
    card.f.last = '2'
  }
  demo = track.trackResult(demo, { w: 1, i, date, cards })
  if (i < 2) {
    for (const log of Object.values(demo.logs)) log.joints = 'ok'
  }
}
const report = dataQualityReport({ active: demo, saved: [] })
assert.equal(report.coverage[0].dated, 3)
assert.equal(report.coverage[0].morningChecked, 2)
assert.equal(report.coverage[0].comparable, 2)
assert.equal(report.audit.counts.logs.unknown, 0)
assert.equal(report.audit.counts.snapshots.unknown, 0)
assert.equal(report.audit.counts.tests.unknown, 0)
assert.equal(outcomeLedger(demo)[0].costs.budget, 'unknown')
assert.equal(doseLedger(demo).filter(group => group.pattern === push)[0].exposures, 3)
// A heavier vest adds normalized reps at fixed depth. A second Box
// depth stays in its own series even though the catalog ID is identical.
const box = {
  c: athlete.c,
  logs: {}, learning: { weeks: { 3: { setupChange: true } } }
}
for (const depth of [11, 22]) {
  const day = depth === 11 ? 1 : 2
  for (const week of [1, 2, 3]) {
    const load = (week - 1) * 2.5
    const dayOfMonth = 1 + (week - 1) * 7 + day
    const date = '2026-03-' + String(dayOfMonth).padStart(2, '0')
    const snapshot = {
      n: 'Box HSPU', testKey: 'Box HSPU • ' + depth + ' cm deficit' + (day === 2 ? ' · No vest' : ''),
      boxSetup: 'heels at tape', model: { key: 'box-' + day, kind: 'box', rate: 2.5, bw: 100 }
    }
    box.logs[week + '-' + day + '-0'] = press(date, 4, { snapshot, actualLoad: load, modelValue: load })
  }
}
const boxLifts = outcomeLedger(box)[0].lifts
assert.equal(boxLifts.length, 2)
for (const lift of boxLifts) {
  assert.equal(lift.samples.length, 3)
  assert.equal(lift.repsPerWeek, 1)
  assert.equal(lift.slopeSE, 0)
  assert.equal(lift.healthyWeight, 0.5)
}
const duplicateDates = structuredClone(box)
for (const log of Object.values(duplicateDates.logs)) log.workoutDate = '2026-03-01'
assert.equal(outcomeLedger(duplicateDates)[0].lifts[0].repsPerWeek, null)

console.log('Ledger, context, period, safety and automatic audit tests passed')
console.log('Fictional Track coverage:', JSON.stringify(report))
