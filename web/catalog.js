// Stable exercise identities for analysis only. IDs are independent of log
// positions, benchmark keys, programming roles and mutable display text.
function exercise(id, name, pattern, role, axis, shoulder, elbow, wrist,
  { family = id, stage = 1, aliases = [], returnOnly = false } = {}) {
  return Object.freeze({
    id, name, pattern, role, axis, family, stage, returnOnly,
    aliases: Object.freeze(aliases),
    joints: Object.freeze({ shoulder, elbow, wrist })
  })
}

// Joint weights are rough exposure multipliers per set, not force estimates.
// The axis describes the main progression variable, never today's actual load.
export const catalog = Object.freeze([
  exercise('pike-push-up', 'Pike push-up', 'vertical-push', 'main', 'leverage-stage', 0.75, 0.5, 0.75, {
    family: 'wall-hspu', stage: 1
  }),
  exercise('wall-hspu', 'Wall HSPU', 'vertical-push', 'main', 'depth-cm', 1, 0.75, 1, {
    family: 'wall-hspu', stage: 2,
    aliases: ['Wall HSPU partials', 'Deficit wall HSPU']
  }),
  exercise('wall-hspu-full', 'Full-ROM wall HSPU', 'vertical-push', 'main', 'leverage-stage', 1, 1, 1, {
    family: 'wall-hspu', stage: 3
  }),
  exercise('box-hspu', 'Box HSPU', 'vertical-push', 'main', 'vest-kg', 0.75, 0.75, 0.75),
  exercise('free-hspu', 'Freestanding HSPU', 'vertical-push', 'main', 'leverage-stage', 1, 1, 1),
  exercise('box-pike-shrug', 'Box pike shrug', 'vertical-push', 'accessory', 'leverage-stage', 0.5, 0.25, 0.5),

  exercise('planche-lean', 'Planche lean', 'straight-arm-push', 'main', 'leverage-stage', 1, 0.75, 1, {
    family: 'planche', stage: 1
  }),
  exercise('planche-tuck', 'Tuck planche', 'straight-arm-push', 'main', 'leverage-stage', 1, 0.75, 0.5, {
    family: 'planche', stage: 2
  }),
  exercise('planche-advanced-tuck', 'Advanced tuck planche', 'straight-arm-push', 'main', 'leverage-stage', 1, 1, 0.5, {
    family: 'planche', stage: 3
  }),
  exercise('planche-straddle', 'Straddle planche', 'straight-arm-push', 'main', 'leverage-stage', 1, 1, 0.5, {
    family: 'planche', stage: 4
  }),
  exercise('scapular-push-up', 'Scapular push-up', 'straight-arm-push', 'accessory', 'leverage-stage', 0.5, 0.25, 0.5),
  exercise('protracted-plank', 'Protracted plank', 'straight-arm-push', 'accessory', 'leverage-stage', 0.5, 0.25, 0.5),
  exercise('hollow-hold', 'Hollow body hold', 'core', 'accessory', 'leverage-stage', 0, 0, 0),

  exercise('pseudo-planche-push-up', 'Pseudo planche push-up', 'horizontal-push', 'main', 'leverage-stage', 1, 0.75, 1),
  exercise('bent-arm-planche', 'Bent-arm planche hold', 'bent-arm-push', 'main', 'assistance', 1, 1, 0.75),
  exercise('ninety-assisted', 'Assisted 90° push-up', 'bent-arm-push', 'main', 'assistance', 1, 1, 1, {
    family: 'ninety', stage: 1
  }),
  exercise('ninety', '90° push-up', 'bent-arm-push', 'main', 'leverage-stage', 1, 1, 1, {
    family: 'ninety', stage: 2
  }),
  exercise('dip-assisted', 'Feet-assisted dip', 'dip', 'main', 'assistance', 0.5, 0.5, 0.25, {
    family: 'dip', stage: 1
  }),
  exercise('dip', 'Dip', 'dip', 'main', 'added-kg', 0.75, 0.75, 0.5, {
    family: 'dip', stage: 2,
    aliases: ['Parallel bar dip', 'Weighted dip']
  }),
  exercise('close-grip-push-up', 'Close-grip push-up', 'horizontal-push', 'accessory', 'leverage-stage', 0.5, 0.75, 0.75),
  exercise('handstand-wall', 'Wall handstand', 'balance', 'main', 'leverage-stage', 0.75, 0.5, 1, {
    family: 'handstand', stage: 1
  }),
  exercise('handstand-heel-pulls', 'Wall heel pulls', 'balance', 'main', 'leverage-stage', 0.75, 0.5, 1, {
    family: 'handstand', stage: 2
  }),
  exercise('handstand-free', 'Freestanding handstand', 'balance', 'main', 'leverage-stage', 0.75, 0.5, 1, {
    family: 'handstand', stage: 3
  }),

  exercise('lever-tuck', 'Tuck front lever', 'straight-arm-pull', 'main', 'leverage-stage', 0.75, 0.5, 0.5, {
    family: 'front-lever', stage: 1
  }),
  exercise('lever-advanced-tuck', 'Advanced tuck front lever', 'straight-arm-pull', 'main', 'leverage-stage', 1, 0.75, 0.5, {
    family: 'front-lever', stage: 2
  }),
  exercise('lever-straddle', 'Straddle front lever', 'straight-arm-pull', 'main', 'leverage-stage', 1, 1, 0.5, {
    family: 'front-lever', stage: 3
  }),
  exercise('lever-full', 'Full front lever', 'straight-arm-pull', 'main', 'leverage-stage', 1, 1, 0.5, {
    family: 'front-lever', stage: 4
  }),
  exercise('ring-row', 'Ring row', 'horizontal-pull', 'accessory', 'leverage-stage', 0.5, 0.5, 0.25),
  exercise('pull-up-one-arm-assisted', 'Assisted one-arm pull-up', 'vertical-pull', 'main', 'assistance', 1, 1, 0.75, {
    family: 'one-arm-pull-up', stage: 1
  }),
  exercise('pull-up-one-arm', 'One-arm pull-up', 'vertical-pull', 'main', 'leverage-stage', 1, 1, 1, {
    family: 'one-arm-pull-up', stage: 2
  }),
  exercise('pull-up-assisted', 'Feet-assisted pull-up', 'vertical-pull', 'main', 'assistance', 0.5, 0.5, 0.5, {
    family: 'pull-up', stage: 1
  }),
  exercise('pull-up', 'Pull-up', 'vertical-pull', 'main', 'added-kg', 0.75, 0.75, 0.5, {
    family: 'pull-up', stage: 2,
    aliases: ['Strict pull-up', 'Weighted pull-up', 'Easy pull-up', 'Two-arm pull-up']
  }),
  exercise('chin-up-assisted', 'Feet-assisted chin-up', 'vertical-pull', 'main', 'assistance', 0.5, 0.5, 0.5, {
    family: 'chin-up', stage: 1
  }),
  exercise('chin-up', 'Chin-up', 'vertical-pull', 'main', 'added-kg', 0.75, 0.75, 0.5, {
    family: 'chin-up', stage: 2,
    aliases: ['Strict chin-up', 'Weighted chin-up', 'Easy chin-up', 'Two-arm chin-up']
  }),

  // Read-only labels for historical imports, never selectable exercises.
  exercise('return-unloaded', 'Pulling rehab', 'rehab', 'accessory', 'none', 0, 0.25, 0, {
    family: 'pull-up', stage: 0, returnOnly: true
  }),
  exercise('return-cable', 'Neutral cable pulldown', 'vertical-pull', 'accessory', 'added-kg', 0.25, 0.25, 0.25, {
    family: 'pull-up', stage: 1, returnOnly: true
  }),
  exercise('return-rings', 'Feet-assisted ring pull', 'vertical-pull', 'accessory', 'assistance', 0.5, 0.5, 0.25, {
    family: 'pull-up', stage: 2, returnOnly: true
  }),
  exercise('return-bar', 'Feet-assisted bar pull', 'vertical-pull', 'accessory', 'assistance', 0.5, 0.5, 0.5, {
    family: 'pull-up', stage: 3, returnOnly: true
  }),
  exercise('return-bodyweight', 'Bodyweight pull-up', 'vertical-pull', 'accessory', 'leverage-stage', 0.75, 0.75, 0.5, {
    family: 'pull-up', stage: 4, returnOnly: true
  }),
  exercise('wrist-hold', 'Wrist flexion hold', 'rehab', 'accessory', 'resistance', 0, 0.25, 0.25),
  exercise('wrist-lowering', 'Assisted band lowering', 'rehab', 'accessory', 'resistance', 0, 0.25, 0.5),
  exercise('wrist-curl', 'Band wrist curl', 'rehab', 'accessory', 'resistance', 0, 0.5, 0.5),

  exercise('pressdown', 'Cable pressdown', 'triceps', 'accessory', 'added-kg', 0, 0.75, 0.25),
  exercise('triceps-overhead-cable', 'Overhead cable triceps extension', 'triceps', 'accessory', 'added-kg', 0.5, 0.75, 0.25),
  exercise('triceps-overhead-dumbbell', 'Overhead dumbbell triceps extension', 'triceps', 'accessory', 'added-kg', 0.5, 0.75, 0.5),
  exercise('reverse-fly', 'Reverse fly', 'horizontal-pull', 'accessory', 'added-kg', 0.5, 0, 0.25),
  exercise('pulldown-neutral-grip', 'Neutral-grip pulldown', 'vertical-pull', 'accessory', 'added-kg', 0.5, 0.5, 0.25),
  exercise('raise-lateral', 'Lateral raise', 'delts', 'accessory', 'added-kg', 0.75, 0, 0.25),
  exercise('raise-lateral-cable', 'Cable lateral raise', 'delts', 'accessory', 'added-kg', 0.75, 0, 0.25),
  exercise('raise-lateral-seated', 'Seated dumbbell lateral raise', 'delts', 'accessory', 'added-kg', 0.75, 0, 0.25),
  exercise('curl-hammer', 'Hammer curl', 'biceps', 'accessory', 'added-kg', 0.25, 0.75, 0.25),
  exercise('curl-cable', 'Cable bicep curl', 'biceps', 'accessory', 'added-kg', 0.25, 0.75, 0.5),
  exercise('curl-dumbbell', 'Dumbbell bicep curl', 'biceps', 'accessory', 'added-kg', 0.25, 0.75, 0.5),
  exercise('push-up-rings', 'Ring push-up', 'horizontal-push', 'accessory', 'added-kg', 0.75, 0.5, 0.25),
  exercise('push-up-floor', 'Floor push-up', 'horizontal-push', 'accessory', 'added-kg', 0.5, 0.5, 0.75),
  exercise('push-up-handles', 'Handle push-up', 'horizontal-push', 'accessory', 'added-kg', 0.5, 0.5, 0.25)
])

