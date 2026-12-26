import assert from 'node:assert/strict'
import {api,fixture,progress,cfg,fill,dates} from './helpers/training.mjs'
import {wallMeasurement,sameSetup,labelAgreement,eligible,predict,report} from '../web/lab-study.js'
import {attachmentMatches,studyDefaults} from '../web/lab-attachment.js'
const wall={mode:'wall',direction:'target',depth:2,hands:5,bw:90,load:0,variation:'X',intent:'work',
 quality:true,blind:true,rating:2,count:5,total:5,loss:24,blindLabel:{visibility:'clear',count:5},originalCount:5,date:'2026-03-03'}
const deficit={...wall,direction:'deficit'}
const historic={...wall,hands:undefined}
const set={unit:'Deficit cm',value:2,setup:{direction:'Deficit',handHeight:'5'}}
assert(wallMeasurement(wall)&&wallMeasurement(deficit))
assert(!wallMeasurement(historic));assert(!sameSetup(wall,historic))
assert(!sameSetup(deficit,wall));assert(!sameSetup(deficit,{...deficit,hands:4}))
assert(!wallMeasurement({...deficit,hands:1}));assert(!wallMeasurement({...wall,direction:'floor'}))
assert(wallMeasurement({...wall,direction:'floor',depth:0,hands:0}))
assert(!attachmentMatches(historic,set));assert(!attachmentMatches(wall,set));assert(attachmentMatches(deficit,set))
assert(!attachmentMatches({...deficit,missingFrames:true},set))
assert(!attachmentMatches(deficit,{...set,unit:'Target cm'}))
assert(!attachmentMatches(deficit,{...set,setup:{direction:'Deficit'}}))
const diary=[wall,deficit,historic,{...wall,originalCount:4},{...wall,missingFrames:true},{...wall,blindLabel:{visibility:'unclear',count:3}}]
assert.deepEqual(labelAgreement(diary,wall),{usable:2,missing:2,disagree:1,meanDifference:.5})
assert(!eligible({...wall,missingFrames:true}));assert(!eligible(historic))
assert(!eligible({...wall,blind:false}));assert(eligible({...wall,rating:0}))
assert.equal(predict(diary,{...wall,id:'unseen',missingFrames:true}).point,null)
assert.equal(report(diary,deficit).n,1)
console.log('Signed wall setup, support-height migration, mismatched attachments, blind ratings and missing frames passed')
function first(s,kind){
 const cards=Array.from({length:s.c.days},(_,i)=>api.trackItems(s,1,i)).flat()
 const c=cards.find(c=>api.movementKind(c.x.n)===kind&&c.x.key)
 assert(c,kind);return fill(c)
}
function record(c){
 const a=api.trackFeedback(c,dates(1,0))
 a.joints='ok';a.morning={date:dates(1,1),response:'ok'}
 return a
}
function match(s,c,expect=true){
 const a=record(c),issue=api.measuredSetsIssue(a,true)
 assert.equal(!issue,expect,c.x.n+' · '+issue)
 return a
}
// Old tests have top-level measurements only. Existing Quick log rows can
// mix omitted fields, empty strings and the current explicit defaults.
for(const kind of ['pull','dip']){
 const s=fixture({push:'dip',p:3,pull:'pullup',q:3,days:3})
 const t=api.movements(s,1).find(t=>api.movementKind(t.name)===kind)
 const base=s.tests[1][t.key]
 delete base.setupValues
 delete base.setupVerified
 const c=first(s,kind),a=record(c)
 const ref=a.snapshot.reference
 assert.equal(ref.range,'Full')
 assert.equal(ref.assistance,'None')
 const current=api.skillSignature(c.x.n,ref,true)
 delete ref.range
 delete ref.assistance
 delete a.standardSet
 delete a.sets[0].setup.range
 delete a.sets[0].setup.assistance
 Object.assign(a.sets[1].setup,{range:' ',assistance:''})
 const retest={...base,setupValues:{...ref,range:'',assistance:' '},max:base.max+1}
 const before=JSON.stringify({a,base,retest})
 assert.equal(api.measuredSetsIssue(a,true),'')
 assert.equal(api.skillSignature(c.x.n,a.sets[0].setup,true),current)
 assert.equal(api.testEvidenceIssue(t,base),'')
 assert.equal(api.testEvidenceIssue(t,retest),'')
 assert.notEqual(api.compareTest(base,retest,s.c),null)
 if(kind==='pull')assert.equal(api.modelSpec(s,t,base).context,current)
 assert.equal(JSON.stringify({a,base,retest}),before)
 for(const [key,value] of [['range','Partial'],['assistance','Band']]){
  const changed=structuredClone(a)
  changed.sets.at(-1).setup[key]=value
  assert(api.measuredSetsIssue(changed,true))
  assert.equal(api.verdict(changed),'Hold')
  const different={...retest,setupValues:{...retest.setupValues,[key]:value}}
  assert(api.testEvidenceIssue(t,different))
  assert.equal(api.compareTest(base,different,s.c),null)
 }
 // Only the two documented defaults can be inferred.
 delete a.sets[0].setup.bw
 assert.match(api.measuredSetsIssue(a,true),/bodyweight/i)
}
console.log('Legacy pull and dip defaults, saved mixed-era sets and retest comparisons passed')
{
 const s=fixture({push:'wall',pull:'pullup',p:2,q:3,days:3})
 const tests=api.movements(s,1).filter(t=>t.name==='Box HSPU')
 const labels=tests.map(t=>api.boxDescription(s,t,api.bench(s,1,t)))
 assert(labels.some(l=>l.includes('Shallow')&&l.includes('11 cm')&&l.includes('Feet marks')&&l.includes('Hands marks')))
 assert(labels.some(l=>l.includes('Deep')&&l.includes('22 cm')))
 assert.notEqual(api.skillSignature('Box HSPU',api.bench(s,1,tests[0]).setupValues),api.skillSignature('Box HSPU',api.bench(s,1,tests[1]).setupValues))
 const c=first(s,'box')
 match(s,c)
 c.rows[0].setup.feet='new position';match(s,c,false)
 const w=first(s,'wall')
 const defaults=studyDefaults(w,dates(1,0),90)
 assert.equal(defaults.direction,'target')
 w.rows.at(-1).value+=1;match(s,w,false)
 const changed=first(s,'wall')
 for(const r of changed.rows){r.value=2;r.setup.handHeight=5}
 changed.rows[0].setup.direction='Deficit'
 const split=match(s,changed,false)
 assert.equal(split.sets[0].unit,'Deficit cm')
 assert.equal(split.sets[1].unit,'Target cm')
 assert.match(split.notes,/2 Deficit cm, 2 Target cm/)
 assert(attachmentMatches(deficit,split.sets[0]))
 assert(!attachmentMatches(wall,split.sets[0]))
 assert(attachmentMatches(wall,split.sets[1]))
 changed.unit='Deficit cm'
 assert.equal(studyDefaults(changed,dates(1,0),90).direction,'target')
 const pull=first(s,'pull')
 const a=match(s,pull)
 assert.equal(a.sets[0].systemKg,90+pull.rows[0].value)
 pull.rows[0].value-=2.5
 pull.rows[0].setup.bw=92.5
 match(s,pull,false)
 pull.rows[0].value+=2.5;pull.rows[0].setup.bw=90
 pull.rows[0].setup.implement='Backpack'
 match(s,pull,false)
 const test=api.movements(s,1).find(t=>api.isWeightedPull({n:t.name}))
 const current=api.bench(s,1,test)
 assert.equal(api.compareTest(current,{...current,grip:'Underhand fixed bar'},s.c),null)
 const history=progress(s,1)
 const id='3-'+test.tracks[0]
 history.logs[id].sets[0].setup.grip='Rings'
 assert(!api.reviewEvidence(history,test,5).good)
 console.log('Box roles, wall depth, total system load, implement and grip separation passed')
}
{
 const s=fixture(cfg('one',2,3)),c=first(s,'unilateral')
 c.rows[0].setup.left=5;c.rows[0].setup.right=2;c.rows[0].reps=5
 const a=match(s,c);assert.equal(a.sets[0].reps,2);assert.equal(a.sets[0].enteredReps,5)
 c.rows[0].setup.direction='None';match(s,c,false)
 const d=fixture(cfg('dip',3,3)),dip=first(d,'dip')
 match(d,dip);dip.rows[0].setup.dipSetup='narrow';match(d,dip,false)
 for(const [goal,level,kind,field,v] of [['planche',3,'planche','toes','Light'],['lever',4,'lever','line','Broke'],
  ['ninety',4,'transition','press','Missed'],['hand',1,'balance','entries',0]]){
  const plan=fixture(cfg(goal,level,3)),card=first(plan,kind)
  match(plan,card)
  card.rows[0].setup[field]=v;match(plan,card,false)
 }
 console.log('Weaker side, assistance, dip setup, planche, lever, transition and balance checks passed')
}
{
 const s=fixture({push:'wall',pull:'pullup',p:2,q:3,days:3})
 const c=first(s,'pull'),r=record(c),t=api.movements(s,1).find(t=>t.name===c.x.n)
 assert(!api.evidenceIssue(s,t,r,1))
 r.importPending=true;assert(api.evidenceIssue(s,t,r,1))
 r.importPending=false;r.morning.date=r.workoutDate;assert(api.evidenceIssue(s,t,r,1))
 r.morning.date=dates(1,1);r.snapshot.reference=undefined
 assert(api.evidenceIssue(s,t,r,1))
 const fields={...r,reviewReference:'on'};delete fields.snapshot
 const corrected=api.feedbackRecord(c.x,fields,r)
 assert(corrected.snapshot.reference)
 assert.equal(corrected.snapshot.reference.implement,r.sets[0].setup.implement)
 assert(!r.snapshot.reference)
 console.log('Pending imports and missing original measurements stay out until corrected explicitly')
}
{
 const s=fixture({push:'wall',pull:'pullup',p:3,q:3,days:3})
 const full=first(s,'wall')
 const current=studyDefaults(full,dates(1,0),90)
 assert.equal(current.depth,18)
 assert.equal(current.direction,'deficit')
 assert(attachmentMatches(current,{...full.rows[0],unit:full.unit}))
 assert(!attachmentMatches({...current,direction:'target'},{...full.rows[0],unit:full.unit}))
 match(s,full)
 const pull=first(s,'pull'),a=record(pull)
 const lift=api.movements(s,1).find(t=>t.name===pull.x.n)
 assert(!api.evidenceIssue(s,lift,a,1))
 const former=JSON.stringify(a)
 s.weighIns={1:95};s.weighDates={1:dates(1,1)}
 assert.equal(api.bodyAt(s,1),95)
 assert.equal(api.evidenceIssue(s,lift,a,1),'')
 assert.equal(JSON.stringify(a),former)
 const updated=first(s,'pull')
 assert.equal(updated.rows[0].setup.bw,95)
 assert.equal(a.sets[0].setup.bw,90)
 const wall=first(fixture(cfg('wall',2)),'wall')
 wall.unit='Deficit cm'
 match(s,wall,false)
 console.log('Full-ROM clips need their own signed distance. Same-week weigh-ins preserve the original dose.')
}
