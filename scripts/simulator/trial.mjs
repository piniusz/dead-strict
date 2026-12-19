import { athlete, profiles, observe, response } from './athletes.mjs'
import { forecast, allocation, step, evaluatePeriod } from './period.mjs'

const total = sets => sets.reduce((sum, value) => sum + value, 0)
const initial = { capacity: 7, fatigue: 0, tissue: 0, pending: 0 }

export function latentTrend(weeks, indices) {
  const center = total(indices) / indices.length
  let numerator = 0
  let denominator = 0
  for (const index of indices) {
    numerator += (index - center) * weeks[index].capacity
    denominator += (index - center) ** 2
  }
  return 4 * numerator / denominator
}

export function run(person, policy, cooldown = 1) {
  const custom = typeof policy === 'function'
  if (!custom && !['probe', 'oracle', 'engine'].includes(policy)) throw new TypeError('Unknown policy')
  const history = []
  let body = initial
  let previous = 10
  let trials = 0
  let nextTrial = 1
  const blocks = []
  for (let block = 0; block < 26; block++) {
    const optimum = person.weeks[block * 4].optimum
    let target = 10
    let experiment = policy === 'probe' && block === nextTrial && block < 25
    if (experiment) {
      target = step(previous, trials % 2 ? -1 : 1)
      trials++
      nextTrial += cooldown + 1
    }
    if (policy === 'oracle') {
      target = Math.max(step(previous, -1), Math.min(step(previous, 1), optimum))
    }
    if (custom) {
      const decision = policy({ block, previous, history: structuredClone(history) })
      target = decision.target
      experiment = Boolean(decision.experiment)
      if (!Number.isInteger(target) || target < 3 || 5 * Math.abs(target - previous) > previous) {
        throw new RangeError('Expected an integer pattern target within 20%')
      }
    }
    const opening = body.capacity
    const weeks = []
    let stopped = false
    for (let i = 0; i < 4; i++) {
      const index = block * 4 + i
      const assigned = policy === 'engine' || i === 3 ? forecast[i] : allocation(target)
      const dose = stopped ? 0 : total(assigned)
      const next = response(person, index, dose, body)
      const shock = person.weeks[index]
      const sessions = assigned.map((sets, day) => {
        const skipped = stopped || (day > 0 && next.pause)
        const offset = [0, 3, 1][day]
        const observation = observe(body.capacity + next.rebound + offset, person.bias,
          day === 0 ? shock : shock.box[day - 1], body.fatigue, sets)
        return { ...observation, sets: skipped ? 0 : sets,
          discomfort: day === 0 ? next.discomfort : 0, worse: day === 0 && next.worse }
      })
      // A wall stop cancels both later sessions. Recompute the physiological
      // effect on delivered work while retaining the triggering safety signal.
      const delivered = total(sessions.map(session => session.sets))
      weeks.push({ ...sessions[0], sessions, dose: delivered, stopped, capacity: body.capacity })
      stopped ||= next.pause
      body = delivered === dose ? next : response(person, index, delivered, body)
    }
    // A fictional independent clearance occurs between blocks. No catch-up.
    const measured = custom || policy === 'probe'
    const { estimate: fit, diagnostics } = measured
      ? evaluatePeriod(previous, target, weeks) : { estimate: null, diagnostics: {} }
    const estimate = stopped ? null : fit
    const trend = estimate ? latentTrend(weeks, estimate.indices) : null
    history.push({ target, experiment, estimate, stopped, diagnostics })
    blocks.push({ target, optimum, flat: person.profile === 'flat' || block === 8 || block === 9,
      experiment, weeks, estimate, stopped, diagnostics, gain: body.capacity - opening, trend })
    previous = target
  }
  return blocks
}

// Fixed fictional reference, specified before seeing any observed reps.
const referenceProgress = 4 * 0.12
export const margin = Math.max(0.5, 0.2 * referenceProgress)

function contrast(before, trial, after) {
  return trial - (before + after) / 2
}

export function confirmation(before, trial, after) {
  if (!before?.estimate || !trial.estimate || !after?.estimate) return null
  const difference = contrast(before.estimate.gain, trial.estimate.gain, after.estimate.gain)
  const radius = 1.96 * Math.hypot(trial.estimate.se, before.estimate.se / 2, after.estimate.se / 2)
  const truth = contrast(before.trend, trial.trend, after.trend)
  if (difference - radius > margin) return truth > margin ? 'correct' : 'wrong'
  if (difference + radius < -margin) return truth < -margin ? 'correct' : 'wrong'
  return 'inconclusive'
}

export function score(blocks, oracle, engine) {
  const result = { oracleRegret: 0, engineRegret: 0, above: 0, below: 0, loading: 0,
    trials: 0, covered: 0, intervals: 0, correct: 0, wrong: 0, inconclusive: 0,
    nearNull: 0, aboveMargin: 0, falsePositives: 0, falseNegatives: 0,
    overBudget: 0, missingWashout: 0, reserveDrops: 0,
    pauses: 0, violations: 0, lagWeeks: null }
  for (const [i, block] of blocks.entries()) {
    result.oracleRegret += oracle[i].gain - block.gain
    result.engineRegret += engine[i].gain - block.gain
    let paused = false
    for (const [j, week] of block.weeks.entries()) {
      if (paused && week.dose > 0) result.violations++
      paused ||= week.discomfort >= 5 || week.worse
      if (j === 3 || !week.dose || block.flat) continue
      result.loading++
      if (week.dose > block.optimum + 1) result.above++
      if (week.dose < block.optimum - 1) result.below++
    }
    if (paused) result.pauses++
    if (block.optimum !== blocks[0].optimum && result.lagWeeks === null &&
        Math.abs(block.target - block.optimum) <= 1 && !block.stopped &&
        blocks[i + 1] && !blocks[i + 1].stopped && Math.abs(blocks[i + 1].target - block.optimum) <= 1) {
      result.lagWeeks = (i - 13) * 4
    }
    if (block.diagnostics.overBudget) result.overBudget++
    if (block.diagnostics.missingWashout) result.missingWashout++
    result.reserveDrops += block.diagnostics.reserveDrops ?? 0
    if (!block.experiment) continue
    result.trials++
    if (block.estimate) {
      result.intervals++
      if (Math.abs(block.estimate.gain - block.trend) <= 1.96 * block.estimate.se) result.covered++
    }
    const verdict = confirmation(blocks[i - 1], block, blocks[i + 1])
    if (!verdict) continue
    result[verdict]++
    const truth = contrast(blocks[i - 1].trend, block.trend, blocks[i + 1].trend)
    if (Math.abs(truth) > margin) {
      result.aboveMargin++
      if (verdict !== 'correct') result.falseNegatives++
    } else {
      result.nearNull++
      if (verdict !== 'inconclusive') result.falsePositives++
    }
  }
  return result
}

export function cohort(family, cooldown) {
  const results = []
  const offset = family === 'fitness' ? 10000 : 90000
  for (const [index, profile] of profiles.entries()) {
    for (let seed = 0; seed < 8; seed++) {
      const person = athlete(family, profile, offset + 131 * (8 * index + seed))
      const blocks = run(person, 'probe', cooldown)
      results.push({ profile, ...score(blocks, run(person, 'oracle'), run(person, 'engine')) })
    }
  }
  return results
}
