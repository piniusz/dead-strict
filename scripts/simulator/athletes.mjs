// Fictional parameters in reps and weeks. Never use these as athlete estimates.
export const profiles = ['typical', 'flat', 'optimal', 'delayed', 'rebound', 'changing']

export function athlete(family, profile, seed) {
  let state = seed
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const optimum = profile === 'optimal' ? 10 : profile === 'changing' ? 9 : 8 + Math.floor(random() * 6)
  const bias = random() * 2 - 1
  // Pre-draw shocks so neither a skipped log nor a pause shifts the paired run.
  const weeks = Array.from({ length: 104 }, (_, index) => ({
    optimum: profile === 'changing' && index >= 52 ? 13 : optimum,
    stress: random() < 0.09 ? 1 : 0,
    noise: random() + random() - 1,
    reserve: random() - 0.5,
    missing: random(), hazard: random(), morning: random()
  }))
  for (const week of weeks) {
    week.box = Array.from({ length: 2 }, () => ({
      stress: week.stress, noise: random() + random() - 1, reserve: random() - 0.5, missing: random()
    }))
  }
  return { family, profile, bias, weeks, sensitive: seed % 2 === 0 }
}

export function observe(capacity, bias, shock, fatigue, sets = 4) {
  const available = capacity + shock.noise - shock.stress - fatigue
  const reps = Math.max(1, Math.min(20, Math.round(available - 2)))
  const firstRir = Math.max(0, Math.min(4, Math.round(available - reps + bias + shock.reserve)))
  const drop = sets <= 1 ? 0 : Math.round((sets - 1) * (0.25 + 0.45 * fatigue + 0.12 * shock.stress))
  const lastRir = Math.max(0, firstRir - drop)
  return { reps, firstRir, lastRir, missing: shock.missing < Math.min(0.7, 0.03 + fatigue * 0.08 + shock.stress * 0.12) }
}

export function response(person, index, dose, body) {
  const week = person.weeks[index]
  const excess = dose - week.optimum
  const flat = person.profile === 'flat' || (index >= 32 && index < 40)
  const delayed = person.profile === 'delayed'
  // Carry completed overload through the deload, then perturb week 3 only.
  const overloaded = index % 4 === 3 ? body.overloaded : dose > week.optimum
  const postOverload = index % 4 === 0 ? Boolean(body.overloaded) : body.postOverload
  const rebound = person.profile === 'rebound' && postOverload && index % 4 === 2 ? 0.8 : 0
  let stimulus, fatigue, tissue, risk
  if (person.family === 'fitness') {
    // Smooth dose response with faster fatigue decay than fitness decay.
    stimulus = 0.12 - 0.007 * excess ** 2
    fatigue = 0.36 * body.fatigue + dose * 0.035 + Math.max(0, excess) * 0.12
    tissue = 0
    risk = Math.max(0, fatigue - 0.95) * 0.12
  } else {
    // Saturation below tolerance, accumulating overload and stochastic symptoms above.
    tissue = Math.max(0, 0.74 * body.tissue + excess + week.stress)
    stimulus = 0.12 * Math.min(1, dose / week.optimum) - 0.025 * tissue
    fatigue = 0.18 * body.fatigue + 0.04 * dose + 0.05 * tissue
    risk = 1 - Math.exp(-0.005 * tissue ** 2)
  }
  const pause = week.hazard < risk || week.morning < risk / 2
  // Positive control for power. Some fictional athletes respond sharply
  // at their optimum. Keep the original curve for the other seed stratum.
  if (person.sensitive && index % 4 !== 3) {
    stimulus += dose === week.optimum ? 0.12 : -0.06
  }
  const gain = flat || dose === 0 ? 0 : stimulus
  const progress = delayed ? body.pending : gain
  return {
    capacity: body.capacity + progress, pending: gain, fatigue, tissue, overloaded, postOverload,
    pause, discomfort: week.hazard < risk ? 5 : risk > 0.05 ? 2 : 0,
    worse: week.morning < risk / 2, rebound, progress
  }
}
