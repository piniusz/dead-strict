import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {api,fixture,logweek} from './helpers/training.mjs'

// Classic step-ups compare recovered sessions at the prescribed added load.
// The optional effort check must also honor each day's measured bodyweight.
for(const effortAdjustments of [true,false]){
 let s=fixture({push:'wall',p:2,pull:'pullup',q:3})
 s.effortAdjustments=effortAdjustments
 s.weighIns={1:90,2:90.3}
 for(const w of [1,2])s=logweek(s,w,c=>{
  if(c.x.n==='Weighted pull-up')c.f.first=c.f.last='4'
 })
 const offer=plan=>api.plan(plan,3)[0].list.find(x=>x.n==='Weighted pull-up').stepUp
 assert.equal(offer(s)?.load,27.5)
 const changed=structuredClone(s),log=changed.logs['2-0-1']
 log.sets[0].setup.bw=90
 assert.match(api.measuredSetsIssue(log,true),/bodyweight/i)
 assert.equal(offer(changed),undefined)
 log.sets[0].setup.bw=90.3
 log.snapshot.reference.implement='Vest'
 for(const r of log.sets)r.setup.implement='Vest'
 assert.equal(api.measuredSetsIssue(log,true),'')
 assert.equal(offer(changed),undefined)
}
console.log('Classic step-up survives a weigh-in with both effort settings. Equipment changes and invalid sets block it.')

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
 c=>c.carryPauses={pull:true}
]){
 const copy=structuredClone(accepted)
 change(copy)
 assert.ok(!pair(copy)[1]?.stepUp,String(change))
}
const legacy=structuredClone(accepted)
legacy.pullStart=2
legacy.c.rehab=true
assert.deepEqual(pair(legacy)[1].stepUp,pair(accepted)[1].stepUp)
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

