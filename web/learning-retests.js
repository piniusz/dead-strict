import { catalog, exerciseName, resolveExerciseId } from './catalog.js'

// v34 stores retests under week-movementIndex, distinct from workout slots.
// Never guess from a later plan or silently replace an explicit unknown name.
function storedMovement(plan, week, index, record, rules) {
  const config = plan.c
  if (!rules?.movements || !config?.push || !config.pull || ![2, 3, 4].includes(config.days)) return null
  if (record.week != null && Number(record.week) !== week) return null
  if (record.day != null && (!Number.isInteger(record.day) || record.day < 0 || record.day >= config.days)) return null
  try {
    const candidate = rules.movements(plan, week)[index]
    if (!candidate) return null
    const baseline = rules.bench(plan, week, candidate)
    if (!baseline || baseline.skip) return null
    if (record.wallSlot && record.wallSlot !== candidate.wallSlot) return null
    if (record.depth != null && candidate.name !== 'Wall HSPU partials') return null
    if (record.vest != null && candidate.name !== 'Box HSPU') return null
    if (record.kg != null && !candidate.weighted) return null
    if (record.grip && baseline.grip && record.grip !== baseline.grip) return null
    return candidate
  } catch {
    // A partial or damaged historical configuration cannot establish identity.
    return null
  }
}

export function retestIdentity(plan, key, record, rules) {
  const direct = exerciseName(record)
  const match = /^([1-9]|1[0-6])-(0|[1-9]\d*)$/.exec(key)
  const week = match ? Number(match[1]) : null
  const movement = !direct && [4, 8, 16].includes(week) && record && typeof record === 'object'
    ? storedMovement(plan, week, Number(match[2]), record, rules) : null
  const id = resolveExerciseId(movement ? { ...record, movement: movement.name } : record)
  const pattern = catalog.find(entry => entry.id === id)?.pattern ?? 'unknown'
  const testKey = movement?.key ?? record?.testKey ?? record?.movement ?? null
  const identitySource = !id ? 'unresolved' : direct ? 'direct' : 'reconstructed'
  return { key, week, id, pattern, testKey, identitySource }
}
