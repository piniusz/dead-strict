// Replay the same benchmarks, workout dates and reported effort on both
// paths. All records are synthetic. Run with node tests/effort.mjs.
import fs from 'node:fs'
import assert from 'node:assert/strict'
const code=['engine','coach','workouts','integrations','sync','pathways','track','navigation']
 .map(file=>fs.readFileSync('web/'+file+'.js','utf8')).join('\n')
const reviewUI=fs.readFileSync('web/review.js','utf8').split('function trainingReview')[0]
const stub={addEventListener(){}}
const api=new Function('document','window',code+'\n'+reviewUI+'\n'+String.raw`
let state
const esc=String,localDate=()=>'2026-12-24',read=(_,v)=>v
return {defaults,testsFor,boxDay,movements,bench,decision,weakReview,prepareBlockReview,reviewEvidence,
 plan,sessionWeek,trackItems,trackResult,trackFeedback,morningResult,verdict,verdictLabel,loadOn,liftScript,
 effortReview,dose,rangeMet,targetSets,blockStats,workload,setTimeBudget,budgetNote,trackSignature,effortGoals,
 dayHasWork,sessionMinutes,sessionDuration,render(s,c){state=s;live={cards:[c]};return trackCard(c,0)}}
`)(stub,stub)
const {plan,sessionWeek,trackItems,trackResult,trackFeedback,morningResult,loadOn,verdict,setTimeBudget}=api
function fixture(options={}){
 const c={...api.defaults,p:2,q:3,days:3,kg:90,increment:2.5,stationKg:220,vestLimit:15,rehab:false,...options}
 const s={c,week:1,logs:{},checks:{},tests:{1:{}},reviews:{},modelSettings:{},v:1}
 for(const t of api.testsFor(c)){
  const a={max:6,date:'2026-08-03'}
  if(t.name==='Wall HSPU partials')Object.assign(a,{depth:c.block,max:5})
  if(t.weighted)Object.assign(a,{kg:30,grip:'Overhand fixed bar',bw:c.kg})
  if(api.boxDay(t))Object.assign(a,{max:api.boxDay(t)==='volume'?9:6,vest:0,bw:c.kg})
  s.tests[1][t.key]=a
 }
 return s
}
const date=(w,i)=>new Date(Date.UTC(2026,7,10+7*(w-1)+i*2)).toISOString().slice(0,10)
function review(s,start,gain=false){
 const items=api.movements(s,start-1),tests={},reviews={},modes=[],bw=s.c.kg
 const slots=sessionWeek(s,start-1).flatMap(d=>d.benchmarks)
 for(const t of items){
  const {week,...a}=api.bench(s,start-1,t)
  const fresh=start!==13,mode=fresh?'test':'keep'
  if(fresh){
   a.date=date(start-1,slots.find(b=>b.t.key===t.key)?.day??0)
   a.bw=bw
   if(gain)a.max++
   tests[t.key]=a
  }
  modes.push(mode)
  reviews[t.key]={...api.decision(s,t,start,fresh?a:null,mode),focus:'none'}
 }
 const preview=api.weakReview(s,start-4,reviews,tests)
 return api.prepareBlockReview(s,start,items,modes,{bw,tests,reviews,preview},new Map()).next
}
function fill(c){
 for(const r of c.rows){r.done=true;if(r.value==='')r.value=5}
 if(Number.isFinite(+c.x.rir))c.f.first=c.f.last=String(c.x.rir)
 return c
}
function event(c,w,i){
 const n=c.x.n
 if(w===2&&n==='Wall HSPU partials'){
  c.f.changed=true
  c.rows.forEach(r=>r.value=13)
 }
 if(w===6&&i===2&&n==='Box HSPU'){c.f.changed=true;c.f.note='Different foot support'}
 if(w<=2&&i===0&&n==='Weighted pull-up'||[9,10].includes(w)&&i===1&&n==='Box HSPU'){
  c.f.first='3';c.f.last='1'
 }
 if([5,6].includes(w)&&i===2&&n==='Weighted pull-up')c.f.first=c.f.last='1'
}
function replay({enabled=false,events=true,gain=false,upper=false}={}){
 let s=fixture()
 if(enabled)s.effortAdjustments=true
 const days=[],changes=[],states=new Map()
 const totals=[0,0,0,0,0,0]
 for(let w=1;w<=16;w++){
  s.week=w
  states.set(w,structuredClone(s))
  for(let i=0;i<3;i++){
   if(enabled&&events&&w===14&&i===2)s=setTimeBudget(s,w,i,45)
   const d=sessionWeek(s,w)[i]
   days.push(d)
   if(!(w%4))continue
   const cards=trackItems(s,w,i).filter(c=>c.id&&!c.b)
   for(const c of cards){
    const x=c.x
    fill(c)
    if(events)event(c,w,i)
    if(x.adjustment)changes.push([w,i+1,x.n,api.dose(x),loadOn(x),x.adjustment.kind])
    if(x.minSets&&!upper){
     c.rows.at(-1).done=false
     c.f.stop='Planned'
    }
    if(x.key)totals[i+(/pull-up/i.test(x.n)?3:0)]+=c.rows.filter(r=>r.done).length*c.target
   }
   if(cards.length){
    const result=trackResult(s,{w,i,date:date(w,i),cards})
    s=morningResult(result,date(w,i))
   }
  }
  if(!(w%4)&&w<16)s=review(s,w+1,gain)
 }
 return {s,days,states,changes,totals}
}
const old=replay(),updated=replay({enabled:true}),upper=replay({enabled:true,upper:true})
assert.deepEqual(old.changes,[])
assert.deepEqual(updated.changes,[
 [3,1,'Weighted pull-up','3–4 × 5',25,'range'],
 [7,3,'Weighted pull-up','6 × 2',32.5,'load'],
 [7,3,'Box HSPU','4 × 4',0,'setup'],
 [11,2,'Box HSPU','4–5 × 7',0,'range']
])
assert.deepEqual(upper.changes,updated.changes)
// An easier wall target holds even without optional effort adjustments.
assert.deepEqual(old.totals,[109,324,177,215,127,120])
assert.deepEqual(updated.totals,[109,317,173,210,127,120])
assert.deepEqual(upper.totals,[109,324,173,215,127,120])
const dose=d=>d.list.filter(x=>x.s&&!x.replaced).map(x=>[x.n,x.s,x.r,loadOn(x),x.rest,x.rir])
for(const gain of [false,true]){
 const planned=replay({events:false,gain}),auto=replay({events:false,gain,enabled:true})
 assert.deepEqual(auto.changes,[])
 assert.deepEqual(auto.days.map(dose),planned.days.map(dose))
}
console.log('16-week replay passed, including lower and upper set counts, unchanged training and improving tests')


