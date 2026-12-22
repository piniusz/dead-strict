const assert=require('node:assert/strict')
const fs=require('node:fs')
const source=['engine','workouts','sync','coach','integrations'].map(n=>fs.readFileSync('web/'+n+'.js','utf8')).join('\n')
const {defaults,testsFor,boxDay,plan,loadOn,movements,decision,compareTest,fourthChoice,weakReview,prepareBlockReview,sessionWeek,reviewHeadline}=new Function(source+
 '\nreturn {defaults,testsFor,boxDay,plan,loadOn,movements,decision,compareTest,fourthChoice,weakReview,prepareBlockReview,sessionWeek,reviewHeadline}')()

function fixture(){
 const c={...defaults,kg:90,vestLimit:20,rehab:false,q:3,stationKg:200}
 const tests={1:{}}
 for(const t of testsFor(c)){
  const a=tests[1][t.key]={max:5,bw:90,date:'2026-09-01'}
  if(t.weighted)Object.assign(a,{grip:'Overhand fixed bar',max:6,kg:20})
  if(boxDay(t))Object.assign(a,{max:boxDay(t)==='volume'?8:6,vest:0})
  if(t.name==='Wall HSPU partials')a.depth=c.block
 }
 return {c,week:1,checks:{},logs:{},reviews:{},tests}
}
function log(s,w,hard){
 plan(s,w).forEach((d,i)=>d.list.forEach((x,j)=>{
  if(!x.s||!(x.testKey||x.auxId))return
  const lastRir=hard==='e'&&x.testKey?'0':hard==='f'&&x.auxId?String(Math.max(0,+x.rir-2)):String(parseInt(x.rir)||2)
  const id=[w,i,j].join('-')
  s.checks[id]=true
  s.logs[id]={complete:'yes',slow:'no',form:'yes',joints:'ok',lastRir,aux:!!x.auxId,easy:x.light,
   actual:Array(x.s).fill(parseInt(x.r)).join(', '),snapshot:{...x}}
 }))
}
function review(s,start,fresh){
 const rules=Object.fromEntries(movements(s,start-1).map(t=>[t.key,decision(s,t,start,fresh[t.key])]))
 s.reviews[start]=rules
 s.tests[start]=fresh
 s.week=start
 return rules
}
const main=(s,w)=>plan(s,w).flatMap(d=>d.list).filter(x=>x.testKey)
const weighted=(s,w)=>main(s,w).filter(x=>x.n==='Weighted pull-up')
for(const k of ['control','a','b','c','d','e','f']){
 const s=fixture()
 for(let w=1;w<=4;w++)log(s,w,w===3?k:null)
 const fresh=structuredClone(s.tests[1])
 for(const a of Object.values(fresh)){
  if(k==='a')a.max--
  if(k==='b')a.bw=89.5
  if(k==='c'&&a.kg){a.kg=22.5;a.max=5}
  if(k==='d')a.testRir='1'
 }
 s.weighIns={5:k==='b'?89.5:90}
 const original=structuredClone(fresh)
 const rules=review(s,5,fresh)
 assert.deepEqual(s.tests[5],original)
 for(const r of Object.values(rules))assert.equal(r.action,k==='e'?'Repeat':'Advance',k)
 const result=[]
 for(let w=5;w<=7;w++){
  result.push([main(s,w).reduce((a,x)=>a+x.s,0),...weighted(s,w).map(loadOn)])
  log(s,w)
 }
 assert.deepEqual(result,k==='e'?[[19,15,22.5],[24,15,22.5],[20,15,22.5]]:[[23,20,22.5],[24,20,22.5],[27,20,22.5]])
 console.log(k,JSON.stringify(result))
}
const s=fixture(),t=movements(s,1).find(t=>t.weighted),a=s.tests[1][t.key]
const lower={...a,kg:12.5}
assert.ok(compareTest(a,{...a,max:7},s.c)>0)
assert.equal(compareTest({...a,testRir:''},{...a,testRir:'1'},s.c),0)
assert.equal(compareTest({...a,testRir:'0'},{...a,testRir:'1'},s.c),null)
for(let w=1;w<=4;w++)log(s,w)
const id='3-'+t.tracks[0]
for(const signal of [{slow:'yes'},{complete:'no',actual:'3, 4, 4, 4'}]){
 const copy=structuredClone(s)
 Object.assign(copy.logs[id],signal)
 const rule=review(copy,5,{[t.key]:lower})[t.key]
 assert.equal(rule.action,'Reduce')
 assert.deepEqual(weighted(copy,5).map(x=>[x.s,loadOn(x)]),[[3,7.5],[3,15]])
}
assert.equal(review(s,5,{[t.key]:lower})[t.key].action,'Repeat')
for(let w=5;w<=8;w++)log(s,w)
assert.equal(review(s,9,{[t.key]:{...a,kg:5}})[t.key].action,'Reduce')
assert.deepEqual(weighted(s,9).map(x=>[x.s,loadOn(x)]),[[4,0],[4,7.5]])
for(const start of [5,13]){
 const state=fixture()
 for(let w=start-4;w<start;w++)log(state,w,w===start-2?'e':null)
 assert.equal(decision(state,t,start).action,'Repeat')
 log(state,start-3,'e')
 assert.equal(decision(state,t,start).action,'Repeat')
 if(start===13)assert.equal(fourthChoice(state,t).action,'Repeat')
 assert.equal(decision(state,t,start,null,'keep').action,'Repeat')
 const pending=structuredClone(state)
 pending.logs[(start-2)+'-'+t.tracks[0]].joints=''
 assert.equal(decision(pending,t,start,null,'keep').action,'Hold')
 const last=state.logs[(start-2)+'-'+t.tracks[0]]
 last.discomfort=1
 assert.equal(decision(state,t,start,null,'keep').action,'Condition')
 last.joints='worse'
 assert.equal(decision(state,t,start,null,'keep').action,'Pause')
}
for(const event of ['main pain','accessory pain','form','miss with discomfort']){
 const state=fixture()
 for(let w=1;w<=4;w++)log(state,w)
 for(const [id,row] of Object.entries(state.logs)){
  const week=parseInt(id)
  if(event==='accessory pain'){
   if([2,3].includes(week)&&row.aux&&/curl|pressdown/i.test(row.snapshot.n))Object.assign(row,{location:'Elbow',discomfort:3})
  }else if(week===3&&!row.aux){
   if(event==='main pain')Object.assign(row,{location:'Elbow',discomfort:3})
   if(event==='form')row.form='no'
   if(event==='miss with discomfort')Object.assign(row,{complete:'no',actual:Array.from({length:row.snapshot.s},(_,i)=>+row.snapshot.r-(i===0?1:0)).join(', '),discomfort:1,location:'Elbow'})
  }
 }
 for(const item of movements(state,1))assert.equal(decision(state,item,5,null,'keep').action,'Condition')
 const rules=review(state,5,{})
 const actions=Object.values(rules).map(r=>r.action)
 const loads=[]
 for(let w=5;w<=7;w++){
  loads.push(weighted(state,w).map(loadOn))
  log(state,w)
 }
 console.log(event,actions,loads)
 assert.ok(actions.every(action=>action==='Condition'))
 assert.deepEqual(loads,[[0,0],[0,0],[0,0]])
}
for(const [name,first,second,w5,w9] of [
 ['load gains',{kg:22.5},{kg:25},[22.5,25],[27.5,32.5]],
 ['rep gains',{max:7},{max:8},[22.5,27.5],[30,32.5]],
 ['gradual decline',{max:5},{max:4},[20,22.5],[12.5,17.5]],
 ['repeated lower',{max:5},{max:5},[20,22.5],[17.5,20]]
]){
 const state=fixture()
 for(const [start,change] of [[5,first],[9,second]]){
  for(let w=start-4;w<start;w++)log(state,w)
  const fresh={...a,...change}
  const rule=review(state,start,{[t.key]:fresh})[t.key]
  const loads=weighted(state,start).map(loadOn)
  assert.deepEqual(loads,start===5?w5:w9)
  const lower=first.max===5
  assert.equal(rule.action,lower&&start===9?'Reduce':'Advance')
  if(lower&&start===5){
   assert.match(rule.reason,/Measured .*20 kg × 5.*earlier benchmark.*20 kg × 6/)
   assert.equal(rule.doseTest.max,6)
  }else assert.equal(rule.doseTest,undefined)
  if(lower&&start===9){
   assert.equal(rule.performanceCut,'benchmark')
   assert.deepEqual(weighted(state,start).map(x=>x.s),[5,4])
  }
  console.log(name,start,rule.action,loads)
 }
}
{
 const state=fixture()
 state.week=16
 const items=movements(state,13)
 const tests={[t.key]:{...a,max:7,date:'2026-12-20'}}
 const reviews=Object.fromEntries(items.map(item=>[item.key,decision(state,item,17,tests[item.key])]))
 for(const r of Object.values(reviews))Object.assign(r,{stage:0,action:'Reset'})
 // Simulate a saved draft from the earlier review engine.
 reviews[t.key].doseTest={...a}
 const preview=weakReview(state,13,reviews,tests)
 const {next}=prepareBlockReview(state,17,items,items.map(item=>item.weighted?'test':'keep'),{bw:90,tests,reviews,preview},new Map())
 assert.equal(next.tests[1][t.key].max,7)
 assert.equal(next.reviews[1][t.key].doseTest,undefined)
 const initial=weighted(next,1).map(loadOn)
 for(let w=1;w<=4;w++)log(next,w)
 review(next,5,{[t.key]:{...a,max:8}})
 const after=weighted(next,5).map(loadOn)
 console.log('Rollover and next gain',initial,after)
 assert.deepEqual(initial,[17.5,25])
 assert.deepEqual(after,[25,30])
}
// An equal result replaces the held test, even when only the measurement date differs.
{
 const state=fixture()
 review(state,5,{[t.key]:{...a,max:5}})
 const equal={...a,date:'2026-11-02'}
 assert.equal(review(state,9,{[t.key]:equal})[t.key].doseTest,undefined)
 assert.deepEqual(state.tests[9][t.key],equal)
}
console.log('Block review regression checks passed')

