import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { doseLedger, outcomeLedger, dataQualityReport, auditExport } from './learning-node.mjs'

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
assert.equal(bad.lifts[0].samples.length, 0)
assert.equal(bad.lifts[0].excluded['3-0-0'], 'Protected work')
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
assert.equal(weighted.partial, true)
assert.equal(weighted.healthyWeight, 0)
assert.deepEqual(weighted.flags, ['Bodyweight shift'])
const rehab = structuredClone(mixed)
rehab.c.rehab = true
assert.deepEqual(doseLedger(rehab),doseLedger(mixed))
rehab.learning.weeks[1].rehab = true
rehab.learning.weeks[2] = {returnToPull:true}
const protectedPull = outcomeLedger(rehab)[0].lifts.find(lift => lift.id === 'pull-up')
assert.equal(protectedPull.protected, true)
assert.equal(protectedPull.samples.length, 0)
assert.equal(protectedPull.healthyWeight, 0)
assert.ok(doseLedger(rehab).find(row => row.pattern === push).contexts.every(flag => flag !== 'protect'))
rehab.pullStart = 2
assert.ok(doseLedger(rehab).at(-1).contexts.includes('returning'))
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
assert.equal(setups[1].partial, true)
assert.equal(setups[1].healthyWeight, 0)
assert.deepEqual(setups[1].flags, ['Bodyweight shift', 'Setup change'])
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
  return { defaults, testsFor, trackItems, trackResult, bundle }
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
    for (const row of card.rows) { if (row.value === '') row.value = 5; row.done = true }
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

const decline = {
  c: athlete.c,
  logs: {
    '1-0-0': press('2026-01-05'), '2-0-0': press('2026-01-12'),
    '3-0-0': press('2026-01-19', 3, { complete: 'no', firstRir: '1' })
  }
}
const down = outcomeLedger(decline)[0]
assert.equal(down.lifts[0].repsPerWeek, -1)
assert.equal(down.lifts[0].samples.length, 3)
assert.equal(down.costs.budget, 'within budget')
const unanswered = structuredClone(decline)
delete unanswered.logs['3-0-0'].complete
assert.equal(outcomeLedger(unanswered)[0].lifts[0].excluded['3-0-0'], 'Missing outcome')
const trailing = doseLedger({ logs: {
  '1-0-0': press('2026-01-05', 4, { actual: '4,4,0', lastRir: '0' })
} })[0]
assert.equal(trailing.hardSets, 2)
assert.equal(trailing.intensity.nearLimit, 1)
assert.deepEqual(trailing.records[0].zoneSource, ['reported', 'reported', 'unperformed'])

function pullLog(date, bw = 100) {
  return press(date, 4, {
    snapshot: { ...pullSnapshot, model: { ...pullModel, bw } },
    actualLoad: '', modelValue: '20'
  })
}
const exit = {
  c: { ...c, rehab: true, returnStep: 0 }, pullStart: 3,
  logs: {
    '1-0-0': { workoutDate: '2026-01-05', snapshot: { n: 'Pulling rehab', s: 0 }, actual: '' },
    '2-0-0': { workoutDate: '2026-01-12', snapshot: { n: 'Pulling rehab', s: 0 }, actual: '3' },
    '3-0-0': pullLog('2026-01-19')
  }
}
const exiting = outcomeLedger(exit)[0]
assert.equal(exiting.lifts[0].protected, true)
assert.equal(exiting.lifts[0].healthyWeight, 0)
assert.equal(doseLedger(exit)[2].records[0].load, 20)
for (const group of doseLedger(exit).slice(0, 2)) {
  const row = group.records[0]
  assert.deepEqual([row.sets, row.hardSets, row.boundedHardSets, row.inferredSets, row.jointUnits], [0, 0, 0, false, 0])
  assert.deepEqual([group.missingSets, group.missingJointLoads, group.exposures], [0, 0, 0])
}
const parallel = { ...exit, logs: { ...decline.logs, '1-1-0': exit.logs['1-0-0'], '2-1-0': exit.logs['2-0-0'] } }
assert.equal(outcomeLedger(parallel)[0].costs.budget, 'within budget')
assert.equal(outcomeLedger(parallel)[0].lifts[0].protected, false)
const painful = structuredClone(parallel)
painful.logs['1-1-0'].discomfort = 5
assert.equal(outcomeLedger(painful)[0].costs.budget, 'over budget')

