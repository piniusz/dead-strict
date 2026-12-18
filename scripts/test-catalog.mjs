import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalog, exerciseName, resolveExercise, resolveExerciseId } from '../web/catalog.js'

// Use the same classic scripts as the app without starting its browser UI.
const engine = readFileSync('web/engine.js', 'utf8')
const workouts = readFileSync('web/workouts.js', 'utf8')
const api = new Function(engine + '\n' + workouts + `
  return {
    goals, defaults, make, priorPlan, sessionWeek, testsFor, boxDay, movements, targetGrip,
    accessorySlots, returnNames, sportPulls, elbowDoses, supportDose
  }
`)()

const byId = new Map(catalog.map(entry => [entry.id, entry]))
// These published identities must survive additions and display-name changes.
const frozenIds = [
  'pike-push-up', 'wall-hspu', 'wall-hspu-full', 'box-hspu',
  'free-hspu', 'box-pike-shrug', 'planche-lean', 'planche-tuck',
  'planche-advanced-tuck', 'planche-straddle', 'scapular-push-up', 'protracted-plank',
  'hollow-hold', 'pseudo-planche-push-up', 'bent-arm-planche', 'ninety-assisted',
  'ninety', 'dip-assisted', 'dip', 'close-grip-push-up',
  'handstand-wall', 'handstand-heel-pulls', 'handstand-free', 'lever-tuck',
  'lever-advanced-tuck', 'lever-straddle', 'lever-full', 'ring-row',
  'pull-up-one-arm-assisted', 'pull-up-one-arm', 'pull-up-assisted', 'pull-up',
  'chin-up-assisted', 'chin-up', 'return-unloaded', 'return-cable',
  'return-rings', 'return-bar', 'return-bodyweight', 'wrist-hold',
  'wrist-lowering', 'wrist-curl', 'pressdown', 'triceps-overhead-cable',
  'triceps-overhead-dumbbell', 'raise-lateral', 'raise-lateral-cable', 'raise-lateral-seated',
  'curl-hammer', 'curl-cable', 'curl-dumbbell', 'push-up-rings',
  'push-up-floor', 'push-up-handles'
]
for (const id of frozenIds) assert.ok(byId.has(id), 'Missing frozen ID ' + id)
assert.equal(byId.size, catalog.length)
assert.equal(new Set(catalog.map(entry => entry.name)).size, catalog.length)
assert.ok(Object.isFrozen(catalog))
for (const entry of catalog) {
  assert.match(entry.id, /^[a-z0-9]+(-[a-z0-9]+)*$/)
  assert.match(entry.family, /^[a-z0-9]+(-[a-z0-9]+)*$/)
  assert.ok(Number.isInteger(entry.stage) && entry.stage >= 0)
  assert.ok(Array.isArray(entry.aliases) && Object.isFrozen(entry.aliases))
  for (const alias of entry.aliases) assert.equal(resolveExerciseId(alias), entry.id)
  assert.match(entry.pattern, /^[a-z]+(-[a-z]+)*$/)
  assert.ok(['main', 'accessory'].includes(entry.role))
  assert.ok(['depth-cm', 'vest-kg', 'added-kg', 'resistance',
    'assistance', 'leverage-stage', 'none'].includes(entry.axis))
  assert.deepEqual(Object.keys(entry.joints), ['shoulder', 'elbow', 'wrist'])
  assert.ok(Object.isFrozen(entry) && Object.isFrozen(entry.joints))
  for (const weight of Object.values(entry.joints)) {
    assert.ok(Number.isFinite(weight) && weight >= 0 && weight <= 1)
  }
  assert.equal(resolveExerciseId(entry.name), entry.id)
  if (api.supportDose(entry.name)) assert.equal(entry.role, 'accessory')
}

for (const unknown of [null, undefined, {}, { n: 9 }, 'constructor', 'Future pull-up']) {
  assert.equal(resolveExerciseId(unknown, 'Weighted pull-up'), null)
}
assert.equal(resolveExerciseId('Wall heel pulls'), 'handstand-heel-pulls')
assert.equal(byId.get('handstand-heel-pulls').pattern, 'balance')
assert.equal(resolveExerciseId('Wall HSPU partials', 'Floor level · Hands on floor'), 'wall-hspu')
assert.equal(resolveExerciseId('Wall HSPU partials', '12 cm head target · Hands on floor'), 'wall-hspu')
assert.equal(resolveExerciseId('Wall HSPU partials', 'Separate fresh day · 2.5 cm deficit'), 'wall-hspu')
assert.equal(resolveExerciseId('Wall HSPU partials', 'Try a 2 cm deficit later'), 'wall-hspu')
assert.equal(resolveExerciseId('Box HSPU', '22 cm deficit · +2.5 kg vest'), 'box-hspu')
assert.equal(resolveExerciseId('Box HSPU', '11 cm deficit · Bodyweight'), 'box-hspu')
assert.equal(resolveExerciseId('Deficit wall HSPU', 'Easier range or assistance'), 'wall-hspu')

