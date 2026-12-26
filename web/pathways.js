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
 const heavy=active.filter(({t})=>boxDay(t)).map(({t,a})=>boxVest(s.c,t,a)).filter(kg=>!vestAllowed(s,kg))
 if(heavy.length)notes.push('<p>Your saved box test uses +'+Math.max(...heavy)+' kg. The adjustable vest limit is '+(s.c.vestLimit||0)+' kg. Over-limit loads are held. If zero meant a fixed vest in your previous plan, choose Fixed vest. Otherwise enter your actual limit.</p><div class="coachActions"><button data-path="box">Box loads</button></div>')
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
 const push=tracks.find(t=>t.name==='Wall HSPU partials')
 const test=push&&bench(s,w,push)
 const hint=push&&test&&!test.skip?reviewEvidence(s,push,active+4):null
 const status=paths.length?'Recovery active · '+paths.join(' and '):preview?'Viewing '+(w<active?'history':'a forecast'):pending.length?'Morning check due':blocked?'Check your equipment':missing.length?'Earlier work unlogged':recovery(w)?'Recovery week':'Your next step'
 const first=days.flatMap(d=>d.list.filter(x=>x.s&&x.id&&!s.logs[x.id]&&!x.replaced).map(x=>d.day+' · '+x.n+' · '+dose(x)))[0]
 const message=paths.length?'Review symptoms before loading. A return set cannot restore heavy targets.':
  preview?'Week '+active+' starts the current block. Open it for live targets.':
  pending.length?'Finish the recovery check before increasing the workload.':
  blocked?blocked.note:missing.length?'W'+Math.min(...missing)+' is missing. Log the work or mark the missed day as Rest. The dose stays on hold.':
  recovery(w)?testScheduleText(s,w):first||'Main work logged or held. Check the recovery notes below.'
 const badge=!preview&&hint&&!paths.length&&!recovery(w)?'<div class="depthTrack"><span>Wall HSPU · '+esc(signedWall(test.depth??s.c.block))+' · '+(test.full?'Full ROM confirmed':hint.qualifying+'/2 qualifying weeks')+'</span><span class="meter"><i style="width:'+Math.min(100,hint.qualifying*50)+'%"></i></span></div>':''
 return (preview?'':equipmentNotice(s,w)+elbowBanner(s))+'<section class="nextStep'+(paths.length||blocked?' attention':'')+'"><div class="eyebrow">'+status+'</div><strong>'+esc(message)+'</strong>'+badge+
  '<div class="coachActions">'+(preview?'<button data-w="'+active+'">Active block</button>':pending.length?'<button data-log="'+pending[0]+'">Morning check</button>':missing.length?'<button data-w="'+Math.min(...missing)+'">Open W'+Math.min(...missing)+'</button>':'')+
  '<button data-path="recovery">Recovery</button><button data-path="goals">Goal settings</button>'+(pull?'<button data-path="single">Pull-up goal</button>':'')+'</div></section>'
}
function goalSettings(){
 const original=state,s=structuredClone(state),c=s.c,wall=['wall','ninety'].includes(c.push),pull=['pullup','chin'].includes(c.pull)
 const wt=pull&&movements(s,activeStart(s)+3).find(t=>isWeightedPull({n:t.name}))
 const current=wt&&bench(s,activeStart(s)+3,wt)
 const confirmGrip=current&&!current.skip&&safeGrip(current.grip)==='Grip unconfirmed'
 const num=(k,t,max)=>pathNumber(k,t,c[k]||0,max)
 const adjustable=effortGoals(c,s.pullStart)
 const tracking=adjustable&&!!read(liveKey,null)
 show('Goal settings','<form id="goalSettings">'+
 (typeof studio!=='undefined'?studio.priorityPicker(s):'')+
 (adjustable?'<section class="brief effortSettings"><label class="field"><input type="checkbox" name="effortAdjustments" '+(s.effortAdjustments===true?'checked ':'')+(tracking?'disabled ':'')+'>Effort adjustments</label>'+
  '<p>Use your recent sets to adjust open HSPU and weighted pull-up sessions. Repeat an unconfirmed setup, make the last set optional after two late fades, or lower a heavy start by one step.</p>'+
  '<p>Log first and last reps in reserve (RIR) and confirm recovery. Effort changes need two comparable workouts at least seven days apart. Your completed workouts stay intact.</p>'+
  (tracking?'<p role="status">Finish your saved workout before changing this setting.</p>':'')+'</section>':'')+
 (wall?'<h3>Wall depth</h3><p>Measure from your hand surface to the head target. After the floor, use a stable elevated hand position. Enter only a height with full lockout clearance and a safe exit. Leave both at 0 to stop at the floor.</p><div class="testfields">'+num('handHeight','Hand surface above floor (cm)',60)+num('wallLimit','Maximum usable deficit (cm)',60)+'</div><p>Example · On 10 cm handles a 9 cm head target gives a 1 cm deficit. Progress at most 1 cm per review. Shoulder level must be verified separately.</p>'+
 '<h3>Box setup</h3><p>Keep foot position, hand spacing and the bottom target consistent. Editing these notes changes which logged box sessions count for progression. Leave setup confirmation unchecked when they differ.</p><label>Repeatable setup notes<textarea rows="1" class="expandField" name="boxSetup" maxlength="160" placeholder="Foot height and position, hand spacing, scale reference">'+esc(s.boxSetup||'')+'</textarea></label>':'')+
 (pull?'<h3>Pulling station</h3>'+(confirmGrip?'<p>Identify the setup actually used for your current test. Leave blank if unsure.</p>'+gripField(wt,''):'')+num('stationKg','Verified combined working limit (kg)',600)+'<p>Use a limit confirmed for weighted pulling on this installed setup. This includes bodyweight. Set 0 if unverified. Weighted work stays on hold until confirmed.</p>':'')+
 (wall?'<h3>Vest</h3>'+num('vestLimit','Active vest limit in kg · Enter 0 for bodyweight only',40):'')+
 (c.push==='dip'?'<h3>Dip station</h3><label>Bar type and width<textarea rows="1" class="expandField" maxlength="80" name="dipSetup" placeholder="Parallel bars, 55 cm">'+esc(c.dipSetup||'')+'</textarea></label>'+num('dipLimit','Verified dip limit, bodyweight plus load (kg)',600)+'<p>This limit is independent of the pull-up station. Leave 0 to pause weighted dips.</p>':'')+
 '<h3>Accessory volume</h3><label>Weekly approach<select name="accessoryVolume">'+[['smart','Adaptive · Start lower, earn extra sets'],['low','Lower · Keep the starting volume'],['full','Full · Use the original allocation']].map(([k,v])=>opt(k,v,c.accessoryVolume||'smart')).join('')+'</select></label><p>'+(c.days>=3?'Days 1 and 3 each start with up to 2 lateral sets, 2 triceps sets and 1 curl set when enabled. Curls stay off during pulling rehab. ':'')+'Two recovered weeks of each slot and its main work unlock extra volume in Adaptive. Recovery overrides still apply.</p>'+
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
  for(const key of ['handHeight','wallLimit','stationKg','vestLimit','dipLimit'])if(key in z)c[key]=+z[key]
  if(confirmGrip&&z.grip){
   const log=s.tests[current.week],key=log[wt.key]?wt.key:wt.name+' • '+wt.setup
   if(log[key])log[key].grip=z.grip
  }
  if(['pull','push','balanced'].includes(z.priority)){
   if(read(liveKey,null)&&z.priority!==(c.priority||'balanced')){$('#goalError').textContent='Finish your open workout before reordering.';return}
   c.priority=z.priority
  }
  c.accessoryVolume=z.accessoryVolume
  if('boxSetup' in z)s.boxSetup=z.boxSetup.trim()
  if(!persist(s)){$('#goalError').textContent='Could not save. Check device storage before trying again.';return}
  for(const key of ['priority','handHeight','wallLimit','stationKg','accessoryVolume','dipSetup','dipLimit','vestLimit','vestCapSet'])if(key in z)draft[key]=c[key]
  $('#dialog').close();render();toast('Updated open sessions')
 }
}
function returnEvidence(s,next){
 const stage=returnStepAt(s,next)
 let start=1
 for(const n of Object.keys(s.returnStages||{}))if(+n<=next)start=Math.max(start,+n)
 const history=facts(s,start,next-1)
 const pause=history.findLastIndex(r=>r.v==='Pause'&&recoveryGroup(r.n)==='pull')
 const rows=history.slice(pause+1).filter(r=>r.a.snapshot?.rehab&&r.a.snapshot.step===stage)
 const days=new Set()
 for(const r of rows){
  if(r.v!=='Progress'||r.a.easy||r.a.resumed||s.evidenceVersion===2&&(!recoveryConfirmed(r.a)||!r.a.actual?.trim()))days.clear()
  else days.add(r.a.workoutDate||r.day)
 }
 return {stage,days:days.size,pending:rows.some(r=>!r.a.joints)}
}
function recoveryDialog(){
 const s=structuredClone(state),c=s.c,next=nextOpenWeek(s),end=activeStart(s)+3
 const {stage,days,pending}=returnEvidence(s,next)
 const paths=['pull','push'].map(g=>({g,...returnStatus(s,g)})).filter(p=>p.mode)
 const affected=paths.map(p=>{
  const label=p.g==='pull'?'Pulling':'Pressing'
  const can=!elbowHold(s)&&p.mode==='return'&&p.days>=2&&!p.pending
  return '<section class="brief"><b>'+label+' · '+(p.mode==='pause'?'Paused':'Protected return')+'</b><p>'+p.days+'/2 comfortable days with next-morning checks. Stop if symptoms recur. Check related exercises separately.</p>'+
   (can?'<form data-release="'+p.g+'">'+consent('cleared','Cleared for regular practice and comfortable at the selected setup. Start with a lighter session. Weighted pulls also require a second unloaded session with normal recovery.')+'<button class="btn wide">Begin lighter re-entry</button></form>':
    '<p>'+(p.pending?'Complete your pending morning checks.':p.mode==='pause'?'When comfortable and cleared, use Review pause on the affected exercise for one assisted return set.':'Repeat a comfortable assisted set on a separate day before considering a change.')+'</p>')+'</section>'
 }).join('')
 const rehab=inReturn(s,Math.min(next,end))
 const regular=['pullup','chin'].includes(c.pull)
 const canStep=!elbowHold(s)&&!pending&&!paths.some(p=>p.g==='pull')&&(stage===0||days>=2)
 const canJoin=stage===4&&canStep&&regular&&next<end&&c.stationKg>0&&activeStart(s)<13
 const joinLift=canJoin?movements({...s,pullStart:next},next).find(t=>isWeightedPull({n:t.name})):null
 show('Recovery',elbowBanner(s,true)+'<p>High discomfort (5/10 or more), unusual symptoms or a worse next morning pause the affected group. This is a conservative planning rule. Stop provoking work and get clinical advice for persistent or worsening symptoms.</p>'+affected+
 (rehab?'<h3>Return to pulling</h3><p>'+returnLabels[stage]+'</p><p>'+(stage===0?elbowCheck+' This optional check does not clear you for loaded pulling. Seek urgent medical advice for new numbness, tingling or sudden weakness.':days+' comfortable days logged. Stop if symptoms return.')+'</p><p>Changes affect open weeks and leave pressing history intact.</p>'+
 (next>end?'<p>Review the current block first.</p>':'<form id="stageForm"><label>Stage from W'+next+'<select name="step">'+returnLabels.map((t,j)=>'<option value="'+j+'" '+(stage===j?'selected':'')+(j>stage&&(!canStep||j>stage+1)?' disabled':'')+'>'+t+'</option>').join('')+'</select></label>'+
 '<p>Choose an easier stage at any time. '+(stage===0?'Only start light cable pulls when cleared for loading.':'Advance after two comfortable days with normal next-morning checks.')+'</p>'+consent('ready','This stage is within my return plan.')+'<button class="btn wide">Save pulling stage</button></form>')+
 (canJoin?'<form id="joinForm"><h3>Resume regular weighted pulling</h3><p>Use one recent 5–8 rep test on '+targetGrip(c)+'. Keep the two return-day slots until the next cycle. No automatic curls.</p><div class="testfields">'+pathNumber('max','Clean reps',null,8,5,1)+pathNumber('kg','Added kg',null,200,.25,.25)+'</div><label>Test date<input type="date" name="date" required max="'+localDate()+'"></label>'+(joinLift&&typeof measureUI!=='undefined'?measureUI.testFields(s,joinLift,next,{grip:targetGrip(c)}):'')+consent('ok','Cleared for loading, strict test with this grip, station verified and comfortable the next morning.')+'<p id="joinError" role="alert"></p><button class="primary wide">Use this test from W'+next+'</button></form>':
 (stage===4&&regular?'<p>Regular pulling needs two comfortable days, a verified station in Goal settings and an open loading week in blocks 1–3.</p>':'')):'')+
 (!paths.length&&!rehab?'<p>No symptom-related pauses. Use Light or Rest on each day for temporary changes.</p>':''))
 $('#openElbow').onclick=()=>elbowDialog()
 document.querySelectorAll('[data-release]').forEach(form=>form.onsubmit=e=>{
  e.preventDefault()
  const g=form.dataset.release,p=returnStatus(s,g)
  if(p.mode!=='return'||p.days<2||p.pending)return
  ;(s.releases??={})[g]={event:p.event,after:p.latest,token:p.token}
  savePath(s,'Re-entry scheduled · Keep a comfortable reserve')
 })
 if($('#stageForm'))$('#stageForm').onsubmit=e=>{
  e.preventDefault()
  const step=+new FormData(e.target).get('step')
  if(step>stage&&(!canStep||step!==stage+1))return
  if(step!==stage){
   const stages=s.returnStages??={}
   for(const w of Object.keys(stages))if(+w>=next)delete stages[w]
   stages[next]=step
  }
  savePath(s,'Return stage saved')
 }
 if($('#joinForm'))$('#joinForm').onsubmit=e=>{
  e.preventDefault()
  const f=new FormData(e.target),kg=+f.get('kg')
  if(!f.get('date')||f.get('date')>=localDate()){$('#joinError').textContent='Confirm recovery on a later day.';return}
  if(!canJoin||!pullAllowed(s,next,kg)){$('#joinError').textContent='Check your combined station limit.';return}
  if(!joinLift)return
  const t=joinLift,result={max:+f.get('max'),kg,bw:bodyAt(s,next),date:f.get('date'),grip:targetGrip(c)}
  if(testDensity(s,result.date).past>=2){$('#joinError').textContent='Two tests already share this date. Use a fresh test on a separate day.';return}
  if(typeof measureUI!=='undefined'){
   measureUI.readTest(e.target,t,result)
   const issue=measureUI.issue(s,t,result)||testEvidenceIssue(t,result)
   if(issue){e.target.querySelector('.testMeasure').open=true;$('#joinError').textContent=issue;return}
  }
  s.pullStart=next
  ;(s.tests[next]??={})[t.key]=result
  ;(s.reviews??={})[blockStart(next)]??={}
  s.reviews[blockStart(next)][t.key]={stage:0,action:'Build',reason:'Re-enter from a verified benchmark with a lighter first session.'}
  s.week=next
  savePath(s,'Verified pulling benchmark saved')
 }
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
  if(returnStatus(s,'pull').mode||elbowHold(s)||+f.get('bw') + +f.get('kg')>+s.c.stationKg)return saveProblem('Check the recovery pause and the combined station limit before recording a verified single.')
  const cluster=testDensity(s,date,['single-'+grip]).excess
  if(cluster&&!confirm('More than two tests share this date. Keep the attempt in history for review without credit toward the goal?'))return
  const row={date,grip,kg:+f.get('kg'),bw:+f.get('bw')}
  if(cluster)row.cluster=true
  s.singles=[...(s.singles||[]).filter(a=>a.date!==date||a.grip!==grip),row]
  savePath(s,cluster?'Single saved for review':'Verified single recorded')
 }
}

