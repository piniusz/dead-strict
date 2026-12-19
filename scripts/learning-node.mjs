// The app's classic engine script has no module exports. Bind its original
// functions here, outside the pure learning modules, just as the engine tests do.
import { readFileSync } from 'node:fs'
import { auditExport as audit } from '../web/learning-quality.js'
import { createLearningLayer } from '../web/learn.js'

const engine = readFileSync(new URL('../web/engine.js', import.meta.url), 'utf8')
const rules = new Function(engine + `
  return {
    observationReason, strain, reserveDrop, recovery, blockStart, bodyAt,
    inReturn, elbowHold, benchmarkCapacity, recoveryGroup, returnStatus, needsReentry, needsPullBridge, movements, bench
  }
`)()
export function auditExport(doc) {
  return audit(doc, rules)
}

export const { doseLedger, outcomeLedger, dataQualityReport, fatigueReport } = createLearningLayer(rules)
