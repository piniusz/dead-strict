import { readFileSync } from 'node:fs'
import { outcomeLedger } from '../learning-node.mjs'

// A repeatable current-engine forecast, with fixed setup and benchmarks.
const engine = readFileSync(new URL('../../web/engine.js', import.meta.url), 'utf8')
export const forecast = new Function(engine + `
  const c = { ...defaults, pull: 'none', arms: false, side: false, rings: false }
  const state = { c, checks: {}, week: 1, logs: {}, reviews: {}, tests: { 1: {} } }
  for (const test of testsFor(c)) {
    state.tests[1][test.key] = { max: boxDay(test) ? 7 : 4, depth: 12, bw: 99, date: '2025-01-01', vest: 0 }
  }
  return [1,2,3,4].map(week => plan(state, week, true).map(day => day.list[0].s))
`)()

export function allocation(total) {
  const box = Math.round(total * 0.3)
  return [total - 2 * box, box, box]
}

export function step(previous, direction) {
  // Leave enough room to return to A within the same integer limit.
  const distance = Math.floor(previous / (direction < 0 ? 6 : 5))
  return previous + Math.sign(direction) * distance
}

function sessionLog(row, index, day) {
  const box = day !== 0
  const depth = day === 1 ? 11 : 22
  const testKey = box ? 'Box HSPU • ' + depth + ' cm deficit' + (day === 2 ? ' · No vest' : '')
    : 'Wall HSPU partials • 12 cm head target · Hands on floor'
  const model = box ? { key: day === 1 ? 'box-volume-11' : 'box-strength-22', kind: 'box', rate: 2.5, bw: 99 }
    : { key: 'wall-floor', kind: 'depth', rate: 2, bw: 99, partial: true }
  return {
    workoutDate: new Date(Date.UTC(2026, 0, 5 + index * 7 + day * 2)).toISOString().slice(0, 10),
    actual: Array(row.sets).fill(row.reps).join(','), firstRir: String(row.firstRir),
    lastRir: String(row.lastRir ?? row.firstRir), standardSet: 'on', modelValue: box ? 0 : 12,
    form: 'yes', complete: 'yes', joints: row.worse ? 'worse' : 'ok',
    discomfort: row.discomfort, slow: 'no',
    snapshot: { n: box ? 'Box HSPU' : 'Wall HSPU partials', testKey, s: row.sets, rir: 2, handHeight: 0, model }
  }
}

export function inspectPeriod(previous, target, weeks) {
  const dose = value => ({ dose: { 'vertical-push': value } })
  const state = { c: { kg: 99 }, learning: { weeks: { 3: dose(previous) } }, logs: {} }
  for (const [i, row] of weeks.entries()) {
    const week = 5 + i
    if (i < 3) state.learning.weeks[week] = dose(target)
    for (const [day, session] of (row.sessions ?? [row]).entries()) {
      if (!session.sets || session.missing) continue
      state.logs[week + '-' + day + '-0'] = sessionLog(session, i, day)
    }
  }
  return outcomeLedger(state).find(block => block.start === 5)
}

export function evaluate(previous, target, weeks) {
  return evaluatePeriod(previous, target, weeks).estimate
}

export function evaluatePeriod(previous, target, weeks) {
  const diagnostics = {}
  const period = inspectPeriod(previous, target, weeks)
  const lift = period?.lifts.find(item => item.id === 'wall-hspu')
  diagnostics.overBudget = period?.costs.budget === 'over budget'
  diagnostics.missingWashout = previous !== target && !lift?.loadingWeeksObserved.includes(5)
  diagnostics.reserveDrops = period?.costs.reserveDrops ?? 0
  if (diagnostics.overBudget || !lift?.healthyWeight) return { estimate: null, diagnostics }
  const sessionSD = Math.max(0.65, (lift.slopeSE ?? 0) * Math.sqrt(lift.sxx))
  const estimate = { n: lift.samples.length, df: lift.df, gain: lift.repsPerPeriod,
    indices: lift.samples.map(sample => parseInt(sample.key, 10) - 5),
    se: Math.hypot(4 * sessionSD / Math.sqrt(lift.sxx), 0.35) }
  return { estimate, diagnostics }
}
