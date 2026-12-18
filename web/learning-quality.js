import { retestIdentity } from './learning-retests.js'
import { planHistory } from './learning-plans.js'
import { exerciseName, resolveExerciseId } from './catalog.js'
import { trainingRecords } from './learning-records.js'

export function auditExport(doc, rules) {
  const benchmarks = []
  if (!doc || (!doc.active && !Array.isArray(doc.saved))) throw new Error('Expected a Dead Strict backup')
  const plans = planHistory(doc)
  const counts = {}
  const unresolved = new Map()
  for (const section of ['logs', 'snapshots', 'tests', 'imported', 'benchmarks']) {
    counts[section] = { total: 0, resolved: 0, unknown: 0, unnamed: 0 }
  }
  function inspect(section, row, id = resolveExerciseId(row)) {
    const count = counts[section]
    count.total++
    if (id) {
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
  for (const { state: plan, planId } of plans) {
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
    for (const [key, record] of Object.entries(plan.benchmarks ?? {})) {
      const identity = retestIdentity(plan, key, record, rules)
      benchmarks.push({ planId, ...identity })
      inspect('benchmarks', record, identity.id)
    }
  }
  return { plans: plans.length, counts, unresolved: Object.fromEntries(unresolved), benchmarks }
}

function sessionCoverage(state, rules) {
  const sessions = new Map()
  const records = trainingRecords(state, rules)
  const excluded = new Map()
  let usable = 0
  for (const row of records) {
    if (!sessions.has(row.session)) sessions.set(row.session, [])
    sessions.get(row.session).push(row)
    if (row.role !== 'main') continue
    const reason = row.capacity.reason
    if (!reason) usable++
    else excluded.set(reason, (excluded.get(reason) ?? 0) + 1)
  }

  const coverage = {
    sessions: sessions.size, dated: 0, withRir: 0, completeRir: 0,
    morningChecked: 0, mainSessions: 0, setupConfirmed: 0, comparable: 0, pairedRir: 0
  }
  for (const rows of sessions.values()) {
    const main = rows.filter(row => row.role === 'main')
    if (rows[0].date && rows.every(row => row.date === rows[0].date)) coverage.dated++
    if (rows.some(row => row.zones.unknown < row.sets)) coverage.withRir++
    if (rows.some(row => row.sets > 0) && rows.every(row => row.sets !== null && !row.zones.unknown)) {
      coverage.completeRir++
    }
    if (rows.every(row => row.morning)) coverage.morningChecked++
    if (!main.length) continue
    coverage.mainSessions++
    if (main.every(row => /^[0-4]$|^5\+$/.test(row.firstRir) && /^[0-4]$|^5\+$/.test(row.lastRir))) {
      coverage.pairedRir++
    }
    if (main.every(row => row.standard)) coverage.setupConfirmed++
    if (main.some(row => !row.capacity.reason)) coverage.comparable++
  }
  return {
    ...coverage, logs: Object.keys(state.logs ?? {}).length,
    parsedLogs: records.length, eligibleMainRows: usable,
    exclusions: Object.fromEntries(excluded)
  }
}

// Audit the same unique plans as the ledgers and expose every skipped copy.
export function qualityReport(input, rules) {
  const doc = input.active !== undefined || Array.isArray(input.saved) ? input : { active: input }
  const plans = planHistory(doc)
  const coverage = plans.map(({ state, source, planId, duplicates }) => ({
    planId, source, duplicates, ...sessionCoverage(state, rules)
  }))
  const hasLogs = coverage.some(plan => plan.logs > 0)
  const hasRetests = plans.some(plan => Object.keys(plan.state.benchmarks ?? {}).length)
  return { coverage, audit: hasLogs || hasRetests ? auditExport(doc, rules) : null }
}
