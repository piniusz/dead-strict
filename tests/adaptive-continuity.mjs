// Run from the repository root. Three 16-week cycles with contiguous dates,
// a fixed 12 cm reference, and no new max claimed at any of the nine tests.
import assert from 'node:assert/strict'
import {api,dates,fixture,logday,logweek,review} from './helpers/training.mjs'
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
// Report discomfort on a completed visit without stopping, then confirm
// the morning check and reopen the saved workout.
function reportedVisit(s,w,i,offset=0,j=0){
 const date=dates(w+offset,i),x=api.plan(s,w)[i].list[j],id=x.id||x.auxId
 const logged=logday(s,w,i,null,{date,edit:clean,check:false})
 const a=logged.logs[id]
 assert(a,'Expected a saved visit for '+x.n)
 logged.logs[id]=api.feedbackRecord(x,{...a,location:'Elbow',discomfort:'2'},a)
 return restored(api.morningResult(logged,date))
}
const targets=s=>{
 const [wall,volume,,heavy]=list(s,1).filter(x=>x.key)
 return [-wall.model.next,wall.r,heavy.loadKg,volume.loadKg]
}
// After 21 days unopened, the formula can lower a working load. Improved
// tests must not raise a volume slot just because its carry has expired.
for(const classic2 of [false,true]){
 let s=fixture({...config,adaptive:!classic2,classic2,push:'dip',p:3,increment:1})
 for(let w=1;w<=16;w++){
  s=logweek(s,w)
  if(w%4===0&&w<16)s=review(s,w+1,'gain').next
 }
 for(const a of Object.values(s.logs))a.loggedAt='2026-12-24T11:00:00Z'
 const next=review(s,17,'carry').next
 const open=(days,bw=90)=>{
  const plan=restored(next),carry=classic2?plan.classic2Carry:plan.adaptiveCarry
  carry.started=new Date(Date.parse(carry.started)-days*86400000).toISOString().slice(0,10)
  plan.weighIns={1:bw}
  return plan
 }
 const weighted=(state,w=1)=>list(state,w).filter(x=>x.key&&['primary','volume'].includes(x.adaptiveRole))
 const isolation=state=>list(state,1).filter(x=>x.adaptiveRole==='isolation')
 const loads=(state,sets=3)=>{
  const work=weighted(state)
  assert.equal(work.length,4)
  for(const x of work){
   assert.deepEqual([x.s,x.r],[sets,x.adaptiveRole==='primary'?3:6])
   if(sets===2)assert.equal(x.rir,3)
  }
  return ['primary','volume'].flatMap(role=>['Weighted chin-up','Weighted dip'].map(n=>
   work.find(x=>x.adaptiveRole===role&&x.n===n).loadKg))
 }
 const earned=classic2?[33,28,22,14]:[32,27,21,17]
 assert.deepEqual(loads(next),earned)
 assert(isolation(next).length)
 for(const days of [19,20]){
  assert.deepEqual(loads(open(days)),earned)
  assert(isolation(open(days)).every(x=>x.loadKg>0))
 }
 for(const days of [21,22]){
  assert.deepEqual(loads(open(days),2),[30,25,...earned.slice(2)])
  assert.deepEqual(loads(open(days,92),2).slice(2),earned.slice(2).map(kg=>kg-2))
  assert.deepEqual(loads(open(days,88),2).slice(2),earned.slice(2))
  assert(isolation(open(days)).every(x=>!x.loadKg&&x.note.includes('Set weight')))
 }
 const dated=open(0)
 dated.weighDates={1:dates(20,0)}
 assert.deepEqual(loads(dated,2),[30,25,...earned.slice(2)])
 assert(isolation(dated).every(x=>!x.loadKg))
 const back=restored(logweek(open(21),1))
 assert(weighted(back).every(x=>x.s===2&&x.rir===3))
 assert(weighted(back,2).every(x=>x.s===3))
 assert(list(back,2).filter(x=>x.adaptiveRole==='isolation').every(x=>x.loadKg===5))
 const limited=open(22)
 limited.c.stationKg=limited.c.dipLimit=100
 assert(weighted(limited).every(x=>!x.s))
 const unweighted=fixture({...s.c,focus:[]},()=>({kg:0}))
 for(const w of [1,4,15])for(const x of weighted(unweighted,w)){
  assert.equal(x.loadKg,0)
  assert.match(x.note,/^Bodyweight · /)
  assert.doesNotMatch(x.note,/\+0 kg|Bodyweight · Bodyweight/)
 }
}
console.log('Expired carries cap first-week load and sets, expire isolation weights, then resume full work in Adaptive and Classic 2.0')
const beforeFinalWork=[]
let afterDepthTrial,beforeDecline,beforeRollover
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
   if(vestLimit&&w===9&&cycle===1)afterDepthTrial=restored(s)
   if(vestLimit&&w===14&&cycle<=2)beforeFinalWork.push(restored(s))
   assert(dates(w+offset,0)>cutoff)
   cutoff=dates(w+offset,2)
   s=logweek(s,w,clean,offset)
   if(vestLimit&&cycle===1&&w===9)beforeDecline=restored(s)
   if(vestLimit&&w===16){
    if(cycle===1)beforeRollover=restored(s)
    // A one-rep difference stays inside Classic's review tolerance, even
    // when the earned working load is well above the initial +30 kg test.
    const slight=review(s,17,a=>{a.max--},offset)
    for(const rule of Object.values(slight.reviews))assert.equal(rule.action,'Advance',rule.reason)
    assert.deepEqual(targets(restored(slight.next)),[12-2*cycle,2,30+5*cycle,20+5*cycle])
    if(cycle===3){
     // Even a clearly weaker test can support a working load above +30.
     const down=review(s,17,a=>{a.max-=2},offset)
     assert.deepEqual(targets(restored(down.next)),[7,1,37.5,27.5])
    }
   }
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

