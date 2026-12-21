import assert from 'node:assert/strict'
import { estimateStart, calibrationEvidence, adjustFirstSet } from '../web/learning-calibration.js'
import { request, sample, simulate } from './simulator/calibration.mjs'
import { doseLedger, fatigueReport } from './learning-node.mjs'

const q=request(false)
const ref=sample(q,98,12,0)
const target=sample(q,99,10,0,true)
const history=[ref,target]
const first=estimateStart(q,history)
assert.equal(first.status,'review')
assert.equal(first.posterior.pairs,1)
assert.equal(first.posterior.mean,-2)
assert.equal(first.reference.slotId,'regular')
const unknown=estimateStart(q,[ref,{...target,spread:null}])
assert.ok(unknown.posterior.sd>first.posterior.sd)
const other={...ref,spread:1.9,slot:{...ref.slot,slotId:'other'}}
assert.equal(estimateStart(q,[other,...history]).reference.slotId,'regular')
for (const patch of [{date:'2026-01-01'},{date:q.date},{healthy:false},{protected:true},
  {source:'estimate'},{familiarization:true},{adjustedAfterSet1:true},{spread:3},
  {physical:{...q.physical,depth:11}},{physical:{...q.physical,vest:5}},
  {slot:{...ref.slot,stageId:'other'}},{variationId:'box-slow-lowering'}]) {
  assert.equal(estimateStart(q,[{...ref,...patch},target]).status,'calibrate')
}
assert.equal(estimateStart(q,[ref,{...target,familiarization:true}]).posterior.pairs,0)
assert.equal(estimateStart(q,[ref,target,target]).posterior.pairs,1)
assert.equal(estimateStart(q,[ref,{...target,date:'2026-03-15'}]).posterior.pairs,0)
for (const drift of [0,4]) {
  const growing=[sample(q,90,10,0),sample(q,91,8,0,true),
    sample(q,98,10+drift,0),sample(q,99,8+drift,0,true)]
  const result=estimateStart(q,growing)
  assert.equal(result.posterior.mean,-2)
  assert.equal(result.estimate,8+drift)
}
const weighted={...request(true),increment:2.5}
const pull=sample(weighted,98,7,60)
const start=estimateStart(weighted,[pull])
assert.equal(start.status,'review')
assert.equal(start.estimate,160*start.prior.mean-100)
assert.equal(start.added,Math.floor((start.estimate-start.buffer)/2.5)*2.5)
for (const [id,variationId,physical] of [['dip','dip-bottom-pause',{support:'bars'}],
  ['pull-up','pull-dead-stop',{grip:'bar'}]]) {
  const result=estimateStart({...weighted,variationId,physical},[{...pull,id,physical}])
  assert.equal(result.method,'total-system-load')
  assert.equal(result.added,start.added)
}
const wall={...q,variationId:'wall-reduced-range',physical:{handHeight:0,depth:12}}
const wallRef={...ref,id:'wall-hspu',physical:wall.physical}
assert.equal(estimateStart(wall,[wallRef]).method,'rep-offset')
assert.equal(estimateStart(wall,[{...wallRef,physical:{handHeight:0,depth:10}}]).status,'calibrate')
const feedback={reps:5,rir:'5+',clean:true,approved:true,setupConfirmed:true,added:20,discomfort:0}
const adjust=(patch,ctx=weighted,base=start)=>adjustFirstSet(ctx,base,{...feedback,...patch})
assert.equal(adjust({}).added,20)
assert.equal(adjust({added:25}).added,27.5)
assert.equal(adjust({rir:0}).added,15)
assert.equal(adjust({rir:2}).adjustedAfterSet1,false)
assert.equal(adjust({added:0},q,first).reps,first.reps+1)
assert.equal(adjust({added:0,rir:0},q,first).reps,first.reps-2)
const fallback=estimateStart(weighted,[])
assert.equal(adjust({},weighted,fallback).firstSet.added,20)
const coarse={...weighted,increment:5}
assert.equal(adjust({},coarse,estimateStart(coarse,[pull])).added,20)
assert.equal(adjust({},coarse).status,'hold')
assert.equal(adjust({rir:'0'}).added,15)
assert.equal(adjust({}, {...weighted,date:'2026-04-15'}).status,'hold')
for (const patch of [{clean:false},{unusual:true},{discomfort:1},{worse:true},
  {approved:false},{setupConfirmed:false},{added:100},{rir:null}]) assert.equal(adjust(patch).status,'hold')
for (const patch of [{rehab:true},{protected:true},{cleared:false},{exposureOK:false},
  {jointsOK:false},{normal:false},{scheduleOK:false},{elbowHold:true},{cramming:true},
  {stationKg:0},{paused:true},{worse:true},{discomfort:5},{morningPending:true}]) {
  const blocked={...weighted,safety:{...weighted.safety,...patch}}
  assert.equal(estimateStart(blocked,[pull]).status,'hold')
  assert.equal(adjust({},blocked).status,'hold')
}
assert.equal(estimateStart({...q,physical:{...q.physical,vest:15}},[ref]).status,'hold')

// Real Phase 4A ledger and Phase 4 report join. Preserve every cost record.
const plan={ c:{kg:100}, logs:{} }
for (const w of [1,2,3]) for (const day of [0,1]) {
  plan.logs[w+'-'+day+'-0']={
    workoutDate:new Date(Date.UTC(2026,0,w*7+day)).toISOString().slice(0,10),
    actual:'8,8,8', firstRir:day?'2':'3', lastRir:'2', standardSet:'on', modelValue:0,
    form:'yes',complete:'yes',joints:'ok',discomfort:0,slow:'no',familiarization:day===1&&w===1,
    snapshot:{ n:'Box HSPU',testKey:'Box HSPU • 22 cm deficit · No vest',s:3,rir:2,
      boxSetup:'tape',model:{key:'box-strength-22',kind:'box',rate:2,bw:100},
      ...(day?{...q.slot,variationId:q.variationId}:ref.slot) }
  }
}
const doses=doseLedger(plan), report=fatigueReport(plan)
const before=JSON.stringify({doses,report,plan})
const evidence=calibrationEvidence(doses,report)
assert.equal(evidence.length,6)
assert.equal(evidence.filter(o=>o.familiarization).length,1)
const joined=estimateStart({...q,date:'2026-01-25'},evidence)
assert.equal(joined.posterior.pairs,2)
assert.equal(before,JSON.stringify({doses,report,plan}))
console.log('Phase 4B direct references, native units, first-set bounds, safety and ledger integration passed')
for (const weighted of [true,false]) simulate(weighted,process.argv.includes('--holdout')?91381:13)
