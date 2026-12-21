import assert from 'node:assert/strict'
import * as layer from './learning-node.mjs'
import { shadowSwap } from '../web/learning-shadow.js'
import { wallPartialSlots as slots, stageSlots, variationCatalog } from '../web/learning-variations.js'
import { safety } from './simulator/calibration.mjs'
import { estimateStart, calibrationEvidence } from '../web/learning-calibration.js'

const option=(slot,variationId)=>({slot,variationId,equipmentConfirmed:true,reps:5,reserve:2,increment:1})
const bottom=option(slots.deep,'box-bottom-pause')
const wall={...option(slots.deep,'wall-reduced-range'),targetCm:16}
const cable=option(slots.arms,'pressdown-pause')
const review={date:'2026-03-02',nextWeek:9,bw:100,options:[bottom,wall,cable],
  safety:{...safety,fixedSchedule:true,recovered:true,symptomsClear:true,overBudget:false,cableAvailable:true},
  trial:{active:false,exitReviewed:true,cooldownBlocks:0}}
const weeks=[1,2,3,5,6,7]
function fixture(growing=['shallow'],names=['wall','shallow','deep']) {
  const plan={c:{kg:100},learning:{jointCaps:{shoulder:15,wrist:15,elbow:15}},logs:{}}
  for (const w of weeks) for (const [day,name] of names.entries()) {
    const wall=name==='wall', arms=name==='arms', depth=name==='deep'?22:11
    const n=wall?'Wall HSPU partials':arms?'Cable pressdown':'Box HSPU'
    const testKey=wall?n+' • 12 cm head target · Hands on floor':arms?n:n+' • '+depth+' cm deficit · No vest'
    const reps=10+(growing.includes(name)?weeks.indexOf(w):0)
    plan.logs[w+'-'+day+'-0']={
      workoutDate:new Date(Date.UTC(2026,0,5+(w-1)*7+day)).toISOString().slice(0,10),
      actual:[reps,reps,reps].join(','),firstRir:'2',lastRir:'2',standardSet:'on',
      form:'yes',complete:'yes',joints:'ok',discomfort:0,slow:'no',
      modelValue:wall?12:0,...(arms?{actualLoad:20,aux:true}:{}),
      snapshot:{n,testKey,s:3,rir:2,...slots[name],...(wall?{handHeight:0}:arms?{}:{boxSetup:'tape'}),
        model:{key:wall?'wall-floor':arms?'cable':'box-'+depth,kind:wall?'depth':'box',partial:wall,rate:2,bw:100}}
    }
  }
  return plan
}
const run=(plan,patch={},api=layer)=>shadowSwap(api,plan,{...review,...patch})
function kept(result,reason) {
  assert.equal(result.status,'keep')
  assert.equal(result.proposal,null)
  if (reason) assert.match(result.reason,reason)
}
const plan=fixture(), before=structuredClone({plan,review})
const result=run(plan)
assert.equal(result.status,'shadow')
const p=result.proposal
assert.equal(p.variation.id,bottom.variationId)
assert.equal(p.start.status,'review')
assert.equal(p.start.reference.slotId,'deep')
assert.deepEqual(p.start,estimateStart(p.request,calibrationEvidence(layer.doseLedger(plan),layer.fatigueReport(plan))))
assert.deepEqual({plan,review},before)
assert.ok(p.familiarization && p.morningCheck && p.requiresApproval && p.uncertainty>0)
assert.equal(p.weeklySets,3)
assert.equal(p.frequency,1)
assert.ok(variationCatalog.includes(p.variation))
assert.match(p.hypothesis,/unproven/)
assert.match(p.exitCriteria,/tolerance/)
assert.equal(p.jointReview.weeks[0].loads.wrist.delta,0)
const productive=fixture(['wall','shallow','deep'])
kept(run(productive,{stickingPoint:'bottom'}))
kept(run(fixture(['wall','shallow'])))
kept(run(fixture([],['wall']),{options:[option(slots.wall,'box-bottom-pause')]}))
kept(run(plan,{options:[option(slots.deep,'unknown')]}))
kept(run(plan,{options:[option(slots.shallow,'box-bottom-pause')]}))
kept(run(plan,{options:[{...bottom,equipmentConfirmed:false}]}),/equipment/)
kept(run(plan,{nextWeek:10}))
kept(run(plan,{date:'2026-02-01'}))
kept(run({c:{kg:100},logs:{}}))
for (const patch of [{fixedSchedule:false},{rehab:true},{protected:true},{elbowHold:true},{morningPending:true},
  {recovered:false},{symptomsClear:false},{paused:true},{returning:true},{overBudget:true},
  {returnToPull:true},{worse:true},{discomfort:1},{exposureOK:false},{cramming:true},{deload:true}]) {
  kept(run(plan,{safety:{...review.safety,...patch}}),/Safety/)
}
for (const patch of [{active:true},{exitReviewed:false},{cooldownBlocks:1}]) {
  kept(run(plan,{trial:{...review.trial,...patch}}),/trial/)
}
for (const patch of [{joints:'worse'},{joints:''},{discomfort:1},{discomfort:5},{resumed:true},
  {familiarization:true},{standardSet:''},{actual:'8,8'},{form:'no'}]) {
  const damaged=fixture()
  Object.assign(damaged.logs['6-2-0'],patch)
  kept(run(damaged))
}
for (const change of [l=>l.flags.push('Setup change'),l=>l.consistency.spread=2,
  l=>l.fatigue.status='possible fatigue']) {
  kept(run(plan,{}, {...layer,fatigueReport(x){
    const reports=layer.fatigueReport(x)
    change(reports[1].lifts[2])
    return reports
  }}),/technique/)
}
const drift=fixture()
drift.logs['7-2-0'].snapshot.boxSetup='different'
kept(run(drift))
const one=fixture()
for (const key of Object.keys(one.logs)) if (+key[0]>3) delete one.logs[key]
kept(run(one,{nextWeek:5}))
const wallPlan=fixture(['shallow','deep'])
const specificity=run(wallPlan).proposal
assert.equal(specificity.variation.id,wall.variationId)
assert.equal(specificity.start.method,'difficulty-shift')
assert.equal(specificity.start.reference.slotId,'wall')
assert.equal(specificity.jointReview.weeks.length,3)
for (const {loads} of specificity.jointReview.weeks) {
  assert.deepEqual(loads.wrist,{before:7.5,subtract:2.25,add:3,delta:0.75,after:8.25,cap:15})
  assert.equal(loads.shoulder.delta,0.75)
  assert.equal(loads.elbow.delta,0)
}
kept(run(wallPlan,{options:[{...wall,targetCm:10}]}))
for (const joint of ['wrist','shoulder']) {
  const limited=structuredClone(wallPlan)
  limited.learning.jointCaps[joint]=8
  kept(run(limited),/joint exposure/)
  limited.learning.jointCaps[joint]=7
  kept(run(limited),/budget/)
}
const nextCap=structuredClone(wallPlan)
nextCap.learning.weeks={10:{jointCaps:{shoulder:15,wrist:8,elbow:15}}}
kept(run(nextCap),/joint exposure/)
const arms=fixture([],['wall','arms'])
const accessory=run(arms)
assert.equal(accessory.status,'shadow',accessory.reason)
assert.equal(accessory.proposal.variation.id,cable.variationId)
assert.equal(accessory.proposal.start.status,'calibrate')
assert.equal(accessory.proposal.start.method,'direct-calibration')
assert.equal(accessory.proposal.start.added,undefined)
assert.equal(accessory.proposal.jointReview.ceiling,20)
kept(run(arms,{safety:{...review.safety,cableAvailable:false}}))
kept(run(fixture(['arms'],['wall','arms'])),/Maintain productive/)
for (const rir of [0,4,5,1.5,null]) {
  const logged=structuredClone(arms)
  for (const w of weeks) logged.logs[w+'-1-0'].firstRir=rir
  const decision=run(logged)
  if (rir===0 || rir===4) assert.equal(decision.proposal?.variation.id,cable.variationId,decision.reason)
  else kept(decision,/technique/)
}

