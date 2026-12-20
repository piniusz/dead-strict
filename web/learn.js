import { fatiguePeriods } from './learning-fatigue.js'
import { planHistory } from './learning-plans.js'
import { trainingRecords, numberOrNull, weeklyContext } from './learning-records.js'
import { periodOutcomes } from './learning-outcomes.js'
import { qualityReport } from './learning-quality.js'

function budgets(state, week) {
  const settings = { ...state.learning, ...state.learning?.weeks?.[week] }
  return {
    priority: settings.priority ? [...settings.priority] : null,
    sessionMinutes: numberOrNull(settings.sessionMinutes),
    availableDays: settings.availableDays ?? state.c.days ?? null,
    jointCaps: settings.jointCaps ? { ...settings.jointCaps } : null
  }
}

function weeklyGroup(state, week, pattern, rules) {
  return {
    week, pattern, block: rules.blockStart(week), deload: rules.recovery(week),
    postDeload: week > 1 && rules.recovery(week - 1),
    budget: budgets(state, week),
    assignedDose: numberOrNull(state.learning?.weeks?.[week]?.dose?.[pattern]),
    records: [], readiness: {}, accessories: {},
    hardSets: 0, boundedHardSets: 0, sets: 0, missingSets: 0, protectedSets: 0, healthyHardSets: 0,
    intensity: { nearLimit: 0, moderate: 0, easy: 0, unknown: 0 },
    jointLoad: { shoulder: 0, elbow: 0, wrist: 0 },
    jointSets: { shoulder: 0, elbow: 0, wrist: 0 },
    missingJointLoads: 0, missingByJoint: { shoulder: 0, elbow: 0, wrist: 0 }
  }
}

function addWork(group, row) {
  group.records.push(row)
  group.readiness[row.session] = row.readiness
  if (row.sets === null) group.missingSets++
  group.sets += row.sets ?? 0
  group.hardSets += row.hardSets
  group.boundedHardSets += row.boundedHardSets
  if (row.context.protect) group.protectedSets += row.sets ?? 0
  else if (!row.context.deload) group.healthyHardSets += row.hardSets
  for (const zone of Object.keys(group.intensity)) group.intensity[zone] += row.zones[zone]
  if (row.jointUnits === null) group.missingJointLoads++
  for (const joint of Object.keys(group.jointLoad)) {
    const weight = row.weights?.[joint] ?? 0
    if (row.jointUnits === null && (!row.weights || weight > 0)) group.missingByJoint[joint]++
    group.jointSets[joint] += (row.sets ?? 0) * weight
    group.jointLoad[joint] += (row.jointUnits ?? 0) * weight
  }
  if (row.role === 'accessory' && row.id) {
    const volume = group.accessories[row.id] ??= { sets: 0, hardSets: 0, missingSets: 0 }
    volume.sets += row.sets ?? 0
    volume.hardSets += row.hardSets
    if (row.sets === null) volume.missingSets++
  }
}

function describeWeek(group, state, clocks, rules) {
  const rows = group.records
  const days = new Map()
  group.spacingPrecision = 'calendar days'
  for (const row of rows) {
    if (row.sets === 0) continue
    const conflict = days.has(row.session) && days.get(row.session) !== row.date
    days.set(row.session, conflict || row.sets === null ? null : row.date)
  }
  group.bodyweight = rows.find(row => row.bodyweight > 0)?.bodyweight ?? numberOrNull(rules.bodyAt(state, group.week))
  const contexts = [weeklyContext(state, group.week, group.pattern, rules), ...rows.map(row => row.context)]
  group.contexts = [...new Set(contexts.flatMap(context =>
    Object.keys(context).filter(flag => context[flag] === true)))]
  group.exposures = days.size
  group.hardSetsUpper = group.missingSets ? null : group.hardSets + group.intensity.unknown - group.boundedHardSets
  group.hoursBetweenExposures = []
  // Saved workout dates have day precision. Include the gap from the
  // preceding week, and break the chain when a date cannot be placed.
  const dates = [...days.values()]
  if (dates.includes(null)) {
    clocks.delete(group.pattern)
    return
  }
  for (const date of dates.sort()) {
    const time = Date.parse(date)
    const previous = clocks.get(group.pattern)
    if (previous != null) {
      group.hoursBetweenExposures.push(time >= previous ? (time - previous) / 3600000 : null)
    }
    if (time < previous) clocks.delete(group.pattern)
    else clocks.set(group.pattern, time)
  }
}

