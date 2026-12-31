// The first wearable weight need not be a multiple of the balanced step.
// Zero is always bodyweight. A fixed vest has no intermediate weights.
function classic2VestAllowed(s,kg){
 if(!Number.isFinite(+kg)||kg<0||!vestAllowed(s,kg))return false
 if(+kg===0||s.c.fixedVest)return true
 const step=+s.c.vestStep||1,min=+s.c.vestMin||step
 const n=(kg-min)/step
 return step>=.25&&min>0&&n>=0&&Math.abs(n-Math.round(n))<1e-6
}
function classic2VestChange(s,from,to){
 if(!classic2VestAllowed(s,to))return false
 if(+from===+to)return true
 if(s.c.vestAdjust===false)return false
 return +to===0||+from===0||!s.c.fixedVest&&Math.abs(from-to)>=(+s.c.vestChange||3)
}
function classic2SetValue(x,j){
 return x.valuesBySet?.[j]??(x.model?.kind==='depth'?Math.abs(x.model.next):x.loadKg??loadOn(x))
}
function classic2SetRef(x,j){
 if(x.valuesBySet&&x.model?.kind==='depth'&&x.model.partial)return {...x.reference,direction:x.valuesBySet[j]?'Raised target':'Floor'}
 return x.setupsBySet?.[j]?{...x.reference,...x.setupsBySet[j]}:x.reference
}
function classic2DoseText(x){
 const rows=[]
 for(let j=0;j<x.s;j++){
  const n=targetAt(x,j),v=classic2SetValue(x,j)
  const suffix=x.setNotes?.[j]||(!x.valuesBySet?'':x.model?.kind==='depth'?
    v+' cm'+(x.model.partial?' target':' deficit'):v?'+'+v+' kg':'BW')
  if(rows.at(-1)?.suffix===suffix)rows.at(-1).reps.push(n)
  else rows.push({suffix,reps:[n]})
 }
 return rows.map(({suffix,reps})=>(reps.every(n=>n===reps[0])?reps.length+' × '+reps[0]:reps.join('/'))+
  (String(x.r).endsWith('s')?'s':'')+(suffix?' at '+suffix:'')).join(' + ')
}
function classic2TrialMiss(a){
 const z=a?.snapshot,p=z?.progression
 if(!z?.classic2||p?.state!=='Explore'||p.top!==1||a.form!=='yes'||a.slow==='yes'||+a.discomfort||
    a.setupChanged||a.joints==='worse'||a.resumed||a.easy||a.split||a.stopReason&&a.stopReason!=='Failed')return false
 const rows=a.sets||[]
 if(!rows.length||rows[0].number!==1)return false
 const first=rows[0]
 if(!(+first.reps<targetAt(z,0)))return false
 if(rows.length!==z.s&&!(a.stopReason==='Failed'&&rows.length===1))return false
 return rows.slice(1).every((r,i)=>r.number===i+2&&r.reps>=targetAt(z,i+1)&&
  (!z.valuesBySet||r.value===z.valuesBySet[i+1])&&compatibleSetup(z.n,classic2SetRef(z,i+1),r.setup))
}
// Validate each measured row against its own *original* target, including
// the actual setup and total mass. Never loosen Classic's single-load checks.
function classic2MeasuredRows(a,strict,mode){
 const x=a.snapshot,first=a.sets[0],depth=x.model?.kind==='depth'
 for(const loads of [a.setLoads,a.stepUpLoads]){
  if(loads&&(!Array.isArray(loads)||loads.length!==a.sets.length||loads.some((kg,i)=>+kg!==+a.sets[i].value)))return 'Check the individual set loads'
 }
 const value=depth?a.modelValue:a.actualLoad
 if(!specified(value)||+first.value!==+value||specified(a.modelValue)&&+a.modelValue!==+first.value)return 'Reconcile the first set with the log'
 if(x.valuesBySet&&+x.valuesBySet[0]!==+(depth?Math.abs(x.model.next):x.loadKg))return 'Check the first prescribed target'
 for(const [i,row] of a.sets.entries()){
  if(row.number!==i+1||i>=x.s)return 'Check the original set order'
  const ref=classic2SetRef(x,i),v=classic2SetValue(x,i)
  if(x.setupsBySet?.[i]&&Object.entries(x.setupsBySet[i]).some(([key,want])=>String(row.setup?.[key]??'').trim()!==String(want).trim()))return 'Match the assigned setup for set '+(i+1)
  // Reaching the floor changes the direction label. Check depth and direction
  // against the individual row below, and compare the other setup fields here.
  const common=depth?{...first.setup,direction:row.setup?.direction}:first.setup
  if(!x.setupsBySet&&!compatibleSetup(x.n,common,row.setup))return 'Setups differ between sets'
  const one={...x,s:1,r:targetAt(x,i),reference:ref}
  delete one.repsBySet;delete one.valuesBySet;delete one.setupsBySet;delete one.setNotes
  if(x.valuesBySet){
   if(!Number.isFinite(v)||v<0)return 'Check the individual set targets'
   if(!depth)one.loadKg=v
   if(x.model)one.model={...x.model,next:depth&&x.model.partial?-v:v}
  }
  const sub={...a,snapshot:one,sets:[{...row,number:1}],actual:String(row.reps),actualLoad:row.value,
   modelValue:x.model?row.value:undefined,setLoads:undefined,stepUpLoads:undefined}
  const issue=measuredSetsIssue(sub,strict,mode)
  if(issue)return 'Set '+(i+1)+' · '+issue
 }
 return ''
}
// Rebuild reserve accuracy from the original observations, never from an
// already-corrected prediction. A same-load test cannot estimate kg/rep.
function classic2Reliability(s,t,w,closing){
 const initial={bias:0,rirConfidence:'Low',checks:0,conflict:false}
 if(t.seconds||adaptiveSkillType(t.name))return initial
 let result=s.classic2Carry?.reliability?.[t.key]||initial
 for(const start of [5,9,17]){
  if(start>w)break
  const test=start===17?closing:s.tests?.[start]?.[t.key]
  if(!test?.date||test.carried||test.skip||test.confirmed===false||test.stopReason||+test.discomfort||
     test.testRir&&+test.testRir!==0||retestIssue(t,prescribedTest(s,start-1,t),test,s,start-1))continue
  const spec=modelSpec(s,t,test)
  const estimates=[]
  for(const {a,n} of historyFor(s,t,start-4,start-1)){
   const z=a.snapshot,row=a.sets?.[0],rir=parseInt(a.firstRir)
   if(!row||!z?.classic2||z.n!==t.name||z.modification||z.light||a.stopReason||a.shortRest||
      !(rir>=0&&rir<=5)||a.workoutDate>=test.date||evidenceIssue(s,t,a,n)||
      !compatibleSetup(t.name,test.setupValues,row.setup,true))continue
   // Harder work is a conservative lower bound at the test setting.
   // No kg/rep extrapolation from easier back-offs into the benchmark.
   const value=spec?.partial?-row.value:+row.value
   if(spec&&(z.model?.key!==spec.key||value<spec.base))continue
   if(test.bw&&row.setup?.bw&&Math.abs(test.bw-row.setup.bw)>1)continue
   estimates.push(+row.reps+rir)
  }
  if(estimates.length<2)continue
  const recent=estimates.slice(-3).sort((a,b)=>a-b)
  const error=recent[Math.floor((recent.length-1)/2)]-test.max
  const checks=result.checks+1
  if(error>=1){
   const bias=Math.min(4,result.conflict?(result.error+error)/2:error/2)
   result={bias,error,checks,conflict:true,rirConfidence:'Low'}
  }else{
   result={bias:0,error,checks,conflict:false,rirConfidence:result.conflict||checks===1?'Medium':'High'}
  }
 }
 return result
}
function classic2ClearStage(x){
 const p=x.progression
 if(x.valuesBySet&&p){
  if(x.model)x.model.next=p.base
  if(x.loadKg!=null){
   x.note=x.note.replace('+'+x.loadKg+' kg','+'+p.base+' kg')
   x.loadKg=p.base
  }
 }
 for(const k of ['calibration','progression','valuesBySet','setupsBySet','setNotes'])delete x[k]
}
function classic2Pending(z){
 return !!(z?.progression&&z.progression.top<z.s&&z.valuesBySet)
}
// A tiny change in system mass can use all sets. Respect an especially
// steep personal response even when the equipment looks light on paper.
function classic2Micro(fit,base,next){
 if(fit.spec.kind==='depth')return false
 const cost=(next-base)/fit.rate
 return cost<=.5+1e-8||cost<=1&&(next-base)<.025*(fit.bw+base)
}
// Only a new difficulty spends this week's trial. An interrupted ramp
// keeps its earned rows. A failed trial never sets a new working baseline.
function classic2Ramp(x,fit,history,base,candidate,count,blocked){
 const last=history.at(-1),z=last?.a.snapshot
 const pending=classic2Pending(z)&&(last.good||!last.w)
 let top=1
 if(pending){
  base=z.progression.base;candidate=z.progression.candidate
  top=z.progression.top
  const surplus=parseInt(last.a.firstRir)-x.rirBias-z.rir
  if(last.good&&!blocked)top=surplus>=2?count:Math.min(count,top+1)
 }else{
  if(candidate<=base)return
  if(classic2Micro(fit,base,candidate))top=count
 }
 const state=top===count?'Consolidate':top===1?'Explore':'Establish'
 x.progression={base,candidate,top,state,newTrial:!pending}
 if(top<count)x.valuesBySet=Array.from({length:count},(_,i)=>Math.abs(i<top?candidate:base))
 return x.progression
}
function classic2Primer(s,w,days){
 if(days.length!==3||w>=15||classic2Recovery(s,w))return
 const wall=days[0].list.find(x=>x.n==='Wall HSPU partials'&&x.key)
 if(!wall)return
 const d=days[2],track='2-'+d.list.length,auxId=w+'-'+track
 const saved=s.logs[auxId]
 if(saved?.snapshot?.primer){
  d.list.push({...saved.snapshot,auxId,track,status:verdict(saved,s,auxId)})
  return
 }
 const path=returnStatus(s,'push',w*10+3)
 if(saved||!wall.s||wall.light||wall.paused||wall.modification||wall.missingWeek||path.mode||path.pending||
    needsReentry(s,w,2,'push')||['rest','light'].includes(s.readiness?.[w+'-2'])||
    d.list.some(x=>x.main&&recoveryGroup(x.n)==='push'&&(!x.s||x.light||x.modification))||
    s.interventions?.some(r=>r.kind==='easy'&&actionMatches(wall,r,w,2)))return
 const t=movements(s,w).find(z=>z.key===wall.key)
 const visits=adaptiveHistory(s,w+1,wall,t),last=visits.feedback.at(-1)
 if(last&&!last.good||visits.afterLight)return
 // A pain stop on Friday is later than that week's wall work. Wait for
 // a subsequent recovered wall visit before offering the optional singles.
 if(Object.entries(s.logs).some(([id,a])=>a.snapshot?.primer&&a.stopReason==='Pain'&&parseInt(id)<w&&
    (!last||last.w<=parseInt(id)||last.a.workoutDate<=a.workoutDate)))return
 const ref=prescribedTest(s,w,t)
 const proven=visits.work.findLast(r=>r.good&&!classic2Pending(r.a.snapshot))?.a.snapshot
 const established=proven?.model?.next??wall.progression?.base??wall.model?.next
 if(!Number.isFinite(established))return
 const h=Math.min(60,2-established)
 const x={n:wall.n,classic2:true,adaptive:true,primer:true,adaptiveRole:'primer',auxId,track,
  s:2,r:1,rest:2,rir:3,handHeight:h<0?s.c.handHeight:0,model:{kind:'depth',next:-h,partial:h>=0},
  note:wallGuide(s,h),basis:'Technique only · Two easy singles with 2–3 reps left. Skip if tired.'}
 x.reference=referenceSetup(s,t,x,w,ref)
 d.list.push(x)
}
