const assert=require('node:assert/strict')
const fs=require('node:fs')
const src=k=>fs.readFileSync('web/'+k+'.js','utf8')
const fixture=fs.readFileSync('scripts/test-coaching.cjs','utf8').split('function fixture')[1].split('for(const days of [3,4])')[0]
new Function('assert',src('engine')+'\n'+src('workouts')+'\n'+src('review').replace("$('#insights').onclick=()=>trainingReview()","")+'\nfunction fixture'+fixture+'\n'+String.raw`
const esc=String
const sample=()=>fixture({rehab:false,stationKg:210,vestLimit:15,q:3})
function report(s,t,w,extra={}){
 return record(s,w,...t.tracks[0].split('-').map(Number),extra)
}
const s=sample(),ts=movements(s),wall=ts.find(t=>t.name==='Wall HSPU partials'),pull=ts.find(t=>t.weighted)
const shallow=ts.find(t=>boxDay(t)==='volume'),deep=ts.find(t=>boxDay(t)==='strength')
const find=(s,l,w=1)=>detectWeakPoints(s,w).find(f=>f.limiter===l)
assert(stickingOptions({n:pull.name}).includes('Grip'))
assert(!stickingOptions({n:wall.name}).includes('Grip'))
for(const w of [1,4])report(s,pull,w,{sticking:'Grip'})
assert(!find(s,'Grip'))
report(s,pull,2,{sticking:'Grip'})
assert.equal(find(s,'Grip').candidates[0].focus,'grip')
report(s,pull,5,{sticking:'Grip'})
assert(find(s,'Grip',5))
for(const w of [1,2])report(s,wall,w,{sticking:'Lockout'})
const r=()=>({[wall.key]:{action:'Advance',focus:'none',stage:1}})
const blank=JSON.stringify(s)
const preview=weakReview(s,1,r(),{})
assert.equal(JSON.stringify(s),blank)
const f=preview.findings.find(f=>f.limiter==='Lockout')
assert.equal(f.confidence,'Medium')
const cable=f.candidates.find(c=>c.index===1),db=f.candidates.find(c=>c.index===2)
assert(cable&&db)
assert.match(weakPanel(s,1,preview,new Map()),/Keep plan/)
const ctrl=structuredClone(s)
ctrl.reviews[5]=r();ctrl.tests[5]={}
weakCommit(ctrl,5,preview,new Map())
assert(!ctrl.accessories)
assert.equal(ctrl.reviews[5][wall.key].focus,'none')
const picked=new Map([[weakId(f),weakChoiceId(db)]])
s.reviews[5]=r();s.tests[5]={}
weakCommit(s,5,preview,picked)
assert.equal(slotChoice(s,db.slot,db.i,5),2)
assert.equal(slotChoice(s,db.slot,db.i,9),0)
const doseList=(s,w)=>plan(s,w).flatMap(d=>d.list.filter(x=>x.slot).map(x=>[x.slot,x.s,x.r,x.rir,x.rest]))
for(let w=5;w<=8;w++)assert.deepEqual(doseList(s,w),doseList(ctrl,w))
assert.equal(weakMemory(s,5).trials[0].outcome,'Inconclusive')
for(const w of [5,6]){
 report(s,wall,w)
 const j=plan(s,w)[db.i].list.findIndex(x=>x.n===db.name)
 assert(j>=0);record(s,w,db.i,j)
}
const m=weakMemory(s,5)
assert.equal(m.trials[0].outcome,'Improved',JSON.stringify(m))
s.athleteMemory=m
const next=sample()
Object.assign(next,carryModels(s))
for(const w of [1,2])report(next,wall,w,{sticking:'Lockout'})
assert.equal(find(next,'Lockout').candidates[0].index,2)
for(const w of [1,2])report(next,deep,w,{location:'Elbow',discomfort:1})
assert.equal(find(next,'Lockout').candidates[0].index,2)
for(const w of [1,2])report(next,deep,w,{location:'Shoulder',discomfort:1})
assert(find(next,'Lockout').candidates.every(p=>!p.name.includes('Overhead')))
const fatigue=sample()
for(const w of [1,2])report(fatigue,wall,w,{actual:'2,2,2',firstRir:'3',lastRir:'1',snapshot:{n:wall.name,s:3,r:2}})
assert(find(fatigue,'fatigue-drop'))
fatigue.logs['2-'+wall.tracks[0]].actual='2,2,1'
assert(!find(fatigue,'fatigue-drop'))
const cross=sample()
const fresh={}
for(const t of [wall,shallow,deep]){
 const a=cross.tests[1][t.key]
 fresh[t.key]={...a,date:'2026-10-01',...(t===shallow?{max:a.max+1,vest:5}:{})}
}
const rules=Object.fromEntries(ts.map(t=>[t.key,{action:'Advance'}]))
let view=weakReview(cross,1,rules,fresh)
assert.deepEqual(view.findings.map(f=>f.limiter).sort(),['deep-lag','wall-transfer'])
fresh[wall.key].depth=7
assert(!weakReview(cross,1,rules,fresh).findings.some(f=>f.limiter==='wall-transfer'))
assert(!weakReview(cross,1,rules,{}).findings.length)
const last=sample()
for(const w of [13,14])report(last,wall,w,{sticking:'Lockout'})
const closing=weakReview(last,13,r(),{})
const again=sample()
Object.assign(again,carryModels(last));again.reviews[1]=r()
weakCommit(again,1,closing,picked)
assert.equal(again.athleteMemory.trials[0].cycle,1)
assert.equal(again.athleteMemory.trials[0].start,1)
assert.equal(slotChoice(again,db.slot,db.i,1),2)
const pending=sample()
for(const w of [1,2])report(pending,wall,w,{sticking:'Bottom',joints:''})
assert(!find(pending,'Bottom').candidates.length)
const risky=structuredClone(s)
risky.athleteMemory=structuredClone(preview.memory)
risky.athleteMemory.trials=[{...m.trials[0],outcome:null}]
const arm=Object.values(risky.logs).find(a=>a.snapshot.n===db.name)
arm.discomfort=2;arm.location='Elbow'
assert(!carryModels(risky).athleteMemory.irritants.includes(db.name))
arm.discomfort=3
assert.equal(weakMemory(risky,5).trials[0].outcome,'Joint concern')
assert(carryModels(risky).athleteMemory.irritants.includes(db.name))
const missing=structuredClone(s)
missing.athleteMemory.trials=[{...m.trials[0],outcome:null,rirSignal:true,limiter:'fatigue-drop'}]
assert.equal(weakMemory(missing,5).trials[0].outcome,'Inconclusive')
for(const start of [5,9]){
 const stage=sample()
 for(const w of [start,start+1])report(stage,wall,w,{sticking:'Lockout'})
 const draft=weakReview(stage,start,r(),{})
 stage.reviews[start+4]=r()
 weakCommit(stage,start+4,draft,picked)
 assert.equal(slotChoice(stage,db.slot,db.i,start+4),2)
 assert.equal(slotChoice(stage,db.slot,db.i,start+7),0)
}
console.log('Memory checks passed for detection, vetoes, consent, dose preservation, follow-up, ranking and rollover')
`)(assert)
