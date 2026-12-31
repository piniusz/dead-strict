// Feed known model slopes to the real tracker. Model fitting varies with the
// athlete and is checked separately from the consent and per-set UI here.
const {run,assert}=require('./dom.cjs')
const quick=i=>'.quickCard[data-card="'+i+'"] '
const wall=quick(0),pull=quick(1),offer='[data-do^="calibrate:"]'
const done='[data-do=done]',skip='[data-do="skipCalibration"]',undo='[data-do="undoCalibration"]'
const action=name=>'#track [data-do="'+name+'"]'
const values=(t,i=1,key='value')=>t.draft().cards[i].rows.map(r=>r[key])
function open(){
 const t=run('start',s=>{s.c.classic2=true;s.c.vestStep=1})
 t.click('[data-track="0"]')
 t.exec(`for(const [i,c] of live.cards.slice(0,2).entries()){
  c.x.calibration={kind:i?'pull':'depth',rate:i?4:2,step:i?2.5:1,confidence:'Medium',trial:true,allowUp:true}
  c.x.rir=2
 }
 drawTrack();saveLive()`)
 return t
}
{
 let t=open()
 const cards=t.draft().cards,load=cards[1].val,depth=cards[0].val
 assert.equal(cards[0].x.n,'Wall HSPU partials')
 assert.equal(cards[1].x.n,'Weighted pull-up')
 t.click(action('pair'))
 t.change('#pairForm [name=first]','0')
 t.change('#pairForm [name=second]','1')
 t.save('#pairForm')
 t.change(pull+'[data-field=rir]','1')
 t.click(action('logBoth'))
 assert.match(t.$(wall+'.calibration').textContent,/How many clean reps/)
 assert(t.$(pull+offer))
 t.click(wall+'[data-do="calibrationRir:1"]')
 assert.equal(t.all(offer).length,2)
 const before=t.draft()
 t.click(pull+offer)
 assert.deepEqual(t.draft().cards[0],before.cards[0])
 t.click(wall+offer)
 for(const i of [0,1])assert.deepEqual(t.draft().cards[i].x,cards[i].x)
 for(const k of ['lastRound','rest','lastSet','signature'])assert.deepEqual(t.draft()[k],before[k])
 const adjusted=cards[1].rows.map((r,j)=>j?load-5:load)
 assert.deepEqual(values(t),adjusted)
 assert.deepEqual(values(t,0),cards[0].rows.map((r,j)=>j?depth+2:depth))
 const stored={...t.store}
 t.close()
 t=run(null,()=>{},stored)
 t.exec('startTrack(1,0,true)');t.check()
 assert.deepEqual(values(t),adjusted)
 t.click(wall+undo)
 assert(values(t,0).every(v=>v===depth))
 t.click(action('undoBoth'))
 assert(values(t).every(v=>v===load))
 t.click(action('logBoth'))
 t.click(pull+offer)
 t.click(wall+skip)
 assert(!t.$(wall+offer))
 for(let j=1;j<adjusted.length;j++)t.click(pull+done)
 assert(!t.$(pull+offer)&&!t.$(pull+undo))
 const saved=t.exec('trackFeedback(live.cards[1],live.date)')
 assert.deepEqual(Array.from(saved.sets,r=>r.value),adjusted)
 assert.equal(saved.snapshot.model?.next??saved.snapshot.loadKg,load)
 assert.equal(saved.calibration.delta,-5)
 assert.equal(saved.calibration.first.rir,'1')
 assert.deepEqual(Array.from(saved.calibration.targets,r=>r.value),adjusted.slice(1))
 t.close()
 console.log('Classic 2.0 paired logging, optional RIR, learned corrections, reload, undo and actuals passed.')
}
{
 const t=open()
 const load=t.draft().cards[1].val
 t.exec('for(const c of live.cards.slice(0,2))c.x.calibration.trial=false')
 t.click(pull+'.quickTitle')
 t.click(action('rate:4'))
 t.click('.saveSet '+done)
 assert(t.$('.focusSet '+offer))
 t.click(offer)
 assert.equal(values(t)[1],load+2.5)
 t.click(action('toggle:form'))
 assert(values(t).every(v=>v===load))
 assert(!t.$(offer))
 t.click(action('toggle:form'))
 t.click(offer)
 t.click(action('rate:1'))
 assert(values(t).every(v=>v===load))
 t.click(action('overview'))
 const row=j=>'.trackCard[data-card="1"] [data-row="'+j+'"] '
 t.change(row(2)+'[data-field=value]','17.5')
 t.click('.trackCard[data-card="1"] '+offer)
 assert.deepEqual(values(t).slice(0,3),[load,load-5,17.5])
 t.change(row(0)+'[data-field=value]',String(load+1))
 assert.deepEqual(values(t).slice(0,3),[load+1,load,17.5])
 assert(!t.$(offer))
 t.close()
 console.log('Focus and All sets cap upward changes, invalidate corrected first sets and preserve manual entries.')
}
{
 const t=open()
 t.click(wall+done)
 t.click(wall+skip)
 assert(!t.$(wall+'.calibration'))
 const first=t.draft().cards[1].rows[0]
 t.change(pull+'[data-field=reps]',String(first.reps-1))
 t.change(pull+'[data-field=rir]','1')
 t.click(pull+done)
 assert(t.$(pull+offer)&&!t.$('[data-do^="reduceLoad:"]'))
 t.click(pull+skip)
 assert(!t.$(offer)&&!t.$('[data-do^="reduceLoad:"]'))
 assert(values(t).every(v=>v===first.value))
 const allowed=t.exec(`(()=>{
  const c=structuredClone(live.cards[1]),m=c.x.calibration,results=[]
  delete c.skippedCalibration
  c.rows[0].reps=trackerSetTarget(c,0)
  const check=()=>calibrationOffer(state,live,c)
  for(const key of ['form','pain','slow','shortRest','changed']){
   c.f[key]=true;results.push(check());delete c.f[key]
  }
  c.x.modification='recovery';results.push(check());delete c.x.modification
  c.rows[0].rir='4';results.push(check())
  for(const z of live.cards.slice(0,2))z.x.calibration.trial=false
  m.trial=false;m.allowUp=false;results.push(check())
  m.allowUp=true;m.limit=c.val;results.push(check())
  const w=structuredClone(live.cards[0]);delete w.skippedCalibration;w.rows[0].rir='5+'
  results.push(calibrationOffer(state,live,w))
  return results.every(v=>!v)
 })()`)
 assert(allowed)
 t.close()
 console.log('Skip, missed-rep offer priority, flags, equipment limits and no extra depth increases passed.')
}
{
 // Real week-1 prescriptions. Only the athlete's equipment and baseline
 // change. The tracker receives its rate and step directly from the plan.
 for(const vest of [0,7]){
  const t=run('start',s=>{
   Object.assign(s.c,{classic2:true,volumeVest:vest,vestStep:1})
   s.tests[1]['Box HSPU • 11 cm deficit'].vest=vest
  })
  t.exec('startTrack(1,1,true)');t.check()
  const box=quick(0),c=t.draft().cards[0],m=c.x.calibration
  assert.equal(c.x.n,'Box HSPU')
  assert.equal(c.val,vest)
  assert.equal(m.kind,'box')
  assert.equal(m.step,1)
  t.click(box+done)
  t.click(box+'[data-do="calibrationRir:1"]')
  t.click(box+offer)
  const field=vest?'value':'reps'
  const amount=vest?Math.round(m.rate):1
  assert.deepEqual(values(t,0,field),c.rows.map((r,j)=>r[field]-(j?amount:0)))
  for(let j=1;j<c.rows.length;j++)t.click(box+done)
  const saved=t.exec('trackFeedback(live.cards[0],live.date)')
  assert.equal(saved.snapshot.loadKg,vest)
  assert.equal(saved.calibration.field,field)
  assert.equal(saved.calibration.delta,-amount)
  assert.equal(t.exec("verdict({...trackFeedback(live.cards[0],live.date),joints:'ok'})"),'Hold')
  t.close()
 }
 console.log('Real Box HSPU predictions use the 1 kg vest step and fall back to reps at bodyweight. Both grade Hold.')
}
