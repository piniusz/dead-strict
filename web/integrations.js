function feedbackRecord(x,fields,old={},resume=x.paused||old.resumed){
 const a={...fields,aux:!!x.auxId,loggedAt:old.loggedAt||new Date().toISOString(),updatedAt:new Date().toISOString(),easy:x.light||old.easy,resumed:resume,snapshot:old.snapshot||{focus:x.focus,testKey:x.testKey,boxSetup:x.boxSetup,returning:x.returning||resume,handHeight:x.handHeight,grip:x.grip,stage:x.stage,loadKg:x.loadKg,model:x.model,modification:x.modification,modified:!!(x.modification||x.light||resume),basis:x.basis||'',n:x.n,s:resume?1:x.s,r:resume?'easy set':x.r,rir:x.rir,note:resume?'Assisted return':x.note}}
 if(old.calibration)a.calibration=old.calibration
 if(!old.snapshot&&!resume){
  if(x.classic2){
   a.snapshot.classic2=true
   for(const k of ['calibration','progression','valuesBySet','setupsBySet','setNotes','primer','rirBias','rirConflict'])
    if(x[k]!=null)a.snapshot[k]=structuredClone(x[k])
  }
  if(x.repsBySet)a.snapshot.repsBySet=x.repsBySet.slice(0,x.s)
  if(x.adaptive)for(const k of ['adaptive','adaptiveRole','adaptiveSkill','skillAttempts','range','reentry',
    'finalRir','repAim','boxDepth','boxStep','baseSets','volumeBonus','cutSets']){
   if(x[k]!=null)a.snapshot[k]=x[k]
  }
 }
 if(x.reference&&!old.snapshot)a.snapshot.reference={...x.reference}
 if(old.sets&&!a.sets)a.sets=structuredClone(old.sets)
 if(old.importPending||old.needsReview||old.reviewedImport){
  a.reviewedImport=true
  a.importPending=!a.standardSet||!a.sets?.length||a.sets.some(r=>!specified(r.value)||measuredIssue(x.n,r.setup))
 }
 // A retrospective correction must supply the original physical measurements.
 // Never take a missing reference from today's goal or equipment defaults.
 if(old.snapshot&&!old.snapshot.reference&&a.reviewReference&&a.standardSet&&a.sets?.length&&
    a.sets.every(r=>!measuredIssue(old.snapshot.n,r.setup))){
  const reference={...a.sets[0].setup}
  for(const k of ['left','right','attempts','entries','exits','best','lower','transition','press','line'])delete reference[k]
  a.snapshot={...old.snapshot,reference}
 }
 delete a.reviewReference
 if(old.split)a.split=true
 if(!old.snapshot&&x.originalTarget)a.snapshot.originalTarget={...x.originalTarget}
 if(!old.snapshot&&x.adjustment&&!resume){
  a.snapshot.adjustment={...x.adjustment}
  if(x.minSets)a.snapshot.minSets=x.minSets
 }
 if(a.snapshot.originalTarget&&a.snapshot.model?.kind!=='depth'&&a.sets?.length){
  if(a.sets.some(r=>r.value!==a.sets[0].value))a.stepUpLoads=a.sets.map(r=>r.value)
  else delete a.stepUpLoads
 }else if(old.stepUpLoads&&a.actualLoad===old.actualLoad)a.stepUpLoads=old.stepUpLoads
 if(old.lab)a.lab=old.lab
 if(old.labs)a.labs=old.labs
 if(!old.snapshot&&x.logSlot&&!resume)Object.assign(a.snapshot,x.logSlot)
 if(x.model&&x.model.kind!=='depth')a.modelValue=a.actualLoad
 if(a.workoutDate){
  a.during=symptomObservation(a,a.workoutDate)
  if(a.joints){
   const response=a.joints,prior=old.morning
   const morningDate=old.workoutDate===a.workoutDate&&prior?.response===response&&prior.date>a.workoutDate?prior.date:typeof localDate==='function'?localDate():null
   const report=response==='worse'?{location:a.amLocation,discomfort:a.amDiscomfort,side:a.amSide,unusual:a.amUnusual}:{}
   a.morning={...symptomObservation(report,morningDate),response}
   if(response==='worse'&&+a.morning.discomfort>=+a.during.discomfort){
    a.location=a.morning.location;a.side=a.morning.side;a.discomfort=a.morning.discomfort
   }
   if(a.morning.unusual)a.unusual='on'
  }
 }
 for(const k of ['amLocation','amDiscomfort','amSide','amUnusual'])delete a[k]
 return a
}
// Plan stages are goal progressions. x.stage is the block's programming
// phase and would split a regular series every four weeks.
const loggingStages={
 wall:['wall-hspu','pike','partials','full'],
 planche:['planche','lean','tuck','advanced-tuck','straddle'],
 ninety:['ninety','wall','freestanding','assisted','full'],
 dip:['dip','assisted','bodyweight','weighted'],
 hand:['handstand','wall','heel-pulls','free'],
 pullup:['pull-up','assisted','bodyweight','weighted'],
 chin:['chin-up','assisted','bodyweight','weighted'],
 lever:['front-lever','tuck','advanced-tuck','straddle','full'],
 one:['one-arm-pull-up','two-arm','assisted','full']
}
function exerciseIdentity(s,id,x){
 if(!x?.n||x.rehab||x.returning||x.paused||x.returnOnly||
    ['bridge','return'].includes(x.modification))return
 const [week,day]=id.split('-').map(Number),c=s.c
 const accessory=accessoryIndex.get(x.n)?.slot
 // Never stamp an unidentified historical exercise with today's goal.
 if(!x.adaptive&&!accessory&&!x.testKey&&!x.key&&!supportDose(x.n)&&!testsFor(c).some(t=>t.name===x.n))return
 const pull=classify(x.n)[0]==='Pull'||(c.push==='none'&&accessory==='delts')
 const goal=pull?c.pull:c.push,general=x.adaptive&&goal==='general'
 const stages=general?[pull?'general-pull':'general-push','general']:loggingStages[goal]
 const level=general?1:pull?c.q:c.p
 if(!stages?.[level])return
 const group=recoveryGroup(x.n)
 if(group&&(returnStatus(s,group,week*10+day).mode||needsReentry(s,week,day,group)))return
 const slot=(slotId,slotPurpose)=>({goalId:stages[0],stageId:stages[level],slotId,slotPurpose})
 if(x.adaptive&&x.adaptiveRole&&(!x.classic2||!x.main)){
  // Adaptive plans can put the heaviest pull on Monday or Friday.
  const role=x.adaptiveRole
  const purpose=role==='primary'?'primary':role==='isolation'?'accessory':role==='practice'?'secondary-strength':'secondary-volume'
  return slot('adaptive-'+role+'-'+day+'-'+id.split('-')[2],purpose)
 }
 if(accessory)return slot(accessory+'-'+day,'accessory')
 if(x.n==='Box HSPU'||x.n==='Deficit wall HSPU'){
  // A graduated wall slot retains its original Box day.
  return c.days===3&&day===1?slot('shallow','secondary-volume'):slot('deep','secondary-strength')
 }
 if(x.n==='Ring row')return slot('row-'+day,'secondary-volume')
 if(x.n==='Two-arm pull-up')return slot('two-arm-'+day,'secondary-strength')
 if(x.n==='Close-grip push-up')return slot('close-grip','secondary-volume')
 if(supportDose(x.n))return slot(x.n.toLowerCase().replaceAll(' ','-')+'-'+day,'accessory')
 if(pull){
  if(goal==='lever'||goal==='one')return slot('skill','primary')
  if(day===c.days-1)return slot('pull','primary')
  return slot(c.days===3&&day===1?'pull-light':'pull-volume','secondary-volume')
 }
 if(goal==='dip')return day===0?slot('dip','primary'):slot('dip-volume','secondary-volume')
 if(goal==='planche'&&((level>1&&x.n==='Planche lean')||x.n==='Pseudo planche push-up'))
  return slot('support-'+day,'secondary-strength')
 if(goal==='ninety'&&level>1){
  if(x.n==='Bent-arm planche hold')return slot('support','secondary-volume')
  if((level===2&&day!==0)||(level>2&&day===0))return slot('press','secondary-strength')
 }
 return slot(goal==='wall'?'wall':'skill','primary')
}
function saveExercise(s,id,a){
 const [week,day]=id.split('-').map(Number),key=week+'-'+day
 if(s.timeBudgets?.[key]&&!dayHasWork(s,key)){
  const d=plan(s,week)[day]
  if(d?.budget)s.timeBudgets[key]={...s.timeBudgets[key],omitted:d.list.filter(x=>x.optionalOff&&x.slot&&x.auxId).map(x=>x.auxId)}
  else delete s.timeBudgets[key]
 }
 // Manual feedback and older Track drafts have no precomputed identity.
 // Never infer an identity for an edit or a reviewed import.
 if(!s.logs[id]&&!s.imported?.[id]&&!a.resumed&&a.snapshot&&!a.snapshot.slotId){
  const identity=exerciseIdentity(s,id,a.snapshot)
  if(identity)a={...a,snapshot:{...a.snapshot,...identity}}
 }
 if(s.imported?.[id]&&!a.standardSet)a.importPending=true
 if(s.evidenceVersion===2&&a.sets?.some(r=>equipmentIssue(s,a.snapshot.n,week,r)))a.limitReview=true
 if(s.imported)delete s.imported[id]
 s.logs[id]=a
 const original=a.snapshot?.originalTarget&&stepUpOutcome(a)
 s.checks[id]=original?original==='Progress':a.complete==='yes'
}
function saveBenchmark(s,id,b,w,r){
 if(r.skip)retainTest(s,id,b.t,r.reason||'Skipped')
 if(s.imported)delete s.imported[id]
 ;(s.benchmarks??={})[id]={...r,day:b.day,week:w}
}
function benchmarkCard(b,w,print){
 const result=b.record,canLog=!print&&!previewing(state,w)&&blockStart(w)===activeStart(state)
 const visit=!b.reason&&!result?testVisit(state,b,localDate()):''
 const label=result?.carried?'Previous result kept · '+result.reason:result?.skip?'Skipped':result?.cluster?'Review clustered test · '+resultLabel(b.t,result):result?resultLabel(b.t,result)+(result.confirmed?' · Confirmed':' · Recovery pending'):b.reason?'Deferred · '+b.reason:visit||b.target
 return '<section class="bench"><div><div class="eyebrow">'+(b.separate?'Separate fresh day':'Retest')+'</div><strong>'+esc(b.t.name)+'</strong><span class="detail">'+esc(b.setup)+'</span><b>'+esc(label)+'</b></div>'+
 (canLog&&!b.reason?'<button class="btn" data-bench="'+b.id+'">'+(result?result.skip?'Restore':result.cluster?'Review tests':result.confirmed?'Edit result':'Check recovery':visit?'Plan test':state.imported?.[b.id]?'Review synced test':'Log test')+'</button>':'')+'</section>'
}
function logTest(id,history=false){
 const w=parseInt(id),b=sessionWeek(state,w).flatMap(d=>d.benchmarks).find(x=>x.id===id)
 if(!b||b.reason||activeStart(state)!==blockStart(w))return
 if(!history&&!b.record&&testVisit(state,b,localDate())&&typeof planTestVisit==='function')return planTestVisit(b)
 const t=b.t,a=b.a,v=b.record||state.imported?.[id]||{}
 const depth=t.name==='Wall HSPU partials'?(a.depth??state.c.block):null
 const vest=boxDay(t)?boxVest(state.c,t,a):null
 const changed=Object.entries(state.benchmarks||{}).some(([k,r])=>k!==id&&parseInt(k)===w&&r.change)
 const nextDepth=wallNext(state,t,a),canChange=b.eligible&&!changed&&nextDepth!=null
 show('Week '+w+' · '+t.name,'<form id="benchform"><p>'+esc(b.setup)+'<br>Previous result · '+resultLabel(t,a)+'</p><div class="tip">'+testCue(t)+'</div><p>After warm-up, rest 3–5 minutes. '+(b.adaptiveSkill?esc(b.target)+'.':'Take one clean set.')+' Stop before grinding, pain or loss of position. If you cannot repeat the setup comfortably, skip the test.</p>'+
 (vest!=null?boxField(state,t,w,a,v,b.eligible&&!changed):'')+
 (canChange?'<label class="field"><input type="checkbox" name="change" '+(v.change?'checked':'')+'>Test '+wallGuide(state,nextDepth)+' if ready</label>':'')+
 (depth!=null?romField(v,a):'')+
 '<div class="testfields"><label>Clean '+(t.seconds?'seconds':'reps')+(b.weighted?' (actual)':'')+'<input type="number" step="1" name="max" min="'+(b.weighted?1:adaptiveTestMin(state.c,t))+'" max="'+adaptiveTestMax(state.c,t)+'" required value="'+esc(v.max||'')+'"></label>'+
 gripField(t,v.grip||(v.needsReview?'':a?.grip))+(t.weighted?'<label>Added kg<input name="kg" type="number" required min=".25" step=".25" max="200" value="'+esc(v.kg||(v.needsReview?'':b.testKg)||'')+'"></label>':'')+
 '<label>Test date<input name="date" type="date" min="'+(a.date||'2000-01-01')+'" max="'+localDate()+'" required value="'+esc(v.date||localDate())+'"></label></div>'+
 (typeof measureUI!=='undefined'?measureUI.testFields(state,t,w,a,v,!!state.imported?.[id]):'')+
 testReserveField(state,t,a,v)+'<label class="field"><input type="checkbox" name="confirmed" '+(v.confirmed?'checked':'')+'>Technique was clean and joints were no worse the next morning</label><p>Save now and confirm recovery tomorrow, here or in the block review. If symptoms worsen, stop this movement and choose Skip in the review.</p><button class="primary wide">Save test</button><button type="button" class="btn wide" id="skipBench">Skip this retest</button></form>')
 const form=$('#benchform')
 const save=r=>{
  const next=structuredClone(state)
  saveBenchmark(next,id,b,w,r)
  if(!persist(next))return
  $('#dialog').close();render();toast(r.skip?'Retest skipped':'Result saved for block review')
 }
 form.oninput=e=>{if(e.target.name!=='confirmed')form.elements.confirmed.checked=false}
 form.onsubmit=e=>{
 e.preventDefault()
 const f=new FormData(form),r={date:f.get('date'),max:+f.get('max'),confirmed:f.has('confirmed'),change:f.has('change'),mode:'test'}
 if(r.confirmed&&r.date>=localDate())return saveProblem('Save this test as pending. Confirm recovery on a later day.')
 if(testDensity(state,r.date,[id]).excess){
  if(!confirm('More than two tests share this date. Keep the actual result for review and carry the last fresh test?'))return
  r.cluster=true;r.confirmed=false
 }
 if(t.name==='Weighted dip'){
  if(!dipAllowed(state,w,+f.get('kg')))return saveProblem('Check the dip station and its combined limit.')
  r.dipSetup=state.c.dipSetup
 }
 if(a.wallSlot){r.wallSlot=a.wallSlot;r.wallDeficit=a.wallDeficit}
 if(f.has('grip'))r.grip=f.get('grip')
 if(t.weighted)r.kg=+f.get('kg')
 if(depth!=null){
  r.depth=r.change?nextDepth:depth
  r.full=f.has('full')
  if(r.depth<0)r.handHeight=state.c.handHeight
 }
 if(r.full&&r.depth>=0){toast('Confirm full ROM only on the measured deficit setup.');return}
 if(b.weighted&&!r.grip){toast('Choose the tested grip');return}
 if(b.weighted&&!pullAllowed(state,w,r.kg)){toast('Check station rating in Goal settings');return}
 if(vest!=null){if(state.c.classic2&&+f.get('vest')!==vest)return saveProblem('Retest with the original vest load.');r.vest=+f.get('vest');r.change=r.vest>vest}
 if(typeof measureUI!=='undefined'){
  measureUI.readTest(form,t,r)
  const issue=measureUI.issue(state,t,r)
  if(issue)return saveProblem(issue)
  if(r.cluster)r.change=false
 }
 r.testRir=f.get('testRir')
 save(benchmarkRecord(state,t,w,r,v))
 }
 $('#skipBench').onclick=()=>save({skip:true,mode:'keep'})
}
function liftDialog(){
 const w=state.week,first=state.logs?activeStart(state):1,block=state.logs?blockStart(w):1
 const choices=[['active','Active block · Weeks '+first+'–'+(first+3)]]
 if(block!==first)choices.push(['view','Viewed block · Weeks '+block+'–'+(block+3)])
 choices.push(['week','Week '+w+' only'])
 if(state.tests)choices.push(['all','All 16 weeks · includes projections'])
 show('Export to Liftosaur','<label class="scope">Program range<select id="liftRange">'+choices.map(([k,l])=>opt(k,l,'active')).join('')+'</select></label>'+
 '<div id="liftSummary" aria-live="polite"></div><div class="actions liftbuttons"><button class="primary" id="copyLift">Copy script</button><button class="btn" id="fileLift">Download .txt</button></div><div role="status" id="liftStatus"></div>'+
 '<details class="path" id="sourcePreview"><summary>Preview Liftoscript</summary><textarea spellcheck="false" aria-label="Liftoscript" readonly id="liftText"></textarea></details>'+
 '<div class="reading"><h3>Import on your phone</h3><p>Copy the script. In Liftosaur create a new program, open Edit and select the whole-program text editor (fourth mode). Replace the sample text, check the workouts and save. Use a new program to preserve existing workouts.</p><p>Or open the <a href="https://www.liftosaur.com/planner" target="_blank" rel="noopener noreferrer">Liftosaur web editor</a> and paste in Full Program. Use Copy program link, then Import from link in the app.</p>'+
 '<h3>What carries over</h3><p>Loads are added kilograms. Leave Bodyweight for Bar off for this convention. Blank loads are chosen in the workout. Timed sets use the lower end of a hold range. A + on a test means stop at the last clean rep or second, before failure.</p><p>This is a snapshot. Record retests and recovery in Dead Strict, review the block, then export again. No automatic sync. Personal notes stay here.</p><div id="aliases"></div></div>')
 const area=$('#liftText'),msg=$('#liftStatus')
 let filename
 function refresh(){
 const mode=$('#liftRange').value
 const weeks=mode==='week'?[w]:Array.from({length:mode==='all'?16:4},(_,i)=>(mode==='all'?1:mode==='active'?first:block)+i)
 const result=liftScript(state,weeks)
 filename='Dead Strict-W'+weeks[0]+(weeks.length>1?'-W'+weeks.at(-1):'')+'.txt'
 area.value=datedExport(state,result.script)
 const legend='<p>Generated '+localDate()+' · Revision '+(state.revision||0)+' · Review in Dead Strict before replacing an external program.</p>'
 msg.textContent=''
 $('#copyLift').disabled=$('#fileLift').disabled=!result.script
 $('#liftSummary').innerHTML=legend+(mode==='active'?changedPrescriptions(state.links?.[first]?.source,result.script):'')+(weeks.length>1||weeks.some(n=>previewing(state,n))?'<p class="caution">Projected targets assume clean sessions and normal recovery. Check the live day card before training. Sync again after changes.</p>':'')+
 (result.script?'<p>'+esc(label(state.c))+' · '+result.total+' exercise entries</p>':'<p>No prescribed sets to export here. Check your selected weeks and training settings.</p>')+
 (result.skipped.length?'<p>Days without sets omitted · '+result.skipped.join(', ')+'</p>':'')
 $('#aliases').innerHTML=result.aliases.length?'<h3>Exercise labels</h3><p>Use the exact movement in each note. These built-in entries serve as tracking equivalents.</p>'+result.aliases.map(n=>'<p>'+esc(n)+'</p>').join(''):''
 $('#dialog').scrollTop=0
 }
 $('#liftRange').onchange=refresh;refresh()
 $('#copyLift').onclick=async()=>{
 try{await navigator.clipboard.writeText(area.value);msg.textContent='Copied. Paste into Full Program in Liftosaur.'}
 catch{$('#sourcePreview').open=true;area.focus();area.select();area.setSelectionRange(0,area.value.length);msg.textContent='Script selected. Use Copy on your device.'}
 }
 $('#fileLift').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([area.value],{type:'text/plain;charset=utf-8'}))
 link.download=filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 msg.textContent='Open '+filename+' and copy the text into Full Program.'
 }
}

function testReserveField(s,t,a,v){
 if(!modelSpec(s,t,a))return ''
 return '<label>Test reps in reserve (RIR, optional)<select name="testRir"><option value="">Blank · use completed reps only</option>'+['0','1','2','3','4'].map(n=>opt(n,n,v.testRir)).join('')+'</select></label><p>Dead Strict adds RIR to completed reps to estimate capacity for calibration and vest trials. Blank assumes 0 RIR and excludes the test from rate fitting. Select 0 to include a true max. Only enter RIR for a fresh, unassisted test with the same technique and support. Confirm recovery before this counts.</p>'
}

function romField(v,a){
 return '<label class="field"><input type="checkbox" name="full" '+((v.full??a?.full)?'checked':'')+'>Full ROM verified · Shoulders reached hand level, with strict lockout on every rep</label>'
}
