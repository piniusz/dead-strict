const {run,assert}=require('./dom.cjs')
const setup='#personalSetup '
function begin(t,settings){
 t.click('[data-profile-first]')
 assert.equal(t.$(setup+'[data-program=classic]').getAttribute('aria-pressed'),'true')
 t.click(setup+'[data-program=classic2]')
 for(const [key,value] of Object.entries({kg:90,constraint:'none',...settings}))
  t.change(setup+'[name='+key+']',value)
}

// Wall, both box deficits, General pulling, two priority groups and vest settings.
{
 const t=run(null),{click,change,save,$,all}=t
 begin(t,{push:'wall',pull:'general',p:2,days:3})
 click(setup+'[data-pair="0"]')
 assert($('#classicEquipment').hidden)
 save('#personalSetup')
 assert(!$('#extras #side')&&!$('#extras #arms')&&!$('#extras #rings'))
 assert.equal($('#extras #vestStep').value,'1')
 change('#extras #vestLimit',20)
 change('#extras #shallow',12)
 change('#extras #deep',22)
 save('#extras')
 assert.match($('#assessment').textContent,/Classic 2.0/)
 assert.equal(all('.testitem').length,3)
 const next='#assessment .line button.primary'
 click(next)
 for(const [i,reps] of [2,8,5].entries()){
  change('#assessment [data-index="'+i+'"] [name=max]',reps)
  click(next)
 }
 save('#assessment')
 const s=t.data()
 assert(s.c.classic2&&!s.c.adaptive&&!s.effortAdjustments)
 assert.deepEqual(s.c.focus,['arms','shoulders'])
 assert.equal(s.c.vestStep,1)
 assert.deepEqual(Object.values(s.tests[1]).map(a=>[+a.depth||+a.boxDepth,a.max]),[[12,2],[12,8],[22,5]])
 click('#dock [data-view=more]')
 click('#quickGoals')
 assert(!$('#goalSettings [name=effortAdjustments]'))
 click('#close')
 click('#insights')
 assert.match($('#modal').textContent,/Performance model/)
 assert(!$('#modal [data-fit]'))
 click('#close')
 click('#dock [data-view=plan]')
 assert.match($('#weekPreview').textContent,/Classic 2.0/)
 click('[data-guide]')
 assert.match($('#modal').textContent,/Check the first set/)
 click('#close')
 click('#boxLoads')
 assert.equal($('#boxForm [name=vestStep]').value,'1')
 change('#boxForm [name=vestStep]',1.5)
 save('#boxForm')
 assert.equal(t.data().c.vestStep,1.5)
 for(const start of [5,9,13,17]){
  if(start===13||start===17){
   click('.weeks [data-w="'+(start===13?12:15)+'"]')
   assert.match($('#program .note').textContent,start===13?/without a retest/:/Taper/)
  }
  click('[data-review="'+start+'"]')
  assert.equal(all('#review .testitem').length,3)
  assert(!$('#review [name=change]')&&!$('#review [name=focus]'))
  assert($('#review .reviewTarget'))
  assert.equal(all('#review [name=vest][readonly]').length,2)
  save('#review')
  assert.equal(t.data().week,start===17?1:start)
 }
 assert(t.data().classic2Carry)
 assert.equal(t.data().c.vestStep,1.5)
 t.close()
}
console.log('Classic 2.0 wall and box tests, vest steps, automatic estimates and block reviews passed')

