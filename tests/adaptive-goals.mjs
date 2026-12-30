// Run from the repository root. All dates and workouts are fictional.
import assert from 'node:assert/strict'
import {api,fixture,logday,logweek,review,levels} from './helpers/training.mjs'

const options=side=>[...levels.filter(l=>l.side===side),{id:'general',level:1},{id:'none',level:1}]
const priority={adaptive:true,focus:['arms','shoulders'],raiseSets:6}
const wall={...priority,push:'wall',p:2,pull:'general'}
const weighted={adaptive:true,push:'general',pull:'pullup',q:3}
const units=x=>Array.from({length:x.s},(_,j)=>api.targetAt(x,j)).join('')
const count=d=>d.list.reduce((a,x)=>a+(x.replaced?0:x.s),0)+d.benchmarks.filter(b=>!b.reason).length
const prim=(s,w,i=0)=>api.plan(s,w)[i].list.find(x=>x.adaptiveRole==='primary')
const signature=days=>days.map(d=>d.list.map(x=>[x.n,x.key,x.adaptiveRole,x.slot]))
let combos=0
for(const push of options('push'))for(const pull of options('pull')){
 if(push.id==='none'&&pull.id==='none')continue
 const s=fixture({...priority,push:push.id,p:push.level,pull:pull.id,q:pull.level})
 const stages=[push,pull].filter(l=>!!l.side).length
 assert.equal(api.testsFor(s.c).length,stages)
 const layout=signature(api.plan(s,1))
 for(const w of [1,4,12,15,16]){
  const days=api.sessionWeek(s,w)
  assert.equal(days.length,3)
  assert.deepEqual(signature(days),layout)
  assert.equal(days.flatMap(d=>d.benchmarks).length,[4,16].includes(w)?stages:0)
  for(const [i,d] of days.entries()){
   if(w===1)assert(d.list.some(x=>x.s))
   for(const [j,x] of d.list.entries()){
    assert.equal(x.id||x.auxId,[w,i,j].join('-'))
    if(!x.s||x.replaced)continue
    assert(x.s>0&&parseInt(x.r)>0,JSON.stringify([push,pull,w,x.n,x.r]))
    assert.doesNotMatch([x.n,x.note,x.basis,api.dose(x)].join(' '),/undefined|NaN/)
   }
  }
 }
 combos++
}
assert.equal(combos,284)
assert(api.adaptiveValidFocus(['arms','shoulders']))
for(const bad of [['arms','biceps'],['back','lats'],['shoulders','sideDelts'],['arms','arms'],['invalid'],['chest','lats','triceps']])assert(!api.adaptiveValidFocus(bad))
console.log(combos+' level and direction combinations with stable slots, doses and tests')
const budgets={
 wall:[6,4,4,2],dip:[6,2,4,2],ninety:[4,2,4,2],planche:[4,2,4,2],hand:[6,4,4,2],
 pullup:[4,4,4,2],chin:[2,4,4,2],lever:[4,4,4,2],one:[0,4,4,2]
}
for(const {side,id,level} of levels){
 const s=fixture({...priority,push:'general',pull:'general',[side]:id,[side==='push'?'p':'q']:level})
 const list=api.plan(s,1).flatMap(d=>d.list)
 assert.deepEqual(['biceps','triceps','delts','rearDelts'].map(slot=>list.reduce((sum,x)=>sum+(x.slot===slot?x.s:0),0)),budgets[id],id)
}
const withLats=api.plan(fixture({...wall,focus:['lats','sideDelts']}),1)
assert.equal(withLats[2].list.find(x=>x.slot==='pulldown').s,4)
assert(!withLats[2].list.some(x=>x.n==='Ring row'))
assert(withLats[1].list.some(x=>x.n==='Ring row'))