const w3=updated.states.get(3),w7=updated.states.get(7),w11=updated.states.get(11)
const copy=structuredClone
const first=s=>plan(s,3)[0].list
const pull=s=>first(s).find(x=>x.n==='Weighted pull-up')
const heavy=s=>plan(s,7)[2].list.find(x=>x.n==='Weighted pull-up')
assert.equal(api.sessionDuration(plan(w11,11)[1]),'25–30')
assert.equal(loadOn(heavy(w7)),32.5)
assert.equal(trackItems(w7,7,2)[0].val,32.5)
assert(trackItems(w7,7,2)[0].rows.every(r=>r.value===32.5))
assert.equal(loadOn(heavy({...w7,effortAdjustments:false})),35)
assert.equal(loadOn(heavy({...w7,c:{...w7.c,increment:1.25}})),33.75)
assert.equal(api.effortGoals({...w3.c,push:'planche',pull:'chin'}),false)
assert.equal(api.effortGoals(w3.c),true)
assert.equal(api.effortGoals({...w3.c,p:1,q:1}),false)
for(const enabled of [undefined,false,true]){
 const next=review({...updated.s,effortAdjustments:enabled},17)
 assert.equal(next.effortAdjustments,enabled!==false)
 assert.equal(next.timeBudgets,undefined)
 assert.deepEqual(next.logs,{})
}
const prevent=[
 s=>delete s.logs['1-0-1'],
 s=>s.logs['1-0-1'].firstRir='2',
 s=>s.logs['2-0-1'].lastRir='',
 s=>s.logs['2-0-1'].lastRir='0',
 s=>s.logs['2-0-1'].firstRir='5+',
 s=>s.logs['2-0-1'].speed='Slower',
 s=>s.logs['2-0-1'].form='no',
 s=>s.logs['2-0-1'].joints='',
 s=>s.logs['2-0-1'].joints='worse',
 s=>s.logs['2-0-1'].discomfort=1,
 s=>s.logs['2-0-1'].unusual=true,
 s=>s.logs['2-0-1'].shortRest=true,
 s=>s.logs['2-0-1'].supportUsed='Band',
 s=>s.logs['2-0-1'].actualLoad=20,
 s=>s.logs['2-0-1'].modelValue='20',
 s=>s.logs['2-0-1'].actual='4, 4, 4, 4',
 s=>s.logs['2-0-1'].notes='Per set · 25, 20 kg',
 s=>s.logs['2-0-1'].snapshot.grip='Rings',
 s=>s.logs['2-0-1'].snapshot.model.bw=88,
 s=>s.logs['2-0-1'].snapshot.returning=true,
 s=>s.logs['2-0-1'].workoutDate='2026-08-16',
 s=>s.logs['2-0-1'].workoutDate='2026-02-31',
 s=>s.logs['2-0-1'].workoutDate='',
 s=>s.readiness={'3-0':'light'},
 s=>s.readiness={'3-0':'rest'},
 s=>s.imported={'3-0-1':{}},
 s=>s.checks['3-0-1']=true,
 s=>s.c.stationKg=100,
 s=>s.modelSettings[s.logs['1-0-1'].snapshot.model.key]={enabled:true,from:3},
 s=>s.interventions=[{kind:'cut',after:0,from:3,until:3,target:s.logs['1-0-1'].snapshot.testKey}]
]
for(const mutate of prevent){
 const s=copy(w3)
 mutate(s)
 assert.equal(pull(s)?.adjustment,undefined,String(mutate))
}
const assist=copy(w3)
assist.logs['2-0-1'].standardSet=''
assert.match(pull(assist).checkSetup,/grip/)
const short=copy(w7)
short.logs['5-2-0'].shortRest=true
assert.equal(heavy(short).adjustment,undefined)
const unconfirmed=copy(w7)
unconfirmed.logs['6-2-0'].actualLoad='25'
assert.equal(heavy(unconfirmed).adjustment,undefined)
const gap=copy(w3)
gap.logs['2-0-0'].workoutDate=gap.logs['1-0-0'].workoutDate
assert.equal(first(gap)[0].adjustment,undefined)
const easy=copy(w3)
for(const w of [1,2])easy.logs[w+'-0-1'].lastRir='4'
assert(pull(easy).stepUp)
easy.logs['2-0-1'].shortRest=true
assert.equal(pull(easy).stepUp,undefined)
assert.equal(pull(w3).stepUp,undefined)
assert.equal(api.dose(plan({...w3,effortAdjustments:false},3)[0].list[0]),'4 × 2')
const key=api.movements(w3,3).find(t=>t.name==='Weighted pull-up')
assert.equal(api.reviewEvidence(w3,key,5).good,true)
const few=copy(w3)
few.logs['2-2-0'].workoutDate=few.logs['1-2-0'].workoutDate
assert.equal(api.reviewEvidence(few,key,5).good,false)
assert.match(api.reviewEvidence(few,key,5).msg,/seven days/)
console.log('Evidence, effort, dates, equipment, recovery, model priority and cycle choice passed')

