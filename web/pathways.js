// Actions on the open plan. None of these dialogs sends a Liftosaur update.
function savePath(next,message){
 if(!persist(next))return
 $('#dialog').close()
 render()
 toast(message)
}
function pathNumber(key,title,value,max=300,min=0,step=.25){
 return '<label>'+title+'<input required type="number" inputmode="decimal" name="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+esc(value??'')+'"></label>'
}
function consent(key,title){return '<label class="field"><input type="checkbox" required name="'+key+'">'+title+'</label>'}
// A legacy zero can mean either a fixed vest or no available load.
// Keep the hold until the athlete confirms what this installation supports.
function equipmentNotice(s,w){
 const items=movements(s,w)
 const active=items.map(t=>({t,a:bench(s,w,t)})).filter(({a})=>a&&!a.skip)
 const notes=[]
 const heavy=active.filter(({t})=>boxDay(t)).map(({t,a})=>boxVest(s.c,t,a)).filter(kg=>!(s.c.classic2?classic2VestAllowed:vestAllowed)(s,kg))
 if(s.c.classic2&&heavy.length)notes.push('<p>The saved +'+Math.max(...heavy)+' kg box test is unavailable. Check your vest minimum, balanced step and limit before retesting.</p><div class="coachActions"><button data-path="box">Box loads</button></div>')
 else if(heavy.length)notes.push('<p>Your saved box test uses +'+Math.max(...heavy)+' kg. The adjustable vest limit is '+(s.c.vestLimit||0)+' kg. Over-limit loads are held. If zero meant a fixed vest in your previous plan, choose Fixed vest. Otherwise enter your actual limit.</p><div class="coachActions"><button data-path="box">Box loads</button></div>')
 const pull=active.find(({t})=>isWeightedPull({n:t.name}))
 if(pull){
  const checks=[]
  if(!s.c.stationKg)checks.push('Enter the verified combined working limit for your installed station, including bodyweight. Leave it at zero if unknown.')
  if(safeGrip(pull.a.grip)==='Grip unconfirmed')checks.push('Confirm the grip used for your saved test.')
  if(checks.length)notes.push('<p>Weighted pulling and retests are on hold. '+checks.join(' ')+'</p><div class="coachActions"><button data-path="goals">Goal settings</button></div>')
 }
 return notes.length?'<section class="nextStep attention" role="status"><strong>Check equipment for your saved plan</strong>'+notes.join('')+'</section>':''
}
function pathPanel(s,w,days){
 if(!s.tests)return ''
 const active=activeStart(s),preview=blockStart(w)!==active
 const pull=['chin','pullup'].includes(s.c.pull)
 const tracks=movements(s,w)
 const paths=['pull','push'].filter(g=>returnStatus(s,g).mode)
 const missing=days.flatMap(d=>d.list).filter(x=>x.missingWeek&&x.s&&!x.replaced).map(x=>x.missingWeek)
 const pending=Object.keys(s.logs).filter(k=>!s.logs[k].joints&&blockStart(parseInt(k))===active&&!s.logs[k].workoutDate&&!s.logs[k].date&&!s.logs[k].loggedAt)
 const blocked=days.flatMap(d=>d.list).find(x=>x.untested&&/rating|limit|grip/.test(x.note))
 const push=!s.c.adaptive&&!s.c.classic2&&tracks.find(t=>t.name==='Wall HSPU partials')
 const test=push&&bench(s,w,push)
 const hint=push&&test&&!test.skip?reviewEvidence(s,push,active+4):null
 const status=paths.length?'Recovery active · '+paths.join(' and '):preview?'Viewing '+(w<active?'history':'a forecast'):pending.length?'Morning check due':blocked?'Check your equipment':missing.length?'Earlier work unlogged':(s.c.adaptive||s.c.classic2?adaptiveRecovery(s,w):recovery(w))?'Recovery week':s.c.classic2&&w===15?'Taper':'Your next step'
 const first=days.flatMap(d=>{
  const open=d.list.filter(x=>x.s&&(x.id||x.adaptive&&x.auxId)&&!s.logs[x.id||x.auxId]&&!x.replaced)
  if(classicExtras(s.c)&&typeof studio!=='undefined')studio.order(open,x=>x,s.c)
  return open.map(x=>d.day+' · '+x.n+' · '+dose(x))
 })[0]
 const message=paths.length?'Review symptoms before loading.':
  preview?'Week '+active+' starts the current block. Open it for live targets.':
  pending.length?'Finish the recovery check before increasing the workload.':
  blocked?blocked.note:missing.length?'W'+Math.min(...missing)+' is missing. Log the work or mark the missed day as Rest. The dose stays on hold.':
  (s.c.classic2?classic2Recovery(s,w):recovery(w))?(usesRangeSlots(s.c)&&!tracks.length?'Review your rep ranges and recovery. No max tests.':testScheduleText(s,w)):first||'Main work logged or held. Check the recovery notes below.'
 const badge=!preview&&hint&&!paths.length&&!recovery(w)?'<div class="depthTrack"><span>Wall HSPU · '+esc(signedWall(test.depth??s.c.block))+' · '+(test.full?'Full ROM confirmed':hint.qualifying+'/2 qualifying weeks')+'</span><span class="meter"><i style="width:'+Math.min(100,hint.qualifying*50)+'%"></i></span></div>':''
 return (preview?'':equipmentNotice(s,w)+pullNotice(s,w))+'<section class="nextStep'+(paths.length||blocked?' attention':'')+'"><div class="eyebrow">'+status+'</div><strong>'+esc(message)+'</strong>'+badge+
  '<div class="coachActions">'+(preview?'<button data-w="'+active+'">Active block</button>':pending.length?'<button data-log="'+pending[0]+'">Morning check</button>':missing.length?'<button data-w="'+Math.min(...missing)+'">Open W'+Math.min(...missing)+'</button>':'')+
  '<button data-path="recovery">Recovery</button><button data-path="goals">Goal settings</button>'+(pull&&!s.c.adaptive&&!s.c.classic2?'<button data-path="single">Pull-up goal</button>':'')+'</div></section>'
}
function goalSettings(){
 const original=state,s=structuredClone(state),c=s.c,wall=['wall','ninety'].includes(c.push),pull=['pullup','chin','general'].includes(c.pull)||c.adaptive&&c.pull!=='none'
 const wt=pull&&movements(s,activeStart(s)+3).find(t=>isWeightedPull({n:t.name}))
 const current=wt&&bench(s,activeStart(s)+3,wt)
 const confirmGrip=current&&!current.skip&&safeGrip(current.grip)==='Grip unconfirmed'
 const num=(k,t,max)=>pathNumber(k,t,c[k]||0,max)
 const adjustable=!c.adaptive&&!c.classic2&&effortGoals(c)
 const tracking=adjustable&&!!read(liveKey,null)
 show('Goal settings','<form id="goalSettings">'+
 (typeof studio!=='undefined'?studio.priorityPicker(s):'')+
 (adjustable?'<section class="brief effortSettings"><label class="field"><input type="checkbox" name="effortAdjustments" '+(s.effortAdjustments===true?'checked ':'')+(tracking?'disabled ':'')+'>Effort adjustments</label>'+
  '<p>Use your recent sets to adjust open HSPU and weighted pull-up sessions. Repeat a changed setup, make the last set optional after two late fades, or lower a heavy start by one step.</p>'+
  '<p>Log first and last reps in reserve (RIR) and confirm recovery. Effort changes need two comparable workouts at least seven days apart. Your completed workouts stay intact.</p>'+
  (tracking?'<p role="status">Finish your saved workout before changing this setting.</p>':'')+'</section>':'')+
 (wall?'<h3>Wall depth</h3><p>Measure from your hand surface to the head target. After the floor, use a stable elevated hand position. Enter only a height with full lockout clearance and a safe exit. Leave both at 0 to stop at the floor.</p><div class="testfields">'+num('handHeight','Hand surface above floor (cm)',60)+num('wallLimit','Maximum usable deficit (cm)',60)+'</div><p>Example · On 10 cm handles a 9 cm head target gives a 1 cm deficit. '+(c.classic2?'Keep the test height fixed while training at the prescribed heights.':'Progress at most 1 cm per review.')+' Shoulder level must be verified separately.</p>'+
 '<h3>Box setup</h3><p>Keep foot position, hand spacing and the bottom target consistent. Editing these notes changes which logged box sessions count for progression. Mark Setup changed when they differ.</p><label>Repeatable setup notes<textarea rows="1" class="expandField" name="boxSetup" maxlength="160" placeholder="Foot height and position, hand spacing, scale reference">'+esc(s.boxSetup||'')+'</textarea></label>':'')+
 (pull?'<h3>Pulling station</h3>'+(confirmGrip?'<p>Identify the setup actually used for your current test. Leave blank if unsure.</p>'+gripField(wt,''):'')+num('stationKg','Verified combined working limit (kg)',600)+'<p>Use a limit confirmed for weighted pulling on this installed setup. This includes bodyweight. Set 0 if unverified. Weighted work stays on hold until confirmed.</p>':'')+
 (wall?'<h3>Vest</h3>'+num('vestLimit','Active vest limit in kg · Enter 0 for bodyweight only',40)+(c.classic2?classic2VestFields(c):''):'')+
 (c.push==='dip'?'<h3>Dip station</h3><label>Bar type and width<textarea rows="1" class="expandField" maxlength="80" name="dipSetup" placeholder="Parallel bars, 55 cm">'+esc(c.dipSetup||'')+'</textarea></label>'+num('dipLimit','Verified dip limit, bodyweight plus load (kg)',600)+'<p>This limit is independent of the pull-up station. Leave 0 to pause weighted dips.</p>':'')+
 (usesRangeSlots(c)?'<h3>Training priorities</h3><p>'+esc(adaptiveDescription(c))+'</p>'+adaptiveRaiseSetting(c):'<h3>Accessory volume</h3><label>Weekly approach<select name="accessoryVolume">'+[['smart','Adaptive · Start lower, earn extra sets'],['low','Lower · Keep the starting volume'],['full','Full · Use the original allocation']].map(([k,v])=>opt(k,v,c.accessoryVolume||'smart')).join('')+'</select></label><p>'+(c.days>=3?'Days 1 and 3 each start with up to 2 lateral sets, 2 triceps sets and 1 curl set when enabled. ':'')+'Two recovered weeks of each slot and its main work unlock extra volume in Adaptive. Recovery overrides still apply.</p>')+
 '<p role="alert" id="goalError"></p><button class="primary wide">Save settings</button></form>')
 if(typeof studio!=='undefined')studio.previewPriority(s)
 $('#goalSettings').onsubmit=e=>{
  e.preventDefault()
  const z=Object.fromEntries(new FormData(e.target))
  if(+z.wallLimit>+z.handHeight){$('#goalError').textContent='The usable deficit cannot exceed hand height.';return}
  if(state!==original){$('#goalError').textContent='Your plan changed. Reopen Goal settings.';return}
  if(adjustable&&!tracking){
   if(read(liveKey,null)){$('#goalError').textContent='Finish your saved workout before changing settings.';return}
   if(s.effortAdjustments!=null||'effortAdjustments' in z)s.effortAdjustments='effortAdjustments' in z
  }
  if('vestLimit' in z&&+z.vestLimit!==c.vestLimit)c.vestCapSet=true
  if('dipSetup' in z)c.dipSetup=z.dipSetup.trim()
  if(e.target.elements.vestAdjust)c.vestAdjust=z.vestAdjust=e.target.elements.vestAdjust.checked
  for(const key of ['handHeight','wallLimit','stationKg','vestLimit','vestStep','vestMin','vestChange','dipLimit'])if(key in z)c[key]=+z[key]
  if(confirmGrip&&z.grip){
   const log=s.tests[current.week],key=log[wt.key]?wt.key:wt.name+' • '+wt.setup
   if(log[key])log[key].grip=z.grip
  }
  if(['pull','push','balanced'].includes(z.priority)){
   if(read(liveKey,null)&&z.priority!==(c.priority||'balanced')){$('#goalError').textContent='Finish your open workout before reordering.';return}
   c.priority=z.priority
  }
  if('accessoryVolume' in z)c.accessoryVolume=z.accessoryVolume
  if('raiseSets' in z){
   if(read(liveKey,null)&&+z.raiseSets!==c.raiseSets){$('#goalError').textContent='Finish the active workout before changing volume.';return}
   c.raiseSets=+z.raiseSets
  }
  if('boxSetup' in z)s.boxSetup=z.boxSetup.trim()
  if(!persist(s)){$('#goalError').textContent='Could not save. Check device storage before trying again.';return}
  for(const key of ['priority','raiseSets','handHeight','wallLimit','stationKg','accessoryVolume','dipSetup','dipLimit','vestLimit','vestCapSet','vestStep','vestMin','vestChange','vestAdjust'])if(key in z)draft[key]=c[key]
  $('#dialog').close();render();toast('Updated open sessions')
 }
}
// A saved cycle can have a pull goal without any result for it. Add only
// the missing test at the current week, leaving all other tracks intact.
function missingPull(s,w){
 if(!s.tests||s.c.pull==='none'||blockStart(w)!==activeStart(s))return
 return movements(s,w).find(t=>recoveryGroup(t.name)==='pull'&&!bench(s,activeStart(s)+3,t))
}
function pullNotice(s,w){
 const t=missingPull(s,w)
 if(!t||returnStatus(s,'pull').mode)return ''
 return '<section class="nextStep attention"><strong>'+esc(t.name)+' · Add a baseline</strong><p>Enter one matching result to set your pulling targets. Your current week and other lifts stay in place.</p>'+
  '<div class="coachActions"><button data-path="pullTest">Add pulling baseline</button></div></section>'
}
function pullTestDialog(){
 const original=state,s=structuredClone(state),w=s.week,start=activeStart(s),t=missingPull(s,w)
 if(!t||returnStatus(s,'pull').mode)return
 if(read(liveKey,null))return show('Workout in progress','<p>Finish your open workout before adding a baseline.</p>')
 const weighted=isWeightedPull({n:t.name}),today=localDate()
 show('Add pulling baseline','<form id="pullBaseline"><h3>'+esc(t.name)+'</h3>'+
  '<p>'+esc(weighted?'Aim for 5–8 clean reps at a fixed added load. Record the reps you completed.':t.setup)+'</p>'+
  '<p>Use a recent matching result or test on a fresh day. Stop before grinding, pain or form loss.</p>'+
  '<div class="testfields">'+pathNumber('max',t.seconds?'Clean seconds':'Clean reps','',weighted?999:t.seconds?600:100,weighted?1:t.seconds?4:2,1)+
  (weighted?pathNumber('kg','Added kg','',200,.25)+gripField(t,'')+pathNumber('stationKg','Verified station limit including bodyweight (kg)',s.c.stationKg||'',600,.25):'')+
  '<label>Test date<input required type="date" name="date" max="'+today+'" value="'+today+'"></label></div>'+
  (typeof measureUI!=='undefined'?measureUI.testFields(s,t,w,null):'')+
  '<p role="alert" id="pullError"></p><button class="primary wide">Save baseline for week '+w+'</button></form>')
 const form=$('#pullBaseline')
 form.onsubmit=e=>{
  e.preventDefault()
  const fail=text=>{$('#pullError').textContent=text}
  if(state!==original||read(liveKey,null))return fail('Your plan changed. Reopen this test after finishing any open workout.')
  const f=new FormData(form),a={max:+f.get('max'),date:f.get('date')}
  if(!a.date||a.date>localDate())return fail('Check the test date.')
  if(testDensity(s,a.date).past>=2)return fail('Two tests already share this date. Use a fresh result from another day.')
  if(weighted){
   Object.assign(a,{grip:f.get('grip'),kg:+f.get('kg'),bw:bodyAt(s,w)})
   s.c.stationKg=+f.get('stationKg')
   if(!a.grip)return fail('Select the tested grip.')
   if(!pullAllowed(s,w,a.kg))return fail('The combined load exceeds your station limit.')
  }
  if(typeof measureUI!=='undefined'){
   measureUI.readTest(form,t,a)
   const issue=measureUI.issue(s,t,a)
   if(issue){form.querySelector('.testMeasure').open=true;return fail(issue)}
  }
  ;(s.tests[w]??={})[t.key]=a
  // Block four would otherwise look for this new lift in week twelve
  // and treat its previously missing result as a skipped test.
  ;((s.reviews??={})[start]??={})[t.key]={stage:0,action:'Build',adaptive:start===13,reason:'Starting targets from the first measured baseline.'}
  // In a test week the result just entered also fills that visit. Keep
  // recovery unconfirmed until the athlete records the actual response.
  if([4,8,16].includes(w)){
   const visit=sessionWeek(s,w).flatMap(d=>d.benchmarks).find(b=>b.t.key===t.key)
   if(visit&&!visit.record&&!s.imported?.[visit.id])saveBenchmark(s,visit.id,visit,w,benchmarkRecord(s,t,w,a))
  }
  if(!persist(s))return
  if(weighted&&draft.pull===s.c.pull)draft.stationKg=s.c.stationKg
  $('#dialog').close()
  render()
  toast('Pulling baseline saved')
 }
}
function recoveryDialog(){
 const s=structuredClone(state)
 const paths=['pull','push'].map(g=>({g,...returnStatus(s,g)})).filter(p=>p.mode)
 const affected=paths.map(p=>{
  if(p.g==='pull')return '<section class="brief"><b>Pulling paused</b><p>You reported symptoms. Keep the pause while you need it.</p>'+
   '<form data-release="pull"><button class="btn wide">Resume regular pulling</button></form></section>'
  const can=p.mode==='return'&&p.days>=2&&!p.pending
  return '<section class="brief"><b>Pressing · '+(p.mode==='pause'?'Paused':'Protected return')+'</b><p>'+p.days+'/2 comfortable days with next-morning checks. Stop if symptoms recur. Check related exercises separately.</p>'+
   (can?'<form data-release="push">'+consent('cleared','Cleared for regular practice and comfortable at the selected setup. Start with a lighter session.')+'<button class="btn wide">Begin lighter re-entry</button></form>':
    '<p>'+(p.pending?'Complete your pending morning checks.':p.mode==='pause'?'When comfortable and cleared, use Review pause on the affected exercise for one assisted return set.':'Repeat a comfortable assisted set on a separate day before considering a change.')+'</p>')+'</section>'
 }).join('')
 show('Recovery','<p>High discomfort (5/10 or more), unusual symptoms or a worse next morning pause the affected group. Stop provoking work and get clinical advice for persistent or worsening symptoms.</p>'+affected+
  (!paths.length?'<p>No symptom-related pauses. Use Light or Rest on each day for temporary changes.</p>':''))
 document.querySelectorAll('[data-release]').forEach(form=>form.onsubmit=e=>{
  e.preventDefault()
  const g=form.dataset.release,p=returnStatus(s,g)
  if(!p.mode||g==='push'&&(p.mode!=='return'||p.days<2||p.pending))return
  ;(s.releases??={})[g]={event:p.event,after:p.latest,token:p.token}
  savePath(s,g==='pull'?'Pulling resumed':'Re-entry scheduled · Keep a comfortable reserve')
 })
}
function singleDialog(){
 const s=structuredClone(state),c=s.c,start=activeStart(s),end=start+3,offer=peakOffer(s,start)
 const goal=+(bodyAt(s,s.week)*c.target/100).toFixed(2)
 const peak=s.peaks?.[start],t=offer.t
 const canTest=peak&&t&&singleGate(s,t,end)&&pullAllowed(s,end,+(bodyAt(s,end)*c.target/100).toFixed(2))
 const history=(s.singles||[]).filter(a=>a.grip===targetGrip(c))
 const days=testDays(s),crowded=a=>a.cluster||days.get(a.date)?.size>2
 const best=history.filter(a=>!crowded(a)).sort((a,b)=>b.kg/b.bw-a.kg/a.bw)[0]
 const booked=days.get(localDate())?.size||0
 show('Pull-up goal','<section class="brief"><div class="eyebrow">'+targetGrip(c)+'</div><b>+'+goal+' kg × 1 · '+c.target+'% of '+bodyAt(s,s.week)+' kg</b><p>'+(best?'Best verified single · +'+best.kg+' kg at '+best.bw+' kg'+(best.kg*100>=best.bw*c.target?' · Goal reached':''):'No verified single recorded.')+'</p></section>'+
 '<p>A goal single is separate from the 5–8 rep benchmark. It never replaces your working test.</p>'+
 (booked?'<p class="caution">'+booked+' tests recorded today. Plan a goal single for a fresh day.</p>':'')+
 '<h3>Single preparation</h3><p>Optional four weeks · Reduced volume, submaximal singles on the strength day, a taper and a recovery check. This replaces the regular pulling retest. No automatic maximum attempt.</p>'+
 (peak?'<section class="brief"><b>Active · W'+start+'–'+end+'</b><p>'+(canTest?'All preparation sessions confirmed. Only consider a single on a separate fresh day after recovery, with the verified station and same grip.':'Goal attempt deferred. Confirm all three training weeks, load, setup and recovery. No missed singles to make up.')+'</p></section><button id="cancelPeak" class="btn wide">End preparation</button>':
 '<p>'+offer.reason+'</p>'+(offer.eligible?'<form id="startPeak">'+consent('ready','Same setup, comfortable pulling and ready for submaximal singles.')+'<button class="primary wide">Prepare for a single</button></form>':''))+
 '<h3>Log a completed strict single</h3><form id="singleRecord"><div class="testfields">'+pathNumber('bw','Bodyweight (kg)',bodyAt(s,s.week),250,30,.1)+pathNumber('kg','Added kg',null,300,.25)+'</div><label>Test date<input type="date" name="date" max="'+localDate()+'" required></label>'+
 consent('strict','Completed on a verified station using the target grip, full hang to chin above the bar, no kick or swing and normal next-morning recovery.')+'<button class="btn wide">Save completed single</button></form>'+
 history.slice(-5).reverse().map(a=>'<p>'+esc(a.date)+' · +'+a.kg+' kg at '+a.bw+' kg · '+ +(100*a.kg/a.bw).toFixed(1)+'%'+(crowded(a)?' · Review test spacing · Excluded from best single':'')+'</p>').join(''))
 if($('#startPeak'))$('#startPeak').onsubmit=e=>{
  e.preventDefault()
  if(!peakOffer(s,start).eligible)return
  ;(s.peaks??={})[start]={key:t.key,target:offer.target}
  savePath(s,'Single preparation enabled')
 }
 if($('#cancelPeak'))$('#cancelPeak').onclick=()=>{delete s.peaks[start];savePath(s,'Single preparation ended')}
 $('#singleRecord').onsubmit=e=>{
  e.preventDefault()
  const f=new FormData(e.target),date=f.get('date'),grip=targetGrip(c)
  if(!date||date>=localDate())return saveProblem('Confirm recovery on a later day.')
  if(returnStatus(s,'pull').mode||+f.get('bw') + +f.get('kg')>+s.c.stationKg)return saveProblem('Check the recovery pause and the combined station limit before recording a verified single.')
  const cluster=testDensity(s,date,['single-'+grip]).excess
  if(cluster&&!confirm('More than two tests share this date. Keep the attempt in history for review without credit toward the goal?'))return
  const row={date,grip,kg:+f.get('kg'),bw:+f.get('bw')}
  if(cluster)row.cluster=true
  s.singles=[...(s.singles||[]).filter(a=>a.date!==date||a.grip!==grip),row]
  savePath(s,cluster?'Single saved for review':'Verified single recorded')
 }
}
function adaptiveRaiseSetting(c){
 if(adaptiveSpecialization(c))return '<p class="detail"><b>Week 1</b> · Start with 4 sets each for biceps, triceps and side delts, plus 2 for rear delts.</p>'+
  '<p class="detail"><b>By week 5</b> · Build to 7 weekly sets each for biceps and triceps, 10 for side delts and 5 for rear delts. On loading weeks, leave 0–1 clean reps in reserve on the final isolation set.</p>'
 if(!adaptiveFocus(c).some(k=>['shoulders','sideDelts'].includes(k))||!['wall','dip','general'].includes(c.push)||['lever','one'].includes(c.pull))return ''
 return '<label>Side raises per loading week<select name="raiseSets">'+
  opt(4,'Four sets',c.raiseSets||4)+opt(6,'Up to six after week 4',c.raiseSets)+'</select></label>'+
  '<p>Only add sets if recovered and already comfortable at this volume. Keep four while they work.</p>'
}
