// Run from the repository root. All measurements and sessions are fictional.
import assert from 'node:assert/strict'
import {api,fixture,levels,logweek,review} from './helpers/training.mjs'

const focus=['arms','shoulders']
const general={adaptive:false,push:'general',pull:'general',p:1,q:1,focus}
const wall={...general,push:'wall',p:2,block:12,shallow:12,deep:22}
const baseline=t=>({max:t.name==='Wall HSPU partials'?2:api.boxDay(t)==='volume'?8:5})
const plain={focus:[],arms:false,side:false,rings:false}
const reload=s=>JSON.parse(JSON.stringify(s))
const rows=days=>days.flatMap(d=>d.list)
const active=x=>x.s>0&&!x.replaced
const ids=x=>x.id||x.auxId
const keys=tests=>tests.map(t=>t.key).sort()
const work=days=>days.map(d=>d.list.filter(x=>x.key).map(x=>
 [x.n,x.key,api.dose(x),x.rir,x.rest,x.loadKg,x.model?.next,x.replaced,x.stage]))
const slots=days=>days.map(d=>d.list.filter(active).map(x=>[ids(x),x.n,x.slot,x.s,x.r,x.rir,x.loadKg]))
const sets=(days,slot)=>rows(days).reduce((n,x)=>n+(x.slot===slot?x.s:0),0)
const options=side=>[...levels.filter(l=>l.side===side),{id:'general',level:1},{id:'none',level:1}]
const specific=id=>id==='general'?'none':id

// Check every Classic level and partner on each available schedule.
// The old toggles are on in fixture(), even when the new priorities are active.
let count=0
for(const days of [2,3,4])for(const push of options('push'))for(const pull of options('pull')){
 const c={...general,days,push:push.id,p:push.level,pull:pull.id,q:pull.level}
 if(c.push==='none'&&c.pull==='none'||days===4&&[c.push,c.pull].includes('none'))continue
 const label=[days,c.push,c.p,c.pull,c.q].join(' ')
 const s=fixture(c)
 const control=fixture({...c,...plain,push:specific(c.push),pull:specific(c.pull)})
 const tested=keys(api.testsFor(control.c))
 assert.deepEqual(keys(api.testsFor(s.c)),tested,label)
 assert.deepEqual(keys(api.movements(s)),tested,label)
 const first=api.sessionWeek(s,1)
 assert.equal(first.length,days,label)
 assert.deepEqual(work(first),work(api.plan(control,1)),label)
 for(const [i,d] of first.entries()){
  assert(d.list.some(active),label+' empty day '+i)
  const isolation=new Set()
  for(const [j,x] of d.list.entries()){
   if(!active(x))continue
   if(x.key||x.adaptive||ids(x))assert.equal(ids(x),[1,i,j].join('-'),label)
   assert(parseInt(x.r)>0,label+' '+x.n)
   assert.doesNotMatch([x.n,x.note,x.basis,api.dose(x)].join(' '),/undefined|NaN/,label)
   if(x.adaptiveRole==='isolation'){
    assert(x.auxId&&x.slot&&!isolation.has(x.slot),label+' duplicate or untracked '+x.n)
    isolation.add(x.slot)
   }else assert.equal(isolation.size,0,label+' '+x.n+' after isolation')
  }
 }
 const list=rows(first).filter(active)
 for(const side of ['push','pull'])if(c[side]==='general'){
  assert(list.some(x=>x.auxId&&x.adaptiveRole==='general'&&api.recoveryGroup(x.n)===side),label)
 }
 assert(list.some(x=>x.adaptiveRole==='isolation'),label)
 count++
}
assert.equal(count,820)
console.log(count+' Classic combinations preserve specific tests and first-week strength doses')

