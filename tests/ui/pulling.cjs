const {run,assert}=require('./dom.cjs')
async function test(){
 const {api,fixture}=await import('../helpers/training.mjs')
 const oldText=/elbow plan|return to pulling|pulling rehab|protected pulling|rehab stage|return stage|no pulls or curls/i
 const legacy=()=>{
  const s=fixture({push:'wall',pull:'none',q:3,days:3,arms:false,side:false,rings:false})
  Object.assign(s.c,{pull:'pullup',rehab:true,returnStep:3})
  Object.assign(s,{cycleId:'test-cycle',planId:'test-plan',revision:4,edition:'test-edition',returnStages:{2:4},
   elbow:{q:{screen:'review',pull:'wait'},rows:[{date:'2026-03-03',side:'Left',pain:1,effort:'easy'}]}})
  return s
 }
 {
  const t=run(legacy())
  for(const name of ['train','plan','more','progress']){
   t.click('#dock [data-view='+name+']')
   assert.doesNotMatch(t.$('#program').textContent,oldText)
  }
  assert.match(t.$('#numbers').textContent,/Archived entries · 1/)
  assert.match(t.$('#numbers').textContent,/2026-03-03/)
  t.click('#dock [data-view=more]')
  for(const btn of ['#profile','#quickRecovery','#guide']){
   t.click(btn)
   assert.doesNotMatch(t.$('#modal').textContent,oldText)
   assert(!t.$('#rehab')&&!t.$('#returnStep'))
   t.click('#close')
  }
  t.exec('studio.profile()')
  assert.doesNotMatch(t.$('#modal').textContent,oldText)
  assert(!t.$('select[name=constraint] option[value=pull]'))
  t.close()
 }
 {
  // A v54 pressing row moved from 1-2-0 to 1-2-1. Retain its set,
  // but never move work from the retired adjacent slot onto a regular pull.
  const key='setform2-live-workout'
  const s=legacy()
  const t=run(s)
  const d=t.exec('({v:1,w:1,i:2,day:"Day 3",date:localDate(),quick:true,cards:trackItems(state,1,2),...sessionStore.newDraft(state,1,2)})')
  assert.equal(d.cards.length,1)
  const press=d.cards[0]
  press.rows[0].done=true
  press.id=press.x.id='1-2-0'
  press.x.track='2-0'
  const retired={id:'1-2-1',x:{n:'Feet-assisted bar pull',s:2,r:3,rir:4,rehab:true,auxId:'1-2-1'},target:3,val:0,f:{},unit:'kg',rows:[0,1].map(()=>({reps:3,value:0,done:false,setup:{}}))}
  d.cards.push(retired)
  d.signature=t.exec('trackSignature('+JSON.stringify(d.cards)+')')
  t.close()
  const u=run(s,()=>{},{[key]:JSON.stringify(d)})
  u.click('[data-resume]')
  assert(u.$('#track').open)
  assert.equal(u.draft().cards[0].id,'1-2-1')
  assert.equal(u.draft().cards[0].x.n,'Box HSPU')
  assert(u.draft().cards[0].rows[0].done)
  assert.equal(u.draft().cards.length,1)
  assert(u.exec('trackSignature(trackItems(state,1,2))===live.signature'))
  u.close()
  for(const edit of [()=>retired.rows[0].done=true,()=>retired.f.pain=true,()=>retired.rows[0].reps=2]){
   edit()
   const v=run(s,()=>{},{[key]:JSON.stringify(d)})
   v.click('[data-resume]')
   assert(!v.$('#track').open)
   assert(v.$('#draftDownload')&&v.$('#keepSets'))
   assert.equal(v.store.getItem(key),JSON.stringify(d))
   assert.deepEqual(v.data().logs,{})
   v.close()
   retired.f={};retired.rows[0].done=false
  }
 }
 {
  const s=fixture({push:'wall',pull:'pullup',q:3})
  const normal=api.plan(s,1)[2].list[0]
  s.logs['1-0-1']={stopReason:'Pain',discomfort:'6',location:'Elbow',complete:'no',actual:'',joints:'worse',snapshot:{n:'Weighted pull-up',s:3,r:3}}
  const t=run(s)
  assert.equal(t.exec("returnStatus(state,'pull').mode"),'pause')
  t.click('[data-path=recovery]')
  assert.doesNotMatch(t.$('#modal').textContent,/assisted|stage|elbow plan|[0-9]\/2|re-entry/i)
  t.save('form[data-release=pull]')
  assert.equal(t.exec("returnStatus(state,'pull').mode"),'')
  const x=api.plan(t.data(),1)[2].list[0]
  assert.deepEqual([x.s,x.r,api.loadOn(x)],[normal.s,normal.r,api.loadOn(normal)])
  assert.deepEqual(t.data().logs,s.logs)
  const u=run(t.data())
  assert.equal(u.exec("returnStatus(state,'pull').mode"),'')
  u.close()
  t.close()
 }
 for(const week of [4,8,16]){
  const s=legacy()
  s.week=week
  if(week>4)s.reviews[week-3]={}
  const t=run(s)
  t.click('[data-path="pullTest"]')
  t.change('#pullBaseline [name=max]',6)
  t.change('#pullBaseline [name=kg]',20)
  t.change('#pullBaseline [name=grip]','Overhand fixed bar')
  t.change('#pullBaseline [data-setup=implement]','Belt')
  t.click('#pullBaseline [data-verified]')
  t.save('#pullBaseline')
  const after=t.data()
  assert(!t.$('#dialog').open,t.$('#pullError')?.textContent)
  const visit=api.sessionWeek(after,week).flatMap(d=>d.benchmarks).find(b=>b.weighted)
  assert.equal(visit.record.max,6)
  assert.equal(visit.record.kg,20)
  assert(!visit.record.confirmed)
  assert(!api.trackItems(after,week,visit.day).some(c=>c.id===visit.id))
  t.exec('reviewBlock('+(week+1)+')')
  assert(t.$('#review'))
  assert.equal(t.all('#review .testitem')[visit.index].querySelector('[name=max]').value,'6')
  t.close()
 }
 for(const [pull,q,week] of [['pullup',1,1],['chin',2,5],['one',2,9],['lever',3,13]]){
  const s=legacy()
  Object.assign(s.c,{pull,q})
  const target=fixture({pull,q})
  const movement=api.movements(target).find(x=>api.recoveryGroup(x.name)==='pull')
  const measured=api.bench(target,1,movement)
  s.week=week
  if(week>1)s.reviews[week]={}
  const t=run(s)
  t.click('[data-path="pullTest"]')
  t.change('#pullBaseline [name=max]',measured.max)
  for(const el of t.all('#pullBaseline [data-setup]')){
   const k=el.dataset.setup
   if(measured.setupValues[k]!=null)t.change('#pullBaseline [data-setup='+k+']',measured.setupValues[k])
  }
  t.click('#pullBaseline [data-verified]')
  t.save('#pullBaseline')
  assert(!t.$('#dialog').open,t.$('#pullError')?.textContent)
  const after=t.data()
  assert.equal(after.week,week)
  assert.equal(api.bench(after,week,movement).max,measured.max)
  assert(api.trackItems(after,week,0).some(c=>c.x.n===movement.name&&c.rows.length>0),movement.name)
  assert(!t.$('[data-path="pullTest"]'))
  t.close()
 }
 {
  const s=legacy()
  const t=run('start')
  t.click('#dock [data-view=more]')
  t.click('#deviceTools [data-tool=backup]')
  const raw=JSON.stringify({format:'Setform 1',v:1,active:s,saved:[{title:'Earlier plan',state:s}]})
  const input=t.$('#backupFile')
  Object.defineProperty(input,'files',{value:[{size:raw.length,text:async()=>raw}],configurable:true})
  await input.onchange()
  assert(t.$('#restoreDoc'),t.$('#cloudMsg').textContent)
  t.click('#restoreDoc')
  for(const copy of [t.data(),JSON.parse(t.store.getItem('setform2-saved'))[0].state]){
   assert(!copy.elbow&&!copy.c.rehab&&!copy.returnStages)
   assert.deepEqual(copy.pastSessions.rows,s.elbow.rows)
   assert.equal(api.returnStatus(copy,'pull').mode,'')
   assert.equal(api.missingPull(copy,1).name,'Weighted pull-up')
  }
  t.close()
 }
 console.log('Setup, archived history, restored backups, unfinished workouts and manual pulling pause controls passed')
}
test().catch(error=>{console.error(error);process.exit(1)})
