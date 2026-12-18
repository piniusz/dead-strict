import { resolveExerciseId } from './catalog.js'
import { dateOrNull, numberOrNull } from './learning-records.js'

function countSignals(events) {
  const counts = {}
  for (const signal of ['pauses', 'jointFlags', 'reserveDrops', 'pending', 'worseMornings',
    'reduces', 'strainDays', 'light', 'rest', 'skipped']) {
    const days = new Set()
    for (const event of events) {
      if (event.signals.includes(signal)) days.add(event.session)
    }
    counts[signal] = days.size
  }
  return counts
}

function countsBy(events, field) {
  const buckets = new Map()
  for (const event of events) {
    const label = event[field] || 'unreported'
    if (!buckets.has(label)) buckets.set(label, [])
    buckets.get(label).push(event)
  }
  return Object.fromEntries([...buckets].map(([label, rows]) => [label, countSignals(rows)]))
}

function costSignals(state, groups, start, rules) {
  const stress = rules.strain(state, start)
  const flagged = new Set(stress.flagged.map(row => row.id))
  const records = new Map()
  const events = []
  for (const group of groups) {
    for (const record of group.records) records.set(record.key, record)
    for (const [session, choice] of Object.entries(group.readiness)) {
      if (!['light', 'rest', 'skip'].includes(choice)) continue
      events.push({
        session, pattern: group.pattern, location: null,
        signals: [choice === 'skip' ? 'skipped' : choice]
      })
    }
  }
  for (const row of stress.rows) {
    const record = records.get(row.id)
    const signals = []
    if (row.v === 'Pause') signals.push('pauses')
    if (row.v === 'Reduce') signals.push('reduces')
    if (row.pain > 0 || row.a.joints === 'worse' || row.a.unusual) signals.push('jointFlags')
    if (!row.a.joints) signals.push('pending')
    if (row.a.joints === 'worse') signals.push('worseMornings')
    if (flagged.has(row.id)) signals.push('strainDays')
    if (rules.reserveDrop(row)) signals.push('reserveDrops')
    events.push({
      key: row.id, session: row.day, pattern: record?.pattern ?? 'unknown',
      exerciseId: record?.id ?? null, protected: record?.context.protect ?? null,
      location: row.location || null, signals
    })
  }
  // Program totals count distinct sessions, never the sum of overlapping
  // pattern and joint buckets. Keep the intersection on the source event.
  const totals = countSignals(events)
  const failures = []
  if (totals.pauses) failures.push('Pause')
  if (totals.jointFlags >= 2) failures.push('Joint flags')
  if (totals.reserveDrops >= 2) failures.push('Reserve drops')
  return {
    ...totals, strainPatterns: stress.patterns, widespread: stress.widespread, areas: stress.areas,
    byPattern: countsBy(events, 'pattern'), byLocation: countsBy(events, 'location'), events,
    failures, budget: failures.length ? 'over budget' : totals.pending || !stress.rows.length ? 'unknown' : 'within budget'
  }
}

// A fixed setup per series. Do not mix Box depths, grips or wall supports.
// A reference comes from the first eligible observation, never from a later test.
function fitPeriod(points, reference) {
  const samples = []
  for (const point of points) {
    const { raw, difficulty } = point.capacity
    samples.push({
      planId: point.planId, key: point.key, session: point.session, date: point.date,
      raw, reps: raw + (difficulty - reference.difficulty) / reference.rate
    })
  }
  const summary = { samples, repsPerWeek: null, repsPerPeriod: null, slopeSE: null }
  if (samples.length < 2) return summary
  const origin = Date.parse(samples[0].date)
  const weeks = samples.map(point => (Date.parse(point.date) - origin) / 604800000)
  const n = samples.length
  const meanX = weeks.reduce((a, b) => a + b, 0) / n
  const meanY = samples.reduce((sum, point) => sum + point.reps, 0) / n
  let xx = 0
  let xy = 0
  for (const [index, point] of samples.entries()) {
    const x = weeks[index] - meanX
    xx += x * x
    xy += x * (point.reps - meanY)
  }
  if (xx === 0) return summary
  summary.repsPerWeek = xy / xx
  summary.repsPerPeriod = 4 * summary.repsPerWeek
  if (n > 2) {
    let residual = 0
    for (const [index, point] of samples.entries()) {
      const expected = meanY + summary.repsPerWeek * (weeks[index] - meanX)
      residual += (point.reps - expected) ** 2
    }
    summary.slopeSE = Math.sqrt(residual / (n - 2) / xx)
  }
  return summary
}

function benchmarkEvidence(state, start, row, rules) {
  if (!row.testKey) return []
  const results = []
  for (const week of [start, start + 4]) {
    const test = state.tests?.[week]?.[row.testKey]
    if (!test || test.keep || test.skip || !dateOrNull(test.date) || !(test.max > 0)) continue
    if (resolveExerciseId({ ...test, movement: row.testKey }) !== row.id) continue
    results.push({
      week, date: test.date, confirmed: test.confirmed ?? null,
      reps: rules.benchmarkCapacity(test), testRir: test.testRir ?? null,
      setup: [test.grip, test.kg, test.depth, test.wallDeficit, test.handHeight, test.vest, test.bw]
    })
  }
  return results
}

