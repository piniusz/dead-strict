/*
 * Setform 7d2e393 • independent, read-only scenario review (16 December 2026).
 * Use Node 22+ from your extracted Setform directory
 *   node /path/to/review.cjs .
 * Pass the path to the folder containing web/ if you run this elsewhere.
 * Run only with trusted source. The program evaluates local planner functions.
 * No accounts, external APIs, dependencies or stored workout data are used.
 * A finding is a mismatch with the proposed coaching rule, not a medical verdict.
 * --strict returns exit status 1 when any of the proposed checks fails.
 */
const fs = require('node:fs')
const path = require('node:path')
const root = process.argv.slice(2).find(a=>a!=='--strict') || '.'
const files = ['engine','workouts','sync','coach','integrations']
const source = files.map(n=>fs.readFileSync(path.join(root,'web',n+'.js'),'utf8')).join('\n')
const api = new Function(source+`
const esc=String
return {defaults,testsFor,plan,sessionWeek,liftScript,boxDay,movements,decision,
        reviewEvidence,verdict,bench,benchmarkCapacity,workload,trainingPoints,canSwitch}`)()
const {defaults,testsFor,plan,sessionWeek,liftScript,boxDay,movements,decision,
       reviewEvidence,verdict,bench,benchmarkCapacity,workload,trainingPoints,canSwitch}=api

