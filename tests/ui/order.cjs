const {run,assert}=require('./dom.cjs')
async function test(){
 const {api,cfg,fixture,progress}=await import('../helpers/training.mjs')
 for(const first of ['push','pull']){
  const t=run('start'),{exec,click,save,change,$,all,draft,data,store,close}=t
  const preserved=store.getItem('setform2-active')
  const before=exec("blockExport(state,1).script")
  const doses=()=>exec('JSON.stringify(sessionWeek(state,1).map(d=>d.list.map(x=>[x.n,x.s,x.r,x.rest])))')
  const initial=doses()
  exec('goalSettings()')
  change('#goalSettings [name=priority]',first)
  const preview=$('#orderPreview p').textContent
  const main=first==='push'?'Wall HSPU partials':'Weighted pull-up',other=first==='push'?'Weighted pull-up':'Wall HSPU partials'
  assert(preview.includes(main)&&preview.indexOf(main)<preview.indexOf(other),preview)
  assert.equal(store.getItem('setform2-active'),preserved)
  save('#goalSettings')
  assert.equal(data().c.priority,first)
  assert.equal(doses(),initial)
  const after=exec('blockExport(state,1).script')
  if(first==='pull'){
   assert.notEqual(before,after)
   assert.match(api.changedPrescriptions(before,after),/changed prescriptions/)
  }
  click('#days [data-track="0"]')
  click('#track [data-do=focus]')
  const card=draft().cards[0]
  assert.equal(card.x.n,main)
  for(const z of card.rows)click('#track .workDock [data-do=done]')
  click('#track [data-do=finish]')
  assert.equal(Object.keys(data().logs).length,1)
  assert.equal(data().logs[card.id].snapshot.n,main)
  const next=$('#modal h3:last-of-type + p').textContent
  assert.match(next,/Day 1/)
  assert(next.includes(other))
  click('#summaryDone')
  assert.match($('#sessionHead').textContent,/Remaining today/)
  assert($('#sessionHead').textContent.includes(other))
  assert.equal($('#sessionHead .daypicker [aria-pressed=true]').dataset.session,'0')
  click('#days [data-track="0"]')
  assert.equal(draft().cards[0].x.n,other)
  close()
 }
 console.log('Both priorities preserve doses, exercise IDs and next-day routing after a partial session')
 const t=run('start')
 t.click('[data-time-choice="45"]')
 assert.equal(t.data().timeBudgets['1-0'].limit,45)
 assert(!t.data().readiness?.['1-0'])
 assert(t.$('[data-time-choice="45"]').getAttribute('aria-pressed')==='true')
 t.click('[data-time-choice="0"]')
 assert(!t.data().timeBudgets?.['1-0'])
 t.exec("state.carryPauses={pull:true};goalSettings()")
 t.change('#goalSettings [name=priority]','pull')
 assert.match(t.$('#orderPreview').textContent,/Held · Weighted pull-up/)
 t.close()
 console.log('Time selection stays distinct from readiness and priority preview shows holds')
 const s=progress(fixture({push:'wall',pull:'pullup',p:2,q:3,days:3}),1,3)
 s.week=4
 const visits=api.sessionWeek(s,4).flatMap(d=>d.benchmarks)
 const [a,b]=[visits[0],visits.at(-1)]
 const date='2026-09-10'
 s.visits={[a.id]:{date},[b.id]:{date}}
 const x=api.liftScript(s,[4])
 const forecast=api.datedExport({...s,revision:87},x.script)
 assert.match(forecast,/revision 87 - generated 2026-12-24/)
 assert.equal(x.script.match(/## Fresh tests 2026-09-10/g).length,1)
 assert.equal(x.manifest.filter(m=>m.day==='Fresh tests '+date).length,2)
 const item=api.liftScript(s,[1]).manifest.find(m=>m.n==='Weighted pull-up')
 const header='2026-08-03 dayName: "'+item.day+'" week: '+item.week+'\n'
 const record={text:header+item.label+': '+item.name+' / 1x5 20kg, 1x4 15kg, 1x3'}
 const imported=api.syncRows([record],[item],{logs:{}})[0]
 assert.deepEqual(imported.data.sets.map(r=>r.value),[20,15,''])
 assert(imported.data.setupChanged)
 assert.equal(imported.data.sets[0].setup.bw,undefined)
 assert.equal(imported.data.sets[0].rir,'')
 console.log('Dated forecasts, grouped retests, mixed loads and unknown measurements passed')
}
test().catch(e=>{console.error(e);process.exit(1)})
