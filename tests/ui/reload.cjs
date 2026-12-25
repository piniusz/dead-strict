const {run,assert}=require('./dom.cjs')
async function test(){
 const {api,cfg,fixture}=await import('../helpers/training.mjs')
 const sim=fixture({push:'wall',pull:'pullup',p:2,q:3,days:3,priority:'pull',personalSetup:true})
 const tests=api.testsFor(sim.c)
 const next='#assessment .line button.primary'
 let t=run(null)
 t.exec('draft='+JSON.stringify(sim.c)+';controls()')
 function reload(){
  const stored={...t.store}
  const fields=t=>t.all('#assessment input,#assessment select').map(x=>[x.name,x.dataset.setup,x.value,x.checked??null])
  const stage=t.$('#assessment').dataset.step,filled=fields(t)
  const prior=t.store.getItem('setform2-active')
  t.close()
  t=run(null,()=>{},stored)
  assert.equal(t.$('#assessment').dataset.step,stage)
  assert.deepEqual(fields(t),filled)
  assert.equal(t.store.getItem('setform2-active'),prior)
  assert.equal(t.exec('draft.priority'),'pull')
  assert.equal(t.exec('draft.q'),3)
  assert.equal(t.exec('draft.p'),2)
  assert.equal(t.exec('draft.days'),3)
 }
 reload()
 t.click(next)
 for(const [i,lift] of tests.entries()){
  const a=sim.tests[1][lift.key],prefix='#assessment [data-index="'+i+'"] '
  t.change(prefix+'[name=date]',a.date)
  t.change(prefix+'[name=max]',a.max)
  for(const name of ['kg','grip'])if(t.$(prefix+'[name='+name+']'))t.change(prefix+'[name='+name+']',a[name])
  for(const field of t.all(prefix+'[data-setup]')){
   const k=field.dataset.setup
   if(a.setupValues[k]!=null)t.change(prefix+'[data-setup='+k+']',a.setupValues[k])
  }
  t.click(prefix+'[data-verified]')
  reload()
  t.click(next)
 }
 reload()
 assert.equal(t.all('[data-review-test]').length,4)
 assert(!t.$('.reviewWarning'))
 t.click('[data-review-test="1"]')
 assert.equal(t.$('#assessment').dataset.step,'2')
 assert(t.doc.activeElement.closest('[data-index="1"]'))
 t.close()
 t=run('start')
 t.exec('draft='+JSON.stringify(sim.c)+';assessment(0)')
 t.change('#assessment [data-index="0"] [name=max]',8)
 reload()
 assert.equal(t.$('#assessment [data-index="0"] [name=max]').value,'8')
 t.click('#cancelTest')
 assert(t.$('#days'))
 assert(t.$('#resumeBaseline'))
 t.click('#resumeBaseline')
 assert.equal(t.$('#assessment [data-index="0"] [name=max]').value,'8')
 t.close()
 console.log('Baseline reload at introduction, four tests, review and editing over an existing plan passed')
}
test().catch(e=>{console.error(e);process.exit(1)})
