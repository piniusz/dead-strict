import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const scope=vm.createContext({console,assert,structuredClone,document:{addEventListener(){}},window:{addEventListener(){}}})
for(const file of ['engine','coach','workouts','integrations','track']){
 vm.runInContext(fs.readFileSync('web/'+file+'.js','utf8'),scope,{filename:file})
}
const app=fs.readFileSync('web/app.js','utf8')
vm.runInContext(app.slice(app.indexOf('function stepUpButton'),app.indexOf('function dayHTML')),scope)
const run=code=>vm.runInContext(code,scope)
run(`
const s={c:{...defaults,kg:90,rehab:false,q:3,stationKg:200},logs:{},checks:{},tests:{1:{}}}
for(const t of movements(s,1))s.tests[1][t.key]={week:1,max:t.weighted?6:5,kg:t.weighted?20:0,depth:12,grip:'Overhand fixed bar',bw:90}
for(const w of [1,2]){
 const cards=trackItems(s,w,0)
 for(const c of cards.filter(c=>c.x.testKey)){
  assert.ok(!c.x.stepUp)
  for(const row of c.rows)row.done=true
  c.f.first=c.f.last=String(+c.x.rir+2)
  const a=trackFeedback(c,'2027-01-0'+w)
  a.joints='ok'
  s.logs[c.id]=a
 }
}
const pair=state=>plan(state,3)[0].list.slice(0,2)
const [wall,pull]=pair(s)
console.log([wall,pull].map(x=>[x.n,x.stepUp?.load,x.s,x.r,x.note]))
assert.ok(wall.stepUp&&pull.stepUp)
assert.equal(wall.stepUp.load,null)
assert.equal(pull.stepUp.load,loadOn(pull)+2.5)
assert.equal(pull.stepUp.accepted,undefined)
assert.equal(loadOn(pull),15)
const confirm=(x,choice,state=s)=>chooseStepUp(state,x.id,x.stepUp.key,choice)
const accepted=confirm(pull,'load')
const changed=pair(accepted)[1]
assert.equal(loadOn(changed),17.5)
assert.equal(changed.r,pull.r)
assert.equal(changed.model.next,17.5)
assert.equal(trackItems(accepted,3,0).find(c=>c.id===pull.id).val,17.5)
assert.equal(loadOn(pair(s)[1]),15)
assert.equal(loadOn(pair(confirm(pull,'undo',accepted))[1]),15)
assert.equal(pair(confirm(pull,'keep'))[1].stepUp,undefined)
const reps=confirm(wall,'rep')
assert.equal(pair(reps)[0].r,+wall.r+1)
assert.ok(trackItems(reps,3,0).find(c=>c.id===wall.id).rows.every(r=>r.reps===+wall.r+1))
assert.equal(confirm(wall,'load'),null)
assert.ok(plan(accepted,4).every(d=>d.list.every(x=>!x.stepUp)))
assert.ok(plan(accepted,3)[1].list.every(x=>!x.stepUp))
const prior='2-'+pull.track
for(const fields of [{lastRir:'3'},{lastRir:''},{slow:'yes'},{discomfort:1},{form:'no'},{joints:'worse'},{joints:''},{unusual:'on'},{resumed:true},{complete:'no'}]){
 const copy=structuredClone(accepted)
 Object.assign(copy.logs[prior],fields)
 assert.equal(pair(copy)[1].stepUp,undefined,JSON.stringify(fields))
 assert.equal(confirm(pull,'load',copy),null)
}
for(const change of [
 c=>delete c.logs[prior],
 c=>c.logs[prior].snapshot.returning=true,
 c=>c.logs[prior].snapshot.rehab=true,
 c=>c.logs[prior].snapshot.grip='Rings',
 c=>c.logs['1-2-9']={aux:true,discomfort:1,joints:'ok',snapshot:{n:'Hammer curl'}},
 c=>c.readiness={'3-0':'light'},
 c=>c.checks[pull.id]=true,
 c=>c.imported={[pull.id]:{}},
 c=>c.pullStart=2,
 c=>c.c.rehab=true,
 c=>c.carryPauses={pull:true}
]){
 const copy=structuredClone(accepted)
 change(copy)
 assert.ok(!pair(copy)[1]?.stepUp,String(change))
}
const capped=structuredClone(accepted)
capped.c.stationKg=106
assert.equal(pair(capped)[1].stepUp.load,null)
assert.equal(loadOn(pair(capped)[1]),15)
assert.equal(confirm(pull,'load',capped),null)
// The Plan button opens a proposal only. Exercise the same handlers as a tap.
let state=s,draft=null,html='',buttons=[]
const read=()=>draft,esc=String,show=(_,content)=>{html=content},render=()=>{},persist=next=>{state=next;return true}
const $=()=>({close(){},querySelectorAll(){return buttons}})
const click=choice=>{
 buttons=[{dataset:{choice}}]
 reviewStepUp(pull.id)
 assert.match(html,/Week 3/)
 assert.equal(typeof buttons[0].onclick,'function')
 buttons[0].onclick()
}
assert.match(stepUpButton(pull,3,0),/Review step-up/)
reviewStepUp(pull.id)
assert.equal(state,s)
assert.ok(html.includes("Confirm +17.5 kg"))
click('load')
assert.equal(loadOn(pair(state)[1]),17.5)
click('undo')
assert.equal(loadOn(pair(state)[1]),15)
click('keep')
assert.equal(pair(state)[1].stepUp,undefined)
draft={w:3,i:0}
assert.equal(stepUpButton(pull,3,0),'')
console.log('Opt-in step-up, Track, undo, evidence, equipment and safety checks passed')
`)
