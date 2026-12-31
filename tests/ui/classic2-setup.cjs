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
 assert.equal($('#extras #vestMin').value,'0')
 assert.equal($('#extras #vestChange').value,'3')
 assert($('#extras #vestAdjust').checked)
 change('#extras #vestMin',2.5)
 change('#extras #vestChange',2)
 click('#extras #vestAdjust')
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
  if(i===2){
   const test='#assessment [data-index="2"] '
   change(test+'[name=vest]',3)
   assert.match($(test+'.result').textContent,/vest minimum, step and limit/)
   change(test+'[name=vest]',3.5)
   assert.match($(test+'.result').textContent,/Week 1/)
   change(test+'[name=vest]',0)
  }
  click(next)
 }
 save('#assessment')
 const s=t.data()
 assert(s.c.classic2&&!s.c.adaptive&&!s.effortAdjustments)
 assert.deepEqual(s.c.focus,['arms','shoulders'])
 assert.equal(s.c.vestStep,1)
 assert.equal(s.c.vestMin,2.5)
 assert.equal(s.c.vestChange,2)
 assert.equal(s.c.vestAdjust,false)
 for(const w of [4,8,16]){
  const tests=t.exec('testScheduleText(state,'+w+')')
  assert.match(tests,/Day 1 · Wall HSPU partials +\/ +Day 2 · Box HSPU \(volume\) +\/ +Day 3 · Box HSPU \(strength\)/)
 }
 assert.deepEqual(Object.values(s.tests[1]).map(a=>[+a.depth||+a.boxDepth,a.max]),[[12,2],[12,8],[22,5]])
 const primer=t.exec("plan(state,1)[2].list.find(x=>x.primer)")
 assert.equal(primer?.model.next,-14)
 const paired=t.exec("trackItems(state,1,2).filter(c=>c.x.primer||c.x.n==='Box HSPU')")
 assert.equal(paired[0].id,primer.auxId)
 assert.equal(paired[1].x.n,'Box HSPU')
 const day3=all('#days .day')[2].textContent
 assert.match(day3,/Technique primer.*Box HSPU/)
 const script=t.exec("liftScript(state,[1]).script")
 assert.match(script,/Technique primer[\s\S]*Box HSPU/)
 click('#dock [data-view=more]')
 click('#quickGoals')
 assert(!$('#goalSettings [name=effortAdjustments]'))
 assert(!$('#goalSettings [name=vestAdjust]').checked)
 assert.equal($('#goalSettings [name=vestMin]').value,'2.5')
 click('#goalSettings [name=vestAdjust]')
 change('#goalSettings [name=vestChange]',2.5)
 save('#goalSettings')
 assert.equal(t.data().c.vestAdjust,true)
 assert.equal(t.data().c.vestChange,2.5)
 click('#insights')
 assert.match($('#modal').textContent,/Performance model/)
 assert.match($('#modal').textContent,/RIR confidence/)
 assert(!$('#modal [data-fit]'))
 click('#close')
 click('#dock [data-view=plan]')
 assert.match($('#weekPreview').textContent,/Classic 2.0/)
 click('[data-guide]')
 assert.match($('#modal').textContent,/Check the first set/)
 assert.match($('#modal').textContent,/Explore.*Establish.*Consolidate/)
 click('#close')
 click('#boxLoads')
 assert.equal($('#boxForm [name=vestStep]').value,'1')
 assert.equal($('#boxForm [name=vestMin]').value,'2.5')
 assert.equal($('#boxForm [name=vestChange]').value,'2.5')
 assert($('#boxForm [name=vestAdjust]').checked)
 change('#boxForm [name=vestStep]',1.5)
 click('#boxForm [name=vestAdjust]')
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
 assert.equal(t.data().c.vestMin,2.5)
 assert.equal(t.data().c.vestAdjust,false)
 const reopened=run(t.data())
 assert.equal(reopened.exec('state.c.vestChange'),2.5)
 assert.equal(reopened.exec('state.c.vestAdjust'),false)
 reopened.close()
 t.close()
}
console.log('Classic 2.0 wall and box tests, vest steps, automatic estimates and block reviews passed')

