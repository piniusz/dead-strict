// Read-time regression. Old v2 logs have measurements and reference values
// but no standardSet, and a false setupVerified even for perfect matches.
import assert from 'node:assert/strict'
import {api,fixture,logweek,progress,review} from './helpers/training.mjs'
import {doseLedger,outcomeLedger} from '../scripts/learning-node.mjs'

const options={push:'wall',pull:'pullup',p:2,q:3,days:3,side:false,arms:false,rings:false}
const original=fixture(options)
original.effortAdjustments=true
const items=api.movements(original,1)
const pull=items.find(t=>t.name==='Weighted pull-up'),wall=items.find(t=>t.name==='Wall HSPU partials')
const box=items.find(t=>t.name==='Box HSPU')
const saved=progress(original,1)
for(const log of Object.values(saved.logs))delete log.standardSet
for(const result of Object.values(saved.tests[1]))result.setupVerified=false
const fresh=(s,t)=>({...structuredClone(s.tests[1][t.key]),max:s.tests[1][t.key].max+1,date:'2026-09-02'})
const decision=(s,t,r=fresh(s,t))=>api.decision(s,t,5,r,'test')
const ledgerRow=(s,key)=>doseLedger(s).flatMap(d=>d.records).find(r=>r.key===key)
const point=(s,key)=>api.trainingPoints(s).find(p=>p.id===key)
const id=t=>'3-'+t.tracks[0]
const baseline=JSON.stringify(saved)
for(const t of items){
 const key=id(t)
 assert.equal(decision(saved,t).action,'Advance')
 assert.equal(point(saved,key).reason,'')
 assert.equal(ledgerRow(saved,key).capacity.reason,null)
}
assert.equal(JSON.stringify(saved),baseline,'reading old logs must not stamp or rewrite them')
for(const [t,k,other,reason] of [[wall,'hands','wide',/hand/i],[box,'feet','higher',/foot/i],
 [pull,'implement','Vest',/implement/i],[pull,'support','other',/support/i]]){
 const key=id(t)
 for(const absent of ['test','retest','set','all']){
  const s=structuredClone(saved),a=s.logs[key]
  const r=fresh(s,t)
  if(['test','all'].includes(absent)){
   delete s.tests[1][t.key].setupValues[k]
   delete a.snapshot.reference[k]
  }
  if(['retest','all'].includes(absent))r.setupValues[k]=''
  if(['set','all'].includes(absent))a.sets[0].setup[k]=' '
  assert.equal(api.compareTest(s.tests[1][t.key],r,s.c),t===pull?4:1)
  assert.equal(decision(s,t,r).action,'Advance',k+' omitted on '+absent)
  assert.equal(ledgerRow(s,key).capacity.reason,null)
  assert.equal(api.fitModel(s,api.modelSpec(s,t,r)).clean.some(p=>p.id===key),true)
 }
 const s=structuredClone(saved),a=s.logs[key]
 const r=fresh(s,t)
 r.setupValues[k]=other
 assert.equal(decision(s,t,r).action,'Repeat')
 assert.match(decision(s,t,r).reason,reason)
 assert.equal(api.compareTest(s.tests[1][t.key],r,s.c),null)
 a.standardSet='on'
 a.sets.at(-1).setup[k]=other
 assert.match(api.measuredSetsIssue(a,true),reason)
 assert.doesNotMatch(decision(s,t).reason,/restore the tested load/i)
 assert.doesNotMatch(decision(s,t).reason,/fewer than two|need two recovered weeks/i)
 assert.match(decision(s,t).reason,/W3 · Day \d/)
 assert.equal(decision(s,t).action,'Repeat')
 assert.match(ledgerRow(s,key).capacity.reason,reason)
 assert.match(point(s,key).reason,reason)
}
console.log('Saved logs count without confirmation. Optional blanks match and recorded changes hold review and learning.')