run(`
function stepReview(kind,lower=false,attempt=null){
 const state={...s,logs:{},checks:{},reviews:{}}
 const t=movements(state,1).find(t=>t.weighted)
 for(let w=1;w<=4;w++){
  if(w===3){
   const target=pair(state)[1]
   const choice=attempt?attempt.choice:kind==='decline'?'keep':kind==='base reps'?'rep':'load'
   Object.assign(state,chooseStepUp(state,target.id,target.stepUp.key,choice))
  }
  for(let i=0;i<3;i++){
   for(const c of trackItems(state,w,i)){
    if(!c.x.testKey||c.b)continue
    for(const row of c.rows)row.done=true
    c.f.first=c.f.last=String(Math.min(5,+c.x.rir+(w<3?2:0)))
    if(c.id===pull.id){
     if(attempt){
      for(const [j,row] of c.rows.entries()){
       row.reps=attempt.reps[j]
       row.value=attempt.loads[j]
      }
     }
     if(['miss','pain','form'].includes(kind))c.rows.at(-1).reps--
     if(kind==='base reps')for(const row of c.rows)row.reps=5
     if(kind==='zero')c.f.last='0'
     if(kind==='slow')c.f.slow=true
     if(kind==='form')c.f.form=true
     if(kind==='pain')Object.assign(c.f,{pain:true,location:'Elbow',painScore:'1'})
     if(kind==='below load')c.rows.at(-1).value=12.5
     if(kind==='planned load')for(const row of c.rows)row.value=15
    }
    const a=trackFeedback(c,'2027-01-0'+w)
    a.joints='ok'
    saveExercise(state,c.id,a)
   }
  }
 }
 // Deload testing can replace scheduled work in Track. Include a clean
 // manual log for every deload slot in this review fixture.
 for(const d of plan(state,4))for(const x of d.list){
  if(x.testKey&&x.s&&!state.logs[x.id])saveExercise(state,x.id,feedbackRecord(x,{complete:'yes',form:'yes',joints:'ok',slow:'no',lastRir:'4'}))
 }
 const log=state.logs[pull.id]
 if(kind!=='decline')assert.deepEqual(log.snapshot.originalTarget,{s:4,r:5,kg:15})
 const fresh={...state.tests[1][t.key],week:5,max:lower?4:6}
 const rule=decision(state,t,5,fresh)
 state.reviews[5]={[t.key]:rule}
 state.tests={...state.tests,5:{[t.key]:fresh}}
 const next=plan(state,5)[0].list[1]
 const result=[rule.action,next.s,+next.r,loadOn(next)]
 console.log(kind,lower?'lower test':'same test',verdict(log),result)
 if(attempt){
  const nextId='5-'+pull.track
  // Isolate a later rep miss at the planned load. Copying the optional
  // attempt's weights would turn the next session into a lighter day too.
  const future=feedbackRecord(pull,{workoutDate:'2027-01-08',actual:'5, 5, 5, 4',actualLoad:'15',
   complete:'no',joints:'ok',form:'yes',slow:'no',lastRir:'2'})
  delete state.logs['4-'+pull.track]
  return {result,status:pair(state)[1].status,checked:state.checks[pull.id],label:verdictLabel(log,state,pull.id),
   verdict:verdict(log,state,pull.id),streak:verdict(future,state,nextId)}
 }
 if(['pain','form'].includes(kind)){
  assert.equal(verdict(log),'Reduce')
  assert.equal(rule.action,kind==='form'?'Repeat':'Reduce')
  assert.equal(loadOn(next),kind==='form'?15:0)
 }else{
  const ignored=['miss','below load'].includes(kind)
  assert.equal(verdict(log),ignored?'Hold':'Progress')
  assert.equal(state.checks[pull.id],!ignored)
  assert.doesNotMatch(verdictLabel(log),/Reduce/)
  if(kind!=='decline'){
   const edit=feedbackRecord(pair(state)[1],{...log,slow:'yes',lastRir:'0'},log)
   assert.equal(verdict(edit),verdict(log))
   assert.equal(verdict({...edit,joints:'worse'}),'Pause')
   assert.equal(verdict({...edit,joints:''}),'Morning check')
  }
  assert.deepEqual(result,lower||kind==='below load'?['Repeat',4,4,15]:['Advance',5,3,20])
 }
}
for(const kind of ['decline','comfortable','miss','zero','slow','base reps','planned load','below load','pain','form'])stepReview(kind)
for(const kind of ['decline','miss','slow','zero','base reps'])stepReview(kind,true)

for(const lower of [false,true]){
 for(const reps of [[5,5,5,4],[3,3,3,3]]){
  const run=(choice,loads=[15,15,15,15])=>stepReview(choice==='keep'?'decline':choice,lower,{choice,reps,loads})
  const control=run('keep')
  assert.equal(control.verdict,reps[0]===5?'Repeat':'Reduce')
  assert.equal(control.status,control.verdict)
  assert.deepEqual(control.result,lower?['Reduce',3,4,10]:['Repeat',4,4,15])
  assert.equal(control.checked,false)
  if(reps[0]===5)assert.equal(control.streak,'Reduce')
  assert.deepEqual(run('rep'),control)
  assert.deepEqual(run('load'),control)
  // A missed rep on a lighter set also holds when a challenge was accepted.
  const lighter=run('rep',[12.5,12.5,12.5,12.5])
  assert.equal(lighter.verdict,'Hold')
  assert.deepEqual(lighter.result,['Repeat',4,4,15])
  assert.match(lighter.label,/Load below the prescribed weight/)
  assert.deepEqual(lighter,run('keep',[12.5,12.5,12.5,12.5]))
  for(const loads of [[17.5,17.5,17.5,17.5],[15,17.5,15,15]]){
   const excluded=run('load',loads)
   assert.equal(excluded.verdict,'Hold')
   assert.deepEqual(excluded.result,lower?['Repeat',4,4,15]:['Advance',5,3,20])
  }
 }
}
const bodyweight={...wall,s:4,r:6,originalTarget:{s:4,r:5,kg:0}}
const short=feedbackRecord(bodyweight,{actual:'5,5,5,4',modelValue:12,complete:'no',joints:'ok',form:'yes'})
assert.equal(verdict(short),'Repeat')
assert.equal(verdict({...short,actual:'3,3,3,3'}),'Reduce')
assert.equal(verdict({...short,stepUpLoads:[0,0,0,0,5]}),'Repeat')
assert.equal(verdict({...short,actual:'5,5,5,5'}),'Progress')
console.log('Planned-load misses match declined offers across review, streak and card state')
`)
