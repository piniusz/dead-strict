const assert=require('node:assert/strict')
const fs=require('node:fs')
const source=['engine','workouts','sync','coach','integrations'].map(n=>fs.readFileSync('web/'+n+'.js','utf8')).join('\n')
const {defaults,testsFor,boxDay,plan,loadOn,movements,decision,compareTest,fourthChoice}=new Function(source+
 '\nreturn {defaults,testsFor,boxDay,plan,loadOn,movements,decision,compareTest,fourthChoice}')()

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
assert.equal(compareTest(a,{...a,max:7},s.c),0)
assert.equal(compareTest({...a,testRir:''},{...a,testRir:'1'},s.c),0)
assert.equal(compareTest({...a,testRir:'0'},{...a,testRir:'1'},s.c),null)
for(let w=1;w<=4;w++)log(s,w)
const id='3-'+t.tracks[0]
for(const signal of [{slow:'yes'},{complete:'no',actual:'3, 4, 4, 4'}]){
 const copy=structuredClone(s)
 Object.assign(copy.logs[id],signal)
 const rule=review(copy,5,{[t.key]:lower})[t.key]
 assert.equal(rule.action,'Reduce')
 assert.deepEqual(weighted(copy,5).map(x=>[x.s,loadOn(x)]),[[3,15],[3,22.5]])
}
assert.equal(review(s,5,{[t.key]:lower})[t.key].action,'Repeat')
for(let w=5;w<=8;w++)log(s,w)
assert.equal(review(s,9,{[t.key]:{...a,kg:5}})[t.key].action,'Reduce')
assert.deepEqual(weighted(s,9).map(x=>[x.s,loadOn(x)]),[[4,12.5],[4,20]])
for(const start of [5,13]){
 const state=fixture()
 for(let w=start-4;w<start;w++)log(state,w,w===start-2?'e':null)
 assert.equal(decision(state,t,start).action,'Repeat')
 log(state,start-3,'e')
 assert.equal(decision(state,t,start).action,'Condition')
 if(start===13)assert.equal(fourthChoice(state,t).action,'Condition')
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
console.log('Block review regression checks passed')
