const {run,assert}=require('./dom.cjs')
async function test(){
 const {api,levels,cfg,fixture}=await import('../helpers/training.mjs')
 let count=0,total=0
 for(const spec of [...levels.map(({id,level})=>cfg(id,level,3)),{push:'wall',pull:'pullup',p:2,q:3,days:3},{push:'dip',pull:'chin',p:3,q:3,days:2}]){
  const sim=fixture(spec),t=run(null),{click,save,change,exec,$,all}=t
  exec('draft='+JSON.stringify({...sim.c,personalSetup:true})+';controls()')
  t.check()
  const items=api.testsFor(sim.c)
  const next='#assessment .line button.primary'
  click(next)
  for(const [i,lift] of items.entries()){
   const a=sim.tests[1][lift.key],prefix='#assessment [data-index="'+i+'"] '
   assert.equal($('#assessment').dataset.step,String(i+1))
   assert(!$(prefix+'[name=max]').disabled)
   if($(prefix+'[name=kg]'))change(prefix+'[name=kg]',a.kg)
   if($(prefix+'[name=grip]'))change(prefix+'[name=grip]',a.grip)
   change(prefix+'[name=date]',a.date)
   change(prefix+'[name=max]',a.max)
   for(const input of all(prefix+'[data-setup]')){
    const k=input.dataset.setup
    if(a.setupValues[k]!=null)change(prefix+'[data-setup='+k+']',a.setupValues[k])
   }
   click(prefix+'[data-verified]')
   assert.match($(prefix+'.metricHint').textContent,/Setup recorded/,lift.name+' '+$(prefix+'.metricHint').textContent)
   click(next)
   total++
  }
  assert.equal($('#assessment').dataset.step,String(items.length+1))
  assert(!$('.baselineReview').hidden)
  if(spec.push==='wall'&&spec.p===2){
   for(const obs of ['Deep','Shallow','Feet','Hands'])assert($('.baselineReview').textContent.includes(obs))
  }
  save('#assessment')
  assert(t.data(),JSON.stringify(spec)+' '+$('#toast').textContent+' '+$('.saveError')?.textContent)
  assert(!t.store.getItem('setform2-baseline-v2'))
  assert(!$('#assessment'))
  assert.equal(t.data().evidenceVersion,2)
  assert(!t.data().c.rehab)
  for(const [k,v] of Object.entries(t.data().tests[1])){
   assert(v.setupVerified,k)
   assert.equal(v.max,sim.tests[1][k].max)
  }
  assert($('#days'))
  click('#dock [data-view=plan]');click('#dock [data-view=progress]')
  if($('#numbers [data-evidence]')){click('#numbers [data-evidence]');click('#close')}
  click('#dock [data-view=train]')
  t.close()
  count++
 }
 console.log({profiles:count,baselineForms:total})
}
test().catch(e=>{console.error(e);process.exit(1)})
