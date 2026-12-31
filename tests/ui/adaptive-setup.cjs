const {run,assert}=require('./dom.cjs')
const setup='#personalSetup '
const next='#assessment .line button.primary'
function start(t){
 const {click,change,$}=t
 click('[data-profile-first]')
 assert($(setup+'[name=pull] option[value=general]'))
 click(setup+'[data-program=adaptive]')
 assert($(setup+'[name=days]').disabled)
 assert.equal($(setup+'[name=days]').value,'3')
 change(setup+'[name=kg]','82')
 change(setup+'[name=constraint]','none')
}
async function test(){
 // Start, preview and restore a cycle without any test movements.
 {
  const t=run(null),{click,change,save,$,all}=t
  start(t)
  change(setup+'[name=push]','general')
  change(setup+'[name=pull]','general')
  assert(!$(setup+'[name=p]')&&!$(setup+'[name=q]'))
  click(setup+'[data-focus=arms]')
  assert($(setup+'[data-focus=biceps]').disabled)
  assert($(setup+'[data-focus=triceps]').disabled)
  click(setup+'[data-focus=shoulders]')
  assert($(setup+'[data-focus=chest]').disabled)
  click(setup+'[name=sixRaises]')
  save('#personalSetup')
  assert.equal(all('.testitem').length,0)
  assert.match($('#assessment').textContent,/No baseline tests required/)
  click('#assessment [data-compare]')
  assert.equal(all('#modal .weekPreviewDay').length,3)
  assert.match($('#modal').textContent,/Ring row/)
  click('#close')
  assert(!t.data())
  const restored=run(null,()=>{},{...t.store})
  t.close()
  assert.equal(restored.$('#pull').value,'general')
  assert.equal(restored.all('#assessment .testitem').length,0)
  restored.save('#assessment')
  const s=restored.data()
  assert.equal(s.c.adaptive,true)
  assert.equal(s.c.days,3)
  assert.deepEqual(s.tests[1],{})
  assert.deepEqual(s.c.focus,['arms','shoulders'])
  assert.equal(s.c.raiseSets,6)
  assert(!restored.$('#resumeBaseline'))
  assert(restored.$('#days [data-track="0"]'))
  restored.click('#dock [data-view=progress]')
  assert.doesNotMatch(restored.$('#numbers').textContent,/Add a baseline/)
  restored.click('#dock [data-view=plan]')
  assert(restored.$('[data-review]'))
  restored.click('#dock [data-view=more]')
  assert(!restored.$('#priority'))
  assert(!restored.$('[data-edit]'))
  assert(restored.$('[data-days="2"]').disabled&&restored.$('[data-days="4"]').disabled)
  restored.click('#setup [data-program=classic]')
  assert.equal(restored.$('#push').value,'general')
  assert.equal(restored.$('#pull').value,'general')
  assert.equal(restored.$('#focusSettings [data-focus=arms]').getAttribute('aria-pressed'),'true')
  assert(restored.$('#focusSettings [name=sixRaises]').checked)
  assert(!restored.$('#generate').disabled)
  restored.change('#push','dip')
  assert(!restored.$('#generate').disabled)
  assert.deepEqual(restored.data(),s)
  restored.close()
 }
 // Setup edits stay local until the user applies them.
 {
  const t=run(null),{click,change,save,$,exec}=t
  start(t)
  change(setup+'[name=pull]','one')
  assert(!$(setup+'[data-focus=biceps]'))
  click(setup+'[data-focus=shoulders]')
  assert($(setup+'[data-focus=sideDelts]').disabled)
  assert(!$(setup+'[name=sixRaises]'))
  click(setup+'[data-focus=shoulders]')
  click(setup+'[data-focus=back]')
  assert($(setup+'[data-focus=upperBack]').disabled)
  assert($(setup+'[data-focus=lats]').disabled)
  change(setup+'[name=constraint]','push')
  assert.equal($(setup+'[name=push]').value,'none')
  assert(!$(setup+'[data-focus=chest]'))
  assert(!$(setup+'[data-focus=triceps]'))
  assert(!$(setup+'[data-focus=arms]'))
  click('#close')
  assert(!exec('draft.adaptive'))
  click('#dock [data-view=more]')
  click('#setup [data-program=adaptive]')
  change('#push','none')
  change('#pull','none')
  assert($('#generate').disabled)
  change('#pull','general')
  click('#focusSettings [data-focus=back]')
  assert.equal(exec('draft.focus[0]'),'back')
  assert(!$('#generate').disabled)
  save('#setup')
  assert.match($('#assessment').textContent,/No baseline tests/)
  t.close()
 }
 {
  const t=run(null),{click,change,save,$,all}=t
  start(t)
  change(setup+'[name=p]','2')
  change(setup+'[name=pull]','general')
  assert.equal($(setup+'[name=p]').value,'2')
  click(setup+'[data-pair="0"]')
  save('#personalSetup')
  assert($('#extras [id=block]'))
  assert(!$('#extras #side')&&!$('#extras #arms'))
  save('#extras')
  assert.equal(all('.testitem').length,1)
  click(next)
  change('#assessment [name=max]',5)
  assert.match($('.result').textContent,/Day 1 · 3 × 2/)
  click(next)
  save('#assessment')
  assert.equal(t.data().c.p,2)
  assert.equal(Object.keys(t.data().tests[1]).length,1)
  assert.equal(t.data().c.raiseSets,4)
  assert(!$('#resumeBaseline'))
  assert.match($('#days .liftRow').textContent,/Wall HSPU partials/)
  click('#dock [data-view=plan]')
  assert.match($('.wave').textContent,/3\/2\/2/)
  click('.weeks [data-w="4"]')
  assert.match(all('#weekPreview .weekPreviewDay')[2].textContent,/RetestWall HSPU/)
  t.close()
 }
 console.log('Adaptive setup, restrictions, muscle priorities, 3-day preview, restore and test-free cycles passed')
 const {fixture,logweek,testsFor}=await import('../helpers/training.mjs')
 {
  const c={adaptive:true,push:'wall',pull:'general',p:2,q:1,days:3,focus:['arms','shoulders'],raiseSets:6}
  const incoming=logweek(fixture(c),1)
  const general=fixture({...c,push:'general'})
  const src=JSON.stringify({format:'Setform 1',v:1,active:incoming,saved:[{title:'General',state:general}]})
  const t=run(null)
  t.win.backupRecovery()
  const input=t.$('#backupFile')
  Object.defineProperty(input,'files',{value:[{size:src.length,text:async()=>src}]})
  await input.onchange()
  assert(t.$('#restoreDoc'),t.$('#cloudMsg').textContent)
  assert(!t.data())
  t.click('#restoreDoc')
  for(const [key,value] of Object.entries(c))assert.deepEqual(t.data().c[key],value)
  assert.deepEqual(t.data().logs,JSON.parse(src).active.logs)
  const saved=JSON.parse(t.store.getItem('setform2-saved'))[0].state
  assert(saved.c.adaptive&&saved.c.push==='general'&&saved.c.pull==='general')
  assert.deepEqual(saved.tests[1],{})
  t.close()
 }
 console.log('Fresh-device JSON restore retained logged Adaptive work and a test-free saved plan')
 {
  // A General-only cycle has no tested main lift. Its pressing exercises
  // must still provide a route out of a carried pause.
  const s=fixture({adaptive:true,push:'general',pull:'none',focus:[]})
  s.carryPauses={push:true}
  let today='2026-12-20'
  const t=run(s,undefined,{},win=>{
   const Clock=win.Date
   win.Date=class extends Clock{
    constructor(...args){super(...(args.length?args:[today+'T13:00:00']))}
    static now(){return +new this()}
   }
  })
  const {click,exec,change,save,$,data}=t
  const status=()=>exec("returnStatus(state,'push')")
  const target=i=>exec('plan(state,1)['+i+'].list[0]')
  assert.equal(status().mode,'pause')
  assert(target(0).paused)
  for(let i=0;i<3;i++){
   today='2026-12-'+(20+2*i)
   click('[data-session="'+i+'"]')
   const id='1-'+i+'-0'
   click('#days [data-log="'+id+'"]')
   if(!i){
    assert(!$('#ready').checked&&$('#ready').required)
    click('#ready')
   }else assert(!$('#ready'))
   change('#feedback [name=actual]','1')
   if(i<2)change('#feedback [name=supportUsed]','Bench support')
   click('#allClean')
   save('#feedback')
   assert(data().logs[id],$('#advice')?.textContent)
   if(i<2){
    assert(status().pending)
    assert(target(i+1).untested)
   }else assert.equal(exec('plan(state,2)[0].list[0].modification'),'reduced')
   const date=today
   today='2026-12-'+(21+2*i)
   exec('render()')
   click('[data-ok="'+date+'"]')
   if(i===2)break
   assert.equal(status().mode,'return')
   assert.equal(status().days,i+1)
   assert(target(i+1).returning)
   assert.equal(target(i+1).s,1)
   if(i===1){
    click('#dock [data-view=more]')
    click('#quickRecovery')
    click('[data-release=push] [name=cleared]')
    save('[data-release=push]')
    assert.equal(status().mode,'')
    assert.equal(target(2).modification,'reduced')
    assert.equal(target(2).s,1)
    click('#dock [data-view=train]')
   }
  }
  assert(exec('plan(state,2)[0].list[0].s')>1)
  t.close()
 }
 console.log('General pressing resumed after two assisted days, morning checks and explicit clearance')
 // Each selected skill has exactly one measured baseline. Assistance
 // and controlled returns matter even when the visible rep count fits.
 for(const [push,p,pull,q] of [['planche',2,'lever',2],['hand',3,'chin',3],['ninety',3,'one',2],['dip',3,'pullup',3]]){
  const sim=fixture({adaptive:true,push,p,pull,q,days:3,focus:['arms','shoulders'],personalSetup:true})
  const t=run(null),{exec,click,change,save,$,all}=t
  exec('draft='+JSON.stringify(sim.c)+';controls()')
  assert.equal(all('.testitem').length,2)
  click(next)
  for(const [i,lift] of testsFor(sim.c).entries()){
   const result=sim.tests[1][lift.key],prefix='#assessment [data-index="'+i+'"] '
   if(lift.weighted)change(prefix+'[name=kg]',result.kg)
   if(result.grip)change(prefix+'[name=grip]',result.grip)
   if(/one-arm|90°/.test(lift.name)){
    assert.equal($(prefix+'[name=max]').min,'1')
    assert.equal($(prefix+'[name=max]').max,'3')
   }
   change(prefix+'[name=max]',result.max)
   for(const input of all(prefix+'[data-setup]')){
    const key=input.dataset.setup
    change(prefix+'[data-setup='+key+']',result.setupValues[key])
   }
   assert.match($(prefix+'.result').textContent,/Week 1/,lift.name+' '+$(prefix+'.result').textContent)
   click(next)
  }
  if(push==='ninety'){
   change('#assessment [data-index="0"] [data-setup=assistance]','None')
   save('#assessment')
   assert(!t.data())
   assert.match($('.saveError').textContent,/assistance/)
   change('#assessment [data-index="0"] [data-setup=assistance]','Band')
   click(next)
   click(next)
  }
  save('#assessment')
  assert(t.data(),$('#assessment')?.textContent)
  assert.equal(Object.keys(t.data().tests[1]).length,2)
  t.close()
 }
 console.log('All nine adaptive goal families started through the baseline form')
 {
  const s=logweek(fixture({adaptive:true,push:'wall',pull:'general',p:2,q:1,days:3,focus:[]}),1)
  s.week=2
  const t=run(s),{click,change,save,$}=t
  click('#days [data-log="2-0-0"]')
  assert.match($('#feedback').textContent,/3\/2\/2/)
  change('#feedback [name=actual]','3,1,2')
  click('#allClean')
  save('#feedback')
  assert.match($('#advice').textContent,/below target/)
  change('#feedback [name=actual]','3,2,2')
  save('#feedback')
  assert.deepEqual(t.data().logs['2-0-0'].actual.split(',').map(Number),[3,2,2])
  t.close()
 }
 console.log('Adaptive manual logging checks the target for each set')
}
test().catch(error=>{console.error(error);process.exit(1)})
