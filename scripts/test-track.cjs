const assert=require('node:assert/strict')
const fs=require('node:fs')
const code=['engine','workouts','sync','pathways','coach','integrations','track'].map(k=>fs.readFileSync('web/'+k+'.js','utf8')).join('\n')
const fixtures=fs.readFileSync('scripts/test-coaching.cjs','utf8').split('function fixture')[1].split('function record')[0]
new Function('assert','document','window',code+'\nfunction fixture'+fixtures+'\n'+String.raw`
const localDate=()=>'2026-03-03'
// Day 1 practice has no log ID. Exercise history must still be safe to query.
for(const p of [2,3])for(const w of [4,8,12,16]){
 const planState=fixture({p})
 planState.week=w
 planState.tests[w-3]=planState.tests[1]
 const before=trackItems(planState,w,0)
 assert.ok(before.length)
 if(w!==12)assert.ok(before.some(card=>card.id===null))
 planState.logs['1-0-0']={snapshot:{n:'Cable lateral raise'},joints:'ok',aux:true}
 assert.equal(trackSignature(trackItems(planState,w,0)),trackSignature(before))
}
const s=fixture({returnStep:0,rings:false},4)
const day={cards:trackItems(s,1,0),date:'2026-03-02',w:1,i:0}
assert.equal(day.cards.length,3)
for(const c of day.cards){
 for(const r of c.rows){if(r.value==='')r.value=5;r.done=true}
 c.f.last='3'
}
const c=day.cards[0]
c.f.first='2'
const restored=JSON.parse(JSON.stringify(day))
assert.equal(trackSignature(day.cards),trackSignature(restored.cards))
const done=trackResult(s,restored)
assert.equal(Object.keys(done.logs).length,3)
assert.equal(Object.keys(s.logs).length,0)
const a=done.logs[c.id]
const fields={workoutDate:day.date,complete:'yes',slow:'no',speed:'Similar',form:'yes',actual:'2, 2, 2',joints:'',firstRir:'2',lastRir:'3',standardSet:'on',location:'',notes:'',sticking:'',modelValue:'12'}
assert.deepEqual(a,{...feedbackRecord(c.x,fields),sets:[1,2,3].map(number=>({number,reps:2,value:12,unit:'Target cm',rir:['2','','3'][number-1],setup:{}})),updatedAt:a.updatedAt,loggedAt:a.loggedAt})
assert.equal(verdict(a),'Morning check')
assert.equal(morningGroups(done,day.date)[day.date],undefined)
const ok=morningResult(done,day.date)
assert(Object.values(ok.logs).every(a=>a.joints==='ok'))
assert.equal(observationReason(ok.logs[c.id],1),'')
assert.equal(reviewEvidence(ok,movements(ok)[0],5).clean,1)
assert.equal(trainingPoints(ok).filter(r=>!r.reason).length,1)
const flagged=morningResult(done,day.date,{[c.id]:{location:'Shoulder',side:'Left',discomfort:'3'}})
assert.equal(returnStatus(flagged,'push').mode,'pause')
assert.equal(Object.values(flagged.logs).filter(a=>a.joints==='worse').length,1)
const partial=structuredClone(c)
partial.rows.pop()
assert.equal(trackFeedback(partial,day.date).complete,'no')
const aux=day.cards.find(c=>c.x.slot)
aux.rows[0].value=3
assert.equal(trackFeedback(aux,day.date).actualLoad,'')
const tri=day.cards.find(c=>c.x.slot==='triceps')
tri.rows.forEach(r=>{r.value=10;r.reps=15})
const withTri=morningResult(trackResult(s,day),day.date)
assert.equal(plan(withTri,2)[0].list.find(x=>x.slot==='triceps').loadKg,11)
for(const w of [4,8,16]){
 const test=fixture()
 if(w>4)test.tests[w-3]={}
 const cards=trackItems(test,w,1)
 const b=cards.find(c=>c.b)
 b.rows[0].done=true;b.f.test='2'
 const result=trackResult(test,{cards,w,i:1,date:'2026-12-01'}).benchmarks[b.id]
 assert.equal(result.confirmed,false)
 assert.equal(result.testRir,'2')
 assert.equal(result.point,null)
 assert.equal(result.day,1)
 assert.equal(result.vest,0)
}
const altered=structuredClone(c)
altered.f={changed:true,note:'More foot support',slow:true,cleanFirst:true,pain:true,location:'Elbow',painScore:'6',unusual:true,first:'2'}
const adverse=trackFeedback(altered,day.date)
assert.equal(verdict(adverse),'Pause')
assert(!adverse.standardSet)
assert.equal(adverse.cleanFirst,'on')
assert(observationReason(adverse,1))
const wall=fixture({},4)
for(const w of [1,2,3]){
 const cards=trackItems(wall,w,0)
 const main=cards[0]
 main.rows.forEach(r=>r.done=true)
 main.f.first='2';main.f.last='1'
 const date='2026-02-'+String(1+7*(w-1)).padStart(2,'0')
 Object.assign(wall,morningResult(trackResult(wall,{cards,w,i:0,date}),date))
}
assert(reviewEvidence(wall,movements(wall)[0],5).eligible)
assert.equal(trainingPoints(wall).filter(r=>!r.reason).length,3)
const timed=fixture({push:'planche',p:1,pull:'none'})
assert(trackItems(timed,1,0)[0].timed)
const t=JSON.parse(JSON.stringify({startedAt:1000,seconds:180}))
assert.equal(timerSeconds(t,81000),100)
assert.equal(timerSeconds(t,191000),-10)
assert.equal(holdSeconds(t,3000),-3)
assert.equal(holdSeconds(t,18000),12)
// Exercise the actual Cancel and All good handlers on a stamped workout.
let state=structuredClone(s),draft=null,saves=0
const original=structuredClone(state)
const elements={},$=id=>elements[id]??={close(){},showModal(){}}
const read=()=>draft,write=(key,value)=>{assert.equal(key,liveKey);draft=structuredClone(value);return true}
const localStorage={removeItem:key=>{assert.equal(key,'setform2-live-workout');draft=null}}
const persist=next=>{state=next;saves++;return true},confirm=()=>true,render=()=>{},esc=String
const setInterval=()=>0
drawTrack=()=>{}
trackScreen=()=>{}
startTrack(1,0)
live.cards[0].rows[0].done=true
saveLive()
assert.equal(draft.cards[0].x.logSlot.slotPurpose,'primary')
$('#track').onclick({target:{closest:()=>({dataset:{do:'discard'}})}})
assert.equal(live,null)
assert.equal(draft,null)
assert.equal(saves,0)
assert.deepEqual(state,original)
state=structuredClone(done)
const lab={ascentTimes:[1,1.25],paceLoss:20,stallThird:null,grinder:false,labRirRange:null,
  setIndex:1,recordedAt:'2026-03-02T18:00:00Z',mode:'press'}
state.logs[c.id].lab=lab
const before=structuredClone(state.logs)
assert.equal(before[c.id].snapshot.slotPurpose,'primary')
renderTrackHome()
const home=$('#trackHome')
assert.match(home.innerHTML,/All good/)
home.onclick({target:{dataset:{ok:day.date}}})
assert.equal(saves,1)
for(const [id,log] of Object.entries(before)){
  assert.deepEqual(state.logs[id],{...log,joints:'ok',morning:{date:'2026-03-03',response:'ok',location:'',side:'',discomfort:'0',unusual:false},updatedAt:state.logs[id].updatedAt})
}
console.log('Track · form parity, draft, morning batch, pause, accessories, benchmarks and timestamp timers passed')
`)(assert,{addEventListener(){}},{addEventListener(){}})

