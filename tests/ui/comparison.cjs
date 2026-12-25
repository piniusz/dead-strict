// Compare the text on Train, Plan and the detailed Progress review using
// identical histories. A change to a past log must change the streak too.
const {run,assert}=require('./dom.cjs')
async function test(){
 const {api,fixture,logday,progress}=await import('../helpers/training.mjs')
 const cfg={push:'wall',pull:'pullup',p:2,q:3,days:3}
 for(const reason of ['Time','Interrupted','Fatigue','Clean']){
  let s=fixture(cfg)
  for(const w of [1,2]){
   const card=api.trackItems(s,w,0).find(c=>c.x.n==='Wall HSPU partials')
   s=logday(s,w,0,[card],{edit(c){
    if(reason==='Clean')return
    c.rows.at(-1).done=false
    c.f.stop=reason
   }})
  }
  s.week=2
  const t=run(s),{exec,click,$,all,store,close}=t
  const prior=store.getItem('setform2-active')
  const tag=reason==='Clean'?'Progress':reason==='Fatigue'?'Reduce':'Hold'
  assert($('#days .log[data-log="2-0-0"]').textContent.includes(tag),$('#days .log[data-log="2-0-0"]').textContent)
  click('#dock [data-view=plan]')
  assert($('#weekPreview [data-log="2-0-0"]').textContent.includes(tag))
  click('#dock [data-view=progress]')
  click('#insights')
  const copy=$('.reviewPane').textContent
  if(reason==='Clean')assert.match(copy,/Logged work met the targets/)
  else{
   assert.doesNotMatch(copy,/Logged work met the targets/)
   if(reason==='Fatigue')assert.match(copy,/Reduce · 1 \/ Repeat · 1/)
   else{
    assert.match(copy,/Hold · 2/)
    assert(copy.includes(reason==='Time'?'Time ran out':'Session interrupted'))
   }
  }
  assert.equal(store.getItem('setform2-active'),prior)
  close()
 }
 console.log('Train, Plan and Progress agreed on time stops, interruptions, repeated fatigue and clean work')
 for(const mode of ['matched','missing','assisted','sameDay']){
  const s=progress(fixture(cfg),1,3)
  s.week=3
  const t=api.movements(s,3).find(x=>api.isWeightedPull({n:x.name}))
  const id='3-'+t.tracks[0]
  if(mode==='missing')s.logs[id].sets[0].value=''
  if(mode==='assisted')for(const row of s.logs[id].sets)Object.assign(row.setup,{assistance:'Feet',support:'Bench'})
  if(mode==='sameDay')for(const a of Object.values(s.logs))a.workoutDate='2026-08-10'
  const u=run(s),{click,exec,$,all,store,close}=u
  const prior=store.getItem('setform2-active')
  click('#dock [data-view=progress]')
  const el=all('#numbers .proofList [data-evidence]').find(el=>el.dataset.evidence===t.key)
  el.click();u.check()
  const msg=$('#modal .decisionCard h2').textContent
  const active=mode==='matched'
  assert.equal(msg==='Evidence ready',active,mode+' '+msg)
  assert.equal($('#modal .proofCounts p:last-child b').textContent==='0',mode==='sameDay')
  assert($('#modal [data-edit-log="'+id+'"]'))
  click('#modal [data-edit-log="'+id+'"]')
  assert($('#feedback'))
  click('#close')
  exec('reviewBlock(5)')
  const decision=all('#review .testitem')[api.movements(s,4).findIndex(m=>m.key===t.key)]
  assert.equal(/Advance|Build/.test(decision.querySelector('.result strong').textContent),active,mode+' '+decision.querySelector('.result strong').textContent)
  assert.equal(store.getItem('setform2-active'),prior)
  close()
 }
 console.log('Progress and block review agreed for matched, unknown, assisted and compressed pulling histories')
}
test().catch(error=>{console.error(error);process.exit(1)})
