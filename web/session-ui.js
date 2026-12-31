
// Quick log, Focus and All sets share one draft and the same save path.
const workoutUI=(()=>{
 const signalMode=()=>read('timer-mode','silent')
 // Some mobile keyboards resize only the visual viewport. Keep the workout
 // controls inside it, without overriding the user's pinch zoom.
 function viewport(){
  const view=window.visualViewport,dialog=$('#track')
  if(!dialog?.open||!view)return
  if(view.scale!==1){
   dialog.style.removeProperty('--work-height');dialog.style.removeProperty('--work-top')
   dialog.classList.remove('lowKeyboard');return
  }
  dialog.style.setProperty('--work-height',Math.floor(view.height)+'px')
  dialog.style.setProperty('--work-top',Math.floor(view.offsetTop)+'px')
  dialog.classList.toggle('lowKeyboard',view.height<370)
  const field=document.activeElement
  if(field?.matches('#workContent :is(input,textarea,select)'))requestAnimationFrame(()=>{
   if(field.isConnected&&field===document.activeElement)field.scrollIntoView({block:'nearest'})
  })
 }
 for(const evt of ['resize','scroll'])window.visualViewport?.addEventListener(evt,viewport,{passive:true})
 const position=d=>{
  const hold=d.hold,pos=hold||d.focus
  if(pos&&d.cards[pos.i]?.rows[pos.j])return pos
  for(const [i,c] of d.cards.entries()){
   if(c.f.pain||c.f.stop==='Planned'||relatedStop(d,c))continue
   const j=c.rows.findIndex(r=>!r.done)
   if(j>=0)return {i,j}
  }
  const last=d.lastSet
  return d.cards[last?.i]?.rows[last?.j]?.done?last:{i:0,j:0}
 }
 function advance(d,i,j,carried=false){
  const c=d.cards[i],r=c?.rows[j]
  if(!r)return
  d.focus={i,j}
  if(!r.done)return
  d.lastSet={i,j}
  if(d.overview||d.hold)return
  const another=c.rows.findIndex((v,k)=>!v.done&&k>j)
  if(another>=0&&!c.f.pain&&!relatedStop(d,c)&&!carried)d.focus={i,j:another}
  else{
   // A jump can leave an earlier set open. Wrap once, skipping planned
   // finishes and symptom stops, before offering to undo the current row.
   for(let delta=1;delta<=d.cards.length;delta++){
    const k=(i+delta)%d.cards.length,other=d.cards[k]
    if(other.f.pain||other.f.stop==='Planned'||relatedStop(d,other)||k===i&&carried)continue
    const open=other.rows.findIndex(z=>!z.done)
    if(open>=0){d.focus={i:k,j:open};break}
   }
  }
 }
 function control(d,act,key,v,btn){
  const {i,j}=position(d),c=d.cards[i]
  let stay=true
  if(['quick','focus','overview'].includes(act)){
   d.quick=act==='quick'
   d.overview=act==='overview'
   write('workout-view',act)
  }
  else if(['calibrate','skipCalibration','undoCalibration','calibrationRir'].includes(act)){
   const card=d.cards[+btn.closest('[data-card]').dataset.card]
   if(!card||d.hold)return true
   const offer=calibrationOffer(state,d,card)
   if(act==='undoCalibration'&&card.calibrated)restoreCalibration(card)
   else if(act==='skipCalibration'&&offer)card.skippedCalibration=true
   else if(act==='calibrationRir'&&offer?.prompt)setReserve(card,0,key)
   else if(act==='calibrate'&&offer?.field===key&&offer.delta===+v){
    card.calibrated=offer
    for(const t of offer.targets){
     const row=card.rows[t.number-1]
     if(key==='value')setTrackerValue(card,row,t.value)
     else row.reps=t.reps
    }
   }
  }
  else if(act==='reduceLoad'||act==='undoLoad'){
   const card=d.cards[+btn.closest('[data-card]').dataset.card]
   if(!card||d.hold)return true
   if(act==='undoLoad'){
    if(card.reduction?.from===+key)restoreLoad(card)
   }else{
    const offer=remainingLoad(state,d,card)
    if(offer&&offer.from===+key&&offer.kg===+v){
     const {from,kg,pending}=offer
     card.reduction={from,kg,previous:pending.map(j=>[j,card.rows[j].value])}
     for(const j of pending)card.rows[j].value=kg
    }
   }
  }
  else if(act==='jumpSet'){d.focus={i:+key,j:+v};d.quick=false;d.overview=false}
  else if(act==='undoSet'){
   const prev=d.lastSet,card=d.cards[prev?.i],row=card?.rows[prev?.j]
   if(!row?.done)return true
   unlogSet(d,prev.i,prev.j)
   d.focus=prev
  }else if(act==='rate'){
   // During rest, rate the set just logged, even after moving to another lift.
   const at=btn.closest('.rateGroup')
   const card=d.cards[+at.dataset.card],index=+at.dataset.row,row=card.rows[index]
   setReserve(card,index,row.rir===key?'':key)
  }else if(act==='painNow'){painReport(d,+btn.dataset.fromLab);return true}
  else if(act==='options'){preferences(d);return true}
  else if(act==='adjustCard'){
   d.quick=false;d.overview=true
   d.focus={i:+key,j:0}
  }else if(act==='finish'){
   if(!d.hold&&!d.finishReady&&needsReason(d)){stopReasons(d);return true}
   delete d.finishReady
   return false
  }else stay=false
  if(stay){
   drawTrack();saveLive()
   if(act==='quick')$('#workContent').scrollTop=0
   else if(['focus','overview','jumpSet','adjustCard','undoSet'].includes(act))scrollToSet(d,act==='undoSet')
  }
  return stay
 }
 function scrollToSet(d,edit=false){
  const {i,j}=position(d)
  if(d.quick){
   const card=$('#workContent .quickCard[data-card="'+i+'"]')
   card?.scrollIntoView({block:'nearest'})
   card?.querySelector('.quickTitle')?.focus({preventScroll:true})
   return
  }
  const el=$('#track [data-card="'+i+'"] [data-row="'+j+'"] [data-field="reps"]')
  if(d.overview)el?.scrollIntoView({block:'center'})
  else $('#workContent').scrollTop=0
  const target=edit?el:d.overview?el?.closest('.trow')?.querySelector('[data-do=done]'):$('.focusSet h1')
  target?.focus({preventScroll:true})
 }
 function painReport(d,labIndex){
  const pending=d.cards.findIndex(c=>c.f.pain&&(!c.f.location||!specified(c.f.painScore)))
  const i=pending>=0?pending:d.cards[labIndex]?labIndex:(d.hold||d.rest||position(d)).i,c=d.cards[i]
  const prior={...c.f}
  // Save the stop immediately. Closing the sheet cannot clear it.
  d.hold=null;d.rest=null
  c.f.pain=true;delete c.f.stop;delete d.noWork
  saveLive();drawTrack()
  show('Stop for pain','<form id="painReport"><p>Stop the movement. Leave related work until you have reviewed recovery. A report can be saved with zero sets.</p>'+
   '<label>Exercise<select name="exercise">'+d.cards.map((v,k)=>opt(k,v.x.n,i)).join('')+'</select></label>'+
   '<label>Joint<select required name="area"><option value="">Choose area</option>'+['Shoulder','Elbow','Wrist','Other'].map(v=>opt(v,v,prior.location)).join('')+'</select></label>'+
   '<div class="measureGrid"><label>Side<select name="side">'+['Unspecified','Left','Right','Both'].map(v=>opt(v,v,prior.side)).join('')+'</select></label>'+
   '<label>Discomfort (0–10)<input name="rating" required type="number" step="1" min="0" max="10" inputmode="numeric" value="'+esc(prior.painScore??'')+'"></label></div>'+
   '<label class="field"><input type="checkbox" name="unusual" '+(prior.unusual?'checked':'')+'>Sharp or unusual</label>'+
   '<button class="primary wide">Save report and end workout</button><button type="submit" name="draft" class="btn wide">Keep report in draft</button></form>')
  const form=$('#painReport')
  form.onsubmit=e=>{
   e.preventDefault()
   if(live!==d||!sessionStore.current(state,d)||!sessionStore.sameDraft(d))return sessionStore.keepConflict(d)
   const f=new FormData(form),k=+f.get('exercise')
   if(k!==i&&!prior.location&&!specified(prior.painScore))c.f.pain=false
   if(k!==i&&d.cards[k].f.pain&&d.cards[k].f.location&&!confirm('Replace the symptom report for this exercise?'))return
   Object.assign(d.cards[k].f,{pain:true,location:f.get('area'),side:f.get('side'),painScore:f.get('rating'),unusual:f.has('unusual')})
   if(!saveLive())return
   $('#dialog').close()
   drawTrack()
   if(e.submitter?.name!=='draft'){d.finishReady=true;$('#track [data-do=finish]').click()}
  }
 }
 const anyWork=d=>d.cards.some(c=>c.f.pain||c.id&&c.rows.some(r=>r.done))
 function needsReason(d){
  return !anyWork(d)||d.cards.some(c=>c.id&&!c.b&&!c.f.pain&&!c.f.stop&&c.rows.some(r=>r.done)&&c.rows.filter(r=>r.done).length<c.x.s)
 }
 function stopReasons(d){
  const items=d.cards.map((c,i)=>({c,i})).filter(({c})=>c.id&&!c.b&&!c.f.pain&&!c.f.stop&&c.rows.some(r=>r.done)&&c.rows.filter(r=>r.done).length<c.x.s)
  const noSets=!anyWork(d)
  show('What ended this work?','<form id="endReasons"><p>Keep the sets you did. Time and interruptions hold the target. An unknown reason stays unknown. Report any pain separately.</p>'+
   (noSets?'<label>End without working sets<select name="noWork"><option value="Unknown">Unsure</option><option value="Time">Out of time</option><option value="Interrupted">Interrupted</option><option value="Fatigue">Fatigue</option><option value="Equipment">Equipment unavailable</option></select></label><p>This saves a visit only. The day stays open without adding volume or recording a missed target.</p>':'')+
   items.map(({c,i})=>'<label>'+esc(c.x.n)+'<select name="reason'+i+'">'+[['Unknown','Unsure'],['Time','Out of time'],['Interrupted','Interrupted'],['Fatigue','Fatigue'],['Failed','Missed a rep']].map(([v,label])=>opt(v,label,'Unknown')).join('')+'</select></label>').join('')+
   '<button type="submit" class="primary wide">Save workout</button></form>')
  $('#endReasons').onsubmit=e=>{
   e.preventDefault()
   if(noSets)d.noWork=e.target.elements.noWork.value
   for(const {c,i} of items)c.f.stop=e.target.elements['reason'+i].value
   if(!saveLive())return
   $('#dialog').close();d.finishReady=true
   $('#track [data-do=finish]').click()
  }
 }
 function cancelWorkout(d,fromTracker){
  const done=(d.cards||[]).reduce((n,c)=>n+(c.rows||[]).filter(r=>r.done).length,0)
  const symptoms=(d.cards||[]).some(c=>c.f?.pain)
  const work=done?'This will discard '+done+' logged set'+(done===1?'':'s')+' and any unsaved notes.':'This will discard the unfinished workout.'
  show('Cancel workout?','<div id="cancelWorkout"><p><b>Week '+Number(d.w)+' · Day '+(Number(d.i)+1)+'</b></p>'+
   '<p>'+work+(d.hold?' The running hold will stop.':'')+' Your saved workouts and plan will stay unchanged.</p>'+
   (symptoms?'<p class="caution">Your unsaved pain report will also be discarded. Keep the workout and finish it to save the report.</p>':'')+
   '<p role="alert" class="measureError"></p>'+
   '<button type="button" class="primary wide" id="keepWorkout">Keep workout</button>'+
   '<button type="button" class="btn wide" id="confirmCancelWorkout">Cancel workout</button></div>')
  $('#keepWorkout').onclick=()=>$('#dialog').close()
  $('#confirmCancelWorkout').onclick=()=>{
   const error=$('#cancelWorkout [role=alert]')
   // A timer or a second tab may have updated the draft while the sheet
   // was open. Never remove another workout or a newer writer's copy.
   if((fromTracker?live!==d:!!live)||!sessionStore.sameDraft(d)||sessionStore.conflicts().length){
    error.textContent='The workout changed. Reopen Train to review the latest draft.'
    $('#confirmCancelWorkout').disabled=true
    return
   }
   if(!clearDraft(d)){
    error.textContent='Could not remove the draft from this device. Check storage and try again.'
    return
   }
   $('#dialog').close()
   if(fromTracker)exitTrack()
   else render()
   toast('Workout cancelled')
  }
 }
 function preferences(d){
  const mode=signalMode(),vibrate=typeof navigator.vibrate==='function',sound=!!(window.AudioContext||window.webkitAudioContext)
  const opts=[['silent','Silent · screen and live text'],...(sound?[['sound','Sound']]:[]),...(vibrate?[['vibrate','Vibrate']]:[]),...(sound&&vibrate?[['both','Sound and vibrate']]:[])]
  show('Workout options','<p>Rest and hold timers stay visible in every mode.</p><label>Timer cue<select id="signalMode">'+opts.map(([k,label])=>opt(k,label,mode)).join('')+'</select></label>'+
   (!vibrate?'<p class="detail">Vibration is unavailable on this device.</p>':'')+
   '<button id="tryCue" class="btn wide">Test cue</button>'+
   '<label>Workout date<input id="editDate" type="date" required max="'+localDate()+'" value="'+esc(d.date)+'"></label>'+
   '<button id="useOptions" class="primary wide">Apply</button>'+
   '<button id="endDraft" class="btn wide">Cancel workout</button>')
  $('#tryCue').onclick=()=>{
   const value=$('#signalMode').value
   if(['sound','both'].includes(value))enableTrackAudio(true)
   signal(value,'Timer test')
  }
  $('#useOptions').onclick=()=>{
   const date=$('#editDate'),mode=$('#signalMode').value
   if(!date.reportValidity()||!write('timer-mode',mode))return
   d.date=date.value
   if(!saveLive())return
   $('#dialog').close();drawTrack()
  }
  $('#endDraft').onclick=()=>cancelWorkout(d,true)
 }
 function signal(mode=signalMode(),message='Rest complete'){
  const status=$(typeof inTrackLab!=='undefined'&&inTrackLab?'#labTimerStatus':'#timerStatus')
  if(status)status.textContent=message
  if(mode==='vibrate'||mode==='both')try{navigator.vibrate?.([70,60,70])}catch{}
  if(mode==='sound'||mode==='both')try{
   const a=trackAudio,o=a.createOscillator(),gain=a.createGain(),now=a.currentTime
   o.frequency.value=740
   gain.gain.setValueAtTime(.09,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.4)
   o.connect(gain);gain.connect(a.destination);o.start();o.stop(now+.42)
  }catch{}
 }
 function effortControls(c,i,j){
  const prev=live.rest,prior=live.cards[prev?.i]
  const ratingPrior=!!(prior?.rows[prev.j]?.done&&!c.rows[j].done&&!prior.timed)
  if(ratingPrior){c=prior;i=prev.i;j=prev.j}
  if(c.x.skillAttempts||c.timed&&!c.b)return ''
  const {rows,x,f}=c,row=rows[j]
  const selected=row.rir??(j===0?f.first:rows.length===j+1?f.last:'')
  const title=(row.done?'Logged':'Current')+' · '+esc(x.n)+' · Set '+(rowIndex(c,j)+1)
  const low=trackerLowRir(c,j,selected),finish=trackerFinishRir(c,j)
  const tip=low?lowReserveLabel(row.reps,trackerSetTarget(c,j))+'. Rest fully and ease back if the next set feels too hard.':
   finish?'Final set · '+esc(finish)+' RIR. Stop before your form changes.':
   'First set checks load. The last checks fatigue. Zero means no clean reps left.'
  return '<section class="rateGroup'+(row.done?' ratedSet':'')+'" data-card="'+i+'" data-row="'+j+'">'+
    '<small>'+title+'</small><div class="rateLabel"><b>How many reps were left?</b><small>Optional</small></div>'+
    '<div class="rateOptions">'+['0','1','2','3','4','5+'].map(r=>trackBtn('rate:'+r,r,r===selected)).join('')+
    trackBtn('rate:','Unsure',!specified(selected))+'</div><small class="rateHint">'+tip+'</small></section>'
 }
 function warmup(d,c){
  if(c.splitDone||!c.id||c.timed||c.x.light||c.x.returning||c.x.paused)return ''
  const {x,val,step}=c
  let cue=''
  if(isWeightedPull(x)||/^(Strict|Two-arm|Feet-assisted|Bodyweight) (pull-up|chin-up)$/.test(x.n)){
   const half=+(Math.round(val/2/step)*step).toFixed(2)
   if(val>0&&!equipmentIssue(state,x.n,d.w,{...c.rows[0],value:val})){
    cue=half>0&&half<val?'3 at bodyweight, then 2 at +'+half+' kg.':'3 assisted reps, then 1 at bodyweight.'
   }else cue='3 easy assisted reps, then 2 with light support.'
  }else if(x.n==='Box HSPU')cue='3 floor pike presses, then 2 shallow box reps without the vest.'
  else if(/HSPU/.test(x.n))cue='3 floor pike presses, then 1 easy partial at the wall.'
  return cue?'<p class="warmup"><b>Warm-up</b> · '+cue+' No logging.</p>':''
 }
 function calibrationGuide(d,c){
  const applied=c.calibrated,m=applied||calibrationOffer(state,d,c)
  if(!m)return ''
  if(m.prompt){
   // Focus already rates the logged set during rest.
   if(!d.quick&&!d.overview)return ''
   return '<section class="rateGroup calibration"><b>Set 1 · How many clean reps were left?</b>'+
    '<small>Check the new difficulty. Skip to keep your plan.</small><div class="rateOptions">'+
    ['0','1','2','3','4','5+'].map(r=>trackBtn('calibrationRir:'+r,r,false,'Set 1 · '+r+' RIR',!!d.hold)).join('')+
    trackBtn('skipCalibration','Skip',false,'',!!d.hold)+'</div></section>'
  }
  const {field,delta,targets}=m,n=targets.length,value=targets[0].value
  const label=field==='reps'?delta<0?'1 fewer rep':'1 more rep':
   c.depth?value+(c.unit==='Target cm'?' cm target':' cm deficit'):value?'+'+value+' kg':'bodyweight'
  const short=trackerSetTarget(c,0)-m.first.reps
  const bias=c.x.calibration?.bias>0?' · adjusted to '+calibratedRir(c,0,m.first.rir)+' after retest':''
  const reason=short>0?repText(short)+' short':esc(m.first.rir)+' RIR'+bias+' (goal '+esc(c.x.rir)+')'
  const note=applied?'Set 1 kept. '+n+' set'+(n===1?'':'s')+' adjusted · '+label+'.':
   'Set 1 · '+reason+'. Rest fully. Adjust '+n+' remaining set'+(n===1?'':'s')+'?'
  const buttons=applied?trackBtn('undoCalibration','Undo change',false,'',!!d.hold):
   trackBtn('calibrate:'+field+':'+delta,'Use '+label,false,'',!!d.hold)+trackBtn('skipCalibration','Keep plan',false,'',!!d.hold)
  return '<div class="loadOffer calibration" role="status"><span>'+note+'</span>'+buttons+'</div>'
 }
 function guidance(d,i){
  const c=d.cards[i]
  if(c.f.pain||c.f.stop==='Planned'||relatedStop(d,c))return ''
  const last=c.rows.findLastIndex(r=>r.done)
  if(last<0)return warmup(d,c)
  const calibration=last===0&&calibrationGuide(d,c)
  if(calibration)return calibration
  const undo=c.reduction?.from===last
  const offer=undo?c.reduction:remainingLoad(state,d,c)
  if(!offer)return ''
  const load=offer.kg?'+'+offer.kg+' kg':'bodyweight'
  if(undo&&!offer.previous.some(([j])=>c.rows[j]?.value===offer.kg&&!c.rows[j].done&&!c.rows[j].loadEdited))return ''
  const count=offer.pending?.length
  const detail=undo?'Updated to '+load+'. Original goal kept.':offer.reason+'. Rest fully. Reduce the next '+count+' set'+(count===1?'':'s')+'?'
  const action=undo?'undoLoad:'+last:'reduceLoad:'+last+':'+offer.kg
  const label=undo?'Undo load change':'Use '+load
  return '<div class="loadOffer" role="status"><span>'+detail+'</span>'+trackBtn(action,label,false,label+' · '+c.x.n,!!d.hold)+'</div>'
 }
 function current(c,i,j){
  const {x,f,b,rows}=c,row=rows[j]
  const badge=String(rowIndex(c,j)+1)+' of '+Math.max(c.splitDone?x.s:0,rows.length+(c.splitDone||0))
  const unit=measuredUnit(c.unit,row.setup)
  const value=unit==='kg'?'Added weight (kg)':unit==='Target cm'?'Head target (cm)':'Deficit (cm)'
  const goal=c.calibrated?.field==='reps'?'Aim for '+repText(rowGoal(c,j)):c.timed?'Hold '+trackerSetTarget(c,j)+' s':x.repAim?repText(x.r)+' · Try '+x.repAim:'Aim for '+repText(trackerSetTarget(c,j))
  const finish=trackerFinishRir(c,j)
  const reserve=finish?' · Final set · '+esc(finish)+' RIR':x.rir&&x.rir!=='–'?' · '+esc(x.rir)+' in reserve':''
  const target=b?esc(b.adaptiveSkill?b.target:'One clean test'):x.skillAttempts?esc(dose(x)):esc(goal)+reserve
  const amount=implementLoad(x)?'Weight (kg)':value
  const last=live.lastSet,undo=live.cards[last?.i]?.rows[last?.j]?.done
  const pending=f.pain?'<p class="twarn">Stopped for pain. '+(f.location?'Review your report or save this session.':'Complete the report before saving.')+'</p>':relatedStop(live,c)?'<p class="twarn">Related work is paused. Save the session and review Recovery.</p>':''
  const canStop=canStopAtMinimum(c)
  const segments=rows.map((v,k)=>'<button data-do="jumpSet:'+i+':'+k+'" class="'+(v.done?'logged ':'')+(j===k?'now':'')+'" aria-label="'+esc(x.n)+' · Set '+(rowIndex(c,k)+1)+(v.done?' logged':' unlogged')+'" '+(j===k?'aria-current="step"':'')+'><i></i></button>').join('')
  return '<section class="focusSet" data-card="'+i+'"><div class="movementTitle"><div><div class="eyebrow">'+(b?'Retest':'Set '+badge)+'</div><h1 tabindex="-1">'+esc(x.n)+'</h1></div>'+labCardAction(c)+'</div>'+
   '<div class="setSegments" aria-label="Select set">'+segments+'</div>'+
   '<b class="focusNote">'+esc(f.deeper?wallGuide(state,c.next):trackerNote(c,j))+'</b><p class="focusTarget">'+target+' · '+esc(x.rest)+' min rest</p>'+pending+
   (x.adjustment||x.checkSetup?'<p class="effortNote">'+esc(x.adjustment?.reason||x.checkSetup)+'</p>':'')+
   guidance(live,i)+'<section class="setPanel" data-row="'+j+'"><div class="setPair"><div><small>'+(c.timed?'Clean seconds':'Reps')+'</small>'+trackStepper(c,row,'reps',c.timed?'seconds':'reps')+'</div><div><small>'+amount+'</small>'+
   (b&&c.depth?'<b>'+esc(f.deeper?Math.abs(c.next):row.value)+' cm</b>':trackStepper(c,row,'value',c.unit))+'</div></div>'+
   measureUI.editButton(c,row,j)+effortControls(c,i,j)+'</section>'+
   (canStop?'<div class="rangeFinish">'+trackBtn('pick:stop:Planned',f.stop==='Planned'?'Planned stop selected · Undo':'Finish at '+x.minSets+' sets',f.stop==='Planned')+'</div>':'')+
   '<div class="focusFlags">'+(x.reference?'':trackBtn('toggle:confirmed',f.confirmed?'Setup confirmed':'Confirm setup',!!f.confirmed))+trackBtn('toggle:changed','Setup changed',!!f.changed)+trackBtn('toggle:slow','Slower rep',!!f.slow)+trackBtn('toggle:form','Form break',!!f.form)+'</div>'+
   (f.changed?'<label>What changed?<textarea rows="1" class="expandField" maxlength="120" data-field="note">'+esc(f.note||'')+'</textarea></label>':'')+
   (undo&&!live.hold?'<button class="undoSet" data-do="undoSet">Undo last set · '+esc(live.cards[last.i].x.n)+'</button>':'')+
   '<details class="setMore"><summary>Effort, technique &amp; more</summary>'+
   (x.note?'<p>'+esc(x.note)+'</p>':'')+(c.previous?'<p>Previous · '+esc(c.previous)+'</p>':'')+
   (b?'':trackBtn('toggle:shortRest','Rest cut short',!!f.shortRest))+
   (f.slow?trackBtn('toggle:cleanFirst','Normal first set',!!f.cleanFirst):'')+
   (b&&c.next!=null?trackBtn('toggle:deeper','Test '+esc(wallGuide(state,c.next)),!!f.deeper):'')+
   (b&&(f.deeper?c.next:b.a.depth)<0?trackBtn('toggle:full','Full strict range',!!f.full):'')+
   trackBtn('adjustCard:'+i,'Edit all sets and notes')+labStrip(globalThis.trackLab?.completedLabs(c),c)+'</details></section>'
 }

 function snapshot(el){
  const node=document.activeElement
  if(!node||!el.contains(node)||node===el)return null
  return {card:node.closest('[data-card]')?.dataset.card,row:node.closest('[data-row]')?.dataset.row,
   action:node.dataset.do,field:node.dataset.field,id:node.id}
 }
 function restore(was,el){
  if(!was)return
  const attr=was.action?'[data-do="'+was.action+'"]':was.field?'[data-field="'+was.field+'"]':was.id?'#'+was.id:''
  if(!attr)return
  let target=el.querySelector((was.card!=null?'[data-card="'+was.card+'"] ':'')+(was.row!=null?'[data-row="'+was.row+'"] ':'')+attr)
  if(!target&&was.card!=null&&live.quick){
   const card=el.querySelector('.quickCard[data-card="'+was.card+'"]')
   target=card?.querySelector(attr)||card?.querySelector('.quickEdit,.quickTitle')
  }
  if(!target)target=el.querySelector(attr)
  if(!target||target.hidden||target.disabled)target=el.querySelector('.workButtons .saveSet button,.workButtons [data-do=finish],#restPill [data-do=stop]')||el.querySelector('.sessionBar [data-do=finish]')
  if(target?.closest('.sessionBar')&&getComputedStyle(target.closest('.sessionBar')).display==='none')target=el.querySelector('.shortTools '+attr)
  target?.focus({preventScroll:true})
  const content=$('#workContent')
  if(target&&content.contains(target)){
   const box=content.getBoundingClientRect(),at=target.getBoundingClientRect()
   if(at.top<box.top||at.bottom>box.bottom)target.scrollIntoView({block:'nearest'})
  }
 }
 function accessibility(el,d){
  for(const node of el.querySelectorAll('[data-card] button,[data-card] input,[data-card] textarea,[data-card] select')){
   const i=+node.closest('[data-card]').dataset.card,c=d.cards[i]
   if(!c)continue
   const j=node.closest('[data-row]')?.dataset.row??node.dataset.editSet
   const action=node.dataset.do||'',verb=node.getAttribute('aria-label')||node.textContent
   const prefix=c.x.n+(j==null?'':' · Set '+(rowIndex(c,+j)+1))
   const selector=action.startsWith('rate:')?' · Reps in reserve':action.startsWith('pick:')?' · '+(node.parentNode.querySelector('small')?.textContent||'Select'):(node.dataset.field&&!verb?' · '+(node.closest('label')?.textContent||node.dataset.field):'')
   if(!verb.startsWith(c.x.n))node.setAttribute('aria-label',prefix+selector+(verb?' · '+verb:''))
   if(/^pick:|^toggle:|^rate:|^done$/.test(action))node.setAttribute('aria-pressed',String(node.classList.contains('selected')||action==='done'&&c.rows[j]?.done||false))
  }
 }
 function draw(){
  const el=$('#track'),d=live,was=snapshot(el)
  const positionBefore=$('#workContent')?.scrollTop||0
  const {i,j}=position(d),c=d.cards[i],r=c.rows[j]
  const active=d.hold,done=d.cards.reduce((n,z)=>n+z.rows.filter(v=>v.done).length,0)
  const total=d.cards.reduce((n,z)=>n+z.rows.length,0)
  const complete=d.cards.every(v=>v.f.pain||v.f.stop==='Planned'||relatedStop(d,v)||v.rows.every(z=>z.done))
  const jump='<select id="jumpLift" aria-label="Jump to exercise">'+d.cards.map((v,k)=>opt(k,(k+1)+' · '+v.x.n+' ('+v.rows.filter(z=>z.done).length+'/'+v.rows.length+')',i)).join('')+'<option value="finish">Finish workout</option></select>'
  const nav=trackBtn('back','‹ Train',false,'Back to Train and keep workout')+trackBtn('discard','Cancel workout')+
   '<b aria-live="polite">'+(active?'Timing':done+'/'+total+'<span> logged</span>')+'</b>'+
   screenToggle(d.wake)+trackBtn('options','Options')+trackBtn('finish','Finish')
  const last=d.lastSet,canUndo=d.cards[last?.i]?.rows[last?.j]?.done
  const undo=quickLog.undoable(d)?trackBtn('undoBoth','Undo both'):canUndo?trackBtn('undoSet','Undo set',false,'Undo last set · '+d.cards[last.i].x.n):''
  const step=rowIndex(c,j)+1,action=r.done?'Undo set '+step:c.x.skillAttempts?'Log attempts':c.timed?'Start hold':'Log set '+step+' ✓'
  const useFinish=complete||d.overview||c.f.pain||relatedStop(d,c)
  const restoreReport=d.cards.some(v=>v.f.pain&&!v.f.location)
  const draftDate='<details class="sessionDate"><summary>'+esc(d.date)+' · Workout date</summary><label>Workout date<input id="trackDate" required type="date" max="'+localDate()+'" value="'+esc(d.date)+'"></label></details>'
  const primary=useFinish?'<button class="primary" data-do="finish">Finish &amp; save</button>':
    '<div class="saveSet" data-card="'+i+'"><div data-row="'+j+'"><button class="primary" data-do="done">'+action+'</button></div></div>'
  const toolbar=d.quick?(undo||(!complete?trackBtn('undoSet','Undo set',false,'No sets to undo',true):''))+(complete?primary:''):primary
  el.classList.add('sessionUI')
  el.classList.toggle('quickView',!!d.quick)
  viewport()
  el.innerHTML='<div class="tbar sessionBar"><div class="workNav">'+nav+'</div></div>'+
   '<div id="workContent"><div class="trackWrap"><div class="shortTools">'+nav+'</div>'+quickLog.modes(d)+
   '<div class="jumpLine"'+(d.quick?' hidden':'')+'>'+jump+'</div><div class="shortJump"'+(d.quick?' hidden':'')+'>'+jump.replace('id="jumpLift"','id="smallJump"')+'</div>'+
   (restoreReport?'<p class="twarn">Finish the pain report before saving. Choose Stop for pain to reopen it.</p>':'')+
   (d.quick?quickLog.list(d):d.overview?d.cards.map(trackCard).join(''):current(c,i,j))+draftDate+
   '<p class="sessionFoot">W'+d.w+' · Day '+(d.i+1)+' · '+
   (JSON.stringify(read(liveKey,null))===JSON.stringify(d)?'Draft saved on this device':'Changes awaiting save')+'</p></div></div>'+
   '<div class="workDock"><p id="trackError" role="alert"></p><div id="restPill" hidden></div><div class="workButtons">'+
   (active?'':toolbar)+'<button data-do="painNow" class="painNow">Stop for pain</button></div><div class="srOnly" role="status" id="timerStatus"></div></div>'
  $('#jumpLift').onchange=$('#smallJump').onchange=e=>{
   const k=e.target.value
   if(k==='finish')return $('#track [data-do=finish]').click()
   const target=d.cards[+k]
   d.focus={i:+k,j:Math.max(0,target.rows.findIndex(v=>!v.done))}
   drawTrack();scrollToSet(d);saveLive()
  }
  $('#workContent').scrollTop=positionBefore
  accessibility(el,d)
  tickTrack();restore(was,el)
 }
 function clockKey(d){
  return JSON.stringify([d.binding?state.cycleId:'',d.i,d.cards.filter(c=>c.id).map(c=>[c.x.n,c.x.s,c.x.rest,c.unit,c.b?.t.name||''])])
 }
 function clockSave(d){
  if(!d.startedAt||!d.expected||d.pairedWork||d.noWork||d.date!==localDate()||d.interrupted||d.hiddenAt||d.closedAt||d.cards.some(c=>c.f.pain||c.f.shortRest||c.splitDone||c.id&&c.rows.filter(r=>r.done).length!==c.x.s))return
  const duration=Math.round((Date.now()-d.startedAt)/60000)
  if(duration<1||duration>240)return
  const list=read('durations',[])
  if(!Array.isArray(list))return
  const row={key:clockKey(d),duration,predicted:d.expected,date:d.date,week:d.w,day:d.i}
  write('durations',[...list.slice(-99),row])
 }
 function durationText(s,w,i,cards){
  const list=read('durations',[])
  if(!Array.isArray(list))return ''
  const key=clockKey({binding:true,i,cards})
  const matched=list.filter(a=>a.key===key&&a.duration>0&&a.predicted>0).slice(-10)
  const times=matched.map(a=>a.duration).sort((a,b)=>a-b)
  const offsets=matched.map(a=>a.duration-a.predicted).sort((a,b)=>a-b)
  const median=v=>Math.round((v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2)
  const difference=median(offsets)
  const delta=!difference?'on estimate':Math.abs(difference)+' min '+(difference>0?'over':'under')+' estimate'
  return times.length>=3?'Your last '+times.length+' matched visits · '+times[0]+'–'+times.at(-1)+' min, typical '+median(times)+' min · '+delta:
   'Estimated time · '+times.length+' of 3 matching visits for a personal range'
 }
 return {draw,advance,control,position,signalMode,signal,clockSave,durationText,scrollToSet,cancelWorkout,guidance}
})()
