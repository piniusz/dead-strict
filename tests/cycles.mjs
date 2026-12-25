// Publicly reproducible simulations. No user workouts or external services.
import assert from 'node:assert/strict'
import {api,levels,cfg,fixture,dates,logday,logweek,progress,review,fill} from './helpers/training.mjs'
let days=0,plans=0,blocks=0,projections=0,results={}
const config={push:'wall',pull:'pullup',p:2,q:3,days:3}
for(const option of [...levels.map(o=>cfg(o.id,o.level,3)),
 ...[2,3,4].flatMap(days=>[
  {...config,days},{...config,days,pull:'chin'},{...config,days,push:'dip',p:3},
  {...config,days,push:'planche',p:4,pull:'lever',q:4},
  {...config,days,push:'ninety',p:3,pull:'one',q:2}
 ])]){
 let s=fixture(option)
 s.effortAdjustments=true
 s.cycleId='cycle-'+plans
 for(let from=1;from<=13;from+=4){
  const before=JSON.stringify(s)
  assert.equal(api.activeStart(s),from)
  const exported=api.liftScript(s,[from,from+1,from+2,from+3])
  assert(!exported.script.match(/undefined|NaN|Infinity/))
  assert(!exported.script.includes('## Separate test'))
  assert.equal(JSON.stringify(s),before)
  projections+=4
  for(let week=from;week<from+3;week++){
   s.week=week
   const daysNow=api.sessionWeek(s,week)
   for(let day=0;day<s.c.days;day++){
    const workout=daysNow[day]
    assert.ok(Number.isInteger(workout.time)&&workout.time>=0&&workout.time%5===0)
    const cards=api.trackItems(s,week,day)
    for(const c of cards){
     assert(Number.isFinite(c.target)&&c.target>0)
     assert(c.x.s>0&&!c.x.untested&&!c.x.paused)
     assert(!/\bNaN\b|undefined/.test(c.x.note))
     if(c.x.key)assert(!api.equipmentIssue(s,c.x.n,week,c.rows[0]))
    }
    s=logday(s,week,day,cards);days++
   }
  }
  s.week=from+3
  const measurements=structuredClone(s.logs)
  const r=review(s,from+4,'flat')
  for(const [key,d] of Object.entries(r.reviews)){
   assert(!['Pause','Skip'].includes(d.action),JSON.stringify({option,key,d}))
   assert(!d.reviewHold||d.doseTest)
   results[d.action]=(results[d.action]||0)+1
  }
  assert.deepEqual(s.logs,measurements)
  if(from===13){
   assert(r.archive)
   assert.equal(r.next.week,1)
   assert.equal(Object.keys(r.next.logs).length,0)
  }else{
   assert.equal(r.next.week,from+4)
   assert.deepEqual(r.next.logs,measurements)
  }
  s=r.next
  s.evidenceVersion=2
  blocks++
 }
 plans++
}
console.log({plans,blocks,days,projections,results})
{
 const s=progress(fixture(config),1)
 const t=api.movements(s,1).find(t=>t.name==='Wall HSPU partials')
 const tr=t.tracks[0]
 const late=()=>api.effortReplay(s,t,5,'2026-10-25').slots.find(x=>x.tr===tr)
 for(const i of [1,2,3]){
  const a=s.logs[i+'-'+tr]
  a.firstRir=a.lastRir='2';a.snapshot.rir=2
 }
 const a=s.logs['3-'+tr],b=s.logs['2-'+tr]
 assert.equal(late().code,'steady')
 a.firstRir='0';assert.equal(late().code,'first')
 a.firstRir='2';a.lastRir='1'
 assert.equal(late().code,'late');assert(!late().repeat)
 b.lastRir='1';assert(late().repeat)
 b.sets[0].setup.hands='different';assert(!late().repeat)
 a.firstRir='';assert.equal(late().code,'uncertain')
 const gap=api.interruptionReview(s,t,'2026-10-25')
 assert(gap.elapsed>=21&&!gap.reason)
 const messages=new Set()
 for(const answer of ['trained','off','restricted']){
  s.gapChecks={[t.key]:{answer,since:gap.latest}}
  const saved=JSON.stringify(s)
  messages.add(api.effortReplay(s,t,5,'2026-10-25').gap.action)
  assert.equal(JSON.stringify(s),saved)
 }
 assert.equal(messages.size,3)
 console.log('Effort separation, repeated late drop, changed setup, training gaps and no prescription writes passed')
}
{
 const exact=[{s:5,rest:3},{s:5,rest:1.5}]
 assert.equal(api.sessionMinutes(exact),30)
 assert.equal(api.sessionMinutes([...exact,{s:1,rest:1}]),35)
 const s=fixture(config),days=api.plan(s,1)
 for(let i=0;i<days.length;i++){
  const result=api.setTimeBudget(s,1,i,30)
  if(!result)continue
  const limited=api.plan(result,1)[i]
  for(const [j,x] of days[i].list.entries()){
   const y=limited.list[j]
   if(y.optionalOff&&!x.optionalOff){assert(x.slot&&x.auxId);continue}
   assert.deepEqual([x.s,x.r,x.rest],[y.s,y.r,y.rest])
  }
 }
 console.log('Exact 30-minute boundary, genuine overrun and preservation of assistance and rest passed')
}