for (const context of [
  { carryPauses: { pull: true } }, { pullStart: 1 },
  { releases: { pull: { after: 12 } } }
]) {
  const session = pullLog('2026-01-12')
  if (context.releases) session.snapshot.returning = true
  if (context.pullStart) session.snapshot.modification = 'bridge'
  const state = { c, ...context, logs: { '2-0-0': session } }
  const group = doseLedger(state)[0]
  assert.equal(group.protectedSets, 3)
  assert.equal(group.healthyHardSets, 0)
  assert.equal(outcomeLedger(state)[0].lifts[0].protected, true)
}
const twoBlocks = { c, logs: {}, learning: { weeks: { 1: { rehab: true } } } }
for (const week of [1, 2, 3, 5, 6, 7]) {
  const date = new Date(Date.UTC(2026, 0, 5 + (week - 1) * 7)).toISOString().slice(0, 10)
  twoBlocks.logs[week + '-0-0'] = pullLog(date, week < 5 ? 97 : 100)
}
const healthy = outcomeLedger(twoBlocks)[1].lifts[0]
assert.deepEqual(healthy.flags, [])
assert.equal(healthy.healthyWeight, 1)
assert.equal(healthy.reference.key, '5-0-0')
assert.equal(healthy.enteringTrend, null)
delete twoBlocks.logs['5-0-0']
twoBlocks.learning.weeks[5] = { returnToPull: true, setupChange: true, deficit: true, dose: { 'vertical-pull': 10 } }
const unloaded = doseLedger(twoBlocks).find(group => group.week === 5)
for (const flag of ['protect', 'returning', 'deficit', 'setupChange']) assert.ok(unloaded.contexts.includes(flag))
assert.equal(outcomeLedger(twoBlocks)[1].lifts[0].protected, true)
assert.ok(outcomeLedger(twoBlocks)[1].lifts[0].flags.includes('Setup change'))

const incompleteLift = structuredClone(decline)
incompleteLift.logs['1-1-0'] = pullLog('2026-01-07')
incompleteLift.logs['1-2-0'] = pullLog('2026-01-09')
const program = outcomeLedger(incompleteLift)[0]
assert.equal(program.partial, false)
const sparse = program.lifts.find(lift => lift.id === 'pull-up')
assert.equal(sparse.partial, true)
assert.equal(sparse.healthyWeight, 0)
assert.deepEqual(sparse.usableWeeks, [1])

for (const [jointCaps, expected] of [[null, 'within budget'], [{ elbow: 15 }, 'within budget'], [{ shoulder: 20 }, 'unknown']]) {
  const lift = { snapshot: { n: 'Lateral raise' }, joints: 'ok', actual: '10' }
  const state = { ...decline, logs: { ...decline.logs, '1-0-1': lift }, learning: { jointCaps } }
  const outcome = outcomeLedger(state)[0]
  assert.equal(outcome.costs.budget, expected)
  assert.equal(outcome.budgets[0].missingByJoint.elbow, 0)
  assert.equal(outcome.budgets[0].missingByJoint.shoulder, 1)
}
const invalidMorning = structuredClone(decline)
invalidMorning.logs['1-0-0'].joints = 'unsure'
assert.equal(outcomeLedger(invalidMorning)[0].costs.pending, 1)

const changedBox = structuredClone(box)
delete changedBox.learning
changedBox.logs['3-1-0'].snapshot.boxSetup = 'different bench'
const series = outcomeLedger(changedBox)[0].lifts
assert.ok(series.some(lift => lift.flags.includes('Setup change')))
const strength = series.find(lift => lift.testKey.includes('22 cm'))
assert.deepEqual(strength.flags, [])
assert.equal(strength.healthyWeight, 1)
for (const [goal, stage] of [['planche', 2], ['dip', 3], ['wall', 1]]) {
  const plan = { c: { ...c, push: goal, p: stage }, logs: {} }
  for (const week of [1, 2, 3]) {
    for (const day of track.bundle(plan, week)) {
      for (const x of day.list.filter(item => item.key)) {
        plan.logs[x.id] = { actual: '4', snapshot: { ...x, testKey: x.key } }
      }
    }
  }
  const rows = doseLedger(plan).flatMap(group => group.records)
  assert.ok(rows.length >= 6)
  assert.ok(rows.every(row => !row.context.stageChange && !row.context.setupChange))
}
console.log('Verified clean misses, return isolation, zero placeholders, capped joints and independent slots')