for(const [t,change,reason] of [[wall,1,/depth/i],[wall,-1,/depth/i],[pull,-2.5,/load/i],[pull,2.5,/load/i],[box,2.5,/load/i]]){
 for(const all of [false,true]){
  const s=structuredClone(saved),key=id(t),a=s.logs[key]
  for(const z of all?a.sets:[a.sets.at(-1)]){
   z.value+=change
   if(z.systemKg)z.systemKg+=change
  }
  if(all){
   a.modelValue=String(a.sets[0].value)
   if(t!==wall)a.actualLoad=a.modelValue
  }
  a.standardSet='on'
  const result=decision(s,t)
  const harder=t===wall?change<0:change>0
  assert.equal(api.verdict(a),harder?'Progress':'Hold')
  if(harder){
   assert.equal(api.measuredSetsIssue(a,true),'')
   assert.deepEqual(result,decision(saved,t),'harder work earns exactly the prescribed step')
  }else{
   assert.equal(result.action,'Repeat')
   assert.match(result.reason,reason)
   assert.equal(result.doseTest.max,s.tests[1][t.key].max)
  }
  assert(!ledgerRow(s,key).standard)
  assert.equal(point(s,key).error,null)
 }
}
for(const [k,v,reason] of [['shortRest',true,/rest/i],['setupChanged',true,/setup/i],
 ['supportUsed','extra band',/support/i],['importPending',true,/import/i]]){
 const s=structuredClone(saved)
 s.logs[id(pull)][k]=v
 assert.match(decision(s,pull).reason,reason)
}
console.log('Harder sets earn normal credit. Easier sets, assistance, setup changes, short rests and imports still hold.')

// Exercise the signed range in both directions. Keep harder work separate
// from a new test or an extra calibration step.
{
 const deficit=fixture({...options,handHeight:20,wallLimit:16},{[wall.name]:{depth:-8,handHeight:20}})
 const floor=logweek(fixture(options,{[wall.name]:{depth:1}}),1,c=>{
  if(c.x.n===wall.name)c.rows.at(-1).value=0
 })
 const touch=floor.logs['1-'+wall.tracks[0]]
 assert.equal(touch.sets.at(-1).setup.direction,'Floor')
 assert.equal(api.evidenceIssue(floor,wall,touch,1),'')
 touch.sets.at(-1).setup.direction='Raised target'
 assert.equal(api.evidenceIssue(floor,wall,touch,1),'','a saved zero target still reaches the floor')
 const full=fixture({...options,p:3})
 const fullWall=api.movements(full,1).find(t=>t.name==='Full-ROM wall HSPU')
 for(const [initial,t,key] of [[deficit,wall,'value'],[original,box,'boxDepth'],[full,fullWall,'fullDepth']]){
  let s=structuredClone(initial)
  s.effortAdjustments=true
  for(let w=1;w<=3;w++)s=logweek(s,w,c=>{
   if(c.x.testKey!==t.key)return
   c.f={}
   for(const r of c.rows.slice(0,w===2?1:c.rows.length))(key==='value'?r:r.setup)[key]+=w%2+1
  })
  const a=s.logs[id(t)]
  assert.equal(api.verdict(a),'Progress')
  assert.equal(api.measuredSetsIssue(a,true),'')
  assert.equal(api.decision(s,t,5,null,'keep').action,'Advance',key)
  const r=a.sets.at(-1),actual=key==='value'?r:r.setup
  const target=key==='value'?a.snapshot.model.next:a.snapshot.reference[key]
  if(key==='value'){
   actual[key]=17
   assert.match(api.evidenceIssue(s,t,a,3),/wall deficit limit/)
  }
  actual[key]=target-1
  assert.equal(api.verdict(a),'Hold')
  assert.equal(api.decision(s,t,5,null,'keep').action,'Repeat')
 }
}
{
 const s=structuredClone(saved),a=s.logs[id(pull)]
 const [first,second]=a.sets
 first.value+=2.5
 first.systemKg+=2.5
 a.actualLoad=a.modelValue=String(first.value)
 a.setLoads=a.sets.map(r=>r.value)
 assert.equal(decision(s,pull).action,'Advance')
 a.setLoads[1]--
 assert.match(decision(s,pull).reason,/individual set loads/)
 delete a.setLoads
 first.setup.grip='Rings'
 assert.match(decision(s,pull).reason,/grip/i)
 first.setup.grip=a.snapshot.grip
 second.value-=2.5
 second.systemKg-=2.5
 assert.equal(api.verdict(a),'Hold')
 assert.equal(decision(s,pull).action,'Repeat','a heavier first set cannot offset a lighter one')
}
console.log('Deficit, Box and full-ROM depth, equipment ceilings and mixed loads checked against every set.')