// W7 was the first successful visit at 11 cm. W8 tested the reference.
// A light day immediately afterwards must not count as a failed trial.
{
 const established=logweek(beforeDecline,10,clean,-32)
 for(const [w,s,depth,reps] of [
  [9,{...afterDepthTrial,readiness:{'9-0':'light'}},12,[2,2,2]],
  [11,{...established,readiness:{'11-0':'light'}},12,[3,3,2]],
  [11,{...established,interventions:[{kind:'easy',from:11,until:11,after:102}]},11,[3,3,2]],
  [11,established,11,[3,3,3]]
 ]){
  const logged=reportedVisit(s,w,0,-32)
  assert.equal(-list(logged,w)[0].model.next,depth)
  const wall=list(logged,w+1)[0]
  assert.equal(wall.status,'Repeat')
  assert.equal(-wall.model.next,11,'Keep the working height after a report in W'+w)
  assert.deepEqual(Array.from({length:wall.s},(_,j)=>api.targetAt(wall,j)),reps)
 }
}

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
 const next=restart()
 assert.deepEqual(targets(next),[10,2,35,25])
 assert.deepEqual(targets({...next,weighIns:{1:90.1}}),[10,2,35,25],'Sub-step mass changes alone should not erase a proven load')
 const delayed=restored(next)
 delayed.adaptiveCarry.started='2026-11-19' // Five weeks before the fixture clock
 assert.deepEqual(targets(delayed),[12,2,30,20],'Unopened slots expire even without a new weigh-in')
 // The closing review defaults to keeping the current test. Its date can
 // be week 8, even though the athlete trained through week 16.
 // Fix the entry timestamp to the simulation clock, regardless of the
 // machine date. The backfilled training dates remain unchanged.
 const entered=restored(beforeRollover)
 for(const a of Object.values(entered.logs))a.loggedAt='2026-12-24T11:00:00Z'
 const keep=restored(review(entered,17,'carry',offset).next)
 assert.deepEqual(targets(keep),[10,2,35,25])
 const weighed=(s,bw,weeks)=>({...s,weighIns:{1:bw},weighDates:{1:dates(offset+16+weeks,2)}})
 assert.deepEqual(targets(weighed(keep,90,1)),[10,2,35,25])
 assert.deepEqual(targets(weighed(keep,90,5)),[12,2,30,20])
 const delayedKeep=restored(keep)
 delayedKeep.adaptiveCarry.started='2026-12-03' // Exactly 21 days before the fixture clock
 assert.deepEqual(targets(delayedKeep),[12,2,30,20])

 // A delayed closing review may be the first interaction after a break.
 const late=restored(beforeRollover)
 for(const a of Object.values(late.logs))a.loggedAt=a.workoutDate+'T12:00:00Z'
 const afterBreak=review(late,17,'carry',offset)
 assert.deepEqual(targets(afterBreak.next),[12,2,30,20])
 for(const rule of Object.values(afterBreak.reviews))assert.equal(rule.action,'Repeat')

 const weakWall=restart((a,t)=>{if(!t.weighted)a.max=1})
 assert.deepEqual(targets(weakWall),[11,1,35,25],'A weaker wall retest moves one centimeter toward the reference')
 // +30 × 2 versus +30 × 6 scales both proven total loads by 128/144.
 for(const [max,heavy,volume] of [[5,35,25],[2,20,12.5]]){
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
 declining.tests[9][key].max=4
 assert.deepEqual(targets(review(declining,17,'flat',offset).next),[10,2,27.5,17.5])
 // A flagged test cannot erase proven work or hide a real rep decline.
 for(const flag of [{slow:'yes'},{form:'no'},{kg:32.5}]){
  const flagged=restart((a,t)=>{if(t.weighted)Object.assign(a,flag)})
  assert.deepEqual(targets(flagged),[10,2,35,25])
 }
 assert.deepEqual(targets(restart((a,t)=>{if(!t.weighted)a.form='no'})),[10,2,35,25])
 const weakFlag=restart((a,t)=>{if(t.weighted)Object.assign(a,{form:'no',max:2})})
 assert.deepEqual(targets(weakFlag),[10,2,20,12.5])

 // One weak closing result can lower both slots. A fresh week-4 retest
 // must compare against the pre-drop benchmark, even after a reload.
 const loads=(s,w)=>{
  const [,volume,,heavy]=list(s,w).filter(x=>x.key)
  return [heavy.loadKg,volume.loadKg]
 }
 const earned=loads(beforeRollover,14),lower=[20,12.5]
 assert.deepEqual(earned,[35,25])
 for(let opening of [weakFlag,restart((a,t)=>{if(t.weighted)a.max=2})]){
  assert.deepEqual(loads(opening,1),lower)
  for(let w=1;w<=4;w++)opening=restored(logweek(opening,w,clean,offset+16))
  const again=(max,bw=90,flags={},gap=0)=>{
   const result=review({...opening,c:{...opening.c,kg:bw}},5,(a,t)=>{
    if(!t.weighted)return
    if(!max)return false
    delete a.nextTestKg
    Object.assign(a,{kg:30,max,setupValues:{...a.setupValues,bw},...flags})
   },offset+16+gap)
   return restored(result.next)
  }
  const recovered=again(6)
  assert.deepEqual(loads(recovered,5),earned,'A matching retest restores both proven loads')
  for(const w of [6,7])assert.deepEqual(loads(recovered,w),earned,'Keep unlogged chin-up loads in week '+w)
  const [,volume,,heavy]=list(recovered,5).filter(x=>x.key)
  assert.deepEqual([heavy.s,heavy.r,volume.s,volume.r],[3,3,3,6])
  assert.deepEqual(recovered.logs,opening.logs,'Restoring work cannot rewrite weeks 1–4')
  assert.deepEqual(loads(logweek(recovered,5,clean,offset+16),6),earned)
  for(const [change,kg] of [
   [{readiness:{'5-2':'light'}},22.5],
   [{interventions:[{kind:'easy',from:5,until:5,after:42}]},22.5],
   [{},35]
  ]){
   const reported=reportedVisit({...recovered,...change},5,2,offset+16)
   assert.equal(reported.logs[heavy.id].snapshot.loadKg,kg)
   const next=api.plan(reported,6)[2].list[0]
   assert.deepEqual([next.status,next.loadKg,next.s,next.repsBySet??next.r],['Repeat',35,3,3],
    'A reported first visit at +'+kg+' must preserve the confirmed return')
  }
  assert.deepEqual(loads(again(5),5),earned,'Within one rep of the original six')
  assert.deepEqual(loads(again(8),5),earned,'A higher retest cannot earn additional weight')
  assert.deepEqual(loads(again(6,93),5),[32.5,22.5],'Account for mass gained since the proven work')
  assert.deepEqual(loads(again(6,85),5),earned,'Weight loss alone cannot earn added weight')
  assert.deepEqual(loads(again(6,105),5),[20,10],'Even the lighter slot must respect the prior total after a weight correction')
  const limited=again(6)
  limited.c.stationKg=120
  assert.deepEqual(loads(limited,5),[20,25],'Restore only the day that fits the current station limit')
  assert.deepEqual(loads(again(6,90,{},5),5),lower,'A five-week break prevents automatic restoration')
  for(const test of [again(2),again(4),again(6,90,{form:'no'}),again(6,90,{slow:'yes'}),again(null)]){
   assert.deepEqual(loads(test,5),lower,'Weak, flagged or missing retests cannot restore the old loads')
  }
  const pending=opening.logs['3-2-0']
  pending.joints=''
  delete pending.morning
  assert.deepEqual(loads(again(6),5),lower,'A fresh test cannot override a missing morning check')
 }

 const otherGrip=review(entered,17,(a,t)=>{
  if(t.weighted){a.grip='Rings';a.setupValues={...a.setupValues,grip:a.grip};a.max=2}
 },offset)
 assert.deepEqual(targets(otherGrip.next),[10,2,35,25],'A different grip cannot establish a decline')
 assert.deepEqual(targets(restart(a=>{a.form='no'},5)),[12,2,30,20],'Flags cannot bypass the break check')

 // Losing bodyweight without losing test reps does not reduce added load.
 const reviewAt=(s,start,bw)=>review({...s,c:{...s.c,kg:bw}},start,(a,t)=>{
  if(t.weighted)a.setupValues={...a.setupValues,bw}
 },offset).next
 const retestAt=bw=>restored(reviewAt(beforeRollover,17,bw))
 for(const bw of [85,88])assert.deepEqual(targets(retestAt(bw)),[10,2,35,25])

 // The working loads were earned at 86 kg after a gradual cut.
 let cut=fixture(config,()=>({date:dates(offset,0)}))
 cut.weighIns={1:90}
 const weights={6:88.5,10:87,14:86}
 for(let w=1;w<=16;w++){
  if(weights[w])cut.weighIns[w]=weights[w]
  cut=logweek(cut,w,clean,offset)
  if(w===14){
   const [wall,volume,,heavy]=list(cut,w).filter(x=>x.key)
   assert.deepEqual([-wall.model.next,heavy.reference.bw,heavy.loadKg,volume.loadKg],[10,86,35,25])
   const chin=api.movements(cut,w).find(t=>t.weighted)
   assert(api.reviewEvidence(cut,chin,17).good,'A weekly weigh-in is not a new setup')
   const changed=restored(cut),log=changed.logs[heavy.id]
   log.sets[0].setup.bw=87
   assert.match(api.measuredSetsIssue(log,true),/bodyweight/i)
   log.sets[0].setup.bw=86
   log.snapshot.reference.implement='Vest'
   for(const set of log.sets)set.setup.implement='Vest'
   assert.match(api.reviewEvidence(changed,chin,17).msg,/second matched session/)
  }
  if(w%4===0)cut=reviewAt(cut,w+1,api.bodyAt(cut,w))
 }
 assert.deepEqual(targets(restored(cut)),[10,2,35,25])
 for(const [bw,heavy,volume] of [[91.5,32.5,22.5],[93,32.5,22.5],[98,27.5,17.5]]){
  for(const test of [next,keep,retestAt(bw)]){
   assert.deepEqual(targets(restored(weighed(test,bw,1))),[10,2,heavy,volume],'First visit at '+bw+' kg')
  }
 }
 // The volume day is already saved when the new weigh-in arrives.
 // Recalculate the unopened heavy slot without rewriting the earlier visit.
 const first=logday(restored(next),1,0,null,{date:dates(offset+17,0)})
 const updated=weighed(first,91.5,1)
 assert.deepEqual(targets(updated),[10,2,32.5,25])
 assert.equal(api.plan(updated,2)[0].list[1].loadKg,25)
 const fine=weighed(restored(next),91.5,1)
 fine.c.increment=1.25
 assert.deepEqual(targets(fine),[10,2,33.75,23.75])
 // The next 3 kg gain also starts from the preceding cycle's earned work.
 let heavier=retestAt(93)
 for(let w=1;w<=16;w++){
  heavier=logweek(heavier,w,clean,-16)
  if(w%4===0)heavier=review(heavier,w+1,'flat',-16).next
 }
 assert.deepEqual(targets(heavier),[8,2,37.5,27.5])
 assert.deepEqual(targets({...restored(heavier),weighIns:{1:96}}),[8,2,35,25])
 // A break can precede the retests or happen between testing and training.
 assert.deepEqual(targets(restart('flat',5)),[12,2,30,20],'Five weeks away before the tests')
 assert.deepEqual(targets(weighed(next,90,1)),[10,2,35,25])
 assert.deepEqual(targets(weighed(next,90,5)),[12,2,30,20],'Five weeks away after the tests')
}
console.log('Kept tests, retest tolerance, scaled declines, two weight changes and five-week interruptions passed')

