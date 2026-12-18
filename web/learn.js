import { trainingRecords, numberOrNull } from './learning-records.js'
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
    hardSets: 0, sets: 0, missingSets: 0, protectedSets: 0, healthyHardSets: 0,
    intensity: { nearLimit: 0, moderate: 0, easy: 0, unknown: 0 },
    jointLoad: { shoulder: 0, elbow: 0, wrist: 0 },
    jointSets: { shoulder: 0, elbow: 0, wrist: 0 },
    missingJointLoads: 0
  }
}

function addWork(group, row) {
  group.records.push(row)
  group.readiness[row.session] = row.readiness
  if (row.sets === null) group.missingSets++
  group.sets += row.sets ?? 0
  group.hardSets += row.hardSets
  if (row.context.protect) group.protectedSets += row.sets ?? 0
  else if (!row.context.deload) group.healthyHardSets += row.hardSets
  for (const zone of Object.keys(group.intensity)) group.intensity[zone] += row.zones[zone]
  if (row.jointUnits === null) group.missingJointLoads++
  for (const joint of Object.keys(group.jointLoad)) {
    const weight = row.weights?.[joint] ?? 0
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
    if (!(row.sets > 0)) continue
    const conflict = days.has(row.session) && days.get(row.session) !== row.date
    days.set(row.session, conflict ? null : row.date)
  }
  group.bodyweight = rows.find(row => row.bodyweight > 0)?.bodyweight ?? numberOrNull(rules.bodyAt(state, group.week))
  group.contexts = [...new Set(rows.flatMap(row =>
    Object.keys(row.context).filter(flag => row.context[flag] === true)))]
  group.exposures = days.size
  group.hardSetsUpper = group.missingSets ? null : group.hardSets + group.intensity.unknown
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
    clocks.set(group.pattern, time)
  }
}

// Assigned dose is independent of observed performance. A missed session,
// a planned wave or an unreported RIR must not start a fictitious experiment.
function attachCarryover(groups) {
  const history = new Map()
  for (const group of groups) {
    const prior = history.get(group.pattern)
    const dose = group.assignedDose
    const known = dose !== null && prior?.dose != null && prior.week === group.week - 1
    group.previousDose = known ? prior.dose : null
    group.previousObservedRange = prior?.week === group.week - 1 ? prior.range : null
    group.changeDirection = null
    group.weeksSinceChange = null
    if (known) {
      group.changeDirection = dose === prior.dose ? 'same' : dose > prior.dose ? 'up' : 'down'
      if (dose !== prior.dose) group.weeksSinceChange = 0
      else if (prior.age !== null) group.weeksSinceChange = prior.age + 1
    }
    history.set(group.pattern, {
      week: group.week, dose, age: group.weeksSinceChange,
      range: group.records.length ? [group.hardSets, group.hardSetsUpper] : null
    })
  }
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
    for (const pattern of Object.keys(info.dose ?? {})) getGroup(Number(week), pattern)
  }
  for (const [session, choice] of Object.entries(state.readiness ?? {})) {
    if (!['rest', 'light', 'skip'].includes(choice)) continue
    const week = Number(session.split('-')[0])
    const patterns = state.learning?.sessions?.[session]?.patterns
    if (patterns?.length) {
      for (const pattern of patterns) getGroup(week, pattern).readiness[session] = choice
    } else if (!rows.some(row => row.session === session)) {
      getGroup(week, 'unassigned').readiness[session] = choice
    }
  }
  const result = [...groups.values()].sort((a, b) => a.week - b.week || a.pattern.localeCompare(b.pattern))
  const clocks = new Map()
  for (const group of result) describeWeek(group, state, clocks, rules)
  attachCarryover(result)
  return result
}

// Inject existing classic-script functions. No browser, clock, store, network
// or source evaluation is needed inside the analysis.
export function createLearningLayer(rules) {
  function doseLedger(input) {
    const state = { c: {}, ...input }
    return weeklyDoses(state, trainingRecords(state, rules), rules)
  }

  function outcomeLedger(state) {
    return periodOutcomes(state, doseLedger(state), rules)
  }

  function dataQualityReport(input) {
    return qualityReport(input, rules)
  }

  return { doseLedger, outcomeLedger, dataQualityReport }
}