{
 let s=structuredClone(original)
 for(let w=1;w<=3;w++)s=logweek(s,w,c=>{
  for(const r of c.rows)r.value+=c.depth?-2:2.5
  c.f={}
 })
 for(const t of items){
  const credit=state=>{
   const {good,verified,qualifying,eligible}=api.reviewEvidence(state,t,5)
   return {good,verified,qualifying,eligible}
  }
  assert.deepEqual(credit(s),credit(saved),t.name+' review credit')
  assert.deepEqual(decision(s,t),decision(saved,t))
 }
 assert.equal(api.reviewEvidence(s,wall,5).eligible,true)
 const wallTest=api.sessionWeek(s,4).flatMap(d=>d.benchmarks).find(b=>b.t.name===wall.name)
 assert.equal(api.wallNext(s,wall,wallTest.a),s.tests[1][wall.key].depth-1)
}

{
 const s=structuredClone(saved),key='4-'+items.indexOf(pull)
 const r={...fresh(s,pull),week:4,day:1,confirmed:true,mode:'test',testRir:'2',point:null}
 r.setupValues.implement=''
 s.benchmarks={[key]:r}
 assert.equal(point(s,key).capacity,r.max+2)
 assert.equal(outcomeLedger(s)[0].retests[0].reps,r.max+2)
 r.setupValues.implement='Vest'
 r.setupVerified=true
 assert(!point(s,key))
 assert.equal(outcomeLedger(s)[0].retests[0].reps,null)
 delete r.setupValues.implement
 r.kg-=2.5
 assert.equal(decision(s,pull,r).action,'Repeat')
 assert(!point(s,key))
 r.kg+=2.5
 r.confirmed=false
 assert(!point(s,key))
}
{
 const s=progress(original,1,2)
 const cards=()=>api.plan(s,3)[0].list.find(x=>x.n===pull.name)
 for(const w of [1,2]){
  const a=s.logs[w+'-0-1']
  delete a.standardSet
  a.firstRir='3';a.lastRir='1'
  for(const r of a.sets)r.setup.implement=''
 }
 assert.equal(cards().adjustment.kind,'range')
 for(const w of [1,2])s.logs[w+'-0-1'].lastRir='4'
 assert(cards().stepUp)
 const accepted=api.chooseStepUp(s,cards().id,cards().stepUp.key,'rep')
 const attempted=logweek(accepted,3,c=>{
  if(c.x.n!==pull.name||!c.x.originalTarget)return
  for(const r of c.rows)r.reps=c.x.originalTarget.r
  c.rows.at(-1).reps--
  c.rows.at(-1).value-=2.5
  c.f={}
 })
 assert.equal(api.verdict(attempted.logs[id(pull)]),'Hold')
 assert.equal(decision(attempted,pull).action,'Repeat')
 assert.match(decision(attempted,pull).reason,/Load below/)
 s.logs['2-0-1'].sets.at(-1).value-=2.5
 assert(!cards().stepUp)
 s.logs['2-0-1'].lastRir='1'
 assert(!cards().adjustment)
}
console.log('Cached retests, dose ledger, effort changes and step-ups all read the measured sets')

// A mismatched W4 retest is history, not the setup for W5–8. A clean
// follow-up block must be able to advance without editing that old result.
for(const [t,change,reason] of [
 [pull,a=>{a.grip=a.setupValues.grip='Underhand fixed bar'},/grip/i],
 [pull,a=>{a.kg-=5},/load/i],
 [pull,a=>{a.setupValues.implement='Vest'},/implement/i],
 [wall,a=>{a.depth+=2},/depth/i],
 [box,a=>{a.vest+=5},/vest/i]
]){
 const r=review(structuredClone(saved),5,(a,lift)=>{
  if(lift.key===t.key){a.setupValues={...a.setupValues};change(a)}
 })
 const held=r.reviews[t.key]
 assert.equal(held.action,'Repeat')
 assert.equal(held.delta,null)
 assert.match(held.reason,reason)
 let s=r.next
 const unverified=structuredClone(s.tests[5][t.key])
 const base=saved.tests[1][t.key]
 assert.notDeepEqual(unverified,base)
 for(let w=5;w<=7;w++)s=logweek(s,w,c=>{c.f={}})
 const scheduled=api.sessionWeek(s,8).flatMap(d=>d.benchmarks).find(b=>b.t.key===t.key)
 for(const field of ['grip','kg','depth','vest','setupValues'])assert.deepEqual(scheduled.a[field],base[field])
 const again={...structuredClone(base),date:'2026-10-25',max:base.max+1}
 const result=api.decision(s,t,9,again,'test')
 assert.equal(result.action,'Advance',result.reason)
 assert.deepEqual(s.tests[5][t.key],unverified)
}
console.log('After a mismatched retest, the retained setup counts in the next block and week 9 can advance')