// A confirmed return belongs to each weekly slot. Skipping one lift must
// neither lose its load nor restart the rep ladder on the other visits.
{
 let s=fixture({...config,push:'dip',p:3,pull:'pullup'},()=>({date:dates(-16,0)}))
 for(let w=1;w<=16;w++){
  s=logweek(s,w,clean,-16)
  if(w%4===0&&w<16)s=review(s,w+1,'flat',-16).next
 }
 s=review(s,17,a=>{a.max=2;a.form='no'},-16).next
 const doses=(plan,w)=>api.sessionWeek(plan,w).flatMap(d=>d.list).filter(x=>x.key)
  .map(x=>[x.n,x.loadKg,x.repsBySet??x.r])
 assert.deepEqual(doses(s,1).map(x=>x[1]),[17.5,12.5,7.5,20])
 for(let w=1;w<=4;w++)s=logweek(s,w,clean)
 s=restored(review(s,5,a=>{a.max=6}).next)
 const dip='Weighted dip',pull='Weighted pull-up'
 const opening=[[dip,30,3],[pull,25,6],[dip,20,6],[pull,35,3]]
 const trained=[[dip,30,[4,3,3]],[pull,25,7],[dip,20,7],[pull,35,[4,3,3]]]
 for(const w of [5,6,7])assert.deepEqual(doses(s,w),opening,'Untrained preview in week '+w)
 for(const w of [5,6])assert.deepEqual(doses(restored(logweek(s,w,clean)),w+1),trained,'First visit in week '+w)
 const lighter={...s,interventions:[{kind:'easy',from:5,until:5,after:42}]}
 assert.deepEqual(doses(lighter,5).map(x=>x[1]),[17.5,12.5,7.5,22.5])
 const afterLight=restored(logweek(lighter,5,clean))
 assert.deepEqual(doses(afterLight,6),opening,'A lighter first visit cannot use up a confirmed return')
 assert.deepEqual(doses(logweek(afterLight,6,clean),7),trained,'Resume progression after the first full visit')
 for(const [missed,heavySlot,volumeSlot] of [[dip,0,2],[pull,3,1]]){
  let partial=s
  for(let i=0;i<3;i++){
   const cards=api.trackItems(partial,5,i).filter(c=>c.x.n!==missed||c.x.adaptiveRole!=='primary')
   partial=logday(partial,5,i,cards,{edit:clean})
  }
  const week6=doses(restored(partial),6)
  assert.deepEqual(week6[heavySlot],opening[heavySlot],'Skipped heavy '+missed)
  assert.deepEqual(week6[volumeSlot],trained[volumeSlot],'Completed volume '+missed)
 }
}
console.log('Weighted pull-ups and dips keep the return until each first visit, then progress normally')