// Representative reported ranges. The 100 kg + 20 kg x 6 bar test is fictional.
function initial({wall=3,volume=8,deep=6,grip='Overhand fixed bar',...cfg}={}){
 const c={...defaults,kg:100,vestLimit:20,...cfg},tests={1:{}}
 for (const t of testsFor(c)){
  const r={date:'2026-09-01',max:wall,bw:c.kg}
  if(t.weighted)Object.assign(r,{grip,max:6,kg:20})
  if(boxDay(t))Object.assign(r,{max:boxDay(t)==='volume'?volume:deep,vest:boxDay(t)==='volume'?c.volumeVest:c.vest})
  if(t.name==='Wall HSPU partials')r.depth=c.block
  tests[1][t.key]=r
 }
 return {c,week:1,checks:{},logs:{},reviews:{},tests}
}
const weighted=(cfg={})=>initial({rehab:false,q:3,stationKg:200,...cfg})
function record(s,w,i,j,extra={}){
 const x=plan(s,w)[i].list[j],resume=!!extra.resumed
 const snapshot={testKey:x.testKey,loadKg:x.loadKg,model:x.model,modification:x.modification,
  modified:!!(x.modification||x.light||resume),basis:x.basis||'',n:x.n,s:resume?1:x.s,
  r:resume?'easy set':x.r,rir:x.rir,note:resume?'Assisted return':x.note}
 const date=new Date(Date.UTC(2026,8,7+(w-1)*7+i*2)).toISOString()
 const a={complete:'yes',slow:'no',form:'yes',joints:'ok',workoutDate:date.slice(0,10),loggedAt:date,
  actual:resume?'1':Array(x.s).fill(parseInt(x.r)).join(', '),easy:x.light,aux:!!x.auxId,snapshot,...extra}
 s.logs[w+'-'+i+'-'+j]=a
 s.checks[w+'-'+i+'-'+j]=a.complete==='yes'
 return a
}
function advance(s,w,fresh={}){
 const out=Object.fromEntries(movements(s,w-1).map(t=>[t.key,decision(s,t,w,fresh[t.key])]))
 s.reviews[w]=out;s.tests[w]=fresh;s.week=w
 return out
}
const checkLog=[]
function check(id,title,passed,details){
 checkLog.push({id,title,passed:Boolean(passed),details})
}
const dose=x=>x.s+'×'+x.r
const wallAt=(s,w)=>plan(s,w)[0].list[0]
const script=(s,weeks=[1])=>liftScript(s,weeks).script
const trace=[]
for(const [wall,volume,deep] of [[2,7,5],[3,8,6]]){
 const s=initial({wall,volume,deep,pull:'none'})
 for(let w=1;w<=3;w++){
  const days=plan(s,w),x=days.map(d=>d.list[0])
  trace.push({baseline:[wall,volume,deep],w,wall:dose(x[0]),volume:dose(x[1]),deep:dose(x[2]),pressSets:x.reduce((p,y)=>p+y.s,0)})
  for(let i=0;i<3;i++)record(s,w,i,0)
 }
}
check('C1','Reported baselines produce distinct first-week doses',trace[0].pressSets===7&&trace[3].pressSets===10,trace)
{
 const s=weighted({rehab:true,returnStep:1})
 check('C2','Legacy settings do not replace weighted tests or curls',testsFor(s.c).some(t=>t.weighted)&&/curl/i.test(script(s))&&!/pulldown|rehab/i.test(script(s)),testsFor(s.c).map(t=>t.name))
}
{
 const s=initial({wall:4}),t=movements(s)[0]
 // The positive control requires measured reps at the intended setup.
 for(let w=1;w<=4;w++)record(s,w,0,0,{standardSet:'on',modelValue:String(s.c.block)})
 const normal=reviewEvidence(s,t,5)
 s.logs['4-0-0'].joints='worse'
 const flare=reviewEvidence(s,t,5)
 check('C3','Normal deload preserves eligibility and worsening recovery stops it',normal.eligible&&flare.pause&&!flare.eligible,{normal,flare})
}
{
 const s=weighted()
 record(s,1,0,1,{joints:'worse',discomfort:'5',location:'Elbow'})
 const paused=plan(s,1)[2].list[0]
 check('C4','Worse next morning pauses shared pulling tracks',!paused.s&&paused.paused,{friday:dose(paused)})
 record(s,1,1,1,{resumed:true})
 const x=plan(s,1)[2].list[0]
 check('R1','One assisted return does not immediately restore full weighted work',!x.s||!x.note.includes('+22.5 kg'),{friday:dose(x),note:x.note})
}
{
 const s=weighted()
 const a=record(s,1,0,1,{discomfort:'7',location:'Elbow'})
 const b={...a,discomfort:'1'}
 const x=plan(s,1)[2].list[0]
 check('R2','High discomfort has a different response from mild tightness',verdict(a)!==verdict(b)||!x.s||x.light,
 {mild:verdict(b),high:verdict(a),friday:[dose(x),x.note]})
}
{
 const rows=['pullup','chin','lever','one'].map(pull=>{
  const s=initial({pull,q:2}),x=plan(s,1)[0].list[1]
  s.readiness={'1-0':'rest'}
  const day=sessionWeek(s,1)[0]
  return {pull,name:x.n,canLog:!!(x.id||x.auxId),minutes:day.time,active:day.list.filter(y=>y.s).map(dose),firstDayExport:script(s).includes('## Day 1 ')}
 })
 check('R3','Rest removes all working sets and the exported session',rows.every(r=>!r.active.length&&!r.firstDayExport),rows)
 check('R4','All four pulling goals support symptom and next-morning logs',rows.every(r=>r.canLog),rows.map(r=>[r.name,r.canLog]))
}
{
 const s=initial()
 record(s,1,0,0,{complete:'no',actual:'1'})
 const logs=[2,3].map(w=>{const a=record(s,w,0,0);return {w,dose:dose(a.snapshot),easy:a.easy,result:verdict(a)}})
 const t=movements(s)[0],next=decision(s,t,5,null)
 check('R5','One miss and two successful reduced sessions do not create repeated failures',next.action!=='Condition',{logs,next})
}
{
 const s=initial({wall:4}),t=movements(s)[0]
 for(let w=1;w<=3;w++)record(s,w,0,0,{modelValue:'16',standardSet:'',firstRir:'2'})
 const e=reviewEvidence(s,t,5)
 check('H1','An easier recorded depth cannot qualify a harder depth',!e.eligible,{target:s.c.block,actual:16,eligible:e.eligible,modelExclusions:trainingPoints(s).map(x=>x.reason)})
}
{
 const s=initial({volume:12,deep:9})
 s.modelSettings={'box-volume-11':{enabled:true},'box-strength-22':{enabled:true}}
 const x=plan(s,1).flatMap(d=>d.list).filter(x=>x.n==='Box HSPU')
 check('H2','Automatic vest increases respect the shared one-change policy',x.filter(y=>y.model?.next>0).length<=1,x.map(y=>y.note))
}
{
 const s=initial({vest:10,deep:9,vestLimit:5})
 const x=plan(s,1)[2].list[0]
 check('H3','A lower vest limit prompts review before using a heavier saved test',!x.s||!x.note.includes('+10 kg'),{limit:s.c.vestLimit,note:x.note})
}
{
 const s=initial({block:0})
 for(const start of [1,5,9]){
  if(start>1)advance(s,start)
  for(let w=start;w<start+3;w++)for(let i=0;i<3;i++)record(s,w,i,0)
 }
 const t=movements(s)[2],choice=decision(s,t,13,{wallSlot:'strength',wallDeficit:22,max:3,date:'2026-11-27'})
 check('H4','A review labelled no-test has no new wall test path',!canSwitch(s,t,13)||choice.action!=='Transition',{week12Tests:sessionWeek(s,12).flatMap(d=>d.benchmarks).length,action:choice.action})
}
{
 const s=initial(),t=movements(s)[1]
 for(let w=1;w<4;w++)record(s,w,1,0)
 const old={...s.tests[1][t.key],testRir:'1',date:'2026-10-01'}
 advance(s,5,{[t.key]:old})
 for(let w=5;w<8;w++)record(s,w,1,0)
 const fresh={...old,max:7,testRir:'2',date:'2026-10-29'},d=decision(s,t,9,fresh)
 check('M1','Equal estimated capacity with unequal reserves prompts review before automatic reduction',d.action!=='Reduce',
 {old:benchmarkCapacity(old),fresh:benchmarkCapacity(fresh),decision:d})
}
{
 const a=script(weighted(),[1,2,3,4]),b=script(weighted({grip:'Rings'}),[1,2,3,4])
 check('P1','Changing the tested grip changes the export instructions',a!==b,{identical:a===b})
}
{
 const s=initial()
 const day=sessionWeek(s,4),totals=workload(s,1).weeks.at(-1)
 const work=day.flatMap(d=>d.list.filter(x=>x.s&&!x.replaced)).reduce((n,x)=>n+x.s,0)
 const practice=day.flatMap(d=>d.practice).reduce((n,x)=>n+x.s,0)
 const tests=day.flatMap(d=>d.benchmarks).filter(b=>!b.reason&&!b.record?.skip).length
 check('U1','Workload accounts separately for test and practice exposure',totals.planned===work+practice+tests||!!(totals.tests&&totals.practice),{work,practice,tests,reported:totals.planned})
}
{
 const s=initial()
 const missing=dose(wallAt(s,2))
 s.readiness={'1-0':'rest'}
 const rested=dose(wallAt(s,2))
 check('U2','No unearned step when prior work is unknown in the active block',missing===rested,{missing,rested,assumesSuccess:false})
}
const flagged=checkLog.filter(c=>!c.passed).length
console.log(JSON.stringify({referenceBuild:'7d2e393',summary:{checks:checkLog.length,passed:checkLog.length-flagged,flagged},checks:checkLog},null,2))
if(process.argv.includes('--strict')&&flagged)process.exitCode=1
