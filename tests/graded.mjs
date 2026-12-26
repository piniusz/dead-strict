import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const scope=vm.createContext({console,assert,document:{addEventListener(){}},window:{addEventListener(){}}})
for(const file of ['engine','coach','workouts','integrations','track']){
 vm.runInContext(fs.readFileSync('web/'+file+'.js','utf8'),scope,{filename:file})
}
const run=code=>vm.runInContext(code,scope)
run(`
const s={c:{...defaults,q:3,stationKg:200},logs:{},checks:{},tests:{1:{}}}
for(const t of movements(s,1))s.tests[1][t.key]={week:1,max:7,kg:t.weighted?30:0,depth:12,grip:'Overhand fixed bar',bw:99}
const lifts=w=>plan(s,w).flatMap(d=>d.list).filter(x=>x.testKey)
function record(x,loss=0,skip=false,stop=''){
 const rows=Array.from({length:x.s},(_,i)=>({done:!skip||i<x.s-1,reps:+x.r-(i===x.s-1?loss:0),value:Math.abs(x.model?.next??loadOn(x))}))
 const a=trackFeedback({rows,x,depth:x.model?.kind==='depth',target:+x.r,f:{last:loss?'2':'4',first:'2',stop}},'2027-01-01')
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
for(const pressOnly of [false,true]){
 s.c.pull=pressOnly?'none':'pullup'
 s.logs={}
 s.reviews={}
 for(const w of [1,2,3])for(const x of lifts(w))if(x.s)record(x,w===3?1:0)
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
  assert.equal(pulls.length,pressOnly?0:2)
  assert.ok(pulls.every(x=>loadOn(x)>0))
  for(const x of work)if(x.s)record(x)
 }
}

// Exercise the actual review and the resulting prescriptions, including the final wave.
function block(pressOnly,events,start=1){
 s.c.pull=pressOnly?'none':'pullup'
 s.logs={}
 s.reviews={}
 s.tests={1:s.tests[1]}
 if(start===9)s.tests[9]=Object.fromEntries(Object.entries(s.tests[1]).map(([k,a])=>[k,{...a,week:9}]))
 for(let w=start;w<start+3;w++){
  for(const x of lifts(w)){
   if(!x.s)continue
   const event=events[w]
   const a=record(x,event==='small'?1:0,event==='skip','Time')
   if(event==='large'||event==='pain'){
    let left=start===9?Math.min(3,x.s*x.r):3
    a.actual=Array.from({length:x.s},()=>{
     const loss=Math.min(left,+x.r)
     left-=loss
     return +x.r-loss
    }).join(', ')
    assert.equal(left,0)
    a.complete='no'
    a.lastRir='2'
    if(event==='pain')a.discomfort=1
    assert.equal(verdict(a,s,x.id),'Reduce')
   }
   if(event==='form')a.form='no'
  }
 }
 const next=start+4
 const rules=Object.fromEntries(movements(s,start).map(t=>[t.key,decision(s,t,next)]))
 s.reviews[next]=rules
 const actions=[...new Set(Object.values(rules).map(r=>r.action))]
 const work=lifts(next)
 if(!['form','pain'].includes(events[3])){
  const pulls=work.filter(x=>x.n==='Weighted pull-up')
  assert.equal(pulls.length,pressOnly?0:2)
  assert.ok(pulls.every(x=>x.s>0&&loadOn(x)>0))
  assert.equal(work.filter(x=>x.n.includes('HSPU')&&x.s>=2).length,start===9?2:3)
 }
 if(Object.values(events).includes('large')){
  assert.ok(strain(s,start).flagged.length>0)
  assert.equal(strain(s,start,start+3,true).flagged.length,0)
 }
 return actions
}
for(const pressOnly of [false,true]){
 for(const events of [{2:'skip'},{3:'skip'},{2:'small'}])
  assert.deepEqual(block(pressOnly,events),['Advance'])
 for(const events of [{3:'large'},{2:'large',3:'large'}])
  assert.deepEqual(block(pressOnly,events),['Repeat'])
 for(const event of ['pain','form'])
  assert.deepEqual(block(pressOnly,{3:event}),[pressOnly?'Reduce':'Condition'])
}
assert.deepEqual(block(false,{10:'large',11:'large'},9),['Hold'])
s.logs={}
s.reviews={}
s.tests={1:s.tests[1]}
const modeled=lifts(1).find(x=>x.model)
assert.ok(modeled)
record(modeled,1)
const kept=lifts(2).find(x=>x.track===modeled.track)
assert.equal(kept.model.next,modeled.model.next)
assert.doesNotMatch(kept.note,/Calibration set first/)
console.log('Graded misses, interruptions, review decisions, retained loads and calibration cues passed')
`)