// Miss only the last rep of one slot in week 14. The trial on the heavy
// day was unproven, whereas the volume load was already earned in week 11.
for(const [i,prior] of beforeFinalWork.entries())for(const role of ['primary','volume']){
 let s=prior
 const shift=(i-2)*16
 for(let w=14;w<=16;w++)s=logweek(s,w,c=>{
  clean(c)
  if(w===14&&c.x.n==='Weighted chin-up'&&c.x.adaptiveRole===role)c.rows.at(-1).reps--
 },shift)
 const next=review(s,17,'flat',shift).next
 const wanted=[10-2*i,2,(role==='primary'?32.5:35)+5*i,25+5*i]
 assert.deepEqual(targets(next),wanted,'Cycle '+(i+1)+' W14 miss on '+role)
 assert.deepEqual(targets(restored(next)),wanted)
}
// An unresolved Reduce can cost one working increment. The temporary
// recovery prescription cannot silently become the next cycle's load.
{
 let s=beforeFinalWork[1]
 for(let w=14;w<=16;w++)s=logweek(s,w,c=>{
  clean(c)
  if(w===14&&c.x.n==='Weighted chin-up')for(const row of c.rows)row.reps--
 },-16)
 const [,,heavy,volume]=targets(review(s,17,'flat',-16).next)
 assert([37.5,35].includes(heavy),'Rebuild from the last successful heavy load')
 assert([30,27.5].includes(volume),'Rebuild from the last successful volume load')
}
console.log('A final-week miss retains the last proven load for each slot across two rollovers')

