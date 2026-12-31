// Feed known progression states into the real tracker. The training simulations
// cover how the athlete earns these states, independent of tracker behavior.
const {run,assert}=require('./dom.cjs')
const quick=i=>'.quickCard[data-card="'+i+'"] '
const first=quick(0),second=quick(1),offer='[data-do^="calibrate:"]'
const done='[data-do=done]',action=name=>'#track [data-do="'+name+'"]'
const rows=(t,i=0)=>t.draft().cards[i].rows
const values=(t,i=0)=>rows(t,i).map(r=>r.value)
function fixture(stored){
 const t=run(stored?null:'start',s=>{
  if(s)Object.assign(s.c,{classic2:true,vestStep:1,vestMin:3,vestChange:3})
 },stored)
 t.exec(`
 const originalPlan=plan
 plan=(s,w,...args)=>{
  const days=originalPlan(s,w,...args)
  if(w!==1)return days
  const [wall,pull]=days[0].list,box=days[1].list[0]
  Object.assign(wall,{s:4,r:1,repsBySet:[1,1,2,2],valuesBySet:[11,11,12,12],rir:2,note:'Hands on floor',
   progression:{state:'Establish',top:2,base:-12,candidate:-11},
   calibration:{kind:'depth',rate:2,step:1,bias:1,trial:true}})
  wall.model.next=-11
  Object.assign(pull,{adaptiveRole:'primary',s:3,r:3,repsBySet:[3,4,4],valuesBySet:[32.5,30,30],loadKg:32.5,rir:2,note:'Overhand',
   progression:{state:'Explore',top:1,base:30,candidate:32.5},
   calibration:{kind:'pull',rate:3,step:2.5,trial:true}})
  pull.model.next=32.5
  Object.assign(box,{s:3,r:4,rir:2,loadKg:5,note:'11 cm deficit · 1 s pause',
   calibration:{kind:'box',rate:1,step:1,trial:true}})
  box.model.next=5
  return days
 }`)
 return t
}
{
 let t=fixture()
 t.click('[data-track="0"]')
 assert.deepEqual(values(t),[11,11,12,12])
 assert.deepEqual(values(t,1),[32.5,30,30])
 assert.match(t.$(first+'.quickCue').textContent,/Top set · 11 cm target/)
 assert.match(t.$(second+'.quickCue').textContent,/Top set · \+32.5 kg/)
 t.click(first+done)
 t.click(first+'[data-do="calibrationRir:2"]')
 assert.match(t.$(first+'.calibration').textContent,/adjusted to 1 after retest/)
 t.click(first+offer)
 assert.deepEqual(values(t),[11,12,12,12])
 const stored={...t.store}
 t.close()
 t=fixture(stored)
 t.exec('startTrack(1,0,true)');t.check()
 assert.deepEqual(values(t),[11,12,12,12])
 t.click(first+'[data-do=undoCalibration]')
 assert.deepEqual(values(t),[11,11,12,12])
 t.click(first+offer)
 t.click(first+done)
 assert.match(t.$(first+'.quickCue').textContent,/Back-off · 12 cm target/)
 assert.match(t.$(first+'.quickGoal').textContent,/2 reps/)
 t.click(first+'.quickTitle')
 assert.match(t.$('.focusNote').textContent,/Back-off · 12 cm target/)
 t.click(action('overview'))
 const overview='.trackCard[data-card="0"] '
 assert.equal(t.all(overview+'.lastSet').filter(el=>el.textContent.includes('Back-off · 12 cm target')).length,2)
 t.click(action('quick'))
 for(let i=0;i<2;i++)t.click(first+done)
 const wall=t.exec('trackFeedback(live.cards[0],live.date)')
 assert.deepEqual(Array.from(wall.sets,r=>r.value),[11,12,12,12])
 assert.deepEqual(Array.from(wall.snapshot.valuesBySet),[11,11,12,12])
 assert.equal(wall.firstRir,'2')
 assert.equal(wall.calibration.targets.length,1)
 assert.equal(t.exec("verdict({...trackFeedback(live.cards[0],live.date),joints:'ok'})"),'Hold')
 t.click(second+done)
 assert(t.$(second+'.calibration'))
 t.click(second+'[data-do="calibrationRir:1"]')
 assert.match(t.$(second+offer).textContent,/1 fewer rep/)
 t.click(second+offer)
 assert.deepEqual(rows(t,1).map(r=>r.reps),[3,3,3])
 assert.deepEqual(values(t,1),[32.5,30,30])
 t.click(second+'[data-do=undoCalibration]')
 assert.deepEqual(rows(t,1).map(r=>r.reps),[3,4,4])
 assert.match(t.$(second+'.quickCue').textContent,/Back-off · \+30 kg/)
 for(let i=0;i<2;i++)t.click(second+done)
 const pull=t.exec('trackFeedback(live.cards[1],live.date)')
 assert.deepEqual(Array.from(pull.sets,r=>[r.number,r.reps,r.value]),[[1,3,32.5],[2,4,30],[3,4,30]])
 assert.equal(t.exec("measuredSetsIssue(trackFeedback(live.cards[1],live.date),true,'progress')"),'')
 t.close()
 console.log('Mixed wall and pull targets, rating bias, preserved back-offs, reload, undo and all tracker views passed.')
}
{
 const t=fixture()
 t.exec("feedback('1-0-0')")
 t.change('#feedback [name=actual]','1,1,2,2')
 assert.deepEqual(t.all('#individualSets [data-individual=value]').map(e=>+e.value),[11,11,12,12])
 t.close()
 console.log('Manual feedback starts with each set’s own target.')
}
{
 const t=fixture()
 t.exec('startTrack(1,1,true)');t.check()
 t.change(first+'[data-field=rir]','1')
 t.click(first+done)
 assert.match(t.$(first+offer).textContent,/1 fewer rep/)
 t.click(first+offer)
 assert.deepEqual(values(t),[5,5,5])
 assert.deepEqual(rows(t).map(r=>r.reps),[4,3,3])
 t.click(first+'[data-do=undoCalibration]')
 t.click(action('overview'))
 const row='.trackCard[data-card="0"] [data-row="1"] '
 const minus=row+'[data-do="minus:value"]'
 t.click(minus);t.click(minus);t.click(minus)
 assert.equal(values(t)[1],0)
 t.click(row+'[data-do="plus:value"]')
 assert.equal(values(t)[1],3)
 t.close()
 console.log('Small mid-session vest changes become rep changes. The vest stepper skips unwearable weights.')
}
{
 const t=fixture()
 t.exec(`
 const mixedPlan=plan
 plan=(...args)=>{
  const days=mixedPlan(...args),wall=days[0].list[0]
  wall.valuesBySet=[0,0,1,1]
  wall.model.next=0
  wall.reference.direction='Floor'
  Object.assign(wall.progression,{base:-1,candidate:0})
  return days
 }`)
 t.click('[data-track="0"]')
 const directions=()=>rows(t).map(r=>r.setup.direction)
 assert.deepEqual(directions(),['Floor','Floor','Raised target','Raised target'])
 t.click(first+done)
 t.click(first+'[data-do="calibrationRir:1"]')
 t.click(first+offer)
 assert.deepEqual(values(t),[0,1,1,1])
 assert.equal(directions()[1],'Raised target')
 t.click(first+'[data-do=undoCalibration]')
 assert.equal(directions()[1],'Floor')
 t.change(first+'[data-field=value]','1')
 assert.equal(directions()[1],'Raised target')
 t.change(first+'[data-field=value]','0')
 assert.equal(directions()[1],'Floor')
 for(let i=1;i<4;i++)t.click(first+done)
 assert.equal(t.exec("measuredSetsIssue(trackFeedback(live.cards[0],live.date),true,'progress')"),'')
 t.close()
 console.log('Calibration, undo and manual changes keep the correct head target at floor level.')
}
{
 const t=run('start',s=>{s.c.classic2=true})
 t.exec('startTrack(1,2,true)');t.check()
 const cards=t.draft().cards,i=cards.findIndex(c=>c.x.primer)
 assert(i>=0)
 assert.equal(cards[i+1].x.n,'Box HSPU')
 assert.equal(cards[i].val,14)
 t.click(quick(i)+done)
 t.click(quick(i)+done)
 const logged=t.exec('trackFeedback(live.cards.find(c=>c.x.primer),live.date)')
 assert.equal(logged.actual,'1, 1')
 assert.equal(logged.snapshot.primer,true)
 assert(!logged.calibration)
 t.close()
 console.log('Friday technique singles are logged independently before deep box work.')
}
async function skillRows(){
 const {fixture:make,cfg}=await import('../helpers/training.mjs')
 const skill=(goal)=>run(make({...cfg(goal,2),classic2:true,focus:[]}))
 const t=skill('lever')
 t.exec(`
 const originalPlan=plan
 plan=(s,w,...args)=>{
  const days=originalPlan(s,w,...args),x=days[0].list[0]
  Object.assign(x,{s:3,r:'5s',repsBySet:[5,8,8],progression:{state:'Explore',top:1},
   setupsBySet:[{legs:'Straddle'},{legs:'Advanced tuck'},{legs:'Advanced tuck'}],
   setNotes:['Straddle','Advanced tuck','Advanced tuck']})
  return days
 }`)
 t.click('[data-track="0"]')
 assert.match(t.$(first+'.quickCue').textContent,/Top set · Straddle/)
 assert.match(t.$(first+'.quickGoal').textContent,/5 s/)
 t.click(first+done)
 t.exec('live.hold.startedAt=Date.now()-10000')
 t.click(action('stop'))
 t.click(first+'.quickEdit')
 t.change('#setDetails [data-setup=line]','Clean')
 t.save('#setDetails')
 assert.equal(rows(t)[0].reps,5)
 assert.equal(rows(t)[0].setup.legs,'Straddle')
 assert.equal(rows(t)[1].setup.legs,'Advanced tuck')
 assert(!rows(t)[1].setup.line)
 assert.match(t.$(first+'.quickCue').textContent,/Back-off · Advanced tuck/)
 assert.match(t.$(first+'.quickGoal').textContent,/8 s/)
 t.close()
 const u=skill('one')
 u.exec(`
 const movement=movements(state,1).find(z=>/^Assisted /.test(z.name))
 const base=prescribedTest(state,1,movement),record={max:1}
 show('Test',measureUI.testFields(state,movement,1,base))
 `)
 u.change('[data-next-support]','  Green <light>  ')
 assert.equal(u.exec("measureUI.readTest($('#modal'),movement,record);record.nextSupport"),'Green <light>')
 u.exec(`
 $('#dialog').close()
 const originalPlan=plan
 plan=(s,w,...args)=>{
  const days=originalPlan(s,w,...args),x=days[0].list[0]
  const current=x.reference.support
  Object.assign(x,{s:3,r:1,progression:{state:'Explore',top:1},
   setupsBySet:[{support:record.nextSupport},{support:current},{support:current}],
   setNotes:[record.nextSupport,current,current]})
  return days
 }`)
 u.click('[data-track="0"]')
 assert.match(u.$(first+'.quickCue').textContent,/Green <light>/)
 assert(!u.$(first+'.quickCue light'))
 u.click(first+'.editSet')
 for(const side of ['left','right'])u.change('#setDetails [data-setup='+side+']','1')
 u.save('#setDetails')
 u.click(first+done)
 assert.equal(rows(u)[0].setup.support,'Green <light>')
 assert.notEqual(rows(u)[1].setup.support,'Green <light>')
 u.close()
 console.log('Timed skill back-offs, measured shape, separate support and escaped optional next-support labels passed.')
}
skillRows().catch(e=>{console.error(e);process.exit(1)})
