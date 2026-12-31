// All training histories in this test are fictional. Use Node 24.
import assert from 'node:assert/strict'
import {api,fixture,levels,logday,logweek,review,dates} from './helpers/training.mjs'
import './classic2-isolation.mjs'
const cfg={classic2:true,focus:['arms','shoulders'],days:3,vestStep:1,increment:1,kg:90}
const profile={...cfg,push:'wall',p:2,pull:'general',q:1,block:12,shallow:12,deep:22}
const baseline=t=>t.name==='Wall HSPU partials'?2:api.boxDay(t)==='volume'?8:5
const clone=s=>JSON.parse(JSON.stringify(s))
const rows=(s,w)=>api.plan(s,w).flatMap(d=>d.list)
const mains=(s,w)=>rows(s,w).filter(x=>x.key)
const reps=x=>Array.from({length:x.s},(_,j)=>api.targetAt(x,j))
const shape=x=>[reps(x),x.model?.next,x.rir]
const confirmWall=c=>{
 if(c.x.n==='Wall HSPU partials'&&c.x.s===4&&c.x.r===1&&!c.x.repsBySet&&c.x.model.next>-12)
  c.f.first=c.f.last='2'
}
const options=side=>levels.filter(z=>z.side===side).concat({id:'general',level:1},{id:'none',level:1})
let count=0
for(const days of [2,3,4])for(const a of options('push'))for(const b of options('pull')){
 if(a.id==='none'&&b.id==='none'||days===4&&[a.id,b.id].includes('none'))continue
 const s=fixture({...cfg,push:a.id,p:a.level,pull:b.id,q:b.level,days})
 const classic=fixture({...s.c,classic2:false})
 const tests=api.testsFor(classic.c).map(t=>t.key).sort()
 assert.deepEqual(api.movements(s).map(t=>t.key).sort(),tests)
 for(const w of [1,4,12,15]){
  const week=api.sessionWeek(s,w)
  assert.equal(week.length,days)
  for(const [i,d] of week.entries())for(const [j,x] of d.list.entries()){
   assert.equal(x.id||x.auxId,[w,i,j].join('-'),x.n)
   assert(x.classic2&&(x.optionalOff||x.s>0&&parseInt(x.r)>0),[a.id,b.id,w,x.n,x.r,x.basis].join(' '))
   assert.doesNotMatch([api.dose(x),x.note,x.basis].join(' '),/NaN|undefined|Infinity/)
   if(x.model&&!x.light&&!x.primer){
    assert(x.model.rate>0&&Number.isFinite(x.model.predicted))
    assert.equal(x.calibration.rate,x.model.rate)
   }
   if(w===4||w===15)assert(x.light&&!x.calibration)
  }
 }
 count++
}
assert.equal(count,820)
console.log('PASS',count,'paired goals, levels and schedules, Classic test identities and stable log slots')

