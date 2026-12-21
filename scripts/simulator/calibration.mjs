// Fixed synthetic worlds. No live plans, adaptation, or athlete data.
import assert from 'node:assert/strict'
import { estimateStart, adjustFirstSet } from '../../web/learning-calibration.js'

export const slot = { goalId: 'goal', stageId: 'base', slotId: 'trial', slotPurpose: 'secondary-strength' }
export const safety = { cleared: true, normal: true, jointsOK: true, scheduleOK: true,
  equipmentOK: true, exposureOK: true, protected: false, rehab: false, stationKg: 180, vestKg: 10 }
const date = i => new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10)
export function request(weighted) {
  return { slot, safety, date: date(100), bw: 100, reps: 5, reserve: 2, increment: 1,
    variationId: weighted ? 'chin-mid-pause' : 'box-bottom-pause',
    physical: weighted ? { grip: 'fixed' } : { support: 'tape', depth: 22, vest: 0 } }
}

export function sample(q, day, raw, added, target = false) {
  const weighted = q.variationId === 'chin-mid-pause'
  return { source: 'observed', healthy: true, familiarization: false, date: date(day), bw: q.bw,
    id: weighted ? 'chin-up' : 'box-hspu', physical: q.physical, raw, added,
    slot: target ? slot : { ...slot, slotId: 'regular' },
    variationId: target ? q.variationId : null, spread: target ? null : 0.6 }
}

export function simulate(weighted, seed) {
  let state = seed
  const uniform = () => (state = (Math.imul(state,1664525) + 1013904223) >>> 0) / 2**32
  const count = 200
  let coldIssued = 0, coldExcess = 0, coldFallback = 0
  let intermediate = 0, coldOvershoot = 0
  let early = 0, late = 0, overshoot = 0, maxExcess = 0, fallback = 0, issued = 0
  let splitError=0, replacementError=0
  for (let i=0; i<count; i++) {
    const q = request(weighted)
    const truth = weighted ? 0.85 + uniform()*0.13 : -4 + uniform()*4
    const baseline = 8+i%6
    const refBias = uniform()-0.5, targetBias = uniform()-0.5
    const noise = () => (uniform()+uniform()-1)*1.5
    const rows = []
    for (let j=0; j<14; j++) {
      const day = 5+j*7
      const strength = 135+j*1.5
      const reps = baseline+j*0.25
      const lag = j<2
      const ref = sample(q,day,Math.round((weighted?7:reps)+refBias+noise()),weighted?strength-100:0)
      rows.push(ref)
      if (j===0) {
        const cold = estimateStart({...q,date:date(day+1)},rows)
        if (cold.status==='review') {
          coldIssued++
          const excess=weighted ? cold.added+100-strength*truth*35/37 : cold.reps+q.reserve-reps-truth+2
          if (excess>0) coldOvershoot++
          coldExcess=Math.max(coldExcess,excess)
        } else {
          assert.equal(cold.status,'calibrate')
          coldFallback++
        }
      }
      if (j===5) {
        const mid=estimateStart({...q,date:date(day+1)},rows)
        intermediate+=Math.abs((mid.posterior??mid.prior).mean-truth)
      }
      if (j===13) {
        const start = estimateStart(q,rows)
        early += Math.abs(start.prior.mean-truth)
        late += Math.abs(start.posterior.mean-truth)
        assert.equal(start.posterior.pairs,11)
        assert.equal(start.status,'review')
        issued++
        const excess = weighted ? start.added+100-strength*truth : start.reps+q.reserve-reps-truth
        if (excess>0) overshoot++
        maxExcess = Math.max(maxExcess,excess)
        const high = adjustFirstSet(q,start,{ approved:true, setupConfirmed:true, added:start.added, reps:start.reps, rir:'5+', clean:true, discomfort:0 })
        assert.ok(weighted ? high.added-start.added<=1 : high.reps-start.reps<=1)
        for (const bad of [[],rows.map(r=>({...r,healthy:false}))]) {
          assert.equal(estimateStart(q,bad).status,'calibrate')
          fallback++
        }
      }
      const raw = Math.round((weighted?7:reps+truth)+targetBias+noise()-(lag?2:0))
      rows.push({...sample(q,day+1,raw,weighted?strength*truth-100:0,true), familiarization:lag, spread:j<6?null:0.6})
    }
    // Replay the same noisy observations with four-day gaps and weeks 4/8 off.
    // Use weeks 9–11 for the last regular block and 13–14 for its replacement.
    const split=[], replaced=[]
    for (let week=0; week<14; week++) {
      if (week%4===3) continue
      const regular=rows[2*week], trial={...rows[2*week+1],date:date(9+7*week)}
      if (week<11) split.push(regular,trial)
      if (week>=8 && week<11) replaced.push(regular)
      if (week>=12) replaced.push({...trial,date:date(5+7*week),spread:null})
    }
    const friday=estimateStart({...q,date:date(80)},split)
    const replacement=estimateStart({...q,date:date(97)},replaced)
    assert.equal(friday.posterior.pairs,7)
    assert.equal(replacement.posterior.pairs,2)
    assert.ok(replacement.posterior.sd>friday.posterior.sd)
    splitError+=Math.abs(friday.posterior.mean-truth)
    replacementError+=Math.abs(replacement.posterior.mean-truth)
  }
  const metrics = { seed, axis: weighted?'ratio':'offset', issued, splitMAE:splitError/count, replacementMAE:replacementError/count, priorMAE:early/count,
    midMAE:intermediate/count, posteriorMAE:late/count, overshoot, maxExcess, coldIssued, coldFallback, coldOvershoot, coldExcess, fallback }
  console.log(JSON.stringify(metrics))
  assert.ok(splitError<early && replacementError<early)
  assert.ok(late<early*0.7)
  assert.ok(maxExcess<=(weighted?2:1))
  assert.equal(fallback,count*2)
  assert.ok(coldIssued>count/2)
  assert.ok(coldExcess<=(weighted?2:1))
}
