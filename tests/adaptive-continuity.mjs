// Run from the repository root. Three 16-week cycles with contiguous dates,
// a fixed 12 cm reference, and no new max claimed at any of the nine tests.
import assert from 'node:assert/strict'
import {api,dates,fixture,logweek,review} from './helpers/training.mjs'
const config={adaptive:true,push:'wall',p:2,pull:'chin',q:3,kg:90,days:3,focus:['arms','shoulders']}
const list=(s,w)=>api.plan(s,w).flatMap(d=>d.list)
const box=(s,w)=>list(s,w).find(x=>x.adaptiveRole==='box')
const clean=card=>{
 if(card.x.finalRir){
  card.f.last='1'
  card.rows.at(-1).rir=1
 }
}
const budgets=[[4,4,4,2],[5,5,6,3],[6,6,8,4],[7,7,10,5]]
const slots=['biceps','triceps','delts','rearDelts']
const total=xs=>slots.map(k=>xs.reduce((n,x)=>n+(x.slot===k?x.s:0),0))
const restored=s=>JSON.parse(JSON.stringify(s))
let beforeDecline,beforeRollover
for(const vestLimit of [15,0]){
 let s=fixture({...config,vestLimit},()=>({date:dates(-32,0)})),cutoff='',beforeTrial
 for(let cycle=1;cycle<=3;cycle++){
  const offset=(cycle-3)*16
  assert.equal(s.c.block,12)
  assert.equal(s.evidenceVersion,2)
  assert.equal(Object.keys(s.logs).length,0)
  for(let w=1;w<=16;w++){
   const what='cycle '+cycle+' w'+w
   const days=api.sessionWeek(s,w),xs=days.flatMap(d=>d.list)
   const [wall,volume,practice,b,heavy]=xs.filter(x=>x.key||x.adaptiveRole==='box')
   const test=[4,8,16].includes(w)
   const baseline=Object.values(s.tests[1]).find(t=>t.depth!=null)
   assert.equal(baseline.depth,12)
   if(w===1){
    assert.equal(-wall.model.next,12-(cycle-1)*2)
    assert.equal(heavy.loadKg,30+(cycle-1)*5)
    assert.equal(volume.loadKg,20+(cycle-1)*5)
    assert.equal(b.loadKg,vestLimit?(cycle-1)*2.5:0)
    assert.equal(b.boxStep,vestLimit?0:cycle-1)
   }
   if(test){
    assert.equal(-wall.model.next,12)
    assert.equal(days[1].benchmarks[0].t.name,'Weighted chin-up')
    assert.equal(days[2].benchmarks[0].a.depth,12)
    assert(days.every(d=>d.benchmarks.every(b=>!b.reason)))
    assert.equal(b.loadKg,0)
    assert.equal(b.boxStep,0)
    assert.equal(xs.filter(x=>x.finalRir).length,0)
   }else{
    assert.equal(-practice.model.next,12)
    assert.equal(-wall.model.next,12-(cycle-1)*2-(w>=7?1:0)-(w>=13?1:0),what)
    if(w!==15){
     assert.deepEqual(total(xs),budgets[Math.min(w-1,3)],what)
     assert.equal(xs.filter(x=>x.finalRir==='0–1').length,7)
     assert.equal(b.s,2)
     assert.equal(b.reference.boxDepth,11)
     const step=cycle-1+Number(w>=(cycle===1?12:11))
     assert.equal(b.loadKg,vestLimit?step*2.5:0)
     assert.equal(b.boxStep,vestLimit?0:step)
     if(cycle>1&&w===1)assert.deepEqual(b.repsBySet,[7,6])
     if(w===5)assert.deepEqual(days.map(d=>d.list.reduce((sum,x)=>sum+x.s,0)),[14,15,15])
    }
    if(w===14){
     assert.equal(heavy.loadKg,30+5*cycle)
     assert.equal(volume.loadKg,20+5*cycle)
     console.log(what,'wall',-wall.model.next,'cm · box',b.loadKg,'kg',b.boxStep,'s pause · heavy chin',heavy.loadKg,'kg')
    }
   }
   if(w===12&&cycle===1)beforeTrial=structuredClone(s)
   assert(dates(w+offset,0)>cutoff)
   cutoff=dates(w+offset,2)
   s=logweek(s,w,clean,offset)
   if(vestLimit&&cycle===1&&w===9)beforeDecline=restored(s)
   if(vestLimit&&cycle===1&&w===16)beforeRollover=restored(s)
   if(w%4===0){
    const original=JSON.stringify(s.logs)
    const result=review(s,w+1,'flat',offset)
    for(const rule of Object.values(result.reviews))assert.equal(rule.action,'Advance',what+' '+rule.reason)
    if(w===16){
     assert.equal(JSON.stringify(result.archive.logs),original)
     assert.equal(result.next.adaptiveCarry.wall.depth,12-2*cycle)
    }
    s=restored(result.next)
   }
  }
 }
 const first=box(beforeTrial,12)
 const pending=structuredClone(beforeTrial)
 const previous=pending.logs['11-'+first.auxId.split('-').slice(1).join('-')]
 delete previous.morning
 assert.equal(box(pending,12).loadKg,0)
 assert.equal(box(pending,12).boxStep,0)
 const changed=structuredClone(beforeTrial)
 changed.boxSetup='new foot position'
 assert.equal(box(changed,12).loadKg,0)
 assert.equal(box(changed,12).boxStep,0)
 const short=logweek(beforeTrial,12,c=>{if(c.x.adaptiveRole==='box')c.rows[1].reps--},-32)
 const retry=box(review(short,13,'flat',-32).next,13)
 assert.equal(retry.loadKg,0)
 assert.equal(retry.boxStep,0)
 if(vestLimit){
  s.c.vestLimit=2.5
  assert.equal(box(s,1).s,0)
 }
}
console.log('Two consecutive 48-week replays with and without a vest passed. References, recovery, caps, saved history and failed box trials checked.')

