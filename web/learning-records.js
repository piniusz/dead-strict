import { catalog, resolveExercise } from './catalog.js'

const entries = new Map(catalog.map(item => [item.id, item]))
const pulls = new Set(['vertical-pull', 'straight-arm-pull', 'horizontal-pull', 'biceps'])
const systemLoads = new Set(['pull-up', 'chin-up', 'dip', 'box-hspu', 'push-up-rings',
  'push-up-handles', 'push-up-floor'])

export function numberOrNull(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || value.trim() === '')) return null
  return Number.isFinite(Number(value)) ? Number(value) : null
}

export function dateOrNull(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const time = Date.parse(value)
  if (Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value) return value
  return null
}

function rirZone(raw) {
  if (raw === '5+') return 'easy'
  const value = numberOrNull(raw)
  if (!Number.isInteger(value) || value < 0) return 'unknown'
  if (value > 4) return 'easy'
  return value <= 1 ? 'nearLimit' : 'moderate'
}

function performedSets(log) {
  const values = String(log.actual ?? '').trim()
  if (!values || !/^\d+(?:(?:,\s*|\s+)\d+)*$/.test(values)) return null
  return values.split(/[,\s]+/).map(Number)
}

function work(log) {
  const reps = performedSets(log)
  const target = numberOrNull(log.snapshot?.s)
  const confirmed = !String(log.actual ?? '').trim() && log.complete === 'yes'
  const count = reps?.length ?? (confirmed && Number.isInteger(target) && target > 0 ? target : null)
  const zones = { nearLimit: 0, moderate: 0, easy: 0, unknown: 0 }
  let sets = 0
  for (let i = 0; i < count; i++) {
    if (reps?.[i] === 0) continue
    sets++
    const first = i === 0 ? log.firstRir : null
    const last = i === count - 1 ? log.lastRir : null
    let zone = rirZone(first)
    if (zone === 'unknown') zone = rirZone(last)
    else if (rirZone(last) !== 'unknown' && rirZone(last) !== zone) zone = 'unknown'
    zones[zone]++
  }
  return {
    sets: count === null ? null : sets,
    inferredSets: !reps && count !== null,
    hardSets: zones.nearLimit + zones.moderate,
    zones, firstRir: log.firstRir ?? null, lastRir: log.lastRir ?? null
  }
}

function jointExposure(entry, sets, bw, reference, load, mixed) {
  if (!entry || sets === null) return null
  if (sets === 0) return 0
  if (mixed || !(reference > 0)) return null
  if (systemLoads.has(entry.id)) {
    if (!(bw > 0) || load === null || load < 0) return null
    return sets * (bw + load) / reference
  }
  if (entry.axis === 'added-kg') {
    if (load === null || load < 0) return null
    return sets * load / reference
  }
  // No precise force model for support, leverage or resistance bands.
  if (entry.axis === 'resistance' || entry.axis === 'none') return sets
  return bw > 0 ? sets * bw / reference : null
}

function logContext(state, week, entry, log, rules) {
  const weekInfo = state.learning?.weeks?.[week] ?? {}
  const snapshot = log.snapshot ?? {}
  const pulling = pulls.has(entry?.pattern) || entry?.returnOnly
  const returning = Boolean(entry?.returnOnly || snapshot.returning || log.resumed ||
    (pulling && (weekInfo.returnToPull || rules.inReturn(state, week))))
  const hold = rules.elbowHold(state)
  const rehab = Boolean(snapshot.rehab || entry?.pattern === 'rehab' || hold === 'all' ||
    (pulling && (weekInfo.rehab || hold || rules.inReturn(state, week))))
  const deload = rules.recovery(week)
  const modified = Boolean(log.easy || snapshot.modified || snapshot.modification || snapshot.light)
  const deficit = weekInfo.deficit ?? null
  return {
    returning, rehab, deload, deficit, modified,
    protect: returning || rehab,
    setupChange: Boolean(weekInfo.setupChange),
    postDeload: week > 1 && rules.recovery(week - 1),
    normal: !(returning || rehab || deload || modified || deficit || weekInfo.setupChange)
  }
}

