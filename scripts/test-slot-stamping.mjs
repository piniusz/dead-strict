import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {catalog} from '../web/catalog.js'
import {wallPartialSlots as slots,slotPurposes} from '../web/learning-variations.js'
import * as layer from './learning-node.mjs'
import {reviewModel,reviewHTML} from '../web/learning-review.js'
import {shadowSwap} from '../web/learning-shadow.js'
import {safety} from './simulator/calibration.mjs'

const source=file=>readFileSync('web/'+file+'.js','utf8')
const bindings=source('learning-ui').match(/const rules=({[^}]+})/)[1]
const code=['engine','workouts','sync','pathways','coach','integrations','track'].map(source).join('\n')
const api=new Function(code.split('function trackCommit(')[0]+`
  const localDate=()=>'2026-03-03'
  return {defaults,testsFor,boxDay,trackItems,trackResult,morningResult,plan,feedbackRecord,
    saveExercise,rules:${bindings}}
`)()

function fixture(options={}) {
  const c={...api.defaults,kg:100,rehab:false,pull:'none',stationKg:200,...options}
  const tests={}
  for(const t of api.testsFor(c)) {
    const test={bw:100,max:6,date:'2026-01-03'}
    if(t.weighted)Object.assign(test,{kg:30,grip:'Overhand fixed bar'})
    if(api.boxDay(t))Object.assign(test,{vest:0,max:api.boxDay(t)==='volume'?8:6})
    if(t.name==='Wall HSPU partials')test.depth=c.block
    tests[t.key]=test
  }
  return {c,week:1,checks:{},logs:{},reviews:{},tests:{1:tests},boxSetup:'heels on tape',
    learning:{jointCaps:{shoulder:100,elbow:100,wrist:100}}}
}
function manual(s,id,fields) {
  const [w,i,j]=id.split('-').map(Number)
  const x=api.plan(s,w)[i].list[j]
  const old=s.logs[id]||s.imported?.[id]||{}
  api.saveExercise(s,id,api.feedbackRecord(x,fields,old))
}
const identity=({goalId,stageId,slotId,slotPurpose})=>({goalId,stageId,slotId,slotPurpose})
function recordDay(s,w,i,mode) {
  const date=new Date(Date.UTC(2026,0,5+7*(w-1)+2*i)).toISOString().slice(0,10)
  const cards=api.trackItems(s,w,i)
  for(const card of cards) {
    const shallow=card.x.model?.key.startsWith('box-volume')
    card.f.first='3'
    card.f.last='3'
    for(const row of card.rows){
      row.done=true
      if(card.x.model)row.reps=shallow?7+(w-1)%4:6
      if(card.x.slot && card.x.slot!=='chest' && row.value==='')row.value=10
    }
  }
  if(mode==='track'){
    const draft=structuredClone({cards,date,w,i})
    return api.morningResult(api.trackResult(s,draft),date)
  }
  for(const {id,x,rows} of cards) {
    if(!x.id&&!x.auxId)continue
    const fields={workoutDate:date,actual:rows.map(r=>r.reps).join(', '),complete:'yes',slow:'no',
      form:'yes',joints:'ok',lastRir:'3',discomfort:'0'}
    if(x.model)Object.assign(fields,{firstRir:'3',standardSet:'on'})
    fields[x.model?.kind==='depth'?'modelValue':'actualLoad']=String(rows[0].value)
    manual(s,id,fields)
  }
  return s
}
function blocks(mode,options={},repeat=true) {
  let s=fixture(options)
  for(const w of [1,2,3,5,6,7]){
    s.week=w
    if(w===5){
      s.tests[5]=structuredClone(s.tests[1])
      // A repeated training stage generates the same loading wave.
      if(repeat)s.reviews[5]=Object.fromEntries(Object.keys(s.tests[5]).map(k=>[k,{action:'Repeat',stage:0}]))
    }
    for(let i=0;i<s.c.days;i++)s=recordDay(s,w,i,mode)
  }
  return s
}
const answers={equipment:true,schedule:true,recovered:true,trial:true,reps:'5',reserve:'2',targetCm:'16'}
const date='2026-03-02'
for(const mode of ['track','manual']) {
  const s=blocks(mode)
  const model=reviewModel(s,api.rules,date,answers)
  assert.equal(s.c.arms,true)
  const pressdowns=model.rows.filter(r=>r.id==='pressdown')
  assert.ok(pressdowns.length>0 && pressdowns.every(r=>r.firstRir==null && !r.standard))
  const legacy=structuredClone(s)
  for(const a of Object.values(legacy.logs)){
    for(const key of Object.keys(slots.wall))delete a.snapshot[key]
  }
  assert.match(reviewModel(legacy,api.rules,date,answers).decision.reason,/lack recorded primary/)
  assert.equal(model.nextWeek,9)
  assert.doesNotMatch(model.decision.reason,/lack recorded primary/)
  assert.ok(model.checks?.some(x=>x.id==='box-bottom-pause'),model.decision.reason)
  assert.deepEqual(model.rows,layer.doseLedger(s).flatMap(d=>d.records))
  assert.deepEqual(model.recent,layer.outcomeLedger(s))
  assert.deepEqual(model.reports,layer.fatigueReport(s))
  assert.equal(model.recent.length,2)
  for(const period of model.recent){
    assert.equal(period.costs.budget,'within budget')
    assert.equal(period.lifts.length,3)
    for(const lift of period.lifts){
      assert.deepEqual(lift.flags,[])
      assert.equal(lift.healthyWeight,1)
      assert.equal(lift.samples.length,3)
    }
  }
  for(const r of model.rows)assert.ok(r.variation?.valid,r.id)
  for(const a of Object.values(s.logs)){
    const v=identity(a.snapshot)
    assert.ok(Object.values(v).every(Boolean)&&slotPurposes.includes(v.slotPurpose),a.snapshot.n)
    if(a.aux)assert.equal(v.slotPurpose,'accessory')
  }
  for(const week of [1,5]){
    for(const [i,slot] of [slots.wall,slots.shallow,slots.deep].entries()){
      const a=s.logs[week+'-'+i+'-0']
      assert.deepEqual(identity(a.snapshot),slot)
      assert.equal(a.firstRir,'3')
      assert.ok(!('targetCm' in a.snapshot))
    }
  }
  const decision=shadowSwap(layer,s,{date,nextWeek:9,bw:100,
    safety:{...safety,recovered:true,symptomsClear:true,overBudget:false,fixedSchedule:true,cableAvailable:true},
    trial:{active:false,exitReviewed:true,cooldownBlocks:0},
    options:[{slot:slots.deep,variationId:'box-bottom-pause',equipmentConfirmed:true,reps:5,reserve:2}]})
  for(const result of [model.decision,decision]){
    assert.equal(result.status,'shadow',result.reason)
    assert.equal(result.proposal.variation.id,'box-bottom-pause')
    assert.deepEqual(result.proposal.slot,slots.deep)
    assert.deepEqual(result.proposal.weeklySets,[3,4,3])
  }
  assert.match(reviewHTML(model,answers),/3 \/ 4 \/ 3 sets/)
  // An advancing stage changes the wave. Keep the existing safety and evidence gates.
  assert.equal(reviewModel(blocks(mode,{arms:false},false),api.rules,date,answers).decision.status,'keep')
  const noArms=reviewModel(blocks(mode,{arms:false}),api.rules,date,answers)
  assert.equal(noArms.decision.status,'shadow')
  for(const [i,{week,loads}] of model.decision.proposal.jointReview.weeks.entries()){
    const work=pressdowns.filter(r=>r.week===week)
    assert.equal(work.length,2)
    for(const joint of ['elbow','wrist']){
      const extra=work.reduce((total,r)=>total+r.jointUnits*r.weights[joint],0)
      assert.ok(extra>0)
      const baseline=noArms.decision.proposal.jointReview.weeks[i].loads[joint]
      for(const field of ['before','after'])assert.ok(Math.abs(loads[joint][field]-baseline[field]-extra)<1e-9)
    }
  }
}
for(const days of [2,3,4])for(const pull of ['chin','pullup']){
  const s=fixture({days,pull,q:3})
  const cards=Array.from({length:days},(_,i)=>api.trackItems(s,1,i)).flat()
  const boxes=cards.filter(c=>c.x.n==='Box HSPU')
  assert.deepEqual(boxes.map(c=>c.x.logSlot),days===3?[slots.shallow,slots.deep]:[slots.deep])
  const weighted=cards.filter(c=>c.x.n.startsWith('Weighted '))
  assert.deepEqual(weighted.map(c=>c.x.logSlot.slotPurpose),['secondary-volume','primary'])
  assert.equal(weighted[1].x.logSlot.goalId,pull==='chin'?'chin-up':'pull-up')
  for(const {x} of cards.filter(c=>c.x.slot))assert.equal(x.logSlot.slotPurpose,'accessory')
}
for(const [options,name] of [
  [{push:'dip',p:3},'Weighted dip'],[{push:'planche'},'Tuck planche'],
  [{push:'hand'},'Wall heel pulls'],[{push:'ninety'},'Freestanding HSPU'],
  [{pull:'lever'},'Advanced tuck front lever'],[{pull:'one'},'Assisted one-arm pull-up']
]){
  const s=fixture(options)
  assert.equal(api.trackItems(s,1,0).find(c=>c.x.n===name)?.x.logSlot?.slotPurpose,'primary',name)
}
for(const mode of ['manual','track']){
  const s=recordDay(fixture(),1,0,mode)
  const id='1-0-0', old=structuredClone(s.logs[id])
  const full=recordDay(fixture({p:3}),1,0,mode).logs[id]
  assert.deepEqual(identity(full.snapshot),{...slots.wall,stageId:'full'})
  assert.equal(full.snapshot.n,'Full-ROM wall HSPU')
  const graduated=structuredClone(s)
  graduated.logs['5-0-0']={...full,workoutDate:'2026-02-02'}
  const primaries=layer.doseLedger(graduated).flatMap(d=>d.records)
    .filter(r=>r.variation?.slotPurpose==='primary')
  assert.deepEqual(primaries.map(r=>r.variation.stageId),['partials','full'])
  for(const row of primaries)assert.notEqual(row.capacity?.reason,'Conflicting stage slot')
  s.c.p=3
  manual(s,id,{actual:'2',complete:'yes'})
  assert.deepEqual(s.logs[id].snapshot,old.snapshot)
  for(const key of Object.keys(slots.wall))delete old.snapshot[key]
  for(const legacy of [old,{actual:'1'}])for(const source of ['logs','imported']){
    const history=fixture()
    history[source]={[id]:structuredClone(legacy)}
    manual(history,id,{actual:'1',complete:'yes'})
    assert.ok(!('slotId' in history.logs[id].snapshot))
    if(legacy.snapshot)assert.deepEqual(history.logs[id].snapshot,legacy.snapshot)
  }
  const returning=recordDay(fixture({pull:'chin',rehab:true,returnStep:1}),1,0,mode)
  const chin=Object.values(returning.logs).find(a=>a.snapshot.n==='Strict chin-up')
  assert.equal(chin.snapshot.slotId,'pull-volume')
  assert.ok(Object.values(returning.logs).every(a=>!a.snapshot.rehab))
  assert.deepEqual(identity(returning.logs[id].snapshot),slots.wall)
}
for(const entry of catalog.filter(e=>e.returnOnly||e.pattern==='rehab')){
  const s=fixture({pull:'pullup'})
  api.saveExercise(s,'1-0-0',{snapshot:{n:entry.name}})
  assert.ok(!('slotId' in s.logs['1-0-0'].snapshot),entry.name)
}
{
  const s=fixture(), card=api.trackItems(s,1,0)[0]
  delete card.x.logSlot // Pre-upgrade draft, still a new workout
  card.rows[0].done=true
  card.f.first=card.f.last='3'
  const out=api.trackResult(s,{cards:[card],date:'2026-01-05',w:1,i:0})
  assert.deepEqual(identity(out.logs[card.id].snapshot),slots.wall)
  assert.deepEqual(s.logs,{})
  api.saveExercise(s,card.id,{snapshot:{n:card.x.n},resumed:true})
  assert.ok(!s.logs[card.id].snapshot.slotId)
}
console.log('Phase 7A passed — Track and manual logs, two-block review, schedules, stages, historical edits and protected work')