// Exercise the exact 2 / 8 / 5 baseline through real weekly logs and all
// four review transitions, including a conditional week 12 and a reload.
const cycles=[]
let s=fixture(profile,baseline),beforeTrial,earnedBox,weekNine,weekEleven,thirdCycle,loadedShallow
// End all three cycles before the fixture's fixed morning-check date.
for(const a of Object.values(s.tests[1]))a.date='2025-12-22'
for(let cycle=0;cycle<3;cycle++){
 const results=[]
 for(let w=1;w<=16;w++){
  const all=rows(s,w),specific=all.filter(x=>x.key),[wall,volume,deep]=specific
  for(const x of [volume,deep])for(const [j,kg] of (x.valuesBySet||[]).entries()){
   if(kg<x.valuesBySet[0])assert(api.targetAt(x,j)>=api.targetAt(x,0),
    'Cycle '+(cycle+1)+' W'+w+' · '+api.dose(x))
  }
  if(cycle===1&&[5,6].includes(w)){
   assert.deepEqual(deep.valuesBySet,w===5?[6,3,3]:[6,6,3])
   assert.deepEqual(reps(deep),[4,4,4])
  }
  if(cycle===2&&w===3)thirdCycle=clone(s)
  assert.deepEqual(mains(clone(s),w).map(shape),specific.map(shape))
  assert.equal(specific.filter(x=>x.calibration?.trial).length<=1,true)
  assert.equal(specific.every(x=>!!x.light===[4,8,15,16].includes(w)),true)
  if(!cycle&&w===1){
   assert.deepEqual(specific.map(shape),[[[1,1,1],-12,1],[[5,5,5],0,2],[[3,3],0,2]])
   assert.equal(volume.model.key,'box-volume-12')
   assert.equal(deep.model.key,'box-strength-22')
   for(const x of [volume,deep])assert.match(x.note,/1 s pause/)
  }
  if(!cycle&&[2,3].includes(w))assert.deepEqual(reps(wall),Array(w+2).fill(1))
  if(!cycle&&w===5){
   assert.deepEqual(reps(wall),[2,1,1,1])
   const sets=slot=>all.filter(x=>x.slot===slot).reduce((n,x)=>n+x.s,0)
   assert.deepEqual(['biceps','triceps','delts','rearDelts'].map(sets),[7,4,4,2])
  }
  assert(!specific.some(x=>w>=13&&x.progression?.newTrial))
  const preview=all.find(x=>x.primer)
  if([4,8,16].includes(w)){
   assert.deepEqual(api.sessionWeek(s,w).map(d=>d.benchmarks.map(b=>b.t.key)),specific.map(x=>[x.key]))
  }
  if(!cycle&&!wall.light){
   assert(preview,'Confirmed clean Friday keeps the primer preview')
   assert(!volume.loadKg&&volume.r<=10)
   if(w===9){
    weekNine=clone(s)
    assert.deepEqual([wall.progression.state,wall.valuesBySet,reps(wall)],['Establish',[11,11,12,12],[1,1,2,2]])
   }
   if(w===10){
    assert.deepEqual(wall.valuesBySet,[11,11,11,12])
   }
   if(w===11)weekEleven=clone(s)
   if(w===11||w===12)assert.deepEqual(reps(wall),[1,1,1,1])
   if(w===13)assert.deepEqual(reps(wall),[2,1,1,1])
   if(w===14)assert.deepEqual(reps(wall),[2,2,1,1])
  }else if(wall.light)assert(!preview)
  if(!cycle&&wall.calibration?.trial){
   beforeTrial={s:clone(s),w}
   assert.equal(wall.model.next,-11)
   assert.equal(w,7)
   assert.deepEqual(wall.valuesBySet,[11,12,12,12])
   assert.deepEqual(reps(wall),[1,2,2,1])
  }
  if(!cycle&&w===6){
   earnedBox={s:clone(s),w}
   assert.equal(deep.loadKg,1)
   assert.equal(deep.progression.state,'Consolidate')
   assert(!deep.valuesBySet)
  }
  if(!wall.light)results.push([w,...specific.map(x=>x.model.next)])
  const prior=clone(s.logs)
  if(!cycle&&[11,12].includes(w)){
   assert.equal(wall.rir,1)
   assert.match(wall.basis,/twice.*two reps in reserve/)
  }
  if(!cycle&&w>=11&&w<=14){
   assert.deepEqual(shape(deep),[[3,3,3],3,2])
   if(w===11)assert.equal(deep.r,Math.floor(deep.model.predicted-2))
  }
  if(volume.loadKg>0&&!loadedShallow){
   assert.equal(cycle,2)
   assert.deepEqual(shape(volume),[[8,8,8],1,2])
   assert(volume.progression.newTrial&&!deep.progression?.newTrial&&!wall.progression?.newTrial)
   loadedShallow=clone(s)
  }
  s=logweek(s,w,confirmWall,(cycle-2)*16)
  const primer=rows(s,w).find(x=>x.primer)
  if(!cycle&&!wall.light){
   assert.equal(primer.model.next,w<11?-14:-13)
   assert.deepEqual(reps(primer),[1,1])
   assert.equal(primer.calibration,undefined)
  }
  if(primer){
   const log=s.logs[primer.auxId]
   assert(log?.snapshot.primer&&log.aux)
   assert(!api.trainingPoints(s).some(p=>p.id===primer.auxId))
   assert.equal(api.plan(s,w)[2].list.find(x=>x.primer).auxId,primer.auxId)
  }
  for(const [id,a] of Object.entries(prior))assert.deepEqual(clone(s.logs[id]),a)
  if(w%4===0){
   const next=review(s,w+1,'gain',(cycle-2)*16)
   s=clone(next.next)
   assert.equal(s.tests[1][wall.key].depth,12)
   if(w===16){
    assert(s.classic2Carry.wall&&s.modelHistory.length>0)
    assert.equal(mains(s,1)[0].model.next,results.at(-1)[1])
    assert.equal(mains(s,1)[1].loadKg,results.at(-1)[2])
   }
  }
 }
 cycles.push(results.at(-1))
}
assert(beforeTrial&&earnedBox&&loadedShallow)
assert(cycles[1][1]>cycles[0][1]&&cycles[2][1]>cycles[1][1])
console.log('PASS three cycles, closing wall difficulty, shallow and deep vest kg',cycles)

