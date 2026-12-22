import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const scope=vm.createContext({console,assert,document:{addEventListener(){}},window:{addEventListener(){}}})
for(const file of ['engine','coach','workouts','integrations','track']){
 vm.runInContext(fs.readFileSync('web/'+file+'.js','utf8'),scope,{filename:file})
}
const run=code=>vm.runInContext(code,scope)
run(`
const s={c:{...defaults,rehab:false,q:3,stationKg:200},logs:{},checks:{},tests:{1:{}}}
for(const t of movements(s,1))s.tests[1][t.key]={week:1,max:7,kg:t.weighted?30:0,depth:12,grip:'Overhand fixed bar',bw:99}
const lifts=w=>plan(s,w).flatMap(d=>d.list).filter(x=>x.testKey)
function record(x,loss=0,skip=false,stop=''){
 const rows=Array.from({length:x.s},(_,i)=>({done:!skip||i<x.s-1,reps:+x.r-(i===x.s-1?loss:0),value:0}))
 const a=trackFeedback({rows,x,target:+x.r,f:{last:loss?'2':'4',first:'2',stop}},'2027-01-01')
 a.joints='ok'
 return s.logs[x.id]=a
}
const first=lifts(1)[0],miss=record(first,1)
assert.equal(verdict(miss),'Repeat')
for(const [fields,want] of [[{form:'no'},'Reduce'],[{discomfort:5},'Pause'],[{joints:'worse'},'Pause'],[{joints:''},'Morning check'],[{actual:'3,3,0'},'Reduce'],[{actual:'3,2,2'},'Reduce']]){
 assert.equal(verdict({...miss,...fields}),want)
}
const second=lifts(2)[0]
assert.equal(dose(first),dose(second))
assert.equal(verdict(record(second,0,true,'Failed')),'Reduce')
assert.equal(verdict(record(second,0,true,'Time')),'Hold')
const third=lifts(3)[0]
assert.equal(dose(first),dose(third))
assert.equal(verdict(record(third,1),s,third.id),'Reduce')
record(second)
assert.equal(verdict(s.logs[third.id],s,third.id),'Repeat')
delete s.logs[third.id]
assert.notEqual(dose(lifts(3)[0]),dose(first))
record(second,1)
assert.ok(lifts(3)[0].s<first.s)
for(const rehab of [false,true]){
 s.c.rehab=rehab
 s.logs={}
 s.reviews={}
 for(const w of [1,2,3])for(const x of lifts(w))if(x.s&&!x.rehab)record(x,w===3?1:0)
 assert.equal(strain(s,1).flagged.length,0)
 const rules={}
 for(const t of movements(s,1)){
  assert.equal(reviewEvidence(s,t,5).failed,false)
  const rule=rules[t.key]=decision(s,t,5)
  assert.ok(!['Condition','Reduce'].includes(rule.action))
 }
 s.reviews[5]=rules
 for(const w of [5,6,7]){
  const work=lifts(w)
  const presses=work.filter(x=>x.n.includes('HSPU'))
  assert.equal(presses.length,3)
  assert.ok(presses.every(x=>x.s>=2))
  const pulls=work.filter(x=>x.n==='Weighted pull-up')
  assert.equal(pulls.length,rehab?0:2)
  assert.ok(pulls.every(x=>loadOn(x)>0))
  for(const x of work)if(x.s&&!x.rehab)record(x)
 }
}
`)
