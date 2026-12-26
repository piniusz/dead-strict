// Production controls and device storage, with only fictional workout data.
const {run,assert}=require('./dom.cjs')
const start='[data-track="0"]',header='.workNav [data-do=discard]',short='.shortTools [data-do=discard]'
const finishCancel='#confirmCancelWorkout',draftKey='setform2-live-workout'
const stored=t=>t.store.getItem('setform2-active')
function expectUnchanged(t,plan){
 assert(!t.$('#track').open)
 assert(!t.$('#dialog').open)
 assert(!t.draft())
 assert.equal(t.exec('live'),null)
 assert.equal(t.exec('trackClock'),null)
 assert.equal(stored(t),plan)
 assert.equal(t.$(start).textContent,'Start workout')
 assert(!t.$('#trackHome [data-resume]'))
 assert.equal(t.$('#toast').textContent,'Workout cancelled')
}
{
 const t=run('start')
 t.click(start)
 const plan=stored(t)
 for(const view of ['quick','focus','overview']){
  t.click('#track [data-do='+view+']')
  for(const control of [header,short]){
   const btn=t.$(control)
   assert.equal(btn.textContent,'Cancel workout')
   assert(!btn.hidden&&!btn.disabled)
   const draft=t.draft()
   t.click(control)
   assert(t.$('#dialog').open)
   assert.equal(t.$('#dialogHeading').textContent,'Cancel workout?')
   t.click('#keepWorkout')
   assert(t.$('#track').open)
   assert.deepEqual(t.draft(),draft)
  }
 }
 // Discard must still be reachable after an unfinished field edit.
 t.change('.trackCard [data-field=reps]','')
 assert(t.$('#track input:invalid'))
 t.click(short)
 t.click(finishCancel)
 expectUnchanged(t,plan)
 t.close()
}
{
 const t=run('start')
 t.click(start)
 const plan=stored(t)
 t.click('[data-do=pair]')
 t.save('#pairForm')
 t.click('[data-do=logBoth]')
 const round=t.draft()
 t.click(header)
 assert.match(t.$('#cancelWorkout').textContent,/2 logged sets/)
 t.click('#close')
 assert.deepEqual(t.draft(),round)
 assert(!t.$('#restPill').hidden)
 t.click(header)
 t.click(finishCancel)
 expectUnchanged(t,plan)
 t.click(start)
 assert(!t.draft().cards.some(c=>c.rows.some(r=>r.done)))
 assert(!t.draft().rest&&!t.draft().pair)
 t.close()
}
{
 // Complete a real lift first, then cancel a later draft from Train.
 const t=run('start')
 t.click(start)
 const first=t.draft().cards[0]
 for(const row of first.rows)t.click('.quickCard[data-card="0"] [data-do=done]')
 t.click('.workNav [data-do=finish]')
 t.click('#summaryDone')
 t.click(start)
 const plan=stored(t)
 assert(t.data().logs[first.id])
 t.click('.quickCard [data-do=done]')
 t.click('.workNav [data-do=back]')
 const draft=t.draft(),cancel='#trackHome [data-discard]'
 assert.equal(t.$(cancel).textContent,'Cancel workout')
 t.click(cancel)
 t.click('#keepWorkout')
 assert.deepEqual(t.draft(),draft)
 t.click(cancel)
 t.click(finishCancel)
 expectUnchanged(t,plan)
 assert(t.data().logs[first.id])
 t.close()
}
{
 const t=run('start')
 t.click(start)
 t.click('#track [data-do=painNow]')
 t.click('#close')
 const draft=t.draft()
 t.click('.workNav [data-do=options]')
 t.click('#endDraft')
 assert.match(t.$('#cancelWorkout').textContent,/unsaved pain report/)
 t.click('#keepWorkout')
 assert.deepEqual(t.draft(),draft)
 t.close()
}
{
 const t=run('start')
 t.click(start)
 t.click(header)
 const newer={...t.draft(),writerTag:'another-device-tab'}
 t.store.setItem(draftKey,JSON.stringify(newer))
 t.click(finishCancel)
 assert.match(t.$('#cancelWorkout [role=alert]').textContent,/changed/)
 assert(t.$(finishCancel).disabled)
 assert.deepEqual(t.draft(),newer)
 t.close()
}
{
 const t=run('start')
 t.click(start)
 const plan=stored(t),draft=t.draft()
 t.click(header)
 const storage=t.win.Storage.prototype,remove=storage.removeItem
 for(const reject of [()=>{},()=>{throw Error('Storage unavailable')}]){
  storage.removeItem=reject
  t.click(finishCancel)
  assert.match(t.$('#cancelWorkout [role=alert]').textContent,/Could not remove/)
  assert(t.$('#track').open)
  assert.deepEqual(t.draft(),draft)
 }
 storage.removeItem=remove
 t.click(finishCancel)
 expectUnchanged(t,plan)
 t.close()
}
async function holds(){
 const {cfg,fixture}=await import('../helpers/training.mjs')
 const t=run(fixture(cfg('lever',3,2)))
 t.click(start)
 const plan=stored(t),i=t.draft().cards.findIndex(c=>c.timed)
 const begin='.quickCard[data-card="'+i+'"] [data-do=done]'
 t.click(begin)
 const cancel='#restPill [data-do=cancel]'
 assert.equal(t.$(cancel).textContent,'Cancel hold')
 t.click(cancel)
 assert(t.$('#track').open&&!t.draft().hold)
 t.click(begin)
 t.click(header)
 assert.match(t.$('#cancelWorkout').textContent,/hold will stop/)
 t.click(finishCancel)
 expectUnchanged(t,plan)
 t.close()
 console.log('Workout cancellation passed in all views, Train, Options, holds, supersets, stale tabs, storage failures and saved history.')
}
holds().catch(e=>{console.error(e);process.exit(1)})
