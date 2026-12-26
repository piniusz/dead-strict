// Real tracker controls with an isolated plan, draft and clock.
const {run,assert}=require('./dom.cjs')
const key='setform2-live-workout'
const card=i=>'.quickCard[data-card="'+i+'"] '
const field=(i,k)=>card(i)+'[data-field="'+k+'"]'
const log=i=>card(i)+'[data-do=done]'
const action=k=>'#track [data-do="'+k+'"]'
const count=t=>t.draft().cards.map(c=>c.rows.filter(r=>r.done).length)
function open(name='start',stored={}){
 const t=run(name,()=>{},stored)
 t.click('[data-track="0"]')
 assert(t.$('#track').open)
 return t
}
function pair(t,a=0,b=1){
 t.click(action('pair'))
 t.change('#pairForm [name=first]',String(a))
 t.change('#pairForm [name=second]',String(b))
 t.save('#pairForm')
}
function reload(t){
 const stored={...t.store}
 t.close()
 const u=run(null,()=>{},stored)
 u.exec('startTrack(1,0,true)');u.check()
 return u
}
{
 const t=open()
 const signature=t.draft().signature
 assert.equal(t.all('.quickCard').length,t.draft().cards.length)
 assert.equal(t.$(field(0,'value')).value,'12')
 assert.equal(t.$(field(1,'value')).value,'25')
 assert.match(t.$(log(0)).getAttribute('aria-label'),/Wall HSPU partials · Set 1/)
 assert.match(t.$(field(1,'value')).getAttribute('aria-label'),/Weighted pull-up · Set 1 · Added kg/)
 assert(!t.$(action('logBoth')))
 t.change(field(1,'reps'),'3')
 t.change(field(1,'value'),'22.75')
 t.change(field(1,'rir'),'0')
 t.$(log(1)).focus();t.click(log(1))
 assert.equal(t.doc.activeElement,t.$(log(1)))
 assert.deepEqual(count(t),[0,1,0,0,0])
 assert.equal(t.draft().cards[1].rows[0].rir,'0')
 assert.equal(t.$(field(1,'rir')).value,'')
 t.click(log(0))
 assert.deepEqual(count(t),[1,1,0,0,0])
 t.click(card(1)+'.quickEdit')
 t.change('#setDetails [name=count]','5')
 t.change('#setDetails [name=mass]','23.25')
 t.change('#setDetails [name=effort]','5+')
 t.save('#setDetails')
 const correction=t.draft().cards[1].rows[0]
 assert.deepEqual([correction.reps,correction.value,correction.rir],[5,23.25,'5+'])
 assert.equal(t.draft().signature,signature)
 t.click(card(1)+'.quickTitle')
 assert.equal(t.$('.focusSet h1').textContent,'Weighted pull-up')
 t.click(action('overview'))
 assert.equal(t.all('.trackCard').length,5)
 assert.equal(t.all('.trow:not(.thead) .stepLabel').length,24)
 t.click(action('quick'))
 t.click(action('undoSet'))
 assert.deepEqual(count(t),[0,1,0,0,0])
 t.close()
 console.log('One tap per lift, independent edits, keyboard focus, three views and single undo passed')
}
{
 let t=open()
 const plan=t.store.getItem('setform2-active'),sig=t.draft().signature
 pair(t)
 assert.deepEqual(t.draft().pair,[0,1])
 t.change(field(0,'reps'),'3')
 t.change(field(0,'rir'),'0')
 t.change(field(1,'rir'),'5+')
 let sequence=t.draft().sequence
 t.click(action('logBoth'))
 assert.equal(t.draft().sequence,sequence+1,'both rows share one durable write')
 assert.equal(t.draft().rest.seconds,240)
 assert.equal(t.draft().cards[0].rows[0].rir,'0')
 assert.equal(t.draft().cards[1].rows[0].rir,'5+')
 assert.deepEqual(count(t),[1,1,0,0,0])
 assert.equal(t.store.getItem('setform2-active'),plan)
 t=reload(t)
 assert.deepEqual(t.draft().pair,[0,1])
 assert.equal(t.draft().rest.seconds,240)
 t.click(action('undoBoth'))
 assert.deepEqual(count(t),[0,0,0,0,0])
 assert(!t.draft().rest)
 assert.equal(t.$(field(0,'reps')).value,'3')
 t.click(action('logBoth'))
 t.click(log(1))
 assert(!t.$(action('logBoth')))
 assert.match(t.$('.pairSummary').textContent,/A · Set 2/)
 t=reload(t)
 assert(!t.$(action('logBoth')))
 t.click(log(0))
 assert.deepEqual(count(t),[2,2,0,0,0])
 t.change(field(0,'rir'),'3')
 t.change(field(1,'rir'),'2')
 t.click(action('logBoth'))
 assert(!t.$(log(0)))
 assert(!t.$(action('logBoth')))
 assert(t.$(log(1)))
 t.change(field(1,'rir'),'1')
 t.click(log(1))
 assert.equal(t.draft().signature,sig)
 t.click(action('finish'))
 assert(!t.draft())
 const logs=t.data().logs
 assert.equal(Object.keys(logs).length,2)
 const a=logs['1-0-0'],b=logs['1-0-1']
 assert.equal(a.actual,'3, 2, 2')
 assert.equal(b.actual,'4, 4, 4, 4')
 assert.deepEqual(a.sets.map(r=>r.rir),['0','','3'])
 assert.deepEqual(b.sets.map(r=>r.rir),['5+','','2','1'])
 assert.equal(a.firstRir,'0')
 assert.equal(b.lastRir,'1')
 assert.deepEqual(a.sets.map(r=>r.unit),Array(3).fill('Target cm'))
 assert.deepEqual(b.sets.map(r=>r.unit),Array(4).fill('kg'))
 t.close()
 console.log('HSPU × 3, pull-ups × 4, round undo, half-round reload, independent effort and saved history passed')
}
{
 const t=open()
 pair(t,4,0)
 assert.deepEqual(t.all('.quickCard').map(z=>z.dataset.card),['4','0','1','2','3'])
 t.click(action('logBoth'))
 assert.equal(t.doc.activeElement,t.$(field(4,'value')))
 assert.deepEqual(count(t),[0,0,0,0,0])
 t.change(field(4,'value'),'12.5')
 t.change(field(0,'reps'),'2.5')
 assert(!t.$(field(0,'reps')).validity.valid)
 t.click(action('logBoth'))
 assert.deepEqual(count(t),[0,0,0,0,0])
 t.change(field(0,'reps'),'2')
 t.click(action('logBoth'))
 assert.deepEqual(count(t),[1,0,0,0,1])
 assert.equal(t.$(field(4,'value')).value,'12.5')
 t.click(action('pair'));t.click('#unpair')
 assert.deepEqual(t.all('.quickCard').map(z=>z.dataset.card),['0','1','2','3','4'])
 assert.deepEqual(count(t),[1,0,0,0,1])
 pair(t,0,0)
 assert(t.$('#dialog').open)
 assert.match(t.$('#pairForm [role=alert]').textContent,/different/)
 t.click('#close')
 pair(t)
 assert(!t.$(action('logBoth')))
 t.click(log(1))
 assert(t.$(action('logBoth')))
 t.change(field(1,'value'),'280')
 t.$(action('logBoth')).click()
 assert.match(t.alerts.pop(),/limit/)
 assert.deepEqual(count(t),[1,1,0,0,1])
 t.close()
 console.log('Arbitrary pair order, unchanged plan order, missing loads, invalid reps, duplicate pick and equipment block passed')
}
{
 const t=open()
 pair(t)
 t.click(log(0))
 t.exec('live.rest.startedAt-=20000')
 t.click(log(1))
 assert.equal(t.draft().rest.seconds,220)
 t.click(action('more'));assert.equal(t.draft().rest.seconds,235)
 t.click(action('skip'));assert(!t.draft().rest)
 t.click(action('logBoth'))
 t.click(action('painNow'))
 t.change('#painReport [name=area]','Elbow')
 t.change('#painReport [name=rating]','6')
 t.click('#painReport [name=draft]')
 assert(!t.$(action('logBoth')))
 assert(!t.$(log(1)))
 assert(!t.$(log(3)))
 assert(!t.draft().rest)
 t.click(action('undoBoth'))
 assert(t.draft().cards[1].f.pain)
 assert(!t.draft().rest)
 t.close()
 console.log('Rest carries the longest remaining interval. Symptom reports prevent logging the affected lifts.')
}
{
 let t=open()
 pair(t)
 t.exec('const put=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==="setform2-live-workout")throw Error("quota");return put.call(this,k,v)}')
 t.click(action('logBoth'))
 assert.match(t.$('#trackError').textContent,/Storage unavailable/)
 assert.deepEqual(count(t),[0,0,0,0,0])
 assert(t.exec('live.cards[0].rows[0].done && live.cards[1].rows[0].done'))
 t.exec('Storage.prototype.setItem=put')
 t.click(action('retrySave'))
 assert.deepEqual(count(t),[1,1,0,0,0])
 assert.equal(t.$('#trackError').textContent,'')
 t.click(action('back'))
 t=reload(t)
 assert.deepEqual(count(t),[1,1,0,0,0])
 const previous=t.draft()
 const latest={...previous,sequence:previous.sequence+1,writerTag:'from-other-tab'}
 t.store.setItem(key,JSON.stringify(latest))
 t.click(action('logBoth'))
 assert.deepEqual(t.draft(),latest)
 assert(t.$('#trackError [data-do=recover]'))
 t.close()
 console.log('Storage failures keep both sets together, resume confirmed. Stale tabs cannot overwrite another draft.')
}
{
 for(const view of ['focus','overview']){
  let t=open()
  const draft=t.draft()
  delete draft.quick
  draft.overview=view==='overview'
  draft.focus={i:1,j:0}
  t.store.setItem(key,JSON.stringify(draft))
  t=reload(t)
  assert(t.$(view==='overview'?'.trackCard':'.focusSet'))
  t.click(action('quick'))
  assert(t.$(log(1)))
  t.exec('live.pair=[0,0];drawTrack()')
  assert(!t.$(action('logBoth')))
  t.close()
 }
 console.log('Pre-update drafts retain their focused or all-sets view and malformed pair data is ignored')
}