for(const c of [general,wall,{...wall,pull:'chin',q:3}]){
 const legacyOff={...c,...plain,focus}
 assert.deepEqual(slots(api.plan(fixture(c),1)),slots(api.plan(fixture(legacyOff),1)))
}
const noFocus=rows(api.plan(fixture({...general,focus:[]}),1)).filter(active)
assert(noFocus.length&&noFocus.every(x=>x.auxId&&x.adaptiveRole!=='isolation'))
const priorities=['arms','shoulders','biceps','triceps','chest','back','lats','upperBack','sideDelts']
for(const [i,first] of priorities.entries())for(const other of [null,...priorities.slice(i+1)]){
 const focus=other?[first,other]:[first]
 if(!api.adaptiveValidFocus(focus))continue
 const exercises=adaptive=>rows(api.plan(fixture({...general,adaptive,focus}),1))
  .filter(active).map(x=>[x.n,x.s,x.r,x.rir]).sort()
 assert.deepEqual(exercises(false),exercises(true),focus.join(' + '))
}
const hspu=fixture(wall,baseline)
assert.deepEqual(api.testsFor(hspu.c).map(t=>[api.boxDay(t)||t.name,hspu.tests[1][t.key].max]),
 [['Wall HSPU partials',2],['volume',8],['strength',5]])
assert.deepEqual(rows(api.plan(hspu,1)).filter(x=>x.key).map(x=>api.dose(x)),['3 × 1','3 × 5','2 × 3'])

const stalled=card=>{
 if(card.x.adaptiveRole!=='isolation')return
 for(const r of card.rows){
  r.reps=['delts','rearDelts'].includes(card.x.slot)?16:11
  r.value=5
 }
 if(card.x.finalRir)card.rows.at(-1).rir=1
}
function runCycle(s,control){
 const tests=keys(api.testsFor(s.c))
 for(let w=1;w<=16;w++){
  const days=api.sessionWeek(s,w)
  const expected=[4,8,16].includes(w)?tests:[]
  assert.deepEqual(keys(days.flatMap(d=>d.benchmarks.map(b=>b.t))),expected,'W'+w)
  if(control)assert.deepEqual(work(days),work(api.sessionWeek(control,w)),'Classic W'+w)
  const logged=rows(days).filter(x=>active(x)&&ids(x))
  assert(logged.length,'No work in W'+w)
  s=reload(logweek(s,w,stalled))
  if(control)control=logweek(control,w)
  for(const x of logged){
   const a=s.logs[ids(x)]
   assert.equal(a?.snapshot.n,x.n,ids(x))
   assert.equal(a.sets.length,x.s,ids(x))
   assert.equal(a.joints,'ok')
  }
  assert.deepEqual(slots(api.sessionWeek(s,w)),slots(days),'Logged W'+w+' changed after reload')
  if(w%4)continue
  const result=review(s,w+1)
  assert.deepEqual(keys(api.movements(s,w)),tests)
  assert.deepEqual(Object.keys(result.reviews).sort(),tests)
  if(control){
   const other=review(control,w+1)
   for(const key of tests)assert.equal(result.reviews[key].action,other.reviews[key].action,'W'+w+' '+key)
   control=other.next
  }
  if(w===16)assert.deepEqual(result.archive.logs,s.logs)
  s=reload(result.next)
  assert(!s.c.adaptive)
  assert.deepEqual(s.c.focus,focus)
  assert.equal(api.activeStart(s),w===16?1:w+1)
  if(w===8){
   const before=api.plan(s,9)
   assert.equal(api.adaptiveMode(s,9),'maintain')
   assert.deepEqual(api.adaptiveOffers(s,9),[])
   assert(api.adaptiveSaveMode(s,9,'bulk','delts'))
   assert.equal(sets(api.plan(s,9),'delts'),sets(before,'delts')+2)
   assert.deepEqual(work(api.plan(s,9)),work(before))
  }
 }
 assert.deepEqual(s.logs,{})
 assert.deepEqual(keys(api.movements(s)),tests)
 const next=api.plan(s,1)
 assert(next.every(d=>d.list.some(active)))
 const carried=rows(next).filter(x=>x.adaptiveRole==='isolation')
 assert(carried.length&&carried.every(x=>x.loadKg===5))
 assert.equal(s.evidenceVersion,2)
 assert.equal(api.adaptiveMode(s,1),'bulk')
 assert.equal(api.adaptiveBonus(s,1),0)
}
runCycle(hspu,fixture({...wall,...plain,pull:'none'},baseline))
runCycle(fixture(general))
console.log('16-week wall + General pull and General-only cycles log, reload, review and restart in Classic')

