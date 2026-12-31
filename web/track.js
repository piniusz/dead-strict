// The draft stays on this device. Only finished records enter the plan.
let live=null,trackClock,trackWake,trackAudio,wakeUnavailable=false
const liveKey='live-workout'
function trackOpen(s,w,i,x,j){
 const id=w+'-'+i+'-'+j
 return x.s>0&&!x.untested&&!x.paused&&!x.optionalOff&&!x.replaced&&!s.checks[id]&&!s.logs[id]&&!s.imported?.[id]
}
function trackTests(s,d){
 if(!d.benchmarks.length)return []
 const today=typeof localDate==='function'?localDate():null
 const available=testDensity(s,today).remaining
 const ready=d.benchmarks.filter(b=>!b.reason&&!b.record&&!s.imported?.[b.id]&&!testVisit(s,b,today))
 const booked=ready.filter(b=>s.visits?.[b.id]?.date===today)
 if(booked.length)return booked.slice(0,available)
 const regular=ready.filter(b=>!b.separate)
 if(regular.length)return regular.slice(0,available)
 // Extra tests stay on a separate fresh day, as on the Plan card.
 if(d.benchmarks.some(b=>b.record?.date===today&&!b.record.skip))return []
 return ready.slice(0,1)
}
function trackButton(d,w,i){
 if(blockStart(w)!==activeStart(state)||state.readiness?.[w+'-'+i]==='rest')return ''
 if(!d.list.some((x,j)=>trackOpen(state,w,i,x,j))&&!trackTests(state,d).length)return ''
 const draft=read(liveKey,null)
 return '<button class="primary wide launch" data-track="'+i+'">'+(draft?.w===w&&draft.i===i?'Resume':'Start')+' workout</button>'
}
function lastIncrement(s,x){
 const rows=Object.values(s.logs||{}).filter(a=>a.aux&&a.snapshot?.n===x.n&&
  +a.loadStep>=.25&&+a.loadStep<=10&&Number.isInteger(4*a.loadStep))
 return rows.sort((a,b)=>String(b.loggedAt).localeCompare(String(a.loggedAt)))[0]?.loadStep
}
// Draft rows are local to today's visit. The prescription and saved set
// numbers refer to the full exercise, including rows before a split.
function rowIndex(c,j){
 return c.splitRows?.[j]??j+(c.splitDone||0)
}
function trackerSetTarget(c,j){
 return targetAt(c.x,rowIndex(c,j))
}
function trackerValue(c,j){
 return c.x.valuesBySet?.[rowIndex(c,j)]??(implementLoad(c.x)&&!c.val?'':c.val)
}
// A raised head target and the floor share the same scale. Keep the setup
// in sync when stepping across zero, including calibration and its undo.
function trackerDepthSetup(x,value,setup){
 if(!x.classic2||x.model?.kind!=='depth'||!x.model.partial||!specified(value)||
    !['Floor','Raised target'].includes(setup?.direction))return setup
 return {...setup,direction:+value===0?'Floor':'Raised target'}
}
function setTrackerValue(c,r,value){
 r.value=value
 if(r.setup)r.setup=trackerDepthSetup(c.x,value,r.setup)
}
function prescribedSetup(x,i){
 return {...(x.valuesBySet||x.setupsBySet?classic2SetRef(x,i):x.reference)}
}
function setCue(x,i,unit){
 const v=x.valuesBySet?.[i],detail=x.setNotes?.[i]??(v!=null?recapLoad(v,unit,x):'')
 if(!detail)return ''
 const label=x.progression?.top?(i<x.progression.top?'Top set':'Back-off'):''
 return [label,detail].filter(Boolean).join(' · ')
}
function trackerNote(c,j){
 const {x}=c
 const cue=setCue(x,rowIndex(c,j),c.unit)
 const original=c.calibrated?.targets.some(t=>t.number===j+1)?'Original plan':''
 return [x.primer?'Technique singles':original,cue,x.note].filter(Boolean).join(' · ')
}
function calibratedRir(c,j,value){
 const bias=rowIndex(c,j)===0?c.x.calibration?.bias||0:0
 return +Math.max(0,parseInt(value)-bias).toFixed(2)
}
function trackerFinishRir(c,j){
 return !c.splitDone&&!c.f.stop&&!c.f.pain&&rowIndex(c,j)===c.x.s-1&&isolationFinishRir(c.x)
}
function trackerLowRir(c,j,value){
 const last=trackerFinishRir(c,j)
 return specified(value)&&calibratedRir(c,j,value)<(last?parseInt(last):+c.x.rir)
}
function rowGoal(c,j){
 if(c.calibrated?.field==='reps'){
  const target=c.calibrated.targets.find(r=>r.number===j+1)
  if(target)return target.reps
 }
 return c.x.repsBySet?trackerSetTarget(c,j):c.x.r
}
function repText(n){return n+(+n===1?' rep':' reps')}
function canStopAtMinimum(c){
 const {x,rows,f}=c
 return x.minSets&&!c.splitDone&&!f.changed&&!f.form&&!f.pain&&!f.slow&&!f.shortRest&&
  ['2','3','4','5+'].includes(f.last)&&rows.filter(v=>v.done).length===x.minSets&&
  rows.slice(0,x.minSets).every((r,j)=>r.done&&r.reps>=trackerSetTarget(c,j)&&r.value===c.val)
}
function trackItems(s,w,i){
 const d=sessionWeek(s,w)[i],cards=[]
 if(blockStart(w)!==activeStart(s)||s.readiness?.[w+'-'+i]==='rest')return cards
 function add(x,id,b){
  if(id&&!b)x={...x,logSlot:exerciseIdentity(s,id,x)}
  const t=b?.t,a=b?.a,box=x.n==='Box HSPU'
  const wall=t?.name==='Wall HSPU partials'
  const depth=wall||x.model?.kind==='depth'||a?.wallSlot
  const val=b?(wall?Math.abs(a.depth??s.c.block):a.wallSlot?a.wallDeficit:box?boxVest(s.c,t,a):b.testKg||a.kg||0):Math.abs(x.model?.next??x.loadKg??loadOn(x))
  const prior=(b||id===null)?null:Object.entries(s.logs).filter(([k,z])=>parseInt(k)<w&&k.slice(k.indexOf('-'))===id.slice(id.indexOf('-'))&&z.snapshot?.n===x.n).sort(([k],[m])=>parseInt(m)-parseInt(k))[0]
  const recentStep=x.slot&&lastIncrement(s,x)
  const last=prior?.[1],step=depth?1:box?s.c.vestStep||2.5:isWeightedPull(x)||s.c.classic2&&x.n==='Weighted dip'?s.c.increment||2.5:+recentStep||1
  const target=targetAt(x,0)
  const next=wall&&!s.c.classic2&&b.eligible&&!Object.entries(s.benchmarks||{}).some(([k,r])=>parseInt(k)===w&&r.change)?wallNext(s,t,a):null
  const cap=b&&box?s.c.classic2?val:boxTrial(s,t,w,a,b.eligible).cap:null
  const unit=depth?(wall?(a.depth??s.c.block)>=0:x.model?.partial)?'Target cm':'Deficit cm':'kg'
  const previous=b?resultLabel(t,a):last?'W'+parseInt(prior[0])+' · '+(last.actual||dose(last.snapshot))+(depth&&last.modelValue!=null?' at '+last.modelValue+' cm':last.actualLoad?' at '+last.actualLoad+' kg':''):''
  // The next rep is optional. Grade against the minimum of the prescribed range.
  const card={x,id,b,unit,step,depth:!!depth,previous,target,val,next,cap,timed:String(x.r).endsWith('s'),f:{}}
  card.rows=Array.from({length:x.s},(_,j)=>({reps:x.repAim??targetAt(x,j),value:trackerValue(card,j),done:false}))
  cards.push(card)
  if(s.c.classic2&&box&&b)cards.at(-1).fixedTest=true
  if(s.evidenceVersion===2){
   if(b){
    const baseline=referenceSetup(s,b.t,x,w,b.a)
    card.x.reference=baseline
   }
   for(const [j,r] of card.rows.entries())r.setup=prescribedSetup(x,j)
  }
  if(id&&!b&&s.splitSets?.[id]){
   const start=Math.min(x.s,s.splitSets[id])
   card.splitDone=start
   // All sets permits out-of-order logging. Use the actual saved numbers
   // for ladders, falling back to the sequential count in older records.
   if(x.repsBySet||x.valuesBySet||x.setupsBySet){
    const recorded=Object.entries(s.logs).filter(([k,a])=>k.startsWith(id+'-part-')&&a.split)
     .flatMap(([,a])=>a.sets?.map(r=>r.number)||[])
    if(recorded.length===s.splitSets[id]&&recorded.every(n=>Number.isInteger(n)&&n>0)){
     const left=card.rows.flatMap((_,j)=>recorded.includes(j+1)?[]:[j])
     card.splitDone=x.s-left.length
     if(left.some((n,j)=>n!==j+card.splitDone))card.splitRows=left
    }
   }
   card.rows=card.splitRows?card.splitRows.map(j=>card.rows[j]):card.rows.slice(card.splitDone)
   if(!card.rows.length)cards.pop()
   else{card.f.stop='Interrupted';card.target=trackerSetTarget(card,0)}
  }
 }
 const tests=trackTests(s,d)
 tests.forEach((b,j)=>{
  const reps=b.weighted?Math.max(4,Math.min(8,b.a.max)):Math.min(b.a.max,adaptiveTestMax(s.c,b.t))
  const x={n:b.t.name,note:(b.separate?'Separate fresh day · ':'')+b.setup,s:1,r:reps+(b.t.seconds?'s':''),rest:j<tests.length-1?9:5}
  if(b.adaptiveSkill||s.c.classic2&&adaptiveSkillType(x.n)||s.c.adaptive&&['planche','lever'].includes(movementKind(x.n))){
   x.adaptiveSkill=true
   if(movementKind(x.n)==='balance')x.skillAttempts=5
  }
  add(x,b.id,b)
 })
 d.list.forEach((x,j)=>{if(trackOpen(s,w,i,x,j))add(x,w+'-'+i+'-'+j)})
 d.practice.forEach(x=>add(x,null))
 if(typeof studio!=='undefined')studio.order(cards,c=>c.x,s.c,c=>c.b)
 else if(s.c.classic2&&typeof orderWallPrimer==='function')orderWallPrimer(cards,c=>c.x,c=>c.b)
 return cards
}
function trackSignature(cards){
 // Append new fields only when present to preserve existing drafts.
 return JSON.stringify(cards.map(({id,x,b,val,cap,next,splitRows})=>[id,x.n,x.s,x.r,x.note,x.rir,x.modification,x.model?.key,x.testKey,x.handHeight,x.grip,x.boxSetup,b?.a,val,cap,next,
  ...(x.adjustment?[x.adjustment.kind,x.minSets]:[]),...(x.repsBySet?[x.repsBySet]:[]),...(x.skillAttempts?[x.skillAttempts]:[]),
  ...(x.valuesBySet||x.setupsBySet?[x.valuesBySet,x.setupsBySet,x.setNotes]:[]),
  ...(splitRows?[splitRows]:[]),...(x.finalRir?[x.finalRir]:[])]))
}
function trackFeedback(c,date){
 const {x,f}=c,sets=c.rows.flatMap((r,i)=>r.done?[{...setData(c,r,i),number:rowIndex(c,i)+1}]:[]),rows=sets,first=rows[0]
 if(f.pain&&(!f.location||!specified(f.painScore)))throw Error(x.n+' · Select a joint and discomfort score.')
 if(!first&&f.pain){
  // Undoing a set changes the work count. Keep the symptom report separate.
  return feedbackRecord(x,{workoutDate:date,actual:'',complete:'no',joints:'',stopReason:'Pain',
   location:f.location,side:f.side||'Unspecified',discomfort:f.painScore,unusual:f.unusual?'on':'',
   notes:'Stopped for joint symptoms before completing a set.'})
 }
 if(!first)return
 if(!x.auxId&&!specified(first.rir)&&specified(f.first))first.rir=f.first
 if(!specified(rows.at(-1).rir)&&specified(f.last))rows.at(-1).rir=f.last
 if(rows.some(r=>!Number.isInteger(r.reps)||r.reps<0||!Number.isFinite(r.value)||r.value<0||r.value>(c.depth?60:300)))throw Error(x.n+' · Check reps, load or depth.')
 if(implementLoad(x)&&rows.some(r=>!(r.value>0)))throw Error(x.n+' · Set weight in kg before logging.')
 const changedUnit=rows.some(r=>r.unit!==first.unit)
 const mixed=changedUnit||rows.some(r=>r.value!==first.value)
 const loads=changedUnit?rows.map(r=>r.value+' '+r.unit).join(', '):rows.map(r=>r.value).join(', ')+' '+first.unit
 const complete=rows.length>=x.s&&rows.slice(0,x.s).every((r,j)=>
  (!(x.repsBySet||x.valuesBySet||x.setupsBySet)||r.number===j+1)&&r.reps>=targetAt(x,j))
 const a={workoutDate:date,actual:rows.map(r=>r.reps).join(', '),complete:complete?'yes':'no',joints:'',form:f.form?'no':'yes',speed:f.slow?'Slower':'Similar',slow:f.slow?'yes':'no',lastRir:f.last??'',location:f.pain?f.location:'',sticking:f.stick?f.point||'':'',notes:[f.changed&&f.note,mixed&&'Per set · '+loads].filter(Boolean).join(' · ')}
 a.sets=sets
 if(c.calibrated&&calibrationMatches(c)&&c.calibrated.targets.some(t=>sets.some(r=>
  r.number===t.number&&r.value===t.value&&r.reps>=t.reps)))a.calibration=structuredClone(c.calibrated)
 if(sets[0].rir!=='')a.firstRir=sets[0].rir
 if(sets.at(-1).rir!=='')a.lastRir=sets.at(-1).rir
 if(rows.length<x.s&&f.stop)a.stopReason=f.stop
 if(f.changed||sets.some(r=>r.unit!==c.unit))a.setupChanged=true
 if(f.shortRest)a.shortRest=true
 if(c.splitDone){a.split=true;a.stopReason='Interrupted'}
 if(c.depth)a.modelValue=String(first.value)
 else a.actualLoad=mixed&&x.slot?'':String(first.value)
 if(x.slot)a.loadStep=String(c.step)
 if(x.model){
  a.firstRir=specified(sets[0].rir)?sets[0].rir:f.first??''
  if(rows.length===1){
   const single=[sets[0].rir,f.first,f.last].find(specified)??''
   a.firstRir=a.lastRir=single
  }
 }
 if(!a.setupChanged&&!mixed&&!f.form&&(f.confirmed||!x.reference&&(x.model||x.n==='Box HSPU'||x.modification==='peak')))a.standardSet='on'
 if(a.stopReason==='Planned'){
  if(!f.pain&&rangeMet(x,a))a.complete='yes'
  else delete a.stopReason
 }
 if(f.slow&&f.cleanFirst&&x.model)a.cleanFirst='on'
 if(x.returning)a.supportUsed=f.note||''
 if(f.pain){
  a.stopReason='Pain'
  a.side=f.side||'Unspecified';a.discomfort=f.painScore
  if(f.unusual)a.unusual='on'
 }
 const labs=globalThis.trackLab?.completedLabs(c)
 if(labs?.length)a.labs=labs
 return feedbackRecord(x,a)
}
function trackBenchmark(s,c,date,w){
 const {b,f}=c,{t,a}=b,{value,setup}=c.rows[0],reps=measureValue(t.name,setup,c.rows[0].reps)
 if(date<a.date||!Number.isInteger(reps))throw Error('Check the test date and enter whole reps or seconds.')
 const r={date,max:reps,mode:'test',confirmed:false,change:false,testRir:modelSpec(s,t,a)?f.test??'':null}
 const nextSupport=c.rows[0].nextSupport??a.nextSupport
 if(s.c.classic2&&nextSupport!=null)r.nextSupport=nextSupport
 if(f.changed)r.setupChanged=true
 if(f.form)r.form='no'
 if(f.slow)r.slow='yes'
 if(setup){r.setupValues={...setup};r.setupVerified=!!f.confirmed&&!measuredIssue(t.name,setup);if(specified(setup.bw))r.bw=+setup.bw}
 const issue=(s.c.adaptive||s.c.classic2&&adaptiveSkillType(t.name))&&skillCheckIssue(t.name,setup)
 if(issue)throw Error(t.name+' · '+issue)
 if(reps<(b.weighted?1:adaptiveTestMin(s.c,t))||reps>adaptiveTestMax(s.c,t))throw Error(t.name+' · Check the test range or uncheck this set and skip the test in Plan.')
 if(t.name==='Weighted dip'){
  if(!dipAllowed(s,w,value,r.bw))throw Error('Check the dip station and the combined load.')
  r.dipSetup=s.c.dipSetup
 }
 if(t.weighted){
  if(value<.25||value>200||value%0.25||b.weighted&&(!a.grip||!pullAllowed(s,w,value)))throw Error('Check the tested grip, load and station limit.')
  r.kg=value
  if(b.weighted)r.grip=a.grip
 }
 if(boxDay(t)){
  if(s.c.classic2&&(value!==c.val||c.x.reference?.boxDepth!=null&&+setup?.boxDepth!==+c.x.reference.boxDepth))throw Error('Repeat the measured box depth and vest load.')
  if(value>c.cap||value%0.25||!vestAllowed(s,value))throw Error('Check vest limit · Maximum '+c.cap+' kg.')
  r.vest=value;r.change=value>c.val
 }
 if(a.wallSlot){r.wallSlot=a.wallSlot;r.wallDeficit=a.wallDeficit}
 if(t.name==='Wall HSPU partials'){
  r.change=!s.c.adaptive&&!s.c.classic2&&!!f.deeper&&c.next!=null;r.depth=r.change?c.next:a.depth??s.c.block
  r.full=!!f.full&&r.depth<0
  if(r.depth<0)r.handHeight=s.c.handHeight
 }
 if(c.depth&&setup&&Math.abs(r.depth??r.wallDeficit)!==value)throw Error('Use the selected test distance. Keep a different setup in the training log instead.')
 if(typeof measureUI!=='undefined'){
  const issue=measureUI.issue(s,t,r)
  if(issue)throw Error(issue)
 }
 return benchmarkRecord(s,t,w,r)
}
function trackResult(s,d){
 const out=structuredClone(s)
 const tests=d.cards.filter(c=>c.b&&c.rows.some(r=>r.done)&&!c.f.pain)
 const crowded=tests.length&&testDensity(s,d.date,tests.map(c=>c.id)).excess
 let changes=Object.entries(s.benchmarks||{}).filter(([k,b])=>parseInt(k)===d.w&&b.change).length
 let saved=0
 for(const c of d.cards){
  if(!c.rows.some(r=>r.done)&&!c.f?.pain)continue
  if(c.f?.pain&&(c.b||!c.x.id&&!c.x.auxId)){
   const id=d.w+'-'+d.i+'-pain-'+(c.id||d.cards.indexOf(c))+'-'+(d.draftId||d.date)
   const report=trackFeedback({...c,rows:[]},d.date)
   report.attempt=c.b?'Retest':'Warm-up'
   if(c.rows.some(r=>r.done))report.attemptedValues=c.rows.filter(r=>r.done).map(({reps,value})=>({reps,value}))
   saveExercise(out,id,report)
   saved++;continue
  }
  if(c.b){
   const r=trackBenchmark(s,c,d.date,d.w)
   if(r.change&&++changes>1)throw Error('Use just one harder setup at review.')
   if(crowded){r.cluster=true;r.confirmed=false;r.point=null}
   saveBenchmark(out,c.id,c.b,d.w,r)
  }else if(c.id){
   if(c.x.id||c.x.auxId)saveExercise(out,c.id,trackFeedback(c,d.date))
   else out.checks[c.id]=c.rows.every(r=>r.done)&&c.rows.length>=c.x.s
  }else continue
  saved++
 }
 if(!saved&&['Time','Interrupted','Unknown','Fatigue','Equipment'].includes(d.noWork)){
  const visits=out.endedVisits??=[]
  if(!visits.some(v=>v.id===d.draftId))visits.push({id:d.draftId,date:d.date,week:d.w,day:d.i,reason:d.noWork})
  return out
 }
 if(!saved)throw Error('Check off at least one working set or test.')
 return out
}
function morningGroups(s,today){
 const days={}
 for(const [id,a] of Object.entries(s.logs||{})){
  const day=a.workoutDate||a.date||(a.loggedAt&&typeof localStamp==='function'?localStamp(a.loggedAt).slice(0,10):a.loggedAt?.slice(0,10))
  if(!a.joints&&day&&trainingDayNumber({workoutDate:day})!=null&&day<today)(days[day]??=[]).push(id)
 }
 return days
}
function morningResult(s,date,flags={},selected=null){
 const out=structuredClone(s)
 for(const id of morningGroups(s,localDate())[date]||[]){
  if(selected&&!selected.includes(id))continue
  const a=out.logs[id],f=flags[id]
  a.during??=symptomObservation(a,date)
  a.morning={...symptomObservation(f||{},localDate()),response:f?'worse':'ok'}
  a.joints=f?'worse':'ok'
  if(f&&+f.discomfort>=+a.during.discomfort){
   a.location=f.location;a.side=f.side;a.discomfort=f.discomfort
  }
  if(f?.unusual)a.unusual='on'
  a.updatedAt=new Date().toISOString()
 }
 return out
}
function trackCommit(next){
 if(persist(next))return true
 alert('Could not save. Check device storage and cloud status before retrying.')
 return false
}
function morningTitle(date,count,today){
 const prior=new Date(today+'T00:00:00Z')
 prior.setUTCDate(prior.getUTCDate()-1)
 const title=prior.toISOString().slice(0,10)===date?"Yesterday's workout":'Morning check · '+date
 return title+' · '+count+' exercise'+(count===1?'':'s')
}
function renderTrackHome(){
 const host=$('#trackHome'),d=read(liveKey,null)
 host.innerHTML=(d?'<div class="morning"><b>Workout in progress · W'+Number(d.w)+' · Day '+(Number(d.i)+1)+'</b><button data-resume>Resume</button><button type="button" data-discard>Cancel workout</button></div>':'')+Object.entries(morningGroups(state,localDate())).sort().map(([date,ids])=>'<section class="morning checkDue"><b>'+esc(morningTitle(date,ids.length,localDate()))+'</b><span>How do your joints feel?</span><button data-ok="'+esc(date)+'">All good ✓</button><button data-flag="'+esc(date)+'">Something hurts</button></section>').join('')
 const visit=state.endedVisits?.at(-1)
 if(visit?.date===localDate())host.innerHTML+='<p class="effortNote">Day '+(Number(visit.day)+1)+' visit saved · '+esc(visit.reason)+' · No sets added. Resume when ready.</p>'
 if(state.recoveredWorkouts?.length)host.innerHTML+='<details><summary>Recovered workout notes</summary>'+state.recoveredWorkouts.map((note,i)=>'<p>'+esc(note)+' <button type="button" data-dismiss-note="'+i+'">Dismiss</button></p>').join('')+'</details>'
 if(typeof sessionStore!=='undefined'&&sessionStore.conflicts().length)host.innerHTML+='<button type="button" class="btn wide" data-conflicts>Review conflicting workout copies</button>'
 const noteKey=typeof sessionStore==='undefined'?'work-notes':sessionStore.noteKey()
 const notes=read(noteKey,[])
 if(Array.isArray(notes)&&notes.length)host.innerHTML+='<details><summary>Recovered local notes · '+notes.length+'</summary><p>Enter any symptoms in your workout before training.</p>'+notes.map(v=>'<p>'+esc(v.text)+' <button type="button" data-local-note="'+esc(v.id)+'">Dismiss</button></p>').join('')+'</details>'
 host.onclick=e=>{
  const k=e.target.dataset
  if(k.localNote&&confirm('Remove this recovered note from this device?')){
   if(write(noteKey,read(noteKey,[]).filter(v=>v.id!==k.localNote)))renderTrackHome()
   return
  }
  if(k.conflicts!=null)return sessionStore.resolve()
  if(k.dismissNote!=null){
   const recoveredWorkouts=state.recoveredWorkouts.filter((_,i)=>i!==+k.dismissNote)
   if(trackCommit({...state,recoveredWorkouts}))renderTrackHome()
   return
  }
  if(k.resume!=null)startTrack(d.w,d.i)
  if(k.discard!=null){
   if(typeof workoutUI!=='undefined')return workoutUI.cancelWorkout(d,false)
   if(confirm('Discard this unfinished workout, including any unsaved symptoms?')&&clearDraft(d))render()
  }
  if(k.ok&&trackCommit(morningResult(state,k.ok)))render()
  if(k.flag)morningSheet(k.flag)
 }
}
function morningSheet(date){
 const ids=morningGroups(state,localDate())[date]
 if(!ids?.length){renderTrackHome();return}
 show('Morning check','<form id="morningForm"><p>Select the exercises that felt worse. Unanswered exercises stay pending.</p>'+ids.map((id,i)=>{
  const a=state.logs[id]
  return '<section class="brief"><label class="field"><input type="checkbox" name="flag'+i+'">'+esc(a.snapshot?.n||id)+' · '+esc(a.snapshot?.note||'')+'</label><fieldset hidden disabled><label>Location<select required name="area'+i+'"><option value="">Choose joint</option>'+['Shoulder','Elbow','Wrist','Other'].map(v=>opt(v,v,a.location)).join('')+'</select></label><label>Discomfort 0–10<input required type="number" min="0" max="10" name="pain'+i+'" value="'+esc(a.discomfort||'')+'"></label><label>Side<select name="side'+i+'">'+['Unspecified','Left','Right','Both'].map(v=>opt(v,v,a.side)).join('')+'</select></label><label class="field"><input type="checkbox" name="sharp'+i+'">Sharp or unusual</label></fieldset></section>'
 }).join('')+(ids.length>1?'<label class="field"><input type="checkbox" name="othersOk">All remaining exercises felt no worse</label>':'')+'<p role="alert" id="morningError"></p><button class="primary wide">Save morning check</button></form>')
 const form=$('#morningForm')
 form.onchange=e=>{if(e.target.name.startsWith('flag')){const group=e.target.closest('section').querySelector('fieldset');group.disabled=group.hidden=!e.target.checked}}
 form.onsubmit=e=>{
  e.preventDefault()
  const data=new FormData(form),flags={}
  ids.forEach((id,i)=>{if(data.has('flag'+i))flags[id]={location:data.get('area'+i),discomfort:data.get('pain'+i),side:data.get('side'+i),unusual:data.has('sharp'+i)}})
  if(!Object.keys(flags).length){$('#morningError').textContent='Select the exercises that felt worse, or close and choose All good if none did.';return}
  const selected=data.has('othersOk')?ids:Object.keys(flags)
  if(!morningGroups(state,localDate())[date]?.length){$('#morningError').textContent='Check your local date. Recovery must be recorded later.';return}
  if(trackCommit(morningResult(state,date,flags,selected))){$('#dialog').close();render()}
 }
}
function symptomReport(id,a){
 const date=a.workoutDate,today=localDate()
 show('Joint report','<p>'+esc(a.snapshot.n)+' · '+esc(date)+' · 0 sets</p><p>'+esc(a.location)+' · '+esc(a.side)+' · '+esc(a.discomfort)+'/10'+(a.unusual?' · Sharp or unusual':'')+'</p>'+symptomDetails(a)+
  '<p>'+esc(verdictLabel(a,state,id))+'</p>'+
  (!a.joints&&date<today?'<p>Use the morning check on Train to update recovery for this workout.</p>':'')+
  '<button class="btn wide" id="clearReport">Remove report</button>')
 $('#clearReport').onclick=()=>{
  if(!confirm('Remove this symptom report? Related training may become available again.'))return
  const next=structuredClone(state)
  delete next.logs[id];delete next.checks[id]
  if(trackCommit(next)){$('#dialog').close();render()}
 }
}

