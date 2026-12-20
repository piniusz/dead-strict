// Descriptive only. No correction of recorded RIR or changes to dose.
import { matchesSeries } from './learning-variations.js'
import { catalog } from './catalog.js'
import { numberOrNull } from './learning-records.js'

function consistency(groups) {
  let residual = 0
  let df = 0
  let sessions = 0
  for (const values of groups) {
    if (values.length < 2) continue
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length
    for (const value of values) residual += (value - mean) ** 2
    df += values.length - 1
    sessions += values.length
  }
  const spread = df >= 2 ? Math.sqrt(residual / df) : null
  return { sessions, df, spread, uncertaintyWeight: spread === null ? null : 1 / (1 + spread ** 2) }
}

// Use external kg for loaded lifts. Pull capacity includes bodyweight,
// while depth is already signed in the ledger's difficulty field.
function comparableGroups(rows, matchReps) {
  const groups = []
  for (const row of rows) {
    const difficulty = row.load ?? row.capacity.difficulty
    const reps = matchReps ? row.capacity.raw - Number(row.firstRir) : null
    const kg = row.bodyweight
    const match = groups.find(group => {
      if (group.difficulty !== difficulty || group.depth !== row.depthCm || group.reps !== reps) return false
      if (kg == null || group.min == null) return kg === group.min
      return Math.max(group.max, kg) - Math.min(group.min, kg) <= 1
    })
    if (!match) {
      groups.push({ difficulty, depth: row.depthCm, reps, min: kg, max: kg, rows: [row] })
      continue
    }
    if (kg != null) {
      match.min = Math.min(match.min, kg)
      match.max = Math.max(match.max, kg)
    }
    match.rows.push(row)
  }
  return groups.map(group => group.rows)
}

function fatigueEvidence(rows, performed, events, prior) {
  const drops = new Set(events.filter(event => event.signals.includes('reserveDrops')).map(event => event.key))
  const sessions = new Map()
  for (const row of performed) {
    if (drops.has(row.key) && !sessions.has(row.session)) sessions.set(row.session, row.key)
  }
  const reserveDrops = [...sessions.values()]
  // Compare only like-for-like work. A noisy prior widens the one-rep screen.
  const threshold = prior.uncertaintyWeight === null ? 1 : 1 / Math.sqrt(prior.uncertaintyWeight)
  const declines = []
  let comparable = 0
  for (const group of comparableGroups(rows, false)) {
    comparable = Math.max(comparable, group.length)
    const baseline = group[0].capacity.raw
    for (const row of group.slice(1)) {
      if (baseline - row.capacity.raw >= threshold) declines.push(row.key)
    }
  }
  const repeated = reserveDrops.length >= 2 || declines.length >= 2
  let status = 'insufficient evidence'
  if (repeated) status = 'possible fatigue'
  else if (comparable >= 3) status = 'no repeated signal'
  return { status, threshold, reserveDrops, declines }
}

function liftReport(period, lift, records, histories) {
  const series = JSON.stringify([lift.id, lift.setup])
  const prior = histories.get(series)
  const seen = new Set()
  const rows = []
  if (!lift.protected && !lift.flags.length) {
    for (const sample of lift.samples) {
      const row = records.get(sample.key)
      if (!row?.context.normal || seen.has(row.date)) continue
      seen.add(row.date)
      rows.push(row)
    }
  }
  // Washout affects the performance fit, not attendance or symptom costs.
  const performed = [...records.values()].filter(row =>
    row.id === lift.id && row.setup === lift.setup && row.sets > 0 &&
    !row.inferredSets && !row.context.protect)
  const dates = performed.map(row => row.date).filter(Boolean).sort()
  const gap = (Date.parse(dates[0]) - Date.parse(prior?.lastDate)) / 86400000
  const continuous = rows.length > 0 && prior?.start === period.sequenceStart - 4 && gap > 0 && gap <= 21
  const history = continuous ? prior.groups : []
  const entering = consistency(history)
  const current = comparableGroups(rows, true).filter(group => group.length >= 2)
  const groups = history.concat(current.map(group => group.map(row => Number(row.firstRir))))
  const fatigue = fatigueEvidence(rows, performed, period.costs.events, entering)
  histories.set(series, { start: period.sequenceStart, groups, lastDate: rows.length ? dates.at(-1) : null })
  return {
    id: lift.id, setup: lift.setup, pattern: lift.pattern, protected: lift.protected,
    flags: lift.flags, entering, consistency: consistency(groups), fatigue,
    observations: rows.map(row => ({
      key: row.key, date: row.date, firstRir: row.firstRir, lastRir: row.lastRir,
      capacity: row.capacity.raw, difficulty: row.capacity.difficulty
    }))
  }
}

// The retest ledger stores both timed and rep maxima in the same field.
const timedPatterns = new Set(['straight-arm-push', 'straight-arm-pull'])

function repBenchmark(period, test) {
  const entry = catalog.find(item => item.id === test.id)
  if (!entry || entry.returnOnly || entry.role !== 'main' || timedPatterns.has(entry.pattern)) return false
  if (entry.id === 'bent-arm-planche' || (entry.pattern === 'balance' && entry.id !== 'handstand-heel-pulls')) return false
  // Require a known protection status for this lift in this block.
  return period.lifts.some(lift => lift.id === test.id && lift.protected === false && matchesSeries(lift, test))
}

// A checkpoint must come from the very same set as a confirmed zero-RIR
// benchmark. A nearby training day or a testRir value alone cannot verify it.
function accuracy(period, checkpoints) {
  const pairs = []
  for (const test of period.retests) {
    if (!test.confirmed || !repBenchmark(period, test) || !test.date || !Number.isInteger(test.reps) ||
        test.reps <= 0 || numberOrNull(test.testRir) !== 0) continue
    const matches = checkpoints.filter(point => point?.planId === period.planId && point.key === test.key)
    if (matches.length !== 1) continue
    const point = matches[0]
    if ((point.seriesSetup ?? null) !== (test.seriesSetup ?? null)) continue
    if (point.sameSet !== true || point.date !== test.date || point.id !== test.id ||
        !Number.isInteger(point.reps) || point.reps < 1 || point.reps > test.reps ||
        !Number.isInteger(point.predictedRir) || point.predictedRir < 0 || point.predictedRir > 4) continue
    const actualRir = test.reps - point.reps
    pairs.push({ key: test.key, id: test.id, seriesSetup: test.seriesSetup, testKey: test.testKey, date: test.date,
      predictedRir: point.predictedRir, actualRir, error: point.predictedRir - actualRir })
  }
  return pairs
}

export function fatiguePeriods({ doses, periods }, checkpoints = []) {
  const histories = new Map()
  return periods.map(period => {
    const records = new Map()
    for (const group of doses) {
      if (group.planId !== period.planId || group.block !== period.start) continue
      for (const row of group.records) records.set(row.key, row)
    }
    const pairs = accuracy(period, checkpoints)
    return {
      planId: period.planId, start: period.start,
      mode: pairs.length ? 'paired AMRAP' : 'consistency only',
      accuracy: pairs.length ? pairs : null,
      lifts: period.lifts.map(lift => liftReport(period, lift, records, histories))
    }
  })
}
