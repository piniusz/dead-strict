// Descriptive only. No correction of recorded RIR or changes to dose.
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

function comparableGroups(rows) {
  const groups = new Map()
  for (const row of rows) {
    const rir = Number(row.firstRir)
    const reps = row.capacity.raw - rir
    const key = JSON.stringify([row.capacity.difficulty, reps, row.bodyweight])
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(rir)
  }
  return [...groups.values()].filter(values => values.length >= 2)
}

function fatigueEvidence(rows, events, prior) {
  const drops = new Set(events.filter(event => event.signals.includes('reserveDrops')).map(event => event.key))
  const reserveDrops = rows.filter(row => drops.has(row.key)).map(row => row.key)
  // Compare only like-for-like work. A noisy prior widens the one-rep screen.
  const threshold = prior.uncertaintyWeight === null ? 1 : 1 / Math.sqrt(prior.uncertaintyWeight)
  const declines = []
  const baselines = new Map()
  let comparable = 0
  for (const row of rows) {
    const key = JSON.stringify([row.capacity.difficulty, row.bodyweight])
    if (!baselines.has(key)) baselines.set(key, { raw: row.capacity.raw, count: 0 })
    const baseline = baselines.get(key)
    baseline.count++
    comparable = Math.max(comparable, baseline.count)
    if (baseline.raw - row.capacity.raw >= threshold) declines.push(row.key)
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
  const gap = (Date.parse(rows[0]?.date) - Date.parse(prior?.lastDate)) / 86400000
  const continuous = prior?.start === period.sequenceStart - 4 && gap > 0 && gap <= 21
  const history = continuous ? prior.groups : []
  const entering = consistency(history)
  const groups = history.concat(comparableGroups(rows))
  const fatigue = fatigueEvidence(rows, period.costs.events, entering)
  histories.set(series, { start: period.sequenceStart, groups, lastDate: rows.at(-1)?.date })
  return {
    id: lift.id, setup: lift.setup, pattern: lift.pattern, protected: lift.protected,
    flags: lift.flags, entering, consistency: consistency(groups), fatigue,
    observations: rows.map(row => ({
      key: row.key, date: row.date, firstRir: row.firstRir, lastRir: row.lastRir,
      capacity: row.capacity.raw, difficulty: row.capacity.difficulty
    }))
  }
}

// A checkpoint must come from the very same set as a confirmed zero-RIR
// benchmark. A nearby training day or a testRir value alone cannot verify it.
function accuracy(period, checkpoints) {
  const pairs = []
  for (const test of period.retests) {
    if (!test.confirmed || !test.id || !test.date || !Number.isInteger(test.reps) ||
        test.reps <= 0 || numberOrNull(test.testRir) !== 0) continue
    const matches = checkpoints.filter(point => point?.planId === period.planId && point.key === test.key)
    if (matches.length !== 1) continue
    const point = matches[0]
    if (point.sameSet !== true || point.date !== test.date || point.id !== test.id ||
        !Number.isInteger(point.reps) || point.reps < 1 || point.reps >= test.reps ||
        !Number.isInteger(point.predictedRir) || point.predictedRir < 0 || point.predictedRir > 4) continue
    const actualRir = test.reps - point.reps
    pairs.push({ key: test.key, id: test.id, testKey: test.testKey, date: test.date,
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