function end(s,w,check=true){
 if(w%4)return s
 const result=review(s,w+1)
 if(check)for(const rule of Object.values(result.reviews))assert.equal(rule.action,'Advance',w+' '+rule.reason)
 return result.next
}
function through(s,until){
 for(let w=1;w<=until;w++)s=end(logweek(s,w),w)
 return s
}
const triples=['222','322','332','22','333','333','222','22','322','332','333','333','222','322','22','22']
const box=['666','766','776','','776','776','776','','777','877','887','887','887','888','55','']
let s=fixture(wall),trial
for(let w=1;w<=16;w++){
 const days=api.sessionWeek(s,w),test=[4,8,16].includes(w)
 const [m,b,f]=days.map(d=>d.list[0])
 assert.equal(units(m),triples[w-1])
 assert.equal(-m.model.next,test||w<7?12:w<13?11:10)
 assert.equal(units(b),box[w-1])
 assert.deepEqual(days.map(count),test?[6,6,5]:w<4?[12,10,12]:w===15?[9,5,9]:[13,10,13])
 if(test)assert(f.replaced)
 else{assert.equal(-f.model.next,12);assert.equal(units(f),w===15?'11':'22')}
 if(w===7)trial=s
 s=end(logweek(s,w),w)
}
console.log('16-week HSPU, general pull and arm/shoulder cycle matched all 48 session volumes and both height trials')
const miss=card=>{if(card.x.adaptiveRole==='primary')card.rows[0].reps--}
s=logweek(trial,7,miss)
s=end(logweek(s,8),8,false)
assert.equal(-prim(s,9).model.next,12)
assert.equal(-prim(logweek(s,9),10).model.next,12)
s=through(fixture({...wall,pull:'pullup',q:3}),6)
for(const current of [s,JSON.parse(JSON.stringify(logday(s,7,0)))]){
 assert.equal(-prim(current,7).model.next,11)
 assert.equal(prim(current,7,2).loadKg,30)
 assert.equal(units(prim(current,7,2)),'444')
}
s=end(logweek(logweek(s,7),8),8)
assert.equal(prim(s,9,2).loadKg,32.5)
assert.equal(api.sessionWeek(s,8)[1].benchmarks[0].t.name,'Weighted pull-up')
assert.equal(api.sessionWeek(s,8)[2].benchmarks[0].t.name,'Wall HSPU partials')
console.log('A failed depth trial reverts. Simultaneous pull and wall trials stagger across reload and review.')

for(const c of [weighted,{...weighted,pull:'chin'},{...weighted,pull:'general',push:'dip',p:3}]){
 s=fixture(c)
 const kg=prim(s,1).loadKg
 for(let w=1;w<=16;w++){
  const m=prim(s,w)
  if(![4,8,15,16].includes(w)){
   assert.equal(m.loadKg,kg+(w<7?0:w<13?2.5:5))
   assert.equal(units(m),triples[w-1].replace(/[23]/g,n=>String(+n+1)))
  }
  if(w===15)assert.equal(units(m),'33')
  if(w===6)assert.equal(api.plan(s,w)[2].list[0].loadKg,kg-7.5)
  s=end(logweek(s,w),w)
 }
}
s=through(fixture({...weighted,stationKg:120}),6)
assert.equal(prim(s,7).loadKg,30)
const lighter=card=>{if(card.x.adaptiveRole==='primary')card.rows[0].value-=2.5}
s=logweek(fixture(weighted),1,lighter)
assert.equal(units(prim(s,2)),'333')
assert.equal(prim(s,2).loadKg,30)
s=logweek(logweek(fixture(weighted),1,miss),2,miss)
assert.equal(units(prim(s,3)),'22')
assert.equal(prim(s,3).loadKg,20) // 120 kg total × 0.925, rounded to the closest 2.5 kg
s=logweek(fixture(wall),1,card=>{if(card.x.main)card.f.last='1'})
assert.equal(units(prim(s,2)),'222')
assert.equal(units(prim(fixture(wall),2)),'222')
console.log('16-week weighted pull, chin and dip cycles, load caps, missed work, low reserve and missing visits passed')

const general={adaptive:true,push:'general',pull:'general',focus:['arms','shoulders']}
s=fixture(general)
const top=card=>{if(card.x.slot==='delts')for(const row of card.rows){row.reps=20;row.value=5}}
s=logweek(logweek(s,1,top),2,top)
const raises=api.plan(s,3)[0].list.find(x=>x.slot==='delts')
assert.equal(raises.loadKg,6)
assert.equal(raises.r,'12–20')
s=through(fixture(general),8)
const misses=card=>{if(['Strict pull-up','Handle push-up'].includes(card.x.n))card.rows[0].reps--}
s=logweek(s,9,misses)
assert(!api.adaptiveRecovery(s,12))
s=logweek(s,10,misses)
assert(api.adaptiveRecovery(s,12))
assert(api.plan(s,12).every(d=>d.list.every(x=>!x.s||x.light)))
assert(!api.sessionWeek(s,12).some(d=>d.benchmarks.length))
console.log('General double progression and conditional week 12 recovery passed')


