import assert from 'node:assert/strict'
import {api,levels,cfg,fixture,dates,logday,logweek,progress,review,fill} from './helpers/training.mjs'
const config={push:'wall',pull:'pullup',p:2,q:3,days:3}
const names=new Set()
function checkName(n,expected){
 // Supine core work has no loaded press or pull contact.
 if(n==='Hollow body hold')return assert.equal(api.recoveryGroup(n),'')
 names.add(n)
 assert.ok(['push','pull'].includes(api.recoveryGroup(n)),'Unreviewed movement · '+n)
 if(expected)assert.equal(api.recoveryGroup(n),expected,n)
}
for(const {id,level,side} of levels){
 for(const days of [2,3,4]){
  const c={...config,...(side==='push'?{push:id,p:level}:{pull:id,q:level}),days}
  const s=fixture(c)
  for(const t of api.movements(s,1))checkName(t.name)
  for(const w of [1,4])for(const d of api.sessionWeek(s,w)){
   for(const x of d.list.concat(d.practice))checkName(x.n)
   for(const b of d.benchmarks)checkName(b.t.name)
  }
  for(const group of ['push','pull']){
   const pain={stopReason:'Pain',workoutDate:'2026-10-10',location:'Elbow',discomfort:'7',actual:'',complete:'no',joints:'',snapshot:{n:group==='push'?'Wall heel pulls':'Neutral cable pulldown'}}
   const held={...s,logs:{'3-3-pain':pain}}
   const before=JSON.stringify(held.logs)
   for(let i=0;i<days;i++){
    const cards=api.trackItems(held,1,i)
    assert.ok(!cards.some(c=>api.recoveryGroup(c.x.n)===group),JSON.stringify([c,group,cards.map(c=>c.x.n)]))
   }
   for(const d of api.sessionWeek(held,4)){
    assert(!d.benchmarks.some(b=>api.recoveryGroup(b.t.name)===group&&!b.reason))
    assert(!d.practice.some(x=>api.recoveryGroup(x.n)===group))
   }
   assert.equal(JSON.stringify(held.logs),before)
   assert(api.carryRecovery(held).carryPauses[group])
  }
 }
}
for(const [slot,entry] of Object.entries(api.accessorySlots))for(const [name] of entry.choices)checkName(name,slot==='biceps'?'pull':'push')
for(const n of ['Deficit wall HSPU','Wall heel pulls','Protracted plank'])checkName(n,'push')
console.log(names.size+' pressing and pulling exercises plus one neutral core exercise · earlier days and retests held')
{
 const s=fixture(config),card=api.trackItems(s,1,0)[0]
 Object.assign(card.f,{pain:true,location:'Wrist',side:'Left',painScore:'7',unusual:true})
 const date='2026-12-24'
 const out=api.trackResult(s,{w:1,i:0,date,cards:[card]})
 const same=api.morningResult(out,date)
 assert.deepEqual(out,same)
 const a=out.logs[card.id];assert.equal(a.actual,'');assert.equal(a.complete,'no')
 assert.equal(api.verdict(a),'Pause')
 a.workoutDate='2026-12-23'
 const result=api.morningResult(out,a.workoutDate,{[card.id]:{location:'Shoulder',side:'Right',discomfort:'2'}}).logs[card.id]
 assert.equal(result.during.side,'Left');assert.equal(result.morning.side,'Right')
 assert.equal(result.discomfort,'7');assert(api.highSymptoms(result))
 assert.equal(result.morning.date,'2026-12-24')
 const test=api.sessionWeek(s,4).flatMap(d=>d.benchmarks)[0]
 const card2={...card,id:test.id,b:test,rows:[]}
 const failed=api.trackResult(s,{w:4,i:0,date,cards:[card2]})
 assert.equal(Object.values(failed.logs)[0].attempt,'Retest')
 assert.equal(Object.values(failed.logs)[0].actual,'')
 assert.equal(Object.keys(failed.benchmarks||{}).length,0)
 console.log('Same-day rejection, separate observations and zero-rep stops passed')
}
{
 const s=fixture(config),date=dates(4,0)
 s.benchmarks={'4-1':{date,max:5},'4-2':{date,max:7}}
 assert.equal(api.testDensity(s,date,['4-3']).excess,true)
 assert.equal(api.testDensity(s,date,['4-1']).excess,false)
 assert.equal(api.testDensity(s,dates(4,1),['4-3']).excess,false)
 s.c.stationKg=91
 const x=api.sessionWeek(s,1).flatMap(d=>d.list).filter(api.isWeightedPull)
 assert(x.length)
 assert(x.every(z=>!z.s||api.loadOn(z)+90<=91))
 assert(!api.sessionWeek(s,4).some(d=>d.benchmarks.some(b=>b.weighted&&!b.reason)))
 assert(api.equipmentIssue(s,'Weighted pull-up',1,{value:1,setup:{bw:91}}))
 const dip=fixture({...config,push:'dip',p:3,dipLimit:105,stationKg:300})
 assert(!api.dipAllowed(dip,1,16));assert(api.pullAllowed(dip,1,16))
 assert(api.sessionWeek(dip,1).flatMap(d=>d.list).filter(x=>x.n==='Weighted dip').every(x=>!x.s||api.loadOn(x)<=15))
 assert(api.equipmentIssue(dip,'Weighted dip',1,{value:14,setup:{bw:92}}))
 assert(!api.vestAllowed({...s,c:{...s.c,fixedVest:true,vestLimit:0,vestCapSet:true}},2))
 console.log('Independent dip, pulling and vest caps, rechecks by date and combined mass passed')
}
{
 const s=fixture(config),card=fill(api.trackItems(s,1,0)[0])
 card.rows.at(-1).done=false
 for(const stop of ['Time','Interrupted','Unknown']){
  card.f.stop=stop
  const a=api.trackFeedback(card,dates(1,0));a.joints='ok'
  assert.equal(api.verdict(a),'Hold');assert.match(api.verdictLabel(a),/^Hold/)
 }
 card.f.stop='Fatigue'
 const first=api.trackFeedback(card,dates(1,0));first.joints='ok'
 assert.equal(api.verdict(first),'Repeat')
 s.logs['1-0-0']=first;s.logs['2-0-0']={...first,workoutDate:dates(2,0)}
 assert.equal(api.verdict(s.logs['2-0-0'],s,'2-0-0'),'Reduce')
 const stats=api.blockStats(s,1);assert.equal(stats[0].repeat,1);assert.equal(stats[1].reduce,1)
 console.log('Scheduling stops and history-aware verdicts passed')
}
{
 let s=progress(fixture(config),1)
 const t=api.movements(s,4)[0]
 const normal={...api.bench(s,4,t),max:6,setupVerified:false}
 assert.equal(api.decision(s,t,5,normal,'test').action,'Advance')
 const a={...normal,max:30,setupChanged:true}
 const stopped=api.decision(s,t,5,a,'test')
 assert(stopped.reviewHold)
 assert.equal(stopped.doseTest.max,api.bench(s,4,t).max)
 assert.equal(api.testPoint(s,t,{...a,confirmed:true,testRir:'2',max:8},4),null)
 const id='3-'+t.tracks[0]
 s.logs[id].sets[0].setup.hands='different'
 assert(!api.reviewEvidence(s,t,5).good)
 assert.equal(api.trainingPoints(s).find(p=>p.id===id).error,null)
 console.log('Flagged high retest cannot change dose, measured setup correction removes learning credit')
}
{
 const s=fixture(config)
 const row=(workoutDate,checked,fields={})=>({
  workoutDate,actual:'1',complete:'yes',joints:'ok',form:'yes',slow:'no',discomfort:'0',
  snapshot:{n:'Wall HSPU partials',s:1,r:1,returning:true},morning:{date:checked,response:'ok'},...fields
 })
 s.logs={
  '1-0-0':row('2026-09-11','2026-09-12',{actual:'',complete:'no',discomfort:'6',stopReason:'Pain'}),
  '1-1-0':row('2026-09-09','2026-09-10',{resumed:true}),
  '1-2-0':row('2026-09-16','2026-09-17')
 }
 assert.equal(api.returnStatus(s,'push').mode,'pause')
 s.logs['1-1-0'].workoutDate='2026-09-13'
 s.logs['1-1-0'].morning.date='2026-09-13'
 assert.equal(api.returnStatus(s,'push').days,0)
 s.logs['1-1-0'].morning.date='2026-09-14'
 const path=api.returnStatus(s,'push')
 assert.equal(path.days,2)
 s.releases={push:{after:path.latest,event:path.event,token:path.token}}
 assert.equal(api.returnStatus(s,'push').mode,'')
 s.logs['1-0-0'].discomfort='8'
 assert(api.returnStatus(s,'push').mode)
 s.logs['1-0-0'].discomfort='6'
 s.logs['1-2-0'].morning.date='2026-12-25'
 assert.equal(api.returnStatus(s,'push').days,1)
 console.log('Pressing requires actual work and later checks after the stop. Edited events need a fresh confirmation.')
}
{
 const s=fixture(config),t=api.movements(s,1).find(t=>t.name==='Weighted pull-up')
 const base=api.bench(s,1,t)
 const spec=api.modelSpec(s,t,base)
 s.modelHistory=Array.from({length:6},(_,i)=>({key:spec.key,value:10+i,capacity:10-i,day:i,cycle:1,
   date:'2026-09-0'+(i+1),bw:90,reason:'',context:i===1?undefined:i===3?'Rings':spec.context}))
 assert.equal(api.fitModel(s,spec).clean.length,4)
 const other=api.modelSpec(s,t,{...base,setupValues:{...base.setupValues,implement:'Vest'}})
 assert.equal(api.fitModel(s,other).clean.length,0)
 const automatic=api.modelSpec(s,t,{...base,setupVerified:false})
 assert.equal(api.fitModel(s,automatic).clean.length,4)
 const unknown=api.modelSpec(s,t,{...base,setupValues:{...base.setupValues,bw:''}})
 assert.equal(api.fitModel(s,unknown).clean.length,0)
 console.log('Only measured, matching setups inform calibration')
}
