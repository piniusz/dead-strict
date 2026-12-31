// Fixed fictional maxes. Compare honest first-set estimates with a persistent
// two-rep overestimate, then a later accurate block at the same settings.
import assert from 'node:assert/strict'
import {api,fixture,logweek,review} from './helpers/training.mjs'
const cfg={classic2:true,days:3,kg:90,vestStep:1,increment:1,push:'wall',p:2,pull:'general',q:1,block:12,shallow:12,deep:22}
const baseline=t=>t.name==='Wall HSPU partials'?2:api.boxDay(t)==='volume'?8:5
const clone=s=>JSON.parse(JSON.stringify(s))
const lifts=(s,w)=>api.plan(s,w).flatMap(d=>d.list).filter(x=>x.key)
function train(s,w,extra){
 const tests=api.movements(s,w)
 return logweek(s,w,c=>{
  if(!c.x.key||c.x.light)return
  const reps=baseline(tests.find(t=>t.key===c.x.key))
  c.f.first=String(reps+extra-c.rows[0].reps)
 })
}
function biases(s,w){
 return lifts(s,w).map(x=>x.calibration.bias)
}
let s=fixture(cfg,baseline),beforeFirst,beforeSecond
for(let w=1;w<=16;w++){
 const all=lifts(s,w)
 assert(all.every(x=>!x.progression))
 if(!all[0].light){
  assert.deepEqual(all.map(x=>Math.abs(x.model.next)),[12,0,0])
  assert.equal(all[0].r,1)
  if(w>4){
   assert.deepEqual(biases(s,w),Array(3).fill(w<9?1:2))
   assert(all.every(x=>x.model.rirConfidence==='Low'&&!x.calibration.allowUp))
   assert.deepEqual(all.map(x=>x.model.rate),[1,2.5,2.5])
  }
 }
 s=train(s,w,2)
 if(w===4)beforeFirst=clone(s)
 if(w===8)beforeSecond=clone(s)
 if(w%4===0){
  const copy=clone(s.logs),r=review(s,w+1)
  if(w!==12)assert(Object.values(r.reviews).every(r=>r.action==='Repeat'&&/discount/.test(r.reason)))
  assert.deepEqual(clone(s.logs),copy)
  s=clone(r.next)
 }
}
assert.deepEqual(biases(s,1),[2,2,2])
console.log('PASS optimistic 4/10/7 vs flat 2/8/5, bias 1 then 2, no compound cut at rollover')
for(const mutate of [
 a=>{a.form='no'},a=>{a.slow='yes'},a=>{a.testRir=1},a=>{a.confirmed=false},
 a=>{a.setupValues={...a.setupValues,hands:'moved'}},a=>{a.date='2026-07-01'}
]){
 const state=clone(beforeFirst)
 const tested=review(state,5,mutate).next
 for(const t of api.movements(tested)){
  const a=tested.tests[5][t.key]
  if(a.setupValues.hands==='moved'&&!beforeFirst.tests[1][t.key].setupValues.hands)continue
  assert.equal(api.classic2Reliability(tested,t,5).bias,0,String(mutate))
 }
}
assert.deepEqual(biases(review(beforeFirst,5,'carry').next,5),[0,0,0])
const unanswered=clone(beforeFirst)
for(const entry of Object.values(unanswered.logs))delete entry.morning
assert.deepEqual(biases(review(unanswered,5).next,5),[0,0,0])
const correct=clone(beforeSecond)
for(const [id,a] of Object.entries(correct.logs)){
 if(parseInt(id)<5||!a.snapshot.testKey||a.easy)continue
 a.firstRir=a.sets[0].rir=String(+a.firstRir-2)
}
assert.deepEqual(biases(review(correct,9).next,9),[0,0,0])
console.log('PASS missing, submaximal, flagged, changed and stale evidence excluded, accurate retest clears correction')
{
 let clean=fixture(cfg,baseline)
 for(let w=1;w<=8;w++){
  clean=train(clean,w,0)
  if(w%4===0)clean=review(clean,w+1).next
 }
 assert.deepEqual(biases(clean,9),[0,0,0])
 assert(lifts(clean,9).every(x=>x.model.rirConfidence==='High'))
 assert.equal(lifts(clean,9)[0].r,1)
 console.log('PASS accurate flat retests confirm RIR confidence without automatic increases')
}
{
 let state=fixture({...cfg,vestMin:2.5},t=>api.boxDay(t)==='strength'?8:baseline(t))
 for(let w=1;w<=6;w++){
  state=logweek(state,w)
  if(w===4)state=review(state,5,'gain').next
 }
 assert.deepEqual(lifts(state,6)[2].valuesBySet,[2.5,0,0])
 for(const config of [{vestAdjust:false},{fixedVest:true},{vestLimit:2},{vestMin:3}]){
  const changed=clone(state)
  Object.assign(changed.c,config)
  const deep=lifts(changed,7)[2]
  assert.equal(deep.loadKg,0)
  assert(!deep.valuesBySet)
  assert.equal(api.dose(deep),'3 × 3','Restore the last full BW work, excluding the mixed 4/3/3 trial')
 }
 state=logweek(logweek(state,7),8)
 const weak=review(state,9,(a,t)=>{if(api.boxDay(t)==='strength')a.max=2}).next
 const deep=lifts(weak,9)[2]
 assert.equal(deep.loadKg,0)
 assert.equal(deep.r,1)
 assert(!deep.valuesBySet&&deep.model.predicted>=deep.r+deep.rir)
 console.log('PASS vest grid and mid-session restrictions rechecked on pending steps, weak retest removes unsupported vest')
}
{
 let state=fixture(cfg,t=>api.boxDay(t)==='strength'?8:baseline(t))
 for(let w=1;w<=8;w++){
  state=logweek(state,w,c=>{
   if([6,7].includes(w)&&c.x.boxDepth===22){
    assert(c.x.loadKg>0)
    c.f.first='5+'
   }
  })
  if(w%4===0)state=review(state,w+1).next
 }
 const deep=lifts(state,9)[2]
 assert(deep.rirConflict&&deep.rirBias>0)
 assert.equal(deep.loadKg,1,'Retest at bodyweight checks optimistic ratings even after adding a vest')
 console.log('PASS harder sets supply a conservative lower bound without extrapolating from easier work')
}