const elbowUrgent='Stop training and seek urgent medical care for a sudden pop with injury, major swelling, a hot red elbow with fever, new numbness, tingling or weakness, severe pain or inability to move the arm.'
function elbowBanner(s,more=false){
 const p=s.elbow
 if(!p&&!more&&!inReturn(s,s.week))return ''
 const status=p?elbowStatus(p,localDate(),Date.now()):'new'
 const title=p?.q.screen==='urgent'?'Stop training · Seek urgent care':({new:'Set up your elbow routine',paused:'Paused · Review symptoms',check:'Morning check due',rest:'Recovery interval',logged:'Logged · Check tomorrow',due:p&&p.level>=0?elbowDoses[p.level][0]+' · '+elbowDoses[p.level][1]:''})[status]
 if(p&&!more&&status!=='paused'&&p.q.screen!=='urgent'){
  const hold=elbowHold(s)?' · No pulls or curls':''
  return '<details class="brief elbowShort"><summary>Elbow · '+esc(status==='due'?elbowDoses[p.level][0]:title)+hold+'</summary>'+
   (status==='due'?'<p>'+esc(title)+'</p>':'')+
   (p.q.pull==='graded'&&status==='due'&&!sportGate(s,p)?'<p>'+esc(sportPulls[p.sport].slice(0,2).join(' · '))+'</p>':'')+
   '<button class="btn wide" data-path="elbow">Open elbow plan</button></details>'
 }
 return '<section class="brief"><div class="eyebrow">Inner elbow</div><strong>'+title+'</strong><p>'+(elbowHold(s)?'Regular pulls and curls held. ':'')+(p?.q.pull==='graded'&&status==='due'&&!sportGate(s,p)?sportPulls[p.sport].slice(0,2).join(' · '):p?'':'Use your current symptoms and band tolerance.')+'</p><button class="btn wide" '+(more?'id="openElbow"':'data-path="elbow"')+'>'+(p?'Open elbow plan':'Start elbow check')+'</button></section>'
}
function elbowSelect(key,title,choices){
 return '<label>'+title+'<select required name="'+key+'"><option value="">Choose…</option>'+Object.entries(choices).map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label>'
}
function elbowSave(p,prior){
 if(state.elbow!==prior)return alert('Your plan changed. Reopen the elbow check.')

 const next={...state,elbow:p}
 if(!persist(next))return alert('Could not save. Check storage and reload.')
 render()
 elbowDialog()
}
function elbowScreen(){
 const old=state.elbow
 show('Inner elbow check','<form id="elbowScreen"><p>Use what you already know. Skip provocative tests. This screen cannot diagnose golfer’s elbow. Your clinician’s restrictions come first.</p><p class="caution">'+elbowUrgent+'</p>'+
 elbowSelect('screen','What fits today?', {urgent:'Any urgent sign above',review:'Pain at rest, swelling, recent injury, other pain or unsure',restricted:'Advised to avoid resistance',clear:'Only local inner elbow pain with load, or pain-free'})+
 '<div id="elbowMore" hidden><div class="testfields">'+elbowSelect('side','Side',{Left:'Left',Right:'Right',Both:'Both · use worse side'})+pathNumber('pain','Peak pain with load · 0–10',null,10,0,1)+'</div>'+
 elbowSelect('duration','How long?', {recent:'Under 3 weeks',long:'3 weeks or longer / recurring'})+
 elbowSelect('response','After your usual activity',{stable:'Back to baseline within 30 min and next morning',unknown:'Unknown / no recent loading',worse:'Lingers, worse next day or getting worse'})+
 elbowSelect('tolerance','Highest comfortable wrist work, including next morning',{unknown:'Unknown / none tried',hold:'Gentle static wrist curl',lower:'Slow assisted lowering with light resistance'})+
 elbowSelect('pull','Pulling and shoulder status',{wait:'Wrist work only · unsure or not cleared',graded:'Graded pulling · cleared for light exercise',ready:'Cleared for regular training and symptom-free'})+
 '<div id="sportOptions" hidden>'+elbowSelect('base','Highest recently pain-free pull, including next morning',{0:'No recent exposure · light cable trial only',1:'Light neutral cable',2:'Feet-assisted rings',3:'Feet-assisted bar',4:'Bodyweight pull-ups'})+consent('motion','Comfortable elbow and shoulder motion, painless everyday grip and cleared for this variation. No new weakness.')+'<p>Requires stable recovery and peak pain ≤2/10. Use a secure station rated for your weight for rings and bar work. No painful testing.</p></div>'+
 '<p>Graded practice replaces regular pulls, curls and retests. Only choose regular training if cleared for your planned loads. Wrist work alone never clears pulling.</p></div>'+
 '<p>Saved with your training plan and synced with it. Rechecking resets the progression count and keeps your history.</p><button class="primary wide">Save check &amp; view plan</button></form>')
 const form=$('#elbowScreen'),screen=form.elements.namedItem('screen')
 const update=()=>{
  const hide=screen.value!=='clear'
  $('#elbowMore').hidden=hide
  $('#elbowMore').querySelectorAll('input,select,textarea').forEach(el=>el.disabled=hide)
 }
 const pull=form.elements.namedItem('pull')
 const refresh=()=>{
  update()
  const box=$('#sportOptions')
  box.hidden=screen.value!=='clear'||pull.value!=='graded'
  box.querySelectorAll('input,select,textarea').forEach(el=>el.disabled=box.hidden)
 }
 screen.onchange=refresh;pull.onchange=refresh;refresh()
 form.onsubmit=e=>{
  e.preventDefault()
  const q=Object.fromEntries(new FormData(form))
  if((old?.q.screen==='urgent'||old?.q.screen==='restricted')&&q.screen!==old.q.screen&&q.screen!=='urgent'&&!confirm('Have you been assessed and cleared by a clinician since the last restriction or warning sign?'))return
  if((old?.stop||old?.level<0)&&q.screen==='clear'&&!confirm('Have symptoms settled to baseline and is gentle wrist exercise appropriate again?'))return
  let level=elbowStart(q)
  if((old?.stop||old?.level<0)&&level>=0)level=0
  const p={q,level,good:0,rows:old?.rows||[],date:localDate()}
  if(q.pull==='graded'&&level>=0){
   if(q.response!=='stable'||+q.pain>2||old?.stop||old?.level<0){
    q.pull='wait'
    alert('Start with wrist work only. Recheck after recovery is stable, peak pain is at most 2/10 and you are cleared for light pulling.')
   }else{
    p.sport=+q.base
    p.pullGood=0
   }
  }
  if(q.pull==='ready'&&old?.rows.at(-1)&&!old.rows.at(-1).morning)return alert('Finish your morning check before resuming regular pulling.')
  if(q.pull==='ready'&&elbowHold({elbow:p})==='') {
   if(!confirm('This restores your existing plan, which may include weighted training. Are you cleared and prepared for those loads?'))return
  }
  elbowSave(p,old)
 }
}
function elbowDialog(){
 if(!state.elbow)return elbowScreen()
 const source=state.elbow,p=structuredClone(source),q=p.q,last=p.rows.at(-1),status=elbowStatus(p,localDate(),Date.now())
 const paused=p.stop||p.level<0,urgent=q.screen==='urgent',dose=elbowDoses[p.level]
 const history=p.rows.slice(-10).reverse().map(r=>'<p>'+esc(r.date)+' · '+esc(r.side)+' · '+elbowDoses[r.level][1]+' · '+r.pain+'/10 · '+esc(r.band||'')+' · '+esc(r.morning||'Pending')+(r.pullResult?' · '+esc(sportPulls[r.sport][0])+' · '+esc(r.pullResult)+' '+esc(r.setup||''):'')+'</p>').join('')
 const check=elbowSelect('morning','How did the elbow and shoulder respond?',{ok:'Settled within 30 min and normal next morning',flare:'Still irritated after 30 min',worse:'Worse next morning or unsure',urgent:'New warning sign above'})
 let html='<p class="caution">'+elbowUrgent+'</p>'
 if(q.duration==='long')html+='<p>Persistent or recurring symptoms warrant a sports physio or medical assessment. Mention any shoulder symptoms too.</p>'
 if(paused)html+='<h3>'+ (urgent?'Seek urgent care now':'Pause resisted elbow work')+'</h3><p>Avoid provoking work. Follow your clinician’s plan. Get assessed before restarting if symptoms persist, worsen or the cause is unclear.</p>'
 if(status==='check')html+='<form id="elbowAM"><h3>Morning check · '+esc(last.date)+'</h3>'+check+'<button class="primary wide">Save response</button></form>'
 if(status==='logged')html+='<p>Saved. Check back tomorrow morning before further wrist loading.</p>'
 if(status==='rest')html+='<p>Rest until at least '+esc(localStamp(last.at+48*3600000))+'. Wait longer if symptoms have not settled.</p>'
 if(!paused&&status!=='check'&&status!=='logged'){
  html+=sportPanel(state,p,status)
  const practice=q.pull==='graded'&&!sportGate(state,p)
  const response=practice?elbowSelect('pullResult','Pulling practice',{skip:'Skipped',easy:'Pain-free · 4+ reps left',hard:'Pain-free but demanding / incomplete',pain:'Elbow or shoulder symptoms'})+'<label>Setup (optional)<textarea rows="1" class="expandField" name="setup"  maxlength="60" placeholder="Cable kg, grip or foot position"></textarea></label>':''
  html+='<section class="brief"><div class="eyebrow">'+esc(q.side)+' · Step '+(p.level+1)+' of 5 · '+(status==='due'?'Due':'Next session')+'</div><h3>'+dose[0]+' · '+dose[1]+'</h3><p>'+dose[2]+'</p><p>Rest 60 sec between sets. Leave several reps in reserve. Stop for sharp or increasing pain, more than 2/10, shoulder symptoms or loss of control. Never push through pain to finish.</p></section>'+
  '<p>Every other day or less often, independent of your training days. Use the same light resistance. If both elbows are affected, work each separately and log the worse response.</p>'
  if(!p.changed&&p.good>=2&&p.level<4&&status==='due')html+='<button class="btn wide" id="elbowAdvance">Try '+elbowDoses[p.level+1].join(' · ')+'</button>'
  if(p.level>0&&status==='due')html+='<button class="btn wide" id="elbowEase">Go back one step</button>'
  if(status==='due')html+='<form id="elbowLog"><h3>After the session</h3>'+response+pathNumber('pain','Peak discomfort · 0–10',null,10,0,1)+elbowSelect('effort','How did it feel?',{easy:'Finished easily',work:'Finished with effort',stop:'Stopped / symptoms increased',urgent:'New warning sign above'})+(p.level?'<label>Band and length (optional)<input name="band" maxlength="48" placeholder="Yellow · 50 cm" value="'+esc(last?.band||'')+'"></label>':'')+'<button class="primary wide">Log elbow session</button></form>'
  html+='<p>'+Math.min(2,p.good)+'/2 easy sessions with pain 0–1 and normal recovery. '+(p.level===4?'Stay here and review your return plan.':'After two you can choose the next step.')+' A flare pauses the routine.</p>'
 }
 html+='<p>'+(elbowHold(state)?'Regular pulls and curls held. Recheck when cleared and symptom-free. ':'')+'Use only one pulling plan at a time. Avoid painful gripping, curls and pulling. Skip any pressing that provokes symptoms.</p>'+
 '<button class="btn wide" id="elbowRecheck">Update symptoms &amp; pulling</button><details class="brief"><summary>History &amp; rationale</summary>'+history+'<p>Gentle holds, assisted lowering, then full wrist curls. The starting doses, 48-hour interval and progression thresholds are conservative app choices. You can start tolerated pulling before completing wrist rehab. Two easy exposures earn a choice. Change one demand per session. A painful pull or worse morning pauses the routine. These doses are planning rules, not a validated timetable.</p><p><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9210377/" target="_blank" rel="noopener">Return to sport after elbow injury</a></p><a href="https://www.mskdorset.nhs.uk/elbow-pain/elbow-pain-golfers-elbow/" target="_blank" rel="noopener">NHS Dorset · exercise guidance</a></details>'
 show('Elbow plan',html)
 $('#elbowRecheck').onclick=elbowScreen
 if($('#sportBuild'))$('#sportBuild').onclick=()=>{
  p.build=true;p.changed=true;p.good=0;p.pullGood=0;elbowSave(p,source)
 }
 for(const [id,delta] of [['#sportUp',1],['#sportDown',-1]])if($(id))$(id).onclick=()=>{
  if(delta>0&&!confirm(p.sport===3?'Cleared for unsupported pulling with comfortable grip strength and motion, and already comfortable with minimal assistance?':'Ready for the next variation with comfortable motion, secure equipment and no symptoms?'))return
  if(sportMove(state,p,delta,localDate(),Date.now()))elbowSave(p,source)
 }
 for(const [id,delta] of [['#elbowEase',-1],['#elbowAdvance',1]])if($(id))$(id).onclick=()=>{p.level+=delta;p.good=0;p.pullGood=0;p.changed=true;elbowSave(p,source)}
 if($('#elbowAM'))$('#elbowAM').onsubmit=e=>{
  e.preventDefault();elbowMorning(p,localDate(),new FormData(e.target).get('morning'));elbowSave(p,source)
 }
 if($('#elbowLog'))$('#elbowLog').onsubmit=e=>{
  e.preventDefault()
  const f=Object.fromEntries(new FormData(e.target))
  elbowRecord(p,localDate(),Date.now(),+f.pain,f.effort,f.band||'')
  if(f.pullResult)sportSession(p,f.pullResult,f.setup||'')
  elbowSave(p,source)
 }
}

