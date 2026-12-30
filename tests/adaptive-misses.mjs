import assert from 'node:assert/strict'
import {api,fixture,logweek,review} from './helpers/training.mjs'

const configs=[
 {push:'none',pull:'pullup',q:3},
 {push:'none',pull:'chin',q:3},
 {push:'dip',p:3,pull:'none'}
]
const start=(options=configs[0])=>fixture({adaptive:true,days:3,...options})
const work=(s,w)=>api.plan(s,w).flatMap(d=>d.list.filter(x=>x.main))
const primary=(s,w)=>work(s,w)[0]
const dose=x=>[x.s,x.repsBySet||x.r,x.loadKg]
const miss=card=>{for(const r of card.rows)r.reps--}
const reduced=kg=>Math.max(0,Math.round(((90+kg)*.925-90)/2.5)*2.5)

// Run both weekly slots through reviews using real tracking, morning checks
// and saved snapshots. W4 and W8 must remain test weeks, not retries.
for(const config of configs)for(const misses of [[2],[5],[9],[2,5,9]]){
 let s=start(config)
 const plans={}
 for(let w=1;w<=14;w++){
  const xs=plans[w]=work(s,w)
  assert.deepEqual(xs.map(x=>x.adaptiveRole),['primary','volume'])
  if([4,8].includes(w)){
   assert(xs.every(x=>x.modification==='deload'&&!x.weightedRecovery))
  }else for(const [i,x] of xs.entries()){
   const first=misses[0],again=misses.length>1
   const kg=plans[first]?.[i].loadKg
   const message=x.n+' '+x.adaptiveRole+' W'+w+' after W'+misses
   const retry=first===2?5:first+2
   const target=i?6:3
   if(w===first+1||again&&w===10){
    assert.deepEqual(dose(x),[2,2,reduced(plans[w-1][i].loadKg)],message)
    assert.equal(x.modification,'reduced')
    assert.equal(x.rir,4)
   }else if(w===retry||again&&w===11){
    assert.deepEqual(dose(x),[3,target,w===retry?kg:kg-2.5],message)
    assert(!x.modification&&x.weightedRecovery)
   }else if(again&&w===6){
    assert.deepEqual(dose(x),[3,target,kg-2.5],message)
    assert(!x.modification&&x.weightedRebuild)
   }else if(w>retry){
    assert.equal(x.s,3,message)
    assert(x.loadKg>=kg-(again?2.5:0),message)
   }
  }
  s=logweek(s,w,c=>{if(c.x.main&&misses.includes(w))miss(c)})
  if(w%4===0)s=review(s,w+1).next
 }
 for(const [i,x] of plans[14].entries()){
  const original=plans[misses[0]][i].loadKg
  assert(x.loadKg>=original-(misses.length>1?2.5:0))
  if(misses[0]===2&&misses.length===1)assert(x.loadKg>original)
 }
 // Planning ahead and revisiting W3 must never rewrite what was logged.
 const before=JSON.stringify(s.logs)
 assert.deepEqual(work(s,3).map(dose),plans[3].map(dose))
 assert.equal(JSON.stringify(s.logs),before)
}
console.log('Weighted pull, chin and dip retries passed through W14 for primary and volume slots')

const heavy=fn=>card=>{if(card.x.adaptiveRole==='primary')fn(card)}
const failed=logweek(start(),1,heavy(miss))
const recovery=edit=>logweek(structuredClone(failed),2,edit&&heavy(edit))
const recovered=recovery()
assert.deepEqual(dose(primary(recovered,3)),[3,3,30])
assert.deepEqual(dose(primary(recovery(c=>{c.f.last='3'}),3)),[2,2,20])
assert.deepEqual(dose(primary(recovery(c=>{c.rows[0].value-=2.5}),3)),[2,2,20])
assert.deepEqual(dose(primary(recovery(miss),3)),[2,2,17.5])
const pending=structuredClone(recovered)
delete pending.logs['2-0-0'].morning
assert.deepEqual(dose(primary(pending,3)),[2,2,20])
assert.equal(primary({...recovered,c:{...recovered.c,stationKg:112.5}},3).s,0)
assert.equal(primary({...recovered,readiness:{'3-0':'light'}},3).modification,'deload')
const changed=logweek({...structuredClone(failed),weighIns:{2:92}},2)
assert.deepEqual(dose(primary(changed,3)),[3,3,30])

