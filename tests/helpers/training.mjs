// Use Node 24 from the root of a trusted Dead Strict checkout.
// All data is fictional. No application files or accounts are changed.
import fs from 'node:fs'
const scripts = ['engine','adaptive','classic2','classic2-progression','classic2-skills','workouts','sync','pathways','coach','integrations','track','navigation']
const code = scripts.map(f => fs.readFileSync('web/'+f+'.js','utf8')).join('\n')
const stub={addEventListener(){}}
export const api = new Function('window','document',code+`
let state
const localDate=()=>'2026-12-24', read=(k,fallback)=>fallback, esc=String
return {
 classic2VestAllowed,classic2VestChange,classic2Reliability,classic2TrialMiss,classic2Recovery,classic2Carry,classic2Predict,calibrationOffer,adaptiveMode,adaptiveOffers,adaptiveBonus,adaptiveSaveMode,adaptiveSpecialization,adaptivePlan,adaptiveBundle,adaptiveFocus,adaptiveValidFocus,adaptiveRecovery,adaptiveSkillReview,adaptiveSkillSetIssue,adaptiveSkill,targetAt,dose,accessorySlots,normalizeTraining,trackOpen,liftScript,feedbackRecord,
 trainingDayNumber,verdictLabel,blockStats,highSymptoms,sessionMinutes,loadOn,boxDescription,
 syncRows,datedExport,changedPrescriptions,carryRecovery,benchmarkRecord,testPoint,testVisit,
 reviewComparison,measureValue,measuredIssue,testEvidenceIssue,referenceSetup,equipmentIssue,recoveryGroup,
 measurementFields,movementKind,skillSignature,evidenceIssue,proofFor,effortReplay,interruptionReview,
 measuredSetsIssue,historyFor,testDensity,testDays,symptomObservation,missingPull,
 bodyAt,vestAllowed,pullAllowed,dipAllowed,fitModel,reserveDrop,observationReason,
 goals,defaults,testsFor,boxDay,isWeightedPull,bench,movements,
 sessionWeek,basePlan,plan,trackItems,remainingLoad,trackResult,morningResult,decision,
 prepareBlockReview,weakReview,modelSpec,reviewEvidence,verdict,recordedSetup,wallNext,
 boxTrial,peakOffer,singleGate,weightedWave,skillWave,compareTest,technique,
 milestone,classify,exerciseIdentity,trainingPoints,returnStatus,trackFeedback,trackCard,
 chooseStepUp,setTimeBudget,timeBudget,activeStart,applyTimeBudget,
renderCard(s,c){state=s;live={cards:[c]};return trackCard(c,0)},recovery,rollup:workload}
`)(stub,stub)
export const {goals,defaults,testsFor,boxDay,isWeightedPull,sessionWeek,trackItems,trackResult,verdict,
  movements,decision,prepareBlockReview,weakReview,bench,reviewEvidence,morningResult}=api
export const levels=Object.entries(goals).flatMap(([side,options])=>Object.entries(options)
    .flatMap(([id,labels])=>labels.slice(1).map((name,k)=>({side,id,goal:labels[0],name,level:k+1}))))
export const cfg=(id,n,days=3)=>Object.hasOwn(goals.push,id)?
    {push:id,p:n,pull:'none',q:1,days}:{push:'none',p:1,pull:id,q:n,days}
