const {run,assert}=require('./dom.cjs')
async function test(){
 const {fixture,progress}=await import('../helpers/training.mjs')
 const s=progress(fixture({push:'wall',pull:'pullup',p:2,q:3,days:3}),1,1)
 for(const a of Object.values(s.logs))a.morning.date=new Date(Date.parse(a.workoutDate)+86400000).toISOString().slice(0,10)
 s.cycleId='sample-A';s.planId='measured-plan'
 const t=run(s),{win,exec,click,change,save,$,store,close}=t
 const read=()=>JSON.parse(store.getItem('setform2-studies-v1-device'))
 const original=store.getItem('setform2-active')
 const study=win.studies
 const obs=study.observations()
 assert(obs.length>=4)
 const deep=obs.find(r=>r.slot==='deep'&&r.name==='Box HSPU')
 assert(deep)
 assert.equal(study.observations([s,structuredClone(s)]).length,obs.length)
 const changed=structuredClone(s)
 changed.logs[deep.id].morning.date=deep.date
 assert(!study.observations([changed]).some(r=>r.id===deep.id))
 changed.logs[deep.id].joints=''
 assert(study.locked(changed))
 exec('localDate=()=>"2026-09-10"')
 click('#dock [data-view=progress]')
 click('#studyButton')
 click('[data-study=peaks]')
 change('#peakForm [name=ref]','0')
 click('#peakForm [name=register]');save('#peakForm')
 const d=read().peak
 assert(d&&d.existing.length>=obs.length)
 assert(!study.peakResults(d,obs).candidates.length)
 const generated=[1,5,9].flatMap((b,i)=>[0,1,2].map(j=>{
  const k=b+j,reps=[[3,5,4],[4,5,5],[2,4,5]][i][j]
  return {...d.ref,id:k+'-0-0',week:k,reps,block:'B/'+b,cycle:'B',stamp:'verified'+k,
   date:new Date(Date.UTC(2026,8,15+(k-1)*7)).toISOString().slice(0,10),loggedAt:new Date(Date.parse(d.created)+k*86400000).toISOString()}
 }))
 const verified={...d,reviewed:generated.map(v=>v.stamp)}
 const results=o=>study.peakResults(verified,o)
 assert.equal(study.peakResults(d,generated).blocks.length,0)
 assert.equal(results(generated.slice(0,8)).range,null)
 assert.deepEqual([...results(generated).range],[2,3])
 assert.deepEqual([...results(generated).blocks[1].weeks],[2,3])
 for(const z of [{sig:'mismatch'},{date:generated[0].date},{stamp:'edited'},{loggedAt:d.created}]){
  const copy=structuredClone(generated)
  Object.assign(copy[1],z)
  assert.equal(results(copy).range,null)
 }
 click('[data-study=home]')
 click('[data-study=pair]')
 change('#registerPair [name=ref]','0')
 change('#registerPair [name=rest]','180')
 click('#registerPair [name=review]');save('#registerPair')
 assert.equal(read().pair.ref.sig,deep.sig)
 const dates=['2026-09-11','2026-09-13','2026-09-18','2026-09-21','2026-09-25']
 for(const [i,date] of dates.entries()){
  exec('localDate=()=>"2026-10-15"')
  if(!i){click('[data-study=home]');click('[data-study=pair]')}
  change('#pairRecord [name=date]',date)
  if(i)for(const [k,v] of Object.entries({reps:read().pair.order[i-1]==='paused'?4:6,rir:deep.rir,kg:deep.kg,depth:deep.setup.boxDepth,bw:deep.bw,rest:180})){
   change('#pairRecord [name='+k+']',String(v))
  }
  click('#pairRecord [name=ok]')
  if(i===2){
   change('#pairRecord [name=rest]','170')
   save('#pairRecord')
   assert.match($('#pairError').textContent,/Excluded/)
   assert.equal(read().pair.sets.length,1)
   change('#pairRecord [name=rest]','180')
  }
  save('#pairRecord')
  assert.equal(read().pair.sets.length,i,$('#pairError')?.textContent)
 }
 assert.deepEqual([...study.pairResults(read().pair)].map(p=>p.difference),[-2,-2])
 assert.match($('#studyPanel').textContent,/2 matched pairs/)
 assert.equal(store.getItem('setform2-active'),original)
 close()
 console.log('Synthetic deep Box comparison and peak range, prospective checks, mismatched timing, changes, ties and no writes to the training plan passed')
}
test().catch(e=>{console.error(e);process.exit(1)})
