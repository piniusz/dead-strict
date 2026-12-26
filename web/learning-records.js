import { catalog, resolveExercise } from './catalog.js'
import { sessionTags, variationMetadata } from './learning-variations.js'

const entries = new Map(catalog.map(item => [item.id, item]))
const pulls = new Set(['vertical-pull', 'straight-arm-pull', 'horizontal-pull', 'biceps'])

export function pullingPattern(pattern) {
  return pulls.has(pattern)
}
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

// A conditional counting assumption for straight sets. Never manufacture
// an exact RIR, override a measured endpoint or extrapolate through a drop.
function canBound(log, reps, mixed) {
  if (!reps || reps.length < 2 || !(reps[0] > 0) || mixed) return false
  if (!['nearLimit', 'moderate'].includes(rirZone(log.firstRir))) return false
  if (rirZone(log.lastRir) === 'easy' || log.snapshot?.modified || log.snapshot?.modification) return false
  if (log.resumed || log.snapshot?.returning || log.snapshot?.rehab) return false
  if (String(log.snapshot?.r ?? '').endsWith('s')) return false
  return reps.every(value => value >= reps[0])
}

function mixedLoad(log, reps) {
  if (/Per set ·/.test(log.notes ?? '')) return true
  if (log.setLoads == null) return false
  if (!Array.isArray(log.setLoads) || log.setLoads.length !== reps?.length) return true
  const loads = log.setLoads.map(numberOrNull)
  return loads[0] === null || loads.some(load => load !== loads[0])
}

