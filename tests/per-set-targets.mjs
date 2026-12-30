// Real prescriptions and save paths. Only browser storage and DOM controls
// are stubbed for the three in-workout views.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {api,fixture,dates,logweek} from './helpers/training.mjs'

const source=['engine','adaptive','workouts','sync','pathways','coach','integrations','track','navigation',
 'measures','quick-log','session-ui','continuity'].map(f=>fs.readFileSync('web/'+f+'.js','utf8')).join('\n')
const stub={addEventListener(){}}
const ui=new Function('window','document',source+`
 let state
 const localDate=()=>'2026-12-24',read=(k,v)=>v,esc=String,opt=(v)=>String(v)
 const host={classList:{add(){},toggle(){}},querySelectorAll:()=>[],contains:()=>false}
 const $=sel=>sel==='#track'?host:{}
 tickTrack=()=>{}
 drawTrack=()=>{};saveLive=()=>true
 return {
  trackSignature,trackBenchmark,splitSession,recapSets,
  draw(s,d,mode,j=0){
   state=s;live=d;d.focus={i:0,j}
   d.quick=mode==='quick';d.overview=mode==='all'
   workoutUI.draw()
   return host.innerHTML
  },
  logPair(d,j){quickLog.log(d,{dataset:{round:'0.'+j+'-1.'+j}})}
 }
`)(stub,stub)

const cfg={push:'wall',pull:'pullup',p:2,q:3,days:3,adaptive:true,focus:[]}
const s=logweek(fixture(cfg),1)
const wall=api.trackItems(s,2,0)[0],pull=api.trackItems(s,2,2)[0]
const exercise=(c,i=0)=>({w:2,i,date:dates(2,i),cards:[c]})
const logged=c=>api.trackFeedback(c,dates(2,0))
assert.deepEqual(wall.rows.map(r=>r.reps),[3,2,2])
assert.deepEqual(pull.rows.map(r=>r.reps),[4,3,3])
assert.equal(pull.x.logSlot.slotPurpose,'primary')
assert.equal(api.dose(wall.x),'3/2/2 reps')
assert.match(api.liftScript(s,[2]).script,/1x3 240s, 1x2 240s, 1x2 240s/)
const result=api.liftScript(s,[2]),weight=pull.val
const line='1x4 '+weight+'kg 240s, 1x3 '+weight+'kg 240s, 1x3 '+weight+'kg 240s'
assert.ok(result.script.includes(line))
const m=result.manifest.find(v=>v.id===pull.id)
const imported=api.syncRows([{text:dates(2,2)+' week: 1 dayName: "'+m.day+'"\n'+m.label+': '+m.name+', Bodyweight / '+line}],result.manifest,s)
assert.equal(imported[0].data.actual,'4, 3, 3')

// Changes to a later target invalidate the draft, even with the same first set.
const changed=structuredClone(wall)
changed.x.repsBySet=[3,3,2]
assert.notEqual(ui.trackSignature([changed]),ui.trackSignature([wall]))
const day=exercise(wall)
assert.match(ui.draw(s,day,'quick'),/Goal · 3 reps/)
wall.rows[0].done=true
assert.match(ui.draw(s,day,'quick'),/Goal · 2 reps/)
assert.match(ui.draw(s,day,'focus',1),/Aim for 2 reps/)
assert.match(ui.draw(s,day,'all'),/data-row="1"><span>2<\/span><span>2<\/span>/)
const split=ui.splitSession(s,{...day,draftId:'test'})
const resumed=api.trackItems(split,2,0)[0],second=exercise(resumed)
assert.deepEqual(resumed.rows.map(r=>r.reps),[2,2])
assert.match(ui.draw(split,second,'quick'),/Goal · 2 reps/)
assert.match(ui.draw(split,second,'focus'),/Set 2 of 3/)
for(const row of resumed.rows)row.done=true
const partial=logged(resumed)
assert.deepEqual(partial.sets.map(r=>r.number),[2,3])
assert.equal(partial.complete,'no')
assert.equal(partial.stopReason,'Interrupted')
assert.equal(partial.split,true)
// All sets permits finishing a later row first. The remaining set numbers
// and their targets survive a midnight split without duplicating row two.
const unordered=api.trackItems(s,2,0)[0]
unordered.rows[1].done=true
const split2=ui.splitSession(s,{...exercise(unordered),draftId:'second'})
const leftover=api.trackItems(split2,2,0)[0]
assert.deepEqual(leftover.rows.map(r=>r.reps),[3,2])
assert.match(ui.draw(split2,exercise(leftover),'quick'),/Goal · 3 reps/)
assert.match(ui.draw(split2,exercise(leftover),'focus',1),/Set 3 of 3/)
leftover.rows.forEach(r=>r.done=true)
assert.deepEqual(logged(leftover).sets.map(r=>r.number),[1,3])
const lower=structuredClone(wall)
lower.x.minSets=2
lower.x.adjustment={kind:'range'}
lower.rows[1].done=true
Object.assign(lower.f,{last:'2',stop:'Planned'})
assert.match(ui.draw(s,exercise(lower),'focus',1),/Planned stop selected/)
assert.equal(logged(lower).complete,'yes')
lower.rows[1].reps=1
assert.doesNotMatch(ui.draw(s,exercise(lower),'all'),/Planned stop selected/)
assert.equal(logged(lower).complete,'no')

