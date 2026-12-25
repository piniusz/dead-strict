// An active-plan write can throw or appear to succeed without retaining data.
// Exercise the same handlers and forms used for real saves and retries.
const {run,assert}=require('./dom.cjs')
async function test(){
 const {api,fixture,progress}=await import('../helpers/training.mjs')
 const cfg={push:'wall',pull:'pullup',p:2,q:3,days:3}
 const setup=()=>({...progress(fixture(cfg),1),week:4})
 let count=0
 const reject=(t,form,expectedAlert=false,throwOnWrite=false)=>{
  const prior=t.store.getItem('setform2-active')
  const working=t.exec('JSON.stringify(state)')
  const saved=t.exec('JSON.stringify(saved)')
  const node=t.$(form)
  const fields=()=>[...node.querySelectorAll('input,select,textarea')].map(e=>[e.name,e.value,e.checked])
  const inputs=fields()
  const original=t.win.Storage.prototype.setItem
  let attempted=0
  t.win.Storage.prototype.setItem=function(k,v){
   if(k==='setform2-active'){
    attempted++
    if(throwOnWrite)throw Error('Storage unavailable')
    return
   }
   return original.call(this,k,v)
  }
  assert(node.checkValidity(),form+' invalid')
  node.requestSubmit()
  if(expectedAlert)assert.match(t.alerts.pop()||'',/Could not save/)
  t.check()
  assert.equal(attempted,1,form+' should try exactly one write')
  assert.equal(t.store.getItem('setform2-active'),prior)
  assert.equal(t.exec('JSON.stringify(state)'),working)
  assert.equal(t.exec('JSON.stringify(saved)'),saved)
  assert(node.isConnected)
  assert(!node.closest('dialog')||node.closest('dialog').open)
  assert.deepEqual(fields(),inputs,form+' lost input')
  assert(t.$('.saveError')||t.$('#reviewError')?.textContent)
  t.win.Storage.prototype.setItem=original
  count++
 }
 {
  const t=run('start')
  t.exec('weigh(1)')
  t.change('#mass [name=bw]','82.4')
  reject(t,'#mass')
  t.save('#mass')
  assert.equal(t.data().weighIns[1],82.4)
  t.exec('goalSettings()')
  t.change('#goalSettings [name=stationKg]',100)
  reject(t,'#goalSettings',false,true)
  t.save('#goalSettings')
  assert.equal(t.data().c.stationKg,100)
  t.close()
 }
 {
  const t=run(setup())
  t.exec('feedback("1-0-0")')
  t.change('#feedback #actual','Test note')
  reject(t,'#feedback')
  t.save('#feedback')
  assert.equal(t.data().logs['1-0-0'].notes,'Test note')
  t.close()
 }
 {
  const s=setup()
  const b=api.sessionWeek(s,4).flatMap(d=>d.benchmarks).find(b=>b.weighted)
  const t=run(s)
  t.exec('logTest('+JSON.stringify(b.id)+')')
  t.change('#benchform [name=max]',7)
  t.change('#benchform [name=date]','2026-09-04')
  if(!t.$('#benchform [data-verified]').checked)t.click('#benchform [data-verified]')
  t.click('#benchform [name=confirmed]')
  reject(t,'#benchform',false,true)
  t.save('#benchform')
  assert.equal(t.data().benchmarks[b.id].max,7)
  t.exec('reviewBlock(5)')
  reject(t,'#review')
  t.save('#review')
  assert.equal(t.data().week,5)
  t.close()
 }
 {
  const t=run(setup())
  t.click('#dock [data-view=plan]')
  const id=t.$('#weekPreview [data-plan-test]').dataset.planTest
  t.click('#weekPreview [data-plan-test]')
  t.change('#carryTest [name=reason]','No available visit')
  reject(t,'#carryTest',true)
  t.change('#freshVisit [name=date]','2026-12-28')
  reject(t,'#freshVisit',true,true)
  t.save('#freshVisit')
  assert.equal(t.data().visits[id].date,'2026-12-28')
  assert(!t.data().benchmarks?.[id]?.carried)
  t.close()
 }
 {
  const t=run(setup())
  t.exec('singleDialog()')
  t.change('#singleRecord [name=kg]',40)
  t.change('#singleRecord [name=date]','2026-09-14')
  t.click('#singleRecord [name=strict]')
  reject(t,'#singleRecord')
  t.save('#singleRecord')
  assert.equal(t.data().singles.length,1)
  t.close()
 }
 {
  const t=run('start')
  t.exec('assessment(1)')
  t.change('#assessment [data-index="0"] [name=max]',5)
  reject(t,'#assessment')
  t.save('#assessment')
  assert(t.$('#days'))
  t.close()
 }
 console.log(count+' rejected form saves kept their inputs and device state, followed by successful retries')
}
test().catch(error=>{console.error(error);process.exit(1)})
