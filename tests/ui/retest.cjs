const {run,assert}=require('./dom.cjs')
async function test(){
 const {api,progress,fixture,cfg}=await import('../helpers/training.mjs')
 const config={push:'wall',pull:'pullup',p:2,q:3,days:3}
 const setup=()=>{
  const s=progress(fixture(config),1)
  s.week=4
  return s
 }
 {
  const s=setup()
  const t=run(s),{click,exec,change,save,data,$,all}=t
  click('#dock [data-view=plan]')
  const keys=all('#weekPreview [data-plan-test]').map(el=>el.dataset.planTest)
  assert.equal(keys.length,4)
  const tomorrow=new Date(Date.parse(exec('localDate()'))+86400000).toISOString().slice(0,10)
  for(const [i,id] of keys.entries()){
   const btn='#weekPreview [data-plan-test="'+id+'"]'
   click(btn)
   change('#freshVisit [name=date]',tomorrow)
   save('#freshVisit')
   if(i<2){
    assert.equal(data().visits[id].date,tomorrow)
    assert($(btn).textContent.includes(tomorrow))
   }else{
    assert.match($('#visitError').textContent,/fewer than two/)
    change('#carryTest [name=reason]','No available visit')
    save('#carryTest')
    assert(data().benchmarks[id].carried)
    assert.equal(data().benchmarks[id].reason,'No available visit')
    assert(!$(btn))
   }
  }
  exec('reviewBlock(5)')
  assert.equal(all('[name=mode]').length,4)
  save('#review')
  assert.equal(data().week,5,$('#reviewError')?.textContent)
  assert.equal(data().benchmarks[keys[3]].reason,'No available visit')
  t.close()
  console.log('Scheduling, visit caps, explicit carry and preserving the reason in review passed')
 }
 {
  const s=setup()
  const tests=api.sessionWeek(s,4).flatMap(d=>d.benchmarks)
  for(const [i,b] of tests.entries()){
   const r={...b.a,max:b.a.max+1,confirmed:i!==2,date:i<3?'2026-09-10':'2026-09-13',change:false,cluster:i===2,day:b.day}
   ;(s.benchmarks??={})[b.id]=api.benchmarkRecord(s,b.t,4,r)
  }
  const t=run(s),{click,exec,change,save,data,$,all}=t
  exec('reviewBlock(5)')
  const modes=all('#review [name=mode]')
  assert.equal(modes[tests[2].index].value,'keep')
  save('#review')
  assert.match($('#reviewError').textContent,/More than two/)
  for(const [i,b] of tests.slice(0,3).entries()){
   const el=modes[b.index]
   el.value='keep';el.dispatchEvent(new t.win.Event('input',{bubbles:true}))
  }
  save('#review')
  assert.equal(data().week,5,$('#reviewError')?.textContent)
  assert.equal(data().testAttempts.length,3)
  assert(api.testDensity(data(),'2026-09-10').excess)
  assert.equal(data().testAttempts.filter(v=>v.result.cluster).length,1)
  exec('testHistory()')
  assert.match($('#modal').textContent,/Attempts kept/)
  assert.match($('#modal').textContent,/Test cluster/)
  t.close()
  console.log('Retest cluster cannot set a new dose, attempts remain visible in history')
 }
 {
  const s=setup(),t=run(s),{click,exec,change,save,data,$,all}=t
  const b=api.sessionWeek(s,4).flatMap(d=>d.benchmarks).find(b=>b.weighted)
  exec('logTest('+JSON.stringify(b.id)+')')
  change('#benchform [name=max]',7)
  const current=exec('localDate()')
  change('#benchform [name=date]',current)
  click('#benchform [name=confirmed]')
  save('#benchform')
  assert(!data().benchmarks?.[b.id])
  change('#benchform [name=date]','2026-09-04')
  if(!$('#benchform [data-verified]').checked)click('#benchform [data-verified]')
  click('#benchform [name=confirmed]')
  save('#benchform')
  assert(data().benchmarks?.[b.id]?.confirmed,$('#modal').textContent)
  assert(data().benchmarks[b.id].setupVerified)
  exec('reviewBlock(5)')
  save('#review')
  assert.equal(data().week,5,$('#reviewError')?.textContent)
  assert.equal(data().tests[5][b.t.key].max,7)
  assert.equal(data().tests[5][b.t.key].setupValues.implement,b.a.setupValues.implement)
  assert.equal(data().reviews[5][b.t.key].action,'Advance')
  t.close()
  console.log('A later-day, verified pull-up retest survives the full block review')
 }
}
test().catch(e=>{console.error(e);process.exit(1)})

async function singles(){
 const {api,fixture,logweek}=await import('../helpers/training.mjs')
 for(const pull of ['pullup','chin']){
  const s=logweek(fixture({push:'wall',pull,p:2,q:3,days:3,rehab:true,returnStep:4}),1)
  const t=run(s),{exec,click,change,save,data,$,close}=t
  const prior=t.store.getItem('setform2-active')
  exec('recoveryDialog()')
  assert($('#joinForm'))
  change('#joinForm [name=kg]',20)
  change('#joinForm [name=max]',6)
  change('#joinForm [name=date]',exec('localDate()'))
  click('#joinForm [name=ok]')
  save('#joinForm')
  assert.match($('#joinError').textContent,/later day/)
  change('#joinForm [name=date]','2026-09-10')
  save('#joinForm')
  assert($('#joinForm .testMeasure').open)
  assert.equal(t.store.getItem('setform2-active'),prior)
  change('#joinForm [data-setup=implement]','Belt')
  click('#joinForm [data-verified]')
  save('#joinForm')
  const after=data()
  assert.equal(after.pullStart,2,$('#joinError')?.textContent)
  const lift=api.movements(after,2).find(x=>api.isWeightedPull({n:x.name}))
  const result=api.bench(after,2,lift)
  assert.equal(api.testEvidenceIssue(lift,result),'')
  assert.equal(result.setupValues.implement,'Belt')
  assert.equal(result.grip,pull==='chin'?'Underhand fixed bar':'Overhand fixed bar')
  assert.deepEqual(after.logs,JSON.parse(prior).logs)
  close()
 }
 console.log('Return to pull-ups and chin-ups requires a measured benchmark and later recovery')
 const s=fixture({push:'wall',pull:'pullup',p:2,q:3,days:3})
 const date='2026-10-12'
 s.benchmarks={'4-0':{date,max:5},'4-1':{date,max:6}}
 const t=run(s),{exec,click,change,save,data,$,close}=t
 exec('singleDialog()')
 change('#singleRecord [name=kg]',65)
 change('#singleRecord [name=date]',date)
 click('#singleRecord [name=strict]')
 t.win.confirm=()=>false
 save('#singleRecord')
 assert.equal(data().singles,undefined)
 t.win.confirm=()=>true
 save('#singleRecord')
 assert(data().singles[0].cluster)
 exec('singleDialog()')
 assert.match($('#modal').textContent,/No verified single recorded/)
 assert.match($('#modal').textContent,/Excluded from best single/)
 close()
 console.log('Crowded strict single retained for review without goal credit')
}
singles().catch(e=>{console.error(e);process.exit(1)})
