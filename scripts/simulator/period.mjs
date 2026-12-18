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

export function evaluate(previous, target, weeks) {
  const dose = value => ({ dose: { 'vertical-push': value } })
  const state = { c: { kg: 99 }, learning: { weeks: { 3: dose(previous) } }, logs: {} }
  for (const [i, row] of weeks.entries()) {
    const week = 5 + i
    if (i < 3) state.learning.weeks[week] = dose(target)
    if (!row.sets || row.missing) continue
    state.logs[week + '-0-0'] = {
      workoutDate: new Date(Date.UTC(2026, 0, 5 + i * 7)).toISOString().slice(0, 10),
      actual: Array(row.sets).fill(row.reps).join(','), firstRir: String(row.firstRir),
      lastRir: String(Math.max(0, row.firstRir - 1)), standardSet: 'on', modelValue: 12,
      form: 'yes', complete: 'yes', joints: row.worse ? 'worse' : 'ok',
      discomfort: row.discomfort, slow: 'no',
      snapshot: { n: 'Wall HSPU partials', s: row.sets, rir: 2, handHeight: 0,
        model: { key: 'wall-floor', kind: 'depth', rate: 2, bw: 99, partial: true } }
    }
  }
  const period = outcomeLedger(state).find(block => block.start === 5)
  const lift = period?.lifts[0]
  if (!lift || !lift.healthyWeight) return null
  // No residual variance estimate with two points. Use a session prior and
  // independent period variation, never zero error for a perfect line.
  const sessionSD = Math.max(0.65, (lift.slopeSE ?? 0) * Math.sqrt(lift.sxx))
  return { n: lift.samples.length, df: lift.df, gain: lift.repsPerPeriod,
    se: Math.hypot(4 * sessionSD / Math.sqrt(lift.sxx), 0.35) }
}
