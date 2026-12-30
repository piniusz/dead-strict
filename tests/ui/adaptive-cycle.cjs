// Real tracker and reviews with a fictional, advancing local clock.
const {run,assert}=require('./dom.cjs')
async function test(){
 const {fixture,dates,api,logweek,review}=await import('../helpers/training.mjs')
 let today='2026-08-03'
 const clock=win=>{
  const Clock=win.Date
  win.Date=class extends Clock{
   constructor(...a){super(...(a.length?a:[today+'T13:00:00']))}
   static now(){return +new this()}
  }
 }
 const c={adaptive:true,push:'wall',pull:'general',focus:['arms','shoulders'],raiseSets:6}
 {
  const t=run(fixture(c),undefined,{},clock)
  const {click,exec,change,save,data,draft,$,all}=t
  for(let w=1;w<=4;w++){
   if(w>1){
    click('[data-w="'+w+'"]')
    click('[data-use-week="'+w+'"]')
   }
   for(let i=0;i<3;i++){
    today=dates(w,i)
    click('[data-session="'+i+'"]')
    click('[data-track="'+i+'"]')
    const {cards}=draft()
    if(i===0&&w===2)assert.deepEqual(cards[0].rows.map(r=>r.reps),[3,2,2])
    if(i===0&&w===3)assert.deepEqual(cards[0].rows.map(r=>r.reps),[3,3,2])
    if(i===2&&w===4)assert(cards[0].b)
    for(const [k,card] of cards.entries()){
     if(card.b){
      click('.focusSet [data-do="plus:reps"]')
      click('#track .workDock [data-do=done]')
      click('#track [data-do=quick]')
     }else{
      const selector='.quickCard[data-card="'+k+'"] '
      for(const row of card.rows){
       if(!$(selector+'[data-do=done]'))throw Error('Missing quick card '+w+' '+i+' '+card.x.n+' '+$('#track').textContent.slice(0,320))
       if(row.value==='')change(selector+'[data-field=value]',5)
       click(selector+'[data-do=done]')
      }
     }
    }
    assert(draft().cards.every(c=>c.rows.every(r=>r.done)),w+'-'+i)
    click('#track [data-do=finish]')
    click('#summaryDone')
    today=new Date(Date.parse(today)+86400000).toISOString().slice(0,10)
    exec('render()')
    click('[data-ok="'+dates(w,i)+'"]')
   }
  }
  assert.equal(Object.keys(data().benchmarks).length,1)
  click('[data-review="5"]')
  assert.match($('#review .result strong').textContent,/^Advance/,$('#review .reviewReason').textContent)
  for(const el of all('#review [name=confirmed]'))el.click()
  save('#review')
  assert.equal(data().week,5,$('#reviewError')?.textContent)
  assert.equal(api.plan(data(),5)[0].list[0].r,3)
  assert.equal(api.plan(data(),5)[0].list.at(-1).s,3)
  assert.equal(Object.values(data().tests[5])[0].max,6)
  exec("goalSettings()")
  change('#goalSettings [name=raiseSets]',4)
  save('#goalSettings')
  assert.equal(api.plan(data(),5)[0].list.at(-1).s,2)
  exec("mapView()")
  assert(!/NaN|undefined/.test($('#modal').textContent))
  t.close()
  console.log('Adaptive quick-log block, variable doses, weekly arm volume, reference test and week-5 review passed')
 }
 today='2026-12-24'
 {
  const s=fixture({...c,push:'general'})
  const t=run(s)
  assert.equal(Object.keys(s.tests[1]).length,0)
  for(const w of [5,9,13,17]){
   t.click('[data-review="'+w+'"]')
   assert.equal(t.all('#review .testitem').length,0)
   t.save('#review')
   assert.equal(t.data().week,w===17?1:w,t.$('#reviewError')?.textContent)
   assert(t.data().c.adaptive)
  }
  t.exec('mapView()')
  assert(t.all('.maprow').length)
  t.close()
  console.log('General-only reviews and rollover without baseline tests passed')
 }
 {
  let s=fixture({...c,pull:'pullup',q:3})
  for(let w=1;w<12;w++){
   s=logweek(s,w)
   if(w%4===0)s=review(s,w+1).next
  }
  s.week=12
  const t=run(s)
  t.click('[data-review="13"]')
  assert.equal(t.all('#review .testitem').length,2)
  assert(!/NaN|undefined/.test(t.$('#review').textContent))
  t.save('#review')
  assert.equal(t.data().week,13,t.$('#reviewError')?.textContent)
  t.close()
  console.log('Two specific goals reviewed independently at week 12')
 }
}
test().catch(error=>{console.error(error);process.exit(1)})
