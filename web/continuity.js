// Plan, cycle and draft identities are independent of the exercise signature.
// IDs are generated on a durable write, never by a forecast or import preview.
const sessionStore=(()=>{
 const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
 const owner=()=>read('cloud',{}).owner||'device'
 const keyName=k=>'setform2-'+k
 const actor=uid()
 let staleCopy=null
 function prepare(plan,prior){
  const next={...plan}
  next.planId ||= uid()
  next.cycleId ||= uid()
  next.evidenceVersion=2
  if(prior?.cycleId===next.cycleId&&JSON.stringify(prior)===JSON.stringify(next))return next
  next.revision=(Number.isSafeInteger(prior?.revision)?prior.revision:0)+1
  next.edition=uid()
  next.savedAt=new Date().toISOString()
  return next
 }
 function stamp(s){
  return [s.planId,s.cycleId,s.revision,s.edition]
 }
 function samePlan(a,b){
  return !!a&&!!b&&stamp(a).every((v,k)=>v===stamp(b)[k])
 }
 function binding(s,w,i){
  return JSON.stringify([owner(),...stamp(s),w,i])
 }
 function current(s,d){
  return !!(s?.cycleId&&d?.binding&&d.binding===binding(s,d.w,d.i)&&samePlan(s,read('active',null)))
 }
 function sameDraft(d,old=read(liveKey,null)){
  return old?d?.writerTag===old.writerTag&&d?.draftId===old.draftId:d?.sequence===0
 }
 function newDraft(s,w,i){
  return {draftId:uid(),binding:binding(s,w,i),sequence:0,openedDay:localDate(),startedAt:Date.now(),expected:sessionWeek(s,w)[i].time}
 }
 function keepConflict(d){
  const copy={...d,conflictTime:new Date().toISOString()}
  staleCopy=copy
  const kept=write('work-conflict-'+actor,copy)
  const msg=kept?'Another tab or plan changed. Your checked sets are in Draft recovery. Reopen Train to review both copies.':
   'Draft conflict. Keep this tab open and download your sets before reloading.'
  const box=$('#trackError')
  if(box){
   box.innerHTML=esc(msg)+' <button type="button" data-do="recover">Review copies</button>'
   box.hidden=false
  }
  toast(msg)
  return false
 }
 function save(d){
  if(conflicts().length)return false
  if(!current(state,d)||!sameDraft(d)||window.blockOldTab?.())return keepConflict(d)
  const next={...d,sequence:d.sequence+1,writerTag:uid(),writer:actor}
  if(!write(liveKey,next))return false
  Object.assign(d,next)
  return sameDraft(d)||keepConflict(d)
 }
 function clear(d){
  if(!d||!sameDraft(d))return false
  try{localStorage.removeItem(keyName(liveKey));return localStorage.getItem(keyName(liveKey))===null}
  catch{return false}
 }
 function conflicts(){
  const rows=[]
  try{
   for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i)
    if(key?.startsWith(keyName('work-conflict-'))){
     const d=read(key.slice(9),null)
     if(d)rows.push({key,d})
    }
   }
  }catch{}
  if(staleCopy&&!rows.some(r=>r.key===keyName('work-conflict-'+actor)))rows.push({key:'',d:staleCopy})
  return rows
 }
 function noteKey(d){
  let account=owner()
  try{if(d?.binding)account=JSON.parse(d.binding)[0]}catch{}
  return account&&account!=='device'?'work-notes-'+account:'work-notes'
 }
 function keepNote(d,text){
  const k=noteKey(d),notes=read(k,[])
  if(!Array.isArray(notes))return false
  const id=d.draftId&&d.writerTag?d.draftId+'-'+d.writerTag:uid()
  if(notes.some(v=>v.id===id&&v.text===text))return true
  return write(k,[...notes,{id,text}])
 }
 function describe(d){
  const lines=[]
  for(const card of d.cards||[]){
   const done=(card.rows||[]).filter(r=>r.done)
   if(done.length)lines.push(card.x.n+' · '+done.map(r=>r.reps+(card.timed?'s':'')+' at '+r.value+' '+card.unit).join(', '))
   if(card.f?.pain)lines.push(card.x.n+' · Joint report · '+(card.f.location||'area pending')+' '+(card.f.painScore??'?')+'/10'+(card.f.unusual?' · unusual':''))
  }
  return lines.length?lines:['No completed sets']
 }
 function resolve(){
  const rows=conflicts()
  const main=read(liveKey,null)
  const section=({d},i)=>'<section class="brief"><b>'+esc(d.date)+' · W'+Number(d.w)+' Day '+(Number(d.i)+1)+'</b><p>'+describe(d).map(esc).join('<br>')+'</p>'+
   '<button class="btn" data-draft-file="'+i+'">Download this copy</button> '+
   (i>=0?'<button class="btn" data-draft-note="'+i+'">Keep as notes</button> <button class="btn" data-drop-copy="'+i+'">Remove copy</button>':'')+'</section>'
  show('Draft recovery','<p>Newer edits stay in the workout. Review the local copies before continuing. Notes do not mark any reps complete.</p>'+
    (main?'<h3>Current draft</h3>'+section({d:main},-1):'')+'<h3>Conflicting edits</h3>'+rows.map(section).join('')+
    '<button id="reloadDraft" class="primary wide">Reload current plan</button>')
  $('#reloadDraft').onclick=()=>location.reload()
  const drop=row=>{
   if(row.key&&JSON.stringify(read(row.key.slice(9),null))===JSON.stringify(row.d))localStorage.removeItem(row.key)
   if(row.d.conflictTime===staleCopy?.conflictTime)staleCopy=null
   resolve()
  }
  for(const el of document.querySelectorAll('[data-draft-file]'))el.onclick=()=>{
   const d=+el.dataset.draftFile<0?main:rows[+el.dataset.draftFile].d
   downloadLocal('workout-'+d.date+'.json',JSON.stringify(d,null,2))
  }
  for(const el of document.querySelectorAll('[data-draft-note]'))el.onclick=()=>{
   const row=rows[+el.dataset.draftNote]
   if(!confirm('Keep this copy as local notes? Enter any symptoms in your active workout before training. Notes do not change your plan or recovery status.'))return
   if(keepNote(row.d,[row.d.date,...describe(row.d)].join(' · '))){
    drop(row);renderTrackHome()
   }
  }
  for(const el of document.querySelectorAll('[data-drop-copy]'))el.onclick=()=>{
   if(confirm('Permanently remove this local copy?'))drop(rows[+el.dataset.dropCopy])
  }
 }
 // A late save from another tab must not erase a newer set, even if both
 // writers saw the same original version before the storage event arrived.
 window.addEventListener('storage',e=>{
  if(e.key!==keyName(liveKey)||!live?.writerTag)return
  const latest=read(liveKey,null)
  if(!sameDraft(live,latest)&&live.writer===actor&&!staleCopy)keepConflict(live)
 })
 function protect(old,next){
  if(!old?.c||!next?.c)return next
  const merged=structuredClone(next)
  if(old.logs){
   const carry=carryRecovery(old)
   for(const g of ['push','pull'])if(carry.carryPauses[g]&&(!returnStatus(merged,g).mode||returnStatus(old,g).mode==='pause'&&returnStatus(merged,g).mode==='return')){
    ;(merged.carryPauses??={})[g]=true
    // A previous release in an incoming backup must never sign off a
    // restriction acquired since that backup was made.
    if(merged.releases)delete merged.releases[g]
    ;(merged.pauseAnchor??={})[g]={id:uid(),existing:Object.keys(merged.logs||{})}
   }
   if(old.elbow&&elbowHold(old))merged.elbow=structuredClone(old.elbow)
  }
  if(old.c.rehab&&inReturn(old,old.week)&&old.tests&&old.c.pull!=='none'&&(!merged.c.rehab||merged.pullStart)){
   if(!returnStatus(merged,'pull').mode){
    ;(merged.carryPauses??={}).pull=true
    if(merged.releases)delete merged.releases.pull
    ;(merged.pauseAnchor??={}).pull={id:uid(),existing:Object.keys(merged.logs||{})}
   }
  }
  if(old.tests)for(const k of ['stationKg','dipLimit','vestLimit','wallLimit']){
   const same=k==='stationKg'?old.c.pull!=='none'&&merged.c.pull!=='none':old.c.push===merged.c.push
   if(same&&old.c[k]!=null&&(+old.c[k]<+merged.c[k]||merged.c[k]==null&&k==='wallLimit'||k==='vestLimit'&&old.c.vestCapSet&&!merged.c.vestCapSet&&+merged.c[k]===0)){
    merged.c[k]=old.c[k]
    if(k==='vestLimit')merged.c.vestCapSet=true
   }
  }
  return merged
 }
 return {uid,prepare,binding,noteKey,keepNote,samePlan,current,sameDraft,newDraft,save,clear,conflicts,keepConflict,resolve,describe,protect}
})()
function downloadLocal(name,text,type='application/json'){
 const url=URL.createObjectURL(new Blob([text],{type}))
 const a=document.createElement('a')
 a.href=url;a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(url),2000)
}


