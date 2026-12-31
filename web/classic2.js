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
 if(!adaptiveSpecialization(s.c))classic2IsolationTargets(days,w)
 return days
}
// Spread the priority volume over the actual number of slots. Use the same
// recovered ramp for two, three and four days without adding exercises.
function classic2IsolationTargets(days,w){
 const rows=days.flatMap(d=>d.list).filter(x=>x.adaptiveRole==='isolation')
 for(const slot of new Set(rows.map(x=>x.slot))){
  const group=rows.filter(x=>x.slot===slot),count=group.length
  const limit=slot==='rearDelts'?5:slot==='delts'?10:7
  const total=Math.min(limit,2*count+Math.min(3,w-1)*(slot==='delts'?2:1))
  for(const [index,x] of group.entries())x.s=Math.floor(total/count)+Number(index>=count-total%count)
 }
}
function classic2Plan(s,w,forecast=false){
 const days=classic2Slots(s,w)
 if(!s.tests||!s.logs)return days
 prescribeAdaptiveSlots(s,w,forecast,days,movements(s,w))
 applyActions(s,w,days)
 for(const [i,d] of days.entries()){
  d.tips=[classic2Recovery(s,w)?'Use easier setups. Retest only when fresh.':w===15?'Taper · Keep familiar exercises and leave extra reserve.':'Log first-set reserve to check the prediction. Keep range and technique consistent.']
  if(d.list.some(x=>x.finalRir))d.tips.push(isolationCue)
  d.time=sessionMinutes(d.list)
  if(s.timeBudgets)applyTimeBudget(s,w,i,d)
 }
 return days
}
function classic2Decision(s,t,start,fresh,mode){
 const r=adaptiveDecision(s,t,start,fresh,mode)
 if(adaptiveSkillType(t.name)||!['Advance','Repeat'].includes(r.action))return r
 const verified=fresh&&!fresh.skip&&!fresh.carried&&fresh.confirmed!==false
 if(verified&&start<17&&(t.weighted||boxDay(t))){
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
 if(t.name==='Wall HSPU partials'&&verified){
  const last=historyFor(s,t,start-4,start).findLast(({a})=>!a.easy&&a.snapshot?.model?.kind==='depth')
  const z=last?.a.snapshot
  if(z&&benchmarkCapacity(fresh)<targetAt(z,0)+1+Math.max(0,z.model.next+fresh.depth)/z.model.rate)
   return {...r,action:'Repeat',reason:'The fresh wall test does not support these reps with reserve. Rebuild with singles.',doseTest:{...fresh},reviewHold:true}
 }
 if(r.action==='Advance'&&(!isWeightedPull({n:t.name})||!(fresh?.max>8)))r.reason='Continue from recovered work. Check the first set at each new difficulty.'
 return r
}
function classic2Carry(s,tests){
 return adaptiveCycleCarry(s,tests,classic2Slots(s,14))
}
function classic2CarrySlot(s,carry,x,t,proven,fresh,end){
 const snap=proven.a.snapshot,date=adaptiveCarryDate(s,t,proven,fresh,end)
 if(!date||fresh?.skip||fresh&&fresh.max<prescribedTest(s,16,t)?.max-1)return
 const slot={n:x.n,key:t.key,date,s:snap.s,r:snap.r,reference:snap.reference}
 if(snap.skillAttempts)slot.skillAttempts=snap.skillAttempts
 if(snap.repsBySet)slot.repsBySet=snap.repsBySet.slice()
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
    compatibleSetup(x.n,prior.reference,base.setupValues,true)&&(!boxDay(t)||prior.boxSetup===(s.boxSetup||'')&&vestAllowed(s,prior.loadKg))){
  history.push({a:{snapshot:prior},w:0,good:false})
 }
 const last=history.at(-1),report=visits.feedback.at(-1)
 blocked=!!(blocked||report&&!report.good||s.imported?.[x.id]||s.checks?.[x.id]||
  (s.interventions||[]).some(r=>actionMatches(x,r,w,+x.track.split('-')[0])))
 x.rir=2
 if(x.adaptiveRole==='practice'){
  x.s=2;x.r=2;x.rir=3;x.loadKg=0;x.grip=safeGrip(base.grip)
  x.note='Bodyweight · '+x.grip
  x.basis='Easy practice. Keep the strength and volume days fresh.'
 }else if(t.weighted){
  adaptiveWeighted(state,w,t,base,x,{...visits,work:history},false,blocked,changed)
 }else if(t.name==='Wall HSPU partials')classic2Wall(state,w,x,t,base,history,blocked,changed)
 else if(boxDay(t))classic2Box(state,w,x,t,base,history,blocked,changed)
 else classic2Skill(s,w,x,t,base,history,blocked)
 if(!x.calibration&&!x.adaptiveSkill&&!t.seconds&&!x.light&&x.s>1&&+x.rir>0&&x.adaptiveRole!=='practice'){
  x.calibration={kind:'reps',confidence:'Low',allowUp:!changed&&!blocked&&!!last?.good&&+x.rir>=2}
 }
}
function classic2Light(s,w,x,deload,taper){
 delete x.calibration;delete x.repsBySet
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
  x.note=x.note.replace('+'+x.loadKg+' kg',kg?'+'+kg+' kg':'Bodyweight')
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
  return r.number===i+1&&r.reps>=(change?.reps??targetAt(z,i))&&
   +r.value===+(change?.value??c.first.value)&&compatibleSetup(z.n,z.reference,r.setup)
 })
}
function classic2Observation(a){
 if(!classic2Adjusted(a))return a
 const first=a.sets[0]
 return {...a,sets:[first],actual:String(first.reps),modelValue:first.value,snapshot:{...a.snapshot,s:1}}
}
function classic2Learn(s,w,x,t,base){
 const spec=modelSpec(s,t,base)
 if(!spec)return
 const fit=fitModel(s,spec,w*10+Number(x.track.split('-')[0]))
 const bw=bodyAt(s,w),weighted=t.weighted
 const recent=fit.clean.filter(p=>!p.cycle&&!p.benchmark&&p.track===x.track&&w-p.w<=4&&p.w>=(base.week||1))
 const capacity=at=>rollingCapacity(base,spec.base,at,weighted?bw-(base.bw||bw):0,fit.learned,recent,w,weighted,bw)
 const limit=Math.min(policyLimit(s,spec),fit.settings.limit??Infinity)
 return {spec,bw,rate:fit.learned,confidence:fit.confidence,capacity,recent,limit}
}
// The hardware step is a rounding constraint. Choose the largest supported
// change inside the confidence cap, never rounding up into the RIR buffer.
function classic2Predict(model,origin,target,allowed=()=>true){
 if(!model)return origin
 const {spec,confidence,capacity,rate,limit}=model
 const step=spec.step
 if(!(Number.isFinite(step)&&step>=.25&&Number.isFinite(rate)&&rate>0))return origin
 const cap=spec.kind==='depth'?(confidence==='High'?2:1):confidence==='High'?5:confidence==='Medium'?3:Math.min(step,spec.kind==='box'?1:5)
 const available=Math.min(cap,limit-origin,(capacity(origin)-target)*rate)
 for(let n=Math.floor((available+1e-8)/step);n>0;n--){
  const next=+(origin+n*step).toFixed(2)
  if(allowed(next))return next
 }
 return origin
}
function classic2Model(x,fit,next,trial,allowUp){
 if(!fit||x.light)return
 const {spec,bw,rate,confidence,capacity,limit}=fit
 const predicted=+capacity(next).toFixed(1)
 x.model={...spec,rate,confidence,bw,next,predicted,applied:true}
 if(spec.kind==='depth')x.model.partial=next<=0
 x.calibration={kind:spec.kind,rate,step:spec.step,confidence,trial,predicted,allowUp:!!allowUp&&!trial,limit}
 if(trial)x.basis='Two recovered top sessions · Try the new '+(spec.kind==='depth'?'depth':'load')+'. Check reserve after set one.'
}
function classic2Weighted(s,w,t,base,x,history,earned,blocked){
 if(x.light)return
 const fit=classic2Learn(s,w,x,t,base),volume=x.adaptiveRole==='volume'
 const origin=x.loadKg,low=volume?6:3
 const permitted=v=>isWeightedPull(x)?pullAllowed(s,w,v):dipAllowed(s,w,v)
 const next=earned?classic2Predict(fit,origin,low+2,permitted):origin
 const trial=next>origin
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
 if(trial){
  x.s=3;x.r=low;delete x.repsBySet
  x.note=x.note.replace('+'+origin+' kg','+'+next+' kg')
  x.loadKg=next
 }else if(last?.a.snapshot.calibration?.trial&&!last.good&&!x.weightedRecovery){
  x.basis='The trial was not confirmed. Repeat the last proven load.'
 }else if(earned)x.basis='Hold the load until reserve and equipment allow a higher target.'
 classic2Model(x,fit,next,trial,earned&&!blocked)
}
// A new difficulty starts as a trial. A failed trial cannot make its own
// target the baseline for a second visit.
function classic2Previous(history){
 const last=history.at(-1),snap=last?.a.snapshot
 if(snap?.calibration?.trial&&!last.good)return history.at(-2)?.a.snapshot
 return snap
}
function classic2Wall(s,w,x,t,base,history,blocked,changed){
 const ref=base.depth??s.c.block,fit=classic2Learn(s,w,x,t,base)
 const carry=s.adaptiveCarry?.wall
 const prior=classic2Previous(history),last=history.at(-1)
 let depth=prior?.model?.kind==='depth'?-prior.model.next:ref
 if(!prior&&carry?.reference===ref&&adaptiveCarryCurrent(s,w,carry.date))depth=carry.depth
 const backoff=adaptiveWallBackoff(history,ref)
 if(backoff!=null){depth=backoff;x.wallBackoff=true}
 const baseline=benchmarkCapacity(base)
 if(last?.w<(base.week||1)&&!base.carried&&depth<ref&&baseline+(depth-ref)/fit.rate<2){
  depth=Math.min(ref,Math.ceil(ref-Math.max(0,baseline-2)*fit.rate))
 }
 if(baseline<2)depth=Math.min(60,Math.max(depth,ref+1))
 const advance=!blocked&&last?.good&&backoff==null
 const earned=advance&&!changed&&adaptivePair(history,z=>z.model?.next===-depth&&z.s===4&&z.r===2&&!z.repsBySet)
 const next=earned?classic2Predict(fit,-depth,2):-depth
 const trial=next>-depth
 if(trial)depth=-next
 const measured=fit.recent.filter(p=>p.value===-depth).slice(-2)
 // A double needs either a matching test or two measured first sets with
 // room for three. Never infer that extra rep from a planned RIR.
 const capacity=baseline+(-ref+depth)/fit.rate
 const doubles=capacity>=3||measured.length===2&&measured.every(p=>p.capacity>=3)
 const ladder=[[1,1,1],[1,1,1,1],[1,1,1,1,1],[2,1,1,1],[2,2,1,1],[2,2,2,1],[2,2,2,2]]
 const index=prior?.model?.next===-depth?ladder.findIndex(values=>values.length===prior.s&&values.every((v,i)=>v===targetAt(prior,i))):-1
 const start=capacity>=4?3:0
 const position=trial||backoff!=null?0:index<0?start:index+Number(advance)
 adaptiveReps(x,ladder[Math.min(position,doubles?6:2)])
 x.rir=1;x.rest=4;x.handHeight=depth<0?s.c.handHeight:0
 x.note=wallGuide(s,depth)
 x.basis=doubles?'Build to 4 × 2 twice with one rep in reserve. Keep the benchmark height fixed.':
  'Build to five clean singles. Confirm three-rep capacity before doubles.'
 if(baseline<2)x.basis='Use an easier height. Stop if a clean single would be maximal.'
 classic2Model(x,fit,-depth,trial,false)
}
function classic2Box(s,w,x,t,base,history,blocked,changed){
 const deep=boxDay(t)==='strength',low=deep?3:5,high=deep?5:8
 const fit=classic2Learn(s,w,x,t,base)
 const prior=classic2Previous(history),last=history.at(-1)
 const origin=s.c.fixedVest?fit.spec.base:prior?.loadKg??fit.spec.base
 const advance=!blocked&&last?.good
 const earned=advance&&!changed&&!s.c.fixedVest&&adaptivePair(history,z=>z.loadKg===origin&&z.s===3&&z.r===high&&!z.repsBySet)
 const next=earned?classic2Predict(fit,origin,low+2,v=>vestAllowed(s,v)):origin
 const trial=next>origin
 const capacity=benchmarkCapacity(base)
 const initial=Math.max(1,Math.min(low,capacity-2))
 const sets=deep?2:3
 const fresh=prior&&prior.loadKg===next&&last.w<(base.week||1)&&!base.carried
 let total=trial?low*3:prior?adaptiveUnits(prior)+Number(advance):initial*sets
 if(fresh&&fit.capacity(next)<targetAt(prior,0)+2)total=Math.min(total,Math.max(1,Math.floor(fit.capacity(next))-2)*prior.s)
 const count=deep&&!trial&&total<=initial*2?2:3
 total=Math.min(high*count,Math.max(count,total))
 adaptiveReps(x,Array.from({length:count},(_,i)=>Math.floor(total/count)+Number(i<total%count)))
 x.rir=capacity<=2&&next===fit.spec.base?1:2;x.rest=deep?4:3
 x.loadKg=next;x.boxDepth=parseFloat(t.setup);x.boxSetup=s.boxSetup||''
 x.note=boxNote(t,next)+' · 1 s pause'
 x.basis='Build to 3 × '+high+' on two recovered visits. Match foot marks and keep the pause.'
 if(deep&&s.c.days===3&&s.c.push==='wall'&&s.c.p===2)x.basis+=' Optional warm-up before box work · 1–2 easy assisted wall singles if fresh.'
 classic2Model(x,fit,next,trial,earned&&!changed)
}