{
 const state=fixture(),wall=movements(state,1)[0]
 for(const start of [5,9]){
  for(let w=start-4;w<start;w++)log(state,w)
  const rule=review(state,start,{[wall.key]:{...state.tests[1][wall.key],max:4}})[wall.key]
  if(start===9){
   assert.equal(rule.performanceCut,'benchmark')
   assert.equal(main(state,9)[0].s,4)
  }
 }
}

// Compare like-for-like loading weeks, including the actual cycle rollover.
function prescription(state,w){
 return main(state,w).map(x=>[x.s,x.r,loadOn(x)])
}
function rollover(state,tests,reviews){
 const items=movements(state,13)
 const preview=weakReview(state,13,reviews,tests)
 return prepareBlockReview(state,17,items,items.map(x=>tests[x.key]?'test':'keep'),
  {bw:90,tests,reviews,preview},new Map()).next
}
for(const keep of [false,true]){
 const state=fixture()
 for(const start of [5,9,13,17]){
  for(let w=start-4;w<start;w++)log(state,w)
  const fresh=keep&&start>=13?{}:structuredClone(state.tests[1])
  const rules=review(state,start,fresh)
  if(start===5)continue
  assert.equal(rules[t.key].action,'Repeat')
  assert.equal(rules[t.key].preserveStage,true)
  const next=start===17?rollover(state,fresh,rules):state
  assert.deepEqual(prescription(next,start===17?1:start),prescription(state,start-4))
  assert.deepEqual(weighted(next,start===17?1:start).map(loadOn),[20,22.5])
 }
}
for(const start of [5,13]){
 const state=fixture()
 for(let w=start-4;w<start;w++)log(state,w)
 for(const w of [start-3,start-2])state.logs[w+'-'+t.tracks[0]].slow='yes'
 const rules=review(state,start,structuredClone(state.tests[1]))
 assert.equal(rules[t.key].action,'Repeat')
 assert.deepEqual(weighted(state,start).map(loadOn),[15,22.5])
 if(start===13)assert.equal(fourthChoice(state,t).action,'Repeat')
}
for(const start of [5,9,13,17]){
 const state=fixture()
 for(let w=1;w<start;w++){
  if(w>1&&w%4===1)review(state,w,structuredClone(state.tests[1]))
  log(state,w)
 }
 const row=state.logs[(start-2)+'-'+t.tracks[0]]
 row.form='no'
 if(start!==13){
  for(const tr of t.tracks)delete state.logs[(start-1)+"-"+tr]
  const schedule=()=>sessionWeek(state,start-1).flatMap(d=>d.benchmarks).find(b=>b.t.key===t.key)
  assert.equal(schedule().reason,'')
  row.discomfort=1
  assert.ok(schedule().reason)
  row.discomfort=0
 }
 const test=state.tests[1][t.key]
 assert.equal(decision(state,t,start).action,'Reduce')
 assert.equal(decision(state,t,start,{...test,max:5}).action,'Reduce')
 for(const max of [6,7]){
  const copy=structuredClone(state),fresh={[t.key]:{...test,max}}
  const rules=review(copy,start,fresh)
  assert.equal(rules[t.key].action,'Repeat','form W'+(start-2))
  if(start===13)assert.equal(fourthChoice(state,t,fresh[t.key]).action,'Repeat')
  const next=start===17?rollover(copy,fresh,rules):copy
  const loads=weighted(next,start===17?1:start).map(loadOn)
  assert.deepEqual(loads,weighted(state,start-4).map(loadOn))
  console.log('Form review',start,max,loads)
 }
 row.discomfort=1
 assert.equal(decision(state,t,start,test).action,'Reduce')
 row.discomfort=0
 state.logs[(start-2)+'-'+t.tracks.at(-1)].form='no'
 assert.equal(decision(state,t,start,test).action,'Reduce')
 row.joints='worse'
 assert.equal(decision(state,t,start,test).action,'Pause')
}
for(const start of [5,13]){
 const state=fixture()
 for(let w=start-4;w<start;w++)log(state,w)
 const easy=state.logs[(start-3)+'-'+t.tracks[0]]
 easy.easy=true
 state.logs[(start-2)+'-'+t.tracks[0]].lastRir='0'
 const run=()=>decision(state,t,start,state.tests[1][t.key]).action
 assert.equal(run(),'Repeat')
 if(start===13)assert.equal(fourthChoice(state,t).action,'Repeat')
 const copy=structuredClone(state)
 review(copy,start,structuredClone(state.tests[1]))
 assert.deepEqual(weighted(copy,start).map(loadOn),[15,22.5])
 easy.discomfort=1
 assert.equal(run(),'Condition')
 easy.discomfort=0
 easy.form='no'
 assert.equal(run(),'Condition')
 easy.form='yes'
 easy.joints='worse'
 assert.equal(run(),'Pause')
}
assert.equal(reviewHeadline(t,{action:'Repeat',delta:0}),'Repeat · no load change')
assert.equal(reviewHeadline(t,{action:'Advance',delta:2}),'Advance · +2 kg estimated total')