const shortPull=()=>{
 const c=fill(trackItems(w3,3,0).find(c=>c.x.minSets))
 c.rows.at(-1).done=false
 c.f.stop='Planned'
 return c
}
const c=shortPull(),log=trackFeedback(c,date(3,0))
assert.match(api.render(w3,c),/Planned stop selected/)
assert.equal(log.complete,'yes')
assert.equal(log.snapshot.s,4)
assert.equal(log.snapshot.minSets,3)
assert.equal(api.targetSets(c.x,log),3)
assert.equal(verdict(log),'Morning check')
assert.equal(verdict({...log,joints:'ok'}),'Progress')
assert.equal(verdict({...log,joints:'worse'}),'Pause')
assert.equal(api.rangeMet(c.x,{...log,actual:'5, 5, 4'}),false)
assert.equal(api.rangeMet(c.x,{...log,actual:'5, 5, 5, 5'}),false)
assert.notEqual(api.trackSignature([c]),api.trackSignature([{...c,x:{...c.x,adjustment:null}}]))
for(const change of [
 c=>c.f.last='1',c=>c.f.last='',c=>c.f.form=true,c=>c.f.slow=true,c=>c.f.changed=true,
 c=>c.rows[1].reps--,c=>c.f.shortRest=true,c=>c.rows[0].value=15,c=>c.rows[1].done=false,
 c=>Object.assign(c.f,{pain:true,painScore:'6',location:'Shoulder'})
]){
 const card=shortPull()
 change(card)
 const a=trackFeedback(card,date(3,0))
 assert.equal(a.complete,'no',String(change))
 assert.notEqual(a.stopReason,'Planned')
 assert.doesNotMatch(api.render(w3,card),/pick:stop:Planned/)
}
for(const [stop,decision] of [['Time','Hold'],['Interrupted','Hold'],['Fatigue','Repeat'],['Failed','Reduce'],['','Hold']]){
 const card=shortPull()
 card.f.stop=stop
 const a={...trackFeedback(card,date(3,0)),joints:'ok'}
 assert.equal(verdict(a,w3,c.id),decision)
 assert.equal(a.complete,'no')
 const stats=api.blockStats({...w3,logs:{...w3.logs,[c.id]:a}},1)[2]
 assert.equal(stats[decision.toLowerCase()],1)
}
const partial=trackResult(w3,{date:date(3,0),w:3,i:0,cards:[c]})
assert.equal(partial.checks[c.id],true)
assert.equal(first(partial)[0].status,'Hold')
assert.match(first(partial)[0].checkSetup,/depth/)
assert.equal(api.dose(first(partial)[0]),'4 × 2')
assert.equal(pull(partial).minSets,3)
assert.equal(api.workload(w3,1).weeks[2].planned-api.workload(partial,1).weeks[2].planned,1)
assert.match(api.effortReview(updated.s,1),/Stopped at 3 sets as planned/)
assert.match(api.effortReview(updated.s,5),/\+35 kg → \+32.5 kg/)
assert.match(api.liftScript(w3,[3]).script,/3-4 x 5.*\n.*3x5 25kg/)
assert.match(api.liftScript(w7,[7]).script,/6x2 32.5kg/)
const snapshot=copy(updated.s.logs['3-0-1'].snapshot)
const disabled=copy(updated.s)
disabled.effortAdjustments=false
disabled.logs['2-0-1'].firstRir='2'
assert.deepEqual(pull(disabled).adjustment,snapshot.adjustment)
assert.deepEqual(updated.s.logs['3-0-1'].snapshot,snapshot)
console.log('Lower target, symptoms, stop reasons, history, training review and exports passed')