// Vary actual measured slopes and confidence while keeping the hardware
// increment fixed. Historical observations can affect the fit, never
// substitute for two current recovered exposures.
function history(s,spec,step,loss,n=8){
 const points=Array.from({length:2*n},(_,i)=>({
  key:spec.key,context:spec.context,date:new Date(Date.UTC(2025,9,1+i*3)).toISOString().slice(0,10),
  value:spec.base+i%2*step,capacity:10-i%2*loss,bw:90,cycle:1,day:i+1,w:i+1,reason:'',error:0
 }))
 return {...s,modelHistory:points}
}
{
 const {s,w}=earnedBox,box=mains(s,w)[2]
 const held=logweek(s,w,c=>{if(c.x.boxDepth===22)c.f.last='1'},-32)
 assert.equal(api.verdict(held.logs[box.id],held,box.id),'Hold')
 assert.equal(mains(held,w+1)[2].loadKg,box.loadKg,'A held microload is already an all-set prescription')
 const learned=history(s,box.model,4,2)
 const deep=s=>mains(s,w)[2]
 const fit=deep(learned)
 assert.equal(fit.calibration.confidence,'High')
 assert(fit.model.rate<2.1&&fit.model.rate>1.9)
 assert.equal(fit.loadKg,0,'A steeper cost can make even 1 kg too large')
 const strong=clone(learned)
 strong.tests[5][box.key].max=10
 strong.logs['5-'+box.track].firstRir=strong.logs['5-'+box.track].sets[0].rir=4
 const mixed=deep(strong)
 assert.equal(mixed.loadKg,4,'Maximum cost is two predicted reps')
 assert.deepEqual(mixed.valuesBySet,[4,0,0])
 const limited=clone(strong)
 limited.c.vestMin=2.5
 limited.c.vestStep=1
 limited.c.vestLimit=3
 assert.equal(deep(limited).loadKg,2.5)
 limited.c.vestAdjust=false
 assert.equal(deep(limited).loadKg,0)
 limited.c.fixedVest=true
 assert.equal(deep(limited).loadKg,0)
 const wrong=clone(strong)
 for(const p of wrong.modelHistory)p.context='different foot support'
 assert.equal(deep(wrong).loadKg,1)
 const missing=clone(learned)
 const log=missing.logs[(w-1)+'-'+box.track]
 delete log.joints;delete log.morning
 assert.equal(deep(missing).loadKg,0)
 const low=clone(learned)
 low.logs[(w-1)+'-'+box.track].sets[0].rir=0
 assert.equal(deep(low).loadKg,0)
 const shallow=clone(learned)
 shallow.logs[(w-1)+'-'+box.track].sets[0].setup.boxDepth=11
 assert.equal(deep(shallow).loadKg,0)
}
{
 const {s,w}=beforeTrial,wall=mains(s,w)[0]
 const learned=history(s,wall.model,3,1)
 assert.equal(mains(learned,w)[0].model.next,-10)
 const rejected=logday(learned,w,0,null,{date:dates(w-32,0),edit:c=>{if(c.x.key===wall.key)c.rows[0].rir=0}})
 assert.equal(mains(review(logweek(rejected,8,undefined,-32),9,'gain',-32).next,9)[0].model.next,-12)
 const light=clone(s)
 light.readiness={[w+'-0']:'light'}
 assert(!mains(light,w)[0].calibration)
 const after=logday(light,w,0,null,{date:dates(w-32,0)})
 assert.equal(mains(review(logweek(after,8,undefined,-32),9,'gain',-32).next,9)[0].model.next,-12)
}
console.log('PASS learned multi-step vest and depth changes, caps, failed trials, setup and recovery gates')

