// Analysis metadata only. Catalog IDs describe movements, not how a rep is performed.
export const slotPurposes = Object.freeze(['primary', 'secondary-volume', 'secondary-strength', 'accessory'])

function identifier(value) {
  return typeof value === 'string' && value.trim().length > 0
}

// Construct once per goal/stage. A substitution changes the occupant, not this map.
export function stageSlots(goalId, stageId, purposes) {
  if (!identifier(goalId) || !identifier(stageId) || !purposes || typeof purposes !== 'object' ||
      Array.isArray(purposes)) throw new TypeError('Expected a named goal, stage and slot map')
  const slots = []
  for (const [slotId, slotPurpose] of Object.entries(purposes)) {
    if (!identifier(slotId) || !slotPurposes.includes(slotPurpose)) throw new TypeError('Invalid slot')
    slots.push([slotId, Object.freeze({ goalId, stageId, slotId, slotPurpose })])
  }
  return Object.freeze(Object.fromEntries(slots))
}

export const wallPartialSlots = stageSlots('wall-hspu', 'partials', {
  wall: 'primary', shallow: 'secondary-volume', deep: 'secondary-strength', arms: 'accessory'
})

// A fixed field order ensures that object insertion order cannot split a series.
export function executionModifiers(input = {}) {
  const fields = ['pauseSec', 'pausePos', 'tempo', 'deadStop', 'rom']
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some(key => !fields.includes(key))) return null
  const { pauseSec = 0, pausePos = null, tempo = null, deadStop = false, rom = null } = input
  if (!Number.isFinite(pauseSec) || pauseSec < 0 || typeof deadStop !== 'boolean') return null
  if ((pauseSec === 0) !== (pausePos === null)) return null
  if (pausePos !== null && !identifier(pausePos)) return null
  if (rom !== null && !identifier(rom)) return null
  if (tempo !== null && !identifier(tempo)) return null
  return Object.freeze({ pauseSec, pausePos, tempo, deadStop, rom })
}

function candidate(id, baseId, execution, purpose, eligibleSlots, equipment, jointConsiderations,
                   calibration, exitCriteria) {
  return Object.freeze({
    id, baseId, execution: executionModifiers(execution), purpose,
    eligibleSlots: Object.freeze(eligibleSlots), equipment, jointConsiderations,
    reference: Object.freeze({ baseId, execution: executionModifiers(), samePhysicalSetup: true,
      recent: true, healthy: true, familiarization: false, maxHops: 1 }),
    calibration, evidenceQuality: 'coaching hypothesis', exitCriteria
  })
}

export const variationCatalog = Object.freeze([
  candidate('box-bottom-pause', 'box-hspu', { pauseSec: 2, pausePos: 'bottom' },
    'Control the deep turnaround', ['secondary-strength'], 'Stable foot support and depth marker',
    'Check shoulder and wrist tolerance at depth', 'rep-offset', 'Review deep-range performance after one block'),
  candidate('box-slow-lowering', 'box-hspu', { tempo: '3-0-X-0' },
    'Control the descent', ['secondary-volume'], 'Stable foot support and depth marker',
    'Watch shoulder tolerance during longer descents', 'rep-offset', 'Review descent control after one block'),
  candidate('wall-reduced-range', 'wall-hspu', { rom: 'reduced' },
    'Practice the wall movement at a higher target', ['secondary-strength', 'secondary-volume'],
    'Wall and stable head target', 'Recheck wrist and shoulder exposure when replacing box work',
    'difficulty-shift', 'Review wall performance after one block'),
  candidate('chin-mid-pause', 'chin-up', { pauseSec: 2, pausePos: 'middle' },
    'Control midrange pulling', ['secondary-strength'], 'Cleared station and tested grip',
    'Respect elbow return holds and station limit', 'total-system-load', 'Review midrange control after one block'),
  candidate('pull-dead-stop', 'pull-up', { deadStop: true },
    'Practice strict initiation', ['secondary-strength'], 'Cleared station and tested grip',
    'Respect elbow return holds and shoulder tolerance', 'total-system-load', 'Review strict starts after one block'),
  candidate('dip-bottom-pause', 'dip', { pauseSec: 1, pausePos: 'bottom' },
    'Control the turnaround', ['secondary-strength'], 'Stable rated parallel bars',
    'Maintain tolerated shoulder depth', 'total-system-load', 'Review turnaround control after one block'),
  candidate('pressdown-pause', 'pressdown', { pauseSec: 1, pausePos: 'lockout' },
    'Practice controlled elbow extension', ['accessory'], 'Cable pulley',
    'Check elbow symptoms and avoid forced lockout', 'direct-calibration', 'Review elbow tolerance after one block')
])

// Read only the historical record. Never use current goals or today's schedule.
export function variationMetadata(log, movement, track) {
  const snapshot = log.snapshot ?? {}
  const read = key => log[key] ?? snapshot[key]
  const variationId = read('variationId')
  const candidate = variationCatalog.find(item => item.id === variationId)
  const execution = executionModifiers(read('execution') ?? candidate?.execution)
  const slotPurpose = read('slotPurpose')
  const slotId = read('slotId') ?? track
  const goalId = read('goalId')
  const stageId = read('stageId')
  const targetCm = read('targetCm') ?? null
  const tagged = ['variationId', 'execution', 'slotPurpose', 'slotId', 'goalId', 'stageId', 'targetCm']
    .some(key => read(key) != null)
  if (!tagged) return null
  const valid = Boolean(execution && identifier(slotId) &&
    (slotPurpose == null || slotPurposes.includes(slotPurpose)) &&
    (goalId == null || identifier(goalId)) && (stageId == null || identifier(stageId)) &&
    (targetCm === null || Number.isFinite(targetCm)) &&
    (variationId == null || (candidate && candidate.baseId === movement?.id &&
      candidate.eligibleSlots.includes(slotPurpose) &&
      JSON.stringify(candidate.execution) === JSON.stringify(execution))))
  return { valid, goalId, stageId, slotId, slotPurpose, targetCm, execution, variationId }
}

export function sessionTags(log, reps, load) {
  const familiarization = (log.familiarization ?? log.snapshot?.familiarization) === true
  const adjustedAfterSet1 = (log.adjustedAfterSet1 ?? log.snapshot?.adjustedAfterSet1) === true
  const calibration = (log.calibration ?? log.snapshot?.calibration) === true || adjustedAfterSet1
  let firstSet = null
  if (calibration && reps?.[0] > 0) {
    const value = Array.isArray(log.setLoads) ? log.setLoads[0] : adjustedAfterSet1 ? null : load
    const kg = typeof value === 'string' && value.trim() ? Number(value) : value
    firstSet = { load: Number.isFinite(kg) ? kg : null, reps: reps[0], firstRir: log.firstRir ?? null }
  }
  return { familiarization, calibration, adjustedAfterSet1, firstSet }
}

// Never attach a regular benchmark to a modified series on name alone.
export function matchesSeries(series, test) {
  if (series.variation?.valid === false) return false
  if (test.seriesSetup != null) return series.setup === test.seriesSetup
  return !series.requiresSeriesSetup && !test.execution && !test.slotPurpose && !test.variationId &&
    test.targetCm == null && !test.slotId && !test.stageId && !test.goalId
}