// A rep or form reduction on a general lift cannot excuse a later pause
// in the same direction, even when the problem was on a different lift.
s=logweek(fixture(general),1)
s.logs['1-0-0'].form='no'
const pain=Object.values(s.logs).find(a=>a.snapshot.n==='Neutral-grip pulldown')
Object.assign(pain,{discomfort:'6',location:'Elbow',stopReason:'Pain'})
assert.equal(api.returnStatus(s,'pull').mode,'pause')
const next=api.plan(s,2).flatMap(d=>d.list)
assert(next.filter(x=>api.recoveryGroup(x.n)==='pull').every(x=>!x.s))
assert(next.some(x=>x.n==='Handle push-up'&&x.s))
console.log('General pulling pauses take priority over planned load or set reductions')

for(const [pull,q,exercise] of [['general',1,'Strict pull-up'],['one',2,'Two-arm pull-up']]){
 let s=fixture({...general,pull,q,stationKg:120})
 s=logweek(s,1,c=>{if(c.x.n===exercise)for(const r of c.rows)r.value=10})
 const next=()=>api.plan(s,2).flatMap(d=>d.list).find(x=>x.n===exercise)
 assert.equal(next().loadKg,10)
 s.c.stationKg=95
 assert.equal(next().s,0)
 assert.match(next().note,/station limit/)
 assert(api.equipmentIssue(s,exercise,2,{value:10}))
 assert(!api.equipmentIssue(s,exercise,2,{value:0}))
 assert.equal(+Object.values(s.logs).find(a=>a.snapshot.n===exercise).actualLoad,10)
}
for(const [push,p] of [['hand',3],['ninety',3],['planche',3]]){
 let s=fixture({adaptive:true,push,p,pull:'none'})
 s.carryPauses={push:true}
 const held=prim(s,1)
 assert(held.paused)
 s.logs[held.id]=api.feedbackRecord(held,{workoutDate:'2026-08-10',morning:{date:'2026-08-11',response:'ok'},actual:'1',complete:'yes',form:'yes',slow:'no',joints:'ok'})
 const next=prim(s,2)
 assert(next.returning)
 assert(!next.adaptiveSkill&&!next.skillAttempts)
 assert.equal(units(next),'1')
 s=logday(s,2,0)
 const path=api.returnStatus(s,'push')
 assert.equal(path.days,2)
 s.releases={push:{after:path.latest,event:path.event,token:path.token}}
 assert.equal(api.returnStatus(s,'push').mode,'')
 const first=prim(s,3)
 assert(first.reentry&&!first.adaptiveSkill&&!first.skillAttempts)
}
console.log('Retained loads respect current station limits. Assisted returns use a single supported effort for each skill.')

const baseline=fixture(wall)
for(let w=1;w<=16;w++){
 const [m,b]=api.sessionWeek(baseline,w,true).map(d=>d.list[0])
 assert.equal(units(b),box[w-1],'box projection week '+w)
 assert.equal(-m.model.next,[4,8,16].includes(w)||w<7?12:w<13?11:10)
}
const reduceRaises=card=>{if(card.x.adaptiveRole==='primary')card.f.slow=true}
s=through(fixture(wall),4)
for(const w of [5,6])s=logweek(s,w,reduceRaises)
assert.deepEqual(api.plan(s,7).flatMap(d=>d.list.filter(x=>x.slot==='delts').map(x=>x.s)),[2,2])
console.log('HSPU preview and raise reduction after repeated setbacks passed')
if(process.argv.includes('--all-cycles')){
 for(const {side,id,level} of levels){
  const c={adaptive:true,push:'general',pull:'general',[side]:id,[side==='push'?'p':'q']:level}
  const out=through(fixture(c),16)
  assert.equal(out.week,1)
  assert(out.c.adaptive)
 }
 console.log(levels.length+' stage-specific 16-week cycles passed all four reviews and rolled over')
}