// On a retry even a single missed rep triggers one step down, whereas an
// initial single miss repeats and safety events keep the original guardrails.
const one=heavy(c=>{c.rows[0].reps--})
assert.deepEqual(dose(primary(logweek(start(),1,one),2)),[3,3,30])
const again=logweek(structuredClone(recovered),3,one)
assert.deepEqual(dose(primary(review(logweek(again,4),5).next,5)),[3,3,27.5])
const form=c=>{c.f.form=true}
const fail=c=>{for(const r of c.rows.slice(1))r.done=false;c.f.stop='Failed'}
const elbow=c=>{Object.assign(c.f,{pain:true,location:'Elbow',painScore:1})}
const painfulMiss=c=>{elbow(c);miss(c)}
for(const edit of [form,fail,painfulMiss]){
 const s=logweek(structuredClone(recovered),3,heavy(edit))
 const next=review(logweek(s,4),5).next
 assert.deepEqual(dose(primary(next,5)),[2,2,0])
 assert.deepEqual(dose(primary(logweek(next,5),6)),[3,3,edit===painfulMiss?30:27.5])
}

// Use the wall/chin review fixture. An isolated flag, a joint report
// or an unanswered check can warrant bodyweight work for one visit.
const wallChin={push:'wall',p:2,pull:'chin',q:3,focus:['arms','shoulders']}
// Preserve the two-visit progression in both weekly roles through normal
// fluctuations, a cut and a 0.25 kg/week gain at the form's 0.1 kg precision.
for(const weigh of [w=>[90,90.4,89.7][(w-1)%3],w=>90-.3*(w-1),w=>90+.25*(w-1)]){
 let s=start(wallChin)
 for(let w=1;w<=14;w++){
  const bw=+weigh(w).toFixed(1)
  s.weighIns={...s.weighIns,[w]:bw}
  if(w===9||w===14){
   const chins=work(s,w).filter(x=>x.n==='Weighted chin-up')
   assert.deepEqual(chins.map(x=>x.reference.bw),[bw,bw])
   assert.deepEqual(chins.map(x=>x.loadKg),w===9?[22.5,32.5]:[25,35],'Weekly weigh-ins W'+w)
  }
  s=logweek(s,w)
  if(w%4===0)s=review(s,w+1,(a,t)=>{
   if(t.weighted){a.bw=bw;a.setupValues={...a.setupValues,bw}}
  }).next
 }
}
console.log('Weekly fluctuations, loss and gain preserve both weighted chin-up progressions')
function weekFive(config){
 let s=start(config)
 for(let w=1;w<=4;w++)s=logweek(s,w)
 return review(s,5).next
}
const ready=weekFive(wallChin)
const chin=(s,w)=>work(s,w).find(x=>x.n==='Weighted chin-up'&&x.adaptiveRole==='primary')
const hardMiss=c=>{c.rows[0].rir=0;for(const row of c.rows.slice(1))row.reps-=2}
const logChin=(s,w,edit)=>logweek(s,w,c=>{if(c.x.n==='Weighted chin-up'&&c.x.adaptiveRole==='primary')edit(c)})
assert.deepEqual(dose(chin(ready,5)),[3,4,30])
// The lighter-week offer is temporary, but a safety event on it still
// determines the next visit. A clean taper alone never earns a trial.
{
 const light={...logweek(ready,5),interventions:[{kind:'easy',from:6,until:6,after:52}]}
 const after=edit=>chin(logChin(light,6,edit),7)
 assert.deepEqual(dose(after(()=>{})),[3,4,30])
 for(const edit of [form,fail])assert.deepEqual(dose(after(edit)),[2,2,0])
 const mild=after(elbow)
 assert.equal(mild.status,'Hold')
 assert.equal(mild.loadKg,30)
 // Manual feedback can report discomfort without stopping the exercise.
 const manual=logChin(light,6,elbow)
 delete manual.logs[chin(manual,6).id].stopReason
 assert.equal(chin(manual,7).status,'Repeat')
 assert.equal(chin(manual,7).loadKg,30)
 const pain=after(c=>{elbow(c);c.f.painScore=6})
 assert(pain.paused&&!pain.s)
}
for(const [event,edit,kg] of [
 ['form',form,27.5],['failed',fail,27.5],['elbow',painfulMiss,30],['pending',hardMiss,30]
]){
 let s=logChin(ready,5,edit)
 if(event==='pending'){
  const a=s.logs[chin(s,5).id]
  delete a.morning
  a.joints=''
 }
 assert.deepEqual(dose(chin(s,6)),[2,2,0],event)
 s=logweek(s,6)
 assert.deepEqual(dose(chin(s,7)),[3,3,kg],event)
 // The easy snapshot must not reappear after test week or rollover.
 if(event==='form'){
  for(let w=7;w<=16;w++){
   if(![8,12,15,16].includes(w))assert(chin(s,w).loadKg>=kg,'form W'+w)
   s=logweek(s,w)
   if(w%4===0)s=review(s,w+1).next
  }
  assert(chin(s,1).loadKg>=kg)
 }
}
console.log('W5 form, failed attempt, mild pain and missing morning recover after a clean visit')