const idsByName = new Map()
for (const entry of catalog) {
  for (const label of [entry.name, ...entry.aliases]) {
    if (idsByName.has(label)) throw new Error('Duplicate exercise label ' + label)
    idsByName.set(label, entry.id)
  }
}

// Named snapshots take precedence over benchmark keys. Imported titles use
// "Exercise retest · Day ..." and test keys use "Exercise • setup".
export function exerciseName(input) {
  if (typeof input === 'string') return input.split(' • ')[0].trim()
  const row = input?.snapshot ?? input
  const label = row?.n ?? row?.name ?? row?.movement ?? row?.testKey ?? row?.key
  if (typeof label === 'string') return label.split(' • ')[0].trim()
  if (typeof input?.title === 'string') {
    return input.title.split(' · ')[0].replace(/ retest$/, '').trim()
  }
  return null
}

function centimeters(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string' && /^-?\d+(?:\.\d+)?$/.test(value.trim())) {
    return Number(value)
  }
  return null
}

function wallDepth(input, note) {
  const snapshot = input?.snapshot ?? input
  const model = snapshot?.model
  const actual = centimeters(input?.modelValue)
  // Feedback stores unsigned magnitudes. Model targets instead increase
  // with difficulty, the opposite of the signedWall display convention.
  if (model?.kind === 'depth' && typeof model.partial === 'boolean' && actual !== null && actual >= 0) {
    return { depthCm: model.partial ? actual : -actual || 0, depthSource: 'logged' }
  }
  const depth = centimeters(input?.depth) ?? centimeters(snapshot?.depth)
  if (depth !== null) return { depthCm: depth, depthSource: 'depth' }
  const deficit = centimeters(input?.wallDeficit) ?? centimeters(snapshot?.wallDeficit)
  if (deficit !== null && deficit >= 0) {
    return { depthCm: -deficit || 0, depthSource: 'wallDeficit' }
  }
  const target = centimeters(model?.next)
  if (model?.kind === 'depth' && target !== null) {
    return { depthCm: -target || 0, depthSource: 'prescribed' }
  }

  // Never treat a number buried in a coaching cue as measured depth.
  const key = typeof input === 'string' ? input : input?.movement ?? input?.testKey ?? input?.key
  const text = note ?? snapshot?.note ?? snapshot?.setup ?? key?.split?.(' • ')[1]
  if (typeof text === 'string') {
    const setup = text.replace(/^Separate fresh day · /, '')
    if (/^Floor level\b/.test(setup)) return { depthCm: 0, depthSource: 'note' }
    const match = /^(\d+(?:\.\d+)?) cm (deficit|head target)\b/.exec(setup)
    if (match) {
      const magnitude = Number(match[1])
      return { depthCm: match[2] === 'deficit' ? -magnitude || 0 : magnitude, depthSource: 'note' }
    }
  }
  return { depthCm: null, depthSource: null }
}

// An original Box HSPU test key survives a switch to the wall. The test
// result records that transition. Never infer identity from a position.
export function resolveExercise(input, note) {
  const name = exerciseName(input)
  let id = idsByName.get(name)
  const row = input?.snapshot ?? input
  const wallSlot = row?.wallSlot ?? input?.wallSlot
  if (id === 'box-hspu' && (wallSlot === 'strength' || wallSlot === 'volume')) {
    id = 'wall-hspu'
  }
  if (!id) return null
  if (id === 'wall-hspu' || id === 'wall-hspu-full') {
    const depth = wallDepth(input, note)
    if (row?.full === true || input?.full === true) id = 'wall-hspu-full'
    return { id, ...depth }
  }
  return { id, depthCm: null, depthSource: null }
}

export function resolveExerciseId(input, note) {
  return resolveExercise(input, note)?.id ?? null
}

// Recovery stages have their own ordinal scale, even within the same family.
export function chain(family, { returnOnly = false } = {}) {
  return catalog
    .filter(entry => entry.family === family && entry.returnOnly === returnOnly)
    .sort((a, b) => a.stage - b.stage)
}
