// Run from the repository root. All training and equipment data are synthetic.
import assert from 'node:assert/strict'
import {api,fixture,logweek} from '../tests/helpers/training.mjs'
const {normalizeTraining,sessionWeek,plan,movements,bench,liftScript,trackItems,missingPull,returnStatus}=api
const legacy={rehab:true,returnStep:3}
const names=/Pulling rehab|Neutral cable pulldown|Feet-assisted (ring|bar) pull|Bodyweight pull-up|wrist curl|wrist flexion|band lowering|return to pulling/i
assert(!('rehab' in api.defaults||'returnStep' in api.defaults))
for(const pull of ['pullup','chin','lever','one']){
 for(const days of [2,3,4]){
  const normal=fixture({pull,q:3,days})
  const restored=structuredClone(normal)
  Object.assign(restored.c,legacy)
  restored.returnStages={1:0,3:1,5:2,9:3,13:4}
  restored.elbow={stop:true,q:{screen:'urgent',pull:'wait'},rows:[{date:'2026-04-04'}]}
  const upgraded=normalizeTraining(restored)
  assert.deepEqual(normalizeTraining(upgraded),upgraded)
  assert.deepEqual(upgraded.c,normal.c)
  assert(!upgraded.elbow&&!upgraded.returnStages)
  for(const w of [1,2,4,5,8,9,12,13,16]){
   assert.deepEqual(sessionWeek(upgraded,w),sessionWeek(normal,w))
   assert.doesNotMatch(liftScript(upgraded,[w]).script,names)
  }
  assert.equal(missingPull(upgraded,1),undefined)
  assert.deepEqual(api.carryRecovery(restored),{carryPauses:{}})
 }
}
for(const pull of ['pullup','chin']){
 const s=fixture({pull,q:2,p:2,days:3})
 const base=fixture({pull,q:3,p:2,days:3})
 const t=movements(base).find(t=>t.weighted)
 // Original W1 positions were press, return work, delts, triceps.
 // On Day 2 the light pull was absent. Testing order was all three presses.
 Object.assign(s.c,legacy)
 s.tests={1:Object.fromEntries(Object.entries(base.tests[1]).filter(([k])=>k!==t.key)),3:{[t.key]:base.tests[1][t.key]}}
 s.week=3;s.planId='same';s.cycleId='ongoing'
 s.pullStart=3;s.returnStages={1:2}
 const press='1-2-0',newPress='1-2-1',part='-part-session'
 const assist={snapshot:{n:'Feet-assisted ring pull',rehab:true},aux:true,actual:'1, 2'}
 const pressLog={workoutDate:'2026-08-15',actual:'4, 4',complete:'yes',joints:'ok',snapshot:{n:'Box HSPU',s:2,r:4}}
 const symptom='1-2-pain-4-0-draft'
 s.logs={[press]:pressLog,[press+part]:{...pressLog,split:true},'1-2-1':assist,
  '1-1-1':{snapshot:{n:'Ring push-up'},aux:true,actual:'8, 8'},
  [symptom]:{snapshot:{n:'Wall HSPU partials'},actual:'',stopReason:'Pain',discomfort:'2',joints:'ok'}}
 s.checks={[press]:true,'1-2-1':true,'2-2-2':true}
 s.imported={'1-1-2':{title:'Lateral raise'},'2-2-3':{title:'Cable pressdown'}}
 s.splitSets={[press]:1};s.timeBudgets={'1-1':{omitted:['1-1-1']}}
 s.benchmarks={'4-3':{day:2,week:4,max:6}}
 s.visits={'4-3':{date:'2026-09-11'}}
 s.links={1:{manifest:[{id:press,n:'Box HSPU'},{id:'1-2-1',n:assist.snapshot.n}]}}
 const before=structuredClone(s),after=normalizeTraining(s)
 assert.deepEqual(s,before)
 assert.equal(after.planId,s.planId);assert.equal(after.cycleId,s.cycleId)
 assert.equal(after.c.q,3);assert.equal(after.week,3)
 assert(!after.pullStart&&!after.returnStages)
 assert.deepEqual(after.logs[newPress],pressLog)
 assert(after.logs[newPress+part].split&&after.splitSets[newPress]===1)
 assert.deepEqual(after.logs[symptom],s.logs[symptom])
 assert.equal(after.logs['1-1-2'].snapshot.n,'Ring push-up')
 assert.equal(after.logs[press],undefined)
 assert.deepEqual(after.pastSessions.logs['1-2-1'],assist)
 assert.equal(after.checks[newPress],true);assert.equal(after.checks[press],undefined)
 assert.equal(after.imported['1-1-3'].title,'Lateral raise')
 assert.equal(after.imported['2-2-3'].title,'Cable pressdown')
 assert.deepEqual(after.timeBudgets['1-1'].omitted,['1-1-2'])
 assert.deepEqual(after.links[1].manifest,[{id:newPress,n:'Box HSPU'}])
 assert.equal(after.benchmarks['4-3'].max,6)
 assert.equal(after.visits['4-3'].date,'2026-09-11')
 assert.equal(bench(after,3,t).kg,base.tests[1][t.key].kg)
 assert.equal(api.historyFor(after,t,1,3).length,0)
 const pullCard=trackItems(after,3,2).find(c=>c.x.n===t.name)
 assert(pullCard.val>0&&pullCard.rows.length>1&&!pullCard.x.modification)
 assert(trackItems(after,3,2).some(c=>c.x.slot==='biceps'))
 assert.deepEqual(normalizeTraining(JSON.parse(JSON.stringify(after))),after)
}
{
 const s=logweek(fixture({pull:'none',arms:false,side:false,rings:false}),1)
 Object.assign(s.c,legacy,{pull:'pullup',q:3})
 s.benchmarks={'4-1':{week:4,max:7},'4-2':{week:4,max:4}}
 s.visits={'4-1':{date:'2026-09-09'}}
 s.testAttempts=[{id:'4-2',result:{max:1}}]
 const migrated=normalizeTraining(s)
 assert.equal(migrated.benchmarks['4-2'].max,7)
 assert.equal(migrated.benchmarks['4-3'].max,4)
 assert.equal(migrated.visits['4-2'].date,'2026-09-09')
 assert.equal(migrated.testAttempts[0].id,'4-3')
 const t=missingPull(migrated,1)
 assert.equal(t.name,'Weighted pull-up')
 assert.equal(missingPull(migrated,5),undefined)
 assert(!trackItems(migrated,1,2).some(c=>c.x.n===t.name))
 migrated.tests[1][t.key]={skip:true}
 assert.equal(missingPull(migrated,1),undefined)
}
{
 const s=fixture({pull:'none'})
 s.c.rehab=true
 assert.equal(missingPull(normalizeTraining(s),1),undefined)
 assert(!plan(normalizeTraining(s),1).some(d=>d.list.some(x=>api.recoveryGroup(x.n)==='pull')))
}
{
 const s=fixture({pull:'pullup',q:3})
 const baseline=plan(s,1)[2].list[0]
 s.logs['1-0-1']={complete:'no',joints:'worse',discomfort:'6',location:'Elbow',snapshot:{n:'Weighted pull-up'}}
 const stop=returnStatus(s,'pull')
 assert.equal(stop.mode,'pause')
 assert(!plan(s,1)[2].list[0].s)
 s.releases={pull:{event:stop.event,token:stop.token,after:stop.latest}}
 assert.equal(returnStatus(s,'pull').mode,'')
 const regular=plan(s,1)[2].list[0]
 assert.deepEqual([regular.s,regular.r,api.loadOn(regular)],[baseline.s,baseline.r,api.loadOn(baseline)])
 assert(!regular.returning&&!regular.modification)
 s.c.stationKg=0
 assert(!plan(s,1)[2].list[0].s)
 s.logs['1-0-1'].discomfort='8'
 assert.equal(returnStatus(s,'pull').mode,'pause')
}
console.log('Regular pulling, archived records, stable press and test history, manual symptom pauses and station limits passed')
