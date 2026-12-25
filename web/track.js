// The draft stays on this device. Only finished records enter the plan.
let live=null,trackClock,trackWake,trackAudio,wakeUnavailable=false
const liveKey='live-workout'
function trackOpen(s,w,i,x,j){
 const id=w+'-'+i+'-'+j
 return x.s>0&&!x.untested&&!x.paused&&!x.optionalOff&&!x.replaced&&!s.checks[id]&&!s.logs[id]&&!s.imported?.[id]
}
function trackTests(s,d){
 const ready=d.benchmarks.filter(b=>!b.reason&&!b.record&&!s.imported?.[b.id])
 const regular=ready.filter(b=>!b.separate)
 if(regular.length)return regular
 // Extra tests stay on a separate fresh day, as on the Plan card.
 if(d.benchmarks.some(b=>b.record?.date===localDate()&&!b.record.skip))return []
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
function trackItems(s,w,i){
 const d=sessionWeek(s,w)[i],cards=[]
 if(blockStart(w)!==activeStart(s)||s.readiness?.[w+'-'+i]==='rest')return cards
 function add(x,id,b){
  if(id&&!b)x={...x,logSlot:exerciseIdentity(s,id,x)}
  const t=b?.t,a=b?.a,box=x.n==='Box HSPU'
  const wall=t?.name==='Wall HSPU partials'
  const depth=wall||x.model?.kind==='depth'||a?.wallSlot
  const val=b?(wall?Math.abs(a.depth??s.c.block):a.wallSlot?a.wallDeficit:box?boxVest(s.c,t,a):a.kg||0):Math.abs(x.model?.next??x.loadKg??loadOn(x))
  const prior=(b||id===null)?null:Object.entries(s.logs).filter(([k,z])=>parseInt(k)<w&&k.slice(k.indexOf('-'))===id.slice(id.indexOf('-'))&&z.snapshot?.n===x.n).sort(([k],[m])=>parseInt(m)-parseInt(k))[0]
  const recentStep=x.slot&&lastIncrement(s,x)
  const last=prior?.[1],step=depth?1:box?s.c.vestStep||2.5:isWeightedPull(x)?s.c.increment||2.5:+recentStep||1
  const target=parseInt(x.r)||1
  const next=wall&&b.eligible&&!Object.entries(s.benchmarks||{}).some(([k,r])=>parseInt(k)===w&&r.change)?wallNext(s,t,a):null
  const cap=b&&box?boxTrial(s,t,w,a,b.eligible).cap:null
  const unit=depth?(wall?(a.depth??s.c.block)>=0:x.model?.partial)?'Target cm':'Deficit cm':'kg'
  const previous=b?resultLabel(t,a):last?'W'+parseInt(prior[0])+' · '+(last.actual||dose(last.snapshot))+(depth&&last.modelValue!=null?' at '+last.modelValue+' cm':last.actualLoad?' at '+last.actualLoad+' kg':''):''
  cards.push({x,id,b,unit,step,depth:!!depth,previous,target,val,next,cap,timed:String(x.r).endsWith('s'),rows:Array.from({length:x.s},()=>({reps:target,value:implementLoad(x)&&!val?'':val,done:false})),f:{}})
 }
 const tests=trackTests(s,d)
 tests.forEach((b,j)=>add({n:b.t.name,note:(b.separate?'Separate fresh day · ':'')+b.setup,s:1,r:b.a.max+(b.t.seconds?'s':''),rest:j<tests.length-1?9:5},b.id,b))
 d.list.forEach((x,j)=>{if(trackOpen(s,w,i,x,j))add(x,w+'-'+i+'-'+j)})
 d.practice.forEach(x=>add(x,null))
 return cards
}
function trackSignature(cards){
 // Keep signatures identical for pre-update drafts without an adjustment.
 return JSON.stringify(cards.map(({id,x,b,val,cap,next})=>[id,x.n,x.s,x.r,x.note,x.rir,x.modification,x.model?.key,x.testKey,x.handHeight,x.grip,x.boxSetup,b?.a,val,cap,next,...(x.adjustment?[x.adjustment.kind,x.minSets]:[])]))
}
function trackFeedback(c,date){
 const {x,f}=c,rows=c.rows.filter(r=>r.done),first=rows[0]
 if(f.pain&&(!f.location||!f.painScore))throw Error(x.n+' · Select a joint and discomfort score.')
 if(!first&&f.pain&&(x.id||x.auxId)){
  // Undoing a set changes the work count. Keep the symptom report separate.
  return feedbackRecord(x,{workoutDate:date,actual:'',complete:'no',joints:'',stopReason:'Pain',
   location:f.location,side:f.side||'Unspecified',discomfort:f.painScore,unusual:f.unusual?'on':'',
   notes:'Stopped for joint symptoms before completing a set.'})
 }
 if(!first)return
 if(rows.some(r=>!Number.isInteger(r.reps)||r.reps<0||!Number.isFinite(r.value)||r.value<0||r.value>(c.depth?60:300)))throw Error(x.n+' · Check reps, load or depth.')
 if(implementLoad(x)&&rows.some(r=>!(r.value>0)))throw Error(x.n+' · Set weight in kg before logging.')
 const mixed=rows.some(r=>r.value!==first.value)
 const complete=rows.length>=x.s&&rows.slice(0,x.s).every(r=>r.reps>=c.target)
 const a={workoutDate:date,actual:rows.map(r=>r.reps).join(', '),complete:complete?'yes':'no',joints:'',form:f.form?'no':'yes',speed:f.slow?'Slower':'Similar',slow:f.slow?'yes':'no',lastRir:f.last||'',location:f.pain?f.location:'',sticking:f.stick?f.point||'':'',notes:[f.changed&&f.note,mixed&&'Per set · '+rows.map(r=>r.value).join(', ')+' '+c.unit].filter(Boolean).join(' · ')}
 if(x.originalTarget&&mixed&&!c.depth)a.stepUpLoads=rows.map(r=>r.value)
 if(rows.length<x.s&&f.stop)a.stopReason=f.stop
 if(f.changed)a.setupChanged=true
 if(f.shortRest)a.shortRest=true
 if(c.depth)a.modelValue=String(first.value)
 else a.actualLoad=mixed&&x.slot?'':String(first.value)
 if(x.slot)a.loadStep=String(c.step)
 if(x.model){
  a.firstRir=f.first||''
  if(rows.length===1){
   const single=f.first||f.last||''
   a.firstRir=a.lastRir=single
  }
 }
 if(!f.changed&&!mixed&&!f.form&&(x.model||x.n==='Box HSPU'||x.modification==='peak'))a.standardSet='on'
 if(a.stopReason==='Planned'){
  if(!f.pain&&rangeMet(x,a))a.complete='yes'
  else delete a.stopReason
 }
 if(f.slow&&f.cleanFirst&&x.model)a.cleanFirst='on'
 if(x.rehab||x.returning)a.supportUsed=f.note||''
 if(f.pain){
  a.side=f.side||'Unspecified';a.discomfort=f.painScore
  if(f.unusual)a.unusual='on'
 }
 const labs=globalThis.trackLab?.completedLabs(c)
 if(labs?.length)a.labs=labs
 return feedbackRecord(x,a)
}
function trackBenchmark(s,c,date,w){
 const {b,f}=c,{t,a}=b,{value,reps}=c.rows[0]
 if(date<a.date||!Number.isInteger(reps))throw Error('Check the test date and enter whole reps or seconds.')
 const r={date,max:reps,mode:'test',confirmed:false,change:false,testRir:modelSpec(s,t,a)?f.test||'':null}
 if(reps<(b.weighted?4:t.seconds?4:2)||reps>(b.weighted?8:t.seconds?600:100))throw Error(t.name+' · Check the test range or uncheck this set and skip the test in Plan.')
 if(t.weighted){
  if(value<.25||value>200||value%0.25||b.weighted&&(!a.grip||!pullAllowed(s,w,value)))throw Error('Check the tested grip, load and station limit.')
  r.kg=value
  if(b.weighted)r.grip=a.grip
 }
 if(boxDay(t)){
  if(value>c.cap||value%0.25||!vestAllowed(s,value))throw Error('Check vest limit · Maximum '+c.cap+' kg.')
  r.vest=value;r.change=value>c.val
 }
 if(a.wallSlot){r.wallSlot=a.wallSlot;r.wallDeficit=a.wallDeficit}
 if(t.name==='Wall HSPU partials'){
  r.change=!!f.deeper&&c.next!=null;r.depth=r.change?c.next:a.depth??s.c.block
  r.full=!!f.full&&r.depth<0
  if(r.depth<0)r.handHeight=s.c.handHeight
 }
 return benchmarkRecord(s,t,w,r)
}
function trackResult(s,d){
 const out=structuredClone(s)
 let changes=Object.entries(s.benchmarks||{}).filter(([k,b])=>parseInt(k)===d.w&&b.change).length
 let saved=0
 for(const c of d.cards){
  if(!c.rows.some(r=>r.done)&&!(c.f?.pain&&(c.x.id||c.x.auxId)))continue
  if(c.b){
   const r=trackBenchmark(s,c,d.date,d.w)
   if(r.change&&++changes>1)throw Error('Use just one harder setup at review.')
   saveBenchmark(out,c.id,c.b,d.w,r)
  }else if(c.id){
   if(c.x.id||c.x.auxId)saveExercise(out,c.id,trackFeedback(c,d.date))
   else out.checks[c.id]=c.rows.every(r=>r.done)&&c.rows.length>=c.x.s
  }else continue
  saved++
 }
 if(!saved)throw Error('Check off at least one working set or test.')
 return out
}
function morningGroups(s,today){
 const days={}
 for(const [id,a] of Object.entries(s.logs||{})){
  const day=a.workoutDate||a.date||a.loggedAt?.slice(0,10)
  if(!a.joints&&day&&day<today)(days[day]??=[]).push(id)
 }
 return days
}
function morningResult(s,date,flags={}){
 const out=structuredClone(s)
 for(const id of morningGroups(s,localDate())[date]||[]){
  const a=out.logs[id],f=flags[id]
  a.joints=f?'worse':'ok'
  if(f){
   a.location=f.location;a.side=f.side;a.discomfort=f.discomfort
   if(f.unusual)a.unusual='on'
  }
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
 host.innerHTML=(d?'<div class="morning"><b>Workout in progress · W'+Number(d.w)+' · Day '+(Number(d.i)+1)+'</b><button data-resume>Resume</button><button data-discard>Discard</button></div>':'')+Object.entries(morningGroups(state,localDate())).sort().map(([date,ids])=>'<section class="morning checkDue"><b>'+esc(morningTitle(date,ids.length,localDate()))+'</b><span>How do your joints feel?</span><button data-ok="'+esc(date)+'">All good ✓</button><button data-flag="'+esc(date)+'">Something hurts</button></section>').join('')
 if(state.recoveredWorkouts?.length)host.innerHTML+='<details><summary>Recovered workout notes</summary>'+state.recoveredWorkouts.map((note,i)=>'<p>'+esc(note)+' <button type="button" data-dismiss-note="'+i+'">Dismiss</button></p>').join('')+'</details>'
 host.onclick=e=>{
  const k=e.target.dataset
  if(k.dismissNote!=null){
   const recoveredWorkouts=state.recoveredWorkouts.filter((_,i)=>i!==+k.dismissNote)
   if(trackCommit({...state,recoveredWorkouts}))renderTrackHome()
   return
  }
  if(k.resume!=null)startTrack(d.w,d.i)
  if(k.discard!=null&&confirm('Discard this unfinished workout?')){localStorage.removeItem('setform2-'+liveKey);render()}
  if(k.ok&&trackCommit(morningResult(state,k.ok)))render()
  if(k.flag)morningSheet(k.flag)
 }
}
function morningSheet(date){
 const ids=morningGroups(state,localDate())[date]
 show('Morning check','<form id="morningForm"><p>Flag only the exercises that felt worse. The rest will be marked no worse.</p>'+ids.map((id,i)=>{
  const a=state.logs[id]
  return '<section class="brief"><label class="field"><input type="checkbox" name="flag'+i+'">'+esc(a.snapshot?.n||id)+' · '+esc(a.snapshot?.note||'')+'</label><fieldset hidden disabled><label>Location<select required name="area'+i+'"><option value="">Choose joint</option>'+['Shoulder','Elbow','Wrist','Other'].map(v=>opt(v,v,a.location)).join('')+'</select></label><label>Discomfort 0–10<input required type="number" min="0" max="10" name="pain'+i+'" value="'+esc(a.discomfort||'')+'"></label><label>Side<select name="side'+i+'">'+['Unspecified','Left','Right','Both'].map(v=>opt(v,v,a.side)).join('')+'</select></label><label class="field"><input type="checkbox" name="sharp'+i+'">Sharp or unusual</label></fieldset></section>'
 }).join('')+'<p role="alert" id="morningError"></p><button class="primary wide">Save morning check</button></form>')
 const form=$('#morningForm')
 form.onchange=e=>{if(e.target.name.startsWith('flag')){const group=e.target.closest('section').querySelector('fieldset');group.disabled=group.hidden=!e.target.checked}}
 form.onsubmit=e=>{
  e.preventDefault()
  const data=new FormData(form),flags={}
  ids.forEach((id,i)=>{if(data.has('flag'+i))flags[id]={location:data.get('area'+i),discomfort:data.get('pain'+i),side:data.get('side'+i),unusual:data.has('sharp'+i)}})
  if(!Object.keys(flags).length){$('#morningError').textContent='Select the exercises that felt worse, or close and choose All good if none did.';return}
  if(trackCommit(morningResult(state,date,flags))){$('#dialog').close();render()}
 }
}
function symptomReport(id,a){
 const date=a.workoutDate,today=localDate()
 show('Joint report','<p>'+esc(a.snapshot.n)+' · '+esc(date)+' · 0 sets</p><p>'+esc(a.location)+' · '+esc(a.side)+' · '+esc(a.discomfort)+'/10'+(a.unusual?' · Sharp or unusual':'')+'</p>'+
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

function trackBtn(action,label,active=false,title=''){
 return '<button type="button" data-do="'+action+'"'+(active?' class="selected"':'')+(title?' aria-label="'+esc(title)+'"':'')+'>'+label+'</button>'
}
function trackChips(c,key,title,options){
 return '<div class="tchips"><small>'+title+'</small>'+options.map(v=>trackBtn('pick:'+key+':'+v,v,c.f[key]===v)).join('')+'</div>'
}
function trackStepper(c,row,key,label){
 const step=key==='value'?c.step:1
 return '<div class="stepper">'+trackBtn('minus:'+key,'−',false,'Decrease '+label)+'<input aria-label="'+label+'" inputmode="'+(step===1?'numeric':'decimal')+'" type="number" min="0" step="any" data-field="'+key+'" value="'+row[key]+'">'+trackBtn('plus:'+key,'+',false,'Increase '+label)+'</div>'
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
   const rir=(j===0?a.firstRir:'')||(j===reps.length-1?a.lastRir:'')
   const value=loads?loads[j]:c.depth?a.modelValue:a.actualLoad
   const unit=mixed?.[2]||(c.depth?x.model?.partial?'Target cm':'Deficit cm':'kg')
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
function labCardAction(card){
 const lab=globalThis.trackLab
 return lab?.filmMode(card)?'<span class="labLaunch">'+trackBtn('lab','Form Lab')+'</span>':''
}
function trackCard(c,i){
 const {x,b,f,rows}=c,completed=rows.filter(r=>r.done).length
 const chips=(key,title,options)=>trackChips(c,key,title,options)
 const toggle=(key,title)=>trackBtn('toggle:'+key,title,!!f[key])
 const rir=['0','1','2','3','4','5+']
 const wall=b&&c.depth,detail=x.id||x.auxId
 const danger=f.pain&&(f.unusual||+f.painScore>=5)
 const group=recoveryGroup(x.n)
 const blocked=group&&live.cards.some(other=>other!==c&&other.f.pain&&(other.f.unusual||+other.f.painScore>=5)&&recoveryGroup(other.x.n)===group)
 const status=danger||blocked?'<p class="twarn">Stop related work. Save the session and review Recovery.</p>':''
 const prior=previousSets(state,c)
 const fields=rows.map((r,j)=>{
  const busy=live.hold?.i===i&&live.hold.j===j
  const label=busy?'Stop & log':r.done?'✓':c.timed?'Start':'✓'
  const val=wall?'<b>'+Math.abs(f.deeper?c.next:c.val)+' cm</b>':trackStepper(c,r,'value',c.unit)
  return '<div class="trow'+(r.done?' checked':'')+'" data-row="'+j+'"><span>'+(j+1)+'</span><span>'+esc(b?(b.weighted?'4–8':'Test'):x.r)+'</span>'+trackStepper(c,r,'reps',c.timed?'seconds':'reps')+val+trackBtn('done',label,r.done,busy?'Stop & log':(r.done?'Undo':c.timed?'Start':'Complete')+' set '+(j+1))+'</div>'+(prior[j]?'<small class="lastSet">'+esc(prior[j])+'</small>':'')
 }).join('')
 let feedback=''
 if(b){
  if(c.next!=null)feedback+=toggle('deeper','Test '+wallGuide(state,c.next))
  if((f.deeper?c.next:b.a.depth)<0)feedback+=toggle('full','Shoulders at hand level · Strict lockout')
  if(c.cap!=null)feedback+='<small>Maximum test vest · '+c.cap+' kg</small>'
  if(completed&&modelSpec(state,b.t,b.a))feedback+=chips('test','Test RIR · optional',rir.slice(0,5))
  feedback+='<small>Log one clean test only. Confirm recovery tomorrow in Plan. Uncheck and skip a failed test.</small>'
 }else{
  if(c.id)feedback+='<div class="tflex">'+trackBtn('add','+ Add set')+(rows.length>1?trackBtn('remove','Remove last'):'')+(x.slot?'<details class="stepEdit"><summary>Step · '+c.step+' kg</summary><label>Step kg <input type="number" min=".25" max="10" step=".25" data-field="step" value="'+c.step+'"></label></details>':'')+'</div>'
  const single=x.model&&completed===1&&(rows.length===1||f.early||rows.at(-1).done)
  if(single||rows[0].done&&x.model){
   feedback+=chips('first',single?'One set · first & last RIR':'First-set RIR',rir)
   if(f.first&&+f.first<+x.rir)feedback+='<p class="twarn">Reserve below target — ease back on next set.</p>'
  }
  if(completed&&detail){
   const atMinimum=x.minSets&&completed===x.minSets
   if(!single&&(rows.at(-1).done||completed<rows.length&&f.early||atMinimum))feedback+=chips('last','Last-set RIR',rir)
   else if(!single||rows.length>1)feedback+=trackBtn('toggle:early',f.early?'Continue sets':'Ended early?',!!f.early)
   if(atMinimum){
    const canFinish=!f.changed&&!f.form&&!f.slow&&!f.pain&&!f.shortRest&&['2','3','4','5+'].includes(f.last)&&rows.filter(r=>r.done).every(r=>r.reps>=c.target&&r.value===c.val)
    if(canFinish)feedback+='<div class="rangeFinish">'+trackBtn('pick:stop:Planned',f.stop==='Planned'?'Planned stop selected · Undo':'Finish at '+x.minSets+' sets',f.stop==='Planned')+
     '<small>'+(f.stop==='Planned'?'Lower target met. Save with Finish workout.':'Keep the last set only if you can maintain 2 RIR after full rest.')+'</small></div>'
    else feedback+='<small>At the lower target, record your last-set RIR. Stop for pain, a form break or slowing.</small>'
   }
   if(completed<x.s&&(f.early||atMinimum||rows.at(-1).done||rows.length<x.s))feedback+=chips('stop',atMinimum?'Other reasons to stop':'Skipped sets · defaults to hold',['Time','Interrupted','Fatigue','Failed'])
   if(typeof state!=='undefined'&&state?.effortAdjustments===true&&effortLift(state,x)&&x.model)feedback+=toggle('shortRest','Rest cut short')
   feedback+='<div class="tflex">'+trackBtn('clean','Clean & standard ✓',!['slow','form','changed','pain','stick'].some(k=>f[k]))+toggle('slow','Slower / grind')+toggle('form','Form break')+toggle('changed','Changed setup')+toggle('pain','Joint pain')+toggle('stick','Sticking point')+'</div>'
   if(f.slow&&x.model)feedback+='<label class="field"><input type="checkbox" data-field="cleanFirst" '+(f.cleanFirst?'checked':'')+'>First set was clean and at normal speed</label>'
   if(f.changed)feedback+='<label>Setup or support<input maxlength="120" data-field="note" value="'+esc(f.note||'')+'" placeholder="Depth, load or assistance"></label>'
   if(f.stick)feedback+=chips('point','Sticking point',stickingOptions(x))
   if(new Set(rows.filter(r=>r.done).map(r=>r.value)).size>1)feedback+='<small>Mixed loads or depths · Saved in notes. Standard setup confirmation is off.</small>'
  }
  if(!completed&&detail)feedback+=toggle('pain',f.pain?'Clear joint report':'Stop for joint pain')
  if(f.pain){
   if(!completed)feedback+='<small>Finish workout to save this report with zero sets. You can also save other completed exercises.</small>'
   feedback+=chips('location','Joint',['Shoulder','Elbow','Wrist','Other'])+chips('side','Side',['Left','Right','Both'])+chips('painScore','Discomfort',Array.from({length:11},(_,n)=>String(n)))+toggle('unusual','Sharp or unusual')
  }
 }
 const change=x.adjustment||x.checkSetup?'<p class="effortNote"><b>'+esc(dose(x))+'</b> · '+esc(x.adjustment?.reason||x.checkSetup)+'</p>':''
 return '<section class="trackCard" data-card="'+i+'"><div class="tflex"><b>'+(b?'Retest · ':'')+esc(x.n)+'</b>'+labCardAction(c)+'<small>'+completed+'/'+rows.length+'</small></div><p>'+esc(f.deeper?wallGuide(state,c.next):x.note)+(x.rir!=null?' · '+esc(x.rir)+' RIR':'')+' · '+x.rest+' min rest</p>'+change+(x.boxSetup?'<p>'+esc(x.boxSetup)+'</p>':'')+(c.previous&&!prior.length?'<small>Last · '+esc(c.previous)+'</small>':'')+(!detail&&!b?'<small>'+(c.id?'Completion only':'Easy practice · Timer only')+'</small>':'')+status+'<div class="trow thead"><span>#</span><span>Goal</span><span>'+(c.timed?'Sec':'Reps')+'</span><span>'+(f.deeper?(c.next<0?'Deficit cm':'Target cm'):c.unit)+'</span><span>Done</span></div>'+fields+labStrip(globalThis.trackLab?.completedLabs(c),c)+feedback+'</section>'
}
function screenToggle(on){
 const unavailable=on&&wakeUnavailable
 const label=unavailable?'Keep screen on unavailable · Display timeout is automatic':'Keep screen on'
 return '<button type="button" class="wakeToggle'+(unavailable?' unavailable':on?' selected':'')+'" data-do="wake" aria-pressed="'+!!on+'" aria-label="'+label+'" title="'+label+'">'+
  '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="2.5" y="3.5" width="19" height="13" rx="2.5"/><path d="M12 17v3M8 20.5h8"/>'+
  (unavailable?'<path d="M12 6.5v4m0 2.5v.1"/>':on?'<circle cx="12" cy="10" r="2.8" fill="currentColor"/>':'<path d="M3 2l18 19"/>')+'</svg></button>'
}
function drawTrack(){
 const el=$('#track'),d=live,scroll=el.scrollTop
 el.innerHTML='<div class="trackWrap"><div class="tbar">'+trackBtn('back','‹ Train')+'<b>Track · W'+d.w+' / '+('Day '+(d.i+1))+'</b>'+screenToggle(d.wake)+trackBtn('discard','Cancel','', 'Cancel workout')+'<select id="jumpLift" aria-label="Jump to exercise"><option value="">Jump to exercise…</option>'+d.cards.map((c,i)=>'<option value="'+i+'">'+(i+1)+' · '+esc(c.x.n)+' ('+c.rows.filter(r=>r.done).length+'/'+c.rows.length+')</option>').join('')+'<option value="finish">Finish workout</option></select></div><details class="sessionDate"><summary>'+esc(d.date)+' · Edit session date</summary><label>Workout date<input id="trackDate" required type="date" max="'+localDate()+'" value="'+esc(d.date)+'"></label><small>Saved on this device</small></details>'+(d.elbowCheck?'<section class="brief"><b>Elbow · No pulls or curls</b><p>Follow your clinician’s plan. Stop for elbow or shoulder pain. If worse tomorrow, skip and seek advice.</p><details><summary>Optional unloaded check</summary>Relax your hand, arm at your side. Bend and straighten slowly 3 times within a pain-free range.</details></section>':'')+'<p id="trackError" role="alert"></p>'+d.cards.map(trackCard).join('')+'<button class="primary wide" data-do="finish">Finish &amp; save workout</button><small>Only checked work will be saved. Partial exercises are marked incomplete. Check your joints tomorrow.</small></div><div id="restPill" hidden></div>'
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
 if(!write(liveKey,live)){
  if(inTrackLab){toast('Draft could not be saved');return false}
  $('#trackError').textContent='Storage unavailable. Leave this page open until saved.'
  $('#track .sessionDate summary').textContent='Draft could not be saved'
  return false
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
    if(wakeUnavailable){wakeUnavailable=false;$('#track .wakeToggle').outerHTML=screenToggle(true)}
   }
  }
 }catch{
  const b=$('#track .wakeToggle')
  if(live?.wake&&b){wakeUnavailable=true;b.outerHTML=screenToggle(true)}
 }
}
function enableTrackAudio(){
 try{
  trackAudio??=new (window.AudioContext||window.webkitAudioContext)()
  if(trackAudio.state==='suspended')trackAudio.resume().catch(()=>{})
 }catch{}
}
function trackSignal(){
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
 const seconds=hold?holdSeconds(hold,now):timerSeconds(rest,now)
 if(seconds>=0&&hold&&!hold.signaled){hold.signaled=true;saveLive();trackSignal()}
 if(pill.hidden)return
 if(!hold&&seconds<=0&&!rest.signaled){rest.signaled=true;saveLive();trackSignal()}
 const n=Math.abs(seconds),time=Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
 pill.classList.toggle('late',!hold&&seconds<0)
 const mode=hold?'hold':'rest'
 if(pill.dataset.mode!==mode){
  pill.dataset.mode=mode
  pill.innerHTML='<b></b>'+(hold?trackBtn('stop','Stop & log')+trackBtn('cancel','Cancel'):trackBtn('less','−15s')+trackBtn('more','+15s')+trackBtn('skip','Skip'))
 }
 pill.querySelector('b').textContent=(hold?seconds<0?'Prep ':'Hold ':seconds<0?'Over +':'Rest ')+time
 if(!inTrackLab)$('#track').style.setProperty('--pill-height',pill.offsetHeight+'px')
}
function exitTrack(){
 stopTrackClock();$('#track').close();live=null;trackScreen();render()
}
function recoverDraft(d){
 const sets=[]
 for(const card of d.cards||[]){
  for(const row of card.rows||[]){
   if(row.done)sets.push(card.x.n+' · '+row.reps+(card.timed?' s':' reps')+' · '+row.value+' '+card.unit)
  }
 }
 const note=[d.date,'W'+d.w+' Day '+(d.i+1),...sets].join(' · ')
 show('Workout draft changed','<p>This draft no longer matches the plan. Completed sets can be saved as plan notes without marking exercises complete.</p><p>'+esc(note)+'</p>'+
  (sets.length?'<button class="primary wide" id="keepSets">Keep completed sets as notes</button>':'')+
  '<button class="btn wide" id="discardSets">Discard draft</button>')
 function clear(){
  localStorage.removeItem('setform2-'+liveKey)
  $('#dialog').close();render()
 }
 if(sets.length)$('#keepSets').onclick=()=>{
  if(trackCommit({...state,recoveredWorkouts:[...(state.recoveredWorkouts||[]),note]}))clear()
 }
 $('#discardSets').onclick=()=>{if(confirm('Discard this unfinished workout?'))clear()}
}
function startTrack(w,i,restore=false){
 const draft=read(liveKey,null)
 if(draft&&(draft.w!==w||draft.i!==i)){
  if(confirm('A workout draft is already open. Review it first?'))startTrack(draft.w,draft.i)
  return
 }
 if(!state.tests||!state.logs||!Number.isInteger(i)||i<0||i>=state.c.days){
  if(draft)recoverDraft(draft)
  return
 }
 const cards=trackItems(state,w,i),signature=trackSignature(cards)
 if(draft&&((draft.v??1)!==1||draft.signature!==signature))return recoverDraft(draft)
 if(!cards.length)return
 live=draft?{...draft,v:1}:{v:1,w,i,day:sessionWeek(state,w)[i].day,date:localDate(),signature,cards,wake:true}
 live.elbowCheck=sessionWeek(state,w)[i].list.some(x=>x.rehab&&x.step===0&&!x.untested)
 const el=$('#track')
 if(!restore)enableTrackAudio()
 el.showModal()
 drawTrack();saveLive();trackScreen()
 el.oncancel=e=>{e.preventDefault();exitTrack()}
 el.onclick=trackClick
 el.oninput=trackInput
 ensureTrackClock()
}
function trackInput(e){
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
  if(c.f.stop==='Planned'&&r.done)delete c.f.stop
  if(k==='value'&&implementLoad(c.x)&&input.value===''){
   r.value=''
   if(r.done)input.setCustomValidity('Enter the weight in kg.')
  }else if(input.value!==''&&input.validity.valid&&(k!=='reps'||Number.isInteger(+input.value)))r[k]=+input.value
  else input.setCustomValidity('Enter a nonnegative value and whole reps.')
  if(k==='value'&&implementLoad(c.x)&&input.validity.valid){
   for(const [j,z] of c.rows.entries()){
    if(z===r||z.done||z.value!==''&&!z.autoLoad)continue
    z.value=r.value
    z.autoLoad=true
    const field=input.closest('[data-card]').querySelector('[data-row="'+j+'"] [data-field=value]')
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
function trackClick(e){
 const btn=e.target.closest('button[data-do]')
 if(!btn)return
 enableTrackAudio()
 const [act,key,v]=btn.dataset.do.split(':'),d=live
 if(act==='back')return exitTrack()
 if(act==='discard'){
  if(confirm('Cancel this workout and discard all unsaved sets? Saved workouts will stay.')){
   localStorage.removeItem('setform2-'+liveKey)
   exitTrack()
  }
  return
 }
 const card=btn.closest('[data-card]')
 if(act==='done'&&card){
  const row=btn.closest('[data-row]'),c=d.cards[+card.dataset.card],r=c.rows[+row.dataset.row]
  if(!r.done&&implementLoad(c.x)&&!(r.value>0)){
   const kg=row.querySelector('[data-field=value]')
   kg.focus()
   kg.setCustomValidity('Enter the weight in kg.')
   kg.reportValidity()
   kg.setCustomValidity('')
   return
  }
 }
 const invalid=$('#track input:invalid')
 if(invalid&&act!=='cancel'&&act!=='stop'){invalid.reportValidity();return}
 if(act==='finish'){
  if(d.hold)return alert('Stop or cancel the hold first.')
  try{
   if(trackSignature(trackItems(state,d.w,d.i))!==d.signature)throw Error('The plan changed. Reopen Track from the original plan.')
   const next=trackResult(state,d)
   if(!trackCommit(next))return
   localStorage.removeItem('setform2-'+liveKey)
   dayPick=null;exitTrack();workoutSummary(d)
  }catch(err){alert(err.message)}
  return
 }
 const i=act==='stop'?d.hold.i:+btn.closest('[data-card]')?.dataset.card
 const j=act==='stop'?d.hold.j:+btn.closest('[data-row]')?.dataset.row
 const c=d.cards[i],r=c?.rows[j],f=c?.f
 if(f?.stop==='Planned'&&(['add','remove','done','plus','minus','clean'].includes(act)||act==='pick'&&key==='last'||act==='toggle'&&['changed','form','slow','pain','shortRest'].includes(key)))delete f.stop
 if(act==='lab')return launchTrackLab(c)
 if(act==='detach'){
  const row=c.rows.filter(r=>r.done)[+key]
  if(!row?.lab||!confirm('Remove Lab summary for set '+(+key+1)+'?'))return
  delete row.lab
 }
 if(act==='done'&&!r.done&&!d.hold){
  const g=recoveryGroup(c.x.n)
  if(g&&d.cards.some(o=>o.f.pain&&(o.f.unusual||+o.f.painScore>=5)&&recoveryGroup(o.x.n)===g))return alert('Stop related work. Save the session and review Recovery.')
 }
 if(act==='wake')d.wake=!d.wake
 changeRest(d,act)
 if(act==='cancel')d.hold=null
 if(act==='pick'){
  f[key]=f[key]===v?'':v
  if(key==='first'&&c.rows.filter(r=>r.done).length===1)delete f.last
 }
 if(act==='toggle'){
  if(key==='pain'&&f.pain&&!confirm('Clear the joint symptom report for this exercise?'))return
  f[key]=!f[key]
  if(key==='deeper')delete f.full
 }
 if(act==='clean'&&f.pain&&!confirm('Clear the joint symptom report for this exercise?'))return
 if(act==='clean')for(const k of ['slow','form','changed','pain','stick','unusual','cleanFirst'])delete f[k]
 if(act==='add'&&c.rows.length<40){
  const next={...c.rows.at(-1),done:false}
  delete next.lab
  c.rows.push(next);delete f.last;delete f.early
 }
 if(act==='remove'&&c.rows.length>1&&!d.hold){
  if(c.rows.at(-1).done&&!confirm('Remove this logged set?'))return
  c.rows.pop();delete f.last
 }
 if(act==='plus'||act==='minus'){
  const step=key==='value'?c.step:1
  delete r.autoLoad
  r[key]=Math.max(0,+(Number(r[key])+(act==='plus'?step:-step)).toFixed(2))
 }
 if(act==='done'||act==='stop'){
  if(d.hold&&(i!==d.hold.i||j!==d.hold.j))return alert('Finish the running hold first.')
  if(r.done){
   r.done=false
   if(d.rest?.i===i&&d.rest.j===j)d.rest=null
   if(!j)delete f.first
   if(!c.rows.some(z=>z.done))c.f=f.pain?{pain:true,location:f.location,side:f.side,painScore:f.painScore,unusual:f.unusual}:{}
   delete f.last
  }else{
   if(c.timed&&!d.hold){d.hold={startedAt:Date.now(),i,j};d.rest=null}
   else{
    if(d.hold){
     const n=holdSeconds(d.hold,Date.now())
     if(n<1)return
     r.reps=n;d.hold=null
    }
    r.done=true
    d.rest={startedAt:Date.now(),seconds:Math.round(c.x.rest*60),i,j}
   }
  }
 }
 drawTrack();saveLive()
 if(act==='wake')trackScreen()
}
document.addEventListener('visibilitychange',()=>{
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
 if(stepUpOutcome(a)&&v==='Progress')return 'Progress · Original target met'
 if(stepUpOutcome(a)&&v==='Hold')return 'Hold · Optional attempt excluded from review'
 const reason={
  Progress:'Target met with steady form and recovery',
  Reduce:z.technique==='no'?'Form or range broke down':'Target missed',
  Hold:a.stopReason==='Pain'?'No sets completed · review symptoms before returning':'Interrupted · keep the same target',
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
 const mixed=sets.some(r=>r.value!==sets[0].value)
 const previous=previousSets(s,c,true)
 const unit=c.f.deeper?(c.next<0?'Deficit cm':'Target cm'):c.unit
 const selected=mixed?sets:[sets.reduce((a,b)=>a.reps>=b.reps?a:b)]
 return selected.map(row=>{
  const i=c.rows.indexOf(row),prior=previous[i],past=prior?.log.snapshot
  const comparable=!mixed&&!c.f.changed&&!c.f.form&&!c.b&&!c.x.returning&&prior&&
   prior.unit===unit&&prior.value!=null&&prior.value!==''&&+prior.value===row.value&&
   past.handHeight===c.x.handHeight&&past.step===c.x.step&&past.modification===c.x.modification&&
   prior.log.form==='yes'&&!prior.log.supportUsed&&!c.x.rehab&&
   (!(c.x.model||c.x.n==='Box HSPU')||prior.log.standardSet==='on')
  const label=comparable?'Best this session':mixed?'Set '+(i+1):'This session'
  const result=row.reps+(c.timed?' sec':' reps')+' @ '+recapLoad(row.value,unit,c.x)
  const last=prior?'Last: '+prior.n+(c.timed?' sec':' reps')+' @ '+recapLoad(prior.value,prior.unit,c.x):''
  return '<p>'+label+' · '+esc(result)+'</p>'+(last?'<small>'+esc(last)+'</small>':'')
 }).join('')
}
function workoutSummary(d){
 const planned=d.cards.filter(c=>c.id)
 const count=fn=>planned.reduce((n,c)=>n+fn(c),0)
 const done=count(c=>Math.min(c.x.s,c.rows.filter(r=>r.done).length))
 const extra=count(c=>c.rows.filter(r=>r.done).length)-done
 const total=count(c=>targetSets(c.x,state.logs[c.id]))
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
  preview='Week '+w+' · '+days[i].day+' · '+days[i].title
  break
 }
 show('Workout saved','<div class="brief"><strong>'+done+' of '+total+' planned sets logged'+(extra?' · '+extra+' extra':'')+'</strong><p>Check your joints tomorrow before progressing.</p></div>'+
 rows+'<h3>Next on the plan</h3><p>'+esc(preview)+'</p><button class="primary wide" id="summaryDone">Done</button>')
 $('#summaryDone').onclick=()=>$('#dialog').close()
}
