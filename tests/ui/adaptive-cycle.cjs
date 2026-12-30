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
 {
  // Reach 10 cm and +35 kg without logging the week 16 test cards.
  // Compare separate closing reviews of the same completed cycle.
  const offset=3
  let s=fixture({...c,p:2,pull:'chin',q:3},()=>({date:dates(offset,0)}))
  for(let w=1;w<=16;w++){
   s=logweek(s,w,undefined,offset)
   if(w%4===0&&w<16)s=review(s,w+1,'flat',offset).next
  }
  s.week=16
  const targets=days=>{
   const [wall,volume,,heavy]=days.flatMap(d=>d.list).filter(x=>x.key)
   return [-wall.model.next,heavy.loadKg,volume.loadKg]
  }
  assert.deepEqual(targets(api.plan(s,14)),[10,35,25])
  for(const [bw,retest,expected] of [
   [90,null,[10,35,25]],
   [91.5,null,[10,32.5,22.5]],
   [90,{wall:4,chin:5},[10,35,25]],
   [90,{wall:1,chin:2},[11,20,12.5]]
  ]){
   const t=run(s),{click,change,save,data,$}=t
   click('[data-review="17"]')
   const rebuild=retest?.chin===2
   for(const [index,lift] of api.movements(s,16).entries()){
    const card='#review .testitem:has(#reviewOptions'+index+') '
    const mode=$(card+'[name=mode]')
    assert.equal(mode.value,'keep')
    assert.equal(mode.selectedOptions[0].textContent,'Keep current test')
    if(retest){
     const max=lift.weighted?retest.chin:retest.wall,day=lift.weighted?1:2
     click(card+'.reviewToggle')
     change(card+'[name=mode]','test')
     change(card+'[name=date]',dates(16+offset,day))
     change(card+'[name=max]',max)
     assert($(card+'[name=max]').checkValidity(),$(card+'h3').textContent+' must accept '+max+' reps')
     click(card+'[name=confirmed]')
    }
    assert.match($(card+'.result strong').textContent,rebuild?/rebuild/i:/^Advance/,$(card+'.reviewReason').textContent)
   }
   if(bw!==90)change('#review > label [name=bw]',bw)
   save('#review')
   const next=data(),label=(retest?'Retest '+retest.wall+'/'+retest.chin:'Keep current test')+' at '+bw+' kg'
   assert.equal(next.week,1,$('#reviewError')?.textContent)
   assert.equal(next.c.kg,bw)
   assert.deepEqual(targets(t.exec('sessionWeek(state,1)')),expected,label)
   if(rebuild){
    const [wall,,,heavy]=api.plan(next,1).flatMap(d=>d.list).filter(x=>x.key)
    assert.equal(wall.r,1)
    assert.equal(next.tests[1][wall.key].max,1)
    assert.equal(next.tests[1][heavy.key].max,2)
    assert.equal(next.tests[1][heavy.key].nextTestKg,27.5)
    assert.equal(api.sessionWeek(next,4)[1].benchmarks[0].testKg,27.5)
   }
   const stored={...t.store}
   t.close()
   const reopened=run(null,undefined,stored)
   assert.deepEqual(targets(reopened.exec('sessionWeek(state,1)')),expected,'Reload · '+label)
   reopened.close()
  }
  console.log('Closing review and reload preserve earned targets, adjust for bodyweight and distinguish small from large retest declines')
 }
 {
  let s=fixture({adaptive:true,push:'wall',p:2,pull:'chin',q:3,focus:['arms','shoulders']})
  for(let w=1;w<=4;w++)s=logweek(s,w)
  s=review(s,5).next
  for(const a of Object.values(s.logs))if(a.morning)a.morning.date=new Date(Date.parse(a.workoutDate)+86400000).toISOString().slice(0,10)
  // Reopen each week in a new browser session, using the real workout
  // dates for morning checks before the simulated local clock advances.
  const q='.quickCard[data-card="0"] '
  for(const [w,kg,count,reps] of [[5,30,3,4],[6,0,2,2],[7,27.5,3,3]]){
   today=dates(w,2)
   const t=run({...s,week:w},undefined,{},clock)
   t.click('[data-session="2"]')
   t.click('[data-track="2"]')
   const c=t.draft().cards[0]
   assert.equal(c.x.n,'Weighted chin-up')
   assert.equal(c.rows.length,count)
   assert(c.rows.every(r=>r.reps===reps&&+r.value===kg))
   if(w===7){t.close();break}
   if(w===5){
    t.click(q+'.quickTitle')
    t.click('#track [data-do="toggle:form"]')
    t.click('#track [data-do=quick]')
    assert(t.draft().cards[0].f.form)
   }
   for(let j=0;j<count;j++)t.click(q+'[data-do=done]')
   t.click('#track [data-do=finish]')
   t.click('#summaryDone')
   today=new Date(Date.parse(today)+86400000).toISOString().slice(0,10)
   t.exec('render()')
   t.click('[data-ok="'+dates(w,2)+'"]')
   s=t.data()
   assert.equal(s.logs[w+'-2-0'].form,w===5?'no':'yes')
   assert.equal(s.logs[w+'-2-0'].morning.response,'ok')
   t.close()
  }
  console.log('Quick log form break, bodyweight visit and recovered return after reload passed')
 }
}
test().catch(error=>{console.error(error);process.exit(1)})
