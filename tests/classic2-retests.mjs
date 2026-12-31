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
  assert(Object.values(r.reviews).every(r=>r.action==='Repeat'&&/discount/.test(r.reason)))
  if(w===12){
   assert.deepEqual(r.tests,{})
   for(const rule of Object.values(r.reviews))assert.match(rule.reason,/2 RIR discount.*hold new trials/i)
  }
  assert.deepEqual(clone(s.logs),copy)
  s=clone(r.next)
 }
}
assert.deepEqual(biases(s,1),[2,2,2])
assert(Object.values(s.classic2Carry.reliability).every(x=>x.conflict&&x.checks===0))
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
const corrected=review(correct,9)
assert.deepEqual(biases(corrected.next,9),[0,0,0])
assert(Object.values(corrected.reviews).every(r=>r.action==='Advance'),'A resolved conflict does not count towards a plateau')
console.log('PASS missing, submaximal, flagged, changed and stale evidence excluded, accurate retest clears correction')
{
 // A deeper wall rep or a vested box set can match the benchmark estimate
 // without demonstrating that reserve was judged accurately at the test.
 const state=review(beforeFirst,5).next,tests=api.movements(state)
 for(const exact of [0,1,2]){
  let train=clone(state)
  for(let w=5;w<=8;w++)train=logweek(train,w,c=>{
   if(!c.x.key||c.x.light)return
   const max=baseline(tests.find(t=>t.key===c.x.key))
   c.f.first=String(max-c.rows[0].reps)
   if(w>4+exact)c.rows[0].value=c.depth?11:1
  })
  const checked=review(train,9).next
  for(const t of tests){
   for(const {a,n} of api.historyFor(train,t,5,8))assert.equal(api.evidenceIssue(train,t,a,n),'')
   const old=api.classic2Reliability(state,t,5),now=api.classic2Reliability(checked,t,9)
   assert(old.conflict&&old.checks===0)
   if(exact<2)assert.deepEqual(now,old,t.key+' · '+exact+' matching estimates')
   else assert.deepEqual(now,{bias:0,error:0,checks:1,conflict:false,rirConfidence:'Medium'})
  }
 }
 console.log('PASS only two exact readings can clear a conflict and earn a confidence check')
}
{
 let clean=fixture(cfg,baseline)
 for(let w=1;w<=16;w++){
  clean=train(clean,w,0)
  if(w%4!==0)continue
  const result=review(clean,w+1)
  if(w===4)assert(Object.values(result.reviews).every(r=>r.action==='Advance'))
  else assert(Object.values(result.reviews).every(r=>r.action==='Repeat'&&/plateau/i.test(r.reason)))
  if(w===8){
   const carried=clone(clean)
   for(const a of Object.values(carried.tests[5]))a.carried=true
   assert(Object.values(review(carried,9).reviews).every(r=>!/plateau/i.test(r.reason)))
   assert(Object.values(review(clean,9,'gain').reviews).every(r=>r.action==='Advance'))
   assert.deepEqual(biases(result.next,9),[0,0,0])
   assert(lifts(result.next,9).every(x=>x.model.rirConfidence==='High'))
   assert.equal(lifts(result.next,9)[0].r,1)
  }
  if(w<16)clean=result.next
 }
 const [wall,shallow,deep]=api.movements(clean)
 const closing=(reps,box)=>review(clean,17,(a,t)=>{a.max=t.key===wall.key?reps:box}).reviews
 const at=closing(8,10),below=closing(7,9)
 assert.match(at[wall.key].reason,/re-baselining wall depth/)
 assert.match(at[deep.key].reason,/re-baselining deep box/)
 assert.doesNotMatch(at[shallow.key].reason,/re-baselining/)
 assert(Object.values(below).every(r=>!/re-baselining/.test(r.reason)))
 console.log('PASS accurate flat tests earn confidence and plateau feedback, closing prompts respect test thresholds')
}
{
 let state=fixture(cfg,t=>t.name==='Wall HSPU partials'?5:baseline(t))
 const wall=api.movements(state)[0]
 for(let w=1;w<=16;w++){
  state=logweek(state,w,c=>{
   if(c.x.key===wall.key&&!c.x.light)c.f.first=c.f.last=String(c.x.progression?.state==='Explore'?c.x.rir+2:2)
  })
  if(w%4===0&&w<16)state=review(state,w+1).next
 }
 const last=state.logs['14-'+wall.tracks[0]].snapshot
 assert.equal(last.model.next,-10)
 assert(!last.valuesBySet)
 const kept=review(state,17,'carry')
 assert.equal(kept.reviews[wall.key].action,'Repeat')
 assert.match(kept.reviews[wall.key].reason,/re-baselining wall depth/)
 assert.equal(kept.next.tests[1][wall.key].depth,12)
 console.log('PASS 2 cm of earned wall progress prompts a new baseline even when keeping the closing test')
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
  assert.equal(api.dose(deep),'3 × 3','Restore the last full BW work, excluding the mixed-load trial')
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
    // Keep the simulated estimate at 9+ even when first-week loading
    // conservatively prescribes only three reps at the new weight.
    c.rows[0].reps=4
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
{
 // Two exact 8-rep estimates, then two heavier 7-rep estimates. The
 // pooled median of the latest three hides the exact-load overestimate.
 let state=fixture({...cfg,push:'none',pull:'chin',q:3,focus:[]},{'Weighted chin-up':7})
 const [t]=api.movements(state)
 for(const w of [1,2])state=logweek(state,w,c=>{
  if(!c.x.key||c.x.adaptiveRole==='practice')return
  for(const r of c.rows)r.value=w===1?30:31
  c.f.first=String((w===1?8:7)-c.rows[0].reps)
 })
 const rows=api.historyFor(state,t,1,4).filter(({a})=>a.snapshot.adaptiveRole!=='practice')
 assert.deepEqual(rows.map(({a,n})=>{
  assert.equal(api.evidenceIssue(state,t,a,n),'')
  return [a.sets[0].value,+a.sets[0].reps+parseInt(a.firstRir)]
 }),[[30,8],[30,8],[31,7],[31,7]])
 state.tests[5]={[t.key]:{...state.tests[1][t.key],date:'2026-09-04'}}
 const signal=api.classic2Reliability(state,t,5)
 assert.equal(signal.conflict,true)
 assert.equal(signal.error,1)
 assert.equal(signal.bias,.5)
 assert.equal(signal.checks,0)
 console.log('PASS harder sets cannot mask an exact-load RIR overestimate')
}