const chains = {
  planche: ['planche-lean', 'planche-tuck', 'planche-advanced-tuck', 'planche-straddle'],
  'front-lever': ['lever-tuck', 'lever-advanced-tuck', 'lever-straddle', 'lever-full'],
  handstand: ['handstand-wall', 'handstand-heel-pulls', 'handstand-free'],
  'wall-hspu': ['pike-push-up', 'wall-hspu', 'wall-hspu-full'],
  'pull-up': ['pull-up-assisted', 'pull-up'],
  'chin-up': ['chin-up-assisted', 'chin-up'],
  dip: ['dip-assisted', 'dip'],
  'one-arm-pull-up': ['pull-up-one-arm-assisted', 'pull-up-one-arm']
}
for (const [family, ids] of Object.entries(chains)) {
  for (const [index, id] of ids.entries()) {
    assert.equal(byId.get(id).family, family)
    assert.equal(byId.get(id).stage, index + 1)
    assert.equal(byId.get(id).returnOnly, false)
  }
}

const loadVariants = {
  'pull-up': ['Strict pull-up', 'Easy pull-up', 'Two-arm pull-up', 'Weighted pull-up'],
  'chin-up': ['Strict chin-up', 'Easy chin-up', 'Weighted chin-up', 'Two-arm chin-up'],
  dip: ['Parallel bar dip', 'Weighted dip']
}
for (const [id, names] of Object.entries(loadVariants)) {
  assert.equal(byId.get(id).axis, 'added-kg')
  for (const name of names) {
    for (const actualLoad of [0, 15, 42.5]) {
      assert.equal(resolveExerciseId({ snapshot: { n: name }, actualLoad }), id)
    }
  }
  assert.notEqual(resolveExerciseId('Feet-assisted ' + id), id)
}
assert.equal(resolveExerciseId('Bodyweight pull-up'), 'return-bodyweight')
assert.equal(resolveExerciseId('Weighted pull-up • benchmark'), 'pull-up')
assert.equal(resolveExerciseId({ title: 'Weighted chin-up retest · Day 2' }), 'chin-up')
assert.equal(resolveExerciseId({ n: 'Unrecognized', testKey: 'Strict pull-up' }), null)
assert.equal(resolveExerciseId({ snapshot: { n: 'Ring row' }, name: 'Pull-up' }), 'ring-row')
assert.equal(byId.get('wall-hspu').axis, 'depth-cm')

const partial = { n: 'Wall HSPU partials', note: '9 cm head target' }
const deficit = { n: 'Deficit wall HSPU', note: '4 cm deficit' }
const targetModel = { kind: 'depth', partial: true, next: -5 }
const deficitModel = { kind: 'depth', partial: false, next: 7 }
for (const [row, depthCm, depthSource] of [
  [{ ...partial, depth: 0 }, 0, 'depth'],
  [{ ...partial, depth: -2.5 }, -2.5, 'depth'],
  [{ ...deficit, wallDeficit: '6.5' }, -6.5, 'wallDeficit'],
  [{ ...partial, model: targetModel }, 5, 'prescribed'],
  [{ ...deficit, model: deficitModel }, -7, 'prescribed'],
  [{ snapshot: { ...partial, model: targetModel }, modelValue: '3' }, 3, 'logged'],
  [{ snapshot: { ...deficit, model: deficitModel }, modelValue: '0' }, 0, 'logged'],
  [{ snapshot: { ...deficit, model: deficitModel }, modelValue: 3.5 }, -3.5, 'logged'],
  [{ ...partial, depth: '', modelValue: '', note: 'Floor level · Hands on floor' }, 0, 'note'],
  [{ ...partial, depth: null, note: 'Separate fresh day · 2.5 cm deficit' }, -2.5, 'note'],
  [{ ...partial, note: 'Consider a 2 cm deficit later' }, null, null],
  [{ ...partial, depth: false }, 9, 'note'],
  [{ movement: 'Wall HSPU partials • 8 cm head target' }, 8, 'note'],
  [{ movement: 'Box HSPU • 11 cm deficit', wallSlot: 'volume', wallDeficit: 4 }, -4, 'wallDeficit']
]) {
  assert.deepEqual(resolveExercise(row), { id: 'wall-hspu', depthCm, depthSource })
}
assert.equal(resolveExerciseId({ ...partial, full: true, depth: -12 }), 'wall-hspu-full')
assert.equal(resolveExercise('Box HSPU', '22 cm deficit').depthCm, null)