function sportPanel(s,p,status){
 if(p.q.pull!=='graded')return ''
 const gate=sportGate(s,p)
 if(gate)return '<section class="brief"><b>Pulling practice held</b><p>'+esc(gate)+'</p>'+(p.sport>0&&status==='due'?'<button class="btn wide" id="sportDown">Use an easier variation</button>':'')+'</section>'
 const [name,dose,setup]=sportPulls[p.sport]
 const next=sportPulls[p.sport+1],earned=p.pullGood>=2
 const reason=next?sportGate(s,p,p.sport+1):''
 const prior=p.rows.findLast(r=>r.sport===p.sport&&r.setup&&r.pullResult==='easy')
 return '<section class="brief"><div class="eyebrow">Pulling practice · '+(p.sport+1)+' / 6 · '+(status==='due'?'Today':'After recovery')+'</div><h3>'+name+' · '+dose+'</h3>'+
 (p.build?'<p><b>Same reps, one small change.</b> Use the smallest cable increase or slightly less foot assistance today. Record your new setup.</p>':'')+
 '<p>Warm up with 5 minutes of easy movement. Do this before wrist work, once per elbow session. Skip if your shoulder or elbow is sore, you have already pulled today or the equipment is insecure.</p><p>'+setup+'</p>'+
 (prior?'<p>Last comfortable setup · '+esc(prior.setup)+'</p>':'')+
 '<p>Leave at least 4 reps in reserve. Rest 2 minutes. Stop immediately for any elbow or shoulder pain, altered motion or weakness. Log symptoms even if you stop before wrist work.</p>'+
 '<p>'+Math.min(2,p.pullGood||0)+'/2 easy, pain-free exposures with normal recovery. Keep wrist loading stable when progressing pulls.</p>'+
 (earned&&[1,2,3].includes(p.sport)&&status==='due'?'<button class="btn wide" id="sportBuild">Repeat with one small change</button><p>Keep sets and reps. Increase cable load by the smallest increment or use slightly less leg help. Repeat until easy before moving up.</p>':'')+
 (earned&&next&&status==='due'?(reason?'<p>'+esc(reason)+'</p>':'<button class="btn wide" id="sportUp">Try '+next[0]+' · '+next[1]+'</button>'):'')+
 (status==='due'&&p.sport>0?'<button class="btn wide" id="sportDown">Reduce pulling demand</button>':'')+
 (earned&&!next?'<p>Review grip strength, motion and sport tolerance with your physio. Once cleared, use Update symptoms, then Recovery to resume your return plan. Do not jump to your previous working weight.</p>':'')+'</section>'
}