// Midnight can happen while logging a session. Keep the date choice explicit,
// even when the previous visit was only a few minutes ago.
function splitSession(s,d){
 const out=trackResult(s,d)
 for(const c of d.cards){
  if(!c.id||c.b||!out.logs[c.id]||c.f.pain||c.rows.every(r=>r.done))continue
  const n=c.rows.filter(r=>r.done).length
  if(!n)continue
  const id=c.id+'-part-'+d.draftId
  out.logs[id]={...out.logs[c.id],split:true,complete:'no',stopReason:c.f.stop||'Interrupted'}
  delete out.logs[c.id]
  delete out.checks[c.id]
  ;(out.splitSets??={})[c.id]=(out.splitSets[c.id]||0)+n
 }
 return out
}
function reviewWorkoutDate(d){
 const now=localDate(),past=d.date<=now,work=d.cards.some(c=>c.f.pain||c.rows.some(r=>r.done))
 const same=d.date===now
 show('Check the workout date','<p>This draft is dated <b>'+esc(d.date)+'</b>. Today is <b>'+esc(now)+'</b> on this device.</p>'+
  (past?'<button id="keepDate" class="btn wide">Continue recording '+esc(d.date)+'</button>':'<p>The saved date is ahead of local time. Verify your clock or choose today.</p>')+
  (past&&!same&&work?'<p>Split saves the checked sets on their original date. Unfinished work opens for today. Each date needs its own recovery check. A split exercise cannot earn an increase.</p><button id="splitDate" class="primary wide">Save earlier work and split</button>':'')+
  (!same?'<button id="useToday" class="btn wide">Date this entire draft today</button>':'')+
  '<p id="dateError" role="alert"></p>')
 function use(date){
  const next={...d,date,openedDay:now,interrupted:true}
  if(!sessionStore.save(next)){$('#dateError').textContent='Draft changed or storage unavailable. Review your copy before continuing.';return}
  $('#dialog').close()
  if(live){live=next;drawTrack()}else startTrack(d.w,d.i,true)
 }
 if($('#keepDate'))$('#keepDate').onclick=()=>use(d.date)
 if($('#useToday'))$('#useToday').onclick=()=>use(now)
 if($('#splitDate'))$('#splitDate').onclick=()=>{
  try{
   if(!sessionStore.current(state,d)||!sessionStore.sameDraft(d)||trackSignature(trackItems(state,d.w,d.i))!==d.signature)throw Error('Workout changed. Review the saved draft first.')
   if(d.hold)throw Error('Keep the original date and finish or cancel the hold before splitting.')
   const next=splitSession(state,d)
   if(!trackCommit(next))return
   if(!clearDraft(d))throw Error('The previous sets were saved. Review the newer draft before resuming.')
   $('#dialog').close()
   if(live)exitTrack()
   else render()
   if(trackItems(state,d.w,d.i).length)startTrack(d.w,d.i,true)
   else toast('Earlier work saved. Check recovery before continuing.')
  }catch(err){$('#dateError').textContent=err.message}
 }
}
function confirmStableHold(d,c,r,n,i,j){
 d.hold.interrupted=true
 d.hold.elapsed??=n
 const elapsed=d.hold.elapsed
 saveLive()
 show('Confirm stable time','<form id="stableHold"><p>'+esc(c.x.n)+' · '+elapsed+' seconds elapsed. The timer may have run while you were away. Count only the stable hold before your line broke.</p><label>Clean seconds<input name="stable" type="number" inputmode="numeric" min="0" max="'+elapsed+'" step="1" required></label><p>Enter 0 to keep this attempt uncompleted.</p><button class="primary wide">Save clean time</button></form>')
 $('#stableHold').onsubmit=e=>{
  e.preventDefault()
  const seconds=Number(e.target.elements.stable.value)
  if(!Number.isInteger(seconds)||seconds<0||seconds>elapsed||live!==d)return
  if(!sessionStore.current(state,d)||!sessionStore.sameDraft(d))return sessionStore.keepConflict(d)
  r.elapsed=elapsed;r.stableConfirmed=true;r.interrupted=true
  r.reps=seconds;r.done=seconds>0
  d.hold=null
  d.rest=seconds?{startedAt:Date.now(),seconds:Math.round(c.x.rest*60),i,j}:null
  $('#dialog').close()
  if(typeof workoutUI!=='undefined')workoutUI.advance(d,i,j)
  drawTrack();saveLive()
  if(d.openedDay!==localDate())reviewWorkoutDate(d)
 }
}
function symptomDetails(a){
 const label=v=>esc(v.date)+' · '+[v.location,v.side,v.response==='ok'?'No worse':v.discomfort+'/10',v.unusual?'Unusual':''].filter(Boolean).map(esc).join(' · ')
 return (a.during?'<p>During · '+label(a.during)+'</p>':'')+(a.morning?'<p>Morning · '+label(a.morning)+'</p>':'')
}