// Two specific goals also use the new accessories when priorities are selected.
let dual=fixture({...wall,pull:'chin',q:3})
for(let w=1;w<=4;w++)dual=logweek(dual,w,stalled)
const ramp=api.plan(review(dual,5).next,5)
assert.deepEqual(['biceps','triceps','delts','rearDelts'].map(slot=>sets(ramp,slot)),[7,7,10,5])
assert(rows(ramp).filter(x=>x.adaptiveRole==='isolation').every(x=>x.finalRir==='0–1'))

// Four days alternate directions. Raise sets build only after recovered work.
// In Cut, the second consecutive loss trims sets while preserving the weight.
let four=fixture({...wall,days:4,raiseSets:6})
for(let w=1;w<=10;w++){
 const days=api.plan(four,w)
 for(const [i,d] of days.entries())for(const x of d.list.filter(active)){
  assert.equal(api.recoveryGroup(x.n),i%2?'pull':'push',x.n)
 }
 if(w%4)assert.equal(sets(days,'delts'),w<5?4:6)
 four=logweek(four,w,card=>{
  stalled(card)
  if(w>8&&card.x.slot==='delts')for(const r of card.rows)r.reps=16-(w-8)
 })
 if(w%4===0)four=review(four,w+1).next
 if(w===8)assert(api.adaptiveSaveMode(four,9,'cut'))
}
const reduced=rows(api.plan(reload(four),11)).filter(x=>x.slot==='delts')
assert.deepEqual(reduced.map(x=>[x.s,x.cutSets,x.loadKg]),[[2,1,5],[2,1,5]])
console.log('Three-day priority ramp, four-day split, Bulk and Cut, accessory load carry and bonus reset passed')

// Isolation uses the actual weight lifted. A missed morning check cannot earn a step.
const top=card=>{
 if(card.x.slot==='delts')for(const r of card.rows){r.reps=20;r.value=5}
}
let s=logweek(logweek(fixture(general),1,top),2,top)
const raise=()=>api.plan(s,3)[0].list.find(x=>x.slot==='delts')
assert.equal(raise().loadKg,6)
assert.equal(raise().r,'12–20')
const prev=s.logs[raise().auxId.replace(/^3-/,'2-')]
delete prev.joints
assert.equal(raise().loadKg,5)

// Unbenchmarked pulls still need safe equipment and recovery.
s=logweek(fixture({...general,stationKg:120}),1,card=>{
 if(card.x.n==='Strict pull-up')for(const r of card.rows)r.value=10
})
const next=()=>rows(api.plan(s,2))
const pull=()=>next().find(x=>x.n==='Strict pull-up')
assert.equal(pull().loadKg,10)
s.c.stationKg=95
assert.equal(pull().s,0)
assert.match(pull().note,/station limit/)
assert(api.equipmentIssue(s,'Strict pull-up',2,{value:10}))
assert(!api.equipmentIssue(s,'Strict pull-up',2,{value:0}))
s.c.stationKg=120
const pain=Object.values(s.logs).find(a=>a.snapshot.n==='Neutral-grip pulldown')
Object.assign(pain,{discomfort:'6',location:'Elbow',stopReason:'Pain'})
assert.equal(api.returnStatus(s,'pull').mode,'pause')
assert(next().filter(x=>api.recoveryGroup(x.n)==='pull').every(x=>!x.s))
assert(next().some(x=>x.n==='Handle push-up'&&x.s))
console.log('Accessory load progression, pending recovery, station limits and directional pauses passed')