function work(log, reps, mixed) {
  const target = numberOrNull(log.snapshot?.s)
  const confirmed = !String(log.actual ?? '').trim() && log.complete === 'yes'
  const count = reps?.length ?? (confirmed && Number.isInteger(target) && target > 0 ? target : null)
  const zones = { nearLimit: 0, moderate: 0, easy: 0, unknown: 0 }
  const bound = canBound(log, reps, mixed)
  const lastPerformed = reps ? reps.findLastIndex(value => value > 0) : count - 1
  const zoneSource = []
  let boundedHardSets = 0
  let sets = 0
  for (let i = 0; i < count; i++) {
    if (reps?.[i] === 0) {
      zoneSource.push('unperformed')
      continue
    }
    sets++
    const first = i === 0 ? log.firstRir : null
    const last = i === lastPerformed ? log.lastRir : null
    let zone = rirZone(first)
    if (zone === 'unknown') zone = rirZone(last)
    else if (rirZone(last) !== 'unknown' && rirZone(last) !== zone) zone = 'unknown'
    if (bound && i > 0 && zone === 'unknown' && (last == null || last === '')) {
      boundedHardSets++
      zoneSource.push('boundedByFirst')
    } else {
      zoneSource.push(zone === 'unknown' ? 'unknown' : 'reported')
    }
    zones[zone]++
  }
  return {
    sets: count === null ? null : sets,
    inferredSets: !reps && count !== null,
    hardSets: zones.nearLimit + zones.moderate + boundedHardSets,
    boundedHardSets, zoneSource,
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

export function weeklyContext(state, week, pattern, rules) {
  const info = state.learning?.weeks?.[week] ?? {}
  const pulling = pullingPattern(pattern) || pattern === 'rehab'
  // Context explicitly recorded in an old training diary only.
  const historical = pulling && (info.returnToPull || info.rehab) &&
    Object.keys(state.logs ?? {}).some(id => parseInt(id) >= week)
  const returning = Boolean(historical && info.returnToPull)
  const rehab = Boolean(historical && info.rehab)
  return {
    rehab, returning, protect: rehab || returning,
    deficit: info.deficit ?? null, setupChange: Boolean(info.setupChange)
  }
}

function logContext(state, week, day, entry, log, rules) {
  const flags = weeklyContext(state, week, entry?.pattern, rules)
  const snapshot = log.snapshot ?? {}
  const group = rules.recoveryGroup(snapshot.n ?? entry?.name ?? '')
  // Only events before this session can put it into post-pause protection.
  const paused = group && rules.returnStatus(state, group, week * 10 + day).mode
  const reentry = group && rules.needsReentry(state, week, day, group)
  const returning = Boolean(flags.returning || entry?.returnOnly || snapshot.returning ||
    log.resumed || paused || reentry || snapshot.modification === 'bridge')
  const rehab = Boolean(flags.rehab || snapshot.rehab || entry?.pattern === 'rehab')
  const deload = rules.recovery(week)
  const modified = Boolean(log.easy || snapshot.modified || snapshot.modification || snapshot.light)
  const { deficit, setupChange } = flags
  return {
    returning, rehab, deload, deficit, modified,
    protect: returning || rehab,
    setupChange,
    postDeload: week > 1 && rules.recovery(week - 1),
    normal: !(returning || rehab || deload || modified || deficit || setupChange)
  }
}

function capacityObservation(state, log, row, rules) {
  const snapshot = log.snapshot ?? {}
  const model = snapshot.model
  if (row.variation?.valid === false) return { reason: 'Invalid variation metadata' }
  if (row.tags.adjustedAfterSet1) return { reason: 'Calibration load adjustment' }
  const focus = state.reviews?.[rules.blockStart(row.week)]?.[snapshot.testKey]?.focus
  if (['support', 'range', 'bottom'].includes(focus)) return { reason: 'Modified work' }
  const reason = rules.observationReason({ ...log, actual: String(log.actual ?? '') }, row.week, state.evidenceVersion === 2)
  if (row.readiness !== 'normal') return { reason: 'Readiness adjustment' }
  if (reason) return { reason }
  if (row.context.protect) return { reason: 'Protected work' }
  if (!row.date) return { reason: 'Missing workout date' }
  if (!row.standard || row.role !== 'main' || !row.id) return { reason: 'No comparable main setup' }
  if (snapshot.light || /Per set ·/.test(log.notes ?? '')) {
    return { reason: 'Light or mixed work' }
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
export function trainingRecords(input, rules, tracks = new Map(), bindings = new Map()) {
  const state = { c: {}, ...input }
  const records = []
  for (const [key, log] of Object.entries(state.logs ?? {})) {
    if (!/^\d+-\d+-\d+$/.test(key) || !log || typeof log !== 'object') continue
    const [week, day, slot] = key.split('-').map(Number)
    if (week < 1 || week > 16) continue
    const session = week + '-' + day
    const snapshot = log.snapshot ?? {}
    const model = snapshot.model
    const movement = resolveExercise(log)
    const entry = entries.get(movement?.id)
    const role = log.aux || snapshot.n === 'Two-arm pull-up' ? 'accessory' : entry?.role
    const bodyweight = numberOrNull(model?.bw) ?? numberOrNull(rules.bodyAt(state, week))
    const load = numberOrNull(log.actualLoad) ?? (model && model.kind !== 'depth' ? numberOrNull(log.modelValue) : null)
    const reps = entry?.id === 'return-unloaded' ? [] : performedSets(log)
    const variableLoad = mixedLoad(log, reps)
    const tags = sessionTags(log, reps, variableLoad ? null : load)
    const mixed = tags.adjustedAfterSet1 || variableLoad
    const volume = work(log, reps, mixed)
    const reference = numberOrNull(state.c.kg) ?? bodyweight
    let exposure = jointExposure(entry, volume.sets, bodyweight, reference, load, mixed)
    if (volume.sets > 0 && tags.calibration && mixed && reps &&
        Array.isArray(log.setLoads) && log.setLoads.length === reps.length) {
      const units = reps.map((count, i) =>
        jointExposure(entry, count > 0 ? 1 : 0, bodyweight, reference, numberOrNull(log.setLoads[i]), false))
      if (units.every(unit => unit !== null)) exposure = units.reduce((sum, unit) => sum + unit, 0)
    }
    const date = dateOrNull(log.workoutDate ?? log.date)
    const context = logContext(state, week, day, entry, log, rules)
    // Rollover rewrites the target and vest text in some benchmark keys.
    // Keep the original label on the row but compare by the physical setup.
    let axis = snapshot.testKey ?? model?.key
    if (movement?.id === 'wall-hspu' && typeof axis === 'string' && axis) {
      axis = axis.startsWith('Box HSPU') ? model?.key ?? axis : 'wall-primary'
    } else if (movement?.id === 'box-hspu' && typeof axis === 'string' && axis) {
      axis = axis.split(' · ')[0] + (axis.includes('cm deficit · ') ? ' strength' : '')
    }
    const setup = [axis, snapshot.boxSetup, snapshot.grip, snapshot.handHeight]
    const track = snapshot.track || day + '-' + slot
    const variation = variationMetadata(log, movement, track)
    if (variation) {
      // Tags describe a session, not a different movement. Never split by vest kg.
      setup.push(variation.valid ? variation : { invalid: key })
    }
    const readiness = state.readiness?.[session] ?? 'normal'
    if (readiness !== 'normal') context.normal = false
    const row = {
      key, week, session, date, bodyweight, load, role, context,
      track, variation, tags, requiresSeriesSetup: Boolean(variation),
      targetSets: entry?.id === 'return-unloaded' ? 0 : numberOrNull(snapshot.s),
      snapshotWeight: numberOrNull(model?.bw),
      id: movement?.id ?? null, pattern: entry?.pattern ?? 'unknown',
      family: entry?.family, stage: entry?.stage, testKey: snapshot.testKey ?? null,
      depthCm: movement?.depthCm ?? null, depthSource: movement?.depthSource ?? null,
      readiness,
      setup: JSON.stringify(setup), modelKey: model?.key ?? null,
      standard: Boolean(setup[0] && !mixed && rules.standardWork(log, state.evidenceVersion === 2)),
      morning: ['ok', 'worse'].includes(log.joints),
      ...volume, jointUnits: exposure, weights: entry?.joints ?? null
    }
    row.capacity = capacityObservation(state, log, row, rules)
    records.push(row)
  }
  isolateConcurrentWallTargets(records, rules)
  const ordered = records.sort((a, b) => a.week - b.week || a.key.localeCompare(b.key, 'en', { numeric: true }))
  for (const row of ordered) {
    if (!consistentSlot(row, bindings)) {
      row.variation.valid = false
      row.capacity = { reason: 'Conflicting stage slot' }
      row.setup = JSON.stringify([row.setup, { invalid: row.key }])
    }
    if (row.variation?.valid === false) continue
    const tracked = row.role === 'main' || row.variation?.slotPurpose === 'accessory'
    if (tracked && !row.context.protect && !row.context.deload) {
      markTransitions(row, tracks, rules.blockStart(row.week))
    }
  }
  return ordered
}

// Only explicitly declared slots establish bindings. A corrupt later
// snapshot must not redefine the slot or invalidate earlier observations.
function consistentSlot(row, bindings) {
  if (row.context.protect) return true
  const meta = row.variation
  if (!meta?.valid || !meta.goalId || !meta.stageId || !meta.slotPurpose || !row.id) return true
  const key = JSON.stringify([meta.goalId, meta.stageId, meta.slotId])
  const prior = bindings.get(key)
  if (!prior) {
    bindings.set(key, { purpose: meta.slotPurpose, id: row.id })
    return true
  }
  return prior.purpose === meta.slotPurpose && (prior.purpose !== 'primary' || prior.id === row.id)
}

// A single legacy wall track can progress in depth. Separate concurrent
// tracks only when their physical targets differ, without assigning roles.
function isolateConcurrentWallTargets(records, rules) {
  const blocks = new Map()
  for (const row of records) {
    if (row.variation || row.id !== 'wall-hspu') continue
    const key = JSON.stringify([rules.blockStart(row.week), row.setup])
    if (!blocks.has(key)) blocks.set(key, [])
    blocks.get(key).push(row)
  }
  for (const rows of blocks.values()) {
    if (new Set(rows.map(row => row.track)).size < 2) continue
    if (new Set(rows.map(row => row.depthCm)).size < 2) continue
    for (const row of rows) {
      row.requiresSeriesSetup = true
      row.setup = JSON.stringify([...JSON.parse(row.setup), { track: row.track, targetCm: row.depthCm }])
    }
  }
}

// Only waive the transition penalty when a new series is expected.
// The first four setup fields describe axis, support, grip and hand height.
function plannedTransition(prior, row, blockStart) {
  const before = prior.variation
  const after = row.variation
  if (row.week !== blockStart || !before || !after ||
      before.goalId !== after.goalId || before.slotId !== after.slotId) return false
  const graduation = Boolean(before.stageId && after.stageId && before.stageId !== after.stageId)
  if (prior.id !== row.id) return graduation
  const physical = setup => JSON.stringify(JSON.parse(setup).slice(0, 4))
  if (physical(prior.setup) !== physical(row.setup)) return false
  if (graduation) return true
  if (before.stageId !== after.stageId || before.targetCm !== after.targetCm ||
      before.slotPurpose !== after.slotPurpose) return false
  if (!['secondary-volume', 'secondary-strength', 'accessory'].includes(after.slotPurpose)) return false
  return before.variationId !== after.variationId ||
    JSON.stringify(before.execution) !== JSON.stringify(after.execution)
}

function markTransitions(row, tracks, blockStart) {
  // Compare only successive uses of this scheduled day and exercise slot.
  const track = row.track
  const prior = tracks.get(track)
  tracks.set(track, row)
  if (!prior || plannedTransition(prior, row, blockStart)) return
  if (prior.id !== row.id && prior.family === row.family) {
    row.context.stageChange = true
    row.context.normal = false
  }
  if (prior.id === row.id && prior.setup !== row.setup) {
    row.context.setupChange = true
    row.context.normal = false
  }
}
