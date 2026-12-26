// Real assessment, Quick log, mandatory retest screens and morning checks.
// The clock moves between visits. No setup checkbox or effort entry is used.
const {run,assert}=require('./dom.cjs')
// pre-v52.json was saved by the baseline form at 9417244.
async function block(changeKg=0,legacy=false){
 const lighter=changeKg<0
 const {api,fixture,dates}=await import('../helpers/training.mjs')
 const sim=fixture({push:'wall',pull:'pullup',p:2,q:3,days:3,arms:false,side:false,rings:false})
 let today='2026-08-03'
 const t=run(legacy?'pre-v52':null,undefined,{},win=>{
  const Clock=win.Date
  win.Date=class extends Clock{
   constructor(...a){super(...(a.length?a:[today+'T13:00:00']))}
   static now(){return +new this()}
  }
 })
 const {click,exec,change,save,data,draft,$,all}=t
 const items=api.testsFor(sim.c)
 if(legacy)assert(Object.values(data().tests[1]).every(a=>!a.setupValues))
 else{
  exec('draft='+JSON.stringify({...sim.c,personalSetup:true})+';controls()')
  const next='#assessment .line button.primary'
  click(next)
  for(const [i,lift] of items.entries()){
   const a=sim.tests[1][lift.key],prefix='#assessment [data-index="'+i+'"] '
   if($(prefix+'[name=kg]'))change(prefix+'[name=kg]',a.kg)
   if($(prefix+'[name=grip]'))assert.equal($(prefix+'[name=grip]').value,a.grip)
   change(prefix+'[name=max]',a.max)
   click(next)
  }
  save('#assessment')
  assert.equal(Object.keys(data().tests[1]).length,4)
  assert(data().effortAdjustments)
 }
 const control=k=>'#track [data-do="'+k+'"]'
 const doses=[]
 const remember=(c,w,i)=>doses.push([w,i,c.x.s,c.target,c.val,c.x.checkSetup])
 for(let w=1;w<=(legacy?8:4);w++){
  if(w!==data().week){
   click('[data-w="'+w+'"]')
   click('[data-use-week="'+w+'"]')
  }
  for(let i=0;i<3;i++){
   today=dates(w,i)
   click('[data-session="'+i+'"]')
   click('[data-track="'+i+'"]')
   assert.equal(draft().date,today)
   const {cards}=draft()
   for(const [k,c] of cards.entries()){
    if(c.b){
     assert.equal($('.focusSet h1').textContent,c.x.n)
     click('.focusSet [data-do="plus:reps"]')
     click('#track .workDock [data-do=done]')
    }else{
     if(c.x.n==='Weighted pull-up'&&w<4)remember(c,w,i)
     const prefix='.quickCard[data-card="'+k+'"] '
     for(const row of c.rows){
      if(changeKg&&w<4&&c.x.n==='Weighted pull-up')change(prefix+'[data-field=value]',row.value+changeKg)
      click(prefix+'[data-do=done]')
     }
    }
   }
   assert(draft().cards.every(c=>c.rows.every(r=>r.done)))
   click(control('finish'))
   click('#summaryDone')
   today=new Date(Date.parse(today)+86400000).toISOString().slice(0,10)
   exec('render()')
   if(cards.some(c=>!c.b&&c.id))click('[data-ok="'+dates(w,i)+'"]')
  }
  if(w%4===0)checkReview(w)
 }
 function checkReview(w){
  const nextWeek=w+1
  const before=data()
  assert.equal(Object.keys(before.benchmarks).length,w)
  assert(Object.values(before.logs).every(a=>a.joints==='ok'))
  for(const [key,a] of Object.entries(before.logs)){
   if(parseInt(key)%4===0)continue
   const easier=lighter&&a.snapshot.n==='Weighted pull-up'
   if(changeKg&&a.snapshot.n==='Weighted pull-up')assert(a.sets.every(r=>r.value===a.snapshot.model.next+changeKg))
   assert.equal(api.verdict(a),easier?'Hold':'Progress',key)
   if(easier)assert.match(api.verdictLabel(a),/^Hold · Load below/)
  }
  for(const b of Object.values(before.benchmarks))assert(!b.cluster)
  click('[data-review="'+nextWeek+'"]')
  const pullReview=all('#review .testitem').find(el=>el.querySelector('h3').textContent==='Weighted pull-up')
  if(lighter){
   assert.equal(pullReview.querySelector('.result strong').textContent,'Repeat · keep the prescribed load')
   assert.match(pullReview.querySelector('.reviewReason').textContent,/W3 · Day \d · Load below.*kg instead of .*kg/)
  }else assert.match(pullReview.querySelector('.result strong').textContent,/^Advance/,pullReview.querySelector('.reviewReason').textContent)
  for(const el of all('#review [name=confirmed]')){
   assert(!el.disabled)
   el.click()
  }
  save('#review')
  const after=data()
  assert.equal(after.week,nextWeek,$('#reviewError')?.textContent)
  const results=items.map(t=>after.reviews[nextWeek][t.key])
  console.log('W'+nextWeek,legacy?'9417244':lighter?'Lighter sets':changeKg?'Heavier sets':'Prescribed sets',results.map(r=>r.action))
  for(const t of items){
   const r=after.reviews[nextWeek][t.key]
   assert.equal(after.tests[nextWeek][t.key].max,after.tests[nextWeek-4][t.key].max+1)
   if(lighter&&t.name==='Weighted pull-up'){
    assert.equal(r.action,'Repeat',r.reason)
    assert.equal(r.stage,0)
    assert.equal(r.doseTest.max,after.tests[1][t.key].max)
    const loads=w=>api.trackItems(after,w,0).filter(c=>c.x.n===t.name).map(c=>c.val)
    assert.deepEqual(loads(5),[25])
    assert.match(r.reason,/load|weight/i)
   }else assert.equal(r.action,'Advance',t.name+' · '+r.reason)
  }
 }
 if(!legacy)for(const i of [0,2])remember(api.trackItems(data(),5,i).find(c=>c.x.n==='Weighted pull-up'),5,i)
 t.close()
 return doses
}
async function main(){
 await block(0,true)
 const standard=await block()
 assert.equal(standard[0][4],25)
 assert.deepEqual(await block(2.5),standard,'+27.5 instead of +25 earns the normal step only')
 await block(-2.5)
}
main().catch(e=>{console.error(e);process.exit(1)})