// An unproven trial is not the last successful load. After a pain report
// on the first +32.5 trial and one clean easy visit, return to +30.
{
 let s=weekFive(configs[1])
 s=logweek(logweek(s,5),6)
 assert.equal(primary(s,6).loadKg,30)
 assert.equal(primary(s,7).loadKg,32.5)
 s=review(logweek(logweek(s,7,heavy(painfulMiss)),8),9).next
 assert.deepEqual(dose(primary(s,9)),[2,2,0])
 assert.deepEqual(dose(primary(logweek(s,9),10)),[3,3,30])
}

// A flag on the light visit keeps the original load in memory. Confirm
// recovery before returning across W8. A reduced visit never earns a step.
const afterMiss=logChin(ready,5,hardMiss)
assert.deepEqual(dose(chin(afterMiss,6)),[2,2,20])
// The reviewer's same two-rep shortfall on a double yields a logged zero.
// This differs from stopping the exercise and choosing Failed.
assert.deepEqual(dose(chin(logChin(afterMiss,6,hardMiss),7)),[2,2,17.5])
assert.deepEqual(dose(chin(logChin(afterMiss,6,fail),7)),[2,2,0])
for(const [edit,kg] of [[elbow,30],[form,27.5]]){
 let s=logChin(afterMiss,6,edit)
 const x=chin(s,7)
 assert.equal(x.modification,'reduced')
 assert(x.loadKg<=20)
 s=logweek(logweek(s,7),8)
 s=review(s,9).next
 assert.deepEqual(dose(chin(s,9)),[3,3,kg])
 assert.equal(chin(logweek(s,9),10).loadKg,kg)
}
const severe=logChin(afterMiss,6,c=>{elbow(c);c.f.painScore=6})
assert(chin(severe,7).paused&&chin(severe,7).s===0)
console.log('After a flag on the lighter visit, retry the working load across a test week. Severe symptoms still pause the movement.')

// B1. Two completed, stable light visits permit a one-step rebuild, even
// if the same mild report or one-rep reserve shortfall keeps recurring.
const threeRir=c=>{for(const r of c.rows)r.rir=3}
for(const edit of [elbow,threeRir]){
 const weighted={...afterMiss,weighIns:{...afterMiss.weighIns,6:90.4,7:89.7,8:90}}
 let s=logChin(weighted,6,edit)
 assert.deepEqual(dose(chin(s,7)),[2,2,20])
 s=review(logweek(logChin(s,7,edit),8),9).next
 s=JSON.parse(JSON.stringify(s))
 assert.deepEqual(dose(chin(s,9)),[3,3,27.5])
 assert(chin(s,9).weightedRebuild)
 for(const change of [
  (a,b)=>{b.workoutDate=a.workoutDate},
  a=>{delete a.morning},
  a=>{a.morning.response=''},
  (a,b)=>{b.morning.response='worse';b.joints='worse'},
  a=>{a.supportUsed='extra assistance'},
  a=>{a.sets[0].value-=2.5},
  a=>{a.sets[0].setup.bw=90},
  a=>{a.snapshot.reference.implement='Vest';for(const r of a.sets)r.setup.implement='Vest'},
  (a,b)=>{b.firstRir=b.sets[0].rir=1},
  (a,b)=>{b.stopReason='Failed'},
  (a,b)=>{b.stopReason='Pain';b.actual='2';b.complete='no';b.sets.pop()},
  (a,b)=>{b.discomfort=b.during.discomfort=2},
  (a,b)=>{for(const r of [a,b])r.discomfort=r.during.discomfort=2},
  (a,b)=>{for(const r of [a,b])r.lastRir=r.sets[1].rir=2},
  ...(edit===elbow?[(a,b)=>{b.location=b.during.location='Shoulder'}]:[])
 ]){
  const copy=structuredClone(s)
  change(copy.logs['6-2-0'],copy.logs['7-2-0'])
  const x=chin(copy,9)
  assert(x.s<=2&&!x.weightedRebuild,String(change))
 }
 for(let w=9;w<=14;w++){
  const x=chin(s,w)
  assert(x.s===3&&x.loadKg>=27.5,'Stable return W'+w)
  s=logChin(s,w,edit)
  if(w===12)s=review(s,13).next
 }
}
console.log('Stable 1/10 discomfort or 3 RIR on two complete visits restores full work after reload')