// Simulate staged rows to check display and export independently of when
// the athlete earns each stage. The import must still flag an unplanned change.
{
 const t=run('start',s=>Object.assign(s.c,{classic2:true,vestStep:1}))
 t.exec(`
 const beforeTrial=plan
 plan=(s,w,...args)=>{
  const days=beforeTrial(s,w,...args)
  if(w!==1)return days
  const [wall,pull]=days[0].list
  Object.assign(wall,{s:4,r:1,note:'Hands on floor',repsBySet:[1,1,2,2],valuesBySet:[11,11,12,12],
   progression:{state:'Establish',top:2,base:-12,candidate:-11}})
  Object.assign(wall.model,{next:-11,partial:true,rirConfidence:'Low',bias:1.5})
  Object.assign(pull,{s:3,r:3,note:'Overhand',repsBySet:[3,4,4],valuesBySet:[32.5,30,30],
   loadKg:32.5,progression:{state:'Explore',top:1,base:30,candidate:32.5}})
  pull.model.next=32.5
  return days
 }
 render()`)
 const first=t.all('#days .day')[0]
 assert.match(first.textContent,/Establish.*2 × 1 at 11 cm target \+ 2 × 2 at 12 cm target/)
 assert.match(first.textContent,/Explore.*1 × 3 at \+32.5 kg \+ 2 × 4 at \+30 kg/)
 t.click('[data-explain="1-0-0"]')
 assert.match(t.$('#modal').textContent,/RIR confidence · Low.*1.5/)
 t.click('#close')
 t.click('#dock [data-view=plan]')
 assert.match(t.$('#weekPreview').textContent,/2 × 1 at 11 cm target/)
 const {script,manifest}=t.exec('liftScript(state,[1])')
 assert.match(script,/2 x 1 at 11 cm target \+ 2 x 2 at 12 cm target/)
 assert.match(script,/1x3 32.5kg \d+s, 1x4 30kg \d+s, 1x4 30kg/)
 const target=manifest.find(x=>x.id==='1-0-1')
 assert.deepEqual(Array.from(target.valuesBySet),[32.5,30,30])
 const line=script.split('\n').find(line=>line.startsWith(target.label+': '))
 const read=row=>{
  const text='2026-03-04 dayName: "'+target.day+'" week: 1\n'+row
  return t.exec('syncRows('+JSON.stringify([{text}])+','+JSON.stringify([target])+',state)')[0].data
 }
 assert(!read(line).setupChanged)
 assert(read(line.replace('30kg','27.5kg')).setupChanged)
 const hold=t.exec("liftLine({n:'Tuck planche',rest:3,note:'Stable hold',s:3,r:'5s',rir:'–',setNotes:['Advanced tuck','Tuck','Tuck'],repsBySet:[5,8,8]},'')")
 assert.match(hold,/1 x 5s at Advanced tuck \+ 2 x 8s at Tuck/)
 assert.match(hold,/1x1 5s\|180s, 1x1 8s\|180s, 1x1 8s\|180s/)
 t.close()
}
console.log('Classic 2.0 staged targets, confidence, split exports and load matching passed')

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

// An unsupported split must preserve the last recovered full dose. Exercise
// both mode switches with an actual week 9 Explore log in local storage.
async function vestDuringTrial(){
 const {api,fixture,logweek,review}=await import('../helpers/training.mjs')
 let s=fixture({classic2:true,days:3,kg:90,increment:1,push:'wall',p:2,pull:'general',q:1,
  block:12,shallow:12,deep:22,vestMin:2.5,vestStep:1,vestLimit:4,personalSetup:true},
  t=>t.name==='Wall HSPU partials'?2:api.boxDay(t)==='volume'?8:5)
 for(let w=1;w<=9;w++){
  s=logweek(s,w)
  if(w%4===0)s=review(s,w+1,'gain').next
 }
 s.week=10
 const deep=t=>t.exec('plan(state,10)[2].list.find(x=>x.boxDepth===22)')
 for(const field of ['vestAdjust','fixedVest']){
  const t=run(s)
  let restored
  try{
   assert.equal(api.dose(deep(t)),'2 × 4 at +2.5 kg + 1 × 4 at BW')
   t.click('#dock [data-view=plan]')
   t.click('#boxLoads')
   t.click('#boxForm [name='+field+']')
   t.save('#boxForm')
   assert.equal(t.data().c[field],field==='fixedVest')
   restored=run(t.data())
   for(const view of [t,restored]){
    const x=deep(view)
    assert.equal(x.loadKg,0)
    assert(!x.valuesBySet)
    assert.equal(api.dose(x),'4/4/3 reps',field)
   }
  }finally{
   restored?.close()
   t.close()
  }
 }
 console.log('Classic 2.0 Box loads switches preserve the proven deep box dose after reload')
}
vestDuringTrial().catch(e=>{console.error(e);process.exitCode=1})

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