// The same one-rep wall result must save from the workout tracker too.
{
 const card=api.trackItems(beforeRollover,16,2).find(c=>c.b?.t.name==='Wall HSPU partials')
 assert(card)
 Object.assign(card.rows[0],{done:true,reps:1})
 const saved=api.trackResult(beforeRollover,{w:16,i:2,date:dates(16-32,2),cards:[card]})
 assert.equal(saved.benchmarks[card.id].max,1)
 assert.equal(saved.benchmarks[card.id].depth,12)
 assert(!beforeRollover.benchmarks[card.id])
}

// Replay the first rollover using the same logged work and the actual
// review transaction. A weaker result only limits the affected movement.
{
 const offset=-32
 const restart=(variant='flat',gap=0)=>restored(review(beforeRollover,17,variant,offset+gap).next)
 const targets=s=>{
  const [wall,volume,,heavy]=list(s,1).filter(x=>x.key)
  return [-wall.model.next,wall.r,heavy.loadKg,volume.loadKg]
 }
 const next=restart()
 assert.deepEqual(targets(next),[10,2,35,25])
 assert.deepEqual(targets({...next,weighIns:{1:90.1}}),[10,2,35,25],'Sub-step mass changes alone should not erase a proven load')
 const delayed=restored(next)
 delayed.adaptiveCarry.started='2026-11-19' // Five weeks before the fixture clock
 assert.deepEqual(targets(delayed),[12,2,30,20],'Unopened slots expire even without a new weigh-in')
 const weakWall=restart((a,t)=>{if(!t.weighted)a.max=1})
 assert.deepEqual(targets(weakWall),[12,1,35,25],'One wall rep supports singles at the reference height')
 for(const [max,heavy,volume] of [[5,27.5,17.5],[2,17.5,7.5]]){
  const weakChin=restart((a,t)=>{if(t.weighted)a.max=max})
  assert.deepEqual(targets(weakChin),[10,2,heavy,volume],'Training must reflect +30 × '+max)
  const test=api.sessionWeek(weakChin,4)[1].benchmarks[0]
  assert.equal(test.a.max,max)
  assert.equal(test.testKg,max<4?27.5:30)
 }
 // The week-9 test may already be lower, making a weak final retest
 // look unchanged if the original cycle benchmark is ignored.
 const declining=restored(beforeRollover)
 const key=Object.keys(declining.tests[9]).find(k=>k.includes('Weighted chin-up'))
 declining.tests[9][key].max=5
 assert.deepEqual(targets(review(declining,17,'flat',offset).next),[10,2,27.5,17.5])
 // Six reps at +30 kg and 85 kg bodyweight move 115 kg, down from 120.
 const lighter=restored(beforeRollover)
 lighter.c.kg=85
 const at85=review(lighter,17,(a,t)=>{if(t.weighted)a.setupValues={...a.setupValues,bw:85}},offset).next
 assert.deepEqual(targets(at85).slice(2),[30,20],'Compare total mass including bodyweight at the retest')
 assert.deepEqual(targets({...next,weighIns:{1:98}}).slice(2),[22.5,12.5],'Recalculate both unlogged loads at 98 kg')
 // A break can precede the retests or happen between testing and training.
 assert.deepEqual(targets(restart('flat',5)),[12,2,30,20],'Five weeks away before the tests')
 const weighAfter=weeks=>({...next,weighIns:{1:90},weighDates:{1:dates(offset+16+weeks,2)}})
 assert.deepEqual(targets(weighAfter(1)),[10,2,35,25])
 assert.deepEqual(targets(weighAfter(5)),[12,2,30,20],'Five weeks away after the tests')
}
console.log('Weaker wall and chin retests, changed weight and five-week breaks override old working targets')