// A successful reduced 2×2 visit between failed full days does not prove
// the full prescription at 11 cm. A successful ordinary day clears it.
for(const misses of [[10,11],[10,12],[10,13]]){
 let s=beforeDecline
 const depth=w=>-list(s,w)[0].model.next
 assert.equal(depth(7),11)
 assert.equal(depth(9),11)
 const [first,second]=misses,cleared=second===13
 for(let w=10;w<=16;w++){
  const wall=list(s,w)[0]
  if(w===first+1)assert.equal(wall.modification,'reduced')
  if(w===12&&second>11)assert.equal(wall.s,3)
  if(w<=14)assert.equal(depth(w),cleared||w<=second?11:12,'Wall target W'+w+' after W'+misses)
  s=logweek(s,w,card=>{
   clean(card)
   if(card.id===wall.id&&misses.includes(w))for(const row of card.rows)row.reps--
  },-32)
  if(w%4===0)s=restored(review(s,w+1,'flat',-32).next)
 }
 if(!cleared)assert.equal(depth(1),12,'Do not resurrect a failed depth in the next cycle')
}
console.log('A full success clears a wall miss. A light recovery visit between misses does not.')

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

// Two early box eights earn a vest step or a pause in W3. Check both
// immediately after that trial, plus the other Adaptive progression paths.
for(const [options,names] of [
 [{vestLimit:15},['Box HSPU','Lateral raise']],
 [{vestLimit:0},['Box HSPU']],
 [{p:1,pull:'pullup',q:2},['Pike push-up','Strict pull-up']],
 [{push:'planche',pull:'lever',q:2},['Tuck planche','Advanced tuck front lever']],
 [{push:'hand',p:3,pull:'one'},['Freestanding handstand','One-arm pull-up']],
 [{push:'general',pull:'general'},['Ring row','Neutral-grip pulldown']]
]){
 let s=fixture({...config,...options})
 for(let w=1;w<=4;w++)s=logweek(s,w,c=>{
  clean(c)
  if(w<=2&&c.x.adaptiveRole==='box')for(const row of c.rows)row.reps=8
 })
 s=review(s,5).next
 const dose=x=>[x.s,x.repsBySet??x.r,x.loadKg,x.boxStep,x.skillAttempts,x.repAim]
 for(const name of names){
  const slots=list(s,3).filter(x=>x.n===name)
  const prior=slots.find(x=>x.adaptiveRole==='primary')??slots[0]
  const [,i,j]=(prior.id||prior.auxId).split('-').map(Number)
  if(name==='Box HSPU')assert.deepEqual([prior.loadKg,prior.boxStep],options.vestLimit?[2.5,0]:[0,1])
  for(const change of [
   {readiness:{['5-'+i]:'light'}},
   {interventions:[{kind:'easy',from:5,until:5,after:42}]}
  ]){
   const saved=reportedVisit({...s,...change},5,i,0,j)
   const next=api.plan(saved,6)[i].list[j]
   assert(['Repeat','Hold'].includes(next.status),name)
   assert.deepEqual(dose(next),dose(prior),name+' after a reported light visit')
  }
 }
}
console.log('Reported light visits preserve box difficulty, working sets, skills and rep ranges')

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
   if(cycle===3&&w===1)assert.deepEqual(values,[11,1,20,17.5])
   if(cycle===3&&w===4)assert.equal(api.sessionWeek(s,w)[1].benchmarks[0].testKg,27.5)
   // +27.5 × 6 at the suggested test weight is within 3% of +30 × 6.
   if(cycle===3&&w===5)assert.deepEqual([chin.loadKg,volume.loadKg],[35,30])
   if(cycle===3&&w===14)assert.deepEqual(values,[10,3,37.5,35])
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
