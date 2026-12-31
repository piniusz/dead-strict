const {run,assert}=require('./dom.cjs')
const setup='#personalSetup '
function begin(t,options){
 t.click('[data-profile-first]')
 assert.equal(t.$(setup+'[data-program=classic]').getAttribute('aria-pressed'),'true')
 for(const [key,value] of Object.entries({kg:90,constraint:'none',...options}))
  t.change(setup+'[name='+key+']',value)
}

// Keep both Classic box tests when the other direction has no baseline.
{
 const t=run(null),{click,change,save,$,all}=t
 begin(t,{push:'wall',pull:'general',p:2})
 assert(!$(setup+'[name=q]'))
 click(setup+'[data-pair="0"]')
 assert($('#classicEquipment').hidden)
 save('#personalSetup')
 assert(!$('#extras #side')&&!$('#extras #arms')&&!$('#extras #rings'))
 assert($('#extras #stationKg')&&!$('#extras #target'))
 assert.match($('#extras').textContent,/Arms \+ Shoulders/)
 change('#extras #shallow',12)
 change('#extras #deep',22)
 save('#extras')
 assert.equal(all('.testitem').length,3)
 assert.match($('#assessment').textContent,/Test only your specific goals/)
 const next='#assessment .line button.primary'
 click(next)
 for(const [i,reps] of [2,8,5].entries()){
  change('#assessment [data-index="'+i+'"] [name=max]',reps)
  click(next)
 }
 save('#assessment')
 const s=t.data()
 assert(!s.c.adaptive)
 assert.deepEqual(s.c.focus,['arms','shoulders'])
 assert.deepEqual(Object.values(s.tests[1]).map(a=>[+a.depth||+a.boxDepth,a.max]),[[12,2],[12,8],[22,5]])
 const names=all('#days .exname').map(el=>el.textContent)
 assert.equal(names.filter(n=>n==='Box HSPU').length,2)
 for(const n of ['Strict pull-up','Ring row','Lateral raise','Reverse fly','Cable pressdown','Hammer curl'])assert(names.includes(n),n)
 click('#dock [data-view=more]')
 click('#quickGoals')
 assert(!$('#goalSettings [name=accessoryVolume]'))
 assert($('#goalSettings [name=effortAdjustments]'))
 change('#goalSettings [name=priority]','pull')
 assert.match($('#orderPreview p').textContent,/Strict pull-up → Wall HSPU partials/)
 change('#goalSettings [name=raiseSets]','6')
 save('#goalSettings')
 assert.equal(t.data().c.raiseSets,6)
 click('#dock [data-view=train]')
 click('#days [data-track="0"]')
 assert.deepEqual(t.draft().cards.slice(0,2).map(c=>[c.x.n,c.id]),[['Strict pull-up','1-0-1'],['Wall HSPU partials','1-0-0']])
 t.close()
}
console.log('Classic wall and two box tests, General pull, priorities and workout order passed')