function auditCli(backup) {
  const dir = mkdtempSync(join(tmpdir(), 'dead-strict-fictional-'))
  try {
    const file = join(dir, 'plan.json')
    writeFileSync(file, JSON.stringify(backup))
    const result = spawnSync(process.execPath, ['scripts/learning-report.mjs', file], { encoding: 'utf8' })
    assert.equal(result.stderr, '')
    return result.status
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

// Use the real Track serializer, including positional IDs and pending checks.
for (const week of [4, 8, 16]) {
  const plan = { c, week, checks: {}, logs: {}, tests: { 1: tests }, reviews: {} }
  if (week > 4) plan.tests[week - 3] = {}
  const cards = track.trackItems(plan, week, 1)
  const retests = cards.filter(card => card.b)
  assert.ok(retests.length)
  for (const card of retests) {
    card.rows[0].done = true
    card.f.test = '2'
  }
  const state = track.trackResult(plan, { w: week, i: 1, date: '2026-07-14', cards })
  const pending = outcomeLedger(state)[0]
  assert.equal(pending.costs.pending, 1)
  assert.equal(pending.costs.budget, 'unknown')
  const boxTest = retests.find(card => card.x.n === 'Box HSPU')
  assert.ok(boxTest)
  for (let i = 0; i < 3; i++) {
    state.logs[(week - 3 + i) + '-1-0'] = press(['2026-06-22', '2026-06-29', '2026-07-06'][i], 5, {
      modelValue: 0, snapshot: { n: 'Box HSPU', testKey: boxTest.b.t.key,
        model: { kind: 'box', key: 'box-volume-11', rate: 2, bw: 99 } }
    })
  }
  if (week === 4) {
    const pull = retests.find(card => card.b.weighted)
    assert.ok(pull)
    state.benchmarks[pull.id].grip = 'Rings'
    const wrongGrip = structuredClone(state)
    wrongGrip.benchmarks[boxTest.id].grip = 'Rings'
    assert.equal(auditExport({ active: wrongGrip }).counts.benchmarks.unnamed, 1)
  }
  const backup = { active: { c: { ...c, push: 'dip', p: 3 } }, saved: [{ state }] }
  const beforeAudit = structuredClone(backup)
  const result = auditExport(backup)
  assert.equal(result.counts.benchmarks.unnamed, 0)
  assert.equal(result.counts.benchmarks.resolved, retests.length)
  assert.ok(result.benchmarks.every(item => item.identitySource === 'reconstructed'))
  assert.deepEqual(dataQualityReport(backup).audit, result)
  assert.equal(auditCli(backup), 0)
  assert.equal(outcomeLedger(backup)[0].costs.budget, 'unknown')
  assert.deepEqual(backup, beforeAudit)
  for (const record of Object.values(state.benchmarks)) record.confirmed = true
  const confirmed = outcomeLedger(backup)[0]
  assert.equal(confirmed.costs.pending, 0)
  assert.equal(confirmed.costs.budget, 'within budget')
  assert.ok(confirmed.lifts[0].benchmarks.some(test => test.week === week && test.identitySource === 'reconstructed'))
  const bench = state.benchmarks[boxTest.id]
  bench.skip = true
  bench.confirmed = false
  assert.equal(outcomeLedger(state)[0].costs.pending, 0)
  bench.name = 'Box HSPU'
  assert.equal(auditExport(backup).benchmarks.find(item => item.key === boxTest.id).identitySource, 'direct')
  bench.name = 'Unrecognized retest'
  assert.equal(auditExport(backup).counts.benchmarks.unknown, 1)
  assert.equal(auditCli(backup), 1)
  delete bench.name
  bench.depth = 12
  assert.equal(auditExport(backup).counts.benchmarks.unnamed, 1)
}
assert.equal(auditCli({ active: { benchmarks: { '4-0': { week: 4, max: 5 } } } }), 1)
console.log('Verified Track retest reconstruction, confirmation, cycle-local evidence and CLI exit codes')

const coveragePlan = structuredClone(decline)
coveragePlan.learning = {
  weeks: { 1: { dose: { [push]: 12 } }, 2: { dose: { [push]: 12 } } },
  sessions: { '1-1': { patterns: [push] } }
}
coveragePlan.readiness = { '1-1': 'skip' }
coveragePlan.logs['1-0-0'].actual = '4,4,4,4,4,4,4,4'
coveragePlan.logs['1-0-0'].snapshot.s = 8
coveragePlan.logs['2-0-0'].actual = ''
const [eight, inferred] = outcomeLedger(coveragePlan)[0].volume[push]
assert.equal(eight.prescribedHardSets, 12)
assert.equal(eight.confirmedSets, 8)
assert.equal(eight.boundedHardSets, 6)
assert.equal(inferred.boundedHardSets, 0)
assert.equal(eight.snapshotSets, 8)
assert.equal(eight.loggingCoverage, 8 / 12)
assert.equal(eight.unaccountedHardSets, 4)
assert.deepEqual(eight.skippedSessions, ['1-1'])
assert.equal(eight.skippedSets, null)
assert.equal(inferred.confirmedSets, 0)
assert.equal(inferred.missingSetCounts, 1)
assert.equal(inferred.hardSetsUpper, 3)

const isolated = structuredClone(twoBlocks)
delete isolated.learning
isolated.logs['1-1-0'] = exit.logs['1-0-0']
const firstPull = outcomeLedger(isolated)[0].lifts[0]
assert.equal(firstPull.partial, false)
assert.equal(firstPull.protected, true)
assert.equal(firstPull.healthyWeight, 0)
const noLogs = { c, learning: { weeks: { 5: { rehab: true } } } }
assert.deepEqual(doseLedger(noLogs),[])
assert.deepEqual(outcomeLedger(noLogs),[])
const legacyWeight = structuredClone(decline)
for (const row of Object.values(legacyWeight.logs)) delete row.snapshot.model.bw
assert.equal(outcomeLedger(legacyWeight)[0].lifts[0].bodyweight.readings[0].source, 'cycleBaseline')
const unknown = structuredClone(decline)
unknown.logs['1-1-0'] = { snapshot: { n: 'Unmapped' }, actual: '10', joints: 'ok' }
unknown.learning = { jointCaps: { wrist: 99 } }
assert.deepEqual(outcomeLedger(unknown)[0].budgets[0].unknown, ['wrist'])
console.log('Verified prescribed versus logged work, missing coverage, legacy history and unknown joint exposure')
