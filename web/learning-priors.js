// The six numeric variations share three coaching defaults by calibration method.
// Return a fresh object so callers can never change another estimate.
export function variationPrior(item) {
  switch (item.calibration) {
    case 'total-system-load': return {mean:0.88, sd:0.08}
    case 'difficulty-shift': return {mean:0, sd:1.5}
    case 'rep-offset': return {mean:-2, sd:2}
    default: return null
  }
}