// Two failed visits after establishing 11 cm must invalidate that depth
// both during the current block and on rollover, even with a flat retest.
{
 let s=beforeDecline
 const depth=w=>-list(s,w)[0].model.next
 assert.equal(depth(7),11)
 assert.equal(depth(9),11)
 for(let w=10;w<=16;w++){
  if(w<=14)assert.equal(depth(w),w<=11?11:12,'Wall target W'+w)
  s=logweek(s,w,card=>{
   clean(card)
   if(card.x.adaptiveRole==='primary'&&card.x.model?.kind==='depth'&&card.x.model.next===-11){
    for(const row of card.rows)row.reps--
   }
  },-32)
  if(w%4===0)s=restored(review(s,w+1,'flat',-32).next)
 }
 assert.equal(depth(1),12,'Do not resurrect a failed depth in the next cycle')
}
console.log('Two misses on an established wall target step back one centimeter and survive rollover')

// The actual review case combines these goals. Isolate a single hard miss
// and follow it beyond the next review, independent of the volume slot.
for(const miss of [2,5,9]){
 let s=fixture(config),missed
 const next=miss===2?5:miss+2
 for(let w=1;w<=14;w++){
  const x=api.plan(s,w)[2].list[0]
  if(w===miss)missed=x.loadKg
  if(w===miss+1)assert(x.light&&x.loadKg<missed)
  if(w===next)assert.deepEqual([x.s,x.r,x.loadKg],[3,3,missed])
  if(w===14)assert(x.loadKg>=missed)
  s=logweek(s,w,c=>{
   if(w===miss&&c.x.n==='Weighted chin-up'&&c.x.adaptiveRole==='primary'){
    c.rows[0].rir=0
    for(const row of c.rows.slice(1))row.reps-=2
   }
  })
  if(w%4===0)s=review(s,w+1).next
 }
}
console.log('90 kg wall/chin athlete, one isolated hard miss in weeks 2, 5 or 9 followed through week 14')