{
 const t=open()
 pair(t)
 t.click(action('logBoth'))
 t.click(card(1)+'.quickEdit')
 t.click('#undoOne')
 assert.deepEqual(count(t),[1,0,0,0,0])
 assert.equal(t.draft().rest.i,0)
 assert.equal(t.draft().rest.seconds,240)
 assert(!t.$(action('logBoth')))
 t.click(log(1))
 t.click(action('logBoth'))
 t.change(field(0,'rir'),'0')
 t.click(action('finish'))
 t.save('#endReasons')
 const a=t.data().logs['1-0-0']
 assert.equal(a.actual,'2, 2')
 assert(!a.lastRir)
 assert.equal(a.sets[1].rir,'')
 t.close()
 console.log('Correcting one half preserves the other. Unlogged effort cannot leak into a partial visit.')
}
{
 const t=open()
 t.click(action('overview'))
 t.click(action('back'))
 const p=run('start',()=>{},{'setform2-workout-view':t.store.getItem('setform2-workout-view')})
 p.click('[data-track="0"]')
 assert(p.$('.trackCard'))
 assert(!p.$('.quickCard'))
 p.close()
 t.close()
 console.log('Explicit All sets preference is remembered on the device')
}

async function coverage(){
 const {levels,cfg,fixture,trackItems}=await import('../helpers/training.mjs')
 const t=open()
 let days=0,cards=0
 for(const {id,level} of levels){
  const sim=fixture(cfg(id,level,3))
  for(let day=0;day<3;day++){
   const items=trackItems(sim,1,day)
   if(!items.length)continue
   days++;cards+=items.length
   // Isolate rendering from the training engine, preserving the exercise data.
   t.win.sampleCards=items
   t.exec('live.cards=sampleCards;drawTrack()')
   t.check()
   assert.equal(t.all('.quickCard').length,items.length)
   assert(!t.$('#track input:invalid'),[id,level,day,t.$('#track input:invalid')?.outerHTML].join(' · '))
   for(const [i,c] of items.entries()){
    const root=t.$(card(i))
    assert.equal(root.querySelector('.quickTitle strong').textContent,c.x.n)
    if(c.timed)assert.equal(root.querySelector('[data-do=done]').textContent,'Start hold')
    else if(!c.b){
     for(const k of ['reps','value','rir']){
      assert(t.$(field(i,k)).getAttribute('aria-label').includes(c.x.n))
      assert(t.$(field(i,k)).labels[0].querySelector('span').textContent)
     }
    }
   }
  }
 }
 t.close()
 console.log('Quick view renders the original prescriptions and field labels for '+cards+' exercise cards across '+days+' training days')
 const u=open(fixture(cfg('lever',3,2)))
 const i=u.draft().cards.findIndex(c=>c.timed)
 assert(i>=0)
 if(u.$(action('pair'))){
  u.click(action('pair'))
  assert(!u.$('#pairForm option[value="'+i+'"]'))
  u.click('#close')
 }
 u.click(log(i))
 assert.equal(u.draft().hold.i,i)
 assert(!u.$(action('logBoth')))
 for(const button of u.all('.quickCard [data-do=done]'))assert(button.disabled)
 u.exec('live.hold.startedAt=Date.now()-12000')
 u.click(action('stop'))
 assert.equal(u.draft().cards[i].rows[0].reps,7)
 assert(u.draft().cards[i].rows[0].done)
 u.close()
 console.log('Timed work stays separate from batch entry and records the actual hold.')
}
coverage().catch(e=>{console.error(e);process.exit(1)})