// A change in one cable metric never proves a plateau, even at equal reps + RIR.
for (const patch of [{actualLoad:22.5},{firstRir:'3'},{actual:'11,11,11',firstRir:'1'}]) {
  const changed=structuredClone(arms)
  for (const w of [5,6,7]) Object.assign(changed.logs[w+'-1-0'],patch)
  kept(run(changed),/Maintain productive/)
}
const withAccessory=['wall','shallow','deep','arms']
const heavier=fixture(['shallow'],withAccessory)
for (const w of [5,6,7]) heavier.logs[w+'-3-0'].actualLoad=22.5
const laterals=fixture(['shallow'],withAccessory)
for (const w of weeks) Object.assign(laterals.logs[w+'-3-0'].snapshot,
  {n:'Lateral raise',testKey:'Lateral raise',slotId:'delts'})
for (const history of [fixture(['shallow','arms'],withAccessory),heavier,laterals,
    fixture(['arms'],['wall','deep','arms'])]) {
  const decision=run(history)
  assert.equal(decision.proposal?.variation.id,bottom.variationId,decision.reason)
  assert.equal(decision.proposal.slot.slotId,'deep')
}
assert.equal(run(laterals).proposal.jointReview.weeks[0].loads.shoulder.before,7.95)
for (const patch of [{joints:''},{discomfort:1},{resumed:true}]) {
  const unsafe=structuredClone(laterals)
  Object.assign(unsafe.logs['6-3-0'],patch)
  kept(run(unsafe))
}
laterals.learning.weeks={9:{jointCaps:{shoulder:7.8}}}
kept(run(laterals),/joint exposure/)
const invalid=structuredClone(heavier)
invalid.logs['6-3-0'].actualLoad=0
kept(run(invalid),/technique/)