export function fixture(opts={}, values={}){
 const c={...defaults,kg:90,increment:2.5,stationKg:220,dipLimit:200,dipSetup:'Parallel 50 cm',vestLimit:15,...opts}
 const s={c,evidenceVersion:2,week:1,logs:{},checks:{},tests:{1:{}},reviews:{},modelSettings:{},v:1}
 for(const t of testsFor(c)){
   let max=t.seconds?10:6
   if(t.name==='Wall HSPU partials')max=5
   if(t.name==='Full-ROM wall HSPU'||t.name==='Freestanding HSPU')max=4
   if(/one-arm|90°/i.test(t.name))max=3
   if(/^Pike |^Parallel bar dip/.test(t.name))max=8
   const a={max,date:'2026-08-03'}
   if(t.name==='Wall HSPU partials')a.depth=c.block
   if(t.weighted){
     if(isWeightedPull({n:t.name}))Object.assign(a,{kg:30,grip:c.pull==='chin'?'Underhand fixed bar':'Overhand fixed bar',bw:c.kg})
     else Object.assign(a,{kg:t.setup==='Lighter load'?15:25,max:t.setup==='Lighter load'?8:6,bw:c.kg})
   }
   if(boxDay(t))Object.assign(a,{max:boxDay(t)==='volume'?9:6,vest:0,bw:c.kg})
   const overrides=typeof values==='function'?values(t,a):values[t.key]??values[t.name]
   if(typeof overrides==='number')a.max=overrides
   else Object.assign(a,overrides)
   const n=t.name,kind=api.movementKind(n)
   const z=api.referenceSetup(s,t,{n,grip:a.grip},1,a)
   for(const [k,,type] of api.measurementFields(n)){
    if(z[k]!=null&&z[k]!=='')continue
    z[k]=type==='text'?'marks':type[0]
   }
   if(/assisted/i.test(n)){
    if(kind==='unilateral')z.direction='Vertical'
    z.assistance=/Feet/.test(n)?'Feet':'Band'
    z.support='blue band or marked foot support'
   }
   if(kind==='balance')Object.assign(z,{attempts:5,entries:4,exits:4,best:t.seconds?max:5})
   if(kind==='unilateral')Object.assign(z,{left:a.max,right:a.max})
   if(kind==='box'&&!boxDay(t))z.boxDepth=5
   if(kind==='wall'&&a.depth==null)Object.assign(z,{direction:'Deficit',fullDepth:18,handHeight:20})
   if(n==='Weighted dip')a.dipSetup=c.dipSetup
   if(api.measuredIssue(n,z))throw Error(n+' · '+api.measuredIssue(n,z))
   a.setupVerified=true;a.setupValues=z
   s.tests[1][t.key]=a
 }
 return s
}
export function describe(d){
 return d.list.filter(x=>x.s&&!x.replaced).map(x=>(x.key?'*':x.auxId?'+':'~')+x.n+' '+x.s+'×'+x.r+(x.rir==='–'?'':' @'+x.rir)+(x.key?' | '+x.note:''))
}
export const dates=(w,i,days=3)=>{
 const index=({2:[0,3],3:[0,2,4],4:[0,1,3,4]}[days])[i]
 return new Date(Date.UTC(2026,7,10+7*(w-1)+index)).toISOString().slice(0,10)
}
export function fill(c){
  c.f.confirmed=true
  c.rows.forEach(r=>{
   r.done=true;if(r.value==='')r.value=5
   const kind=api.movementKind(c.x.n),z=r.setup??={}
   if(kind==='unilateral')Object.assign(z,{left:r.reps,right:r.reps})
   if(kind==='balance')Object.assign(z,{attempts:c.x.skillAttempts||6,entries:c.x.skillAttempts||5,exits:c.x.skillAttempts||5,best:c.timed?r.reps:5})
   if(kind==='transition')Object.assign(z,{lower:'Clean',transition:'Clean',press:'Clean'})
   if(kind==='planche'||kind==='lever')z.line='Clean'
  })
  if(c.x.rir!=='–'&&Number.isFinite(+c.x.rir))c.f.first=c.f.last=String(c.x.rir)
  return c
}
export function logday(s,w,i,cards=null,{edit,check=true,date=dates(w,i,s.c.days)}={}){
 const active=(cards??trackItems(s,w,i)).filter(c=>c.id&&!c.b)
 if(!active.length)return s
 for(const c of active){fill(c);edit?.(c)}
 const done=trackResult(s,{w,i,date,cards:active})
 return check?morningResult(done,date,check===true?{}:check):done
}
export function logweek(s,w,edit,weekOffset=0){
 for(let i=0;i<s.c.days;i++)s=logday(s,w,i,null,{edit,date:dates(w+weekOffset,i,s.c.days)})
 return s
}
export function review(s,start,variant='flat',weekOffset=0){
 const items=movements(s,start-1),reviews={},tests={},modes=[]
 const bw=s.c.kg
 const testsByDay=sessionWeek(s,start-1).flatMap(d=>d.benchmarks)
 for(const t of items){
   const old=bench(s,start-1,t)
   const {week,...a}=old
   let fresh= start!==13 && variant!=='carry' && !a.skip
   if(fresh){
     const slot=testsByDay.find(b=>b.t.key===t.key)
     a.date=dates(start-1+weekOffset,slot?.day??+t.tracks.at(-1).split('-')[0],s.c.days)
     if(slot?.separate)a.date=new Date(Date.parse(a.date)+86400000).toISOString().slice(0,10)
     a.bw=bw
     if(variant==='gain')a.max+=1
     if(typeof variant==='function')fresh=variant(a,t,old)!==false
     if(fresh) tests[t.key]=a
   }
   const mode=fresh?'test':'keep'
   modes.push(mode)
   const rule=decision(s,t,start,fresh?a:null,mode)
   rule.focus='none'
   if(start===17&&!s.c.adaptive&&!s.c.classic2&&!rule.preserveStage&&!['Condition','Hold','Capacity','Transition','Reduce'].includes(rule.action)){
    rule.stage=0
    if(!rule.action.match(/Pause|Skip|Reduce/))rule.action='Reset'
   }
   reviews[t.key]=rule
 }
 const preview=weakReview(s,start-4,reviews,tests)
 const result=prepareBlockReview(s,start,items,modes,{bw,tests,reviews,preview},new Map())
 return {...result,tests,reviews}
}
export const progress=(s,w,n=3)=>{for(let k=w;k<w+n;k++)s=logweek(s,k);return s}
export const stringDose=x=>x.s+'×'+x.r
export const compact=x=>[x.n,x.s,x.r,x.rir,x.rest,x.note,x.stage,x.key,x.auxId]