// Only the pending rows differ between runs. Re-read the completed sets
// without relying on an offer flag or changing the prescription.
function backoffBlock(accept,missWeeks,index=0){
 let s=structuredClone(original)
 const grades=[],doses=[],tr=pull.tracks.at(-1)
 for(let w=1;w<=3;w++){
  const key=w+'-'+tr
  const c=api.trackItems(s,w,2).find(c=>c.id===key)
  doses.push([c.x.s,c.target,c.val])
  for(const row of c.rows.slice(0,index+1))row.done=true
  if(missWeeks.includes(w))c.rows[index].reps--
  else c.rows[index].rir='1'
  const offer=api.remainingLoad(s,{w,cards:[c]},c)
  assert.equal(!!offer,missWeeks.includes(w))
  s=logweek(s,w,card=>{
   if(card.id!==key)return
   card.f={}
   card.rows[index].reps=c.rows[index].reps
   if(!offer)card.rows[index].rir='1'
   if(offer&&accept)for(const j of offer.pending)card.rows[j].value=offer.kg
  })
  const a=s.logs[key]
  if(accept&&offer)assert(a.sets.at(-1).value<a.sets[index].value)
  grades.push(api.verdict(a,s,key))
 }
 return {grades,doses,review:decision(s,pull)}
}
for(const weeks of [[],[1],[1,2],[3]]){
 const ignored=backoffBlock(false,weeks)
 assert.deepEqual(backoffBlock(true,weeks),ignored)
 if(weeks.length===2){
  assert.deepEqual(ignored.grades.slice(0,2),['Repeat','Reduce'])
  assert.deepEqual(ignored.doses[2],[2,2,22.5])
  assert.equal(ignored.review.action,'Repeat')
 }else if(!weeks.length)assert.equal(ignored.review.action,'Advance')
}
assert.deepEqual(backoffBlock(true,[1,2],1),backoffBlock(false,[1,2],1))
console.log('Planned misses grade Repeat then Reduce with or without the offer. Week 3 and review decisions match.')

// The day-three target here is +25 kg at 90 kg bodyweight.
{
 const base=fixture(options,{[pull.name]:{kg:22.5}})
 const tr=pull.tracks.at(-1),key=w=>w+'-'+tr
 const strength=(s,w=3)=>api.plan(s,w)[2].list.find(x=>x.track===tr)
 const dose=x=>[x.s,x.r,api.loadOn(x)]
 function run(events){
  let s=structuredClone(base)
  s.effortAdjustments=true
  for(const [i,event] of events.entries())s=logweek(s,i+1,c=>{
   if(c.id!==key(i+1)||!event)return
   c.f={}
   c.rows[0].reps--
   if(event==='extra')c.rows[0].value+=2.5
   if(event==='different')c.rows[1].value+=2.5
   if(event==='form')c.f.form=true
   if(event==='pain')Object.assign(c.f,{pain:true,location:'Shoulder',painScore:1})
   if(event==='failed'){c.rows.at(-1).done=false;c.f.stop='Failed'}
   if(event==='zero')c.rows[0].reps=0
  })
  return s
 }
 const grades=s=>[1,2,3].map(w=>api.verdict(s.logs[key(w)],s,key(w)))
 const misses=run(['miss','different'])
 assert.deepEqual(dose(strength(run([null,null]))),[4,3,25])
 assert.deepEqual(grades(misses).slice(0,2),['Repeat','Reduce'])
 assert.deepEqual(dose(strength(misses)),[2,2,17.5])
 assert.equal(api.trackItems(misses,3,2).find(c=>c.id===key(3)).val,17.5)
 assert.match(api.liftScript(misses,[3]).script,/2x2 17\.5kg/)
 assert.deepEqual(dose(strength({...misses,c:{...misses.c,increment:1.25}})),[2,2,16.25])
 assert.equal(api.loadOn(strength({...misses,weighIns:{3:92}})),15)
 assert.equal(strength({...misses,c:{...misses.c,stationKg:107}}).s,0)
 assert.equal(api.loadOn(strength({...misses,readiness:{'3-2':'light'}})),0)
 assert.equal(api.loadOn(strength(misses,4)),0)
 for(const event of ['form','pain','failed','zero']){
  const s=run([event])
  assert.equal(grades(s)[0],'Reduce',event)
  assert.equal(api.loadOn(strength(s,2)),0,event)
 }
 const held=run(['extra','extra','miss'])
 assert.deepEqual(grades(held),['Hold','Hold','Repeat'])
 assert.deepEqual(dose(strength(held)),[4,2,25])
 assert.equal(decision(held,pull).action,'Repeat','a held session earns no credit')
 assert.deepEqual(grades(run(['miss','extra','miss'])),['Repeat','Hold','Reduce'])
 const earned=run([null,null,'extra']),a=earned.logs[key(3)]
 assert.equal(api.verdict(a),'Hold')
 assert.match(api.verdictLabel(a),/extra weight/)
 assert.equal(decision(earned,pull).action,'Advance','a held attempt preserves two clean weeks')
 assert.equal(api.verdict({...a,stopReason:'Failed'}),'Reduce')
 assert.equal(api.verdict({...a,form:'no'}),'Reduce')
 assert.equal(api.verdict({...a,joints:'worse'}),'Pause')
 assert.equal(api.verdict({...a,joints:''}),'Morning check')
 const summary={...a,sets:undefined,setLoads:a.sets.map(r=>r.value)}
 assert.equal(api.verdict(summary),'Hold')
 summary.setLoads.reverse()
 assert.equal(api.verdict(summary),'Repeat')
 a.shortRest=true
 assert.equal(decision(earned,pull).action,'Repeat','other flags still apply')
}
for(const [config,name,initial,reduced] of [
 [{pull:'chin',q:3},'Weighted chin-up',25,17.5],
 [{push:'dip',p:3},'Weighted dip',22.5,15],
 [{vest:15,vestStep:1},'Box HSPU',15,7],
 [{vest:15,fixedVest:true},'Box HSPU',15,0]
]){
 let s=fixture({...options,...config},{[name]:name==='Box HSPU'?{vest:15}:{kg:22.5}})
 const load=w=>api.trackItems(s,w,2).find(c=>c.x.n===name).val
 assert.equal(load(1),initial)
 for(let w=1;w<=2;w++)s=logweek(s,w,c=>{
  if(c.x.n===name&&c.id.startsWith(w+'-2-'))c.rows[0].reps--
 })
 assert.equal(load(3),reduced,name)
}
console.log('Rep-only reductions use combined mass. A miss at extra weight neither earns credit nor adds a strike.')

