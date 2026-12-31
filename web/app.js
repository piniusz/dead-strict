const $=s=>document.querySelector(s),paths={
add:'M12 5v14M5 12h14',settings:'M4 5h16M4 12h16M4 19h16 M9 2v6 M16 9v6 M8 16v6', tune:'M3 7h3m5 0h10M3 17h10m5 0h3 M11 7a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0m7 10a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0',next:'m9 6 6 6-6 6',bolt:'M14 2 4 14h7l-1 8 10-12h-7z',bookmark:'M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5z',print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',down:'m6 9 6 6 6-6',check:'m4 12 5 5 11-11',close:'m5 5 14 14m0-14L5 19',edit:'M15 5l4 4M4 20l5-1L21 7l-4-4L5 15z',tip:'M9 18c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zM10 21h4',push:'M3 9v6m3-9v12m12-12v12m3-9v6M6 12h12',pull:'M2 5h20M6 5v8m12-8v8M6 13a3.5 3.5 0 1 0 .1 0M18 13a3.5 3.5 0 1 0 .1 0',clock:'M12 3a9 9 0 1 0 .1 0M12 7v5l3 2'}
const ic=(k,size=19)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('i').forEach(e=>e.innerHTML=ic(e.dataset.icon))
// A device preference, independent of the training state and backups.
function setupAppearance(){
 const select=$('#appearance'),key='dead-strict-appearance'
 const system=window.matchMedia?.('(prefers-color-scheme: dark)')
 try{const saved=localStorage.getItem(key);if(['light','dark'].includes(saved))select.value=saved}catch{}
 function apply(){
  const dark=select.value==='system'?system?.matches:select.value==='dark'
  document.documentElement.dataset.theme=dark?'dark':'light'
  $('meta[name="theme-color"]').content=dark?'#0e1516':'#146b4e'
 }
 select.onchange=()=>{
  apply()
  try{if(select.value==='system')localStorage.removeItem(key);else localStorage.setItem(key,select.value)}catch{}
 }
 system?.addEventListener?.('change',apply)
 apply()
}
setupAppearance()
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let timer
function toast(t){clearTimeout(timer);$('#toast').textContent=t;timer=setTimeout(()=>$('#toast').textContent='',2900)}
function read(k,d){try{return JSON.parse(localStorage.getItem('setform2-'+k))??d}catch{return d}}
function localStamp(time){
 const d=new Date(time)
 return Number.isFinite(+d)?new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16).replace('T',' '):'—'
}
function localDate(){
 const now=new Date()
 return new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
function write(k,v){
 try{
  if(k==='active')v=normalizeState(v)
  if(k==='saved')v=normalizeSaved(v)
  const value=JSON.stringify(v),key='setform2-'+k
  if(localStorage.getItem(key)===value)return true
  if(['active','saved'].includes(k)&&window.blockOldTab?.())return false
  localStorage.setItem(key,value)
  if(localStorage.getItem(key)!==value)throw Error('Write not confirmed')
 }catch{toast('Storage unavailable. Keep this page open and retry.');return false}
 if(['active','saved'].includes(k)){
  try{window.planChanged?.()}catch{toast('Storage full · Export JSON')}
 }
 return true
}
function normalizeState(s){
 if(!s)return s
 const plan={...s,checks:s.checks??{},week:s.week??1,v:s.v??1}
 if(s.tests&&typeof sessionStore!=='undefined')plan.evidenceVersion=2
 if(typeof plan.week==='string'&&/^\d+$/.test(plan.week))plan.week=Number(plan.week)
 if(!plan.logs&&!Object.values(plan.checks).some(Boolean))plan.logs={}
 return normalizeTraining(plan)
}
function normalizeSaved(list){
 return list.map(item=>({...item,state:normalizeState(item?.state)}))
}
let state=read('active',null)
state=normalizeState(state)??{v:1,c:{...defaults},week:1,checks:{},logs:{}}
let draft={...state.c},saved=read('saved',[]),openDays=[0]
function persist(next=state){
 if(typeof demoMode!=='undefined'&&demoMode)return false
 let plan=normalizeState(next)
 if(typeof sessionStore!=='undefined'){
  const active=read('active',null)
  if(active&&!sessionStore.samePlan(active,state))return saveProblem('Another plan revision is open. Reload before editing.')
  plan=sessionStore.prepare(plan,state)
 }
 if(!write('active',plan))return saveProblem('Could not save. Your previous plan is unchanged. Check available storage and retry.')
 state=plan
 return true
}
function saveProblem(message){
 toast(message)
 const host=typeof document.querySelector==='function'&&document.querySelector('#dialog[open] #modal, #program form')
 if(host){
  let box=host.querySelector('.saveError')
  if(!box){box=document.createElement('p');box.className='saveError caution';box.setAttribute('role','alert');host.append(box)}
  box.textContent=message
 }
 return false
}
const name=(c,t)=>goals[t][c[t]][0],stage=(c,t)=>goals[t][c[t]][t==='push'?c.p:c.q]||''
const label=c=>['push','pull'].filter(t=>c[t]!=='none').map(t=>name(c,t)).join(' + ')
const opt=(k,v,current)=>'<option value="'+esc(k)+'" '+(current==k?'selected':'')+'>'+esc(v)+'</option>'
function controls(){
 let d=draft,only=d.push==='none'||d.pull==='none'
 const testing=!!$('#assessment')||!!$('#review')
 if(d.adaptive||only&&d.days===4)d.days=3
 const choices=t=>typeof studio!=='undefined'?studio.goalChoices(d,t):Object.entries(goals[t]).map(([k,v])=>opt(k,v[0],d[t])).join('')
 $('#goals').innerHTML=['push','pull'].map((t,i)=>'<div class="group"><label class="field" for="'+t+'">'+ic(t)+' '+(i?'Pull':'Push')+' goal</label><select id="'+t+'">'+choices(t)+'</select>'+(!stage(d,t)?'':'<button type="button" class="stage" data-edit="'+t+'">'+stage(d,t)+ic('edit',15)+'</button>')+'</div>').join('')
 $('#freq').innerHTML=[2,3,4].map(n=>'<button type="button" aria-pressed="'+(d.days===n)+'" class="'+(d.days===n?'on':'')+'" data-days="'+n+'" '+(n===4&&only||d.adaptive&&n!==3?'disabled':'')+'>'+n+'</button>').join('')
 $('#error').textContent=d.push==='none'&&d.pull==='none'?'Select at least one goal.':''
 $('#generate').disabled=!!$('#error').textContent
 $('#generate').innerHTML=ic('bolt')+(usesRangeSlots(d)&&!testsFor(d).length?'Review plan':'Baseline tests')
 if(typeof studio!=='undefined')studio.setupControls(d)
 if(testing&& !$('#generate').disabled)assessment(0,false)
 else if(testing){$('#program').innerHTML='';paintScreen()}
}
$('#goals').onchange=e=>{let t=e.target.id;draft[t]=e.target.value;draft[t==='pull'?'q':'p']=1;if(t==='pull')draft.load=0;controls()}
$('#freq').onclick=e=>{if(e.target.dataset.days){draft.days=+e.target.dataset.days;controls()}}
function show(title,html){
 $('#dialog').setAttribute('aria-labelledby','dialogHeading')
 $('#modal').innerHTML='<div class="line"><h2 id="dialogHeading" tabindex="-1">'+esc(title)+'</h2><button class="square" id="close" aria-label="Close">'+ic('close')+'</button></div>'+html
 $('#close').onclick=()=>$('#dialog').close()
 if(!$('#dialog').open)$('#dialog').showModal()
 $('#dialog').scrollTop=0
 $('#dialogHeading')?.focus?.({preventScroll:true})
}
function details(profile=false){
 const d=draft,select=(t,k)=>!stage(d,t)?'':'<div class="group"><label for="'+k+'">'+name(d,t)+' level</label><select id="'+k+'">'+goals[t][d[t]].slice(1).map((v,i)=>opt(i+1,v,d[k])).join('')+'</select></div>'
 const num=(k,t,min=0,max=100,step=.5)=>'<div class="group"><label for="'+k+'">'+t+'</label><input required type="number" step="'+step+'" min="'+min+'" max="'+max+'" id="'+k+'" value="'+(d[k]??(k==='increment'?2.5:0))+'"></div>'
 const check=(k,t)=>'<label class="field"><input type="checkbox" id="'+k+'" '+(d[k]?'checked':'')+'>'+t+'</label>'
 let wall=['wall','ninety'].includes(d.push),loaded=['pullup','chin'].includes(d.pull)
 const station=loaded||d.pull==='general'
 const activeStation=state.tests&&station&&d.pull===state.c.pull
 const extras=usesRangeSlots(d)?'<h3>Muscle priorities</h3><p>'+esc(studio.focusNames(d)||'No extra emphasis')+' · Edit in Plan settings.</p>':
  '<h3>Accessories</h3>'+check('side','Side delts')+check('arms','Direct arm work')+(d.push!=='none'?check('rings','Chest push-up slot'):'')
 show(profile?'Training profile':'Training details','<form id="extras"><p>Draft for your next plan. Lower equipment limits also apply to open workouts now. Use Goal settings to raise an active limit.</p>'+select('push','p')+select('pull','q')+extras+
  '<div class="group"><h3>Measurements</h3>'+num('kg','Bodyweight (kg)',30,250,.1)+
  (loaded?num('target','Target added weight (% of bodyweight)',1,200,1):'')+
  (loaded||(d.adaptive||d.classic2)&&d.push==='dip'?num('increment','Smallest load increment (kg)',.25,10,.25):'')+
  (station?num('stationKg','Verified combined station limit (kg) · 0 if unknown',0,600,.25):'')+
  (d.push==='dip'?num('dipLimit','Dip station · Combined limit (kg)',0,600,.25)+'<label>Dip setup<textarea rows="1" class="expandField" id="dipSetup" maxlength="80" placeholder="Bar type and spacing">'+esc(d.dipSetup||'')+'</textarea></label>':'')+
  (wall?num('block','Wall head target (cm)')+num('shallow','Volume box deficit (cm)')+
   (d.adaptive?'':num('deep','Strength box deficit (cm)')+num('volumeVest','Volume test vest (kg)',0,40,.25)+num('vest','Strength test vest (kg)',0,40,.25)+num('vestLimit','Vest limit (kg)',0,40,.25)+(d.classic2?classic2VestFields(d):'')+check('fixedVest','Fixed vest · Only use tested vest loads')):'')+
  '</div><p>Use secure equipment and a rated station for pull-ups and dips.</p><button class="primary wide">Apply settings</button></form>')
 if(activeStation)$('#stationKg').closest('.group').insertAdjacentHTML('beforeend',
  '<p class="detail">Active station limit · '+(state.c.stationKg?esc(state.c.stationKg)+' kg':'Unverified')+'. A lower limit also applies to open workouts. For a higher active limit, use More → Goal settings.</p>')
 $('#extras').onsubmit=e=>{e.preventDefault();if(wall&&!d.adaptive&&+$('#deep').value<+$('#shallow').value){$('#deep').setCustomValidity('Use a depth at least as large as the volume deficit.');$('#deep').reportValidity();$('#deep').oninput=$('#shallow').oninput=()=>$('#deep').setCustomValidity('');return}
 const limits={}
 for(const k of ['stationKg','dipLimit','vestLimit']){
  const input=$('#'+k)
  if(input&&state.tests&&(k==='stationKg'?activeStation:state.c.push===d.push)&&+input.value<state.c[k])limits[k]=+input.value
 }
 if('vestLimit' in limits)limits.vestCapSet=true
 const lower=!!Object.keys(limits).length
 if(lower&&!persist({...state,c:{...state.c,...limits}})){
  const input=$('#'+Object.keys(limits)[0])
  input.setCustomValidity('Could not save this limit. Check storage before training.')
  input.reportValidity()
  input.oninput=()=>input.setCustomValidity('')
  return
 }
 for(let el of e.target.querySelectorAll('input,select,textarea'))d[el.id]=el.type==='checkbox'?el.checked:['text','textarea'].includes(el.type)?el.value.trim():+el.value
 $('#dialog').close();controls()
 if(lower)render()
 toast(lower?'Updated the active equipment limit. Other changes apply to your next baseline.':usesRangeSlots(d)?'Settings applied. Review your plan.':'Settings applied. Review your baseline tests.')}
}
$('#profile').onclick=()=>details(true);$('#details').onclick=()=>details();$('#goals').onclick=e=>{if(e.target.closest('[data-edit]'))details()}
function sessionCue(d,print){
 const tips=d.tips.join(' ')
 if(!tips)return ''
 if(print)return '<div class="tip">'+esc(tips)+'</div>'
 // Only move known technique/progression copy. New warnings always stay visible.
 const more=[],visible=[]
 for(const line of tips.split(/(?<=\.) /)){
  if(/^(Confirm 4|Confirm three sets|Lower under control|Press fast|Start stacked|Press up and back|Keep hips level|Push tall|Keep heels light|Keep your feet in the same spot|Reach 3 ×)/.test(line))more.push(line)
  else visible.push(line)
 }
 return '<div class="tip">'+ic('tip')+'<div>'+esc(visible.join(' '))+
  (more.length?'<details class="cue"><summary>Technique & progression</summary>'+esc(more.join(' '))+'</details>':'')+'</div></div>'
}
function sessionBasis(x,print){
 if(!x.basis)return ''
 if(!print&&x.n==='Box HSPU'&&x.id&&x.steps&&x.s&&/^(Intensification · Tested load · )?(Volume|Strength) · .*kg\/rep/.test(x.basis))return ''
 const text='<span class="detail">'+(x.projected?'Planned · ':'')+esc(x.basis)+'</span>'
 return !print&&!x.projected&&/^(Test · |Log reps per set, weight and RIR to progress\.$)/.test(x.basis)?
  '<details class="cue"><summary>'+(x.slot?'Progression':'Baseline')+'</summary>'+text+'</details>':text
}
function stepUpButton(x,w,i){
 const offer=x.stepUp
 if(!offer)return ''
 const draft=read(liveKey,null)
 if(draft?.w===w&&draft.i===i)return ''
 return '<button class="log" data-step-up="'+x.id+'">'+(offer.accepted?'Step-up confirmed · Undo':'Extra reserve · Review step-up')+'</button>'
}
function reviewStepUp(id){
 const [w,i,j]=id.split('-').map(Number)
 const x=plan(state,w)[i]?.list[j],offer=x?.stepUp
 if(!offer)return render()
 const action=(choice,label)=>'<button class="btn wide" data-choice="'+choice+'">'+esc(label)+'</button>'
 show(x.n+' · Optional step-up','<p>Week '+w+' · Day '+(i+1)+' only. Last-set RIR versus target in the last two sessions was '+esc(offer.evidence.join(' and '))+'.</p>'+
  '<p>Planned · '+esc(offer.base)+(offer.kg?' at +'+offer.kg+' kg':'')+'</p>'+
  (offer.accepted?action('undo','Undo and restore planned dose'):
   (offer.load?action('load','Confirm +'+offer.load+' kg · same reps'):'')+
   action('rep','Confirm '+x.s+' × '+offer.reps+' · one more rep per set')+
   action('keep','Keep planned dose')))
 $('#modal').querySelectorAll('[data-choice]').forEach(button=>button.onclick=()=>{
  const draft=read(liveKey,null)
  const next=draft?.w===w&&draft.i===i?null:chooseStepUp(state,id,offer.key,button.dataset.choice)
  if(next&&!persist(next))return
  $('#dialog').close()
  render()
  if(!next)toast('Workout changed. Review the current plan.')
 })
}
// Display the plan's own labels. Never derive a weight from a test or a model estimate.
function rowTarget(x){
 const labels=[],detail=[]
 for(const part of (x.note||'').split(' · ')){
  if(x.s&&/^(?:[\d.]+ cm (?:head target|deficit)|Floor level|\+[\d.]+ kg(?: vest| added)?|No vest|Bodyweight|Assist ~[\d.]+ kg|No added load|Set weight)$/.test(part))labels.push(part)
  else if(part)detail.push(part)
 }
 if(x.s&&!x.valuesBySet&&x.loadKg>0&&!labels.length)labels.push('+'+x.loadKg+' kg')
 return {labels,detail:detail.join(' · ')}
}
function dayHTML(d,i,w,print=false){
 const ordered=d.list.concat(d.practice||[]).map((x,j)=>({x,j}))
 if(typeof studio!=='undefined')studio.order(ordered,v=>v.x,state.c)
 const rows=ordered.map(({x,j})=>{
  if(x.replaced||x.optionalOff)return ''
  const id=[w,i,j].join('-'),done=!!state.checks[id],entry=state.logs?.[id]
  const reps=x.s&&(x.valuesBySet||x.setNotes||!String(x.r).includes('/'))?dose(x):x.r,rest=x.rest?x.rest+' min':'–'
  const stage=stageLabel(x)
  const name=esc(x.n)+(stage?' <span class="doseStage">'+esc(stage)+'</span>':'')
  const setup=x.n==='Box HSPU'&&x.boxSetup?'<span class="detail">'+esc(x.boxSetup)+'</span>':''
  // Keep the longer final-set instruction beside the prescription, clear
  // of the narrow Rest column on phones and in the printed table.
  const effort=x.adaptive&&x.s&&isolationFinishRir(x)?'<span class="detail">'+esc(prescribedRirText(x))+'</span>':''
  if(print)return '<div class="row"><div><b class="exname">'+name+'</b><span class="detail">'+esc(x.note)+'</span>'+setup+effort+sessionBasis(x,true)+'</div><div class="dose">'+esc(reps)+'</div><div>'+esc(effort?x.rir+'→'+x.finalRir:x.rir)+'</div><div>'+rest+'</div></div>'
  const locked=j>=d.list.length||previewing(state,w)||x.untested||state.readiness?.[w+'-'+i]==='rest'
  const canLog=!locked&&!!(x.id||x.auxId||entry)
  const explainable=state.tests&&(x.id||x.primer)&&(x.steps||x.classic2)&&x.s
  const status=entry?verdictLabel(entry,state,id)+' · Edit log':x.paused?'Review pause':state.imported?.[id]?'Review synced sets':
   x.status?x.status+' · Log '+(x.primer?'primer':x.auxId?'accessory':'exercise'):''
  const label=canLog?(entry?'Edit log for ':x.paused?'Review pause for ':state.imported?.[id]?'Review synced sets for ':'Log '):(done?'Untick ':'Complete ')
  const circle=locked||x.paused&&!canLog?'':'<button class="tick" aria-label="'+label+esc(x.n)+'" '+
   (canLog?'data-log':'aria-pressed="'+done+'" data-tick')+'="'+id+'"><span class="mark">'+(done?ic('check',16):canLog?ic('add',15):'')+'</span></button>'
  const target=rowTarget(x)
  const detail=target.detail
  const actions=(explainable?'<button class="explain" data-explain="'+id+'">Why this target?'+ic('next',14)+'</button>':'')+
   (locked?'':stepUpButton(x,w,i))+
   (canLog&&status?'<button class="log" data-log="'+id+'">'+esc(status)+'</button>':'')+
   (canLog&&done&&!entry?'<button class="untick" data-untick="'+id+'">Untick</button>':'')
  return '<div class="row liftRow'+(done?' done':'')+'">'+circle+
   '<div class="liftBody"><b class="exname">'+name+'</b>'+
   '<div class="prescription"><span class="dose">'+esc(reps)+'</span>'+target.labels.map(v=>'<span class="loadTarget">'+esc(v)+'</span>').join('')+'</div>'+
   effort+(detail?'<span class="detail">'+esc(detail)+'</span>':'')+setup+(x.adjustment||x.checkSetup?'<span class="effortNote">'+esc(x.adjustment?.reason||x.checkSetup)+'</span>':explainable?'':sessionBasis(x,false))+
   (actions?'<div class="liftActions">'+actions+'</div>':'')+'</div>'+
   '<div class="setInfo">'+(effort?'':'<span><small>RIR</small>'+esc(x.rir)+'</span>')+'<span><small>Rest</small>'+esc(rest)+'</span></div></div>'
 }).join('')
 return '<details class="day" '+(openDays.includes(i)||print?'open':'')+'><summary><div class="date">'+d.day.toUpperCase()+'</div><div><h3>'+d.title+'</h3><div class="meta">'+(d.count??d.list.length)+' '+((d.count??d.list.length)===1?'exercise':'exercises')+'<b></b>'+ic('clock',14)+' ~'+sessionDuration(d)+' min</div></div>'+ic('down')+'</summary>'+(!print&&state.tests&&!previewing(state,w)?trackButton(d,w,i)+readinessBar(w,i,d):'')+(d.budget?'<p role="status" class="budgetNote '+(d.budget.over?'caution':'effortNote')+'">'+esc(budgetNote(d))+'</p>':'')+(d.benchmarks||[]).map(b=>benchmarkCard(b,w,print)).join('')+(print&&rows?'<div class="row heading"><div>Exercise</div><div>Sets × reps</div><div>RIR</div><div>Rest</div></div>':'')+rows+sessionCue(d,print)+'</details>'
}
function render(){
 renderTrackHome()
 if(!state.tests&&!hasWork()&&!state.legacy){assessment(0,false);return}
 let {c,week:w}=state
 if(typeof screenName!=='undefined'&&screenName==='plan'&&browseWeek)w=browseWeek
 let block=state.logs?phase(w):0, weeks=[1,2,3,4].map(n=>n+4*block)
 let days=sessionWeek(state,w),title=c.classic2?(w===15?'Taper':classic2Recovery(state,w)?'Recovery':w===12?'Recovery check':'Classic 2.0'):c.adaptive?(w===12?'Recovery review':w===15?'Taper':recovery(w)?'Review':'Adaptive'):['','Foundation','Build','Progress','Deload'][(w-1)%4+1],tgt=['pullup','chin'].includes(c.pull)?'<p><b>Pull target</b> &nbsp; +'+Number((bodyAt(state,w)*c.target/100).toFixed(2))+' kg at '+bodyAt(state,w)+' kg bodyweight ('+c.target+'%). Use a station rated for weighted pulls. This is a long-term target.</p>':''
 $('#program').innerHTML='<section data-page="plan"><div class="line"><h2>Your plan</h2><div class="actions"><button id="save" class="btn" aria-label="Save plan">'+ic('bookmark')+'Save<span class="saveword">plan</span></button><button id="print" class="square" title="Print or save PDF" aria-label="Print or save PDF">'+ic('print')+'</button></div></div><div class="meta">'+(state.logs?'16 weeks':'4 weeks')+'<b></b>'+c.days+' days per week<b></b>'+title+'</div><div class="syncbar">'+(state.tests&&accessoryRows(state,w).length?'<button id="accessoryEdit" class="btn">Accessory slots</button>':'')+(state.tests&&movements(state).some(boxDay)?'<button class="btn" id="boxLoads">Box loads</button>':'')+'</div>'+pendingSync()+(state.tests?roadmap(w):phasePanel(block))+'<div class="weeks">'+weeks.map(n=>'<button data-w="'+n+'" class="'+(w===n?'on':'')+'" aria-pressed="'+(w===n)+'">Week '+n+'</button>').join('')+'</div><div id="weekPreview"></div><button class="wide primary" data-use-week="'+w+'">'+(w===state.week?'Train this week':blockStart(w)===activeStart(state)?'Make week '+w+' active':'Return to current training')+'</button><div class="note">'+(state.logs?weekNote(w):'Original four-week plan.')+'</div>'+waveTable(weeks,w)+(state.tests&&(usesRangeSlots(c)||movements(state).length)?nextAction(w):testBar(w))+'</section><section data-page="train"><div id="sessionHead"></div>'+pathPanel(state,w,days)+'<div id="days">'+days.map((d,i)=>dayHTML(d,i,w)).join('')+'</div><details class="card help"><summary>Progression & recovery '+ic('down')+'</summary><p><b>'+label(c)+'</b></p>'+tgt+'<p>Warm up for five minutes and do two easy practice sets. RIR means clean reps left in reserve. Slashes separate reps for each set. For holds, stop with several seconds left.</p><p>'+progressionHelp(c)+(['wall','ninety'].includes(c.push)?' Never add vest weight and wall depth in the same week.':'')+'</p><p>Use stable equipment and a safe exit for inversions. Stop if anything hurts. If symptoms worsen the next morning, reduce the load and consult your clinician if they persist.</p>'+'</details></section><div class="printonly"></div>'
 const tools=$('#program .syncbar'),launch=$('#program [data-use-week]')
 if(typeof studio!=='undefined'&&screenName==='plan')$('#weekPreview').innerHTML=studio.planView(state,w,days)
 launch.after(tools);tools.hidden=!tools.childElementCount
 const focus=$('#program .focus')
 if(focus)tools.after(focus)
 const advice=$('#program .nextStep')
 if(advice&&advice.querySelector('.eyebrow')?.textContent==='Your next step'&&!advice.querySelector('.caution')){
  $('#program [data-page="plan"] .note').before(advice)
 }
 if(typeof screenName==='undefined'||screenName!=='plan')selectSession(days,w,chooseDay(days,w))
 paintScreen()
 if($('#accessoryEdit'))$('#accessoryEdit').onclick=editAccessories
 $('#save').onclick=savePlan;if($('#boxLoads'))$('#boxLoads').onclick=boxDialog
 $('#print').onclick=()=>{$('.printonly').innerHTML=weeks.map(n=>'<section class="printweek"><h3>Week '+n+' · '+label(c)+'</h3><p>'+(previewing(state,n)?'Projected block · Review before training. ':'')+(c.classic2?weekNote(n):recovery(n)?testScheduleText(state,n):'Progress only if recovered. RIR = reps left in reserve.')+'</p>'+sessionWeek(state,n).map((d,i)=>dayHTML(d,i,n,true)).join('')+'</section>').join('');window.print()}
}
function progressionHelp(c){
 if(c.classic2)return 'Log each set at the displayed difficulty. Enter how many clean reps you had left on the first set (RIR). Explore tries one harder set. Establish adds more sets there. Consolidate repeats the full dose at that difficulty. Small weight increases can apply to all sets at once. Stop if form slips. Confirm recovery the next morning. Retest specific goals in weeks 4, 8 and 16. Week 12 is lighter only if performance declines.'
 if(c.adaptive)return 'Log your actual sets and confirm recovery on a later day. Repeat a target when the setup changes or control slips. Progress within each range before increasing difficulty. Weeks 4, 8 and 16 are lighter. Review recovery in week 12.'
 if(classicExtras(c)){
  const specific=adaptiveSpecific(c.push)||adaptiveSpecific(c.pull)
  return (specific?'Specific goals follow Classic targets. Retest only those goals in weeks 4, 8 and 16. ':'No max tests are needed. ')+
   'For General and muscle work, log your sets and check recovery. Reach the top of the range twice with clean reps and the prescribed reserve before increasing difficulty. Every fourth week is lighter.'
 }
 return state.logs?'Mainente-inspired progression. Forecasts assume clean sessions. Live targets hold when prior work is missing. Follow an increase only after confirming both. A new block starts from the latest test. Slow reps repeat, missed reps or lost form reduce work, and worse symptoms pause that movement. Stop any other exercise that provokes symptoms. Every fourth week is lighter. Weeks 13–15 adapt to the previous block for each lift. Reassess in week 16.':'Weekly targets are optional.'
}
$('#program').addEventListener('click',e=>{
 const el=e.target.closest('button');if(!el)return
 if(el.dataset.session!=null)return selectSession(sessionWeek(state,state.week),state.week,+el.dataset.session)
 if(el.dataset.track!=null)return startTrack(state.week,+el.dataset.track)
 if(el.dataset.path)return ({pullTest:pullTestDialog,recovery:recoveryDialog,goals:goalSettings,single:singleDialog,box:boxDialog})[el.dataset.path]()
 if(el.dataset.pending){
 const id=el.dataset.pending
 openDays=[0,1,2,3]
 return id.split('-').length===2?logTest(id):feedback(id)
 }
 if(el.dataset.discard){const next=structuredClone(state);delete next.imported[el.dataset.discard];if(persist(next))render();return}
 if(el.dataset.bench)return logTest(el.dataset.bench)
 if(el.dataset.guide)return guide()
 if(el.dataset.map)return mapView()
 if(el.dataset.weight)return weigh(+el.dataset.weight)
 if(el.dataset.history)return testHistory()
 if(el.dataset.stepUp)return reviewStepUp(el.dataset.stepUp)
 if(el.dataset.review)return reviewBlock(+el.dataset.review)
 if(el.dataset.explain)return explain(el.dataset.explain)
 if(el.dataset.assess!==undefined)return assessment(+el.dataset.assess)
 if(el.dataset.log)return feedback(el.dataset.log)
 if(el.dataset.untick){
  const id=el.dataset.untick
  if(!state.logs?.[id]&&state.checks[id]){const checks={...state.checks};delete checks[id];if(persist({...state,checks}))render()}
  return
 }
 if(el.dataset.w)return openWeek(+el.dataset.w)
 if(el.dataset.useWeek){
  const w=+el.dataset.useWeek
  if(w!==state.week&&(!state.tests||blockStart(w)===activeStart(state))){
   if(read(liveKey,null))return toast('Finish or discard the current draft first.')
   if(!persist({...state,week:w}))return
   dayPick=null;openDays=[0]
  }
  browseWeek=null;navigateTo('train')
 }
 if(el.dataset.tick){const id=el.dataset.tick,on=!state.checks[id];if(!persist({...state,checks:{...state.checks,[id]:on}}))return;el.setAttribute('aria-pressed',String(on));el.setAttribute('aria-label',(on?'Untick ':'Complete ')+el.closest('.row').querySelector('.exname').textContent);el.querySelector('.mark').innerHTML=on?ic('check',16):'';el.closest('.row').classList.toggle('done',on)}
})
function go(){dayPick=null;browseWeek=null;openDays=[0];controls();render();navigateTo('train')}
$('#setup').onsubmit=e=>{e.preventDefault();if(draft.push==='none'&&draft.pull==='none')return
 assessment()}
function archiveCurrent(source=state){
 if(!hasWork()&&!state.tests)return true
 const next=[{title:'Archive · '+label(state.c)+' · '+localDate(),state:JSON.parse(JSON.stringify(source))},...saved]
 if(!write('saved',next)){toast('Unable to archive. Current plan kept.');return false}
 saved=next;return true
}
function savePlan(){
 show('Save plan','<form id="saving"><p>Save a copy of the displayed program, feedback and checkmarks.</p><label for="nickname">Plan name</label><input maxlength="80" id="nickname" required value="'+esc(label(state.c))+'"><button class="primary wide">Save plan</button></form>')
 $('#saving').onsubmit=e=>{e.preventDefault();const next=[{title:$('#nickname').value.trim()||label(state.c),state:JSON.parse(JSON.stringify(state))},...saved];if(!write('saved',next))return;saved=next;toast('Plan saved');$('#dialog').close()}
}
function library(){
 show('Saved plans','<p>'+(saved.length?'Open a saved copy to replace the active plan.':'No saved plans yet. Use Save plan on your program to keep a copy.')+'</p>'+saved.map((s,i)=>'<div class="saveditem"><h3>'+esc(s?.title||'Saved plan')+'</h3>'+(s?.state?.c?'<p>'+label(s.state.c)+' · '+s.state.c.days+' days/week</p><div class="actions"><button class="btn" data-open="'+i+'">Open plan</button>':'<p>Invalid saved['+i+'] · Export JSON before deleting.</p><div class="actions">')+'<button class="btn" data-del="'+i+'">Delete</button></div></div>').join(''))
 document.querySelectorAll('[data-open]').forEach(x=>x.onclick=()=>{
  let copy=normalizeState(structuredClone(saved[x.dataset.open].state))
  if(!copy.tests)copy.legacy=true
  if(typeof sessionStore!=='undefined'){
   copy=sessionStore.protect(state,copy)
   copy.planId=sessionStore.uid()
   copy.cycleId=sessionStore.uid()
  }
  if(!commitBlock({next:copy,archive:state},true))return
  draft={...state.c};$('#dialog').close();go()
 })
 document.querySelectorAll('[data-del]').forEach(x=>x.onclick=()=>{if(x.textContent==='Delete'){x.textContent='Confirm delete';return}const next=saved.filter((_,i)=>i!==+x.dataset.del);if(!write('saved',next))return;saved=next;library()})
}
$('#saved').onclick=library;
function phasePanel(b){
 if(!state.logs)return ''
 return '<div class="cycle"><button aria-label="Previous block" data-w="'+(b*4-3)+'" '+(!b?'disabled':'')+'>'+ic('next')+'</button><div>Block '+(b+1)+' · '+phaseNames[b]+'</div><button aria-label="Next block" data-w="'+(b*4+5)+'" '+(b===3?'disabled':'')+'>'+ic('next')+'</button></div>'
}
function weekNote(w){
 if(state.c.classic2){
  if(w===12)return classic2Recovery(state,w)?'Recovery week · Recent performance has declined. Use the lighter targets. No retest.':'Recovery check · Continue the usual work and review the block without a retest.'
  if(w===15)return 'Taper · Keep familiar exercises and leave extra reserve before the final review.'
  if(classic2Recovery(state,w))return movements(state,w).length?testScheduleText(state,w):'Lighter week · Check your rep ranges and recovery. No max tests.'
  return 'Check the first set at a new load or depth. Record clean reps and reps in reserve (RIR). For skills, prioritize control.'
 }
 if(classicExtras(state.c)&&!movements(state,w).length)return recovery(w)?
  'Lighter week. Review your rep ranges and recovery. No max tests.':
  'Build reps with the same setup. Log your sets and confirm recovery to adjust your next visit.'
 return (recovery(w)?testScheduleText(state,w):w>=13?'Each lift follows its own week 12 review. Hold repeats the starting target until clean sessions are logged. This preview updates after the week 12 review.':'Planned targets assume clean reps and normal recovery. Log each session to adjust the next one.')
}
function feedback(id){
 const [w,i,j]=id.split('-').map(Number),day=plan(state,w)[i],x=day.list[j],old=state.logs[id]||state.imported?.[id]||{}
 if(old.stopReason==='Pain'&&!old.actual?.trim())return symptomReport(id,old)
 if(old.split&&id.includes('-part-'))return show('Split workout','<p>'+esc(old.snapshot.n)+' · '+esc(old.workoutDate)+'</p><p>Recorded · '+esc(old.actual)+'</p>'+symptomDetails(old)+'<p>Complete recovery from Train. Split work stays in your history without progression credit.</p>')
 const ask=(k,label,options)=>'<fieldset class="ask"><legend>'+label+'</legend>'+options.map(([v,t])=>'<label><input type="radio" name="'+k+'" value="'+v+'" required '+((old[k]??'')===v?'checked':'')+'><span>'+t+'</span></label>').join('')+'</fieldset>'
 const yn=[['yes','Yes'],['no','No']]
 const pulling=recoveryGroup(x.n)==='pull'
 if(pulling&&x.paused&&!old.snapshot)return recoveryDialog()
 const resume=!pulling&&(x.paused||old.resumed)
 const base=old.snapshot?.originalTarget||x.originalTarget
 show(x.n,'<form id="feedback"><p>Week '+w+' · '+day.day+' · '+(resume?'Return with one easy assisted set only if cleared.':esc(dose(x))+' · '+esc(x.note))+'</p>'+
 (x.adaptive&&x.s&&!resume&&isolationFinishRir(x)?'<p class="detail">'+esc(prescribedRirText(x))+'</p>':'')+
 (resume?'<label class="field"><input type="checkbox" required checked id="ready">Comfortable and cleared to resume</label>':'')+
 (base?'<p>Optional step-up · Review uses '+esc(dose(base))+(base.kg?' at +'+esc(base.kg)+' kg':'')+'. Log the reps you completed.</p>':'')+
 (x.adjustment||x.checkSetup?'<p class="effortNote">'+esc(x.adjustment?.reason||x.checkSetup)+'</p>':'')+
 '<label>Actual '+(String(x.r).endsWith('s')?'seconds':'reps')+' per set '+(x.minSets?'· required for completion':x.modification==='peak'?'· required to progress':'· optional')+'<input type="text" name="actual" pattern="[0-9, ]+" placeholder="e.g. 4, 4, 3" maxlength="80" value="'+esc(old.actual||'')+'"></label><label>Rep speed compared with last time<select name="speed">'+['New setup','Faster','Similar','Slower'].map(v=>opt(v,v,old.speed)).join('')+'</select></label>'+
 extraFields(old,x,id)+(typeof measureUI!=='undefined'?measureUI.manualFields(old,x,!!state.imported?.[id])+measureUI.setSummary(old):'')+(typeof symptomDetails==='function'?symptomDetails(old):'')+
 (x.s>1||old.stopReason==='Pain'?'<label>Reason for stopping<select name="stopReason">'+
  [['','Choose a reason if needed'],['Unknown','Unsure'],...(x.minSets?[['Planned','Planned stop at '+x.minSets+' sets']]:[]),['Time','Time'],['Interrupted','Interrupted'],['Equipment','Equipment unavailable'],['Pain','Stopped for pain'],['Fatigue','Fatigue'],['Failed','Failed']].map(([k,v])=>opt(k,v,old.stopReason)).join('')+
  '</select></label>'+(x.minSets?'<p class="detail">For a planned stop, log each set as prescribed and record at least 2 RIR on the last set. Choose Yes for completion.</p>':'<p class="detail">Time and interruptions hold the target. Leave skipped sets blank.</p>'):'')+
 (x.model&&((state.effortAdjustments===true&&effortLift(state,x))||x.adjustment||old.shortRest)?'<label class="field"><input type="checkbox" name="shortRest" '+(old.shortRest?'checked':'')+'>Rest cut short</label>':'')+
 '<button type="button" class="btn wide" id="allClean">All clean · Target met, good form, no slowing</button>'+
 ask('complete','Completed the target sets and reps?',yn)+ask('form','Kept the intended form and range?',yn)+ask('slow','Significant slowing or loss of control?',yn)+ask('joints','How were your joints the next morning?',[['','Pending'],['ok','No worse'],['worse','Worse']])+
 '<label for="actual">Training notes (optional)</label><textarea rows="1" class="expandField" id="actual" maxlength="180" placeholder="Reps, depth, load or hold time">'+esc(old.notes||'')+'</textarea><div id="advice" class="tip" aria-live="polite"></div><button class="primary wide">Save feedback</button>'+(state.logs[id]?'<button type="button" class="wide" id="clearLog">Remove entry</button>':'')+'<details class="path"><summary>Progression targets</summary><p>'+(x.adaptive?esc(dose(x)):(x.steps||[[x.s,x.r]]).map(a=>a.join(' × ')).join(' &nbsp; / &nbsp; '))+'</p><p>Keep the same setup. Repeat a target whenever you need more practice. Recovery weeks do not advance these targets.</p></details></form>')
 if(resume&&!old.resumed)$('#ready').checked=false
 const form=$('#feedback')
 const fields=form.elements
 if(typeof measureUI!=='undefined')measureUI.manualRows(form,old,x)
 for(const input of form.querySelectorAll('details.sessionDate input,details.stepEdit input')){
  input.oninput=()=>{
   input.closest('details').querySelector('summary').textContent=input.name==='loadStep'?
    'Step · '+input.value+' kg · Edit':'Session · '+input.value+' · Edit date'
  }
 }
 const originalDate=fields.workoutDate?.value
 fields.workoutDate?.addEventListener('change',()=>{
  if(fields.workoutDate.value!==originalDate)fields.joints.value=''
 })
 const originalRir=fields.firstRir?.value
 const conflicting=old.firstRir&&old.lastRir&&old.firstRir!==old.lastRir
 $('#allClean').onclick=()=>{
  fields.complete.value='yes'
  fields.form.value='yes'
  fields.slow.value='no'
  preview()
 }
 function collect(){
  const data=Object.fromEntries(new FormData(form))
  const count=data.actual.trim()?data.actual.trim().split(/[, ]+/).length:resume?1:x.s
  if(fields.stopReason){
   if(!data.stopReason||data.stopReason!=='Pain'&&data.actual.trim()&&count>=x.s)delete data.stopReason
  }else if(count<x.s&&old.stopReason)data.stopReason=old.stopReason
  if(old.setupChanged&&!data.standardSet)data.setupChanged=true
  if(fields.firstRir){
   const single=count===1&&(!conflicting||fields.firstRir.value!==originalRir)
   fields.lastRir.closest('label').hidden=single
   fields.firstRir.closest('label').firstChild.textContent=single?'One set · first & last RIR':'First-set RIR'
   if(single)data.lastRir=data.firstRir
  }
  if(typeof measureUI!=='undefined')measureUI.manualCollect(data,form,old,x)
  return feedbackRecord(x,{...data,notes:$('#actual').value},old,old.resumed||resume)
 }
 form.querySelector('[name=actual]').oninput=preview
 function feedbackIssue(a){
  if(a.stopReason==='Pain'&&a.complete==='yes'&&!a.actual?.trim())return 'Enter the completed reps or select No for completion.'
  if(a.stopReason==='Pain'&&!a.during?.location)return 'Select a joint and the discomfort score during training, or correct the reason for stopping.'
  if(a.joints&&a.workoutDate>=localDate())return 'Leave recovery pending until a later local day. Record symptoms from today under During training.'
  if(a.stopReason==='Planned'&&(a.complete!=='yes'||!rangeMet(x,a)))return 'A planned stop needs '+x.minSets+' clean sets at the prescribed setup, full rest, normal speed, 2 or more RIR and Yes for completion. Otherwise choose the reason you stopped and mark the target incomplete.'
 }
 function preview(){
 const a=collect(),v=verdict(a,state,id)
 const issue=feedbackIssue(a)
 if(issue&&!highSymptoms(a)){$('#advice').textContent=issue;return}

 const messages={Hold:'Keep the same target without progression.',Pause:'Skip this movement. Review symptoms before resuming.',Reduce:'Use less work and an easier variation.',Repeat:'Repeat the target with steady speed.','Morning check':'Come back tomorrow to confirm recovery.',Progress:state.c.adaptive||state.c.classic2?'Clean session. Review the next target after saving.':recovery(w)||w>=13?'Recovery logged. Reassess after this block.':'Clean session. Check the next target after saving.'}
 let msg=verdictLabel(a,state,id)+' · '+messages[v]
 const signal=assessmentSignals(a)
 if(signal.gap!=null)msg+=' Last set · '+(signal.gap>0?'+':'')+signal.gap+' RIR versus target.'
 if(signal.effort==='easy'&&v==='Progress')msg+=' Extra reserve. Check the setup and follow the planned progression.'
 if(x.model&&a.firstRir!=='5+'&&a.firstRir!==''&&a.firstRir!=null&&a.actual?.trim()){
  const firstReps=+a.actual.trim().split(/[, ]+/)[0]
  msg+=' First-set capacity · '+(firstReps+Number(a.firstRir))+' reps.'
  if(+a.firstRir<+x.rir)msg+=' '+lowReserveLabel(firstReps,targetAt(x,0))+'. Ease back before the next set.'
 }
 if(signal.recovery==='monitor')msg+=' Monitor discomfort before progressing.'
 if(highSymptoms(a))msg='Stop provoking work. Related work will pause. Check Recovery before loading again.'
 if(!pulling&&(x.returning||resume))msg+=' An assisted set does not automatically restore full work.'
 if(!a.complete||!a.form||!a.slow)msg='Answer the three training questions to preview your next session.'
 else if(w<16&&recovery(w))msg+=' Complete the block review to calculate the next session.'
 else if(w<16&&!x.auxId){
 const next=plan({...state,logs:{...state.logs,[id]:a}},w+1)[i]?.list[j]
 if(next&&(!state.c.adaptive&&!state.c.classic2||next.n===x.n))msg+=' Week '+(w+1)+((state.c.classic2?classic2Recovery(state,w+1):recovery(w+1)&&(!state.c.adaptive||w+1!==12))?' deload':'')+' · '+(next.s?dose(next):'Paused')
 }
 const measured=state.evidenceVersion===2?measuredSetsIssue(a,true):''
 if(measured)msg+=' · Hold increases · '+measured
 if(a.snapshot?.model){const reason=observationReason(a,w)||measured;msg+=reason?' Model excluded · '+reason:' First set eligible for learning.'}
 $('#advice').textContent=msg
 }
 bindExtra(form,preview);preview()
 function finish(next){
  if(!persist(next)){$('#advice').textContent='Could not save. Check device storage and try again.';return}
  $('#dialog').close();render()
 }
 form.onsubmit=e=>{e.preventDefault()
 const a=collect()
 const actual=a.actual.trim().split(/[, ]+/).map(Number)
 const issue=feedbackIssue(a)
 if(issue){$('#advice').textContent=issue;return}
 if(a.sets?.some(r=>equipmentIssue(state,x.n,w,r))&&!confirm('This exceeds the active equipment limit. Do not repeat this load. Save as a historical attempt excluded from progression?'))return
 if(a.sets?.length>40){$('#advice').textContent='Use up to 40 sets.';return}
 if(a.sets?.some(r=>measuredIssue(x.n,r.setup,false)||r.elapsed!=null&&r.reps>r.elapsed)){$('#advice').textContent='Check the set measurements or elapsed time.';return}
 if(x.slot&&a.actual.trim()&&actual.some(n=>!Number.isInteger(n)||n<0)){$('#advice').textContent='Enter whole reps per set.';return}
 if(x.modification==='peak'&&a.complete==='yes'&&(!a.actual.trim()||a.actualLoad===''||!standardWork(a))){$('#advice').textContent='Enter each set at the prescribed load and setup. If your work differed, mark the target incomplete.';return}
 if(a.standardSet&&x.model?.kind==='depth'&&a.modelValue===''){$('#advice').textContent='Enter the depth used or remove setup confirmation.';return}
 if(!resume&&a.complete==='yes'&&(a.actual.trim()||x.minSets)&&!rangeMet(x,a)&&(actual.length<x.s||actual.slice(0,x.s).some((r,i)=>r<targetAt(x,i)))){$('#advice').textContent='The logged work is below target. Check your sets or choose No for completion.';return}
 const corrected=(v,n)=>v&&(v.unusual&&!n?.unusual||v.location&&!n?.location||+v.discomfort>+(n?.discomfort||0))
 if((old.stopReason==='Pain'&&a.stopReason!=='Pain'||corrected(old.during||old,a.during)||corrected(old.morning,a.morning)||highSymptoms(old)&&!highSymptoms(a)||old.joints==='worse'&&a.joints!=='worse')&&!confirm('Correct this symptom report? Related training may become available again.'))return
 const next=structuredClone(state)
 saveExercise(next,id,a);finish(next)}
 if($('#clearLog'))$('#clearLog').onclick=()=>{
  if((highSymptoms(old)||old.joints==='worse'||old.location)&&!confirm('Delete this set and its symptom reports? Related training may become available again.'))return
  const next=structuredClone(state)
  delete next.logs[id];delete next.checks[id];finish(next)
 }
}
function hasWork(from=1){
 return [...Object.keys(state.imported||{}),...Object.keys(state.logs||{}),...Object.keys(state.checks).filter(k=>state.checks[k])].some(k=>parseInt(k)>=from)
}
function testBar(w){
 if(!state.tests)return '<div class="testbar">Existing plan · Keep your history or start with a baseline test.<button class="btn" data-assess="0">Test now</button></div>'
 const first=phase(w)*4+1
 let next=first
 while(next<=9&&hasWork(next))next+=4
 const end=next>9
 const legacyPull=Object.values(state.tests).some(batch=>Object.keys(batch).some(k=>/^Weighted (chin-up|pull-up)/.test(k)&&!k.endsWith('benchmark')))&&!Object.values(state.tests).some(batch=>Object.keys(batch).some(k=>k.endsWith('benchmark')))
 if(legacyPull)return '<div class="testbar"><div>Previous pulling tests retained. Use one benchmark for a new plan.</div><button class="btn" data-assess="0">New test</button></div>'
 const n=testsFor(state.c).filter(t=>{const a=latestTest(state,w,t.key);return a&&!a.skip}).length
 if(!testsFor(state.c).length)return '<div class="testbar">Open More → Recovery for your current stage. No strength tests scheduled.</div>'
 return '<div class="testbar"><div><b>'+n+(n===1?' test result':' test results')+'</b><span class="detail">'+(end?'Reassess after week 16 for a fresh cycle.':next===1?'Review your results before logging. Retest after week 4.':'Retest when fresh before week '+next+'. Existing results carry over until replaced.')+'</span></div><button class="btn" data-assess="'+(end?0:next)+'">'+(end?'New cycle':next===1?'Edit results':'Retest')+'</button></div>'
}
function testCue(t,c){
 if(c?.adaptive||c?.classic2){
  const kind=movementKind(t.name)
  if(kind==='balance')return 'Take five rested attempts at the same stage. Record stable entries, controlled exits and your best clean time in Test setup. End practice if your exit becomes uncertain.'
  if(kind==='unilateral')return 'Take up to three rested singles per side. Start with the weaker side. Record both counts and the same assistance in Test setup.'
  if(kind==='transition')return 'Try up to three rested singles with the same assistance. Count a rep only after a controlled lowering, transition and return.'
 }
 if(t.name.includes('Box HSPU'))return 'Mark hand and foot positions. Count only reps that reach the same depth and press up and back together.'
 if(t.name.includes('HSPU'))return 'Use a safe exit. Start locked out. Touch the target lightly or reach the selected depth, then return to lockout without kicking.'
 if(t.seconds)return 'Time the hold from the first stable position until the line, support or joint angle changes.'
 if(/pull|chin|row/i.test(t.name))return 'Keep grip and assistance identical. Use controlled full reps without swinging. For unilateral work enter the weaker side.'
 return 'Use the same assistance, range and tempo for every rep. Count complete reps only.'
}
function skillBaselineIssue(t,a){
 const kind=adaptiveSkillType(t.name)
 if(!kind)return ''
 const z=a.setupValues||{}
 const missing=skillCheckIssue(t.name,z)||measuredIssue(t.name,z)
 if(missing)return missing
 if(['unilateral','transition'].includes(kind)&&/^Assisted /.test(t.name)!==(z.assistance!=='None'))return 'Match the selected assistance level or choose a different stage.'
 if(kind==='balance'&&+z.attempts!==5)return 'Use five rested attempts for this baseline.'
 return testEvidenceIssue(t,a)
}
function assessment(from=0,scroll=true){
 const c=from?state.c:{...draft},items=from?movements(state,from):testsFor(c),today=localDate()
 const storage='assessment-'+JSON.stringify(c)+'-'+from+(from?JSON.stringify(state.tests):'')
 const pending=read(storage,{})
 const previous=from?plan(state,from).flatMap(d=>d.list):[]
 const panel=$('#program')
 const intro=from?'Reassess for week '+from:usesRangeSlots(c)&&!items.length?'Review your plan':'Baseline assessment'
 const focus=usesRangeSlots(c)?studio.focusNames(c):''
 panel.innerHTML='<form class="card assessment" id="assessment"><div class="line"><h2>'+intro+'</h2><button class="square" type="button" id="cancelTest" aria-label="Close assessment">'+ic('close')+'</button></div><p>'+(c.classic2?'Classic 2.0 · ':c.adaptive?'Adaptive · ':classicExtras(c)?'Classic · ':'')+esc(label(c))+' · '+c.days+' days per week'+(focus?'<br>Muscle priorities · '+esc(focus):'')+'</p>'+
 (c.adaptive||c.classic2||classicExtras(c)&&!items.length?'<div class="tip"><div><b>'+(items.length?'Test only your specific goals':'No baseline tests required')+'</b><br>'+(items.length?'Warm up first. Rest 3–5 minutes between efforts. Use a matching recent result or test when fresh. Stop at the first loss of control.':'Use a comfortable resistance and leave 2–3 clean reps in reserve. Log your sets to progress within each range.')+'</div></div>':
 items.length?'<div class="tip"><div><b>'+(classicExtras(c)?'Test only your specific goals':'One clean set per variation')+'</b><br>Use a recent matching result or test on fresh days. Warm up with two easy sets. Rest 3–5 minutes. Stop before grinding, pain or form loss. Never test to failure.</div></div><p>Use secure, rated equipment. Below 2 clean reps or 4 seconds, go easier or skip.</p>':'')+
 items.map((t,i)=>{
 const old=from?bench(state,from,t):null,locked=previous.some(x=>x.testKey===t.key&&x.paused)||!!returnStatus(state,recoveryGroup(t.name)).mode
 const v=pending[t.key]||(from===1&&old?old:{})
 return '<section class="testitem" data-index="'+i+'"><div class="eyebrow">'+t.day+' · '+(t.seconds?'Hold':'Reps')+'</div><h3>'+t.name+'</h3><span class="detail">'+(isWeightedPull({n:t.name})?'One test for all pulling days · Aim for 5–8 clean reps. Log the actual count.':t.name==='Box HSPU'?esc(boxDescription({c},t,v)):esc(t.setup))+'</span><p>'+testCue(t,c)+'</p>'+
 (old&&!old.skip?'<p>Previous test · '+old.max+(t.seconds?'s':' reps')+(old.kg!=null?' at +'+old.kg+' kg':'')+' on '+old.date+'</p>':'')+
 (locked?'<p>Paused after joint symptoms. Leave this out until cleared.</p>':'')+
 '<div class="testfields"><label>Clean '+(t.seconds?'seconds':'reps')+'<input name="max" type="number" inputmode="numeric" min="'+(isWeightedPull({n:t.name})?1:adaptiveTestMin(c,t))+'" max="'+adaptiveTestMax(c,t)+'" step="1" value="'+esc(v.max||'')+'" required></label>'+
 (boxDay(t)?vestField(v.vest??boxVest(c,t,old),40):'')+
 gripField(t,v.grip??old?.grip??(!from?targetGrip(c):''))+(t.weighted?'<label>Added kg<input name="kg" type="number" min=".25" max="200" step=".25" value="'+esc(v.kg||'')+'" required></label>':'')+
 '<label>Test date<input name="date" type="date" max="'+today+'" value="'+esc(v.date||today)+'" required></label></div>'+
 (typeof measureUI!=='undefined'?measureUI.testFields(from?state:{c},t,from||1,old,v):'')+
 (old&&!old.skip&&!locked&&from>1?'<label class="field"><input name="keep" type="checkbox" '+(v.keep?'checked':'')+'>Keep previous result and progression</label>':'')+
 '<label class="field"><input name="skip" type="checkbox" '+(locked||v.skip?'checked ':'')+(locked?'disabled':'')+'>Skip this variation</label><div class="result" aria-live="polite"></div></section>'
 }).join('')+
 (c.classic2?'<details class="path"><summary>How progression works '+ic('down')+'</summary><p>'+esc(progressionHelp(c))+'</p></details>':c.adaptive?(items.length?'<details class="path"><summary>How progression works '+ic('down')+'</summary><p>Start from each specific goal’s baseline. Progress one step after matching work and recovery. Keep general work and muscle priorities within the displayed rep ranges. Weeks 4, 8 and 16 check your specific goals. Week 12 reviews fatigue.</p></details>':''):items.length?'<details class="path"><summary>How the targets are calculated '+ic('down')+'</summary><p>For weighted chin-ups and pull-ups, estimated total maximum = (bodyweight + added kg) × (1 + reps / 30). The plan uses up to 8 test reps. Block one uses 80% for volume, 70% for light work and 85% for strength. Later blocks shift toward heavier, shorter sets only after review. Subtract bodyweight and round to your available increment. Use assistance when needed. Box HSPUs use 5–8 for volume and 3–5 for strength, leaving two reps in reserve. Other movements start with half your clean result, rounded down. Holds build toward 60%. For two clean reps, train singles. For three, earn doubles after two successful sessions. Sets follow a conservative template, with fewer sets when reps per set rise.</p><p>These are planner rules inspired by Mainente. '+(classicExtras(c)?'General and muscle work progress from your logged sets.':'Accessory ranges stay fixed.')+' Planned increases assume clean form and recovery. Every fourth week cuts sets before a fresh test.</p></details>':'')+
 '<p class="detail">'+(items.length?'Unfinished tests stay in this browser. ':'')+(!from&&(hasWork()||state.tests)?'Your existing plan will be archived.':'')+'</p><button class="primary wide">'+(from?'Apply tests from week '+from:'Generate plan')+'</button></form>'
 const form=$('#assessment')
 if(typeof studio!=='undefined')studio.baseline(form,from)
 function update(){
 const results={}
 form.querySelectorAll('.testitem').forEach((el,i)=>{
 const t=items[i],get=k=>el.querySelector('[name="'+k+'"]'),keep=!!get('keep')?.checked,skip=!keep&&get('skip').checked,m=get('max')
 if(get('keep'))get('skip').disabled=keep
 el.querySelectorAll('.testfields input,.testfields select').forEach(x=>x.disabled=skip||keep)
 const a=results[t.key]={max:+m.value,date:get('date').value,skip,keep}
 if(t.name==='Wall HSPU partials'){a.depth=(from?bench(state,from,t)?.depth:null)??c.block;if(a.depth<0)a.handHeight=c.handHeight}
 if(t.wallSlot){a.wallSlot=t.wallSlot;a.wallDeficit=bench(state,from,t).wallDeficit}
 if(boxDay(t)){a.vest=+get('vest').value;a.bw=c.kg}
 if(get('grip'))a.grip=get('grip').value
 if(t.weighted){a.kg=+get('kg').value;a.bw=from?bodyAt(state,from):c.kg}
 if(t.name==='Weighted dip')a.dipSetup=c.dipSetup
 if(typeof measureUI!=='undefined'){
  el.querySelectorAll('.testMeasure input,.testMeasure select').forEach(x=>x.disabled=skip||keep)
  measureUI.readTest(el,t,a)
 }
 const box=el.querySelector('.result')
 if(keep)box.textContent='Continuing from the previous test'
 else if(skip)box.textContent='Excluded from this cycle'
 else if(!m.value||!m.validity.valid)box.textContent=m.value?'Outside test range. Use a suitable easier or harder setup.':'Enter a result to preview your first sets.'
 else if(c.adaptive||c.classic2){
  if(t.weighted&&(!a.kg||!get('kg').validity.valid)){box.textContent='Enter the tested added weight.';return}
  if(isWeightedPull({n:t.name})&&(!c.stationKg||c.kg+a.kg>c.stationKg)){box.textContent='Verify the combined station limit in Training details.';return}
  if(t.name==='Weighted dip'&&!dipAllowed({c,evidenceVersion:2},1,a.kg,a.bw)){box.textContent='Verify the dip setup and station limit in Training details.';return}
  if(c.classic2&&boxDay(t)&&!classic2VestAllowed({c,evidenceVersion:2},a.vest)){box.textContent='Choose bodyweight or a wearable load. Check the vest minimum, step and limit in Training details.';return}
  const check=skillBaselineIssue(t,a)
  if(check){box.textContent=check;return}
  const sample={c,week:1,checks:{},logs:{},tests:{1:{[t.key]:a}},evidenceVersion:2}
  const rows=plan(sample,1,true).flatMap(d=>d.list.filter(x=>x.key===t.key&&x.s).map(x=>d.day+' · '+dose(x)+(!x.valuesBySet&&x.loadKg!=null?' · +'+x.loadKg+' kg':'')))
  box.textContent=rows.length?'Week 1 · '+rows.join(' / '):'Use a repeatable, comfortable setup.'
 }
 else if(isWeightedPull({n:t.name})){
 if(!a.kg||!get('kg').validity.valid){box.textContent='Enter the added weight to calculate all pulling days.';return}
 if(!c.stationKg||c.kg+a.kg>c.stationKg){box.textContent='Check the verified combined station rating in Training details before loading.';return}
 const indices=c.days===3?[0,1,2]:[0,c.days-1]
 box.innerHTML=(a.max>8?'Training uses 8 reps. The full result stays in Progress.<br>':a.max<4?'Use a lighter weight for the next test.<br>':'')+'<b>Weeks 1–3 · Planned sets × reps</b>'+indices.map(idx=>{
 const p=weightedWave(c,a,idx,0,1,c.kg)
 return '<br>'+p.role+' · '+p.load+' · '+p.steps.map(z=>z.join('×')).join(' / ')
 }).join('')+'<br>Week 4 · Half sets, no added load'
 }
 else{
 if(boxDay(t)){if(!vestAllowed({c},a.vest)){box.textContent='Check the vest limit in Training details.';return}const p=boxDose({c},t,1,a);box.textContent=p.basis+' · '+p.note+' · '+p.steps.map(z=>z.join(' × ')).join(' / ');return}
 if(t.wallSlot){box.textContent=wallDose(t,a,0).steps.map(z=>z.join(' × ')).join(' / ');return}
 const steps=calibrated(a.max,t.seconds,t.light)
 box.innerHTML='<b>'+a.max+(t.seconds?'s':' reps')+' × '+(t.light?40:50)+'% · Start at '+steps[0].join(' × ')+'</b><br>Planned weeks 1–3 · '+steps.map(x=>x.join(' × ')).join('  /  ')+'<br>Deload · '+Math.ceil(steps[0][0]/2)+' × '+steps[0][1]
 }
 })
 write(storage,results)
 return results
 }
 form.oninput=update;update()
 if(!state.tests&&!hasWork()){$('#cancelTest').hidden=true;if(items.length)baselineSteps(form,items,update)}
 $('#cancelTest').onclick=()=>{if(typeof studio!=='undefined')studio.closeAssessment();render()}
 form.onsubmit=e=>{
 e.preventDefault()
 if(typeof studio!=='undefined'&&!studio.requireSetup())return
 const results=update()
 for(const t of items){
  const r=results[t.key]
  if(!r||r.skip||r.keep)continue
  if(typeof measureUI!=='undefined'){
   const issue=measureUI.issue({c},t,r)||((c.adaptive||c.classic2)&&skillBaselineIssue(t,r))
   if(issue){
    const index=items.indexOf(t)
    form.resumeStep?.(index+1)
    const details=form.querySelector('[data-index="'+index+'"] .testMeasure')
    if(details)details.open=true
    return saveProblem(t.name+' · '+issue)
   }
  }
  if(t.name==='Weighted dip'&&!dipAllowed({c,evidenceVersion:2},1,r.kg,r.bw))return saveProblem('Enter the bar setup and a verified dip station limit in Training details.')
  if(c.classic2&&boxDay(t)&&!classic2VestAllowed({c,evidenceVersion:2},r.vest))return saveProblem(t.name+' · Check the vest minimum, step and limit in Training details.')
  if(boxDay(t)&&!vestAllowed({c,evidenceVersion:2},r.vest)){toast('Set a sufficient vest limit or fixed vest in Training details.');return}
  if(isWeightedPull({n:t.name})&&(!c.stationKg||r.kg+c.kg>c.stationKg||!r.grip)){toast('Verify station capacity in Training details and select the tested grip.');return}
 }
 if(items.length&&Object.values(results).every(t=>t.skip)){toast('Choose an easier variation to test first.');return}
 if(from){
 if(hasWork(from)){toast('Choose a block without logged sessions.');return}
 const tests={...state.tests,[from]:{...state.tests[from],...Object.fromEntries(Object.entries(results).filter(([,v])=>!v.keep))}}
 if(!persist({...state,tests,week:from}))return
 draft={...c}
 }else{
 const enableEffort=state.effortAdjustments!==false
 const next=normalizeState({c,...carryLearningPreferences(state),...carryModels(state),...carryRecovery(state),singles:state.singles,boxSetup:state.boxSetup,week:1,checks:{},logs:{},tests:{1:results}})
 if(!c.classic2&&effortGoals(c))next.effortAdjustments=enableEffort
 if(!commitBlock({next,archive:state},true))return
 }
 write(storage,{});panel.replaceChildren();go();if(typeof studio!=='undefined')studio.finish();toast(items.length?'Program updated from your tests':'Your plan is ready')
 }
 if(scroll){screenName='train';history.replaceState(null,'','#train');window.scrollTo(0,0)}
 paintScreen()
}
function waveTable(weeks,w){
 if(!state.logs)return ''
 const blocks=weeks.map(n=>sessionWeek(state,n,true))
 const rows=[]
 blocks[0].forEach((d,i)=>displaySlots(d,state.c).forEach(({x,j})=>{
 if(!x.id&&!x.primer&&!(classicExtras(state.c)&&x.adaptiveRole==='general'))return
 const ref=blocks.map(days=>days[i]?.list[j])
 const depth=!(x.classic2&&x.model?.kind==='depth')&&ref.map(y=>y?.note?.match(/^[0-9.]+ cm (?:head target|deficit)/)?.[0]).find(Boolean)
 const cells=ref.map((y,k)=>{
 if(!y||usesRangeSlots(state.c)&&y.n!==x.n)return '<td>—</td>'
 if(y.replaced){
 const testDay=blocks[k].find(d=>d.benchmarks.some(b=>b.t.key===y.key&&!b.reason&&!b.record?.skip))
 return '<td>Test<small>'+esc(testDay?.day||'')+'</small></td>'
 }
 const kg=y.note.match(/(?:^|· )([+][0-9.]+ kg|Bodyweight|Assist ~[0-9.]+ kg)/)?.[1]
 const easy=state.c.classic2?classic2Recovery(state,weeks[k]):recovery(weeks[k])
 const extra=y.valuesBySet||y.setNotes?'':(y.model?.applied||y.classic2)&&y.model?.kind==='depth'?Math.abs(y.model.next)+' cm':kg&&kg!=='Bodyweight'?kg:(kg?'BW':easy?'Easy':'')
 return '<td class="'+(weeks[k]===w?'current':'')+'">'+(y.s?y.repsBySet||y.setNotes||y.valuesBySet?esc(dose(y)):esc(setCount(y))+'×'+y.r:y.r)+(extra&&y.s?'<small>'+esc(extra)+'</small>':'')+'</td>'
 })
 rows.push('<tr><th scope="row"><small>'+d.day+'</small>'+esc(x.n)+(x.primer?'<small>Primer</small>':'')+(depth?'<small>'+esc(depth)+'</small>':'')+'</th>'+cells.join('')+'</tr>')
 }))
 if(!rows.length)return ''
 return '<p class="detail">Forecast · Assumes clean work. Use the day card below for confirmed targets.</p><div class="wave"><table aria-label="Four-week targets"><thead><tr><th scope="col">Sets × reps</th>'+weeks.map(n=>'<th scope="col" class="'+(n===w?'current':'')+'">W'+n+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>'
}
function readinessBar(w,i,d){
 const id=w+'-'+i
 const saved=read(liveKey,null)
 const locked=dayHasWork(state,id)||saved?.w===w&&saved.i===i
 const current=state.readiness?.[id]||'normal'
 if(locked&&current==='normal')return ''
 const available=budgetAvailable(state,w,i,d)
 const heading=current!=='normal'?'Readiness · '+(current==='rest'?'Rest':'Light'):'Readiness · As planned'
 const budget=available?'<label class="readiness">Time available<select data-budget="'+id+'">'+[0,30,45,60].map(n=>opt(n,n?n+' min':'No limit',d.budget?.limit||0)).join('')+'</select></label>'+
  '<p class="detail">Only optional exercises can be removed. Main work and rest stay the same.</p>':''
 return '<details class="readyChoice" '+(current!=='normal'||d.budget?'open':'')+'><summary>'+heading+'</summary>'+budget+
  '<label class="readiness">Readiness<select data-ready="'+id+'" '+(locked?'disabled':'')+'>'+[['normal','As planned'],['light','Poor sleep or fatigue · Light'],['rest','Rest today']].map(([k,v])=>opt(k,v,current)).join('')+'</select></label></details>'
}
$('#program').addEventListener('change',e=>{
 const {ready,budget}=e.target.dataset,key=ready||budget
 if(!key)return
 const [w,i]=key.split('-').map(Number),saved=read(liveKey,null)
 if(dayHasWork(state,key)||saved?.w===w&&saved.i===i){render();toast('Session already started. Keep your saved targets.');return}
 let next
 if(budget)next=setTimeBudget(state,w,i,+e.target.value)
 else{
  const readiness={...state.readiness}
  if(e.target.value==='normal')delete readiness[key]
  else readiness[key]=e.target.value
  next={...state,readiness}
 }
 if(!next||!persist(next)){toast('Could not update this session. Check the plan and device storage.');return}
 render()
 const field=$('#program [data-'+(budget?'budget':'ready')+'="'+key+'"]')
 if(field){field.closest('details').open=true;field.focus({preventScroll:true})}
})
$('#guide').onclick=guide
initNavigation()
if(typeof studio!=='undefined')studio.init()
controls();render()
if(typeof studio!=='undefined')studio.restore()

function extraFields(a,x,id){
 const am=a.morning||{}
 if(a.during)a={...a,...a.during,workoutDate:a.workoutDate}
 const options=(values,current)=>values.map(v=>opt(v,v,current)).join('')
 const step=x.slot&&lastIncrement(state,x)
 const model=a.snapshot?.model||x.model
 const prefix=id?.split('-').slice(0,2).join('-')+'-'
 const sibling=Object.entries(state.logs||{}).filter(([k,v])=>k.startsWith(prefix)&&v.workoutDate)
  .sort(([,a],[,b])=>String(b.updatedAt||b.loggedAt).localeCompare(String(a.updatedAt||a.loggedAt)))[0]?.[1]
 const date=a.workoutDate||a.date||(a.loggedAt?'':sibling?.workoutDate||localDate())
 const reuse=sibling&&!a.loggedAt&&!a.workoutDate&&!a.date
 const dateInput='<label>Workout date<input name="workoutDate" type="date" required max="'+localDate()+'" value="'+esc(date)+'"></label>'
 const dateField=date?'<details class="sessionDate"><summary>'+(reuse?'Session':'Workout')+' · '+esc(date)+' · Edit date</summary>'+dateInput+'</details>':dateInput
 const increment=a.loadStep||step||1
 const stepInput='<label>Load increment (kg)<input type="number" step=".25" min=".25" max="10" name="loadStep" required value="'+esc(increment)+'"></label>'
 const stepField='<details class="stepEdit"><summary>Step · '+esc(increment)+' kg · Edit</summary>'+stepInput+'</details>'
 const load=a.needsReview||a.loggedAt?(a.actualLoad??''):implementLoad(x)&&!(+(a.actualLoad??x.loadKg)>0)?'':a.actualLoad??(model?.kind!=='depth'?model?.next:undefined)??x.loadKg??loadOn(x)??''
 return (x.returning||x.paused||a.resumed?'<label>Support used<textarea rows="1" class="expandField" maxlength="100" name="supportUsed" placeholder="Foot position, assistance or cable setting">'+esc(a.supportUsed||'')+'</textarea></label>':'')+dateField+calibrationFields(a,x)+(x.slot?'<p>Log all sets at the same weight. '+(implementLoad(x)?'Enter the weight used.':'Use 0 for bodyweight.')+' Reach the rep ceiling on every set with the prescribed reserve and normal recovery to add one step.</p>'+stepField:'')+'<div class="testfields"><label>Last set RIR<select name="lastRir"><option value="">Unknown</option>'+options(['0','1','2','3','4','5+'],a.lastRir)+'</select></label>'+(model?.kind==='depth'?'':'<label>Actual '+(x.slot?'load':model?'first-set added weight':'added weight')+' (kg)<input name="actualLoad" type="number" step=".01" '+(implementLoad(x)?'required min=".01" placeholder="Set weight"':'min="0"')+' max="300" value="'+esc(load)+'"></label>')+'</div>'+
 '<label>Where did it get difficult?<select name="sticking"><option value="">No sticking point</option>'+options(stickingOptions(x),a.sticking)+'</select></label>'+
 '<label>During training · Joint discomfort<select name="location"><option value="">None reported</option>'+options(['Shoulder','Elbow','Wrist','Other'],a.location)+'</select></label><label class="field"><input type="checkbox" name="unusual" '+(a.unusual?'checked':'')+'>New sharp or unusual symptoms · pause related work</label>'+
 '<div id="painFields" class="testfields"><label>Side<select name="side">'+options(['Unspecified','Left','Right','Both'],a.side)+'</select></label><label>Discomfort 0–10<input name="discomfort" type="number" min="0" max="10" step="1" required value="'+esc(a.discomfort??'')+'"></label></div>'+
 '<fieldset id="morningFields" hidden disabled><legend>Next morning · Separate report</legend><label>Joint<select required name="amLocation"><option value="">Select a joint</option>'+options(['Shoulder','Elbow','Wrist','Other'],am.location)+'</select></label><div class="testfields"><label>Side<select name="amSide">'+options(['Unspecified','Left','Right','Both'],am.side)+'</select></label><label>Discomfort 0–10<input name="amDiscomfort" type="number" min="0" max="10" required value="'+esc(am.discomfort??'')+'"></label></div><label class="field"><input type="checkbox" name="amUnusual" '+(am.unusual?'checked':'')+'>Sharp or unusual</label></fieldset>'
}
function bindExtra(form,preview){
 function change(){
  const worse=form.querySelector('[name=joints]:checked')?.value==='worse',area=form.elements.location
  area.required=form.elements.unusual.checked
  const morning=$('#morningFields')
  if(morning)morning.disabled=morning.hidden=!worse
  const fields=$('#painFields')
  fields.hidden=!area.value
  fields.querySelectorAll('input,select,textarea').forEach(el=>el.disabled=fields.hidden)
  preview()
 }
 form.onchange=change;change()
}

function gripField(t,value){
 if(!isWeightedPull({n:t.name}))return ''
 return '<label>Test setup<select name="grip"><option value="">Unconfirmed</option>'+['Overhand fixed bar','Underhand fixed bar','Neutral handles','Rings'].map(n=>opt(n,n,value)).join('')+'</select></label>'
}

function editAccessories(){
 const s=structuredClone(state),start=Math.max(activeStart(s),s.week)
 function draw(week){
  const rows=accessoryRows(s,week)
  const groups=Object.entries(accessorySlots).map(([slot,group])=>{
   const picks=rows.map((r,index)=>({...r,index})).filter(r=>r.slot===slot)
   if(!picks.length)return ''
   return '<section class="brief"><strong>'+group.label+'</strong>'+picks.map(r=>{
    const names=group.choices.map(([n],k)=>opt(k,n==='Lateral raise'?'Dumbbell lateral raise':n,r.value)).join('')
    return '<label>'+r.day+' · '+(r.from>16?'No sessions left':'From W'+r.from)+'<select aria-label="'+group.label+' · '+r.day+' · W'+r.from+'" name="pick'+r.index+'" '+(r.from>16?'disabled':'')+'>'+names+'</select></label>'
   }).join('')+(picks.length>1?'<button type="button" class="btn" data-copy="'+slot+'">Copy first available day to all days</button>':'')+'</section>'
  }).join('')
  show('Accessory slots','<form id="slotForm"><p>Choose an exercise for each training day. '+(!usesRangeSlots(s.c)&&s.c.days>=3?'Arm and side-delt slots fall on Days 1 and 3. ':'')+' Sets, reps and rest stay the same. Pick a fresh load for each new variation.</p><label>Start changes in<select id="slotWeek">'+Array.from({length:17-activeStart(s)},(_,i)=>opt(activeStart(s)+i,'Week '+(activeStart(s)+i),week)).join('')+'</select></label><p class="detail">Choose the week first. Changing it reloads saved choices. Edits replace later choices for that day through week 16. Completed and imported work stays intact.'+(usesRangeSlots(s.c)?'':' Deloads skip accessories.')+'</p>'+groups+'<button class="primary wide">Save accessory slots</button></form>')
  const form=$('#slotForm')
  $('#slotWeek').onchange=e=>draw(+e.target.value)
  form.querySelectorAll('[data-copy]').forEach(button=>button.onclick=()=>{
   const inputs=rows.flatMap((r,i)=>r.slot===button.dataset.copy&&r.from<=16?[form.elements['pick'+i]]:[])
   for(const input of inputs)input.value=inputs[0].value
  })
  form.onsubmit=e=>{
   e.preventDefault()
   rows.forEach((r,i)=>setAccessory(s,r,+form.elements['pick'+i].value))
   if(!persist(s))return
   $('#dialog').close();render()
   toast('Accessory slots saved')
  }
 }
 draw(start)
}

function reserveConfidence(m){
 if(!m.rirConfidence)return ''
 return 'RIR confidence · '+m.rirConfidence+'. '+(m.bias>0?'Recent retests suggest you had less reserve than logged. The plan subtracts '+(+Number(m.bias).toFixed(2))+' from your reported RIR.':'Keep the same setup at the next retest to check the estimate.')
}
function classic2ModelText(m){
 if(!Number.isFinite(m.rate)||!Number.isFinite(m.predicted)||!m.confidence)return 'Record first-set reps and reserve to check the estimate.'
 const unit=m.kind==='depth'?'cm':'kg'
 return 'Estimated first-set capacity · '+m.predicted+' reps. About '+(+m.rate.toFixed(2))+' '+unit+' per rep · '+m.confidence.toLowerCase()+' confidence. '+(reserveConfidence(m)||'Log your actual reserve.')
}
function calibrationFields(a,x){
 const m=a.snapshot?.model||x.model
 const reserve='<label>First-set RIR<select name="firstRir"><option value="">Unknown</option>'+['0','1','2','3','4','5+'].map(n=>opt(n,n,a.firstRir||(a.actual?.trim().match(/^\d+$/)?a.lastRir:''))).join('')+'</select></label>'
 if(!m&&x.calibration?.kind==='reps')return reserve
 if(!m)return (x.modification==='peak'||x.n==='Box HSPU')?'<label class="field"><input type="checkbox" name="standardSet" '+(a.standardSet?'checked':'')+'>Confirmed all prescribed reps, grip, range, load and support</label>':''
 const depth=m.kind==='depth'
 return '<section class="brief"><strong>First set · performance model</strong><p>'+esc(x.classic2&&!x.light?classic2ModelText(m):m.summary||x.basis||'')+'</p><details class="cue"><summary>How to log the setup</summary>Record each set. Matching measurements count automatically. '+(depth?'Check the distance below.':'Check added weight. Use 0 for bodyweight.')+'</details>'+reserve+
 '<label class="field"><input type="checkbox" name="cleanFirst" '+(a.cleanFirst?'checked':'')+'>If later sets slowed, my first set still had normal speed and clean form.</label>'+
 (depth?'<label>Actual '+(m.partial?'head target':'deficit')+' (cm)<input type="number" min="0" max="60" step=".25" name="modelValue" value="'+esc(a.modelValue??(a.needsReview||a.loggedAt?'':Math.abs(m.next)))+'"></label>':'')+
 '<label class="field"><input type="checkbox" name="standardSet" '+(a.standardSet?'checked':'')+'>I checked the setup, grip and support. This is optional for matching sets.</label></section>'
}

function baselineSteps(form,items,update){
 const tests=[...form.querySelectorAll('.testitem')]
 const submit=form.querySelector('button.primary')
 const intro=[...form.children].filter(el=>el.matches('p:not(.caution),.tip'))
 const header=document.createElement('div'),footer=document.createElement('div')
 header.className='eyebrow'
 footer.innerHTML='<div class="line"><button type="button" class="btn">Back</button><button type="button" class="primary wide">Continue</button></div><div class="baselineReview"></div>'
 form.prepend(header)
 const info=form.querySelector(':scope > .path')
 ;(info||submit).before(footer)
 const [back,next]=footer.querySelectorAll('button'),review=footer.lastElementChild
 let page=0
 function draw(index){
  page=index
  form.dataset.step=String(index)
  if($('#baselineActions'))$('#baselineActions').hidden=!!index
  if(typeof studio!=='undefined')studio.saveDraft(form)
  const final=index===tests.length+1
  const label=final?'3 of 3 · Review':index?'2 of 3 · Test '+index+' of '+tests.length:'1 of 3 · Get ready'
  header.textContent=label
  intro.forEach(el=>el.hidden=!!index)
  if(index&&!final)header.textContent+=' · Stop before pain, grinding or form loss.'
  tests.forEach((test,i)=>test.hidden=index!==i+1)
  back.hidden=!index
  next.hidden=final
  submit.hidden=!final
  if(info)info.hidden=!final
  review.hidden=!final
  if(final){
   const results=update()
   review.innerHTML=items.map((t,i)=>{
    const a=results[t.key],issue=a.skip?'':testEvidenceIssue(t,a)
    const setup=t.name==='Box HSPU'?boxDescription({c:draft},t,a):typeof measureUI==='undefined'?'':measureUI.brief(t.name,a.setupValues)
    const label=a.skip?'Skipped':resultLabel(t,a)+' · '+a.date
    return '<button type="button" class="noteLink" data-review-test="'+i+'"><span><small>'+esc(label)+'</small><b>'+esc(t.name)+'</b>'+
     (!a.skip&&setup?'<span>'+esc(setup)+'</span>':'')+
     (issue?'<span class="reviewWarning">'+esc(issue)+'</span>':'')+
     '</span><span>Edit '+ic('next',16)+'</span></button>'
   }).join('')
   for(const link of review.querySelectorAll('[data-review-test]'))link.onclick=()=>{
    const i=+link.dataset.reviewTest
    draw(i+1)
    const details=tests[i].querySelector('.testMeasure')
    if(details&&testEvidenceIssue(items[i],results[items[i].key]))details.open=true
    tests[i].querySelector('input:not(:disabled)')?.focus({preventScroll:true})
   }
  }
  if(index)form.scrollIntoView({block:'start'})
 }
 back.onclick=()=>draw(page-1)
 next.onclick=()=>{
  if(!page&&typeof studio!=='undefined'&&!studio.requireSetup())return
  update()
  const invalid=tests[page-1]?.querySelector(':invalid')
  if(invalid){
   const details=invalid.closest('details')
   if(details)details.open=true
   return invalid.reportValidity()
  }
  draw(page+1)
 }
 form.addEventListener('submit',e=>{
  if(page<=tests.length){e.preventDefault();e.stopImmediatePropagation();next.click()}
 },true)
 form.addEventListener('invalid',e=>{
  const i=tests.indexOf(e.target.closest('.testitem'))
  if(i>=0&&i!==page-1)draw(i+1)
 },true)
 form.resumeStep=n=>draw(Math.max(0,Math.min(+n||0,tests.length+1)))
 draw(0)
}