// A manually lighter visit uses the reference height and an easier load
// for that day only. It also must not earn an increase the following week.
{
 let s=fixture(config)
 s.adaptiveCarry={
  wall:{reference:12,depth:10},
  weighted:{'2-0':{n:'Weighted chin-up',kg:35}},
  box:{boxDepth:11,boxSetup:'',loadKg:5,boxStep:0}
 }
 s=logweek(s,1,clean)
 s.readiness={'2-0':'light','2-1':'light','2-2':'light'}
 const measure=w=>{
  const days=api.plan(s,w)
  return [-days[0].list[0].model.next,box(s,w).loadKg,days[2].list[0].loadKg]
 }
 assert.deepEqual(measure(1),[10,5,35])
 assert.deepEqual(measure(2),[12,0,22.5])
 s=logweek(s,2,clean)
 assert.deepEqual(measure(3),[10,5,35])
 assert.equal(api.plan(s,3)[0].list[0].r,2)
}
console.log('Wall, box and heavy chin keep their working standard after a manual light week')

// A pair of actual eights can earn the next step before the suggested
// rep ladder catches up. The last two regular visits can straddle rollover.
{
 const eights=c=>{
  if(c.x.adaptiveRole==='box')for(const row of c.rows)row.reps=8
 }
 let s=fixture(config)
 s=logweek(logweek(s,1,eights),2,eights)
 assert.deepEqual([box(s,3).loadKg,box(s,3).r],[2.5,6])
 s=fixture(config)
 for(let w=1;w<=16;w++){
  s=logweek(s,w,w===13||w===14?eights:undefined)
  if(w%4===0)s=review(s,w+1).next
 }
 assert.equal(s.adaptiveCarry.box.loadKg,2.5)
 assert(s.adaptiveCarry.box.earned)
 assert.deepEqual([box(s,1).loadKg,box(s,1).r],[5,6])
}
console.log('Actual eights earn a single box step, including an increase due across a taper and retest')

// In the general pulling layout the box movement has three sets.
// It first reaches 3×8 at W14 and previously restarted before earning a step.
{
 let s=fixture({...config,pull:'general'},()=>({date:dates(-32,0)}))
 for(let cycle=1;cycle<=3;cycle++){
  const shift=(cycle-3)*16
  if(cycle===2)assert.equal(box(s,1).r,8)
  for(let w=1;w<=16;w++){
   if(w===14)assert.equal(box(s,w).loadKg,2.5*(cycle-1))
   s=logweek(s,w,undefined,shift)
   if(w%4===0)s=review(s,w+1,'flat',shift).next
  }
 }
}
console.log('Three-set box work also progressed through three consecutive cycles')

// A mixed 48-week run. Follow a form break across rollover, miss a
// previously earned height twice, retest both goals lower and rebuild.
{
 let s=fixture(config,()=>({date:dates(-32,0)}))
 for(let cycle=1;cycle<=3;cycle++){
  const shift=(cycle-3)*16
  for(let w=1;w<=16;w++){
   const [wall,volume,,chin]=list(s,w).filter(x=>x.key)
   const values=[-wall.model.next,wall.r,chin.loadKg,volume.loadKg]
   if(cycle===1&&w===6)assert.equal(chin.loadKg,0)
   if(cycle===1&&w===7)assert.equal(chin.loadKg,27.5)
   if(cycle===2&&w===1)assert.deepEqual(values,[10,2,30,25])
   if(cycle===2&&w===12)assert.equal(wall.model.next,-10)
   if(cycle===3&&w===1)assert.deepEqual(values,[12,1,17.5,7.5])
   if(cycle===3&&w===14)assert.deepEqual(values,[11,3,22.5,12.5])
   s=logweek(s,w,c=>{
    clean(c)
    if(cycle===1&&w===5&&c.id===chin.id)c.f.form=true
    if(cycle===2&&[10,11].includes(w)&&c.id===wall.id)for(const r of c.rows)r.reps--
   },shift)
   if(w%4===0){
    const variant=(a,t)=>{
     if(cycle===2&&w===16)a.max=t.weighted?2:1
     if(cycle===3&&t.weighted)Object.assign(a,{kg:27.5,max:6})
     if(cycle===3&&!t.weighted)a.max=4
    }
    const result=review(s,w+1,variant,shift)
    if(w===16)assert(Object.values(result.reviews).every(r=>r.action===(cycle===2?'Repeat':'Advance')))
    s=restored(result.next)
   }
  }
 }
}
console.log('Three cycles with a form break, repeated depth misses, weaker retests and a clean rebuild passed')