// Draft version, mismatched signature, recovery, failed save and discard
new Function('assert','document','window',fs.readFileSync('web/track.js','utf8')+'\n'+String.raw`
const stateBefore={c:{days:3},tests:{},logs:{}}
let state=stateBefore,stored=null,canSave=false
const elements={},$=id=>elements[id]??={close(){},showModal(){}}
const read=()=>stored,write=(key,value)=>{stored=value;return true}
const localStorage={removeItem:key=>{assert.equal(key,'setform2-live-workout');stored=null}}
const persist=next=>{if(canSave)state=next;return canSave},esc=String,show=()=>{},alert=()=>{},confirm=()=>true,render=()=>{}
const setInterval=()=>0,localDate=()=>'2026-03-02',sessionWeek=()=>[{day:'Day 1',list:[]}]
drawTrack=()=>{}
trackScreen=()=>{}
trackItems=()=>[{x:{n:'Press'},unit:'kg',rows:[{done:true,reps:17,value:5},{done:false,reps:8,value:5}]}]
const resume=()=>startTrack(1,0,true)
resume()
assert.equal(stored.v,1)
delete stored.v
resume()
assert.equal(stored.v,1)
const old={...stored,signature:'old signature'}
delete old.v
stored=old
resume()
$('#keepSets').onclick()
assert.equal(stored,old)
canSave=true
$('#keepSets').onclick()
assert.equal(stored,null)
assert.equal(state.recoveredWorkouts.length,1)
assert.match(state.recoveredWorkouts[0],/Press · 17 reps · 5 kg/)
assert.doesNotMatch(state.recoveredWorkouts[0],/8 reps/)
assert.deepEqual(state.logs,{})
stored=old
resume()
$('#discardSets').onclick()
assert.equal(stored,null)
assert.equal(state.recoveredWorkouts.length,1)
resume()
assert.equal(stored.v,1)
// Dismiss only the selected note after a successful save
state.recoveredWorkouts.push('Another workout')
renderTrackHome()
const home=$('#trackHome')
assert.match(home.innerHTML,/data-dismiss-note="1"/)
const dismiss=()=>home.onclick({target:{dataset:{dismissNote:'0'}}})
canSave=false
dismiss()
assert.equal(state.recoveredWorkouts.length,2)
canSave=true
dismiss()
assert.deepEqual(state.recoveredWorkouts,['Another workout'])
assert.doesNotMatch(home.innerHTML,/17 reps/)
dismiss()
assert.doesNotMatch(home.innerHTML,/Recovered workout notes/)
console.log('Draft version, recovery as notes, failed save and discard passed')
`)(assert,{addEventListener(){}},{addEventListener(){}})