const seen = new Set()
const combinations = new Set()
function checkRow(row) {
  const name = row.n ?? row.name
  const note = row.note ?? row.setup
  const id = resolveExerciseId(row)
  if (!byId.has(id)) assert.fail('Unresolved exercise ' + JSON.stringify({ name, note }))
  assert.equal(id, resolveExerciseId(name, note))
  seen.add(id)
  combinations.add(JSON.stringify([name, note]))
  return id
}

function checkWeek(days) {
  for (const day of days) {
    for (const row of day.list) checkRow(row)
    for (const row of day.practice ?? []) checkRow(row)
    for (const benchmark of day.benchmarks ?? []) {
      checkRow({ name: benchmark.t.name, setup: benchmark.setup })
    }
  }
}

function athlete(config) {
  const c = { ...api.defaults, stationKg: 220, vestLimit: 20, kg: 90, ...config }
  const tests = {}
  for (const lift of api.testsFor(c)) {
    checkRow(lift)
    const result = { bw: c.kg, max: 6, date: '2026-01-05' }
    if (lift.weighted) Object.assign(result, { kg: 30, grip: 'Overhand fixed bar' })
    if (lift.name === 'Wall HSPU partials') result.depth = c.block
    if (api.boxDay(lift)) result.vest = 2.5
    tests[lift.key] = result
  }
  return { c, week: 1, logs: {}, reviews: {}, checks: {}, tests: { 1: tests } }
}

// Cross every goal and stage, including single-goal plans. Exercise both
// saved generators and the current benchmark-driven path on fictional data.
function* stages(goals) {
  for (const [goal, labels] of Object.entries(goals)) {
    for (let stage = 1; stage <= Math.max(1, labels.length - 1); stage++) {
      yield [goal, stage]
    }
  }
}

let configurations = 0
for (const [push, p] of stages(api.goals.push)) {
  for (const [pull, q] of stages(api.goals.pull)) {
    if (push === 'none' && pull === 'none') continue
    for (const days of [2, 3, 4]) {
      if (days === 4 && (push === 'none' || pull === 'none')) continue
      for (const rehab of [false, true]) {
        if (push === 'none' && days > 2 && rehab) continue
        const state = athlete({ push, p, pull, q, days, rehab, vest: 5, load: 10 })
        configurations++
        for (let week = 1; week <= 4; week++) checkWeek(api.make(state.c, week))
        for (let week = 1; week <= 16; week++) {
          checkWeek(api.priorPlan({ c: state.c, logs: {} }, week))
          checkWeek(api.sessionWeek(state, week, true))
        }
      }
    }
  }
}

// A different option may occupy the same position in a later week.
for (const [slot, group] of Object.entries(api.accessorySlots)) {
  for (const [index, [name, note]] of group.choices.entries()) {
    const expected = checkRow({ n: name, note })
    assert.equal(byId.get(expected).role, 'accessory')
    const state = athlete({ rehab: false, q: 3 })
    state.accessories = {}
    for (let day = 0; day < state.c.days; day++) {
      state.accessories[slot + '-' + day] = { 1: index }
    }
    const days = api.sessionWeek(state, 1)
    const rows = days.flatMap(day => day.list).filter(row => row.slot === slot)
    assert.ok(rows.length, name)
    for (const row of rows) assert.equal(checkRow(row), expected)
  }
}

const returnIds = ['return-unloaded', 'return-cable', 'return-rings', 'return-bar', 'return-bodyweight']
assert.equal(api.returnNames.length, returnIds.length)
for (const [step, expected] of returnIds.entries()) {
  assert.equal(byId.get(expected).returnOnly, true)
  assert.equal(byId.get(expected).family, 'pull-up')
  assert.equal(byId.get(expected).stage, step)
  const state = athlete({ rehab: true, returnStep: step })
  checkWeek(api.make(state.c, 1))
  checkWeek(api.priorPlan(state, 1))
  state.c.returnStep = 0
  state.returnStages = { 2: step }
  const rows = api.sessionWeek(state, 2).flatMap(day => day.list).filter(row => row.rehab)
  assert.ok(rows.length)
  for (const row of rows) assert.equal(checkRow(row), expected)
}
for (const [name, , note] of [...api.sportPulls, ...api.elbowDoses]) {
  const id = checkRow({ n: name, note })
  assert.equal(byId.get(id).role, 'accessory')
}