function trackBtn(action,label,active=false,title='',disabled=false){
 return '<button type="button" data-do="'+action+'"'+(active?' class="selected"':'')+(title?' aria-label="'+esc(title)+'"':'')+(disabled?' disabled':'')+'>'+label+'</button>'
}
function trackChips(c,key,title,options){
 return '<div class="tchips"><small>'+title+'</small>'+options.map(v=>trackBtn('pick:'+key+':'+v,v,c.f[key]===v)).join('')+'</div>'
}
function trackStepper(c,row,key,label,showLabel=false){
 if(key==='value'&&c.fixedTest)return '<b>'+esc(c.val)+' kg · Test vest</b>'
 if(key==='value')label=measuredUnit(label,row.setup)
 const caption=label==='kg'?(implementLoad(c.x)?'Weight (kg)':'Added kg'):label==='seconds'?'Seconds':label==='reps'?'Reps':label
 // One-arm scores and best hold times come from the recorded attempts.
 if(key==='reps'&&c.x.adaptiveSkill&&(c.x.skillAttempts&&c.timed||movementKind(c.x.n)==='unilateral')){
  const score=measureValue(c.x.n,row.setup,'—')
  return '<b>'+(showLabel?esc(caption)+' · ':'')+esc(score)+'</b>'
 }
 return '<div class="stepper">'+(showLabel?'<span class="stepLabel">'+esc(caption)+'</span>':'')+trackBtn('minus:'+key,'−',false,'Decrease '+label)+'<input aria-label="'+label+'" inputmode="'+(key==='reps'?'numeric':'decimal')+'" type="number" min="0" step="any" data-field="'+key+'" value="'+esc(row[key])+'">'+trackBtn('plus:'+key,'+',false,'Increase '+label)+'</div>'
}
function previousSets(s,c,raw=false){
 if(!c.id||c.b)return []
 const [week,...slot]=c.id.split('-')
 for(let w=week-1;w>0;w--){
  const a=s.logs[[w,...slot].join('-')],x=a?.snapshot
  if(!x||x.n!==c.x.n||x.testKey!==c.x.testKey||x.grip!==c.x.grip||x.boxSetup!==c.x.boxSetup)continue
  if(!a.actual?.trim())return []
  const reps=a.actual.trim().split(/[, ]+/)
  const mixed=a.notes?.match(/Per set · ([\d., ]+) (kg|Target cm|Deficit cm)/)
  const loads=mixed?.[1].split(/, */)
  return reps.map((n,j)=>{
   const set=a.sets?.[j]
   const rir=[set?.rir,j===0?a.firstRir:null,j===reps.length-1?a.lastRir:null].find(specified)??''
   const value=set?.value??(loads?loads[j]:c.depth?a.modelValue:a.actualLoad)
   const unit=set?.unit||mixed?.[2]||(c.depth?x.model?.partial?'Target cm':'Deficit cm':'kg')
   if(raw)return {n,rir,value,unit,log:a}
   const load=value!=null&&value!==''?' @ '+value+' '+(unit==='kg'?'kg':unit==='Target cm'?'cm target':'cm deficit'):''
   return 'Last: '+n+(c.timed?'s':'')+load+(rir!==''&&rir!=null?', RIR '+rir:'')
  })
 }
 return []
}
function labStrip(labs,card,log){
 if(!labs?.length)return ''
 const rows=card.rows.filter(r=>r.done)
 return '<div class="labStrip"><strong>Lab</strong>'+labs.map(lab=>{
  const i=lab.setIndex-1
  const label='S'+(i+1)+' · '+(lab.paceLoss==null?'Timed':Math.abs(lab.paceLoss)+'% '+(lab.paceLoss<0?'gain':'loss'))
  const first=log?.firstRir??card.f.first,last=log?.lastRir??card.f.last
  const rir=i===0&&first!=null&&first!==''?first:i===rows.length-1?last:''
  const summary=esc(label+(rir!==''&&rir!=null?' · RIR '+rir:''))
  return log?'<span>'+summary+'</span>':trackBtn('detach:'+i,summary+' ×',false,'Remove Lab summary for set '+(i+1))
 }).join('')+'</div>'
}
function labCardAction(card,compact=false){
 const lab=globalThis.trackLab
 return lab?.filmMode(card)?'<span class="labLaunch">'+trackBtn('lab',compact?'Lab':'Form Lab',false,'Open Form Lab')+'</span>':''
}
function relatedStop(d,c){
 const group=recoveryGroup(c.x.n)
 return !!group&&d.cards.some(o=>o.f.pain&&(!o.f.location||!specified(o.f.painScore)||o.f.unusual||+o.f.painScore>=5)&&recoveryGroup(o.x.n)===group)
}
function lowReserveLabel(reps,target){
 return reps<target?'Below target':'Harder than planned'
}
// The first set tests the prescription. Keep its actuals and the prescription
// intact. The optional change applies to untouched, planned rows on this card.
function calibrationFlagged(d,c){
 const f=c.f
 return f.form||f.pain||f.changed||f.slow||f.stick||f.shortRest||f.stop||relatedStop(d,c)
}
function calibrationOffer(s,d,c){
 const {x,rows}=c,m=x.calibration,r=rows[0],reserve=parseInt(x.rir)
 if(!s.c.classic2||!m||!c.id||c.b||c.splitDone||c.skippedCalibration||c.reduction||c.calibrated||
    x.light||x.paused||x.returning||x.reentry||x.modification||x.untested||x.adaptiveSkill||c.timed||
    calibrationFlagged(d,c)||
    !r?.done||r.reps<1||rows.slice(1).some(z=>z.done)||!Number.isFinite(reserve)||
    measuredUnit(c.unit,r.setup)!==c.unit||!compatibleSetup(x.n,prescribedSetup(x,0),r.setup)||equipmentIssue(s,x.n,d.w,r))return
 const {kind,confidence}=m,step=+m.step,rate=+m.rate,first=setData(c,r,0)
 if(first.value!==c.val&&!(kind==='reps'&&implementLoad(x)&&!c.val))return
 const short=Math.max(0,trackerSetTarget(c,0)-first.reps)
 const split=!!x.valuesBySet
 // One top set still needs a rating, even with no other top sets to adjust.
 const pending=rows.flatMap((z,j)=>j>0&&j<x.s&&!z.loadEdited&&!z.repEdited&&z.value===r.value&&
  (!split||trackerValue(c,j)===r.value)&&
  z.reps===(x.repAim??trackerSetTarget(c,j))&&compatibleSetup(x.n,r.setup,z.setup)?
  [{number:j+1,reps:z.reps,value:z.value}]:[])
 if(!specified(first.rir))return !short&&(split||pending.length&&(m.trial||d.w===1))?{prompt:true}:undefined
 // A hard weighted Explore already drops to the proven load. Offer one
 // fewer rep on untouched four-rep back-offs, without stripping more weight.
 if(split&&x.progression?.top===1&&x.adaptiveRole==='primary'&&(kind==='pull'||kind==='dip')&&
    calibratedRir(c,0,first.rir)<reserve){
  const targets=rows.flatMap((z,j)=>j>0&&j<x.s&&!z.loadEdited&&!z.repEdited&&z.reps===4&&
   trackerSetTarget(c,j)===4&&z.value===trackerValue(c,j)&&compatibleSetup(x.n,prescribedSetup(x,j),z.setup)?
   [{number:j+1,reps:3,value:z.value}]:[])
  if(targets.length)return {kind,first:{reps:r.reps,rir:r.rir,value:r.value,unit:c.unit},delta:-1,field:'reps',targets,confidence}
 }
 if(!pending.length)return
 // A missed rep already signals the shortfall. Avoid charging it again
 // through the expected reserve, which can triple the correction.
 const effort=calibratedRir(c,0,first.rir)-reserve
 const extra=Math.max(0,first.reps-trackerSetTarget(c,0))
 const gap=short?-short:effort<0?Math.min(0,effort+extra):effort,up=gap>=2
 // Leave one spare rep for fatigue. Never push depth further during a visit.
 if(!(gap<0||up)||up&&(short||split||!m.allowUp||reserve<2||kind==='depth'||
    d.cards.some(other=>other.x.calibration?.trial||other.calibrated?.delta>0)))return
 let field='reps',delta=up?1:-1
 if(kind!=='reps'&&rate>0&&step>0&&Number.isFinite(step+rate)){
  const depth=kind==='depth',target=c.unit==='Target cm',fixed=kind==='box'&&s.c.fixedVest
  if(up&&step>(gap-1)*rate)return
  const steps=up?1:Math.max(1,Math.round(-gap*rate/step))
  const value=+(r.value+(up||target?1:-1)*steps*step).toFixed(2)
  // Return a difficult second top set to the established dose. The planned
  // back-offs stay intact and are never reduced again by the first-set offer.
  const next=split?x.valuesBySet.at(-1):depth?Math.min(60,Math.max(target?0:step,value)):Math.max(0,value)
  if((up?next>r.value:target?next>r.value:next<r.value)&&!fixed&&(!up||next<=Math.min(m.limit??200,200))&&
     (kind!=='box'||classic2VestChange(s,r.value,next))&&
     !equipmentIssue(s,x.n,d.w,{...r,value:next})){
   field='value'
   delta=+(target?r.value-next:next-r.value).toFixed(2)
  }else if(up)return
 }else if(kind!=='reps'&&up)return
 const targets=pending.map(t=>({...t,[field]:+(t[field]+(field==='value'&&c.unit==='Target cm'?-delta:delta)).toFixed(2)}))
  .filter(t=>t.reps>0)
 if(!targets.length)return
 return {kind,first:{reps:r.reps,rir:r.rir,value:r.value,unit:c.unit},delta,field,targets,confidence}
}
function calibrationMatches(c){
 const r=c.rows[0],first=c.calibrated?.first
 return first&&r?.done&&first.reps===r.reps&&first.rir===r.rir&&first.value===r.value&&
  first.unit===measuredUnit(c.unit,r.setup)&&compatibleSetup(c.x.n,prescribedSetup(c.x,0),r.setup)
}
function restoreCalibration(c){
 const {field,targets}=c.calibrated
 for(const t of targets){
  const r=c.rows[t.number-1]
  if(!r||r.done||r[field]!==t[field]||(field==='value'?r.loadEdited:r.repEdited))continue
  if(field==='value')setTrackerValue(c,r,trackerValue(c,t.number-1))
  else r.reps=c.x.repAim??trackerSetTarget(c,t.number-1)
 }
 delete c.calibrated
}
// A suggestion changes only untouched draft fields. The original targets
// remain in c.val and the prescription snapshot for grading and review.
function remainingLoad(s,d,c){
 const {x,f,rows}=c,box=x.n==='Box HSPU'
 if(c.calibrated||x.calibration&&(calibrationFlagged(d,c)||c.skippedCalibration&&rows.findLastIndex(r=>r.done)===0))return
 if(!c.id||c.b||c.depth||c.timed||f.pain||f.form||f.changed||f.stop==='Planned'||relatedStop(d,c)||
    x.light||x.paused||x.returning||x.modification||!(isWeightedPull(x)||box||x.n==='Weighted dip'))return
 const from=rows.findLastIndex(r=>r.done),r=rows[from]
 if(!r||from===rows.length-1||!(r.value>0)||!(r.reps>0)||equipmentIssue(s,x.n,d.w,r))return
 const bw=+(r.setup?.bw??x.model?.bw??bodyAt(s,d.w)),load=+r.value,step=+c.step
 if(!(bw>0&&step>0&&Number.isFinite(bw+load+step)))return
 // Low reserve is a cue to rest. Only missed reps warrant a weight change.
 const missing=trackerSetTarget(c,from)-r.reps
 if(!(missing>0))return
 const estimate=load-.03*(bw+load)*missing
 const kg=x.valuesBySet&&load===c.val?x.valuesBySet.at(-1):box&&s.c.fixedVest?0:Math.max(0,+(Math.min(Math.round(estimate/step),Math.ceil(load/step)-1)*step).toFixed(2))
 if(box&&s.c.classic2&&!classic2VestChange(s,load,kg))return
 const pending=rows.flatMap((z,j)=>j>from&&!z.done&&!z.loadEdited&&z.value>kg&&(z.value===c.val||z.value===r.value)&&
  (!x.valuesBySet||trackerValue(c,j)===load&&z.value===load)&&
  !equipmentIssue(s,x.n,d.w,{...z,value:kg})?[j]:[])
 if(pending.length)return {from,kg,pending,reason:missing+' rep'+(missing===1?'':'s')+' short'}
}
function restoreLoad(c){
 const {kg,previous}=c.reduction
 for(const [j,value] of previous){
  const r=c.rows[j]
  if(r&&!r.done&&!r.loadEdited&&r.value===kg)r.value=value
 }
 delete c.reduction
}
function trackCard(c,i){
 const {x,b,f,rows}=c,completed=rows.filter(r=>r.done).length
 const chips=(key,title,options)=>trackChips(c,key,title,options)
 const toggle=(key,title)=>trackBtn('toggle:'+key,title,!!f[key])
 const rir=['0','1','2','3','4','5+']
 const wall=b&&c.depth,detail=x.id||x.auxId
 const blocked=relatedStop(live,c)
 const status=blocked?'<p class="twarn">Stop related work. Save the session and review Recovery.</p>':f.pain?'<p class="twarn">Stopped for pain. Save this workout to keep the report.</p>':''
 const prior=previousSets(state,c)
 const fields=rows.map((r,j)=>{
  const busy=live.hold?.i===i&&live.hold.j===j
  const held=!r.done&&!busy&&(blocked||f.pain)
  const label=held?'Held':busy?'Stop & log':r.done?'✓':c.timed&&!x.skillAttempts?'Start':'✓'
  const val=wall?'<b>'+Math.abs(f.deeper?c.next:c.val)+' cm</b>':trackStepper(c,r,'value',c.unit,true)
  const index=rowIndex(c,j),cue=setCue(x,index,c.unit)
  return (cue?'<small class="lastSet">'+esc(cue)+'</small>':'')+'<div class="trow'+(r.done?' checked':'')+'" data-row="'+j+'"><span>'+(index+1)+'</span><span>'+esc(b?'Test':rowGoal(c,j))+'</span>'+trackStepper(c,r,'reps',c.timed?'seconds':'reps',true)+val+trackBtn('done',label,r.done,held?'Paused for recovery':busy?'Stop & log':(r.done?'Undo':c.timed&&!x.skillAttempts?'Start':'Complete')+' set '+(index+1),held)+'</div>'+(prior[index]?'<small class="lastSet">'+esc(prior[index])+'</small>':'')+(typeof measureUI!=='undefined'&&(detail||b)?measureUI.editButton(c,r,j):'')
 }).join('')
 let feedback=''
 if(b){
  if(c.next!=null)feedback+=toggle('deeper','Test '+wallGuide(state,c.next))
  if((f.deeper?c.next:b.a.depth)<0)feedback+=toggle('full','Shoulders at hand level · Strict lockout')
  if(c.cap!=null&&!c.fixedTest)feedback+='<small>Maximum test vest · '+c.cap+' kg</small>'
  if(completed&&modelSpec(state,b.t,b.a))feedback+=chips('test','Test RIR · optional',rir.slice(0,5))
  feedback+='<small>'+(b.adaptiveSkill?esc(b.target)+'.':'Log one clean test only.')+' Confirm recovery tomorrow in Plan. Uncheck and skip a failed test.</small>'
 }else{
  if(x.skillAttempts)feedback+='<small>'+esc(dose(x))+' · Enter the full round in set details.</small>'
  else if(c.id)feedback+='<div class="tflex">'+trackBtn('add','+ Add set')+(rows.length>1?trackBtn('remove','Remove last'):'')+(x.slot?'<details class="stepEdit"><summary>Step · '+c.step+' kg</summary><label>Step kg <input type="number" min=".25" max="10" step=".25" data-field="step" value="'+c.step+'"></label></details>':'')+'</div>'
  const single=x.model&&completed===1&&(rows.length===1||f.early||rows.at(-1).done)
  if(single||rows[0].done&&x.model){
   feedback+=chips('first',single?'One set · first & last RIR':'First-set RIR',rir)
   const j=rows.findIndex(r=>r.done)
   if(f.first&&trackerLowRir(c,j,f.first))feedback+='<p class="twarn">'+lowReserveLabel(rows[j].reps,trackerSetTarget(c,j))+'. Ease back on the next set.</p>'
  }
  if(completed&&detail){
   const atMinimum=x.minSets&&completed===x.minSets
   if(!single&&(rows.at(-1).done||completed<rows.length&&f.early||atMinimum)){
    const last=trackerFinishRir(c,rows.findLastIndex(r=>r.done))
    feedback+=chips('last','Last-set RIR'+(last?' · Aim for '+esc(last):''),rir)
   }
   else if(!single||rows.length>1)feedback+=trackBtn('toggle:early',f.early?'Continue sets':'Ended early?',!!f.early)
   if(atMinimum){
    const canFinish=canStopAtMinimum(c)
    if(canFinish)feedback+='<div class="rangeFinish">'+trackBtn('pick:stop:Planned',f.stop==='Planned'?'Planned stop selected · Undo':'Finish at '+x.minSets+' sets',f.stop==='Planned')+
     '<small>'+(f.stop==='Planned'?'Lower target met. Save with Finish workout.':'Keep the last set only if you can maintain 2 RIR after full rest.')+'</small></div>'
    else feedback+='<small>At the lower target, record your last-set RIR. Stop for pain, a form break or slowing.</small>'
   }
   if(completed<x.s&&(f.early||atMinimum||rows.at(-1).done||rows.length<x.s))feedback+=chips('stop',atMinimum?'Other reasons to stop':'Skipped sets · defaults to hold',['Time','Interrupted','Fatigue','Failed'])
   if(typeof state!=='undefined'&&state?.effortAdjustments===true&&effortLift(state,x)&&x.model)feedback+=toggle('shortRest','Rest cut short')
   feedback+='<div class="tflex">'+trackBtn('clean','Clean & standard ✓',!['slow','form','changed','pain','stick'].some(k=>f[k]))+toggle('slow','Slower / grind')+toggle('form','Form break')+toggle('changed','Changed setup')+toggle('pain','Joint pain')+toggle('stick','Sticking point')+'</div>'
   if(f.slow&&x.model)feedback+='<label class="field"><input type="checkbox" data-field="cleanFirst" '+(f.cleanFirst?'checked':'')+'>First set was clean and at normal speed</label>'
   if(f.changed)feedback+='<label>Setup or support<textarea rows="1" class="expandField" maxlength="120" data-field="note" placeholder="Depth, load or assistance">'+esc(f.note||'')+'</textarea></label>'
   if(f.stick)feedback+=chips('point','Sticking point',stickingOptions(x))
   if(new Set(rows.filter(r=>r.done).map(r=>r.value)).size>1)feedback+='<small>Each set stays in history. Meet the planned weight or depth on every work set for normal credit.</small>'
  }
 }
 if(!completed||!detail||b)feedback+=toggle('pain',f.pain?'Clear joint report':'Stop for joint pain')
  if(f.pain){
   if(!completed)feedback+='<small>Finish workout to save this report with zero sets. You can also save other completed exercises.</small>'
   feedback+=chips('location','Joint',['Shoulder','Elbow','Wrist','Other'])+chips('side','Side',['Left','Right','Both'])+chips('painScore','Discomfort',Array.from({length:11},(_,n)=>String(n)))+toggle('unusual','Sharp or unusual')
  }
 if(typeof measureUI!=='undefined'&&(detail||b))feedback=measureUI.reviewCard(c)+feedback
 const change=x.adjustment||x.checkSetup?'<p class="effortNote"><b>'+esc(dose(x))+'</b> · '+esc(x.adjustment?.reason||x.checkSetup)+'</p>':''
 const reserve=c.splitDone||f.stop||f.pain?x.rir+' RIR':prescribedRirText(x)
 return '<section class="trackCard" data-card="'+i+'"><div class="tflex"><b>'+(b?'Retest · ':'')+esc(x.n)+'</b>'+labCardAction(c)+'<small>'+completed+'/'+rows.length+'</small></div><p>'+(c.calibrated?'Original plan · ':'')+esc(f.deeper?wallGuide(state,c.next):x.note)+(x.rir!=null?' · '+esc(reserve):'')+' · '+x.rest+' min rest</p>'+change+(x.boxSetup?'<p>'+esc(x.boxSetup)+'</p>':'')+(c.previous&&!prior.length?'<small>Last · '+esc(c.previous)+'</small>':'')+(!detail&&!b?'<small>'+(c.id?'Completion only':'Easy practice · Timer only')+'</small>':'')+status+(typeof workoutUI!=='undefined'?workoutUI.guidance(live,i):'')+'<div class="trow thead"><span>#</span><span>Goal</span><span>'+(c.timed?'Sec':'Reps')+'</span><span>'+(f.deeper?(c.next<0?'Deficit cm':'Target cm'):c.unit)+'</span><span>Done</span></div>'+fields+labStrip(globalThis.trackLab?.completedLabs(c),c)+feedback+'</section>'
}
function screenToggle(on){
 const unavailable=on&&wakeUnavailable
 const label=unavailable?'Keep screen on unavailable · Display timeout is automatic':'Keep screen on'
 return '<button type="button" class="wakeToggle'+(unavailable?' unavailable':on?' selected':'')+'" data-do="wake" aria-pressed="'+!!on+'" aria-label="'+label+'" title="'+label+'">'+
  '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="2.5" y="3.5" width="19" height="13" rx="2.5"/><path d="M12 17v3M8 20.5h8"/>'+
  (unavailable?'<path d="M12 6.5v4m0 2.5v.1"/>':on?'<circle cx="12" cy="10" r="2.8" fill="currentColor"/>':'<path d="M3 2l18 19"/>')+'</svg></button>'
}
function drawTrack(){
 for(const c of live.cards){
  if(c.calibrated&&(!calibrationMatches(c)||c.calibrated.delta>0&&calibrationFlagged(live,c)))restoreCalibration(c)
 }
 if(typeof workoutUI!=='undefined')return workoutUI.draw()
 const el=$('#track'),d=live,scroll=el.scrollTop
 el.innerHTML='<div class="trackWrap"><div class="tbar">'+trackBtn('back','‹ Train')+'<b>Track · W'+d.w+' / '+('Day '+(d.i+1))+'</b>'+screenToggle(d.wake)+trackBtn('discard','Cancel','', 'Cancel workout')+'<select id="jumpLift" aria-label="Jump to exercise"><option value="">Jump to exercise…</option>'+d.cards.map((c,i)=>'<option value="'+i+'">'+(i+1)+' · '+esc(c.x.n)+' ('+c.rows.filter(r=>r.done).length+'/'+c.rows.length+')</option>').join('')+'<option value="finish">Finish workout</option></select></div><details class="sessionDate"><summary>'+esc(d.date)+' · Edit session date</summary><label>Workout date<input id="trackDate" required type="date" max="'+localDate()+'" value="'+esc(d.date)+'"></label><small>Saved on this device</small></details>'+'<p id="trackError" role="alert"></p>'+d.cards.map(trackCard).join('')+'<button class="primary wide" data-do="finish">Finish &amp; save workout</button><small>Only checked work will be saved. Partial exercises are marked incomplete. Check your joints tomorrow.</small></div><div id="restPill" hidden></div>'
 $('#jumpLift').onchange=e=>{
  const value=e.target.value
  if(!value)return
  e.target.value=''
  const target=value==='finish'?$('#track [data-do="finish"]'):$('#track [data-card="'+value+'"]')
  el.scrollTop+=target.getBoundingClientRect().top-$('#track .tbar').getBoundingClientRect().bottom-8
 }
 el.scrollTop=scroll
 tickTrack()
}
function saveLive(){
 if(typeof sessionStore!=='undefined'&&sessionStore.conflicts().length){
  const box=$('#trackError')
  if(box)box.innerHTML='Resolve the conflicting drafts before saving. <button data-do="recover">Review copies</button>'
  return false
 }
 if(typeof sessionStore!=='undefined'&&!sessionStore.sameDraft(live))return sessionStore.keepConflict(live)
 if(!(typeof sessionStore==='undefined'?write(liveKey,live):sessionStore.save(live))){
  if(inTrackLab){toast('Draft could not be saved');return false}
  if($('#trackError').querySelector?.('[data-do="recover"]'))return false
  $('#trackError').innerHTML='Storage unavailable. Leave this page open until saved. '+trackBtn('retrySave','Retry save')
  const footer=$('#track .sessionFoot')
  if(footer)footer.textContent='Unsaved changes · Keep this page open and retry'
  $('#track .sessionDate summary').textContent='Draft could not be saved'
  return false
 }
 if(typeof workoutUI!=='undefined'&&!inTrackLab){
  const status=$('#track .sessionFoot')
  if(status)status.textContent='W'+live.w+' · Day '+(live.i+1)+' · Draft saved on this device'
  if($('#trackError')?.textContent?.startsWith('Storage unavailable')){
   $('#trackError').textContent=''
   $('#track .sessionDate summary').textContent=live.date+' · Workout date'
  }
 }
 return true
}
async function trackScreen(){
 if(!live?.wake||!$('#track').open||document.hidden){
  await trackWake?.release().catch(()=>{});trackWake=null;return
 }
 try{
  if(!trackWake||trackWake.released){
   const lock=await navigator.wakeLock.request('screen')
   if(!live?.wake||!$('#track').open||document.hidden||trackWake&&!trackWake.released)await lock.release()
   else{
    trackWake=lock
    if(wakeUnavailable){wakeUnavailable=false;for(const b of document.querySelectorAll('#track .wakeToggle'))b.outerHTML=screenToggle(true)}
   }
  }
 }catch{
  const b=$('#track .wakeToggle')
  if(live?.wake&&b){wakeUnavailable=true;for(const toggle of document.querySelectorAll('#track .wakeToggle'))toggle.outerHTML=screenToggle(true)}
 }
}
function enableTrackAudio(force=false){
 if(!force&&typeof workoutUI!=='undefined'&&!['sound','both'].includes(workoutUI.signalMode()))return
 try{
  trackAudio??=new (window.AudioContext||window.webkitAudioContext)()
  if(trackAudio.state==='suspended')trackAudio.resume().catch(()=>{})
 }catch{}
}
function trackSignal(){
 if(typeof workoutUI!=='undefined')return workoutUI.signal(workoutUI.signalMode(),live?.hold?'Hold started':'Rest complete')
 try{navigator.vibrate?.([70,60,70])}catch{}
 try{
  const a=trackAudio,o=a.createOscillator(),g=a.createGain(),now=a.currentTime
  o.frequency.value=740;g.gain.setValueAtTime(.09,now);g.gain.exponentialRampToValueAtTime(.0001,now+.42)
  o.connect(g);g.connect(a.destination);o.start();o.stop(now+.45)
 }catch{}
}
function timerSeconds(t,now){return Math.ceil((t.startedAt+t.seconds*1000-now)/1000)}
function holdSeconds(h,now){return Math.floor((now-h.startedAt)/1000)-5}
// The same live draft and interval own rest across the dialog and Lab.
let inTrackLab=false
function ensureTrackClock(){
 if(trackClock==null)trackClock=setInterval(tickTrack,200)
}
function stopTrackClock(){
 clearInterval(trackClock)
 trackClock=null
}
function changeRest(d,action){
 if(action==='skip')d.rest=null
 if(d.rest&&(action==='less'||action==='more'))d.rest.seconds=Math.max(0,d.rest.seconds+(action==='more'?15:-15))
}
function trackLabPage(open){
 const bar=$('#labWorkout')
 if(!bar)return
 if(!open){
  if(inTrackLab){
   bar.onclick=null
   inTrackLab=false
   stopTrackClock()
   live=null
   bar.hidden=true
  }
  return
 }
 const d=live||read(liveKey,null)
 const lab=globalThis.trackLab
 if(!d?.cards?.length||!state.tests||!state.logs)return lab?.standalone?.()
 if(typeof sessionStore!=='undefined'&&(!sessionStore.current(state,d)||sessionStore.conflicts().length||d.openedDay!==localDate())){
  bar.hidden=true;lab?.standalone?.();toast('Review the saved workout in Train before attaching clips.');return
 }
 live=d
 inTrackLab=true
 const cards=lab?d.cards.filter(lab.filmMode):[]
 const resting=d.cards[d.rest?.i]
 let card=cards.find(c=>c.id===d.labCardId)||cards.find(c=>c===resting)||cards[0]||resting||d.cards[0]
 bar.hidden=false
 const label=()=>{bar.querySelector('small').textContent=card.x.n+' · W'+d.w+' Day '+(d.i+1)}
 label()
 if(cards.length)lab.launch(card,d.date,bodyAt(state,d.w),cards,next=>{
  if(live!==d||!inTrackLab||lab.busy()||!cards.includes(next))return false
  const previous=d.labCardId
  d.labCardId=next.id
  if(!saveLive()){d.labCardId=previous;return false}
  card=next
  label()
  return true
 })
 else lab?.standalone?.()
 bar.onclick=e=>{
  const action=e.target.closest('button')?.dataset.do
  if(!action||live!==d)return
  enableTrackAudio()
  if(action==='back')return backToTrack(card)
  if(action==='labPain'){
   lab?.cancelScan?.()
   const index=d.cards.indexOf(card)
   backToTrack(card)
   if(live&&$('#track').open){
    const stop=$('#track [data-do=painNow]')
    if(stop&&index>=0)stop.dataset.fromLab=String(index)
    stop?.click()
   }
   return
  }
  changeRest(d,action)
  saveLive()
  tickTrack()
 }
 ensureTrackClock()
 tickTrack()
}
function launchTrackLab(card){
 if(!globalThis.trackLab?.filmMode(card)||!live)return
 if(live.hold)return alert('Stop or cancel the hold first.')
 live.labCardId=card.id
 if(!saveLive())return
 $('#track').close()
 trackScreen()
 navigateTo('lab')
}
function backToTrack(card){
 if(globalThis.trackLab?.busy())return toast('Finish or cancel the scan first.')
 const d=live
 if(!inTrackLab||!d)return
 const i=d.cards.indexOf(card)
 navigateTo('train')
 startTrack(d.w,d.i,true)
 if(!live||i<0)return
 if(typeof workoutUI!=='undefined'){live.focus={i,j:Math.max(0,live.cards[i].rows.findIndex(r=>!r.done))};drawTrack();workoutUI.scrollToSet(live);return}
 const target=$('#track [data-card="'+i+'"]')
 if(target)$('#track').scrollTop+=target.getBoundingClientRect().top-$('#track .tbar').getBoundingClientRect().bottom-8
}
function workoutLabContext(){
 if(!inTrackLab||!live)return
 const d=live
 return {cards:d.cards,cardId:d.labCardId,date:d.date,
  back:card=>{if(live===d)backToTrack(card)},
  attach(card,row,lab){
   if(!inTrackLab||live!==d||!d.cards.includes(card)||!card.rows.includes(row)||!row.done||
      JSON.stringify(read(liveKey,null))!==JSON.stringify(d)||
      trackSignature(trackItems(state,d.w,d.i))!==d.signature)return false
   const old=row.lab
   row.lab=lab
   if(saveLive())return true
   if(old)row.lab=old
   else delete row.lab
   return false
  }}
}
function tickTrack(){
 if(!live)return
 const {rest,hold}=live,pill=$(inTrackLab?'#labRest':'#restPill'),now=Date.now()
 if(!pill)return
 pill.hidden=!rest&&!hold||inTrackLab&&!!hold
 if(pill.hidden&&!hold)return
 if(hold&&hold.tickedAt&&now-hold.tickedAt>10000)hold.interrupted=true
 if(hold)hold.tickedAt=now
 const seconds=hold?hold.elapsed??holdSeconds(hold,now):timerSeconds(rest,now)
 if(seconds>=0&&hold&&!hold.signaled){hold.signaled=true;saveLive();trackSignal()}
 if(pill.hidden)return
 if(!hold&&seconds<=0&&!rest.signaled){rest.signaled=true;saveLive();trackSignal()}
 const n=Math.abs(seconds),time=Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
 pill.classList.toggle('late',!hold&&seconds<0)
 const mode=hold?'hold':'rest'
 if(pill.dataset.mode!==mode){
  pill.dataset.mode=mode
  pill.innerHTML='<b></b>'+(hold?trackBtn('stop','Stop & log')+trackBtn('cancel','Cancel hold'):trackBtn('less','−15s')+trackBtn('more','+15s')+trackBtn('skip','Skip'))
 }
 pill.querySelector('b').textContent=(hold?seconds<0?'Prep ':'Hold ':seconds<0?'Over +':'Rest ')+time
 if(!inTrackLab)$('#track').style.setProperty('--pill-height',pill.offsetHeight+'px')
}
function exitTrack(){
 stopTrackClock();$('#track').close();live=null;trackScreen();render()
}
function clearDraft(d){
 if(typeof sessionStore!=='undefined')return sessionStore.clear(d)
 localStorage.removeItem('setform2-'+liveKey)
 return true
}
function recoverDraft(d){
 const sets=[]
 for(const card of d.cards||[]){
  if(card.f?.pain)sets.push(card.x.n+' · Joint report · '+(card.f.location||'area pending')+' '+(card.f.painScore??'?')+'/10')
  for(const row of card.rows||[]){
   if(row.done)sets.push(card.x.n+' · '+row.reps+(card.timed?' s':' reps')+' · '+row.value+' '+card.unit)
  }
 }
 const note=[d.date,'W'+d.w+' Day '+(d.i+1),...sets].join(' · ')
 show('Workout draft changed','<p>This draft no longer matches the plan. Keep the sets as local notes or download the full draft. Notes stay on this device. Record any symptoms before training. No work will be marked complete.</p><p>'+esc(note)+'</p>'+
  (sets.length?'<button class="primary wide" id="keepSets">Keep completed sets as notes</button>':'')+
  (typeof sessionStore==='undefined'?'':'<button class="btn wide" id="draftDownload">Download draft</button>')+
  '<button class="btn wide" id="discardSets">Discard draft</button>')
 if(typeof sessionStore!=='undefined')$('#draftDownload').onclick=()=>downloadLocal('workout-'+d.date+'.json',JSON.stringify(d,null,2))
 function clear(){
  if(!clearDraft(d))return
  $('#dialog').close();render()
 }
 if(sets.length)$('#keepSets').onclick=()=>{
  if(typeof sessionStore!=='undefined'){
   if(sessionStore.keepNote(d,note))clear()
   else saveProblem('Unable to save the note. Keep the draft and download a copy.')
   return
  }
  if(trackCommit({...state,recoveredWorkouts:[...(state.recoveredWorkouts||[]),note]}))clear()
 }
 $('#discardSets').onclick=()=>{if(confirm('Discard this unfinished workout?'))clear()}
}
// Only carry entered sets across an update if their signed targets still
// match. Never turn a retired movement into an ordinary pulling log.
function updatedWorkout(draft,old,s,cards,signature){
 if(!old?.c?.rehab&&!old?.elbow)return
 if(!Array.isArray(draft.cards)||draft.labCardId)return
 const translate=old.c.rehab&&old.c.pull!=='none'?previousSlotIds(s,+old.pullStart):id=>id
 const remaining=[...cards],kept=[],positions=[]
 let signed
 try{signed=JSON.parse(draft.signature)}catch{return}
 if(!Array.isArray(signed)||signed.length!==draft.cards.length)return
 for(const [i,card] of draft.cards.entries()){
  if(!card.id||card.b||!Array.isArray(signed[i])||signed[i][0]!==card.id)return
  const untouched=!Object.keys(card.f).length&&card.rows.length===card.x.s&&card.rows.every((r,j)=>
   !r.done&&r.rir==null&&r.reps===(card.x.repAim??trackerSetTarget(card,j))&&r.value===trackerValue(card,j)&&
   JSON.stringify(r.setup||{})===JSON.stringify(prescribedSetup(card.x,j)))
  if(card.x.rehab){
   if(!untouched||draft.hold?.i===i||draft.pair?.includes(i))return
   continue
  }
  const id=translate(card.id),j=remaining.findIndex(c=>c.id===id&&!c.b)
  if(!id||j<0)return
  const [now]=remaining.splice(j,1)
  const prior=[id,...signed[i].slice(1)]
  if(now.x.slot==='triceps'&&prior[4]===now.x.note+' · Only if comfortable. Skip for any elbow or shoulder symptoms.')prior[4]=now.x.note
  positions[i]=kept.length
  if(trackSignature([now])===JSON.stringify([prior]))kept.push({...card,id,x:now.x})
  else if(untouched&&now.x.n===card.x.n&&now.x.slot==='triceps')kept.push(now)
  else return
 }
 if(remaining.some(c=>c.b))return
 const copy={...draft,signature,cards:[...kept,...remaining]}
 const shift=p=>p&&positions[p.i]!=null?{...p,i:positions[p.i]}:null
 for(const key of ['focus','hold','lastSet','rest'])if(copy[key])copy[key]=shift(copy[key])
 if(copy.pair)copy.pair=copy.pair.map(i=>positions[i])
 if(copy.lastRound){
  const {sets,priorRest,priorLast}=copy.lastRound
  copy.lastRound={sets:sets.map(shift),priorRest:shift(priorRest),priorLast:shift(priorLast)}
 }
 delete copy.elbowCheck
 return copy
}
function startTrack(w,i,restore=false){
 let draft=read(liveKey,null)
 const guarded=typeof sessionStore!=='undefined'
 if(guarded&&sessionStore.conflicts().length)return sessionStore.resolve()
 if(guarded&&draft&&!sessionStore.current(state,draft))return recoverDraft(draft)
 if(draft&&(draft.w!==w||draft.i!==i)){
  if(confirm('A workout draft is already open. Review it first?'))startTrack(draft.w,draft.i)
  return
 }
 if(!state.tests||!state.logs||!Number.isInteger(i)||i<0||i>=state.c.days){
  if(draft)recoverDraft(draft)
  return
 }
 const cards=trackItems(state,w,i),signature=trackSignature(cards)
 if(guarded&&draft?.v===1&&draft.signature!==signature){
  draft=updatedWorkout(draft,read('active',null),state,cards,signature)||draft
 }
 if(draft&&((draft.v??1)!==1||draft.signature!==signature))return recoverDraft(draft)
 if(guarded&&!draft&&!restore&&testVisitWarning(state,w,i,cards))return
 if(!cards.length)return
 if(guarded&&draft&&draft.openedDay!==localDate())return reviewWorkoutDate(draft)
 if(guarded&&!state.cycleId&&!persist({...state}))return
 live=draft?{...draft,v:1}:{v:1,w,i,day:sessionWeek(state,w)[i].day,date:localDate(),signature,cards,wake:true,...(guarded?sessionStore.newDraft(state,w,i):{})}
 if(!draft&&typeof quickLog!=='undefined')quickLog.start(live)
 if(draft?.hold)live.hold.interrupted=true
 if(draft?.closedAt&&Date.now()-draft.closedAt>5*60000||draft?.hiddenAt&&Date.now()-draft.hiddenAt>5*60000)live.interrupted=true
 delete live.closedAt;delete live.hiddenAt
 const el=$('#track')
 if(!restore)enableTrackAudio()
 el.showModal()
 drawTrack();saveLive();trackScreen()
 el.oncancel=e=>{e.preventDefault();live.closedAt=Date.now();if(saveLive())exitTrack();else delete live.closedAt}
 el.onclick=trackClick
 el.oninput=trackInput
 ensureTrackClock()
}
function trackInput(e){
 if(typeof sessionStore!=='undefined'&&sessionStore.conflicts().length)return sessionStore.resolve()
 const input=e.target,k=input.dataset.field
 if(input.id==='trackDate'){
  if(input.validity.valid){
   live.date=input.value
   input.closest('details').querySelector('summary').textContent=live.date+' · Edit session date'
   saveLive()
  }
  return
 }
 if(!k)return
 input.setCustomValidity('')
 const c=live.cards[+input.closest('[data-card]').dataset.card],row=input.closest('[data-row]')
 if(row){
  const r=c.rows[+row.dataset.row]
  if(k==='rir'){
   // A pending rating belongs only to its row. Ending early must never
   // transfer it to the last set actually performed.
   if(r.done)setReserve(c,+row.dataset.row,input.value)
   else r.rir=input.value
   saveLive()
   return
  }
  if(c.f.stop==='Planned'&&r.done)delete c.f.stop
  if(k==='value'&&implementLoad(c.x)&&input.value===''){
   r.value=''
   if(r.done)input.setCustomValidity('Enter the weight in kg.')
  }else if(input.value!==''&&input.validity.valid&&(k!=='reps'||Number.isInteger(+input.value)))r[k]=+input.value
  else input.setCustomValidity('Enter a nonnegative value and whole reps.')
  if(k==='value'&&input.validity.valid){
   r.loadEdited=true
   if(r.setup)r.setup=trackerDepthSetup(c.x,r.value,r.setup)
  }
  if(k==='reps'&&c.x.calibration&&input.validity.valid)r.repEdited=true
  if(c.calibrated&&r===c.rows[0]&&!calibrationMatches(c)){
   restoreCalibration(c)
   // Avoid replacing the numeric field while the athlete is typing.
   input.addEventListener('change',()=>{if(input.isConnected)drawTrack()},{once:true})
  }
  if(k==='value'&&implementLoad(c.x)&&input.validity.valid){
   for(const [j,z] of c.rows.entries()){
    if(z===r||z.done||z.value!==''&&!z.autoLoad)continue
    z.value=r.value
    z.autoLoad=true
    const field=input.closest('[data-card]').querySelector('[data-row="'+j+'"] [data-field=value]')
    if(!field)continue
    field.value=r.value
    field.setCustomValidity('')
   }
   delete r.autoLoad
  }
 }else if(k==='step'){if(input.validity.valid&&+input.value>0){
   c.step=+input.value
   input.closest('details').querySelector('summary').textContent='Step · '+c.step+' kg'
  }else input.setCustomValidity('Use a step from 0.25 to 10 kg.')}
 else c.f[k]=input.type==='checkbox'?input.checked:input.value
 saveLive()
}
function setReserve(c,j,value){
 const row=c.rows[j]
 row.rir=value
 if(j===0){
  c.f.first=value
  if(c.calibrated&&!calibrationMatches(c))restoreCalibration(c)
 }
 if(j===c.rows.length-1||j===c.x.minSets-1)c.f.last=value
 if(c.b)c.f.test=value
 if(c.f.stop==='Planned'&&!['2','3','4','5+'].includes(c.f.last))delete c.f.stop
}
function canLogRow(d,i,j,together=false){
 const c=d.cards[i],r=c?.rows[j]
 if(!r||r.done)return false
 if(c.x.adaptiveSkill){
  const problem=skillCheckIssue(c.x.n,r.setup,!!c.b)
  if(problem){
   if(typeof measureUI!=='undefined')measureUI.editSet(c,r,i,j)
   else alert(problem)
   return false
  }
  const score=measureValue(c.x.n,r.setup,r.reps)
  if(c.b&&(!Number.isInteger(score)||score<1||score>adaptiveTestMax(state.c,c.b.t))){
   alert(c.x.n+' · Check the clean result or skip this test in Plan if no attempt was successful.')
   return false
  }
 }
 if(c.b?.weighted&&(!Number.isInteger(r.reps)||r.reps<1||r.reps>999)){
  alert('Enter the clean reps completed, or skip this test in Plan if you did not complete a rep.')
  return false
 }
 if(c.f.pain){alert('Stop this exercise and save the joint report.');return false}
 if(relatedStop(d,c)){alert('Stop related work. Save the session and review Recovery.');return false}
 const warning=state.evidenceVersion===2&&equipmentIssue(state,c.x.n,d.w,r)
 if(warning&&together){
  alert(c.x.n+' · '+warning+' Stop here. If you already did the set, log it separately for review.')
  return false
 }
 if(warning&&!confirm(warning+' Stop here. Only log a set that already happened. Record this attempt?'))return false
 if(implementLoad(c.x)&&!(r.value>0)){
  const kg=$('#workContent [data-card="'+i+'"] [data-row="'+j+'"] [data-field=value]')||$('#track [data-card="'+i+'"] [data-row="'+j+'"] [data-field=value]')
  if(!kg){alert(c.x.n+' · Enter the weight in kg.');return false}
  kg.focus()
  kg.setCustomValidity('Enter the weight in kg.')
  kg.reportValidity()
  kg.setCustomValidity('')
  return false
 }
 return true
}
function logSet(d,i,j,stamp=Date.now()){
 const c=d.cards[i],other=d.rest
 let seconds=Math.round(c.x.rest*60)
 const pair=typeof quickLog==='undefined'?[]:quickLog.pair(d)
 // Each lift gets its prescribed time before the next round. Starting B
 // should never shorten a longer A rest or force a wait before logging B.
 if(other&&other.i!==i&&pair.includes(i)&&pair.includes(other.i)){
  seconds=Math.max(seconds,timerSeconds(other,stamp))
 }
 if(pair.includes(i))d.pairedWork=true
 delete d.noWork
 delete d.lastRound
 const prev=c.rows.findLastIndex(r=>r.done)
 if(prev>=0&&j>prev&&c.f.last===c.rows[prev].rir)delete c.f.last
 c.rows[j].done=true
 if(c.rows[j].rir!=null)setReserve(c,j,c.rows[j].rir)
 d.rest={startedAt:stamp,seconds,i,j}
}
function unlogSet(d,i,j){
 const c=d.cards[i],f=c.f,r=c.rows[j]
 if(c.reduction?.from===j)restoreLoad(c)
 if(j===0){
  if(c.calibrated)restoreCalibration(c)
  delete c.skippedCalibration
 }
 const batch=d.lastRound?.sets
 const paired=Array.isArray(batch)&&batch.some(v=>v?.i===i&&v?.j===j)&&batch.find(v=>v?.i!==i)
 r.done=false
 // A temporarily unchecked row retains its Lab attachment. completedLabs
 // excludes it until the row is checked again or the user removes it.
 if(paired&&d.cards[paired.i]?.rows[paired.j]?.done){
  // Undoing one side of a round must not erase the other lift's rest.
  d.lastSet=paired
  if(d.rest){
   const own=Math.round(c.x.rest*60),other=Math.round(d.cards[paired.i].x.rest*60)
   d.rest={...d.rest,...paired,seconds:Math.max(0,d.rest.seconds-Math.max(own,other)+other)}
  }
 }else{
  if(d.rest?.i===i&&d.rest.j===j)d.rest=null
  if(d.lastSet?.i===i&&d.lastSet.j===j)d.lastSet=null
 }
 delete d.lastRound
 if(!j)delete f.first
 delete f.last
 delete f.stop
}
function trackClick(e){
 const btn=e.target.closest('button[data-do]')
 if(!btn)return
 enableTrackAudio()
 const [act,key,v]=btn.dataset.do.split(':'),d=live
 if(act==='recover'||typeof sessionStore!=='undefined'&&sessionStore.conflicts().length)return sessionStore.resolve()
 if(act==='back'){d.closedAt=Date.now();if(saveLive())exitTrack();else delete d.closedAt;return}
 if(act==='discard'){
  if(typeof workoutUI!=='undefined')return workoutUI.cancelWorkout(d,true)
  if(confirm('Cancel this workout and discard all unsaved sets? Saved workouts will stay.')){
   if(!clearDraft(d))return
   exitTrack()
  }
  return
 }
 if(typeof sessionStore!=='undefined'&&(!sessionStore.current(state,d)||!sessionStore.sameDraft(d)))return sessionStore.keepConflict(d)
 if(d.openedDay&&d.openedDay!==localDate()&&!d.hold)return reviewWorkoutDate(d)
 if(act==='retrySave'){saveLive();return}
 const invalid=$('#track input:invalid')
 if(invalid&&!['cancel','stop','painNow'].includes(act)){invalid.reportValidity();return}
 if(typeof quickLog!=='undefined'){
  if(act==='pair')return quickLog.choose(d)
  if(act==='logBoth')return quickLog.log(d,btn)
  if(act==='undoBoth')return quickLog.undo(d)
 }
 if(typeof workoutUI!=='undefined'&&workoutUI.control(d,act,key,v,btn))return
 const card=btn.closest('[data-card]')
 if(act==='done'&&card){
  const row=btn.closest('[data-row]'),c=d.cards[+card.dataset.card],r=c.rows[+row.dataset.row]
  if(!r.done&&!canLogRow(d,+card.dataset.card,+row.dataset.row))return
 }
 if(act==='finish'){
  if(d.hold)return alert('Stop or cancel the hold first.')
  try{
   if(trackSignature(trackItems(state,d.w,d.i))!==d.signature)throw Error('The plan changed. Reopen Track from the original plan.')
   const testIds=d.cards.filter(c=>c.b&&c.rows.some(r=>r.done)&&!c.f.pain).map(c=>c.id)
   if(testIds.length&&testDensity(state,d.date,testIds).excess&&!confirm('This would put more than two retests on the same date. Save the actual attempts for review only?'))return
   const invalidLoad=d.cards.flatMap(c=>c.rows.filter(r=>r.done).map(r=>equipmentIssue(state,c.x.n,d.w,r))).find(Boolean)
   if(invalidLoad&&!confirm(invalidLoad+' Do not repeat this load. Save the actual work for review?'))return
   const next=trackResult(state,d)
   if(!trackCommit(next))return
   if(typeof workoutUI!=='undefined')workoutUI.clockSave(d)
   clearDraft(d)
   dayPick=null;exitTrack();workoutSummary(d)
  }catch(err){alert(err.message)}
  return
 }
 const i=act==='stop'?d.hold.i:+btn.closest('[data-card]')?.dataset.card
 const j=act==='stop'?d.hold.j:+btn.closest('[data-row]')?.dataset.row
 const c=d.cards[i],r=c?.rows[j],f=c?.f
 if(f?.stop==='Planned'&&(['add','remove','done','plus','minus','clean'].includes(act)||act==='pick'&&key==='last'||act==='toggle'&&['changed','form','slow','pain','shortRest'].includes(key)))delete f.stop
 if(act==='measure')return measureUI.editSet(c,c.rows[+key],i,+key)
 if(act==='lab')return launchTrackLab(c)
 if(act==='detach'){
  const row=c.rows.filter(r=>r.done)[+key]
  if(!row?.lab||!confirm('Remove Lab summary for set '+(+key+1)+'?'))return
  delete row.lab
 }
 if(act==='wake')d.wake=!d.wake
 changeRest(d,act)
 if(act==='cancel')d.hold=null
 if(act==='pick'){
  f[key]=f[key]===v?'':v
  if(key==='first'&&c.rows[0])c.rows[0].rir=f[key]
  if(key==='last'&&c.rows.some(v=>v.done))c.rows.findLast(v=>v.done).rir=f[key]
  if(key==='first'&&c.rows.filter(r=>r.done).length===1)delete f.last
 }
 if(act==='toggle'){
  if(key==='pain'&&f.pain&&!confirm('Clear the joint symptom report for this exercise?'))return
  f[key]=!f[key]
  if(key==='deeper'){
   delete f.full
   const depth=f.deeper?c.next:c.b.a.depth
   for(const row of c.rows){row.value=Math.abs(depth);row.setup={...row.setup,direction:depth<0?'Deficit':depth===0?'Floor':'Raised target',handHeight:depth<0?state.c.handHeight:0}}
   c.unit=depth<0?'Deficit cm':'Target cm'
  }
  if(key==='changed'&&f.changed)delete f.confirmed
 }
 if(act==='clean'&&f.pain&&!confirm('Clear the joint symptom report for this exercise?'))return
 if(act==='clean')for(const k of ['slow','form','changed','pain','stick','unusual','cleanFirst'])delete f[k]
 if(act==='add'&&c.rows.length<40){
  const next={...c.rows.at(-1),done:false}
  if(c.x.repsBySet)next.reps=trackerSetTarget(c,c.rows.length)
  if((c.x.valuesBySet||c.x.setupsBySet)&&rowIndex(c,c.rows.length)<c.x.s){
   next.value=trackerValue(c,c.rows.length)
   next.setup=prescribedSetup(c.x,rowIndex(c,c.rows.length))
  }
  delete next.lab
  delete next.loadEdited
  delete next.repEdited
  for(const k of ['elapsed','stableConfirmed','interrupted','rir','stable','lineBreak'])delete next[k]
  if(next.setup){next.setup={...next.setup};for(const k of ['left','right','attempts','entries','exits','best','lower','transition','press','line'])delete next.setup[k]}
  c.rows.push(next);delete f.last;delete f.early
 }
 if(act==='remove'&&c.rows.length>1&&!d.hold){
  if(c.rows.at(-1).done&&!confirm('Remove this logged set?'))return
  delete d.lastRound
  c.rows.pop();delete f.last
  // The removed row can own the timer, the effort prompt and keyboard focus.
  for(const key of ['rest','lastSet','focus']){
   if(d[key]?.i===i&&d[key].j>=c.rows.length)
    d[key]=key==='focus'?{i,j:c.rows.length-1}:null
  }
 }
 if(act==='plus'||act==='minus'){
  const step=key==='value'?c.step:1
  delete r.autoLoad
  if(key==='value')r.loadEdited=true
  if(key==='reps'&&c.x.calibration)r.repEdited=true
  const next=Math.max(0,+(Number(r[key])+(act==='plus'?step:-step)).toFixed(2))
  if(state.c.classic2&&c.x.n==='Box HSPU'&&key==='value'){
   const first=+state.c.vestMin||step
   const value=state.c.fixedVest?(act==='minus'?0:c.val):next<first?(act==='minus'?0:first):next
   if(classic2VestAllowed(state,value))r.value=value
  }else if(key==='value')setTrackerValue(c,r,next)
  else r[key]=next
 }
 if(act==='done'||act==='stop'){
  if(d.hold&&(i!==d.hold.i||j!==d.hold.j))return alert('Finish the running hold first.')
  if(r.done){
   unlogSet(d,i,j)
   if(!c.rows.some(z=>z.done))c.f=f.pain?{pain:true,location:f.location,side:f.side,painScore:f.painScore,unusual:f.unusual}:{}
  }else{
   if(c.timed&&!c.x.skillAttempts&&!d.hold){d.hold={startedAt:Date.now(),i,j};d.rest=null}
   else{
    if(d.hold){
    const n=holdSeconds(d.hold,Date.now())
     if(n<1)return
     const target=trackerSetTarget(c,j)
     if(d.hold.interrupted||n>Math.max(target*2,target+15))return confirmStableHold(d,c,r,n,i,j)
     r.reps=n;r.elapsed=n;d.hold=null
    }
    logSet(d,i,j)
   }
  }
 }
 if(typeof workoutUI!=='undefined'&&(act==='done'||act==='stop'))workoutUI.advance(d,i,j)
 if(act==='pick'&&key==='stop'&&v==='Planned'&&f.stop==='Planned'&&typeof workoutUI!=='undefined')workoutUI.advance(d,i,c.rows.findLastIndex(z=>z.done),true)
 drawTrack();saveLive()
 if(act==='wake')trackScreen()
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&live){
  live.hiddenAt=Date.now()
  if(live.hold)live.hold.interrupted=true
  saveLive()
 }else if(live?.hiddenAt){
  if(Date.now()-live.hiddenAt>5*60000)live.interrupted=true
  delete live.hiddenAt
 }
 if(live){tickTrack();trackScreen()}
 else if(!document.hidden)renderTrackHome()
})
window.addEventListener('pageshow',()=>{if(live){tickTrack();trackScreen()}else renderTrackHome()})
window.addEventListener('pagehide',()=>{trackWake?.release().catch(()=>{});trackWake=null})
window.addEventListener('DOMContentLoaded',()=>{
 const d=read(liveKey,null)
 if(d&&state.tests&&!$('#dialog').open){
  if(document.body.dataset.screen==='lab')trackLabPage(true)
  else startTrack(d.w,d.i,true)
 }
})

