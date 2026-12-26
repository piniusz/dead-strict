// Seed completed loading weeks, then use the real workout and review screens.
const {run,assert}=require('./dom.cjs')
async function main(){
 const {api,fixture,progress,dates}=await import('../helpers/training.mjs')
 const base=(pull='pullup')=>{
  const s=fixture({push:'wall',pull,p:2,q:3,days:3,arms:false,side:false,rings:false},
   t=>t.weighted?{kg:20}:null)
  s.effortAdjustments=true
  return s
 }
 function ready(s,w){
  const next=progress(s,w-3)
  // The training helper's clock is fixed in December. Confirm each seeded
  // session the day after training, before the simulated retest date.
  for(const a of Object.values(next.logs))a.morning.date=new Date(Date.parse(a.workoutDate)+86400000).toISOString().slice(0,10)
  next.week=w
  return next
 }
 function retest(s,reps,kg){
  const w=s.week,day=1,next=w+1
  let today=dates(w,day)
  const ui=run(s,undefined,{},win=>{
   const Clock=win.Date
   win.Date=class extends Clock{
    constructor(...args){super(...(args.length?args:[today+'T13:00:00']))}
    static now(){return +new this()}
   }
  })
  const {click,exec,change,save,data,draft,$,all}=ui
  click('[data-session="'+day+'"]')
  const b=api.sessionWeek(s,w)[day].benchmarks.find(b=>b.weighted)
  click('[data-bench="'+b.id+'"]')
  assert.equal(+$('#benchform [name=kg]').value,kg)
  change('#benchform [name=max]',reps)
  assert($('#benchform [name=max]').checkValidity())
  click('#close')
  click('[data-track="'+day+'"]')
  const {cards}=draft()
  const pull=cards.find(c=>c.b?.weighted)
  assert.equal(cards.length,2,'a paired Box test must also survive Finish')
  assert.equal(pull.val,kg)
  for(const c of cards){
   assert.equal($('.focusSet h1').textContent,c.x.n)
   if(c===pull){
    assert.equal(+$('.focusSet [data-field=value]').value,kg)
    change('.focusSet [data-field=reps]',reps)
   }
   click('#track .workDock [data-do=done]')
  }
  click('#track [data-do=finish]')
  assert(!draft(),$('#trackError')?.textContent)
  const before=data()
  for(const c of cards)assert.equal(before.benchmarks[c.id].max,c===pull?reps:c.rows[0].reps)
  assert.equal(before.benchmarks[pull.id].kg,kg)
  click('#summaryDone')
  const actual='+'+kg+' kg × '+reps+(reps===1?' rep':' reps')
  assert($('[data-bench="'+pull.id+'"]').closest('.bench').textContent.includes(actual))
  today=dates(w,2)
  exec('render()')
  click('[data-review="'+next+'"]')
  const {t}=pull.b
  const card=all('#review .testitem').find(el=>el.querySelector('h3').textContent===t.name)
  assert.equal(+card.querySelector('[name=max]').value,reps)
  assert.equal(+card.querySelector('[name=kg]').value,kg)
  for(const el of all('#review [name=confirmed]:enabled'))el.click()
  save('#review')
  const after=data()
  assert.equal(after.week,next,$('#reviewError')?.textContent)
  assert.equal(after.tests[next][t.key].max,reps)
  assert.equal(after.tests[next][t.key].kg,kg)
  const review=after.reviews[next][t.key]
  assert.equal(review.action,reps<4?'Repeat':'Advance',review.reason)
  if(reps<4)assert.match(review.reason,/17\.5 kg/)
  click('#dock [data-view=progress]')
  const points=all('.pullPoint').filter(el=>el.textContent.startsWith('W'+w+' · '+dates(w,day)+' · Test'))
  assert.equal(points.length,1,'confirmed retest appears once in its actual week')
  assert(points[0].textContent.includes(actual),points[0].textContent)
  if(reps===1)assert.doesNotMatch(points[0].textContent,/1 reps/)
  ui.close()
  return after
 }
 const doses=s=>[5,6,7].flatMap(w=>api.plan(s,w,true).flatMap(d=>d.list
  .filter(x=>api.isWeightedPull(x)).map(x=>[x.n,x.s,x.r,x.model?.next??api.loadOn(x)])))
 const standard=retest(ready(base(),4),8,20)
 assert.equal(doses(standard).length,9)
 const card=s=>api.trackItems(s,8,1).find(c=>c.b?.weighted)
 assert.equal(card(ready(standard,8)).val,20)
 const high=retest(ready(base(),4),9,20)
 assert.deepEqual(doses(high),doses(standard),'nine actual reps program the same work as eight')
 retest(ready(base(),4),1,20)
 const low=retest(ready(base(),4),3,20)
 const week8=ready(high,8)
 assert.equal(card(week8).val,22.5)
 const limited={...week8,c:{...week8.c,stationKg:110}}
 assert.equal(card(limited).val,20)
 const lighter=ready(low,8)
 assert.equal(card(lighter).val,17.5)
 retest(lighter,8,17.5)
 retest(week8,8,22.5)
 const chin=retest(ready(base('chin'),4),9,20)
 assert.equal(card(ready(chin,8)).val,22.5)
 // Existing plans can also add a missing result outside the assessment.
 const missing=base('chin')
 const lift=api.movements(missing,1).find(t=>t.weighted)
 delete missing.tests[1][lift.key]
 const ui=run(missing)
 ui.click('[data-path="pullTest"]')
 ui.change('#pullBaseline [name=kg]',20)
 ui.change('#pullBaseline [name=grip]','Underhand fixed bar')
 ui.change('#pullBaseline [name=max]',9)
 ui.save('#pullBaseline')
 assert.equal(ui.data().tests[1][lift.key].max,9)
 ui.close()
 console.log('Weighted retests preserve real reps, bound the next block and respect the station limit.')
}
main().catch(e=>{console.error(e);process.exit(1)})