const w14=updated.states.get(14),before=copy(w14)
const normal=sessionWeek(w14,14)[2],cap=setTimeBudget(w14,14,2,45)
const shortDay=sessionWeek(cap,14)[2],over=sessionWeek(setTimeBudget(w14,14,2,30),14)[2]
assert.equal(normal.time,50)
assert.equal(shortDay.time,45)
assert.equal(over.budget.over,40)
assert.equal(over.time,50)
assert.deepEqual(dose(over),dose(normal))
assert.match(api.budgetNote(over),/40 min/)
assert.deepEqual(shortDay.budget.names,['Lateral raise'])
assert.deepEqual(dose(shortDay),dose(normal).filter(row=>row[0]!=='Lateral raise'))
assert.deepEqual(dose(shortDay).slice(0,2).map(row=>row.slice(0,4)),[
 ['Weighted pull-up',5,2,35],['Box HSPU',4,4,0]
])
assert.deepEqual(w14,before)
assert.deepEqual(dose(sessionWeek(setTimeBudget(cap,14,2,0),14)[2]),dose(normal))
assert.deepEqual(dose(sessionWeek(setTimeBudget(w14,14,2,60),14)[2]),dose(normal))
assert.deepEqual(trackItems(cap,14,2).map(c=>c.id),['14-2-0','14-2-1','14-2-3','14-2-4'])
const exported=api.liftScript(cap,[14])
assert.match(exported.script,/Omitted Lateral raise/)
assert(!exported.manifest.some(r=>r.id==='14-2-2'))
assert(exported.manifest.some(r=>r.id==='14-2-4'))
assert(!updated.s.logs['14-2-2'])
for(const i of [0,2]){
 const lateral=run=>run.days[42+i].list.find(x=>x.slot==='delts')
 assert.equal(parseInt(lateral(old).r)-parseInt(lateral(updated).r),1)
}
for(const [w,i,limit] of [[14,2,35],[0,2,45],[16,2,45],[14,3,45],[14,-1,30],[10,2,30]])assert.equal(setTimeBudget(w14,w,i,limit),null)
for(const changes of [{readiness:{'14-2':'light'}},{readiness:{'14-2':'rest'}},{checks:{'14-2-0':true}},
 {imported:{'14-2-0':{}}},{carryPauses:{pull:true}},{carryPauses:{push:true}}]){
 assert.equal(setTimeBudget({...w14,...changes},14,2,45),null)
}
const started=trackResult(cap,{w:14,i:2,date:date(14,2),cards:[fill(trackItems(cap,14,2)[0])]})
assert.equal(setTimeBudget(started,14,2,0),null)
assert.deepEqual(sessionWeek(started,14)[2].budget.names,['Lateral raise'])
const tampered=copy(started)
tampered.timeBudgets['14-2'].omitted.push('14-2-1')
assert.equal(plan(tampered,14)[2].list[1].s,4)
assert.match(api.effortReview(updated.s,13),/Omitted Lateral raise/)
assert.equal(api.sessionMinutes([{s:5,rest:1.5}]),15)
console.log('Time limits, stable IDs, partial saves, next-week accessories and impossible limits passed')