// Assigned dose is independent of observed performance. A missed session,
// a planned wave or an unreported RIR must not start a fictitious experiment.
function attachCarryover(groups, history) {
  for (const group of groups) {
    const prior = history.get(group.pattern)
    const dose = group.assignedDose
    const elapsed = group.sequenceWeek - prior?.week
    // A deload can have no work for this pattern. Bridge only that one
    // scheduled gap, never an omitted loading week.
    const adjacent = elapsed === 1 || (elapsed === 2 && group.postDeload)
    const known = dose !== null && prior?.dose != null && adjacent
    group.previousDose = adjacent ? prior.dose : null
    group.previousObservedRange = adjacent ? prior.range : null
    group.changeDirection = null
    group.weeksSinceChange = null
    if (known) {
      group.changeDirection = dose === prior.dose ? 'same' : dose > prior.dose ? 'up' : 'down'
      if (dose !== prior.dose) group.weeksSinceChange = 0
      else if (prior.age !== null) group.weeksSinceChange = prior.age + elapsed
    }
    if (group.deload && dose === null) continue
    history.set(group.pattern, {
      week: group.sequenceWeek, dose, age: group.weeksSinceChange,
      range: group.records.length ? [group.hardSets, group.hardSetsUpper] : null
    })
  }
}

function validWeek(key) {
  return /^(?:[1-9]|1[0-6])$/.test(key)
}

function weeklyDoses(state, rows, rules) {
  const groups = new Map()
  function getGroup(week, pattern) {
    const key = week + '/' + pattern
    if (!groups.has(key)) groups.set(key, weeklyGroup(state, week, pattern, rules))
    return groups.get(key)
  }
  for (const row of rows) addWork(getGroup(row.week, row.pattern), row)
  for (const [week, info] of Object.entries(state.learning?.weeks ?? {})) {
    if (!validWeek(week) || !info) continue
    const patterns = Object.keys(info.dose ?? {})
    if (!patterns.length && (info.returnToPull || info.rehab)) patterns.push('vertical-pull')
    if (!patterns.length && (info.deficit || info.setupChange) && !rows.some(row => row.week === Number(week))) {
      patterns.push('unassigned')
    }
    for (const pattern of patterns) getGroup(Number(week), pattern)
  }
  for (const [session, choice] of Object.entries(state.readiness ?? {})) {
    if (!['rest', 'light', 'skip'].includes(choice)) continue
    const [key] = session.split('-')
    if (!validWeek(key)) continue
    const week = Number(key)
    const patterns = state.learning?.sessions?.[session]?.patterns
    if (patterns?.length) {
      for (const pattern of patterns) getGroup(week, pattern).readiness[session] = choice
    } else if (!rows.some(row => row.session === session)) {
      getGroup(week, 'unassigned').readiness[session] = choice
    }
  }
  for (const key of Object.keys(state.benchmarks ?? {})) {
    const [week] = key.split('-')
    if (validWeek(week) && ![...groups.values()].some(group => group.week === Number(week))) {
      getGroup(Number(week), 'unassigned')
    }
  }
  const result = [...groups.values()].sort((a, b) => a.week - b.week || a.pattern.localeCompare(b.pattern))
  return result
}

// Inject existing classic-script functions. No browser, clock, store, network
// or source evaluation is needed inside the analysis.
export function createLearningLayer(rules) {
  function analyze(input, includeOutcomes) {
    const doses = []
    const periods = []
    const bindings = new Map()
    let offset = 0
    let previousEnd = null
    let completedLoadingWeeks = false
    let memory
    for (const { state: plan, planId, start, end } of planHistory(input)) {
      const state = { c: {}, ...plan }
      // Ambiguous or overlapping dates cannot establish temporal continuity.
      const gapDays = start && previousEnd ? (Date.parse(start) - Date.parse(previousEnd)) / 86400000 : null
      const continuous = gapDays > 0 && gapDays <= 21
      if (!continuous) {
        memory = { clocks: new Map(), dose: new Map(), series: new Map(), tracks: new Map() }
      }
      const records = trainingRecords(state, rules, memory.tracks, bindings)
      const weeks = weeklyDoses(state, records, rules)
      if (!weeks.length) continue
      for (const group of weeks) {
        group.planId = planId
        group.sequenceWeek = offset + group.week
        if (group.week === 1 && completedLoadingWeeks && continuous) group.postDeload = true
        for (const row of group.records) {
          row.planId = planId
          row.context.postDeload = group.postDeload
        }
        describeWeek(group, state, memory.clocks, rules)
      }
      attachCarryover(weeks, memory.dose)
      doses.push(...weeks)
      if (includeOutcomes) periods.push(...periodOutcomes(state, weeks, rules, memory))
      offset += weeks.at(-1).block + 3
      completedLoadingWeeks = weeks.at(-1).week >= weeks.at(-1).block + 2
      if (end && (!previousEnd || end > previousEnd)) previousEnd = end
    }
    return { doses, periods }
  }

  function doseLedger(input) {
    return analyze(input, false).doses
  }

  function outcomeLedger(input) {
    return analyze(input, true).periods
  }

  function dataQualityReport(input) {
    return qualityReport(input, rules)
  }

  function fatigueReport(input, checkpoints) {
    return fatiguePeriods(analyze(input, true), checkpoints)
  }

  return { doseLedger, outcomeLedger, dataQualityReport, fatigueReport }
}