// Both General directions survive a draft reload and changes of programming.
for(const days of [2,4]){
 const t=run(null)
 begin(t,{push:'general',pull:'general',days})
 t.click(setup+'[data-program=adaptive]')
 assert.equal(t.$(setup+'[name=days]').value,'3')
 t.click(setup+'[data-program=classic2]')
 assert.equal(+t.$(setup+'[name=days]').value,days)
 t.save('#personalSetup')
 assert.match(t.$('#assessment').textContent,/No baseline tests required/)
 const restored=run(null,()=>{},{...t.store})
 t.close()
 const {click,save,change,$,all,data}=restored
 save('#assessment')
 assert(data().c.classic2&&!data().c.adaptive)
 assert.deepEqual(data().tests[1],{})
 assert.equal(all('#days .day').length,days)
 click('#dock [data-view=plan]')
 click('[data-weight="1"]')
 change('#mass [name=mode]','bulk')
 save('#mass')
 assert.equal(data().adaptiveNutrition.modes[1],'bulk')
 click('#dock [data-view=more]')
 assert.equal($('#setup [data-program=classic2]').getAttribute('aria-pressed'),'true')
 click('#setup [data-program=classic]')
 assert(!restored.exec('draft.classic2'))
 click('#setup [data-program=classic2]')
 assert.equal(restored.exec('draft.vestStep'),1)
 assert(data().c.classic2)
 restored.close()
}
console.log('Classic 2.0 General schedules, draft recovery, mode switching and phase passed')

// A weak retest should expose the cost of accepting it before the cycle is archived.
async function closing(){
 const {fixture,logweek,review,dates}=await import('../helpers/training.mjs')
 let s=fixture({classic2:true,push:'general',pull:'chin',q:3,days:3,focus:[],personalSetup:true})
 for(let w=1;w<=16;w++){
  s=logweek(s,w)
  if(w%4===0&&w<16)s=review(s,w+1).next
 }
 s.week=16
 const t=run(s),{click,save,change,$,all}=t
 click('[data-review="17"]')
 const item='#review .testitem:has([name=kg]) '
 assert.equal(all(item+'.closingLoad').length,2)
 assert(!$(item+'.loadDrop'))
 click(item+'.reviewToggle')
 change(item+'[name=mode]','test')
 change(item+'[name=date]',dates(16,1))
 change(item+'[name=max]',2)
 click(item+'[name=confirmed]')
 assert.match($(item+'.closingLoads').textContent,/Keep current test/)
 assert.equal(all(item+'.loadDrop').length,2)
 const preview=all(item+'.closingLoad span').map(el=>el.textContent.split(' → ')[1])
 save('#review')
 assert.equal(t.data().week,1,$('#reviewError')?.textContent)
 assert(t.data().classic2Carry.weighted)
 const weights=t.exec('plan(state,1).flatMap(d=>d.list).filter(x=>x.n==="Weighted chin-up").map(x=>x.loadKg)')
 assert.deepEqual(Array.from(weights,kg=>'+'+kg+' kg').sort(),preview.sort())
 t.close()
 console.log('Classic 2.0 closing review shows weighted drops and matches the saved targets')
}
closing().catch(e=>{console.error(e);process.exitCode=1})

// Both dip days have their own measured baseline and share the verified
// station. Exercise the profile and details flow with optional marks blank.
{
 const t=run(null),{click,save,change,$,all}=t
 begin(t,{push:'dip',pull:'general',p:3,days:3})
 save('#personalSetup')
 change('#extras #increment',1)
 change('#extras #dipSetup','Parallel bars 50 cm')
 change('#extras #dipLimit',160)
 save('#extras')
 const next='#assessment .line button.primary'
 assert.equal(all('#assessment .testitem').length,2)
 click(next)
 for(const [i,kg] of [25,15].entries()){
  const card='#assessment [data-index="'+i+'"] '
  change(card+'[name=kg]',kg)
  change(card+'[name=max]',i?8:6)
  click(next)
 }
 save('#assessment')
 assert(t.data()?.c?.classic2,$('#assessment')?.textContent)
 const dips=t.exec('plan(state,1).flatMap(d=>d.list).filter(x=>x.n==="Weighted dip")')
 assert.equal(dips.length,2)
 assert(dips.every(x=>x.s&&x.calibration.kind==='dip'&&x.calibration.step===1))
 assert(dips[1].loadKg<dips[0].loadKg)
 t.close()
 console.log('Classic 2.0 weighted dip setup saves both roles with optional fields blank')
}