// No synthetic tests, including after reloading the unfinished setup.
for(const days of [2,3,4]){
 const t=run(null)
 begin(t,{push:'general',pull:'general',days})
 t.click(setup+'[data-focus=shoulders]')
 t.click(setup+'[name=sixRaises]')
 t.click(setup+'[data-program=adaptive]')
 assert.equal(t.$(setup+'[name=days]').value,'3')
 t.click(setup+'[data-program=classic]')
 assert.equal(+t.$(setup+'[name=days]').value,days)
 assert(t.$(setup+'[name=sixRaises]').checked)
 t.save('#personalSetup')
 assert.equal(t.$('#generate').textContent.trim(),'Review plan')
 assert.match(t.$('#assessment').textContent,/No baseline tests required/)
 assert.equal(t.all('.testitem').length,0)
 if(days===4){
  t.click('#assessment [data-compare]')
  assert.equal(t.all('#frequency [name=schedule]').length,3)
  t.click('#close')
 }
 const restored=run(null,()=>{},{...t.store})
 t.close()
 const {click,save,$,all}=restored
 save('#assessment')
 const s=restored.data()
 assert(!s.c.adaptive)
 assert.deepEqual([s.c.days,s.c.push,s.c.pull,s.c.raiseSets,s.c.focus],[days,'general','general',6,['shoulders']])
 assert.deepEqual(s.tests[1],{})
 assert.equal(all('#days .day').length,days)
 assert($('#days [data-track="0"]'))
 click('#dock [data-view=progress]')
 assert.doesNotMatch($('#numbers').textContent,/Add a baseline/)
 click('#dock [data-view=plan]')
 assert.match($('#weekPreview').textContent,/Classic · General push \+ General pull · Shoulders/)
 assert.match($('.wave').textContent,/Strict pull-up/)
 assert($('[data-review]'))
 click('.weeks [data-w="4"]')
 assert.match($('#program .note').textContent,/No max tests/)
 click('#accessoryEdit')
 assert.doesNotMatch($('#slotForm').textContent,/Deloads skip|Days 1 and 3/)
 if(days===4){
  // The new variation belongs to the actual day and the chosen week.
  restored.change('#slotWeek','2')
  restored.change('#slotForm [aria-label*="Side delts · Day 3"]','1')
  save('#slotForm')
  const raises=w=>restored.exec('plan(state,'+w+').map(d=>d.list.find(x=>x.slot==="delts")?.n).filter(Boolean).join(",")')
  assert.equal(raises(1),'Lateral raise,Lateral raise')
  assert.equal(raises(2),'Lateral raise,Cable lateral raise')
  click('.weeks [data-w="1"]')
  click('[data-weight="1"]')
  assert.equal($('#mass [name=mode]').value,'maintain')
  restored.change('#mass [name=mode]','bulk')
  save('#mass')
  for(const start of [5,9,13,17]){
   click('[data-review="'+start+'"]')
   assert.equal(all('#review .testitem').length,0)
   save('#review')
  }
  assert.equal(restored.data().week,1)
  assert.equal(restored.data().adaptiveNutrition.modes[1],'bulk')
  assert.equal(raises(1),'Lateral raise,Cable lateral raise')
 }
 restored.close()
}
console.log('Test-free Classic schedules on 2, 3 and 4 days survive setup changes and reload')

// Progress and settings should name only the muscles trained with push Off.
{
 const t=run(null)
 begin(t,{push:'none',pull:'general'})
 t.click(setup+'[data-pair="0"]')
 t.save('#personalSetup')
 t.save('#assessment')
 t.click('#dock [data-view=progress]')
 assert.match(t.$('#numbers').textContent,/General pull · Biceps · Rear delts/)
 t.click('#dock [data-view=more]')
 t.click('#quickGoals')
 assert.match(t.$('#goalSettings').textContent,/General pull · Biceps · Rear delts/)
 t.close()
}

// A draft edit must never rewrite an existing cycle. Deselecting the
// priorities exposes the same original optional accessories.
{
 const t=run('start'),{click,change,$,exec}=t
 const active=t.data()
 click('#dock [data-view=more]')
 click('#details')
 assert($('#extras #side')&&$('#extras #arms')&&$('#extras #rings'))
 click('#close')
 click('#focusSettings [data-pair="0"]')
 click('#details')
 assert(!$('#extras #arms'))
 click('#close')
 for(const k of ['arms','shoulders'])click('#focusSettings [data-focus='+k+']')
 assert(!exec('classicExtras(draft)'))
 click('#details')
 for(const k of ['arms','side','rings'])assert.equal($('#extras #'+k).checked,!!active.c[k])
 click('#close')
 change('#push','general')
 change('#pull','none')
 assert(!$('#focusSettings [data-focus=biceps]'))
 assert(!$('#focusSettings [data-focus=back]'))
 assert($('#focusSettings [data-focus=triceps]'))
 change('#push','none')
 assert($('#generate').disabled)
 change('#pull','general')
 assert(!$('#focusSettings [data-focus=triceps]'))
 assert(!$('#generate').disabled)
 assert.deepEqual(t.data(),active)
 t.close()
}
console.log('Legacy Classic settings, direction restrictions and draft isolation passed')