// Next week's cap is checked separately from historical ledger caps.
for (const difference of [5e-10,2e-9]) {
  const near=structuredClone(wallPlan)
  near.learning.weeks={9:{jointCaps:{wrist:8.25-difference}}}
  if (difference<1e-9) assert.equal(run(near).status,'shadow')
  else kept(run(near),/joint exposure/)
}
// Exercise subtraction at the last representable fraction of a unit.
for (const difference of [Number.EPSILON*2,2e-9]) {
  const decision=run(wallPlan,{}, {...layer,outcomeLedger(x) {
    const periods=layer.outcomeLedger(x)
    periods[1].budgets[0].load.wrist=2.25-difference
    return periods
  }})
  if (difference<1e-9) assert.equal(decision.proposal.jointReview.weeks[0].loads.wrist.after,3)
  else kept(decision,/joint exposure/)
}
const both=fixture([],['wall','deep','arms'])
for (const options of [[bottom,cable],[cable,bottom]]) {
  const single=run(both,{options})
  assert.equal(single.proposal.variation.id,bottom.variationId)
  assert.equal(single.proposal.slot.slotId,'deep')
}
const pull=stageSlots('chin-up','weighted',{main:'primary',other:'secondary-strength'})
const pulls=fixture([],['wall','deep'])
for (const [key,log] of Object.entries(pulls.logs)) {
  const primary=key[2]==='0'
  log.snapshot={...log.snapshot,...(primary?pull.main:pull.other),n:'Weighted chin-up',
    testKey:'Weighted chin-up',grip:'rings',model:{key:'chin',kind:'pull',rate:2.5,bw:100}}
  log.modelValue=40
  log.actual='5,5,5'
}
const options=[option(pull.other,'chin-mid-pause')]
const weighted=run(pulls,{options})
assert.equal(weighted.status,'shadow',weighted.reason)
assert.equal(weighted.proposal.start.method,'total-system-load')
assert.ok(weighted.proposal.start.added<40)
kept(run(pulls,{options,safety:{...review.safety,returning:true}}))
pulls.learning.weeks={5:{returnToPull:true}}
kept(run(pulls,{options}))
const imminent=structuredClone(pulls)
imminent.learning.weeks={10:{returnToPull:true}}
kept(run(imminent,{options}),/Protected/)
const incomplete=fixture()
delete incomplete.learning.jointCaps.wrist
kept(run(incomplete),/joint exposure/)
kept(run(plan,{date:'2026-04-15'}))
kept(run(plan,{options:[{...bottom,slot:undefined}]}))
const variation=fixture()
for (const w of [5,6,7]) variation.logs[w+'-2-0'].snapshot.variationId='box-bottom-pause'
kept(run(variation))
const noisy=fixture()
noisy.logs['6-2-0'].firstRir='5'
kept(run(noisy))
const stale=fixture()
stale.logs['7-0-0'].workoutDate='2026-01-03'
kept(run(stale))
const progressingAcross=fixture()
for (const w of [5,6,7]) progressingAcross.logs[w+'-0-0'].actual='12,12,12'
kept(run(progressingAcross))
const tagged=run(plan,{stickingPoint:'bottom'})
assert.equal(tagged.proposal.supportingTag,'bottom')
assert.equal(tagged.proposal.variation,p.variation)
const fallback=run(plan,{bw:102})
assert.equal(fallback.proposal.start.status,'calibrate')
assert.equal(fallback.proposal.start.added,undefined)
assert.equal(fallback.proposal.uncertainty,2)
assert.deepEqual(run(plan),result)
console.log('Shadow review passed for productive work, divergence, one-slot trials, caps, protection and calibration.')
