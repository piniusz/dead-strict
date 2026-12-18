// Run from the repository root with node scripts/test-coaching.cjs.
// All athletes, equipment ratings and workouts in this file are synthetic.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const source=['engine','workouts','sync','pathways','coach','integrations'].map(n=>fs.readFileSync('web/'+n+'.js','utf8')).join('\n')
const app=fs.readFileSync('web/app.js','utf8')
const renderer=app.slice(app.indexOf('function render(){'),app.indexOf("$('#program').addEventListener('click'"))
new Function('assert',source+'\n'+String.raw`
for(const days of [2,3,4]){
 const s=fixture({days,rehab:false})
 const labels=Array.from({length:days},(_,i)=>'Day '+(i+1))
 for(const w of [1,4,8,12,16])assert.deepEqual(sessionWeek(s,w).map(d=>d.day),labels)
 assert(testsFor(s.c).every(t=>labels.includes(t.day)))
 assert(accessoryRows(s,1).every(t=>labels.includes(t.day)))
}
function fixture(cfg={},wp=6){
 const c={...defaults,kg:100,...cfg},s={c,checks:{},week:1,logs:{},reviews:{},tests:{1:{}}}
 for(const t of testsFor(c)){
  let a={bw:c.kg,max:wp,date:'2026-09-01'}
  if(t.weighted)Object.assign(a,{kg:50,max:6,grip:'Overhand fixed bar'})
  if(boxDay(t))Object.assign(a,{vest:0,max:boxDay(t)==='volume'?8:6})
  if(t.name==='Wall HSPU partials')a.depth=c.block
  s.tests[1][t.key]=a
 }
 return s
}
function record(s,w,i,j,extra={}){
 let x=plan(s,w)[i].list[j],r=!!extra.resumed
 let a={complete:'yes',slow:'no',form:'yes',joints:'ok',workoutDate:new Date(Date.UTC(2026,1,w*7+i*2)).toISOString().slice(0,10),actual:Array(x.s).fill(x.r).join(','),actualLoad:loadOn(x),modelValue:x.model?.kind==='depth'?Math.abs(x.model.next):loadOn(x),standardSet:'on',aux:!!x.auxId,easy:x.light,snapshot:{...x,returning:x.returning||r,...(r?{s:1,r:'easy set'}:{})},...extra}
 s.logs[w+'-'+i+'-'+j]=a
 return a
}
for(const days of [3,4])for(const rehab of [true,false])for(const accessoryVolume of ['smart','low','full']){
 const s=fixture({days,rehab,accessoryVolume})
 const slots=(w,k)=>sessionWeek(s,w).flatMap((d,i)=>d.list.some(x=>x.slot===k&&x.s)?[i]:[])
 for(const k of ['triceps','delts','biceps']){
  const expected=rehab&&k==='biceps'?[]:[0,2]
  assert.deepEqual(accessoryRows(s,1).filter(x=>x.slot===k).map(x=>x.i),expected)
  assert.deepEqual(slots(1,k),expected)
  assert.deepEqual(slots(4,k),[])
 }
 if(rehab){
  const checks=plan(s,1).flatMap(d=>d.list).filter(x=>x.rehab)
  assert.equal(checks.length,2)
  assert(checks.every(x=>!x.s&&x.note.includes('without weight')&&x.note.includes('tomorrow')))
  assert(plan(s,3).every(d=>d.list.every(x=>x.slot!=='triceps'||x.rir>=3)))
 }
 s.readiness={'1-0':'light','1-2':'rest'}
 assert.deepEqual(slots(1,'delts'),[])
}
{
 const s=fixture({})
 const j=bundle(s,1)[1].list.findIndex(x=>x.n==='Cable pressdown')
 assert(j>=0)
 s.logs['1-1-'+j]={aux:true,complete:'yes',form:'yes',slow:'no',joints:'ok',snapshot:{n:'Overhead cable triceps extension',s:2,r:12}}
 assert.equal(plan(s,1)[1].list[j].n,'Overhead cable triceps extension')
 assert(plan(s,2)[1].list[j].optionalOff)
 assert(plan(s,1)[1].list.some(x=>x.slot==='chest'&&x.s))
}
const weighted=()=>fixture({rehab:false,q:3,stationKg:200})
const byGroup=(s,w,i,g)=>plan(s,w)[i].list.filter(x=>recoveryGroup(x.n)===g)
const pulls=(s,w,i)=>byGroup(s,w,i,'pull').filter(x=>x.key)[0]
const survey=s=>movements(s).find(t=>t.weighted)
const script=(s,w)=>liftScript(s,[w]).script
{
 const s=fixture({},3)
 assert.equal(plan(s,2)[0].list[0].s,4)
 assert.equal(plan(s,2,true)[0].list[0].s,5)
 assert.match(script(s,2),/4x1 /)
 assert.match(liftScript(s,[2],true).script,/projection only/)
 record(s,1,0,0)
 assert.equal(plan(s,2)[0].list[0].s,5)
 const held=plan(s,3)[0].list[0]
 s.readiness={'2-0':'rest'}
 assert.equal(held.s,plan(s,3)[0].list[0].s)
 assert(!script(s,2).includes('## Day 1'))
}
{
 const s=weighted()
 const early=record(s,1,0,1,{unusual:'on'})
 assert.equal(verdict(early),'Pause')
 assert(byGroup(s,1,0,'pull').filter(x=>!x.key).every(x=>!x.s))
 assert(byGroup(s,1,1,'pull').every(x=>!x.s))
 assert(plan(s,1)[1].list[0].s>0)
 const one=record(s,1,1,1,{resumed:true,actual:'1'})
 assert.equal(returnStatus(s,'pull').days,1)
 assert.equal(pulls(s,1,2).s,1)
 assert.equal(loadOn(pulls(s,1,2)),0)
 const two=record(s,1,2,0,{joints:''})
 assert(returnStatus(s,'pull').pending)
 assert(!pulls(s,2,0).s)
 two.joints='ok'
 const date=two.workoutDate
 two.workoutDate=one.workoutDate
 assert.equal(returnStatus(s,'pull').days,1)
 two.workoutDate=date
 const path=returnStatus(s,'pull')
 assert.equal(path.days,2)
 assert.equal(returnStatus(s,'pull').mode,'return')
 assert(carryRecovery(s).carryPauses.pull)
 s.releases={pull:{event:path.event,after:path.latest}}
 assert.equal(returnStatus(s,'pull').mode,'')
 const first=pulls(s,2,0)
 assert.equal(first.s,1)
 assert.equal(first.modification,'reduced')
 assert.equal(loadOn(first),0)
 record(s,2,0,1,{joints:''})
 assert(!loadOn(pulls(s,2,1)))
 s.logs['2-0-1'].joints='ok'
 assert(!needsReentry(s,2,1,'pull'))
 assert.equal(pulls(s,2,1).modification,'bridge')
 assert.equal(loadOn(pulls(s,2,1)),0)
 assert.equal(loadOn(pulls(s,2,2)),0)
 const clean=structuredClone(s)
 record(clean,2,1,1)
 assert(!needsPullBridge(clean,2,2))
 assert(loadOn(pulls(clean,2,2))>0)
 record(s,2,1,1,{discomfort:5})
 assert.equal(returnStatus(s,'pull').mode,'pause')
 assert(!pulls(s,2,2).s)
 const next=weighted()
 Object.assign(next,carryRecovery(s))
 assert(!pulls(next,1,0).s)
 assert(!/WeightedPullUp:/.test(script(next,1)))
}
for(const days of [2,3,4])for(const step of [1,2,3,4])for(const push of ['none','wall']){
 if(push==='none'&&days>2)continue
 const s=fixture({days,push,returnStep:step})
 for(const [i,d] of plan(s,1).entries()){
  for(const [j,x] of d.list.entries())if(x.rehab){
   assert(x.auxId&&x.s>0)
   record(s,1,i,j)
  }
 }
 assert.equal(returnEvidence(s,2).days,2)
 const old=script(s,1)
 s.returnStages={2:Math.min(step+1,4)}
 assert.equal(script(s,1),old)
 assert.equal(returnEvidence(s,2).days,0)
 s.readiness=Object.fromEntries(plan(s,2).map((_,i)=>['2-'+i,'rest']))
 assert(plan(s,2).every(d=>d.time===0&&d.list.every(x=>!x.s)))
 assert.equal(script(s,2),'')
}
{
 const s=fixture({returnStep:4,stationKg:200})
 const a=record(s,1,0,0)
 record(s,1,0,1)
 record(s,1,2,1)
 assert.equal(nextOpenWeek(s),2)
 const old=script(s,1)
 s.pullStart=2
 const t=movements(s,2).find(t=>t.weighted)
 s.tests[2]={[t.key]:{kg:20,max:6,grip:targetGrip(s.c),bw:100}}
 assert.equal(script(s,1),old)
 assert.deepEqual(s.logs['1-0-0'],a)
 assert.equal(loadOn(pulls(s,2,0)),0)
 assert.equal(reviewEvidence(s,t,5).clean,0)
 assert(!/curl/i.test(script(s,2)))
}
{
 const s=weighted(),t=survey(s)
 s.c.stationKg=0
 assert(!pulls(s,1,0).s)
 assert(!/WeightedPullUp:/.test(script(s,1)))
 s.c.stationKg=145
 assert(pulls(s,1,0).s)
 assert(!pulls(s,1,2).s)
 s.c.stationKg=200
 delete s.tests[1][t.key].grip
 assert(!pulls(s,1,0).s)
 assert(!/TestWeightedPullUp:/.test(script(s,4)))
}
{
 const s=fixture({block:0,wallLimit:4,handHeight:10},4)
 const [t]=movements(s)
 const a=bench(s,1,t)
 assert.equal(wallNext(s,t,a),-1)
 assert.equal(wallNext(s,t,{...a,depth:-4}),null)
 assert.equal(wallNext(s,t,{...a,depth:-1,full:true}),null)
 assert.match(wallGuide(s,-1),/Head target 9 cm/)
 for(const w of [1,2,3])record(s,w,0,0)
 assert(reviewEvidence(s,t,5).eligible)
 s.tests[5]={[t.key]:{...a,depth:-1,handHeight:10,max:3,change:true}}
 s.reviews[5]={[t.key]:{stage:0,action:'New setup'}}
 assert.match(script(s,5),/1 cm deficit/)
 assert.equal(plan(s,5)[0].list[0].model.key,'wall-primary')
 s.c.handHeight=9
 assert.equal(plan(s,5)[0].list[0].s,0)
 s.c.handHeight=10
 s.c.wallLimit=0
 assert.equal(plan(s,5)[0].list[0].s,0)
}
{
 const s=fixture({vestLimit:5}),v=movements(s)[1]
 s.tests[1][v.key]={max:6,vest:10}
 assert(!plan(s,1)[1].list[0].s)
 s.c.fixedVest=true
 assert.equal(loadOn(plan(s,1)[1].list[0]),10)
 assert(!boxTrial(s,v,4,s.tests[1][v.key],true).increase)
}
{
 const s=fixture({},3)
 const count=(w,slot)=>plan(s,w).flatMap(d=>d.list).filter(x=>x.slot===slot).reduce((a,x)=>a+x.s,0)
 assert.equal(count(1,'delts'),4)
 assert.equal(count(1,'triceps'),4)
 assert.equal(count(1,'biceps'),0)
 for(const w of [1,2])for(const [i,d] of plan(s,w).entries())for(const [j,x] of d.list.entries()){
  if(x.id||x.slot&&x.s)record(s,w,i,j,{actual:Array(x.s).fill(parseInt(x.r)).join(',')})
 }
 assert.equal(count(3,'delts'),6)
 assert.equal(count(3,'triceps'),4)
 s.c.accessoryVolume='low'
 assert.equal(count(3,'delts'),4)
 assert.equal(count(3,'triceps'),4)
}
{
 const s=weighted(),t=survey(s)
 for(let w=1;w<=3;w++)for(const tr of t.tracks)record(s,w,...tr.split('-').map(Number))
 s.reviews[5]={[t.key]:decision(s,t,5,null)};s.tests[5]={};s.week=5
 assert(peakOffer(s,5).eligible)
 s.tests[1][t.key].grip='Rings'
 assert(!peakOffer(s,5).eligible)
 s.tests[1][t.key].grip=targetGrip(s.c)
 s.peaks={5:{key:t.key,target:75}}
 assert(!singleGate(s,t,8))
 assert(!loadOn(pulls(s,5,2)))
 for(let w=5;w<=7;w++)for(const tr of t.tracks){
  const a=record(s,w,...tr.split('-').map(Number))
  assert.equal(a.snapshot.modification,'peak')
  if(tr===t.tracks.at(-1))assert.equal(a.snapshot.r,1)
 }
 assert(singleGate(s,t,8))
 assert(!script(s,8).includes('TestWeightedPullUp'))
 s.logs['7-2-0'].actualLoad=0
 assert(!singleGate(s,t,8))
}
{
 const s=fixture({},2),four=blockExport(s,1)
 assert.equal(four.script,liftScript(s,[1,2,3,4]).script)
 assert.deepEqual(four.script.split('\n').filter(l=>l.startsWith('WallHSPUPartials:')).map(l=>l.split(' / ')[1].split(' ')[0]),['3x1','4x1','5x1','2x1'])
 assert(!four.script.includes('Earlier work unlogged'))
 assert(script(s,2).includes('Earlier work unlogged'))
 s.links={1:{source:four.script}}
 assert(!needsLiftUpdate(s))
 record(s,1,0,0,{slow:'yes'})
 assert(needsLiftUpdate(s))
 assert(!blockExport(s,1).script.includes('WallHSPUPartials: Handstand Push Up, Bodyweight / 5x1'))
}
for(const w of [5,6,9,10,13,14]){
 const s=weighted()
 for(let n=w-3;n<w;n++){
  for(const [j,name] of ['Wall HSPU partials','Weighted pull-up','Lateral raise','Hammer curl','Cable pressdown'].entries()){
   if(recovery(n)&&j>=2)continue
   s.logs[n+'-0-'+j]={complete:'yes',slow:'no',form:'yes',joints:'ok',aux:j>=2,easy:recovery(n),snapshot:{n:name}}
  }
 }
 for(const slot of ['delts','triceps','biceps']){
  const x={slot,s:3}
  accessoryDose(s,x,w,2)
  assert.equal(x.s,3,'Retain '+slot+' in W'+w)
 }
 delete s.logs[(w-3)+'-0-2']
 const x={slot:'delts',s:3}
 accessoryDose(s,x,w,2)
 assert.equal(x.s,2)
}
{
 const s=weighted(),box=movements(s).find(t=>boxDay(t))
 s.tests[1][box.key].vest=10
 delete s.c.stationKg
 const warning=equipmentNotice(s,1)
 assert.match(warning,/Fixed vest/)
 assert.match(warning,/combined working limit/)
 assert(!pulls(s,1,0).s)
 assert(!plan(s,1)[1].list[0].s)
 s.c.stationKg=200;s.c.fixedVest=true
 assert.equal(equipmentNotice(s,1),'')
 assert.equal(loadOn(plan(s,1)[1].list[0]),10)
}
{
 const s=weighted()
 record(s,1,0,1,{joints:''})
 record(s,9,0,1,{joints:'worse'})
 assert(!returnStatus(s,'pull').pending)
 assert(pulls(s,9,1).paused)
 const a=record(s,9,1,1,{resumed:true,joints:''})
 assert(returnStatus(s,'pull').pending)
 a.joints='ok'
 record(s,9,2,0)
 const p=returnStatus(s,'pull')
 assert.equal(p.days,2)
 assert(!p.pending)
 s.releases={pull:{event:p.event,after:p.latest}}
 assert.equal(returnStatus(s,'pull').mode,'')
 assert.equal(s.logs['1-0-1'].joints,'')
}
{
 const s=fixture({returnStep:1})
 record(s,1,0,1,{joints:''})
 record(s,9,0,1,{joints:'worse'})
 assert(!returnEvidence(s,10).pending)
 record(s,9,2,1,{resumed:true,joints:''})
 assert(returnEvidence(s,10).pending)
}
{
// Run the actual render body with a minimal DOM. The first notice deliberately
// has no eyebrow, unlike the ordinary "Your next step" card.
const state=weighted(),program={},stub=()=>'',ic=stub,label=stub,weekNote=stub,waveTable=stub,
 dayHTML=stub,renderTrackHome=stub,editAccessories=stub,savePlan=stub,boxDialog=stub,
 roadmap=stub,pendingSync=stub,nextAction=stub,chooseDay=()=>0,esc=String,localDate=()=>'2026-10-01'
let selected=0,painted=0
const selectSession=()=>selected++,paintScreen=()=>painted++
const $=q=>q==='#program'?program:q==='#program .nextStep'?{querySelector:()=>null}:{after:stub,childElementCount:1}
function pathPanel(s,w){return equipmentNotice(s,w)}
`+renderer+String.raw`
delete state.c.stationKg
render()
assert.match(program.innerHTML,/combined working limit/)
state.c.stationKg=200
delete state.tests[1][survey(state).key].grip
render()
assert.match(program.innerHTML,/Confirm the grip/)
state.tests[1][survey(state).key].grip=targetGrip(state.c)
state.tests[1][movements(state).find(t=>boxDay(t)).key].vest=10
render()
assert.match(program.innerHTML,/Fixed vest/)
assert.equal(selected,3);assert.equal(painted,3)
}
{
 const s=fixture({vestLimit:15}),t=movements(s).find(t=>boxDay(t)==='volume')
 const [i,j]=t.tracks[0].split('-').map(Number)
 const key=modelSpec(s,t,bench(s,1,t)).key
 s.modelSettings={[key]:{enabled:true,from:1}}
 s.reviews[1]={[t.key]:{stage:0,focus:'line',action:'Advance'}}
 s.athleteMemory={trials:[{cycle:0,start:1,movementKey:t.key,focus:'line',limiter:'Middle',hits:2,total:2}]}
 for(const w of [1,2]){
  const x=plan(s,w)[i].list[j]
  assert(x.model.applied)
  assert.equal(x.focus,'line')
  assert.equal(x.note.split(focusOptions.line).length,2)
  const a=feedbackRecord(x,{complete:'yes',form:'yes',joints:'ok',slow:'no',actual:Array(x.s).fill(x.r).join(','),actualLoad:String(x.model.next),firstRir:'2',standardSet:'on'})
  assert.equal(a.snapshot.focus,'line')
  if(w===1)a.snapshot.note='Rebuilt setup note'
  else delete a.snapshot.focus // earlier snapshot format
  s.logs[w+'-'+t.tracks[0]]=a
 }
 assert.equal(weakMemory(s,1).trials[0].result.cleanWeeks,2)
 assert.equal(weakMemory(s,1).trials[0].outcome,'Improved')
 assert(!plan(s,4)[i].list[j].focus)
}
{
 const s=weighted(),name='Overhead cable triceps extension'
 s.athleteMemory={trials:[{cycle:0,start:1,slot:'triceps',i:0,name}]}
 const a=s.logs['1-0-9']={snapshot:{n:name},aux:true,location:'Elbow',discomfort:1,joints:'ok'}
 assert(!weakSafety(s,1).banned.has(name))
 a.discomfort=3
 assert(weakSafety(s,1).banned.has(name))
 a.discomfort=1;a.joints='worse'
 s.athleteMemory=weakMemory(s,1)
 assert(s.athleteMemory.irritants.includes('Elbow'))
 const old=JSON.stringify(s.logs),before=returnStatus(s,'push')
 resetIrritants(s,'2026-12-16T12:00:00Z')
 assert.equal(s.athleteMemory.irritantsClearedAt,'2026-12-16T12:00:00Z')
 assert.equal(weakSafety(s,1).banned.size,0)
 assert.deepEqual(returnStatus(s,'push'),before)
 assert.equal(JSON.stringify(s.logs),old)
 assert.deepEqual(carryWeakMemory(s).irritants,[])
 s.logs['2-0-9']={...a}
 assert(weakSafety(s,1).banned.has(name))
 assert(weakSafety(s,1).banned.has('Elbow'))
}
{
 const s=weighted(),ts=movements(s,13),t=ts[0]
 s.week=16;s.modelCycle=2
 s.recoveredWorkouts=['Press · 3 reps']
 s.athleteMemory={irritants:['Elbow'],trials:[{cycle:2,start:5,movementKey:t.key},{cycle:2,start:13,movementKey:t.key,focus:'speed',limiter:'Grip'}]}
 for(const w of [13,14])record(s,w,...t.tracks[0].split('-').map(Number),{sticking:'Middle'})
 const reviews={[t.key]:{action:'Reset',stage:0,focus:'none'}}
 const preview=weakReview(s,13,reviews,{}),f=preview.findings.find(x=>x.limiter==='Middle')
 assert.deepEqual(f.candidates.map(c=>c.name),['Cue only'])
 const result={tests:{},bw:100,reviews,preview},original=JSON.stringify(s)
 const prepare=pick=>prepareBlockReview(s,17,ts,ts.map(()=>'keep'),result,new Map([[weakId(f),pick]]))
 assert.throws(()=>prepare('invalid selection'),/review changed/)
 assert.equal(JSON.stringify(s),original)
 const {next,archive}=prepare(weakChoiceId(f.candidates[0]))
 assert.equal(JSON.stringify(s),original)
 // Recovered notes survive cycle rollover independently of the archive
 assert.deepEqual(next.recoveredWorkouts,s.recoveredWorkouts)
 assert.notEqual(next.recoveredWorkouts,archive.recoveredWorkouts)
 assert.equal(next.modelCycle,3)
 assert.deepEqual(next.athleteMemory.trials.map(r=>r.outcome),['Inconclusive','Inconclusive',undefined])
 assert.equal(archive.athleteMemory.trials.length,2)
 assert.equal(next.athleteMemory.trials[2].cycle,3)
 assert.equal(next.athleteMemory.trials[2].start,1)
 assert(next.athleteMemory.irritants.includes('Elbow'))
 assert.equal(next.reviews[1][t.key].focus,'line')
 const fresh=Object.fromEntries(ts.map(x=>[x.key,{...s.tests[1][x.key],date:'2026-11-01',max:s.tests[1][x.key].max+(boxDay(x)==='volume'?1:0)}]))
 const cross=start=>weakReview(s,start,reviews,fresh).findings.filter(x=>['wall-transfer','deep-lag'].includes(x.limiter))
 assert.equal(cross(1).length,2)
 assert.equal(cross(5).length,0)
}
console.log('Verified equipment render, modeled Box focus, irritant reset, manual delts, Week 8 gating and transactional rollover')
console.log('Verified block forecasts, post-deload volume, legacy equipment notices and pause-local morning checks')
console.log('Verified live holds, recovery, rating, return stages, actual ROM, vest, accessory budget and goal single')
`)(assert)