// The second rep on a 3/2/2 or third on a 4/3/3 is enough, even at low RIR.
pull.rows[0].done=true
pull.rows[1].done=true
pull.rows[1].rir='1'
const p=exercise(pull,2)
assert.equal(api.remainingLoad(s,p,pull),undefined)
assert.match(ui.draw(s,p,'quick'),/Harder than planned/)
assert.match(ui.draw(s,p,'focus',1),/Harder than planned/)
pull.rows[1].reps=2
assert.equal(api.remainingLoad(s,p,pull).reason,'1 rep short')
assert.match(ui.draw(s,p,'quick'),/1 rep short/)
pull.rows[2].done=true
assert.equal(logged(pull).complete,'no')
assert.equal(api.verdict({...logged(pull),joints:'ok'}),'Repeat')
pull.rows[1].value+=2.5
assert.equal(api.verdict({...logged(pull),joints:'ok'}),'Hold')

// Log both follows each card's individual targets, including the last set.
const pair=api.trackItems(s,2,0).slice(0,2)
const round={...exercise(pair[0]),cards:pair,pair:[0,1]}
ui.draw(s,round,'quick')
for(let j=0;j<3;j++)ui.logPair(round,j)
const done=api.morningResult(api.trackResult(s,round),round.date)
const record=done.logs[wall.id]
assert.equal(record.actual,'3, 2, 2')
assert.equal(record.complete,'yes')
assert.equal(api.verdict(record,done,wall.id),'Progress')
assert.equal(api.measuredSetsIssue(record,true),'')
assert.equal(record.snapshot.adaptive,true)
assert.equal(record.snapshot.adaptiveRole,'primary')
assert.deepEqual(record.snapshot.repsBySet,[3,2,2])
assert.match(ui.recapSets(s,pair[0],pair[0].rows),/Set 3 · Goal 2/)
pair[0].x.repsBySet[1]=100
assert.deepEqual(record.snapshot.repsBySet,[3,2,2])
assert.deepEqual(api.trackItems(done,3,0)[0].rows.map(r=>r.reps),[3,3,2])
const skip=structuredClone(wall)
skip.rows.forEach(r=>r.done=true)
skip.rows[1].done=false
skip.rows.push({...skip.rows[2],reps:9})
assert.equal(logged(skip).complete,'no','an extra set cannot replace an omitted prescription')

// Retests keep the original wall height and use a separate day for the pull.
const tests=api.sessionWeek(s,4).flatMap(d=>d.benchmarks)
assert.deepEqual(tests.map(b=>[b.t.name,b.day,b.eligible]),[
 ['Weighted pull-up',1,false],['Wall HSPU partials',2,false]])
for(const [push,pull,p,q,kind] of [['hand','general',3,1,'balance'],['ninety','general',3,1,'transition'],['general','one',1,2,'unilateral']]){
 const plan=fixture({...cfg,push,pull,p,q})
 const c=api.trackItems(plan,4,2).find(c=>c.b)
 assert.equal(api.movementKind(c.x.n),kind)
 const z=c.rows[0].setup
 if(kind==='balance'){
  assert.equal(c.x.skillAttempts,5)
  assert.match(ui.draw(plan,{w:4,i:2,cards:[c]},'focus'),/5 rested attempts/)
  assert.doesNotMatch(ui.draw(plan,{w:4,i:2,cards:[c]},'focus'),/Start hold/)
  Object.assign(z,{attempts:5,entries:4,exits:4,best:9})
 }else if(kind==='unilateral'){
  assert.throws(()=>ui.trackBenchmark(plan,c,dates(4,2),4),/both sides/)
  Object.assign(z,{left:3,right:1})
 }else Object.assign(z,{lower:'Clean',transition:'Clean',press:'Clean'})
 c.rows[0].reps=1
 const test=ui.trackBenchmark(plan,c,dates(4,2),4)
 assert.equal(test.max,kind==='balance'?9:1)
 if(kind==='unilateral'){
  assert.equal(test.setupValues.left,3)
  z.left=4
  assert.throws(()=>ui.trackBenchmark(plan,c,dates(4,2),4),/three singles/)
 }
}
console.log('Per-set targets, three tracker modes, split visits, supersets, grading, load offers, exports and adaptive skill checks passed')
