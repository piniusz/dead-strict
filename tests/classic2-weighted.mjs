import assert from 'node:assert/strict'
import {api,fixture,logweek,review} from './helpers/training.mjs'

const baseline={classic2:true,push:'none',pull:'chin',q:3,days:3,increment:1,focus:[]}
const lifts=(s,w)=>api.plan(s,w).flatMap(d=>d.list).filter(x=>x.key&&x.adaptiveRole!=='practice')
const heavy=(s,w)=>lifts(s,w).find(x=>x.adaptiveRole==='primary')
const reload=s=>JSON.parse(JSON.stringify(s))
function calibrate(s,w,c){
 const c2=api.calibrationOffer(s,{w,cards:[c]},c)
 assert(c2&&!c2.prompt)
 c.calibrated=c2
 for(const target of c2.targets)c.rows[target.number-1][c2.field]=target[c2.field]
 return c2
}
function firstSet(c,rir,short=0){
 c.rows[0].reps-=short
 c.rows[0].rir=String(rir)
 c.rows.slice(1).forEach(r=>r.done=false)
}
const finish=c=>c.rows.forEach(r=>r.done=true)

// Missing the first rep remains a miss. Doing *all* accepted back-offs
// cannot add a second, artificial miss, even when only reps can change.
for(const accept of [false,true]){
 let s=fixture({...baseline,push:'wall',p:2,pull:'none',shallow:12,vestStep:1},{'Box HSPU':8})
 const x=lifts(s,1).find(x=>x.boxDepth===12)
 s=logweek(s,1,c=>{
  if(c.id!==x.id)return
  firstSet(c,0,1)
  if(accept)assert.equal(calibrate(s,1,c).field,'reps')
  finish(c)
 })
 const a=reload(s).logs[x.id]
 assert.equal(a.complete,'no')
 assert.equal(api.verdict(a,s,x.id),'Repeat')
 assert.equal(lifts(s,2).find(y=>y.boxDepth===12).s,3)
}
for(const pull of ['chin','pullup','none']){
 let s=fixture({...baseline,pull,push:pull==='none'?'dip':'none',p:3})
 const name=heavy(s,1).n,initial=heavy(s,1).loadKg
 for(let w=1;w<=2;w++){
  s=logweek(s,w,c=>{if(c.x.adaptiveRole==='primary')c.rows.at(-1).reps--})
 }
 const recovery=heavy(s,3)
 assert.deepEqual([recovery.s,recovery.r,recovery.rir],[2,2,4])
 const ratio=(90+recovery.loadKg)/(90+initial)
 assert(ratio>=.89&&ratio<=.96)
 assert(!recovery.calibration)
 s=logweek(logweek(s,3),4)
 const next=review(s,5,'flat').next
 assert.equal(heavy(next,5).loadKg,initial)
 console.log('PASS',name,'single recovery cut and return',initial,recovery.loadKg,initial)
}
{
 let s=fixture({...baseline,push:'dip',p:3})
 for(let w=1;w<=4;w++)s=logweek(s,w)
 for(const max of [2,4]){
  const {next,reviews}=review(s,5,a=>{a.max=max;return true})
  assert(Object.values(reviews).every(r=>r.action==='Repeat'))
  for(const x of lifts(next,5)){
   assert(x.model.predicted>=x.r+x.rir)
   assert(x.loadKg>=0&&Number.isInteger(x.loadKg))
  }
 }
 console.log('PASS fresh contradictory weighted tests limit both roles')
}
for(const pull of ['chin','pullup','none']){
 let s=fixture({...baseline,pull,push:pull==='none'?'dip':'none',p:3})
 let trial
 for(let w=1;w<=14;w++){
  s.weighIns={...s.weighIns,[w]:90+(w%2?.2:-.1)}
  const x=heavy(s,w)
  if(x.calibration?.trial){trial={w,x};break}
  s=logweek(s,w)
  if(w%4===0)s=review(s,w+1,'gain').next
 }
 assert(trial,pull)
 const {w,x}=trial
 const before=lifts(s,w-1).find(r=>r.track===x.track)
 assert(x.loadKg>before.loadKg)
 assert(x.model.predicted>=x.r+x.rir)
 if(pull!=='none')assert(x.loadKg-before.loadKg>1)
 const safety=reload(s)
 if(pull==='none')safety.c.dipLimit=90
 else safety.c.stationKg=90
 assert(!heavy(safety,w).s)
 const held=logweek(s,w,c=>{
  if(c.id!==x.id)return
  firstSet(c,0)
  if(x.valuesBySet){
   assert.equal(x.progression.top,1)
   const offer=api.calibrationOffer(s,{w,cards:[c]},c)
   if(api.targetAt(x,1)===4){
    assert.equal(offer.field,'reps')
    assert.deepEqual(offer.targets.map(t=>t.reps),[3,3])
   }else assert.equal(offer,undefined,'Already capped back-offs should stay at three')
   assert.deepEqual(c.rows.slice(1).map(r=>r.value),[before.loadKg,before.loadKg])
  }else assert(calibrate(s,w,c).delta<0)
  finish(c)
 })
 const a=held.logs[x.id]
 assert.equal(api.verdict(a,held,x.id),'Hold')
 assert.equal(a.snapshot.loadKg,x.loadKg)
 const point=api.trainingPoints(held).find(p=>p.id===x.id)
 assert.equal(point.reason,'')
 assert.equal(point.capacity,x.r)
 assert.equal(point.value,x.loadKg)
 const pending=reload(held)
 delete pending.logs[x.id].morning
 assert(api.trainingPoints(pending).find(p=>p.id===x.id).reason)
 let next=reload(held),n=w+1
 if(n%4===0&&n!==12){
  next=review(logweek(next,n),n+1,'gain').next;n++
 }
 assert.equal(heavy(next,n).loadKg,before.loadKg)
 console.log('PASS',x.n,'first-set adjustment, verified observation and trial rollback',before.loadKg,x.loadKg,before.loadKg)
}
{
 const s=fixture({...baseline,pull:'general',push:'general',focus:['arms','shoulders']})
 const cards=api.trackItems(s,1,0)
 const c=cards.find(z=>z.x.adaptiveRole==='general')
 assert.equal(c.x.calibration.kind,'reps')
 c.rows[0].done=true
 firstSet(c,1)
 const offer=calibrate(s,1,c)
 assert.equal(offer.field,'reps')
 assert.equal(offer.delta,-1)
 assert.equal(c.rows[0].reps,c.rows[1].reps+1)
 console.log('PASS General rep-range calibration without assigning a strength model')
}
{
 let s=fixture({...baseline,push:'dip',p:3})
 for(let w=1;w<=6;w++){
  s=logweek(s,w)
  if(w===4)s=review(s,5,'gain').next
 }
 const primary=(state,w)=>lifts(state,w).filter(x=>x.adaptiveRole==='primary')
 const stage=(state,w)=>primary(state,w).map(x=>x.progression?.state)
 assert.deepEqual(stage(s,7),['Explore','Explore'],'One push and one pull can qualify independently')
 const originals=primary(s,7)
 for(const x of originals)assert.deepEqual(x.valuesBySet,[x.loadKg,x.progression.base,x.progression.base])
 const adjusted=logweek(s,7,c=>{
  if(c.x.progression?.state!=='Explore')return
  firstSet(c,2)
  assert.equal(api.calibrationOffer(s,{w:7,cards:[c]},c),undefined)
  firstSet(c,1)
  const offer=calibrate(s,7,c)
  assert.deepEqual(offer.targets.map(r=>[r.number,r.value,r.reps]),[[2,c.x.progression.base,3],[3,c.x.progression.base,3]])
  finish(c)
 })
 for(const x of originals){
  const a=reload(adjusted).logs[x.id]
  assert.deepEqual(a.snapshot.repsBySet,[3,4,4])
  assert.deepEqual(a.sets.map(r=>r.reps),[3,3,3])
  assert.equal(api.verdict(a,adjusted,x.id),'Hold')
 }
 const missedTop=logweek(s,7,c=>{
  if(c.x.progression?.state!=='Explore')return
  firstSet(c,0,1)
  calibrate(s,7,c)
  finish(c)
 })
 for(const x of originals){
  const a=reload(missedTop).logs[x.id]
  assert.equal(api.verdict(a,missedTop,x.id),'Hold')
  assert(api.classic2TrialMiss(a))
  a.sets.at(-1).reps--
  assert(!api.classic2TrialMiss(a))
 }
 const attempted=logweek(s,7,c=>{
  if(c.x.progression?.state==='Explore')c.rows[0].reps--
 })
 for(const x of originals){
  const a=attempted.logs[x.id]
  assert.equal(api.verdict(a,attempted,x.id),'Hold')
  const bad=structuredClone(a)
  bad.sets[1].reps--
  assert(!api.classic2TrialMiss(bad))
 }
 const next=review(logweek(attempted,8),9,'gain').next
 assert.deepEqual(primary(next,9).map(x=>x.loadKg),[25,30])
 s=review(logweek(logweek(s,7),8),9,'gain').next
 assert.deepEqual(stage(s,9),['Establish','Establish'])
 const interrupted=logweek(s,9,c=>{
  if(c.x.progression?.state!=='Establish')return
  firstSet(c,1)
  assert.equal(calibrate(s,9,c).field,'value')
  finish(c)
 })
 for(const x of primary(reload(interrupted),10)){
  assert.equal(x.status,'Hold')
  assert.equal(x.progression.top,2)
  assert.equal(x.progression.newTrial,false)
  assert.deepEqual(x.valuesBySet,interrupted.logs['9-'+x.track].snapshot.valuesBySet)
 }
 const unsafe=logweek(s,9,c=>{if(c.x.progression?.state==='Establish')c.f.form=true})
 assert(primary(unsafe,10).every(x=>x.light&&!x.progression))
 for(const x of primary(s,9)){
  const rows=x.valuesBySet
  assert.deepEqual(rows,[x.loadKg,x.loadKg,x.progression.base])
  const prior=s.logs['7-'+x.track]
  assert.equal(api.measuredSetsIssue(prior,true),'')
  assert.equal(api.measuredSetsIssue(prior,true,'exact'),'')
  const bad=structuredClone(prior)
  bad.sets[1].value--
  assert.match(api.measuredSetsIssue(bad,true),/Set 2|individual set/)
  assert.equal(api.verdict(bad,s,'7-'+x.track),'Hold')
 }
 s=logweek(s,9)
 assert.deepEqual(stage(s,10),['Consolidate','Consolidate'])
 for(let w=10;w<=14;w++){
  if(w>=13)assert(!lifts(s,w).some(x=>x.progression?.newTrial||x.calibration?.allowUp))
  s=logweek(s,w)
  if(w===12)s=review(s,13).next
 }
 console.log('PASS push and pull trials, protected Explore, exact back-offs, stage continuity, pre-taper freeze')
}
{
 let s=fixture({...baseline,push:'dip',p:3,increment:5})
 const seen=[]
 for(let w=1;w<=10;w++){
  for(const x of lifts(s,w).filter(x=>x.adaptiveRole==='primary'&&x.progression?.top===1)){
   assert((x.loadKg-x.progression.base)/x.model.rate>1)
   assert.deepEqual([0,1,2].map(j=>api.targetAt(x,j)),[3,3,3])
   seen.push(x.n)
  }
  s=logweek(s,w)
  if(w%4===0)s=review(s,w+1,'gain').next
 }
 assert.deepEqual(seen,['Weighted dip','Weighted chin-up'])
 console.log('PASS expensive heavy trials cap the back-offs at three reps')
}
for(const classic2 of [true,false]){
 const s=fixture({...baseline,push:'dip',p:3,classic2,adaptive:!classic2},(t,a)=>({...a,kg:0}))
 for(const w of [1,4])for(const x of lifts(s,w)){
  assert.equal(x.loadKg,0)
  assert.match(x.note,/^Bodyweight · /)
  assert.doesNotMatch(x.note,/\+0 kg|Bodyweight · Bodyweight/)
 }
}
