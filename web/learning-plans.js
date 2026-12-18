import { dateOrNull } from './learning-records.js'

// Saved plans are snapshots, sometimes taken partway through a cycle.
// Match a subset of dated exercises, never a week-day-slot on its own.
function identify(state, source) {
  const anchors = new Set()
  const dates = []
  const logs = Object.entries(state.logs ?? {}).sort(([a], [b]) => a.localeCompare(b))
  for (const [key, log] of logs) {
    const date = dateOrNull(log?.workoutDate ?? log?.date)
    if (date) {
      dates.push(date)
      anchors.add(JSON.stringify([key, date, log.snapshot?.n ?? log.n ?? null]))
    } else if (log?.loggedAt) {
      anchors.add(JSON.stringify([key, log.loggedAt]))
    } else {
      anchors.add(JSON.stringify([key, null, log]))
    }
  }
  dates.sort()
  return {
    state, source, anchors, size: logs.length, start: dates[0] ?? null,
    end: dates.at(-1) ?? null, explicit: state.planId ?? state.learning?.planId,
    undated: dates.length ? null : JSON.stringify([state.modelCycle, state.c, logs, state.tests, state.learning])
  }
}

function samePlan(left, right) {
  if (left.explicit != null && right.explicit != null) return left.explicit === right.explicit
  if ((left.state.modelCycle ?? 0) !== (right.state.modelCycle ?? 0)) return false
  if (left.undated && left.undated === right.undated) return true
  if (!right.start) return false
  for (const anchor of right.anchors) {
    if (!left.anchors.has(anchor)) return false
  }
  return true
}

export function planHistory(input) {
  const document = input.active !== undefined || Array.isArray(input.saved) ? input : { active: input }
  const copies = []
  if (document.active) copies.push(identify(document.active, 'active'))
  for (const [index, item] of (document.saved ?? []).entries()) {
    if (item.state) copies.push(identify(item.state, 'saved-' + index))
  }

  // The most complete snapshot wins. Ties prefer active, then the newest
  // saved copy (the app prepends saves). Do not union conflicting logs.
  const plans = []
  for (const candidate of copies.sort((a, b) => b.size - a.size)) {
    const match = plans.find(plan => samePlan(plan, candidate))
    if (match) {
      match.explicit ??= candidate.explicit
      match.duplicates.push(candidate.source)
      continue
    }
    plans.push({ ...candidate, duplicates: [] })
  }
  plans.sort((a, b) => (a.start ?? '9999').localeCompare(b.start ?? '9999') ||
    (a.state.modelCycle ?? 0) - (b.state.modelCycle ?? 0))
  const ids = new Set()
  for (const plan of plans) {
    const base = String(plan.explicit ?? ('cycle-' + (plan.state.modelCycle ?? 'legacy') + '-' + (plan.start ?? 'undated')))
    let id = base
    let suffix = 1
    while (ids.has(id)) id = base + '-' + (++suffix)
    plan.planId = id
    ids.add(id)
  }
  return plans
}
