const {run,assert}=require('./dom.cjs')
async function exercise(){
 const {cfg,fixture}=await import('../helpers/training.mjs')
 for(const mode of ['silent','sound','vibrate','both']){
  const t=run(fixture(cfg('lever',3,2)),()=>{}, {'setform2-timer-mode':JSON.stringify(mode)})
  const {win,click,draft,exec,$,change,save,close}=t
  let noise=0,buzz=0
  win.navigator.vibrate=()=>++buzz
  win.AudioContext=class{
   createOscillator(){return {frequency:{},connect(){},start(){noise++},stop(){}}}
   createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}}
  }
  click('[data-track="0"]')
  click('#track [data-do=focus]')
  const rows=draft().cards
  const i=rows.findIndex(c=>c.timed)
  assert(i>=0)
  if(i)change('#jumpLift',''+i)
  click('#track .workDock [data-do=done]')
  assert(draft().hold)
  exec('live.hold.startedAt=Date.now()-40000;live.hold.interrupted=true;tickTrack();tickTrack()')
  assert(draft().hold.signaled)
  assert.equal($('#timerStatus').textContent,'Hold started')
  click('#track [data-do=stop]')
  assert.equal($('#stableHold [name=stable]').value,'')
  const stable=mode==='both'?0:mode==='sound'?32:7
  change('#stableHold [name=stable]',''+stable)
  save('#stableHold')
  const row=draft().cards[i].rows[0]
  assert(row.interrupted&&row.stableConfirmed&&row.elapsed>=35)
  assert.equal(row.reps,stable)
  assert.equal(row.done,!!stable)
  if(stable){
   exec('live.rest.startedAt=Date.now()-900000;tickTrack();tickTrack()')
   assert.equal($('#timerStatus').textContent,'Rest complete')
  }
  assert.equal(noise,mode==='both'?1:mode==='sound'?2:0)
  assert.equal(buzz,mode==='both'?1:mode==='vibrate'?2:0)
  close()
 }
 console.log('Stable time including zero and longer holds, four cue modes and one announcement per timer passed')
 const {click,draft,exec,store,close}=run('start')
 click('[data-track="0"]')
 const expected=draft().expected
 assert(expected>0)
 exec('for(const card of live.cards)for(const r of card.rows)r.done=true')
 const hint=()=>exec('workoutUI.durationText(state,1,live.i,live.cards)')
 const durations=()=>JSON.parse(store.getItem('setform2-durations'))
 for(const n of [31,27,42]){
  exec('live.startedAt=Date.now()-'+n+'*60000;workoutUI.clockSave(live)')
  if(n===31)assert.match(hint(),/1 of 3/)
 }
 assert.equal(durations().length,3)
 assert.equal(durations()[0].predicted,expected)
 assert.match(hint(),/27–42 min, typical 31/)
 exec('live.hiddenAt=Date.now()-400000; document.dispatchEvent(new Event("visibilitychange")); workoutUI.clockSave(live)')
 assert.equal(durations().length,3)
 exec('live.interrupted=false; live.cards.find(c=>c.id).rows[0].done=false; workoutUI.clockSave(live)')
 assert.equal(durations().length,3)
 exec('live.cards.find(c=>c.id).x.s+=1')
 assert.match(hint(),/0 of 3/)
 close()
 console.log('Personal duration requires matched completed visits and excludes interrupted sessions')
}
exercise().catch(e=>{console.error(e);process.exit(1)})