function loadBudget(groups) {
  const weeks = new Map()
  for (const group of groups) {
    if (!weeks.has(group.week)) {
      weeks.set(group.week, {
        week: group.week, ...group.budget, load: { shoulder: 0, elbow: 0, wrist: 0 },
        missing: 0, exceeded: []
      })
    }
    const week = weeks.get(group.week)
    week.missing += group.missingJointLoads
    for (const joint of Object.keys(week.load)) week.load[joint] += group.jointLoad[joint]
  }
  for (const week of weeks.values()) {
    for (const [joint, load] of Object.entries(week.load)) {
      const cap = numberOrNull(week.jointCaps?.[joint])
      if (cap !== null && load > cap) week.exceeded.push(joint)
    }
  }
  return [...weeks.values()]
}

function liftOutcome(state, start, rows, groups, memory, rules) {
  const first = rows[0]
  const sequenceStart = rules.blockStart(groups[0].sequenceWeek)
  const series = JSON.stringify([first.id, first.setup])
  const prior = memory.series.get(series)
  const patternWeeks = groups.filter(group => group.pattern === first.pattern)
  const washout = new Set(patternWeeks.filter(group => group.weeksSinceChange === 0).map(group => group.week))
  const excluded = {}
  const clean = new Map()
  for (const row of rows) {
    const reason = row.capacity.reason || (washout.has(row.week) && 'First week after dose change')
    if (reason) excluded[row.key] = reason
    else if (clean.has(row.session)) excluded[row.key] = 'Repeated session'
    else clean.set(row.session, row)
  }
  const samples = [...clean.values()].sort((a, b) => a.date.localeCompare(b.date))
  let reference = prior?.reference ?? null
  if (!reference && samples.length) {
    const { difficulty, rate } = samples[0].capacity
    reference = { difficulty, rate, planId: samples[0].planId, key: samples[0].key }
  }
  const trend = fitPeriod(samples, reference)
  const weights = rows.map(row => row.bodyweight).filter(value => value > 0)
  if (prior?.lastWeight && prior.start === sequenceStart - 4) weights.unshift(prior.lastWeight)
  const flags = []
  if (weights.length && Math.max(...weights) - Math.min(...weights) > 2) flags.push('Bodyweight shift')
  if (patternWeeks.some(group => group.records.some(row => row.id === first.id && row.context.setupChange))) {
    flags.push('Setup change')
  }
  if (rows.some(row => row.context.stageChange)) flags.push('Stage change')
  const protectedPeriod = patternWeeks.some(group => group.contexts.includes('protect'))
  const eligible = trend.repsPerWeek !== null && !protectedPeriod
  memory.series.set(series, { reference, lastWeight: weights.at(-1), trend: eligible ? trend.repsPerWeek : null, start: sequenceStart })
  return {
    id: first.id, pattern: first.pattern, setup: first.setup, testKey: first.testKey,
    reference, unit: 'reps at reference setup', ...trend, excluded, flags,
    enteringTrend: prior?.start === sequenceStart - 4 ? prior.trend : null,
    protected: protectedPeriod, healthyWeight: eligible ? 0.5 ** flags.length : 0,
    benchmarks: benchmarkEvidence(state, start, first, rules),
    dose: patternWeeks.map(group => ({
      week: group.week, assignedDose: group.assignedDose, previousDose: group.previousDose,
      hardSets: group.hardSets, hardSetsUpper: group.hardSetsUpper,
      changeDirection: group.changeDirection, weeksSinceChange: group.weeksSinceChange,
      postDeload: group.postDeload, deload: group.deload
    }))
  }
}

export function periodOutcomes(state, weeks, rules, memory = { series: new Map() }) {
  const result = []
  const blocks = new Set(weeks.map(group => group.block))
  for (const start of blocks) {
    const groups = weeks.filter(group => group.block === start)
    const lifts = new Map()
    for (const group of groups) {
      for (const row of group.records) {
        if (row.role !== 'main' || !row.id) continue
        const key = JSON.stringify([row.id, row.setup])
        if (!lifts.has(key)) lifts.set(key, [])
        lifts.get(key).push(row)
      }
    }
    const costs = costSignals(state, groups, start, rules)
    const budgets = loadBudget(groups)
    if (budgets.some(week => week.missing) && !costs.failures.length) costs.budget = 'unknown'
    if (budgets.some(week => week.exceeded.length)) {
      costs.failures.push('Joint load cap')
      costs.budget = 'over budget'
    }
    result.push({
      planId: groups[0].planId, sequenceStart: rules.blockStart(groups[0].sequenceWeek),
      start, end: start + 3, costs, budgets,
      lifts: [...lifts.values()].map(rows => liftOutcome(state, start, rows, groups, memory, rules))
    })
  }
  return result
}