function planTestVisit(b){
 const prior=state.visits?.[b.id],today=localDate()
 show('Schedule a retest','<p><b>'+esc(b.t.name)+'</b> · '+esc(b.setup)+'</p><p>'+esc(testVisit(state,b,today)||'Choose a day when you can test comfortably')+'. Keep up to two clean tests on a fresh day, with full rest. No visit is booked automatically.</p>'+
  '<form id="freshVisit"><label>Next available fresh day<input required type="date" name="date" min="'+today+'" value="'+esc(prior?.date||'')+'"></label><button class="primary wide">Use this visit</button></form>'+
  '<form id="carryTest"><label>Keep the current result<select name="reason" required><option value="">Select a reason</option><option>No available visit</option><option>Recovery</option><option>Equipment changed</option><option>Test cluster</option></select></label><button class="btn wide">Carry previous test</button></form>'+
  '<button class="btn wide" id="historicalTest">Record a test already done</button><p role="alert" id="visitError"></p>')
 const save=next=>{
  if(trackCommit(next)){$('#dialog').close();render()}
 }
 $('#freshVisit').onsubmit=e=>{
  e.preventDefault()
  const date=e.target.elements.date.value
  const others=Object.entries(state.visits||{}).filter(([id,v])=>id!==b.id&&v.date===date&&!state.benchmarks?.[id])
  if(date<today||testDensity(state,date,[b.id]).past+others.length>=2){$('#visitError').textContent='Choose a fresh day with fewer than two tests.';return}
  const next=structuredClone(state)
  ;(next.visits??={})[b.id]={date}
  save(next)
 }
 $('#carryTest').onsubmit=e=>{
  e.preventDefault()
  const next=structuredClone(state)
  if(next.visits)delete next.visits[b.id]
  saveBenchmark(next,b.id,b,parseInt(b.id),{mode:'keep',skip:true,carried:true,reason:e.target.elements.reason.value})
  save(next)
 }
 $('#historicalTest').onclick=()=>logTest(b.id,true)
}
function testVisitWarning(s,w,i,cards){
 const visit=sessionWeek(s,w)[i],today=localDate()
 const missed=visit.benchmarks.filter(b=>!b.reason&&!b.record&&!s.imported?.[b.id]&&!cards.some(c=>c.id===b.id))
 if(!missed.length)return false
 show('Plan your tests','<p>'+testDensity(s,today).past+' already recorded today. Keep up to two fresh tests. Carry others or choose a separate visit.</p>'+
  missed.map((b,k)=>'<button data-visit="'+k+'" class="btn wide">'+esc(b.t.name)+' · '+esc(b.setup)+'</button>').join('')+
  (cards.length?'<button id="readyWorkout" class="primary wide">Continue with available work</button>':''))
 for(const el of document.querySelectorAll('[data-visit]'))el.onclick=()=>planTestVisit(missed[+el.dataset.visit])
 if($('#readyWorkout'))$('#readyWorkout').onclick=()=>{$('#dialog').close();startTrack(w,i,true)}
 return true
}
