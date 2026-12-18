import { athlete, profiles, observe, response } from './athletes.mjs'
import { forecast, allocation, step, evaluate } from './period.mjs'

const total = sets => sets.reduce((sum, value) => sum + value, 0)
const initial = { capacity: 7, fatigue: 0, tissue: 0, pending: 0 }

export function run(person, policy, cooldown = 1) {
  let body = initial
  let previous = 10
  let trials = 0
  let nextTrial = 1
  const blocks = []
  for (let block = 0; block < 26; block++) {
    const optimum = person.weeks[block * 4].optimum
    let target = 10
    const experiment = policy === 'probe' && block === nextTrial && block < 25
    if (experiment) {
      target = step(previous, trials % 2 ? -1 : 1)
      trials++
      nextTrial += cooldown + 1
    }
    if (policy === 'oracle') {
      target = Math.max(step(previous, -1), Math.min(step(previous, 1), optimum))
    }
    const opening = body.capacity
    const weeks = []
    let stopped = false
    for (let i = 0; i < 4; i++) {
      const index = block * 4 + i
      const assigned = policy === 'engine' || i === 3 ? forecast[i] : allocation(target)
      const dose = stopped ? 0 : total(assigned)
      const next = response(person, index, dose, body)
      const observation = observe(body.capacity + next.rebound, person.bias, person.weeks[index], body.fatigue)
      weeks.push({ ...observation, dose, sets: stopped ? 0 : assigned[0], stopped,
        discomfort: next.discomfort, worse: next.worse, capacity: body.capacity })
      stopped ||= next.pause
      body = next
    }
    // A fictional independent clearance occurs between blocks. No catch-up.
    const estimate = policy === 'probe' && !stopped ? evaluate(previous, target, weeks) : null
    blocks.push({ target, optimum, flat: person.profile === 'flat' || block === 8 || block === 9, experiment, weeks, estimate, stopped,
      gain: body.capacity - opening, trend: 4 * (weeks[2].capacity - weeks[1].capacity) })
    previous = target
  }
  return blocks
}

export function confirmation(before, trial, after) {
  if (!before?.estimate || !trial.estimate || !after?.estimate) return null
  const difference = trial.estimate.gain - (before.estimate.gain + after.estimate.gain) / 2
  const radius = 1.96 * Math.hypot(trial.estimate.se, before.estimate.se / 2, after.estimate.se / 2)
  const margin = Math.max(0.5, 0.2 * Math.abs(before.estimate.gain))
  const truth = trial.gain - (before.gain + after.gain) / 2
  if (difference - radius > margin) return truth > margin ? 'correct' : 'wrong'
  if (difference + radius < -margin) return truth < -margin ? 'correct' : 'wrong'
  return 'inconclusive'
}

export function score(blocks, oracle, engine) {
  const result = { oracleRegret: 0, engineRegret: 0, above: 0, below: 0, loading: 0,
    trials: 0, covered: 0, intervals: 0, correct: 0, wrong: 0, inconclusive: 0,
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
    if (!block.experiment) continue
    result.trials++
    if (block.estimate) {
      result.intervals++
      if (Math.abs(block.estimate.gain - block.trend) <= 1.96 * block.estimate.se) result.covered++
    }
    const verdict = confirmation(blocks[i - 1], block, blocks[i + 1])
    if (verdict) result[verdict]++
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
