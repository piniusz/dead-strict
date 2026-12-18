import { numberOrNull, pullingPattern, weeklyContext } from './learning-records.js'

export function observedWeeks(rows) {
  const weeks = new Set()
  for (const row of rows) {
    if (!row.context.deload && row.date && row.sets > 0) weeks.add(row.week)
  }
  return [...weeks].sort((a, b) => a - b)
}

export function protectedBlock(state, start, groups, pattern, rules) {
  const pulling = pullingPattern(pattern)
  for (let week = start; week < start + 4; week++) {
    if (weeklyContext(state, week, pattern, rules).protect) return true
  }
  return groups.some(group => {
    const related = group.pattern === pattern ||
      (pulling && (pullingPattern(group.pattern) || group.pattern === 'rehab'))
    return related && group.contexts.includes('protect')
  })
}

function average(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null
}

// One value per loading week. A model snapshot can repeat an earlier
// weigh-in. Do not turn copies or a carried deload reading into new evidence.
export function loadingWeight(state, start, rows) {
  const readings = []
  const carriedWeeks = []
  const deloadWeight = numberOrNull(state.weighIns?.[start - 1])
  for (let week = start; week < start + 3; week++) {
    const logs = rows.filter(row => row.week === week && row.date && row.sets > 0 && !row.context.protect)
    if (!logs.length) continue
    const measured = numberOrNull(state.weighIns?.[week])
    if (measured > 0) {
      readings.push({ week, kg: measured, source: 'weighIn' })
      continue
    }
    const snapshots = [...new Set(logs.map(row => row.snapshotWeight).filter(value => value > 0))]
    const kg = average(snapshots)
    if (kg > 0 && (kg === deloadWeight || kg === readings.at(-1)?.kg)) {
      carriedWeeks.push({ week, kg, source: kg === deloadWeight ? 'deload' : 'repeatedSnapshot' })
    } else if (kg > 0) {
      readings.push({ week, kg, source: 'snapshot' })
    }
  }
  const baseline = numberOrNull(state.c.kg)
  if (!readings.length && start === 1 && baseline > 0 && observedWeeks(rows).length) {
    readings.push({ week: 1, kg: baseline, source: 'cycleBaseline' })
  }
  const values = readings.map(reading => reading.kg)
  // Three carried weeks support a comparison, not three independent readings.
  const sustainedDeloadKg = carriedWeeks.length === 3 && carriedWeeks.every(row => row.source === 'deload')
    ? deloadWeight : null
  const [a, b, c] = values
  const drift = values.length >= 2 && (values.length < 3 || (b - a) * (c - b) >= 0) &&
    Math.abs(values.at(-1) - a) > 2
  return { readings, carriedWeeks, sustainedDeloadKg, mean: average(values), drift }
}

// Prescription is a pattern-level target. A skipped day has no known
// set count unless the plan records one. Do not count unlogged work as rest.
export function periodVolume(groups) {
  const patterns = new Map()
  for (const group of groups) {
    if (group.deload) continue
    const weeks = patterns.get(group.pattern) ?? []
    const confirmed = group.records.filter(row => !row.inferredSets && row.sets !== null)
    const skippedSessions = Object.keys(group.readiness).filter(key => group.readiness[key] === 'skip')
    const prescribed = group.assignedDose
    const targets = group.records.map(row => row.targetSets)
    const snapshotSets = targets.length && targets.every(value => Number.isInteger(value) && value >= 0)
      ? targets.reduce((sum, value) => sum + value, 0) : null
    const performed = confirmed.reduce((sum, row) => sum + row.sets, 0)
    const knownHard = confirmed.reduce((sum, row) => sum + row.hardSets, 0)
    const missing = group.missingSets + group.records.filter(row => row.inferredSets).length
    weeks.push({
      week: group.week, prescribedHardSets: prescribed, snapshotSets, confirmedSets: performed,
      hardSets: knownHard, hardSetsUpper: group.records.length ? group.hardSetsUpper : null,
      boundedHardSets: confirmed.reduce((sum, row) => sum + row.boundedHardSets, 0),
      missingSetCounts: missing,
      skippedSessions, skippedSets: skippedSessions.length ? null : 0,
      unaccountedHardSets: prescribed === null ? null : Math.max(0, prescribed - knownHard),
      loggingCoverage: prescribed > 0 ? Math.min(1, knownHard / prescribed) : null
    })
    patterns.set(group.pattern, weeks)
  }
  return Object.fromEntries(patterns)
}