{
 const grade=(a,v)=>assert.equal(api.verdict(a),v,api.verdictLabel(a))
 const log=t=>structuredClone(saved.logs[id(t)])
 for(const [t,key,value] of [[pull,'value',0],[pull,'assistance','Band'],[pull,'range','Partial'],
  [box,'boxDepth','4'],[box,'assistance','More'],[wall,'value',15]]){
  const a=log(t),r=a.sets.at(-1),obj=key==='value'?r:r.setup,old=obj[key]
  obj[key]=value
  grade(a,'Hold')
  grade({...a,joints:''},'Morning check')
  grade({...a,joints:'worse'},'Pause')
  grade({...a,form:'no'},'Reduce')
  assert.match(api.verdictLabel(a),/^Hold · (Load|Box|Easier|More|Partial)/)
  obj[key]=old
  grade(a,'Progress')
 }
 const a=log(wall)
 a.snapshot.model={...a.snapshot.model,partial:false,next:8}
 for(const r of a.sets){
  r.value=8;r.unit='Deficit cm';r.setup.direction='Deficit'
 }
 grade(a,'Progress')
 a.sets[0].value=7
 grade(a,'Hold')
 a.sets[0].value=8
 a.sets[0].setup.direction='Raised target'
 a.sets[0].unit='Target cm'
 grade(a,'Hold')
 const p=log(pull)
 p.sets.at(-1).value-=2.5
 assert.match(api.verdictLabel({...p,stopReason:'Pain',discomfort:1,location:'Shoulder'}),/^Hold · Stopped for pain/)
 p.sets[0].reps--
 p.actual=p.sets.map(r=>r.reps).join(', ')
 p.complete='no'
 grade(p,'Repeat')
 grade({...p,stopReason:'Failed'},'Reduce')
 p.sets.at(-1).value+=2.5
 p.sets[0].reps++
 p.actual=p.sets.map(r=>r.reps).join(', ')
 p.complete='yes'
 p.lastRir='5+'
 p.sets.push({...p.sets.at(-1),number:p.sets.length+1,value:0})
 grade(p,'Progress')
 delete p.sets
 p.setLoads=Array(p.snapshot.s).fill(+p.actualLoad)
 p.setLoads[1]-=2.5
 grade(p,'Hold')
 delete p.setLoads
 p.actualLoad='0'
 grade(p,'Hold')
}
console.log('An easier counted set holds the grade, including signed depth, changed assistance and archived loads')