function verdictLabel(a,s,id){
 const v=verdict(a,s,id),z=assessmentSignals(a)
 if(rangeMet(a.snapshot,a)&&['Progress','Morning check'].includes(v))return v+' · Planned range met at '+a.snapshot.minSets+' sets'
 if(v==='Hold'&&a.snapshot?.classic2){
  if(classic2TrialMiss(a))return 'Hold · Top set missed. Keep the established dose.'
  if(a.calibration&&classic2Adjusted(a))return 'Hold · First-set adjustment used. The original target stays on record.'
 }
 const easier=v==='Hold'&&easierSetIssue(a)
 if(easier)return 'Hold · '+easier
 if(stepUpOutcome(a)&&v==='Progress')return 'Progress · Original target met'
 if(v==='Hold'&&!a.snapshot?.originalTarget&&weightedMiss(a)==='heavier')return 'Hold · Miss at extra weight · keep the planned target'
 if(stepUpOutcome(a)&&v==='Hold')return 'Hold · Optional attempt excluded from review'
 const reason={
  Progress:'Target met with steady form and recovery',
  Reduce:a.stopReason==='Pain'?'Stopped for pain · review symptoms and ease back':z.technique==='no'?'Form or range broke down':'Target missed',
  Hold:a.stopReason==='Pain'?(a.actual?.trim()?'Stopped for pain · review symptoms before returning':'No sets completed · review symptoms before returning'):a.stopReason==='Time'?'Time ran out · keep the same target':a.stopReason==='Interrupted'?'Interrupted · keep the same target':'Reason unconfirmed · keep the same target',
  Repeat:missedWork(a)?'Short of target · repeat the dose':z.recovery==='monitor'?'Monitor joint discomfort':a.slow==='yes'||a.speed==='Slower'?'Reps slowed down':'Less reserve than planned',
  Pause:'Stop related work and review symptoms',
  'Morning check':'Recovery still pending'
 }
 return v+' · '+reason[v]
}
function recapLoad(value,unit,x){
 if(value==null||value==='')return 'load unknown'
 if(unit!=='kg')return value+(unit==='Target cm'?' cm target':' cm deficit')
 if(+value===0)return implementLoad(x)?'load unknown':'bodyweight'
 return (implementLoad(x)?'':'+')+value+' kg'
}
function recapSets(s,c,sets){
 const base=c.f.deeper?(c.next<0?'Deficit cm':'Target cm'):c.unit
 const mixed=sets.some(r=>r.value!==sets[0].value||measuredUnit(base,r.setup)!==measuredUnit(base,sets[0].setup))
 const previous=previousSets(s,c,true)
 const varied=c.x.repsBySet||c.x.valuesBySet||c.x.setupsBySet
 const selected=mixed||varied?sets:[sets.reduce((a,b)=>a.reps>=b.reps?a:b)]
 return selected.map(row=>{
  const unit=measuredUnit(base,row.setup)
  const i=rowIndex(c,c.rows.indexOf(row)),prior=previous[i],past=prior?.log.snapshot
  const comparable=!mixed&&!c.f.changed&&!c.f.form&&!c.b&&!c.x.returning&&prior&&
   (!c.x.reference||prior.log.sets?.[i]?.setup&&compatibleSetup(c.x.n,c.x.reference,row.setup||{})&&compatibleSetup(c.x.n,row.setup||{},prior.log.sets[i].setup))&&
   prior.unit===unit&&prior.value!=null&&prior.value!==''&&+prior.value===row.value&&
   past.handHeight===c.x.handHeight&&past.step===c.x.step&&past.modification===c.x.modification&&
   prior.log.form==='yes'&&!prior.log.supportUsed&&
   (!(c.x.model||c.x.n==='Box HSPU')||standardWork(prior.log))
  const goal=[targetAt(c.x,i)+(c.timed?' s':''),setCue(c.x,i,c.unit)].filter(Boolean).join(' · ')
  const label=varied?'Set '+(i+1)+(i<c.x.s?' · Goal '+esc(goal):' · Extra'):comparable?'Best this session':mixed?'Set '+(i+1):'This session'
  const result=row.reps+(c.timed?' sec':' reps')+' @ '+recapLoad(row.value,unit,c.x)
  const last=prior?'Last: '+prior.n+(c.timed?' sec':' reps')+' @ '+recapLoad(prior.value,prior.unit,c.x):''
  return '<p>'+label+' · '+esc(result)+'</p>'+(last?'<small>'+esc(last)+'</small>':'')
 }).join('')
}
function workoutSummary(d){
 const planned=d.cards.filter(c=>c.id)
 const count=fn=>planned.reduce((n,c)=>n+fn(c),0)
 const done=count(c=>c.f?.pain&&(c.b||!c.x.id&&!c.x.auxId)?0:c.rows.slice(0,c.x.s-(c.splitDone||0)).filter(r=>r.done).length)
 const extra=count(c=>c.f?.pain&&(c.b||!c.x.id&&!c.x.auxId)?0:c.rows.filter(r=>r.done).length)-done
 const total=count(c=>targetSets(c.x,state.logs[c.id])-(c.splitDone||0))
 const rows=planned.map(c=>{
  const sets=c.rows.filter(r=>r.done)
  const a=state.logs[c.id]
  if(!sets.length)return a?.stopReason==='Pain'?'<div class="recap"><b>'+esc(c.x.n)+'</b><p>Joint report saved · 0 sets · '+esc(verdictLabel(a,state,c.id))+'</p></div>':''
  return '<div class="recap"><b>'+esc(c.x.n)+'</b>'+recapSets(state,c,sets)+labStrip(globalThis.trackLab?.labEntries(a),c,a)+
   (a?'<p>'+verdictLabel(a,state,c.id)+'</p>':'')+'</div>'
 }).join('')
 let preview='Review your block before the next session.'
 for(let w=d.w;w<=blockStart(d.w)+3;w++){
  const days=sessionWeek(state,w)
  const i=days.findIndex((day,i)=>trackButton(day,w,i))
  if(i<0)continue
  const left=days[i].list.filter((x,j)=>trackOpen(state,w,i,x,j)).map(x=>x.n)
  preview='Week '+w+' · '+days[i].day+' · '+days[i].title+(left.length?' · Remaining · '+left.join(', '):'')
  break
 }
 show('Workout saved','<div class="brief"><strong>'+done+' of '+total+' planned sets logged'+(extra?' · '+extra+' extra':'')+'</strong><p>'+(d.noWork?'Visit saved · '+esc(d.noWork)+' · No target or volume change.':'Check your joints tomorrow before progressing.')+'</p></div>'+
 (d.cards.some(c=>c.f.pain)?'<p class="effortNote">You stopped and recorded symptoms. Review recovery before returning. A stop adds no volume.</p>':'')+rows+'<h3>Next on the plan</h3><p>'+esc(preview)+'</p><button class="primary wide" id="summaryDone">Done</button>')
 $('#summaryDone').onclick=()=>$('#dialog').close()
}