// The first return slot can later host weighted work without re-keying a log.
for (const pull of ['pullup', 'chin']) {
  const state = athlete({ pull, rehab: true, returnStep: 4 })
  const before = api.sessionWeek(state, 1)[0].list
  const index = before.findIndex(row => row.rehab)
  assert.equal(checkRow(before[index]), 'return-bodyweight')
  const id = '1-0-' + index
  state.logs[id] = { aux: true, snapshot: before[index], joints: 'ok' }
  const saved = structuredClone(state.logs)
  state.pullStart = 2
  const lift = api.movements(state, 2).find(item => item.weighted)
  state.tests[2] = {
    [lift.key]: { kg: 20, max: 6, grip: api.targetGrip(state.c), bw: state.c.kg }
  }
  const current = api.sessionWeek(state, 2)[0].list[index]
  assert.equal(checkRow(current), pull === 'chin' ? 'chin-up' : 'pull-up')
  assert.equal(checkRow(api.sessionWeek(state, 1)[0].list[index]), 'return-bodyweight')
  assert.deepEqual(state.logs, saved)
}

const wall = athlete({ pull: 'none', rehab: false, handHeight: 12, wallLimit: 10 })
for (const lift of api.testsFor(wall.c)) {
  const result = wall.tests[1][lift.key]
  if (lift.name === 'Wall HSPU partials') result.depth = -2.5
  if (api.boxDay(lift)) Object.assign(result, { wallSlot: api.boxDay(lift), wallDeficit: 5 })
}
const presses = api.sessionWeek(wall, 1).flatMap(day => day.list).filter(row => row.key)
assert.equal(presses.length, 3)
for (const press of presses) assert.equal(checkRow(press), 'wall-hspu')

const history = athlete({ rehab: false, q: 3 })
history.readiness = { '1-0': 'light', '1-1': 'rest' }
checkWeek(api.sessionWeek(history, 1))
const legacy = athlete({ rehab: false, q: 3 })
checkWeek(api.priorPlan(legacy, 1))
checkWeek(api.priorPlan(legacy, 4))
const snapshot = Object.freeze({ n: 'Cable lateral raise', note: 'Low cable · +5 kg' })
const logs = Object.freeze({ '1-0-1': Object.freeze({ snapshot }) })
assert.equal(resolveExerciseId(logs['1-0-1'].snapshot), 'raise-lateral-cable')
assert.deepEqual(Object.keys(logs), ['1-0-1'])
assert.deepEqual([...seen].sort(), [...byId.keys()].sort())
console.log('Catalog passed:', seen.size, 'IDs,', configurations, 'configurations,',
  combinations.size, 'distinct generated name/note pairs')

// Optional read-only audit of a Setform 1 backup. Snapshots get their own
// coverage line but are part of logs, so never sum the two as exercise sets.
function auditExport(doc) {
  assert.ok(doc && (doc.active || Array.isArray(doc.saved)), 'Expected a Dead Strict backup')
  const plans = [doc.active, ...(doc.saved ?? []).map(copy => copy.state)].filter(Boolean)
  const counts = {}
  const unresolved = new Map()
  for (const section of ['logs', 'snapshots', 'tests', 'imported', 'benchmarks']) {
    counts[section] = { total: 0, resolved: 0, unknown: 0, unnamed: 0 }
  }
  function inspect(section, row) {
    const count = counts[section]
    count.total++
    if (resolveExerciseId(row)) {
      count.resolved++
      return
    }
    const label = exerciseName(row)
    if (!label) {
      count.unnamed++
      return
    }
    count.unknown++
    const key = section + ' / ' + label
    unresolved.set(key, (unresolved.get(key) ?? 0) + 1)
  }
  for (const plan of plans) {
    for (const log of Object.values(plan.logs ?? {})) {
      inspect('logs', log)
      if (log?.snapshot) inspect('snapshots', log.snapshot)
    }
    for (const tests of Object.values(plan.tests ?? {})) {
      for (const [movement, result] of Object.entries(tests)) {
        inspect('tests', { ...result, movement })
      }
    }
    for (const record of Object.values(plan.imported ?? {})) inspect('imported', record)
    for (const record of Object.values(plan.benchmarks ?? {})) inspect('benchmarks', record)
  }
  return { plans: plans.length, counts, unresolved: Object.fromEntries(unresolved) }
}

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

if (process.argv[2]) {
  const report = auditExport(JSON.parse(readFileSync(process.argv[2], 'utf8')))
  console.log(JSON.stringify(report, null, 2))
  if (Object.values(report.counts).some(row => row.unknown || row.unnamed)) process.exitCode = 1
}