function capacityObservation(state, log, row, rules) {
  const snapshot = log.snapshot ?? {}
  const model = snapshot.model
  const focus = state.reviews?.[rules.blockStart(row.week)]?.[snapshot.testKey]?.focus
  if (['support', 'range', 'bottom'].includes(focus)) return { reason: 'Modified work' }
  const reason = rules.observationReason({ ...log, actual: String(log.actual ?? '') }, row.week)
  if (row.context.protect) return { reason: 'Protected work' }
  if (row.readiness !== 'normal') return { reason: 'Readiness adjustment' }
  if (reason) return { reason }
  if (!row.date) return { reason: 'Missing workout date' }
  if (!row.standard || row.role !== 'main' || !row.id) return { reason: 'No comparable main setup' }
  if (log.complete !== 'yes' || snapshot.light || /Per set ·/.test(log.notes ?? '')) {
    return { reason: 'Incomplete or mixed work' }
  }
  const rate = numberOrNull(model?.rate)
  const value = numberOrNull(log.modelValue)
  if (!(rate > 0) || value === null || !model.key || numberOrNull(log.firstRir) === null) return { reason: 'Missing conversion' }
  let difficulty = value
  if (model.kind === 'depth' && row.depthSource === 'logged') difficulty = -row.depthCm
  else if (model.kind === 'pull' && row.bodyweight > 0) difficulty += row.bodyweight
  else if (model.kind !== 'box') return { reason: 'Unconfirmed difficulty' }
  const reps = performedSets(log)?.[0]
  if (!(reps > 0)) return { reason: 'No performed first set' }
  return { reason: null, raw: reps + Number(log.firstRir), difficulty, rate }
}

// Each row retains the immutable source key. The current plan is never used
// to reconstruct a previous exercise or fill in missing performance data.
export function trainingRecords(input, rules) {
  const state = { c: {}, ...input }
  const records = []
  for (const [key, log] of Object.entries(state.logs ?? {})) {
    if (!/^\d+-\d+-\d+$/.test(key) || !log || typeof log !== 'object') continue
    const [week, day] = key.split('-').map(Number)
    if (week < 1 || week > 16) continue
    const session = week + '-' + day
    const snapshot = log.snapshot ?? {}
    const model = snapshot.model
    const movement = resolveExercise(log)
    const entry = entries.get(movement?.id)
    const role = log.aux || snapshot.n === 'Two-arm pull-up' ? 'accessory' : entry?.role
    const bodyweight = numberOrNull(model?.bw) ?? numberOrNull(rules.bodyAt(state, week))
    const load = numberOrNull(log.actualLoad ?? (model && model.kind !== 'depth' ? log.modelValue : null))
    const mixed = /Per set ·/.test(log.notes ?? '')
    const volume = work(log)
    const reference = numberOrNull(state.c.kg) ?? bodyweight
    const exposure = jointExposure(entry, volume.sets, bodyweight, reference, load, mixed)
    const date = dateOrNull(log.workoutDate ?? log.date)
    const context = logContext(state, week, entry, log, rules)
    const axis = snapshot.testKey ?? model?.key
    const setup = [axis, snapshot.boxSetup, snapshot.grip, snapshot.handHeight]
    const readiness = state.readiness?.[session] ?? 'normal'
    if (readiness !== 'normal') context.normal = false
    const row = {
      key, week, session, date, bodyweight, load, role, context,
      id: movement?.id ?? null, pattern: entry?.pattern ?? 'unknown',
      family: entry?.family, stage: entry?.stage, testKey: snapshot.testKey ?? null,
      depthCm: movement?.depthCm ?? null, depthSource: movement?.depthSource ?? null,
      readiness,
      setup: JSON.stringify(setup), modelKey: model?.key ?? null,
      standard: Boolean(log.standardSet && setup[0] && !mixed),
      morning: ['ok', 'worse'].includes(log.joints),
      ...volume, jointUnits: exposure, weights: entry?.joints ?? null
    }
    row.capacity = capacityObservation(state, log, row, rules)
    records.push(row)
  }
  const ordered = records.sort((a, b) => a.week - b.week || a.key.localeCompare(b.key, 'en', { numeric: true }))
  const tracks = new Map()
  for (const row of ordered) {
    if (row.role === 'main' && !row.context.protect && !row.context.deload) {
      markTransitions(row, tracks)
    }
  }
  return ordered
}

function markTransitions(row, tracks) {
  // A different exercise on the same day is not automatically a setup change.
  // Box sessions retain their volume vs strength slot in the original key.
  const key = row.testKey ?? ''
  const boxSlot = key.includes('cm deficit · ') ? 'strength' : 'volume'
  const track = key.startsWith('Box HSPU') ? 'box-' + boxSlot : row.family
  const prior = tracks.get(track)
  if (prior && prior.id !== row.id) {
    row.context.stageChange = true
    row.context.normal = false
  }
  if (prior && prior.id === row.id && prior.setup !== row.setup) {
    row.context.setupChange = true
    row.context.normal = false
  }
  if (row.testKey || row.modelKey) tracks.set(track, row)
}
