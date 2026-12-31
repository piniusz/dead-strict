// Classic 2.0 keeps the Classic slot IDs. Progression belongs to one weekly
// visit, while the strength model belongs to the measured movement and setup.
function classic2Recovery(s,w){
 return w===12?adaptiveDeclines(s,9,12).size>=2:[4,8,16].includes(w)
}
function classic2Slots(s,w){
 const days=bundle(s,w)
 if(!s.tests||!s.logs)return days
 const items=movements(s,w)
 for(const d of days)for(const x of d.list){
  x.classic2=true
  if(x.key){
   x.adaptive=x.main=true
   x.testKey=x.key
   const volume=x.note.startsWith('Lighter')||x.n==='Box HSPU'&&boxDay(items.find(t=>t.key===x.key))==='volume'
   x.adaptiveRole=x.n.startsWith('Easy ')?'practice':volume?'volume':'primary'
   x.stage=phase(w)
  }else if(x.support){
   x.s=2;x.r=supportDose(x.n);x.rir=x.r.includes('s')?'–':3
   x.adaptive=true;x.adaptiveRole='support'
   x.auxId=w+'-'+x.track
  }
 }
 classic2IsolationTargets(s,days,w)
 return days
}
// Keep the shared priority doses and raise preference. Only specialization
// earns the full arm and shoulder ramp. The three curl visits (combined on
// two- and four-day plans) share one weekly 4 → 5 → 6 → 7 progression.
function classic2IsolationTargets(s,days,w){
 const rows=days.flatMap(d=>d.list).filter(x=>x.adaptiveRole==='isolation')
 const specialized=adaptiveSpecialization(s.c),easy=w===15||classic2Recovery(s,w)
 for(const slot of new Set(rows.map(x=>x.slot))){
  const group=rows.filter(x=>x.slot===slot),count=group.length
  const curls=slot==='biceps'&&group.reduce((n,x)=>n+x.s,0)===6
  for(const [index,x] of group.entries()){
   const target=week=>{
    if(specialized)return adaptiveSetTarget(slot,+x.auxId.split('-')[1],week)
    if(curls){
     const total=Math.min(7,week+3)
     return Math.floor(total/count)+Number(index>=count-total%count)
    }
    if(slot==='rearDelts')return 2/count
    if(slot==='delts'&&week<=4)return 2
    return x.s
   }
   if(!easy){
    x.s=target(w)
    continue
   }
   // adaptiveLight halves these counts. W16 follows the final working
   // week, not the taper. Never prescribe more than the opening dose.
   const prior=Math.min(w-1,14),snap=s.logs[prior+x.auxId.slice(x.auxId.indexOf('-'))]?.snapshot
   const sets=adaptiveSlotMatches(x,snap)?snap.s:target(prior)
   x.s=Math.min(sets,2*target(1))
  }
 }
}
function classic2Plan(s,w,forecast=false){
 const days=classic2Slots(s,w)
 if(!s.tests||!s.logs)return days
 prescribeAdaptiveSlots(s,w,forecast,days,movements(s,w))
 classic2Primer(s,w,days)
 applyActions(s,w,days)
 for(const [i,d] of days.entries()){
  d.tips=[classic2Recovery(s,w)?'Use easier setups. Retest only when fresh.':w===15?'Taper · Keep familiar exercises and leave extra reserve.':'Log first-set reserve to check the prediction. Keep range and technique consistent.']
  if(d.list.some(x=>x.finalRir))d.tips.push(isolationCue)
  d.time=sessionMinutes(d.list)
  if(s.timeBudgets)applyTimeBudget(s,w,i,d)
 }
 return days
}
function classic2Plateau(s,t,start,fresh){
 // A carried entry is not another measurement. Compare raw reps even when
 // programming caps a high weighted test at eight.
 const tests=[]
 for(const [w,row] of Object.entries(s.tests||{})){
  const a=row[t.key]
  if(+w>=start||!a||a.carried)continue
  // A prior hold breaks the streak. A clean retest can resolve a reserve
  // conflict without immediately being held again for a plateau.
  tests.push(s.reviews?.[w]?.[t.key]?.reviewHold?null:a)
 }
 if(fresh)tests.push(fresh)
 const last=tests.slice(-3)
 return last.length===3&&last.every((a,i)=>a?.date&&a.confirmed!==false&&!a.stopReason&&!+a.discomfort&&
  !testEvidenceIssue(t,a)&&(!i||a.date>last[i-1].date&&a.max===last[i-1].max&&a.kg===last[i-1].kg&&
    compareTest(last[i-1],a,s.c,false)===0))
}
function classic2BaselineCue(s,t,fresh){
 if(t.name==='Wall HSPU partials'){
  const ref=(fresh||prescribedTest(s,16,t))?.depth??s.c.block
  const last=historyFor(s,t,1,17).findLast(({a,n,v})=>a.snapshot?.model?.kind==='depth'&&
   v==='Progress'&&!a.snapshot.modification&&!evidenceIssue(s,t,a,n))?.a.snapshot
  // A single deeper trial does not establish a new working height.
  const depth=last&&(classic2Pending(last)?-last.progression.base:-last.model.next)
  if(fresh?.max>=8||ref-depth>=2)return ' When recovered, consider re-baselining wall depth at a target you can control.'
 }
 if(boxDay(t)==='strength'&&fresh?.max>=10&&+boxVest(s.c,t,fresh)===0)
  return ' Consider re-baselining deep box work with a harder setup before the next cycle.'
 return ''
}
function classic2Decision(s,t,start,fresh,mode){
 const r=adaptiveDecision(s,t,start,fresh,mode)
 if(adaptiveSkillType(t.name)||!['Advance','Repeat'].includes(r.action))return r
 const verified=fresh&&!fresh.skip&&!fresh.carried&&fresh.confirmed!==false
 const result=classic2ReviewResult(s,t,start,verified?fresh:null,r)
 if(start===17)result.reason+=classic2BaselineCue(s,t,verified?fresh:null)
 return result
}
function classic2ReviewResult(s,t,start,fresh,r){
 if(fresh&&start<17&&(t.weighted||boxDay(t))){
  const before=prescribedTest(s,start-1,t)
  const previous=historyFor(s,t,start-4,start).filter(({a})=>!a.easy&&a.snapshot?.adaptiveRole!=='practice')
  const last=previous.findLast(({a})=>{
   const z=a.snapshot,load=t.weighted?fresh.kg:fresh.vest
   if(z.loadKg!==load&&fresh.max>=before.max)return false
   const capacity=benchmarkCapacity(fresh)+(load-z.loadKg)/(z.model?.rate||2.5)
   return targetAt(z,0)+2>capacity+1e-8
  })
  if(last||isWeightedPull({n:t.name})&&fresh.max<4){
   const doseTest={...fresh}
   if(r.doseTest?.nextTestKg!=null)doseTest.nextTestKg=r.doseTest.nextTestKg
   return {...r,action:'Repeat',reason:'The fresh test leaves too little reserve. Rebuild at a manageable dose.',doseTest,reviewHold:true}
  }
 }
 if(t.name==='Wall HSPU partials'&&fresh){
  const last=historyFor(s,t,start-4,start).findLast(({a})=>!a.easy&&a.snapshot?.model?.kind==='depth')
  const z=last?.a.snapshot
  if(z&&benchmarkCapacity(fresh)<targetAt(z,0)+1+Math.max(0,z.model.next+fresh.depth)/z.model.rate)
   return {...r,action:'Repeat',reason:'The fresh wall test does not support these reps with reserve. Rebuild with singles.',doseTest:{...fresh},reviewHold:true}
 }
 if(r.action==='Advance'||!fresh){
  const observed=fresh?{...s,tests:{...s.tests,[start]:{[t.key]:fresh}}}:s
  const signal=classic2Reliability(observed,t,start,fresh)
  if(signal.conflict){
   const note=' Keep the '+signal.bias+' RIR discount and hold new trials until a matching retest.'
   if(r.action==='Repeat')return {...r,reason:r.reason+note}
   return {...r,action:'Repeat',reason:'Tests fell below first-set estimates.'+note,
    doseTest:{...(fresh||prescribedTest(s,start-1,t))},reviewHold:true}
  }
 }
 if(r.action==='Advance'){
  if(classic2Plateau(s,t,start,fresh)){
   r.action='Repeat'
   r.reason='Plateau · Three comparable tests were unchanged despite clean training. Repeat the workload and review fatigue and recovery.'
  }else if(!isWeightedPull({n:t.name})||!(fresh?.max>8))r.reason='Continue from recovered work. Check the first set at each new difficulty.'
 }
 return r
}
function classic2Carry(s,tests){
 const carry=adaptiveCycleCarry(s,tests,classic2Slots(s,14))
 carry.reliability={}
 for(const t of movements(s,16)){
  const signal=classic2Reliability(s,t,17,tests[t.key])
  if(signal.conflict||signal.checks)carry.reliability[t.key]=signal
 }
 return carry
}
function classic2CarrySlot(s,carry,x,t,proven,fresh,end){
 const snap=proven.a.snapshot,date=adaptiveCarryDate(s,t,proven,fresh,end)
 if(!date||fresh?.skip||fresh&&fresh.max<prescribedTest(s,16,t)?.max-1)return
 const slot={n:x.n,key:t.key,date,s:snap.s,r:snap.r,reference:snap.reference}
 for(const k of ['progression','valuesBySet','setupsBySet','setNotes','skillAttempts'])if(snap[k]!=null)slot[k]=structuredClone(snap[k])
 if(snap.repsBySet)slot.repsBySet=snap.repsBySet.slice()
 if(snap.model)slot.model={...snap.model}
 if(t.weighted)slot.loadKg=snap.loadKg
 if(boxDay(t))Object.assign(slot,{loadKg:snap.loadKg,boxSetup:snap.boxSetup})
 ;(carry.slots??={})[x.track]=slot
}
function classic2Dose(s,w,x,t,base,visits,blocked,changed){
 const state={...s,adaptiveCarry:s.classic2Carry}
 const test=s.tests?.[blockStart(w)]?.[t.key]
 if(!base.week&&test&&test.date===base.date)base={...base,week:blockStart(w)}
 const history=visits.work.filter(r=>!r.a.easy&&!r.a.snapshot.modification&&!r.a.resumed)
 const prior=state.adaptiveCarry?.slots?.[x.track]
 if(!history.length&&prior?.key===t.key&&prior.n===x.n&&adaptiveCarryCurrent(state,w,prior.date)&&
    compatibleSetup(x.n,prior.reference,base.setupValues,true)&&(!boxDay(t)||prior.boxSetup===(s.boxSetup||'')&&classic2VestAllowed(s,prior.loadKg))&&
    (!t.weighted||prior.reference?.bw===bodyAt(s,w))){
  history.push({a:{snapshot:prior},w:0,good:false})
 }
 const last=history.at(-1),report=visits.feedback.at(-1)
 blocked=!!(blocked||report&&!report.good||s.imported?.[x.id]||s.checks?.[x.id]||
  (s.interventions||[]).some(r=>actionMatches(x,r,w,+x.track.split('-')[0])))
 const reliability=classic2Reliability(s,t,w)
 x.rirBias=reliability.bias;x.rirConflict=reliability.conflict;x.rirConfidence=reliability.rirConfidence
 changed=changed||x.rirConflict||w>=13
 x.rir=2
 if(x.adaptiveRole==='practice'){
  x.s=2;x.r=2;x.rir=3;x.loadKg=0;x.grip=safeGrip(base.grip)
  x.note='Bodyweight · '+x.grip
  x.basis='Easy practice. Keep the strength and volume days fresh.'
 }else if(t.weighted){
  adaptiveWeighted(state,w,t,base,x,{...visits,work:history},false,blocked,changed)
 }else if(t.name==='Wall HSPU partials')classic2Wall(state,w,x,t,base,history,blocked,changed)
 else if(boxDay(t))classic2Box(state,w,x,t,base,history,blocked,changed)
 else classic2Skill(s,w,x,t,base,history,blocked||x.rirConflict,changed)
 if(!x.calibration&&!x.adaptiveSkill&&!t.seconds&&!x.light&&x.s>1&&+x.rir>0&&x.adaptiveRole!=='practice'){
  x.calibration={kind:'reps',confidence:'Low',allowUp:!changed&&!blocked&&!x.rirConflict&&w<13&&!!last?.good&&+x.rir>=2,bias:x.rirBias}
 }
}
function classic2Light(s,w,x,deload,taper){
 classic2ClearStage(x);delete x.repsBySet
 if(x.skillAttempts){
  x.skillAttempts=taper?4:3
  x.note=x.skillAttempts+' easy attempts · Keep entries and exits controlled'
 }
 else{
  x.s=Math.min(2,Math.ceil(x.s/2))
  const n=Math.max(1,Math.ceil(parseInt(x.r)/2))
  x.r=String(x.r).endsWith('s')?n+'s':n
 }
 if(x.model?.kind==='depth'){
  const depth=Math.min(60,-x.model.next+2)
  x.model.next=-depth;x.model.partial=depth>=0
  x.handHeight=depth<0?s.c.handHeight:0
  x.note=wallGuide(s,depth)
 }else if(x.loadKg!=null){
  const step=+s.c.increment||2.5
  const kg=x.n==='Box HSPU'?0:+Math.max(0,Math.floor(((bodyAt(s,w)+x.loadKg)*.9-bodyAt(s,w))/step)*step).toFixed(2)
  const label=kg?'+'+kg+' kg':'Bodyweight'
  if(x.n==='Box HSPU')x.note=x.note.split(' · ')[0]+' · Bodyweight · 1 s pause'
  else x.note=label+' · '+x.note.replace(/^(?:\+[\d.]+ kg|Bodyweight) · /,'')
  x.loadKg=kg
  if(x.model)x.model.next=kg
 }
 if(x.rir!=='–')x.rir=Math.min(3,+x.rir+1)
 x.basis=taper?'Taper · Keep the work easy.':'Easy practice · Stop before a grind.'
 x.light=true;x.modification=deload?'deload':'recovery'
}
// A calibration changes only the remaining rows. It cannot retroactively
// repair a missed first set, or turn a second missed target into a success.
function classic2Adjusted(a){
 const z=a.snapshot,c=a.calibration,rows=a.sets
 if(a.stopReason||a.form!=='yes'||a.slow!=='no'||a.setupChanged||rows?.length!==z.s||!c?.first||!Array.isArray(c.targets)||!c.targets.length)return false
 return rows.every((r,i)=>{
  const change=c.targets.find(t=>t.number===i+1)
  let ref=classic2SetRef(z,i)
  if(change&&c.field==='value'&&z.model?.kind==='depth'&&z.model.partial)
   ref={...ref,direction:change.value?'Raised target':'Floor'}
  return r.number===i+1&&r.reps>=(change?.reps??targetAt(z,i))&&
   +r.value===+(change?.value??z.valuesBySet?.[i]??c.first.value)&&compatibleSetup(z.n,ref,r.setup)
 })
}
function classic2Observation(a){
 if(!classic2Adjusted(a))return a
 const first=a.sets[0]
 return {...a,sets:[first],actual:String(first.reps),modelValue:first.value,snapshot:{...a.snapshot,s:1,valuesBySet:undefined}}
}
function classic2Learn(s,w,x,t,base){
 const spec=modelSpec(s,t,base)
 if(!spec)return
 const fit=fitModel(s,spec,w*10+Number(x.track.split('-')[0]))
 const bw=bodyAt(s,w),weighted=t.weighted
 const recent=fit.clean.filter(p=>!p.cycle&&!p.benchmark&&p.track===x.track&&w-p.w<=4&&p.w>=(base.week||1))
  .map(p=>({...p,capacity:Math.max(parseInt(s.logs[p.id]?.actual)||0,p.capacity-x.rirBias)}))
 // The measured deep-box max is direct evidence at that exact weight.
 // Keep submaximal practice from erasing it. At a different weight,
 // check the rolling estimate itself before assigning the trial.
 const deep=boxDay(t)==='strength'
 const capacity=at=>{
  const estimate=rollingCapacity(base,spec.base,at,weighted?bw-(base.bw||bw):0,fit.learned,recent,w,weighted,bw)
  return deep&&at===spec.base?Math.max(estimate,benchmarkCapacity(base)):estimate
 }
 const limit=Math.min(policyLimit(s,spec),fit.settings.limit??Infinity)
 const min=spec.kind==='box'?+s.c.vestMin||spec.step:spec.step
 return {spec,bw,rate:fit.learned,confidence:fit.confidence,capacity,recent,limit,min}
}
// The hardware step is a rounding constraint. Choose the largest supported
// change inside the confidence cap, never rounding up into the RIR buffer.
function classic2Predict(model,origin,target,allowed=()=>true){
 if(!model)return origin
 const {spec,confidence,capacity,rate,limit}=model
 const step=spec.step
 if(!(Number.isFinite(step)&&step>=.25&&Number.isFinite(rate)&&rate>0))return origin
 const cap=spec.kind==='depth'?(confidence==='High'?2:1):confidence==='High'?5:confidence==='Medium'?3:spec.kind==='box'?Math.max(1,origin===0?model.min:step):Math.min(step,5)
 const available=Math.min(cap,2*rate,limit-origin,(capacity(origin)-target)*rate)
 const first=spec.kind==='box'&&origin===0?model.min:step
 for(let n=Math.floor((available-first+1e-8)/step);n>=0;n--){
  const next=+(origin+first+n*step).toFixed(2)
  if(allowed(next)&&capacity(next)+1e-8>=target)return next
 }
 return origin
}
function classic2Model(x,fit,next,trial,allowUp){
 if(!fit||x.light)return
 const {spec,bw,rate,confidence,capacity,limit}=fit
 const predicted=+capacity(next).toFixed(1)
 x.model={...spec,rate,confidence,bw,next,predicted,applied:true,bias:x.rirBias,rirConfidence:x.rirConfidence}
 if(spec.kind==='depth')x.model.partial=next<=0
 x.calibration={kind:spec.kind,rate,step:spec.step,confidence,trial,predicted,allowUp:!!allowUp&&!trial&&!x.progression&&!x.rirConflict,bias:x.rirBias,limit}
 if(x.progression){
  const p=x.progression
  if(x.valuesBySet){
   if(spec.kind==='depth')x.note=x.handHeight?'Hands raised '+x.handHeight+' cm':'Hands on floor'
   else if(spec.kind==='box')x.note=x.note.split(' · ')[0]+' · 1 s pause'
   else x.note=x.note.replace(/^\+[\d.]+ kg · /,'')
  }
  x.basis=p.state+' · '+p.top+' of '+x.s+' sets at the new '+(spec.kind==='depth'?'depth':'load')+'. Check first-set reserve.'
 }
 if(x.rirConflict)x.basis='Retest below estimates · Reserve discounted by '+x.rirBias+'. Hold new trials until confirmed.'
}
function classic2Weighted(s,w,t,base,x,history,earned,blocked){
 if(x.light)return
 const fit=classic2Learn(s,w,x,t,base),volume=x.adaptiveRole==='volume'
 const origin=x.loadKg,low=volume?6:3
 const permitted=v=>isWeightedPull(x)?pullAllowed(s,w,v):dipAllowed(s,w,v)
 const next=earned?classic2Predict(fit,origin,low+2,permitted):origin
 const last=history.at(-1)
 if(!x.weightedRecovery&&!x.restoredLoad&&!base.carried&&fit&&
    (!last||last.w<(base.week||1)&&(base.kg===origin||base.max<prescribedTest(s,base.week-1,t)?.max))&&
    (last||!s.adaptiveCarry?.weighted?.[x.track])){
  // The retest has priority over older work. Keep the weight when it can
  // support the bottom of the range, otherwise use an easier load.
  const available=fit.capacity(origin)
  if(available+1e-8<targetAt(x,0)+2){
   const step=fit.spec.step
   const adjusted=Math.max(0,+(origin-Math.max(0,Math.ceil((low+2-available)*fit.rate/step-1e-8))*step).toFixed(2))
   x.note=x.note.replace('+'+origin+' kg','+'+adjusted+' kg')
   x.loadKg=adjusted
   const cap=Math.max(1,Math.floor(fit.capacity(adjusted)-2+1e-8))
   adaptiveReps(x,Array.from({length:3},(_,j)=>Math.min(cap,targetAt(x,j))))
   x.basis='Match the fresh test. Build back with two reps in reserve.'
   classic2Model(x,fit,adjusted,false,false)
   return
  }
 }
 const ramp=!x.weightedRecovery&&!x.restoredLoad&&classic2Ramp(x,fit,history,origin,next,3,blocked||x.rirConflict)
 if(ramp){
  const costly=ramp.top===1&&(ramp.candidate-ramp.base)>fit.rate+1e-8
  adaptiveReps(x,[0,1,2].map(i=>i<ramp.top?low:volume?8:costly?3:4))
  x.loadKg=ramp.candidate
  x.note=x.note.replace('+'+origin+' kg','+'+x.loadKg+' kg')
 }else if(last?.a.snapshot.progression?.state==='Explore'&&!last.good&&!x.weightedRecovery){
  x.basis='The trial was not confirmed. Repeat the last proven load.'
 }else if(earned)x.basis='Hold the load until reserve and equipment allow a higher target.'
 classic2Model(x,fit,x.loadKg,!!ramp?.newTrial,earned&&!blocked)
}
// A failed Explore returns to proven work. Keep an interrupted Establish
// split or an all-set microload unless the safety rules require a backoff.
function classic2Previous(history){
 const last=history.at(-1),snap=last?.a.snapshot
 if(last?.w&&!last.good&&(snap.calibration?.trial||classic2Pending(snap))){
  // An accepted weight reduction on an all-set trial leaves only the
  // first set at that load. An effort Hold at the full load can repeat.
  if(snap.progression?.state==='Consolidate'&&!classic2Backoff(last)&&
     last.a.complete==='yes'&&!easierSetIssue(last.a))return snap
  return classic2Resume(history)??history.slice(0,-1).findLast(r=>!classic2Pending(r.a.snapshot)&&(!r.a.snapshot.calibration?.trial||r.good))?.a.snapshot
 }
 return snap
}
function classic2Wall(s,w,x,t,base,history,blocked,changed){
 const ref=base.depth??s.c.block,fit=classic2Learn(s,w,x,t,base)
 const carry=s.adaptiveCarry?.wall
 const prior=classic2Previous(history),last=history.at(-1)
 let depth=prior?.model?.kind==='depth'?-(classic2Pending(prior)?prior.progression.base:prior.model.next):ref
 if(!prior&&carry?.reference===ref&&adaptiveCarryCurrent(s,w,carry.date))depth=carry.depth
 const backoff=adaptiveWallBackoff(history,ref)
 if(backoff!=null){depth=backoff;x.wallBackoff=true}
 const baseline=benchmarkCapacity(base)
 const fresh=last?.w<(base.week||1)&&!base.carried
 if(fresh&&depth<ref&&baseline+(depth-ref)/fit.rate<2){
  depth=Math.min(ref,Math.ceil(ref-Math.max(0,baseline-2)*fit.rate))
 }
 if(baseline<2)depth=Math.min(60,Math.max(depth,ref+1))
 const advance=!blocked&&last?.good&&backoff==null
 const earned=advance&&!changed&&adaptivePair(history,z=>!z.valuesBySet&&z.model?.next===-depth&&z.s===4&&z.r>=2)
 const next=earned?classic2Predict(fit,-depth,2):-depth
 const pending=classic2Pending(prior)
 const unsafe=pending&&fresh&&baseline+(-ref-prior.progression.candidate)/fit.rate<2-1e-8
 const ramp=!unsafe&&backoff==null&&classic2Ramp(x,fit,history,-depth,next,4,blocked||x.rirConflict)
 if(ramp){
  depth=-ramp.candidate
  adaptiveReps(x,[[1,2,2,1],[1,1,2,2],[1,1,1,2],[1,1,1,1]][ramp.top-1])
 }else{
  const ladder=[[1,1,1],[1,1,1,1],[1,1,1,1,1],[2,1,1,1],[2,2,1,1],[2,2,2,1],[2,2,2,2],
   [3,2,2,2],[3,3,2,2],[3,3,3,2],[3,3,3,3]]
  const capacity=baseline+(depth-ref)/fit.rate
  const index=!pending&&prior?.model?.next===-depth?ladder.findIndex(values=>values.length===prior.s&&values.every((v,i)=>v===targetAt(prior,i))):-1
  const newHeight=depth<ref
  // One RIR completes a single. Unlocking doubles needs two recovered
  // visits with 2+ RIR on both ends and no lower rating in between.
  const confirmed=adaptivePair(history,(z,a)=>!z.valuesBySet&&z.model?.next===-depth&&z.r===1&&
   (!newHeight||z.s===4)&&parseInt(a.firstRir)-x.rirBias>=2&&(!newHeight&&!specified(a.lastRir)||parseInt(a.lastRir)>=2)&&
   !a.sets.some(r=>specified(r.rir)&&parseInt(r.rir)<2))
  const doubles=depth===ref&&baseline>=3||!x.rirConflict&&(confirmed||index>=3&&(!fresh||capacity>=3))
  const start=depth===ref&&baseline>=4?3:0
  let position=backoff!=null?0:index<0?start:index+Number(advance)
  if(doubles&&index>=1&&advance)position=Math.max(3,position)
  const cap=doubles?(capacity>=4?10:6):newHeight?1:2
  adaptiveReps(x,ladder[Math.min(position,cap)])
  x.basis=doubles?'Build one clean rep at a time. Keep the benchmark height fixed.':
   newHeight?'Confirm four singles twice with two reps in reserve before doubles.':'Build to five clean singles. Confirm three-rep capacity before doubles.'
 }
 const confirm=depth<ref&&x.s===4&&x.r===1&&!x.valuesBySet&&!x.repsBySet
 x.rir=1
 x.rest=4;x.handHeight=depth<0?s.c.handHeight:0
 x.note=wallGuide(s,depth)
 if(baseline<2)x.basis='Use an easier height. Stop if a clean single would be maximal.'
 classic2Model(x,fit,-depth,!!ramp?.newTrial,false)
 if(confirm&&!x.rirConflict)x.basis='Consolidate · Confirm four singles twice with at least two reps in reserve before doubles.'
}
function classic2Box(s,w,x,t,base,history,blocked,changed){
 const deep=boxDay(t)==='strength',low=deep?3:5
 const fit=classic2Learn(s,w,x,t,base)
 const prior=classic2Previous(history),last=history.at(-1)
 const split=classic2Pending(prior)&&prior.progression
 const incompatible=split&&(!classic2VestAllowed(s,split.candidate)||!classic2VestChange(s,split.candidate,split.base)||s.c.fixedVest)
 const previous=s.c.fixedVest?fit.spec.base:incompatible?(classic2VestAllowed(s,split.base)?split.base:fit.spec.base):prior?.loadKg??fit.spec.base
 const capacity=benchmarkCapacity(base)
 const weak=previous>fit.spec.base&&last?.w<(base.week||1)&&!base.carried&&
  capacity+(fit.spec.base-previous)/fit.rate<low+1-1e-8
 const origin=weak?fit.spec.base:previous
 const advance=!weak&&!incompatible&&!blocked&&last?.good
 const decline=!deep&&[...adaptiveDeclines(s,Math.max(1,w-3),w)].some(n=>recoveryGroup(n)==='push')
 const earned=advance&&!changed&&!decline&&!s.c.fixedVest&&(deep||fit.capacity(origin)>=13-1e-8)&&
  adaptivePair(history,z=>!z.valuesBySet&&z.loadKg===origin&&z.s===3&&
   [0,1,2].every(j=>targetAt(z,j)>=(deep?low:10)))
 let next=earned?classic2Predict(fit,origin,deep?low+2:8,v=>classic2VestAllowed(s,v)):origin
 // Don't prescribe stripping individual plates. Wait for a small enough
 // cost for all sets or a split the athlete can actually perform.
 while(next>origin&&!classic2Micro(fit,origin,next)&&!classic2VestChange(s,next,origin)){
  const smaller=+(next-fit.spec.step).toFixed(2)
  next=smaller>origin&&classic2VestAllowed(s,smaller)?smaller:origin
 }
 const ramp=!weak&&!incompatible&&classic2Ramp(x,fit,history,origin,next,3,blocked||x.rirConflict)
 const kg=ramp?ramp.candidate:origin
 const capped=s.c.fixedVest||!classic2VestAllowed(s,kg?+(kg+fit.spec.step).toFixed(2):fit.min)
 const high=deep?(capped?8:5):10
 const start=Math.max(1,Math.min(low,capacity-2))
 // The deep slot uses one estimate for trials, rep ceilings and reserve.
 // Shallow reps at the original weight still use the tested volume cap.
 const available=weak||x.rirConflict||!deep&&kg===fit.spec.base?
  capacity+(fit.spec.base-kg)/fit.rate:fit.capacity(kg)
 const headroom=Math.floor(available+1e-8)
 const reserveRoom=!deep&&!x.rirConflict&&advance&&adaptivePair(history,(z,a)=>
  z.loadKg===kg&&targetAt(z,0)>=headroom-2&&parseInt(a.firstRir)-x.rirBias>=3)
 // A recovered ninth rep at the same weight remains earned until a
 // fresh test changes the available reserve.
 const keep=!deep&&prior&&!x.rirConflict&&last.w>=(base.week||1)&&prior.loadKg===kg?targetAt(prior,0):1
 const ceiling=Math.min(high,Math.max(1,keep,headroom-2+Number(!!reserveRoom)))
 if(ramp){
  const hard=Math.max(1,Math.min(deep?high:8,headroom-2))
  // A fresh test can raise the top set before the old back-offs catch up.
  const backCap=Math.min(high,Math.max(low,Math.floor(fit.capacity(ramp.base)-2+1e-8)))
  const back=i=>Math.min(backCap,Math.max(low,hard,targetAt(prior,i)))
  adaptiveReps(x,[0,1,2].map(i=>i<ramp.top?hard:back(i)))
 }else{
  // A vest switch cancels the split. Keep the recovered work at the
  // fallback load, subject to the same fresh-test ceiling as other visits.
  const full=incompatible?history.findLast(({a,good})=>good&&a.snapshot.loadKg===origin&&
   !classic2Pending(a.snapshot))?.a.snapshot:prior
  let total=full&&!weak?adaptiveUnits(full):start*(deep?2:3)
  if(advance&&!decline){
   if(deep&&prior.s===2&&start===3)total=8
   else if(!deep||total<9||headroom>=6&&adaptivePair(history,z=>z.loadKg===kg&&z.s===3&&targetAt(z,2)>=3))total++
  }
  const count=deep&&total<=start*2?2:3
  total=Math.min(ceiling*count,Math.max(count,total))
  adaptiveReps(x,Array.from({length:count},(_,i)=>Math.floor(total/count)+Number(i<total%count)))
  x.basis=deep?(capped?'Build three paused sets up to eight reps at the available load.':'Build three paused sets. Add wearable load when reserve allows.'):
   'Volume · Add one total rep up to 3 × 10 with two in reserve. Maintain during pressing declines.'
  if(!deep&&total===ceiling*count)x.basis=ceiling===high?
   'Confirm 3 × 10 twice with three in reserve before adding load. Prioritize the wall and deeper box.':
   'Volume · Hold '+count+' × '+ceiling+' to leave two in reserve. Confirm extra capacity on two first sets or at retest.'
 }
 x.rir=headroom<=2||deep&&headroom<=targetAt(x,0)+1?1:2
 x.rest=deep?4:3
 x.loadKg=kg;x.boxDepth=parseFloat(t.setup);x.boxSetup=s.boxSetup||''
 x.note=boxNote(t,kg)+' · 1 s pause'
 classic2Model(x,fit,kg,!!ramp?.newTrial,earned&&!changed)
 if(weak)x.basis='The new test no longer supports the vest load. Rebuild at the tested setup.'
 if(capacity<=1)holdExercise(x,'Use an easier setup and retest before resuming box work.')
}
