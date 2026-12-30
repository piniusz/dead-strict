// Real tracker and reviews with a fictional, advancing local clock.
const {run,assert}=require('./dom.cjs')
async function test(){
 const {fixture,dates,api,logweek,review,fill}=await import('../helpers/training.mjs')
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
  let s=fixture({...c,p:2,pull:'chin',q:3})
  for(let w=1;w<=4;w++)s=logweek(s,w)
  s=logweek(review(s,5).next,5,card=>{
   if(card.x.n!=='Weighted chin-up')card.f.slow=true
  })
  const t=run({...s,week:6})
  t.click('#insights')
  assert.equal(t.$('.suggestion strong').textContent,'Take a lighter training week')
  t.click('.suggestion [data-choice=apply]')
  s=t.data()
  t.close()
  const [offer]=s.interventions
  assert.deepEqual([offer.from,offer.until],[6,7])
  const chins=w=>api.sessionWeek(s,w).flatMap(d=>d.list).filter(x=>x.n==='Weighted chin-up')
  const loads=w=>chins(w).map(x=>x.loadKg)
  assert.deepEqual(loads(5),[20,30])
  for(const w of [6,7]){
   assert.deepEqual(loads(w),[7.5,17.5],'Taper both slots from their working loads in W'+w)
   s=logweek(s,w)
   assert(chins(w).every(x=>x.modification==='recovery'&&x.status==='Progress'))
  }
  s=review(logweek(s,8),9).next
  const reopened=run(s)
  assert.doesNotMatch(reopened.$('body').textContent,/W7 unlogged|W7 is missing/)
  s=reopened.data()
  reopened.close()
  assert.deepEqual(loads(9),[20,30])
  assert(chins(9).every(x=>x.s===3&&!x.missingWeek))
  assert.deepEqual(loads(7),[7.5,17.5],'Saved lighter work remains visible')
  const heavy=chins(7)[1]
  delete s.logs[heavy.id]
  assert.deepEqual(chins(9).map(x=>x.missingWeek),[undefined,7],'A genuinely skipped visit still shows')
  console.log('Insights lighter weeks preserve both working loads and attendance across the review and reload')
 }
 {
  // Reach 10 cm and +35 kg without logging the week 16 test cards.
  // Compare separate closing reviews of the same completed cycle.
  const offset=3
  function trained(weigh={}){
   let s=fixture({...c,p:2,pull:'chin',q:3},()=>({date:dates(offset,0)}))
   for(let w=1;w<=16;w++){
    if(weigh[w]){
     ;(s.weighIns??={})[w]=weigh[w]
     ;(s.weighDates??={})[w]=dates(w+offset,0)
    }
    s=logweek(s,w,undefined,offset)
    if(w%4===0&&w<16){
     // Keep the measured weight through each intermediate review.
     const bw=api.bodyAt(s,w)
     s=review(s,w+1,(a,t)=>{
      if(t.weighted){a.bw=bw;a.setupValues={...a.setupValues,bw}}
     },offset).next
     s.weighIns[w+1]=bw
    }
   }
   s.week=16
   return s
  }
  const s=trained()
  const targets=days=>{
   const [wall,volume,,heavy]=days.flatMap(d=>d.list).filter(x=>x.key)
   return [-wall.model.next,heavy.loadKg,volume.loadKg]
  }
  const opening=(t,expected,label)=>{
   assert.deepEqual(targets(t.exec('sessionWeek(state,1)')),expected,label)
   const stored={...t.store}
   t.close()
   const reopened=run(null,undefined,stored)
   assert.deepEqual(targets(reopened.exec('sessionWeek(state,1)')),expected,'Reload · '+label)
   reopened.close()
   return stored
  }
  const preview=($,item,heavy,volume)=>{
   const panel=$(item+'.closingLoads')
   assert(panel&&!panel.closest('[hidden]'),'Show both weighted targets before closing the cycle')
   const text=panel.textContent.replace(/\s+/g,'')
   assert(text.includes('Heavy+35kg→+'+heavy+'kg'),text)
   assert(text.includes('Volume+25kg→+'+volume+'kg'),text)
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
   if(bw!==90){
    change('#review > label [name=bw]',bw)
    preview($,'#review .testitem:has([name=kg]) ',32.5,22.5)
   }
   save('#review')
   const next=data(),label=(retest?'Retest '+retest.wall+'/'+retest.chin:'Keep current test')+' at '+bw+' kg'
   assert.equal(next.week,1,$('#reviewError')?.textContent)
   assert.equal(next.c.kg,bw)
   if(rebuild){
    const [wall,,,heavy]=api.plan(next,1).flatMap(d=>d.list).filter(x=>x.key)
    assert.equal(wall.r,1)
    assert.equal(next.tests[1][wall.key].max,1)
    assert.equal(next.tests[1][heavy.key].max,2)
    assert.equal(next.tests[1][heavy.key].nextTestKg,27.5)
    assert.equal(api.sessionWeek(next,4)[1].benchmarks[0].testKg,27.5)
   }
   opening(t,expected,label)
  }
  console.log('Closing review and reload preserve earned targets, adjust for bodyweight and distinguish small from large retest declines')

  // Start with a real tracked benchmark so speed and form flags appear
  // in the closing form. Keep each checked flag through submission.
  const cut=trained({6:88.5,10:87,14:86})
  assert.deepEqual(targets(api.plan(cut,14)),[10,35,25])
  for(const [label,options] of [
   ['Weight lost during the cycle',{bw:86,cycle:cut}],
   ['Weight lost before the test',{bw:85}],
   ['Slower chin',{flag:'slow'}],
   ['Heavier chin',{kg:32.5}],
   ['Chin form break',{flag:'form'}],
   ['Wall form break',{flag:'form',wall:true}],
   ['Chin form break with two reps',{flag:'form',reps:2}]
  ]){
   const {cycle=s,wall=false,flag,bw=90,kg=30,reps=wall?5:6}=options
   const i=wall?2:1,card=api.trackItems(cycle,16,i).find(c=>c.b)
   Object.assign(card.rows[0],{done:true,reps})
   if(!wall){
    card.rows[0].value=kg
    card.rows[0].setup.bw=bw
   }
   if(flag)card.f[flag]=true
   const logged=api.trackResult(cycle,{w:16,i,date:dates(16+offset,i),cards:[card]})
   const t=run(logged),{click,change,save,data,$}=t
   click('[data-review="17"]')
   const item='#review .testitem:has(#reviewOptions'+card.b.index+') '
   assert.equal($(item+'[name=mode]').value,'test')
   if(flag)assert($(item+'[data-flagged="'+flag+'"]').checked)
   if(!wall)assert.equal(+$(item+'[data-setup=bw]').value,bw)
   if(bw!==90)change('#review > label [name=bw]',bw)
   click(item+'[name=confirmed]')
   const headline=$(item+'.result strong').textContent
   const held=flag||kg!==30
   assert.match(headline,held?/^Hold/:/^Advance/,label+' · '+$(item+'.reviewReason').textContent)
   if(reps===2){
    preview($,item,20,12.5)
    assert.match($(item+'.result').textContent,/drop/i)
    assert.match($(item+'.result').textContent,/Keep current test/i)
    change(item+'[name=mode]','keep')
    preview($,item,35,25)
    change(item+'[name=mode]','test')
    if(!$(item+'[name=confirmed]').checked)click(item+'[name=confirmed]')
    preview($,item,20,12.5)
   }
   save('#review')
   const next=data(),baseline=next.tests[1][card.b.t.key]
   assert.equal(next.week,1,$('#reviewError')?.textContent)
   assert.equal(next.c.kg,bw)
   if(held){
    assert.equal(baseline.date,card.b.a.date,'Keep the verified benchmark · '+label)
    if(!wall)assert.equal(baseline.kg,30)
   }else assert.equal(baseline.bw,bw)
   const stored=opening(t,reps===2?[10,20,12.5]:[10,35,25],label)
   if(reps===2)checkNextReview(stored,item)
   if(flag==='slow'){
    today='2027-01-29' // Five weeks after the closing review.
    const late=run(null,undefined,stored,clock)
    assert.deepEqual(targets(late.exec('sessionWeek(state,1)')),[12,30,20])
    late.close()
   }
  }
  console.log('Tracked closing tests preserve work through a cut and flagged retests, with separate checks for a large decline and time away')

  function checkNextReview(stored,item){
   // The next cycle follows the December 25 closing review. Advance the
   // app clock for every workout and morning instead of backdating tests.
   const shift=offset+17
   today=dates(shift+1,0)
   const training=run(null,undefined,stored,clock)
   const {trackItems,trackResult,morningResult}=training.exec('({trackItems,trackResult,morningResult})')
   let next=training.data()
   for(let w=1;w<=4;w++)for(let i=0;i<3;i++){
    const date=dates(shift+w,i)
    today=date
    const cards=trackItems(next,w,i).filter(c=>c.id&&!c.b).map(fill)
    if(!cards.length)continue
    next=trackResult(next,{w,i,date,cards})
    today=new Date(Date.parse(date)+86400000).toISOString().slice(0,10)
    next=morningResult(next,date)
   }
   training.close()
   next.week=4
   for(const [reps,expected] of [[6,[35,25]],[2,[20,12.5]]]){
    const t=run(next,undefined,{},clock)
    t.click('[data-review="5"]')
    t.click(item+'.reviewToggle')
    t.change(item+'[name=mode]','test')
    t.change(item+'[name=date]',dates(shift+4,1))
    t.change(item+'[name=kg]',30)
    t.change(item+'[name=max]',reps)
    t.click(item+'[name=confirmed]')
    // The preview lists volume on Day 1 and heavy work on Day 3.
    const shown=t.all(item+'.reviewTarget').map(el=>el.textContent.match(/\+[\d.]+ kg/)?.[0])
    assert.deepEqual(shown,[...expected].reverse().map(kg=>'+'+kg+' kg'),'Week 5 preview after +30 kg × '+reps)
    t.save('#review')
    assert.equal(t.data().week,5,t.$('#reviewError')?.textContent)
    const loads=app=>targets(app.exec('sessionWeek(state,5)')).slice(1)
    assert.deepEqual(loads(t),expected,'Week 5 after +30 kg × '+reps)
    const saved={...t.store}
    t.close()
    const reopened=run(null,undefined,saved,clock)
    assert.deepEqual(loads(reopened),expected,'Reload after +30 kg × '+reps)
    reopened.close()
   }
   console.log('Closing load preview updates with Keep current test. Only a recovered retest restores both loads after reload.')
  }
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
