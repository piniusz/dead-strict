// Display projections and logging shortcuts use the existing coaching fixtures.
const fs=require('node:fs'),assert=require('node:assert/strict')
const code=['engine','workouts','sync','pathways','coach','integrations','track','navigation']
 .map(k=>fs.readFileSync('web/'+k+'.js','utf8')).join('\n')
const fixture=fs.readFileSync('scripts/test-coaching.cjs','utf8').split('function fixture')[1].split('function record')[0]
new Function('assert','window','document',code+'\nfunction fixture'+fixture+'\n'+String.raw`
const localDate=()=>'2026-09-10',esc=String
const s=fixture({},4),cards=trackItems(s,1,0),c=cards[0],t=movements(s)[0]
const date='2026-09-04'
c.rows[0].done=true
c.f.first='0'
let record=trackFeedback(c,date)
assert.equal(record.lastRir,'0')
assert.equal(record.firstRir,'0')
assert.equal(record.complete,'no')
assert.equal(record.joints,'')
assert.equal(record.workoutDate,date)
c.f.first=''
assert.equal(trackFeedback(c,date).lastRir,'')
c.f.first='2'
c.f.last='1'
for(const row of c.rows)row.done=true
const pending=trackResult(s,{cards,w:1,i:0,date})
assert.equal(liftSeries(pending,t,trainingPoints(pending))[0][1].length,1)
const ok=morningResult(pending,date)
const before=JSON.stringify(ok)
const lift=liftSeries(ok,t,trainingPoints(ok))
assert.equal(lift.length,1)
assert.deepEqual(lift[0][1].map(r=>r.capacity),[4,4])
assert.match(strengthPanel(ok),/Head target.*Floor.*Deficit.*Full ROM/)
assert.match(strengthPanel(ok),/Best logged set 2 reps @ RIR 2/)
const observations=trainingPoints(ok)
const solo=goalHeadline(ok,[t],observations)
assert.match(solo,/12 cm to floor/)
assert.doesNotMatch(solo,/this block|steps to floor/)
assert.doesNotMatch(strengthLine(lift[0],'reps'),/polyline/)
const second={...observations[0],w:2,date:'2026-09-11',capacity:6}
assert.match(goalHeadline(ok,[t],[...observations,second]),/\+2 reps in training/)
const retest=structuredClone(ok)
retest.benchmarks={'4-0':{...s.tests[1][t.key],confirmed:true,max:5,testRir:'2',date:'2026-09-25'}}
assert.match(goalHeadline(retest,[t],observations),/\+1 rep in tests/)
assert.equal(morningTitle('2026-12-31',3,'2027-01-01'),"Yesterday's workout · 3 exercises")
assert.match(morningTitle('2026-12-30',1,'2027-01-01'),/2026-12-30 · 1 exercise$/)
const next=trackItems(ok,2,0)[0]
assert.match(recapSets(ok,next,next.rows),/Best this session/)
const changedLoad=structuredClone(next)
changedLoad.rows.forEach(r=>r.value=10)
assert.doesNotMatch(recapSets(ok,changedLoad,changedLoad.rows),/Best/)
assert.match(recapSets(ok,changedLoad,changedLoad.rows),/@ 10 cm target/)
assert.equal(recapLoad(0,'kg',{n:'Box HSPU'}),'bodyweight')
assert.equal(recapLoad(6,'kg',{n:'Box HSPU'}),'+6 kg')
assert.deepEqual(previousSets(ok,next),['Last: 2 @ 12 cm target, RIR 2','Last: 2 @ 12 cm target','Last: 2 @ 12 cm target, RIR 1'])
assert.equal(JSON.stringify(ok),before)
ok.logs[c.id].modelValue='11'
assert.equal(liftSeries(ok,t,trainingPoints(ok)).length,2)
ok.logs[c.id].notes='Per set · 11, 12, 13 Target cm'
// Structured rows take precedence. Check the original free-text format, too.
assert.match(previousSets(ok,next)[2],/@ 12 cm target/)
ok.logs[c.id].sets[2].value=13
assert.match(previousSets(ok,next)[2],/@ 13 cm target/)
delete ok.logs[c.id].sets
assert.match(previousSets(ok,next)[2],/@ 13 cm target/)
ok.logs[c.id].snapshot.n='Other'
assert.deepEqual(previousSets(ok,next),[])
const implement=cards.find(c=>c.x.slot==='delts')
assert.equal(implement.rows[0].value,'')
implement.rows[0].done=true
assert.throws(()=>trackFeedback(implement,date),/Set weight|Check reps/)
implement.rows[0].value=0
assert.throws(()=>trackFeedback(implement,date),/Set weight/)
setAccessoryLoad(implement.x,0)
assert.match(implement.x.note,/Set weight/)
assert.doesNotMatch(implement.x.note,/Bodyweight/)
const chest={slot:'chest',n:'Ring push-up',note:''}
setAccessoryLoad(chest,0)
assert.match(chest.note,/Bodyweight/)
const box=movements(s).find(t=>boxDay(t)==='strength')
const result=s.tests[1][box.key]
const changed={...box,setup:'22 cm deficit · Start at bodyweight'}
assert.equal(liftSeries(s,box,[])[0][0],liftSeries(s,changed,[])[0][0])
assert.match(verdictLabel({...record,joints:'worse'}),/^Pause · /)
assert.match(verdictLabel({...record,joints:'ok',complete:'yes',slow:'yes'}),/^Repeat · /)
const aux=cards.find(a=>a.x.slot).x
const step=(loadStep,loggedAt)=>({aux:true,snapshot:{n:aux.n},loadStep,loggedAt})
assert.equal(lastIncrement({logs:[step('2.5','2026-09-04'),step('0.1','2026-09-06')]},aux),'2.5')
for(const push of Object.keys(goals.push))for(const pull of Object.keys(goals.pull)){
 if(push==='none'&&pull==='none')continue
 const plan=fixture({push,pull,p:1,q:1,rehab:false})
 assert.doesNotMatch(strengthPanel(plan),/undefined|NaN/)
}
console.log('Mobile progress, matched history, single-set RIR and accessory defaults passed')
`)(assert,{addEventListener(){}}, {addEventListener(){}})