for(const days of [2,3,4])for(const pullSide of [false,true]){
 const s=fixture({days})
 s.effortAdjustments=true
 const i=pullSide?days-1:0
 const c=trackItems(s,2,i).find(c=>c.x.n===(pullSide?'Weighted pull-up':'Wall HSPU partials'))
 assert(c)
 c.f={pain:true,location:pullSide?'Elbow':'Shoulder',painScore:'6',side:'Left'}
 const after=trackResult(s,{w:2,i,date:date(2,i),cards:[c]})
 const a=after.logs[c.id]
 assert.equal(a.stopReason,'Pain')
 assert.equal(a.actual,'')
 assert.equal(a.complete,'no')
 assert.equal(verdict(a),'Pause')
 assert.equal(after.checks[c.id],false)
 assert.equal(api.workload(after,1).weeks[1].recorded,0)
 assert.equal(api.workload(after,1).weeks[1].estimated,0)
 assert.equal(api.blockStats(after,1)[1].progress,0)
 assert(!trackItems(after,1,i).some(k=>k.x.n===c.x.n))
 assert.equal(setTimeBudget(after,1,i,45),null)
 const recovered=morningResult(after,date(2,i))
 assert.equal(verdict(recovered.logs[c.id]),'Pause')
 assert(!trackItems(recovered,1,i).some(k=>k.x.n===c.x.n))
 c.f.painScore='2'
 const mild=trackFeedback(c,date(2,i))
 assert.equal(verdict(mild),'Morning check')
 assert.equal(verdict({...mild,joints:'ok'}),'Hold')
 delete c.f.painScore
 assert.throws(()=>trackFeedback(c,date(2,i)),/discomfort score/)
}
console.log('Zero-set symptoms and later pauses on two-, three- and four-day splits passed')


for(const changedAgain of [false,true]){
 let s={...fixture(),effortAdjustments:true}
 for(const w of [1,2]){
  const c=fill(trackItems(s,w,0)[0])
  if(w===2)assert.equal(c.x.adjustment.kind,'setup')
  c.f.changed=w===1||changedAgain
  s=morningResult(trackResult(s,{date:date(w,0),w,i:0,cards:[c]}),date(w,0))
 }
 const wall=first(s)[0]
 assert.equal(api.dose(wall),changedAgain?'3 × 2':'4 × 2')
 assert.equal(wall.adjustment?.kind,changedAgain?'setup':undefined)
}
console.log('A setup repeat advances from the earned step only')
