// The Plan browser, baseline draft and fictional explorer have separate
// lifetimes. Only an explicit plan action may change Train.
const studio=(()=>{
 const key='baseline-v2'
 let restored=null,booting=true,editing=false
 const actor=()=>read('cloud',{}).owner||'device'
 const liveBinding=()=>JSON.stringify([actor(),state.planId||'',state.cycleId||''])
 function init(){
  const previous=read(key,null)
  if(previous?.source===liveBinding()&&previous?.draft&&!(previous.draft.push==='none'&&previous.draft.pull==='none'))restored=previous
  if(!state.tests&&!state.legacy&&!hasWork()){
   draft={...draft,p:1,q:1,kg:'',personalSetup:false}
  }
  if(restored)draft=trainingConfig(restored.draft)
  document.addEventListener('click',click)
  document.addEventListener('change',onchange)
  document.addEventListener('input',e=>{
   if(e.target.closest('#assessment'))saveDraft($('#assessment'))
  })
 }
 // The first-run dialog and More edit the same program choices. The dialog
 // uses a local copy until Save setup, so closing it cannot change the draft.
 const pairings={wall:['chest','lats'],dip:['upperBack','biceps'],planche:['lats','sideDelts'],ninety:['upperBack','biceps'],hand:['chest','back'],pullup:['chest','shoulders'],chin:['triceps','sideDelts'],lever:['chest','shoulders'],one:['chest','triceps']}
 function goalChoices(c,side){
  const specific=Object.entries(goalOptions(side)).filter(([,v])=>v.length>1)
  return opt('general','General development',c[side])+'<optgroup label="Specific goal">'+specific.map(([k,v])=>opt(k,v[0],c[side])).join('')+'</optgroup>'+opt('none','Off',c[side])
 }
 const classicSchedule=new WeakMap(),vestSteps=new WeakMap()
 function programPicker(host,c,redraw){
  const selected=c.classic2?'classic2':c.adaptive?'adaptive':'classic'
  host.innerHTML='<fieldset class="trainingStyle"><legend>Programming</legend><div class="programOptions">'+
    [['classic','Classic'],['classic2','Classic 2.0'],['adaptive','Adaptive · 3&nbsp;days']].map(([key,title])=>'<button type="button" data-program="'+key+'" aria-pressed="'+(selected===key)+'">'+title+'</button>').join('')+
    '</div><p class="detail">'+(c.classic2?'Classic 2.0 learns from your logged sets. Check reps in reserve (RIR) on the first set of a new load or depth. ':'')+(c.adaptive?'':'Train 2–4 days a week. ')+'Choose a specific goal for practice and tests, General for strength and size, or Off to skip a direction.</p></fieldset>'
  host.onclick=e=>{
   const key=e.target.closest('[data-program]')?.dataset.program
   if(!key||selected===key)return
   if(key==='classic2'||c.classic2){
    const steps=vestSteps.get(c)||{}
    steps[c.classic2?'classic2':'other']=c.vestStep
    vestSteps.set(c,steps)
    c.vestStep=key==='classic2'?steps.classic2||1:steps.other||defaults.vestStep
   }
   if(c.adaptive)Object.assign(c,classicSchedule.get(c))
   delete c.adaptive
   delete c.classic2
   if(key==='classic2')c.classic2=true
   if(key==='adaptive'){
    classicSchedule.set(c,{days:c.days,priority:c.priority||'balanced'})
    Object.assign(c,{adaptive:true,days:3,priority:'balanced'})
   }
   redraw()
   host.querySelector('[data-program="'+key+'"]')?.focus({preventScroll:true})
  }
 }
 function focusNames(c){return priorityNames(c).join(' + ')}
 function focusPicker(host,c,redraw){
  const push=c.push!=='none',pull=c.pull!=='none'
  host.hidden=!push&&!pull
  if(host.hidden){host.replaceChildren();return}
  const available=Object.keys(priorityLabels).filter(k=>
   (push||!['triceps','chest','sideDelts'].includes(k))&&(pull||!['biceps','back','lats','upperBack'].includes(k))&&
   (c.pull!=='one'||k!=='biceps'&&(push||k!=='arms')))
  const chosen=adaptiveFocus(c).filter(k=>available.includes(k))
  if(usesRangeSlots(c))c.focus=chosen
  const lateral=push&&chosen.some(k=>k==='sideDelts'||k==='shoulders')
  const limited=['hand','planche','ninety'].includes(c.push)||['one','lever'].includes(c.pull)
  const specialized=adaptiveSpecialization(c)
  if(usesRangeSlots(c)){
   if(!lateral||limited||specialized||c.raiseSets!==6)c.raiseSets=4
  }else{
   delete c.focus
   delete c.raiseSets
  }
  const choices=[['arms','shoulders'],pairings[c.push],pairings[c.pull]].filter((pair,i,all)=>
   pair&&pair.every(k=>available.includes(k))&&all.findIndex(v=>String(v)===String(pair))===i)
  const summary=focusNames(c)
  host.innerHTML='<fieldset class="muscleOptions"><legend>Muscle priorities · optional</legend>'+
   '<p class="detail">Choose up to two. '+(!c.adaptive&&!c.classic2&&c.push!=='general'&&c.pull!=='general'?'Tap a priority to replace the standard accessories. Deselect all to restore them. ':'')+
   'Arms includes biceps and triceps. Shoulders includes side and rear delts.'+
   (push&&pull?'':' Off excludes work for that direction.')+
   (c.pull==='one'?' One-arm pulling replaces curls.':'')+'</p>'+
   '<div class="focusGrid">'+available.map(k=>{
    const active=chosen.includes(k),disabled=!active&&(chosen.length>=2||!adaptiveValidFocus([...chosen,k]))
    return '<button type="button" data-focus="'+k+'" aria-pressed="'+active+'" '+(disabled?'disabled':'')+'>'+priorityLabels[k]+'</button>'
   }).join('')+'</div>'+
   (choices.length?'<div class="focusPairs"><small>Suggested pairs</small>'+choices.map((pair,i)=>'<button type="button" data-pair="'+i+'">'+pair.map(k=>priorityLabels[k]).join(' + ')+'</button>').join('')+'</div>':'')+
   '<p class="focusResult" role="status">'+(summary?'Focus · '+summary:usesRangeSlots(c)?'No extra emphasis':'Standard accessories')+'</p>'+
   (specialized?adaptiveRaiseSetting(c):lateral?(limited?'<p class="detail">Four weekly sets of lateral raises leave room for skill practice.</p>':
    '<label class="field"><input type="checkbox" name="sixRaises" '+(c.raiseSets===6?'checked':'')+'>Build from 4 to 6 weekly sets of lateral raises after week 4</label><p class="detail">Choose six only if you already recover well at that volume.</p>'):'')+
   '</fieldset>'
  host.onclick=e=>{
   const button=e.target.closest('[data-focus],[data-pair]')
   if(!button||button.disabled)return
   const {focus,pair}=button.dataset
   c.focus=pair!=null?choices[+pair]:chosen.includes(focus)?chosen.filter(k=>k!==focus):[...chosen,focus]
   redraw()
   host.querySelector(focus?'[data-focus="'+focus+'"]':'[data-pair="'+pair+'"]')?.focus({preventScroll:true})
  }
  host.onchange=e=>{
   if(e.target.name!=='sixRaises')return
   c.raiseSets=e.target.checked?6:4
   redraw()
   host.querySelector('[name=sixRaises]')?.focus({preventScroll:true})
  }
 }
 function setupControls(d){
  const host=$('#prioritySettings')
  if(!host)return
  programPicker($('#programChoice'),d,controls)
  focusPicker($('#focusSettings'),d,controls)
  host.hidden=!!d.adaptive
  host.innerHTML=d.adaptive?'':'<label for="priority">First movement on shared days</label><select id="priority">'+
   [['balanced','Follow the training day'],...(d.push==='none'?[]:[['push',name(d,'push')]]),...(d.pull==='none'?[]:[['pull',name(d,'pull')]])].map(([v,k])=>opt(v,k,d.priority||'balanced')).join('')+
   '</select><p class="detail">Only the order changes. Both goals keep their prescribed sets. Safety holds and retests take priority.</p>'
  $('#setup [data-compare]').textContent=d.adaptive?'Preview three-day schedule':'Compare weekly schedules'
  if(!booting)saveDraft()
 }
 function saveDraft(form,from){
  if(booting)return
  const old=read(key,{})
  const same=old.source===liveBinding()&&JSON.stringify(old.draft)===JSON.stringify(draft)
  const pending=form||$('#assessment')
  const value={source:liveBinding(),draft:{...draft},from:from??+(pending?.dataset.from||0),
   page:+(pending?.dataset.step||(same?old.page:0)||0),editing:editing||!!pending,updated:Date.now()}
  if(pending){
   value.fields=[...pending.querySelectorAll('input,select,textarea')].map(el=>el.type==='checkbox'?el.checked:el.value)
  }else if(same)value.fields=old.fields
  if(!write(key,value))return saveProblem('The unfinished baseline could not be saved. Keep this page open.')
  return true
 }
 function restore(){
  const saved=restored
  if(saved?.editing&&screenName==='train'&&!read(liveKey,null)){
   editing=true
   if(!$('#assessment')||saved.from)assessment(saved.from||0,false)
   const form=$('#assessment')
   if(form){
    const inputs=[...form.querySelectorAll('input,select,textarea')]
    if(saved.fields?.length===inputs.length){
     inputs.forEach((el,i)=>{if(el.type==='checkbox')el.checked=!!saved.fields[i];else el.value=saved.fields[i]})
     form.oninput?.()
    }
    form.resumeStep?.(saved.page)
   }
  }
  booting=false
 }
 function finish(){
  editing=false;restored=null
  $('#resumeBaseline')?.remove()
  try{localStorage.removeItem('setform2-'+key)}catch{}
 }
 function closeAssessment(){
  editing=false
  const old=read(key,null)
  if(old)write(key,{...old,editing:false})
 }
 function profile(next){
  const c={...draft}
  show('Your training setup','<form id="personalSetup"><div id="programFirst"></div>'+
    '<div class="measureGrid">'+['push','pull'].map(side=>'<label>'+side[0].toUpperCase()+side.slice(1)+' goal<select name="'+side+'"></select></label>').join('')+'</div>'+
    '<div class="measureGrid" id="levelsFirst"></div>'+
    '<label id="priorityFirstLabel">Shared days<select name="priority">'+[['balanced','Follow the training day'],['push','Pressing first'],['pull','Pulling first']].map(([v,k])=>opt(v,k,c.priority||'balanced')).join('')+'</select></label>'+
    '<div class="measureGrid"><label>Training days<select name="days">'+[2,3,4].map(v=>opt(v,v,c.days)).join('')+'</select></label><label>Bodyweight (kg)<input type="number" step=".1" min="30" max="250" required name="kg" value="'+esc(c.kg||'')+'"></label></div>'+
    '<label>Current restrictions<select name="constraint" required><option value="">Choose one</option><option value="none">No current restriction</option><option value="push">Avoid pressing for now</option><option value="both">Unsure or avoiding both</option></select></label>'+
    '<div id="focusFirst"></div><fieldset id="classicEquipment"><legend>Available equipment</legend>'+
    [['arms','Cable or dumbbell arm work'],['side','Dumbbell or cable raises'],['rings','Rings or floor push-ups']].map(([k,v])=>'<label class="field"><input type="checkbox" name="'+k+'" '+(c[k]?'checked':'')+'>'+v+'</label>').join('')+'</fieldset>'+
    '<p id="personalError" role="alert"></p><button class="primary wide">Save setup</button></form>')
  const form=$('#personalSetup')
  const fields=form.elements
  function focus(){
   c.days=+fields.days.value
   focusPicker($('#focusFirst'),c,focus)
   $('#classicEquipment').hidden=usesRangeSlots(c)
  }
  fields.days.onchange=focus
  function levels(){
   $('#priorityFirstLabel').hidden=!!c.adaptive||['push','pull'].some(side=>c[side]==='none')
   $('#levelsFirst').innerHTML=['push','pull'].map(side=>{
    const goal=c[side],k=side==='push'?'p':'q'
    return goals[side][goal].length===1?'':'<label>'+side[0].toUpperCase()+side.slice(1)+' level<select name="'+k+'">'+goals[side][goal].slice(1).map((v,i)=>opt(i+1,v,c[k])).join('')+'</select></label>'
   }).join('')
   for(const k of ['p','q'])if(fields[k])fields[k].onchange=()=>{
    c[k]=+fields[k].value
    focus()
   }
   const single=c.push==='none'||c.pull==='none'
   fields.days.querySelector('[value="4"]').disabled=single
   if(single&&+fields.days.value===4)fields.days.value='3'
   focus()
  }
  function redraw(){
   programPicker($('#programFirst'),c,redraw)
   fields.days.disabled=!!c.adaptive
   fields.days.value=String(c.days)
   for(const side of ['push','pull'])fields[side].innerHTML=goalChoices(c,side)
   levels()
  }
  for(const side of ['push','pull'])fields[side].onchange=()=>{
   c[side]=fields[side].value
   c[side==='push'?'p':'q']=1
   if(side==='pull')c.load=0
   levels()
  }
  fields.constraint.onchange=()=>{
   fields.push.disabled=fields.constraint.value==='push'
   if(fields.push.disabled){c.push=fields.push.value='none';levels()}
  }
  redraw()
  form.onsubmit=e=>{
   e.preventDefault()
   const f=new FormData(form),constraint=f.get('constraint')
   const update={...c,push:constraint==='push'?'none':f.get('push'),pull:f.get('pull'),p:+f.get('p')||1,q:+f.get('q')||1,kg:+f.get('kg'),
    priority:$('#priorityFirstLabel').hidden||constraint==='push'?'balanced':f.get('priority'),days:c.adaptive?3:+f.get('days'),arms:f.has('arms'),side:f.has('side'),rings:f.has('rings'),personalSetup:true}
   if(constraint==='both'){$('#personalError').textContent='Hold testing until you have guidance. You can still explore the example or use Form Lab.';return}
   if(update.push==='none'&&update.pull==='none'){$('#personalError').textContent='Choose at least one available goal.';return}
   draft=update
   $('#dialog').close()
   controls();saveDraft($('#assessment'))
   if(next)next()
   if(update.push==='dip'&&update.p===3||['pullup','chin'].includes(update.pull)&&update.q===3||['wall','ninety'].includes(update.push)&&(update.p>1||update.classic2))details()
  }
 }
 function requireSetup(){
  if(!state.tests&&!state.legacy&&!draft.personalSetup){profile();return false}
  return true
 }
 function baseline(form,from){
  form.dataset.from=from
  if(!booting)editing=true
  const generalOnly=classicExtras(draft)&&!form.querySelector('.testitem')
  $('.hero h1').textContent=generalOnly?'Set up your plan':'Find your baseline'
  $('#empty p').textContent=(generalOnly?'Generate your plan':'Complete your baseline')+' to unlock your schedule and training insights.'
  $('#empty [data-view="train"]').textContent=generalOnly?'Review plan':'Go to baseline'
  if(!from&&!state.tests){
   const actions=document.createElement('div')
   actions.id='baselineActions'
   actions.innerHTML='<div class="profileStrip"><button class="btn" type="button" data-profile-first>'+(draft.personalSetup?'Review setup':'Set goals & restrictions')+'</button><button type="button" data-compare class="btn">'+(draft.adaptive?'Preview schedule':'Check schedule')+'</button></div>'+
    '<button type="button" class="demoLink" data-example>Try a sample workout '+ic('next',16)+'</button>'+
    '<button type="button" class="demoLink" data-view="lab">Open Form Lab '+ic('lab',17)+'</button>'
   form.querySelector('.line')?.after(actions)
  }
  saveDraft(form,from)
 }
 function coreMovement(x){return x.key||x.testKey||x.primer||x.adaptiveRole==='general'}
 function order(array,get,c,isTest=()=>false){
  if(c.adaptive)return array.sort((a,b)=>Number(!!isTest(b))-Number(!!isTest(a)))
  const rank=v=>{
   if(isTest(v))return -1
   const x=get(v)
   if(!coreMovement(x))return 3
   return recoveryGroup(x.n)===c.priority?0:1
  }
  if(['push','pull'].includes(c.priority))array.sort((a,b)=>rank(a)-rank(b))
  return c.classic2?orderWallPrimer(array,get,isTest):array
 }
 function priorityPicker(s){
  if(!s.tests||s.c.adaptive||s.c.push==='none'||s.c.pull==='none')return ''
  const open=read(liveKey,null)
  return '<h3>Order on shared days</h3><label>First goal<select name="priority" '+(open?'disabled':'')+'>'+
   [['balanced','Follow the training day'],['push',name(s.c,'push')+' first'],['pull',name(s.c,'pull')+' first']].map(([v,k])=>opt(v,k,s.c.priority||'balanced')).join('')+
   '</select></label><div class="priorityResult brief" id="orderPreview" aria-live="polite"></div>'+
   (open?'<p>Finish your open workout before reordering a session.</p>':'<p class="detail">Only the order changes. Both goals keep their work and rest. Retests stay first. Holds stay in place.</p>')
 }
 function previewPriority(s){
  const form=$('#goalSettings'),host=$('#orderPreview')
  if(!host||!form?.elements.priority)return
  const days=sessionWeek(s,s.week)
  const update=()=>{
   const c={...s.c,priority:form.elements.priority.value}
   host.innerHTML='<b>Week '+s.week+' · Remaining work</b>'+days.map((d,i)=>{
    const main=d.list.filter(x=>coreMovement(x)&&!x.replaced&&!x.optionalOff)
    const open=order(main.filter(x=>trackOpen(s,s.week,i,x,d.list.indexOf(x))),x=>x,c)
    const held=main.filter(x=>x.paused||x.untested).map(x=>x.n)
    const tests=d.benchmarks.filter(b=>!b.reason&&!b.record).map(b=>b.t.name+' retest')
    const names=[...tests,...open.map(x=>x.n)]
    return '<p>'+esc(d.day)+' · '+esc(names.join(' → ')||'No open main work')+(held.length?'<br><span class="caution">Held · '+esc(held.join(', '))+'</span>':'')+'</p>'
   }).join('')
  }
  form.elements.priority.onchange=update
  update()
 }
 function fake(c,source){
  const s={v:1,week:1,c:{...c,kg:+c.kg||75},logs:{},checks:{},tests:{1:{}}}
  if(source){
   Object.assign(s,carryRecovery(source))
   for(const cap of ['stationKg','vestLimit','dipLimit','wallLimit'])if(source.c[cap]!=null&&s.c[cap]>source.c[cap])s.c[cap]=source.c[cap]
  }
  if(!source){
   s.c.stationKg ||= 250
   if(c.push==='dip'){s.c.dipLimit ||= 250;s.c.dipSetup||='Parallel bars'}
  }
  for(const t of testsFor(s.c)){
   const existing=source?.tests&&bench(source,source.week,t)
   if(existing&&!existing.skip){s.tests[1][t.key]={...existing};continue}
   const a={max:t.seconds?10:t.name==='Wall HSPU partials'?5:6,date:localDate()}
   if(t.weighted){a.kg=t.name==='Weighted dip'?(t.setup.startsWith('Lighter')?5:10):15;a.bw=s.c.kg}
   if(isWeightedPull({n:t.name}))a.grip=targetGrip(c)
   if(boxDay(t))a.vest=boxVest(s.c,t)
   if(t.name==='Wall HSPU partials')a.depth=c.block
   s.tests[1][t.key]=a
  }
  return s
 }
 function compare(){
  if(draft.push==='none'&&draft.pull==='none')return toast('Choose at least one goal first.')
  if(draft.adaptive){
   const sample=fake(draft,state.tests?state:null)
   const days=sessionWeek(sample,1,true)
   const focus=focusNames(draft)
   return show('Adaptive · Three days', '<p>'+esc(label(draft))+(focus?' · '+esc(focus):'')+'</p>'+
    '<p class="detail">Week 1 preview. Missing results use examples. Confirm actual targets and equipment limits before training.</p>'+
    days.map(d=>'<section class="weekPreviewDay"><h3>'+esc(d.day)+' · ~'+d.time+' min</h3>'+
     d.list.filter(x=>!x.optionalOff&&!x.replaced).map(x=>'<div class="planLine"><span>'+esc(x.n)+'</span><b>'+esc(x.s?dose(x):x.r)+'</b></div>').join('')+'</section>').join(''))
  }
  const initial=draft.days
  show('Will my plan fit?','<p>Preview the first three loading weeks. These estimates use your matching tests and sample values where results are missing. Allow extra time for setup and travel.</p>'+
   '<form id="frequency"><div class="measureGrid"><label>Time per visit<select name="time">'+[30,45,60,75,90].map(t=>opt(t,t+' min',draft.budgetPreference||state.learning?.sessionMinutes||45)).join('')+'</select></label>'+
   '<label>Available days<select name="available">'+[2,3,4].map(t=>opt(t,t,draft.availableDays||initial)).join('')+'</select></label></div>'+
   '<div id="comparison" aria-live="polite"></div>'+
   '<label class="field"><input type="checkbox" required name="recover">I have room to recover between these visits.</label>'+
   '<p class="detail">This changes your draft schedule. The active cycle, history and restrictions stay intact.</p><button class="primary wide">Use in next plan</button></form>')
  const form=$('#frequency')
  function update(){
   const limit=+form.elements.time.value,available=+form.elements.available.value
   const chosen=+form.elements.schedule?.value||initial
   $('#comparison').innerHTML=[2,3,4].map(days=>{
    const c={...draft,days}
    const unsupported=days===4&&(c.push==='none'||c.pull==='none')
    if(unsupported)return '<div class="frequencyRow"><b>'+days+' visits</b><p>Four days requires a push goal and a pull goal.</p></div>'
    const s=fake(c,state.tests?state:null)
    const sessions=[1,2,3].flatMap(w=>sessionWeek(s,w,true))
    const blocked=sessions.some(d=>d.list.some(x=>x.untested||x.paused))
    const minutes=Math.round(sessions.reduce((n,d)=>n+d.time,0)/3)
    const tooLong=sessions.filter(d=>d.time>limit)
    const fit=tooLong.filter(d=>!timeBudget(d.list,limit).over).length
    return '<label class="frequencyRow"><input type="radio" name="schedule" value="'+days+'" required '+(chosen===days&&days<=available?'checked':'')+(days>available?' disabled':'')+'><span><b>'+days+' visits · ~'+minutes+' min/week</b>'+
     '<span class="timeBand"><i style="width:'+100*(sessions.length-tooLong.length)/sessions.length+'%"></i><i style="width:'+100*fit/sessions.length+'%"></i></span>'+
     '<small>'+tooLong.length+' of '+sessions.length+' long days · '+fit+' fit after trimming extras'+(days>available?' · More visits than available':'')+(blocked?' · Restrictions limit this estimate':'')+'</small></span></label>'
   }).join('')
  }
  update()
  form.elements.time.onchange=form.elements.available.onchange=update
  form.onsubmit=e=>{
   e.preventDefault()
   const choice=+form.elements.schedule?.value
   if(!choice||choice>+form.elements.available.value)return
   draft.days=choice;draft.availableDays=+form.elements.available.value;draft.budgetPreference=+form.elements.time.value
   if(!saveDraft())return
   $('#dialog').close();controls();toast('Draft schedule saved')
  }
 }
 function example(){
  // No call to persist(), write(), sync, notifications or the real tracker.
  const s=fake({...defaults,kg:80,p:2,q:3,days:3,arms:false,rings:false,side:false})
  const cards=trackItems(s,1,0).filter(c=>c.x.key)
  let i=0,steps=[]
  function view(){
   const card=cards[i],done=steps.filter(k=>k===i).length
   const complete=cards.every((c,k)=>steps.filter(index=>index===k).length>=c.rows.length)
   show('Sample workout','<div class="eyebrow">Fictional athlete · Private preview</div><p>Try the set controls. This example disappears when you close it and never enters your training history.</p>'+
    '<div class="sampleChoice">'+cards.map((v,k)=>'<button data-sample-card="'+k+'" class="btn" aria-pressed="'+(k===i)+'">'+esc(v.x.n)+' · '+steps.filter(n=>n===k).length+'/'+v.rows.length+'</button>').join('')+'</div>'+
    '<section class="sampleCard"><small>Week 1 · Day 1</small><h2>'+esc(card.x.n)+'</h2><p>'+esc(dose(card.x))+' · '+esc(card.x.note)+'</p><p>'+esc(card.x.rir)+' reps in reserve · '+card.x.rest+' min rest</p></section>'+
    (complete?'<p class="effortNote">Example complete. The next step would be a later recovery check. This sample creates no reminder.</p>':
    '<button class="primary wide" id="trySample" '+(done>=card.rows.length?'disabled':'')+'>Log sample set '+(done+1)+'</button>')+
    (steps.length?'<button class="btn wide" id="undoSample">Undo last set</button>':'')+
    '<button class="btn wide" id="exitSample">Discard example</button>')
   for(const el of document.querySelectorAll('[data-sample-card]'))el.onclick=()=>{i=+el.dataset.sampleCard;view()}
   if($('#trySample'))$('#trySample').onclick=()=>{
    steps.push(i)
    if(done+1===card.rows.length)i=(i+1)%cards.length
    view()
   }
   if($('#undoSample'))$('#undoSample').onclick=()=>{i=steps.pop();view()}
   $('#exitSample').onclick=()=>$('#dialog').close()
  }
  view()
 }
 function paint(page,active){
  const old=$('#resumeBaseline')
  if(old)old.remove()
  const pending=read(key,null)
  if(page==='train'&&active&&pending?.source===liveBinding()&&(pending?.fields?.length||pending?.draft&&pending.editing&&usesRangeSlots(pending.draft))&&!$('#assessment')){
   $('#trackHome').insertAdjacentHTML('beforeend','<button id="resumeBaseline" class="btn wide" data-continue>Continue unfinished '+(pending.fields?.length?'baseline':'plan')+'</button>')
  }
  if(page==='train'&&active){
   const el=$('#sessionHead')
   if(!el?.children.length)return
   const days=sessionWeek(state,state.week)
   const next=chooseDay(days,state.week)
   if(dayPick?.i!==next)selectSession(days,state.week,next)
  }
  if(page==='progress')installInsights()
  globalThis.deviceTools?.screen(page,active)
 }
 function planView(s,w,days){
  const here=state.week===w,preview=!!s.tests&&blockStart(w)!==activeStart(s)
  const items=days.map((d,i)=>{
   const ordered=order(d.list.map((x,j)=>({x,j})),r=>r.x,s.c)
   const tags=ordered.filter(({x})=>!x.optionalOff&&!x.replaced).map(({x,j})=>{
    const log=s.logs?.[w+'-'+i+'-'+j],button=log?'button':'div'
    return '<'+button+(log?' type="button" data-log="'+w+'-'+i+'-'+j+'"':'')+' class="planLine"><span>'+esc(x.n)+(log?' · '+esc(verdict(log,s,w+'-'+i+'-'+j)):'')+'<small>'+esc([stageLabel(x),x.note].filter(Boolean).join(' · '))+'</small></span><b>'+esc(x.s?dose(x):x.r)+'</b></'+button+'>'
   }).join('')
   const tests=d.benchmarks?.map(b=>{
    if(!here||preview)return benchmarkCard(b,w,true)
    const open=!b.reason&&!b.record&&!s.imported?.[b.id]
    const date=s.visits?.[b.id]?.date
    return benchmarkCard(b,w,false)+(open?'<button class="btn wide" type="button" data-plan-test="'+b.id+'">'+(date?'Visit · '+esc(date)+' · Change or carry':'Choose a fresh day or carry')+'</button>':'')
   }).join('')
   return '<details class="weekPreviewDay"><summary>'+esc(d.day)+' · '+esc(d.title)+'<span>~'+d.time+' min</span></summary>'+tests+tags+'</details>'
  }).join('')
  const priorities=usesRangeSlots(s.c)
  const focus=priorities?focusNames(s.c):''
  return '<div class="viewing"><b>'+(here?'Current week':preview?w>state.week?'Forecast':'History':'Browsing')+' · Week '+w+'</b>'+
   (priorities?'<p>'+(s.c.classic2?'Classic 2.0':s.c.adaptive?'Adaptive':'Classic')+' · '+esc(label(s.c))+(focus?' · '+esc(focus):'')+'</p>':'')+
   '<p>'+(here?'Train opens here.':'Train stays on week '+state.week+'.')+(preview&&w>state.week?' Assumes clean work. Review each block to unlock targets.':'')+'</p></div>'+items
 }
 function session(days,w,i){
  const d=days[i],s=state,key=w+'-'+i,draft=read(liveKey,null)
  const budget=budgetAvailable(s,w,i,d)&&!dayHasWork(s,key)&&!(draft?.w===w&&draft.i===i)
  const remaining=order(d.list.filter((x,j)=>trackOpen(s,w,i,x,j)),x=>x,s.c)
  const first=s.c.adaptive?remaining[0]:remaining.find(coreMovement)||remaining[0]
  const priority=!s.c.adaptive&&s.c.priority
  const pause=priority&&priority!=='balanced'&&d.list.find(x=>recoveryGroup(x.n)===priority&&(x.paused||x.untested))
  const open=remaining.length>0&&dayHasWork(s,key)
  const actual=typeof workoutUI!=='undefined'&&remaining.length?workoutUI.durationText(s,w,i,trackItems(s,w,i)):''
  const main=remaining.filter(x=>x.key||!s.c.adaptive&&coreMovement(x)).map(x=>x.n)
  const decision=movements(s,w).find(t=>t.key===first?.testKey)
  const gap=decision&&interruptionReview(s,decision,localDate())
  return (open?'<p class="effortNote"><b>Remaining today</b> · '+esc((main.length?main:remaining.map(x=>x.n)).join(', '))+'</p>':'')+
   (pause?'<p class="caution">'+esc(pause.n)+' is held. The other goal stays scheduled.</p>':'')+
   (gap?'<button class="btn wide gapCheck" data-gap="'+esc(decision.key)+'">'+gap.elapsed+' days since this lift · '+esc(gap.action)+'</button>':'')+
   (budget?'<div class="timeChoice"><div class="line"><b>Time today</b><small>'+esc(actual)+'</small></div><div class="timeButtons">'+
     [30,45,60,0].map(t=>'<button data-time-choice="'+t+'" data-slot="'+key+'" aria-pressed="'+((d.budget?.limit||0)===t)+'">'+(t?t+' min':'Full plan')+'</button>').join('')+'</div></div>':
    (actual?'<p class="detail">'+esc(actual)+'</p>':''))+
   (decision?'<button class="criteria" data-evidence="'+esc(decision.key)+'">What counts for progression? '+ic('next',16)+'</button>':'')
 }
 function weekly(s,w){
  const rows=Object.entries(s.logs||{}).filter(([id])=>parseInt(id)===w).sort((a,b)=>String(b[1].workoutDate).localeCompare(String(a[1].workoutDate)))
  if(!rows.length)return '<p class="detail">Your weekly note appears after your first saved exercise.</p>'
  const best=rows.find(([id,a])=>verdict(a,s,id)==='Progress'&&a.actual?.trim())||rows.find(([,a])=>a.joints||a.stopReason==='Pain')
  const blocker=rows.find(([id,a])=>verdict(a,s,id)==='Pause')||rows.find(([,a])=>!a.joints)||rows.find(([id,a])=>verdict(a,s,id)!=='Progress')
  const link=([id,a],label,detail)=>'<button type="button" class="noteLink" data-edit-log="'+esc(id)+'"><span><small>'+label+' · '+esc(a.workoutDate||'W'+w)+'</small><b>'+esc(a.snapshot?.n||'Recorded work')+'</b><span>'+esc(detail)+'</span></span>'+ic('next',17)+'</button>'
  const action=blocker||best
  return '<section class="weeklyCard"><h3>This week · W'+w+'</h3>'+
   (best?link(best,'Useful action',best[1].stopReason==='Pain'?'Stopped and reported symptoms':verdict(best[1],s,best[0])==='Progress'?'Completed and recovered':'Completed the recovery check'):'')+
   (blocker?link(blocker,'Needs attention',verdictLabel(blocker[1],s,blocker[0])):'')+
   (action?link(action,'Next action',!action[1].joints?'Check recovery on a later day':blocker?verdict(blocker[1],s,blocker[0])==='Pause'?'Open Recovery before related work':'Confirm this record and review the next target':'Compare the setup on the next visit'):'')+'</section>'
 }
 function progress(s,w){
  if(!s.tests)return ''
  const pending=Object.keys(s.logs||{}).filter(k=>!s.logs[k].joints)
  const groups=['push','pull'].filter(g=>returnStatus(s,g).mode)
  const rows=movements(s,w).map(t=>({t,e:reviewEvidence(s,t,activeStart(s)+4)}))
  const focus=rows.find(({e})=>e.failed||e.slow)||rows.find(({e})=>e.proof?.issueId)||rows.find(({e})=>e.good)||rows[0]
  const headline=groups.length?'Review recovery first':pending.length?'Check recovery':focus?.e.good?'Ready for block review':focus?.e.failed?'Start easier':'Keep the current target'
  const reason=groups.length?'Related '+groups.join(' and ')+' work is paused. Review before returning.':pending.length?pending.length+' exercise checks outstanding. Confirm on a later day.':
   focus?focus.t.name+' · '+focus.e.msg:usesRangeSlots(s.c)?'Build reps in each range. After two recovered sessions at the top, increase difficulty one step.':'Add a baseline to see targets for this cycle.'
  return '<section class="decisionCard"><div class="eyebrow">Next decision</div><h2>'+esc(headline)+'</h2><p>'+esc(reason)+'</p>'+
   (groups.length?'<button class="btn" data-open-recovery>Open Recovery</button>':pending.length?'<button class="btn" data-view="train">Go to Train</button>':
    focus?'<button class="btn" data-evidence="'+esc(focus.t.key)+'">See the evidence</button>':'')+'</section>'+
   weekly(s,w)+(rows.length?'<h3>Progression by lift</h3>':'')+'<section class="proofList">'+rows.map(({t,e})=>
    '<button class="noteLink" data-evidence="'+esc(t.key)+'"><span><b>'+esc(t.name)+(t.name==='Box HSPU'?' · '+(boxRole(t)==='strength'?'Deep':'Shallow'):t.name==='Weighted dip'?' · '+esc(t.setup):'')+'</b><small>'+
    (e.proof?e.proof.recovered+' comparable and recovered · '+e.proof.span+' days':e.clean+' clean')+'</small></span>'+ic('next',17)+'</button>').join('')+'</section>'
 }
 function evidence(t){
  const s=state,end=activeStart(s)+4,e=reviewEvidence(s,t,end)
  const {slots,gap,proof:p}=effortReplay(s,t,end,localDate())
  const rows=p.rows.slice().reverse()
  const msg=e.pause?'Pause':e.failed?'Reduce':e.good?'Evidence ready':'Hold the increase'
  const counts=[['Completed',p.completed],['Matched setup and dose',p.comparable],['Matched and recovered',p.recovered],['Distinct matched dates',p.distinct],['Span in days',p.span]]
  show(t.name,'<div class="decisionCard"><div class="eyebrow">Block review · W'+(end-4)+'–'+(end-1)+'</div><h2>'+msg+'</h2><p>'+esc(e.msg)+'</p></div>'+
   (t.name==='Box HSPU'?'<p>'+esc(boxDescription(s,t,bench(s,s.week,t)))+'. Box progress cannot verify a wall position.</p>':'')+
   '<div class="proofCounts">'+counts.map(([k,n])=>'<p><span>'+k+'</span><b>'+n+'</b></p>').join('')+'</div>'+
   '<p>Log the actual sets and check recovery. Flag any setup changes or shorter rests. Two full weeks at least seven days apart count. A change to the most recent setup needs review.</p>'+
   '<h3>Training records</h3>'+(rows.map(r=>'<button class="noteLink" data-edit-log="'+esc(r.id)+'"><span><small>'+esc(r.a.workoutDate||'Date missing')+' · W'+r.n+' · Day '+(parseInt(r.tr)+1)+'</small><b>'+esc(r.a.actual||'No reps')+'</b><span>'+esc(r.issue||'Matched and recovered')+'</span></span>'+ic('next',16)+'</button>').join('')||'<p>No training records for this block.</p>')+
   skillDigest(t,rows)+
   '<details class="brief"><summary>Replay · Effort and timing</summary><p>For review only. These observations never write targets.</p>'+
   slots.map(q=>'<p><b>Day '+(+q.tr.split('-')[0]+1)+'</b> · '+esc(q.hint)+'</p>').join('')+
   (gap?'<button class="btn" data-gap="'+esc(t.key)+'">'+esc(gap.action)+'</button>':'')+'</details>')
 }
 function skillDigest(t,rows){
  const kind=movementKind(t.name)
  const a=rows.find(r=>r.a.sets?.length)?.a
  if(!a)return ''
  const z=a.sets[0]?.setup||{},set=a.sets
  const head='<h3>Last measured session</h3>'
  const total=k=>set.reduce((n,r)=>n+Number(r.setup?.[k]||0),0)
  const clean=rows.filter(r=>!r.issue&&r.a.sets?.[0]&&compatibleSetup(t.name,r.a.sets[0].setup||{},z)).flatMap(r=>r.a.sets.map(y=>y.reps))
  let text=''
  if(kind==='balance'&&total('attempts'))text=total('entries')+' stable entries / '+total('attempts')+' attempts · '+total('exits')+' controlled exits · best '+Math.max(...set.map(r=>+r.setup?.best||0))+' s.'
  if(kind==='unilateral'&&set.every(r=>specified(r.setup?.left)&&specified(r.setup?.right)))text=total('left')+' left · '+total('right')+' right · '+set.reduce((n,r)=>n+Math.min(+r.setup.left,+r.setup.right),0)+' reps on the weaker side across sets. Keep assistance fixed.'
  if(['planche','lever'].includes(kind))text=clean.length?'Clean time at this leverage · '+Math.min(...clean)+'–'+Math.max(...clean)+' s over '+clean.length+' sets. '+(z.legs==='Full'?'Track consistency at full leverage.':'Review harder leverage separately.'):'Record the same assistance and line before comparing clean time.'
  if(kind==='transition')text=set.filter(r=>['lower','transition','press'].every(k=>r.setup?.[k]==='Clean')).length+' of '+set.length+' sets confirmed in all three phases.'
  if(kind==='dip'||kind==='pull')text=specified(set[0].systemKg)?'Total system load · '+set[0].systemKg+' kg. Compare the same grip and implement.':'Record bodyweight on the training date to compare total load.'
  return head+(text?'<p>'+esc(text)+'</p>':'')+measureUI.setSummary(a)
 }
 function gapSurvey(t){
  const g=interruptionReview(state,t,localDate())
  if(!g)return
  show('Review a break','<form id="gapReview"><p>'+esc(t.name)+' · '+g.elapsed+' days since '+esc(g.latest)+'. This is a review prompt. It does not change your targets.</p>'+
   '<label>What happened during the break?<select required name="answer"><option value="">Choose one</option>'+
   [['trained','Trained elsewhere'],['off','Time off'],['restricted','Symptoms or restrictions']].map(([k,v])=>opt(k,v,g.reason)).join('')+'</select></label>'+
   '<p id="gapAdvice" class="tip" aria-live="polite"></p><button class="primary wide">Save review</button></form>')
  const form=$('#gapReview')
  const update=()=>$('#gapAdvice').textContent=({trained:'Review your recent sets and setup. Enter a matching test before you increase.',off:'Choose a lighter day and repeat a comfortable dose before testing.',restricted:'Avoid the provoking movement. Review Recovery and seek guidance before loading.'})[form.elements.answer.value]||'Choose the best description.'
  form.onchange=update;update()
  form.onsubmit=e=>{
   e.preventDefault()
   const gapChecks={...state.gapChecks,[t.key]:{since:g.latest,answer:form.elements.answer.value,date:localDate()}}
   if(!persist({...state,gapChecks}))return
   $('#dialog').close();render()
  }
 }
 function installInsights(){
  const stats=$('#stats')
  if(!stats||stats.querySelector('#deeper'))return
  const fold=document.createElement('details')
  fold.id='deeper';fold.className='brief deeper'
  fold.innerHTML='<summary>Full analysis and learning</summary><p>Explore the training review, shadow estimates and relationships.</p>'
  stats.append(fold)
  for(const id of ['insights','shadowReview','relationships'])if($('#'+id))fold.append($('#'+id))
 }
 function onchange(e){
  if(e.target.id==='priority'){draft.priority=e.target.value;saveDraft()}
 }
 function click(e){
  const button=e.target.closest('button')
  if(!button)return
  const k=button.dataset
  if(k.profileFirst!=null)return profile()
  if(k.example!=null)return example()
  if(k.compare!=null)return compare()
  if(k.openRecovery!=null)return recoveryDialog()
  if(k.continue!=null){
   restored=read(key,null)
   if(restored?.source===liveBinding()){booting=true;draft=trainingConfig(restored.draft);restored.editing=true;restore()}
   return
  }
  if(k.timeChoice!=null){
   const el=$('#program [data-budget="'+k.slot+'"]')
   if(el){el.value=k.timeChoice;el.dispatchEvent(new Event('change',{bubbles:true}))}
   $('#sessionHead [data-time-choice="'+k.timeChoice+'"]')?.focus({preventScroll:true})
  }
  if(k.planTest){
   const b=sessionWeek(state,state.week).flatMap(d=>d.benchmarks).find(o=>o.id===k.planTest)
   if(b&&!b.record&&!b.reason&&!state.imported?.[b.id])return planTestVisit(b)
  }
  if(k.editLog&&state.logs[k.editLog])return feedback(k.editLog)
  if(k.gap||k.evidence){
   const t=movements(state,state.week).find(v=>v.key===(k.gap||k.evidence))
   if(t)return k.gap?gapSurvey(t):evidence(t)
  }
 }
 return {init,priorityPicker,previewPriority,setupControls,goalChoices,focusNames,saveDraft,restore,finish,profile,closeAssessment,requireSetup,baseline,session,planView,progress,order,paint,compare,example}
})()