// A safety visit in the middle of a rebuild must not replace the lower
// load earned by the rep miss. Verify +17.5 before asking for full work.
{
 let s=logChin(afterMiss,6,c=>{c.rows[0].reps--})
 assert.deepEqual(dose(chin(s,7)),[2,2,17.5])
 s=review(logweek(logChin(s,7,form),8),9).next
 assert.deepEqual(dose(chin(s,9)),[2,2,0])
 s=logweek(s,9)
 assert.deepEqual(dose(chin(s,10)),[2,2,17.5])
 assert.deepEqual(dose(chin(logweek(s,10),11)),[3,3,17.5])
}

// Confirm both slots independently, including dips. Failing each reduced
// dose is different from flagging it. Step down until it can be completed,
// then demonstrate full work at that load before adding any more weight.
for(const config of configs){
 const initial=weekFive(config)
 const original=work(initial,5).map(x=>x.loadKg)
 const both=edit=>c=>{if(c.x.main)edit(c)}
 const expected=(kg,i)=>[3,i?6:3,kg]
 const flagged=logweek(initial,5,both(form))
 assert.deepEqual(work(flagged,6).map(dose),[[2,2,0],[2,2,0]])
 assert.deepEqual(work(logweek(flagged,6),7).map(dose),original.map((kg,i)=>expected(kg-2.5,i)))
 let s=logweek(initial,5,both(hardMiss))
 const steady=logweek(logweek(s,6,both(elbow)),7,both(elbow))
 const next=review(logweek(steady,8),9).next
 assert.deepEqual(work(next,9).map(dose),original.map((kg,i)=>expected(kg-2.5,i)))
 const easy=original.map(reduced)
 for(const [w,cut] of [[6,0],[7,2.5],[9,5]]){
  assert.deepEqual(work(s,w).map(dose),easy.map(kg=>[2,2,kg-cut]),'W'+w)
  s=logweek(s,w,w===9?undefined:both(miss))
  if(w===7)s=review(logweek(s,8),9).next
 }
 assert.deepEqual(work(s,10).map(dose),easy.map((kg,i)=>expected(kg-5,i)))
 assert.deepEqual(work(logweek(s,10),11).map(x=>x.loadKg),easy.map(kg=>kg-5))
}
console.log('Both weekly slots recover from flags and rebuild after repeated light misses on pull-ups, chins and dips')

// Keep the athlete's actual capacity capped at +15. Neither the old
// +30 kg nor the initially failed +20 kg is safe to use as a fresh trial.
{
 let s=ready
 for(let w=5;w<=16;w++){
  const x=chin(s,w)
  if([10,11,12,13,14].includes(w))assert.equal(x.loadKg,15,'W'+w)
  s=logweek(s,w,c=>{
   if(c.id===w+'-2-0'&&c.x.loadKg>15&&![8,15,16].includes(w))miss(c)
  })
  if(w%4===0)s=review(s,w+1).next
 }
 assert.equal(chin(s,1).loadKg,15,'Only proven full sets earn a carry')
}

// Legacy data can include a normal visit incorrectly based on the 2×2 load.
const legacy=logweek(structuredClone(recovered),3)
const old=legacy.logs['3-0-0']
old.snapshot.loadKg=old.snapshot.model.next=20
old.actualLoad=old.modelValue='20'
old.snapshot.note='+20 kg · Overhand fixed bar'
for(const r of old.sets){r.value=20;r.systemKg=110}
assert.deepEqual(dose(primary(review(logweek(legacy,4),5).next,5)),[3,3,30])

// Rollover is bound to the exact exercise and slot, within equipment limits.
const carry=(kg,n='Weighted pull-up')=>({...start(),adaptiveCarry:{weighted:{'0-0':{n,kg}}}})
for(const kg of [-2.5,NaN,135])assert.equal(primary(carry(kg),1).loadKg,30)
assert.equal(primary(carry(32.5,'Weighted chin-up'),1).loadKg,30)
assert.deepEqual(work(carry(35),1).map(x=>x.loadKg),[35,20])
assert.equal(primary(logweek(carry(35),1),2).loadKg,35)
assert.equal(primary(carry(0),1).loadKg,0)
console.log('Reserve, recovery, caps, symptom and failed-attempt safety, legacy logs and rollover passed')