// Missing effort is unknown. A max of two never turns into programmed
// doubles just because the user checked off every set of singles.
{
 let plain=fixture({...profile,focus:[]},baseline)
 for(let w=1;w<=4;w++)plain=logweek(plain,w,c=>{c.f.first=c.f.last=''})
 const kept=review(plain,5).next
 assert.deepEqual(reps(mains(kept,5)[0]),[1,1,1,1,1])
 assert(!api.trainingPoints(plain).some(p=>!p.reason))
 const proven=clone(plain)
 for(const id of ['2-0-0','3-0-0'])proven.logs[id].firstRir=proven.logs[id].sets[0].rir=2
 const twice=review(proven,5,'carry').next
 assert.deepEqual(reps(mains(twice,5)[0]),[2,1,1,1])
 const revoked=review(proven,5).next
 assert.deepEqual(reps(mains(revoked,5)[0]),[1,1,1,1,1])
 console.log('PASS missing RIR, two measured readings and conflicting fresh wall results')
}
{
 const s=weekEleven,w=11
 const tired=clone(s)
 assert.equal(w,11)
 for(const week of [9,10])for(const x of mains(tired,week).slice(0,2)){
  tired.logs[x.id].slow='yes'
 }
 assert(api.classic2Recovery(tired,12))
 assert(mains(tired,12).every(x=>x.light&&!x.calibration))
 assert(!api.classic2Recovery(s,12))
 assert(mains(s,12).every(x=>!x.light))
 const paused=clone(s)
 const affected=paused.logs['10-0-0']
 affected.joints='worse';affected.discomfort=6;affected.location='Shoulder'
 assert(mains(paused,w).every(x=>!x.s&&!x.calibration))
 console.log('PASS conditional week 12 and symptom protection')
}
{
 const {s,w}=beforeTrial
 const first=mains(s,w)[0]
 const train=edit=>logweek(s,w,c=>{if(c.id===first.id)edit(c)},-32)
 const after=a=>review(logweek(a,8,undefined,-32),9,'gain',-32).next
 const failed=train(c=>{c.rows[0].reps=0})
 const log=failed.logs[first.id]
 assert(api.classic2TrialMiss(log))
 assert.equal(api.verdict(log,failed,first.id),'Hold')
 assert.equal(api.verdict({...log,form:'no'},failed,first.id),'Reduce')
 assert.equal(api.verdict({...log,joints:'worse'},failed,first.id),'Pause')
 assert.equal(mains(after(failed),9)[0].model.next,-12)
 const fast=after(train(c=>{c.f.first='3'}))
 const full=mains(fast,9)[0]
 assert.deepEqual([full.progression.state,full.progression.top,full.rir],['Consolidate',4,1])
 assert.deepEqual(reps(full),[1,1,1,1])
 const one=logweek(fast,9,confirmWall,-32)
 assert.deepEqual(reps(mains(one,10)[0]),[1,1,1,1])
 const hard=logweek(one,10,c=>{if(c.x.n===first.n)c.f.last='1'},-32)
 assert.deepEqual(reps(mains(hard,11)[0]),[1,1,1,1])
 const two=logweek(one,10,confirmWall,-32)
 assert.deepEqual(reps(mains(two,11)[0]),[2,1,1,1])
 const easy=clone(fast)
 easy.readiness={'9-2':'light'}
 assert(!rows(easy,9).some(x=>x.primer))
 const bad=clone(log)
 bad.sets[1].value=13
 assert(!api.classic2TrialMiss(bad))
 assert.match(api.measuredSetsIssue(bad,true),/Set 2/)
 console.log('PASS isolated Explore miss, safety overrides, surplus fast track, confirmation visits and per-set evidence')
}
{
 // Two extra-reserve readings permit a ninth shallow rep. Meeting the
 // harder prescription at 2 RIR should keep that rep on the next visit.
 let state=clone(weekEleven)
 const volume=mains(state,10)[1]
 const log=state.logs[volume.id]
 log.firstRir=log.sets[0].rir=3
 state=logweek(state,11,c=>{if(c.x.boxDepth===12)c.f.first='3'},-32)
 state=logweek(state,12,c=>{if(c.x.boxDepth===12)c.f.first='3'},-32)
 state=review(state,13,'gain',-32).next
 assert.deepEqual(reps(mains(state,13)[1]),[9,8,8])
 state=logweek(state,13,undefined,-32)
 assert.deepEqual(reps(mains(state,14)[1]),[9,9,8])
 console.log('PASS extra shallow volume confirmed without changing the vest or starting a late trial')
}
{
 // A harder actual set changes direction at the floor. The original targets
 // still control both the next visit and exact model eligibility.
 const {s,w}=beforeTrial,wall=mains(s,w)[0]
 const t=api.movements(s,w).find(z=>z.key===wall.key)
 const state=clone(logweek(s,w,c=>{if(c.id===wall.id)c.rows[0].value=0},-32))
 const a=state.logs[wall.id]
 assert.deepEqual(a.sets.map(r=>r.value),[0,12,12,12])
 assert.deepEqual(a.sets.map(r=>r.setup.direction),['Floor','Raised target','Raised target','Raised target'])
 assert.deepEqual(a.snapshot.valuesBySet,[11,12,12,12])
 assert.equal(api.verdict(a,state,wall.id),'Progress')
 assert.equal(api.evidenceIssue(state,t,a,w),'')
 assert.match(api.measuredSetsIssue(a,true,'exact'),/Depth differs/)
 assert(api.trainingPoints(state).find(p=>p.id===wall.id).reason)
 const adjusted=clone(a)
 adjusted.sets[1].setup.hands='different hand marks'
 assert.match(api.measuredSetsIssue(adjusted,true),/Setups differ between sets/)
 const easier=clone(a)
 easier.sets[1].value=13
 assert.equal(api.verdict(easier,state,wall.id),'Hold')
 assert.match(api.measuredSetsIssue(easier,true),/Set 2/)
 const bad=clone(a)
 bad.sets[1].setup.direction='Floor'
 assert.match(api.measuredSetsIssue(bad,true),/Confirm depth/)
 const checked=review(logweek(state,8,undefined,-32),9,'gain',-32)
 assert.equal(checked.reviews[t.key].action,'Advance')
 const next=mains(clone(checked.next),9)[0]
 assert.deepEqual([next.progression.state,next.valuesBySet,reps(next)],['Establish',[11,11,12,12],[1,1,2,2]])
 console.log('PASS harder wall top set at floor counts for progression while preserving exact model checks')
}
{
 const primer=(s,w)=>rows(s,w).find(x=>x.primer)
 const start=fixture(profile,baseline)
 for(const score of [3,4]){
  const stop=clone(logweek(start,1,c=>{
   if(!c.x.primer)return
   c.rows[1].done=false
   Object.assign(c.f,{pain:true,location:'Shoulder',painScore:String(score)})
  }))
  const id=primer(start,1).auxId
  assert.equal(stop.logs[id].stopReason,'Pain')
  assert.equal(primer(stop,1).auxId,id)
  assert(!primer(stop,2),'Previous wall visit predates the Friday pain stop')
  const pending=logday(stop,2,0,null,{check:false})
  assert(!primer(pending,2))
  const clean=api.morningResult(pending,dates(2,0))
  assert.deepEqual(reps(primer(clone(clean),2)),[1,1])
  const light=logday({...stop,readiness:{'2-0':'light'}},2,0)
  assert(!primer(light,2))
  assert(!primer(light,3),'An easy visit alone cannot restore the optional singles')
 }
 console.log('PASS a primer pain stop holds optional singles until a later recovered wall visit')
}
{
 // A Hold on the first Establish keeps two top sets. A Hold on the
 // third top set goes back only to the last recovered two-set split.
 const wall=(state,w)=>mains(clone(state),w)[0]
 const session=(state,w,edit)=>logweek(state,w,c=>{if(c.x.n==='Wall HSPU partials'&&!c.x.primer)edit(c)},-32)
 const held=session(weekNine,9,c=>{c.rows[1].rir='0'})
 assert.equal(api.verdict(held.logs['9-0-0'],held,'9-0-0'),'Hold')
 const timed=session(weekNine,9,c=>{c.rows.at(-1).done=false;c.f.stop='Time'})
 assert.equal(api.verdict(timed.logs['9-0-0'],timed,'9-0-0'),'Hold')
 const interrupted=clone(weekEleven)
 delete interrupted.logs['10-0-0'].morning
 delete interrupted.logs['10-0-0'].joints
 for(const [state,w] of [[held,10],[timed,10],[interrupted,11]]){
  const next=wall(state,w)
  assert.deepEqual(next.valuesBySet,[11,11,12,12])
  assert.deepEqual([next.progression.state,next.progression.top,next.progression.newTrial],['Establish',2,false])
 }
 const unsafe=wall(session(weekNine,9,c=>{c.f.form=true}),10)
 assert(unsafe.light&&!unsafe.progression)
 const close=session(weekEleven,11,c=>{c.rows.forEach((r,j)=>r.rir=j===3?'1':'2')})
 const a=close.logs['11-0-0']
 assert.equal(api.verdict(a,close,'11-0-0'),'Progress')
 assert.equal(a.snapshot.rir,1)
 const one=logweek(close,12,confirmWall,-32)
 const next=review(one,13,'gain',-32).next
 assert.deepEqual(shape(wall(next,13)),[[1,1,1,1],-11,1])
 assert.deepEqual(reps(wall(logweek(next,13,confirmWall,-32),14)),[2,1,1,1])
 console.log('PASS held Establish, safety reduction, last single at 1 RIR and two stricter confirmations')
}
{
 // More first-set reserve in weeks 9–10 makes a full four reps viable at
 // +3 kg. A changing rate must not flip the effort target on that dose.
 let state=clone(weekNine)
 for(let w=9;w<=14;w++){
  const deep=mains(state,w)[2]
  if(w>=11)assert.deepEqual(shape(deep),[[4,4,4],3,2])
  state=logweek(state,w,c=>{if(c.x.boxDepth===22)c.f.first='3'},-32)
  if(w===12)state=review(state,13,'gain',-32).next
 }
 // At a fixed, unavailable or exhausted vest, reps can exceed five.
 for(const limits of [{fixedVest:true},{vestLimit:0},{vestLimit:3}]){
  const state=clone(weekEleven)
  Object.assign(state.c,limits)
  const t=mains(state,10)[2]
  const kg=limits.vestLimit||0
  state.tests[9][t.key].max=12
  for(const w of [9,10]){
   const a=state.logs[w+'-'+t.track],z=a.snapshot
   Object.assign(z,{loadKg:kg,r:5,s:3})
   z.model.next=kg
   delete z.progression
   a.modelValue=a.actualLoad=String(kg)
   a.actual='5, 5, 5'
   for(const r of a.sets)Object.assign(r,{reps:5,value:kg})
   a.firstRir=a.sets[0].rir=4
  }
  const deep=mains(state,11)[2]
  assert.deepEqual([deep.loadKg,reps(deep)],[kg,[6,5,5]])
 }
 console.log('PASS deep box capacity across weeks 11–14 and rep progression with limited vest loads')
}
{
 // Cycle 3 has two recovered shallow 3 × 10 visits. Give them enough
 // reserve to qualify at the same time as deep box on Friday.
 const ready=clone(thirdCycle)
 const [,shallow,deep]=mains(ready,3)
 for(const w of [1,2]){
  const a=ready.logs[w+'-'+shallow.track]
  assert.deepEqual(reps(a.snapshot),[10,10,10])
  a.firstRir=a.sets[0].rir=3
 }
 const both=mains(ready,3)
 assert(both[2].progression.newTrial)
 assert.equal(both[1].loadKg,0)
 const saved=logday(ready,3,2)
 assert.equal(mains(clone(saved),3)[1].loadKg,0)
 delete ready.logs['2-'+deep.track].morning
 const released=mains(ready,3)[1]
 assert.deepEqual(shape(released),[[8,8,8],1,2])
 ready.c.fixedVest=true
 assert.equal(mains(ready,3)[1].loadKg,0)
 console.log('PASS the shallow trial yields to deep box including an out-of-order saved visit')
}
{
 const primer=(s,w)=>rows(s,w).find(x=>x.primer)
 const state=logweek(fixture(profile,baseline),1)
 const id=primer(state,1).auxId
 state.logs[id].morning.date='2026-08-15'
 assert(primer(state,2),'A clean next-day check keeps the normal preview')
 state.logs[id].morning.date='2026-08-16'
 assert(primer(state,2),'A clean Sunday check keeps the Friday preview')
 for(const patch of [{joints:''},{discomfort:2,location:'Elbow'},{form:'no'}]){
  const reported=clone(state)
  Object.assign(reported.logs[id],patch)
  assert(!reported.logs[id].stopReason)
  assert.equal(primer(reported,1).auxId,id)
  assert(!primer(reported,2))
  if('joints' in patch)assert(primer(api.morningResult(reported,dates(1,2)),2))
  const pending=logday(reported,2,0,null,{check:false})
  assert(!primer(pending,2))
  let clean=clone(api.morningResult(pending,dates(2,0)))
  if('joints' in patch){
   assert(!primer(clean,2))
   clean=api.morningResult(clean,dates(1,2))
  }
  assert.deepEqual(reps(primer(clean,2)),[1,1])
 }
 console.log('PASS primer discomfort, form and unresolved recovery hold the next Friday visit')
}
