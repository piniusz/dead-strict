const assert = require('node:assert/strict')
const engine = require('fs').readFileSync('web/engine.js','utf8')
const {goals,defaults,make} = new Function(engine+';return {goals,defaults,make}')()
let n=0
for(let push of Object.keys(goals.push))for(let pull of Object.keys(goals.pull)){
 if(push==='none'&&pull==='none')continue
 for(let p=1;p<Math.max(2,goals.push[push].length);p++)
 for(let q=1;q<Math.max(2,goals.pull[pull].length);q++)
 for(let arms of [true,false])for(let days of [2,3,4])for(let w=1;w<=4;w++){
 if(days===4&&(push==='none'||pull==='none'))continue
 let plan=make({...defaults,push,pull,p,q,days,arms},w)
 assert.equal(plan.length,days)
 for(let day of plan){
 assert(day.title&&day.list.length>0&&day.time>0)
 for(let x of day.list){
 assert(x.n&&x.r&&!x.n.includes('undefined'))
 if(!arms)assert(!/curl|pressdown/i.test(x.n))
 assert(!/rehab|cable pulldown|assisted ring pull|assisted bar pull/i.test(x.n))
 if(w===4)assert(!/lateral raise|curl|pressdown|ring push-up/i.test(x.n))
 }
 }
 n++
 }}
console.log(n,'weekly configurations passed')
// Use a verified test rig in synthetic loaded examples. Unverified stations
// are deliberately exercised by the coaching scenarios.
defaults.stationKg=200
const pressing={...defaults,pull:'none'}
const {plan:adaptive,dose}=new Function(engine+';return {plan,dose}')()
const good={complete:'yes',slow:'no',form:'yes',joints:'ok'}
let logs={},s={c:pressing,logs}
const target=w=>adaptive(s,w).map(d=>dose(d.list[0]))
assert.deepEqual(target(1),['4 × 1','3 × 4','3 × 3'])
assert.deepEqual(target(2),['5 × 1','3 × 5','4 × 3'])
for(let w=1;w<=3;w++)for(let i=0;i<3;i++)logs[w+'-'+i+'-0']=good
assert.deepEqual(target(2),['5 × 1','3 × 5','4 × 3'])
assert.deepEqual(target(3),['3 × 2','3 × 6','3 × 4'])
assert.deepEqual(target(4),['2 × 1','2 × 4','2 × 3'])
assert.deepEqual(target(5),['4 × 2','4 × 5','4 × 4'])
for(const [change,expect] of [[{slow:'yes'},'4 × 1'],[{form:'no'},'3 × 1'],[{joints:''},'4 × 1'],[{joints:'worse'},'0 × Hold']]){
 logs['1-0-0']={...good,...change}
 assert.equal(target(2)[0],expect)
 assert.equal(target(2)[1],'3 × 5')
}
let count=0
for(const push in goals.push)for(const pull in goals.pull){
 if(push==='none'&&pull==='none')continue
 for(let p=1;p<Math.max(2,goals.push[push].length);p++)
 for(let q=1;q<Math.max(2,goals.pull[pull].length);q++)
 for(let arms of [true,false])for(let days of [2,3,4])for(let w=1;w<=16;w++){
 if(days===4&&(push==='none'||pull==='none'))continue
 let c={...defaults,push,pull,p,q,days,arms}
 const week=adaptive({c,logs:{}},w)
 assert.equal(week.length,days)
 for(const d of week){
 assert(d.list.length&&d.time>0)
 for(const x of d.list){
 assert(x.n&&x.r&&!String(x.r).includes('NaN'))
 if(!arms)assert(!/curl|pressdown/i.test(x.n))
 assert(!/rehab|cable pulldown|assisted ring pull|assisted bar pull/i.test(x.n))
 if(w%4===0)assert(!/lateral raise|curl|pressdown|ring push-up/i.test(x.n))
 }}
 count++
 }}
console.log(count,'adaptive weeks passed')
const {testsFor,calibrated}=new Function(engine+';return {testsFor,calibrated}')()
let cases=0
for(const push in goals.push)for(const pull in goals.pull){
 if(push==='none'&&pull==='none')continue
 for(let p=1;p<Math.max(2,goals.push[push].length);p++)
 for(let q=1;q<Math.max(2,goals.pull[pull].length);q++)
 for(let arms of [true,false])for(let days of [2,3,4]){
 if(days===4&&(push==='none'||pull==='none'))continue
 const c={...defaults,push,pull,p,q,days,arms}
 const items=testsFor(c)
 const tests={1:Object.fromEntries(items.map(t=>[t.key,{max:t.seconds?10:8,...(t.weighted?{grip:'Overhand fixed bar'}:{}),date:'2026-12-01'}]))}
 for(const d of adaptive({c,tests,logs:{}},1))for(const x of d.list){
 assert(!x.untested)
 if(x.id)assert.equal(x.r,String(x.r).endsWith('s')?'5s':x.n==='Box HSPU'&&x.note.includes('cm deficit')&&x.basis.startsWith('Volume')?5:4)
 }
 cases++
 }}
const items=testsFor(pressing)
assert.equal(items.length,3)
const measured={c:pressing,logs:{},tests:{1:Object.fromEntries(items.map((t,i)=>[t.key,{max:[2,7,5][i]}])),5:{[items[0].key]:{max:3}}}}
const doses=w=>adaptive(measured,w).map(d=>dose(d.list[0]))
assert.deepEqual(doses(1),['3 × 1','2 × 5','2 × 3'])
measured.logs['1-1-0']=good
assert.deepEqual(doses(5),['3 × 2','3 × 5','3 × 3'])
assert.deepEqual(doses(1),['3 × 1','2 × 5','2 × 3'])
assert.deepEqual(calibrated(10,true),[[6,'5s'],[5,'6s'],[6,'6s']])
console.log(cases,'test setups passed')
const projected={c:pressing,logs:{},tests:{1:Object.fromEntries(items.map((t,i)=>[t.key,{max:[3,8,6][i]}]))}}
const forecast=w=>adaptive(projected,w,true).map(d=>dose(d.list[0]))
for(const start of [1]){
 assert.deepEqual(forecast(start),['4 × 1','3 × 5','3 × 3'])
 assert.deepEqual(forecast(start+1),['5 × 1','4 × 5','4 × 3'])
 assert.deepEqual(forecast(start+2),['3 × 2','3 × 6','3 × 4'])
 assert.deepEqual(forecast(start+3),['2 × 1','2 × 5','2 × 3'])
}
for(const [change,expect] of [[{slow:'yes'},'4 × 1'],[{form:'no'},'2 × 1'],[{joints:''},'4 × 1'],[{joints:'worse'},'0 × Hold']]){
 projected.logs['1-0-0']={...good,...change}
 assert.equal(forecast(3)[0],expect)
 assert.equal(forecast(3)[2],'3 × 4')
}
for(const pull of ['chin','pullup'])for(const days of [2,3,4]){
 const c={...defaults,kg:100,pull,q:3,days,rehab:false}
 const all=testsFor(c)
 const pulls=all.filter(t=>/chin-up|pull-up/.test(t.name))
 assert.equal(pulls.length,1)
 const instance={c,logs:{},tests:{1:{[pulls[0].key]:{max:6,kg:20,grip:'Overhand fixed bar'}}}}
 const week=w=>adaptive(instance,w,true).flatMap(d=>d.list).filter(x=>x.testKey===pulls[0].key)
 assert.equal(week(1).length,days===3?3:2)
 assert.equal(week(1)[0].note,'Volume · +15 kg · Overhand fixed bar')
 assert.equal(week(1).at(-1).note,'Strength · +22.5 kg · Overhand fixed bar')
 for(const w of [1,5,9])for(const [i,x] of week(w).entries()){
 assert.equal(new Set([w,w+1,w+2].map(n=>dose(week(n)[i]))).size,3)
 assert.match(week(w+3)[i].note,/No added load/)
 }
}
console.log('Projection, feedback and single weighted test checks passed')
const {decision,reviewEvidence,movements,activeStart,bodyAt}=new Function(engine+';return {decision,reviewEvidence,movements,activeStart,bodyAt}')()
const testConfig=(c,max=6)=>({c,week:1,checks:{},logs:{},reviews:{},tests:{1:Object.fromEntries(testsFor(c).map(t=>[t.key,{max:t.seconds?10:max,kg:t.weighted?20:undefined,...(/^Weighted (pull-up|chin-up)/.test(t.name)?{grip:'Overhand fixed bar'}:{}),bw:c.kg,date:'2026-12-01'}]))}})
const wPlan=testConfig({...defaults,kg:100,push:'none',pull:'chin',q:3,rehab:false})
const [lift]=movements(wPlan)
const launch=(s,n,results={})=>{
 s.reviews[n]=Object.fromEntries(movements(s).map(t=>[t.key,decision(s,t,n,results[t.key])]))
 s.tests[n]=results
 assert.equal(activeStart(s),n)
}
for(const n of [1,2])wPlan.logs[n+'-1-0']=good
assert.equal(decision(wPlan,lift,5).action,'Repeat')
wPlan.logs['1-0-0']=good
wPlan.logs['2-2-0']=good
assert.equal(decision(wPlan,lift,5).action,'Advance')
assert.equal(decision(wPlan,lift,5,{max:5,kg:20,grip:'Overhand fixed bar'}).action,'Advance')
const oldDose=adaptive(wPlan,1)
launch(wPlan,5,{[lift.key]:{max:7,kg:20,bw:100,grip:'Overhand fixed bar'}})
assert.deepEqual(oldDose,adaptive(wPlan,1))
assert.equal(adaptive(wPlan,5)[0].list[0].note,'Volume · +22.5 kg · Overhand fixed bar')
wPlan.weighIns={6:102.5}
assert.equal(adaptive(wPlan,6)[0].list[0].note,'Volume · +20 kg · Overhand fixed bar')
wPlan.logs['5-0-0']={...good,joints:'worse'}
assert(adaptive(wPlan,5)[2].list[0].paused)
assert.equal(decision(wPlan,lift,9).action,'Pause')
wPlan.logs['6-0-0']={...good,resumed:true}
assert(!adaptive(wPlan,7)[2].list[0].paused)
assert.equal(decision(wPlan,lift,9).action,'Repeat')
launch(wPlan,9)
launch(wPlan,13)
assert.equal(adaptive(wPlan,13)[0].list[0].r,4)
assert.equal(adaptive(wPlan,14)[0].list[0].r,4)
assert.equal(adaptive(wPlan,16)[0].list[0].s,2)
const wall=testConfig(pressing,3),[wallT]=movements(wall)
for(const n of [1,2])wall.logs[n+'-0-0']={...good,snapshot:{s:4,r:1}}
assert(!reviewEvidence(wall,wallT,5).eligible)
launch(wall,5)
for(const n of [6,7])wall.logs[n+'-0-0']={...good,standardSet:'on',actual:'2,2,2,2',modelValue:12,snapshot:{s:4,r:2}}
assert(reviewEvidence(wall,wallT,9).eligible)
launch(wall,9,{[wallT.key]:{max:2,depth:11}})
assert.equal(wall.reviews[9][wallT.key].action,'New setup')
assert.match(adaptive(wall,9)[0].list[0].note,/11 cm/)
assert.match(adaptive(wall,1)[0].list[0].note,/12 cm/)
assert.equal(dose(adaptive(wall,9)[0].list[0]),'3 × 1')
const planche=testConfig({...defaults,push:'planche',p:1,pull:'none'})
assert.equal(movements(planche).length,1)
assert.deepEqual([1,2,3].map(w=>dose(adaptive(planche,w,true)[0].list[0])),['6 × 5s','5 × 6s','6 × 6s'])
let checked=0
for(const push in goals.push)for(const pull in goals.pull){
 if(push==='none'&&pull==='none')continue
 for(let p=1;p<Math.max(2,goals.push[push].length);p++)
 for(let q=1;q<Math.max(2,goals.pull[pull].length);q++)
 for(let arms of [true,false])for(let days of [2,3,4]){
 if(days===4&&(push==='none'||pull==='none'))continue
 const s=testConfig({...defaults,push,pull,p,q,days,arms})
 for(let w=1;w<=16;w++){
 const ds=adaptive(s,w)
 assert.equal(ds.length,days)
 for(const d of ds){
 assert(Number.isFinite(d.time))
 assert(d.list.length)
 for(const x of d.list){
 assert(x.n&&x.r&&!String(x.r).includes('NaN')&&!x.untested)
 if(!arms)assert(!/curl|pressdown/i.test(x.n))
 assert(!/rehab|cable pulldown|assisted ring pull|assisted bar pull/i.test(x.n))
 if(x.id)assert(x.steps.length===3&&x.s>0)
 }}
 checked++
 }
 }}
console.log(checked,'rolling week forecasts plus review, retest, depth, weight, pause and conditioning checks passed')
const workouts=require('fs').readFileSync('web/workouts.js','utf8')
const {sessionWeek,liftScript}=new Function(engine+'\n'+workouts+'\nfunction previewing(s,w){return blockStart(w)>activeStart(s)}; return {sessionWeek,liftScript}')()
const hspu=testConfig(pressing)
const days4=sessionWeek(hspu,4)
assert.equal(days4[0].practice[0].s,2)
assert.equal(days4[1].benchmarks[0].t.name,'Box HSPU')
assert.deepEqual(days4[2].benchmarks.map(x=>x.t.name),['Wall HSPU partials','Box HSPU'])
assert(days4[2].list[0].replaced)
assert(sessionWeek(hspu,12).every(d=>!d.benchmarks.length))
assert.equal(sessionWeek(hspu,16).flatMap(d=>d.benchmarks).length,3)
const workWeeks=[1,2,3,4]
const script=liftScript(hspu,workWeeks).script
assert.match(script,/TestWallHSPUPartials: Handstand Push Up, Bodyweight \/ 1x1\+ 540s/)
assert.equal((script.match(/Test(?:Volume|Deep)BoxHSPU:/g)||[]).length,2)
assert.equal((script.match(/^# Week/gm)||[]).length,4)
assert.match(liftScript(planche,workWeeks).script,/1x1 10s\+\|300s/)
const pullState=testConfig({...defaults,kg:100,push:'none',pull:'chin',q:3,rehab:false})
const pullScript=liftScript(pullState,workWeeks).script
assert.match(pullScript,/4x4 15kg 180s/)
assert.match(pullScript,/1x5-8 20kg 300s/)
assert.equal((pullScript.match(/TestWeightedChinUp:/g)||[]).length,1)
hspu.logs['1-0-0']={...good,joints:'worse'}
assert(!liftScript(hspu,[4]).script.includes('TestWall'))
let exportsChecked=0
for(const push in goals.push)for(const pull in goals.pull){
 if(push==='none'&&pull==='none')continue
 for(let p=1;p<Math.max(2,goals.push[push].length);p++)
 for(let q=1;q<Math.max(2,goals.pull[pull].length);q++)
 for(let arms of [true,false])for(let days of [2,3,4]){
 if(days===4&&(push==='none'||pull==='none'))continue
 const s=testConfig({...defaults,push,pull,p,q,days,arms})
 const exportData=liftScript(s,Array.from({length:16},(_,i)=>i+1))
 const lines=exportData.script.split('\n').filter(l=>l&&l[0]!=='/'&&l[0]!=='#')
 assert.equal(exportData.total,lines.length)
 for(const line of lines){
 assert.match(line,/^[A-Za-z0-9]+: [A-Za-z ]+, (Bodyweight|Cable|Dumbbell) \/ \d+x\d+(-\d+|\+)?( [0-9.]+kg)? (\d+s\+?\|)?\d+s \/ warmup: none$/)
 assert(!line.includes('undefined'))
 if(!arms)assert(!/HammerCurl|CablePressdown/.test(line))
 }
 for(const day of exportData.script.split('## ')){
 const names=day.split('\n').filter(l=>l.includes(' / warmup:')).map(l=>l.split(' / ')[0])
 assert.equal(names.length,new Set(names).size,day.slice(0,800))
 }
 exportsChecked++
 }}
console.log(exportsChecked,'full roadmap exports passed')
const syncSource=require('fs').readFileSync('web/sync.js','utf8')
const {boxDose,syncRows}=new Function(engine+'\n'+syncSource+'\nreturn {boxDose,syncRows}')()
const box=testConfig({...pressing,vestStep:2,vestLimit:20})
const [,volume,deep]=movements(box)
box.tests[1][volume.key]={max:12,vest:0,bw:99}
box.tests[1][deep.key]={max:8,vest:0,bw:99}
const calc=(t,a)=>boxDose(box,t,5,{max:10,vest:4,bw:99,...a})
assert.equal(calc(volume).rate,2.5)
assert.equal(calc(deep).rate,2.5)
assert.equal(calc(volume,{bw:102}).rate,2.5)
assert.equal(calc(deep,{max:9}).increase,2)
box.c.vestStep=20
assert.equal(calc(deep,{max:20}).increase,0)
for(const [t,min,max] of [[volume,5,8],[deep,3,5]]){
 for(let n=2;n<20;n++)for(const [,r] of calc(t,{max:n}).steps)assert(r>=min&&r<=max)
}
const m=liftScript(box,[5,6,7,8]).manifest
const firstBox=m.find(x=>x.n==='Box HSPU')
const history=(x,sets)=>({text:'2026-12-01T10:00:00Z / program: "Setform test" / dayName: "'+x.day+'" / week: '+x.week+' / dayInWeek: 2 / exercises: {\n  '+x.label+': '+x.name+', Bodyweight / '+sets+' / warmup: 1x2 / target: 3x8\n}'})
const record=history(firstBox,'2x6 2kg, 1x5 2kg')
const rows=syncRows([record,record],m,box)
assert.equal(rows.length,1)
assert.equal(rows[0].data.actual,'6, 6, 5')
assert.equal(rows[0].w,5)
assert.equal(rows[0].data.joints,undefined)
assert.equal(syncRows([record],[...m,firstBox],box).length,0)
assert.equal(syncRows([record],m,{logs:{[firstBox.id]:good}}).length,0)
assert.equal(syncRows([record],m,{imported:{[firstBox.id]:{}}}).length,0)
const retest=m.find(x=>x.test&&x.n==='Box HSPU')
assert.equal(syncRows([history(retest,'1x9 2kg')],m,box)[0].data.vest,2)
console.log('Box calibration and history import checks passed')
const {fourthChoice,report}=new Function(engine+'\n'+workouts+'\n'+require('fs').readFileSync('web/coach.js','utf8')+'\n'+require('fs').readFileSync('web/review.js','utf8').replace("$('#insights').onclick=()=>trainingReview()","")+'\nfunction esc(s){return String(s)};return {fourthChoice,report:movementReport}')()
const adaptiveCycle=testConfig(pressing)
const [partial,vol,strong]=movements(adaptiveCycle)
const cycle=adaptiveCycle
cycle.tests[1][partial.key].max=2
cycle.tests[1][vol.key].max=8
cycle.tests[1][strong.key].max=5
assert.equal(fourthChoice(cycle,vol).action,'Hold')
for(const n of [9,10]){
 cycle.logs[n+'-0-0']={...good}
 cycle.logs[n+'-1-0']={...good,actual:'5,5,5'}
 cycle.logs[n+'-2-0']={...good,slow:'yes'}
}
assert.equal(fourthChoice(cycle,vol).action,'Build')
assert.equal(fourthChoice(cycle,strong).action,'Repeat')
cycle.logs['11-0-0']={...good,joints:'worse'}
assert.equal(fourthChoice(cycle,partial).action,'Pause')
assert.match(report(cycle,vol,9),/Provisional · Build/)
assert.match(report(cycle,vol,9),/15 \/ 15/)
cycle.tests[5]={[vol.key]:{max:8}}
cycle.tests[9]={[vol.key]:{max:8}}
assert.equal(fourthChoice(cycle,vol).action,'Repeat')
launch(cycle,13)
const fourth=adaptive(cycle,13)
assert(fourth[0].list[0].paused)
assert.equal(fourth[1].list[0].r,5)
assert.equal(fourth[2].list[0].r,3)
assert.equal(fourth[2].list[0].rir,2)
assert.doesNotMatch(liftScript(cycle,[13,14,15,16]).script,/Controlled descent/)
assert(!liftScript(cycle,[13,14,15,16]).script.includes('TestWall'))
console.log('Mixed adaptive choices, recovery gates, review graph and export passed')
{
 const api=new Function(engine+'\n'+workouts+'\n'+require('fs').readFileSync('web/review.js','utf8').replace("$('#insights').onclick=()=>trainingReview()","")+'\nfunction localDate(){return "2026-12-15"} function needsLiftUpdate(){return false} function esc(a){return String(a)} function previewing(){return false} return {coachPanel,strain,proposalList,chooseProposal,canSwitch,decision,compareTest,workload,boxDay,plan,bench,verdict,transitionRule}')()
 const s=testConfig({...defaults,block:0,handHeight:22,wallLimit:22,rehab:false,q:3})
 const items=movements(s),main=items[0],boxes=items.filter(api.boxDay)
 assert.equal(boxes.length,2)
 const record=(t,w,extra={})=>{
  const [i,j]=t.tracks[0].split('-')
  const x=api.plan(s,w)[i].list[j]
  s.logs[w+'-'+t.tracks[0]]={...good,standardSet:'on',actualLoad:'0',modelValue:0,actual:Array(x.s).fill(x.r).join(','),snapshot:{n:x.n,s:x.s,r:x.r,note:x.note},...extra}
 }
 assert.match(api.coachPanel(s,1),/Goal paths/)
 assert.equal(api.verdict({...good,lastRir:'0'}),'Repeat')
 for(const t of [main,...boxes])for(const w of [1,2])record(t,w)
 assert(api.canSwitch(s,boxes[0],5))
 const box=boxes[0],test={max:7,wallSlot:api.boxDay(box),wallDeficit:11}
 assert.equal(api.decision(s,box,5,test).action,'Transition')
 const old=liftScript(s,[1,2,3,4]).script
 s.tests[5]={[box.key]:test}
 assert.equal(liftScript(s,[1,2,3,4]).script,old)
 assert.equal(movements(s,5).filter(t=>t.wallSlot).length,1)
 assert(api.plan(s,5).flatMap(d=>d.list).some(x=>x.n==='Deficit wall HSPU'))
 assert.match(api.coachPanel(s,5),/Wall benchmark/)
 delete s.tests[5]
 for(const w of [1,2])record(main,w,{location:'Elbow',side:'Left',discomfort:'3',sticking:'Bottom',actual:'1,1'})
 assert(!api.canSwitch(s,box,5))
 assert.equal(api.strain(s,1).areas[0].days,2)
 assert.equal(api.workload(s,1).weeks[0].recorded,7,'Two actual wall sets plus five recorded box sets')
 assert.match(api.coachPanel(s,1),/Reduce elbow exposure/)
 const r=api.proposalList(s,1)[0]
 assert(r.edits.length&&r.edits.every(e=>e.w===3))
 for(const choice of ['later','keep','apply']){
  const copy=structuredClone(s)
  assert(api.chooseProposal(copy,1,r,choice,1))
  assert(!api.proposalList(copy,1,2).some(x=>x.id===r.id))
  assert.equal(api.proposalList(copy,1,86400002).some(x=>x.id===r.id),choice==='later')
  assert.deepEqual(api.plan(s,2),api.plan(copy,2))
  assert.deepEqual(api.plan(s,4),api.plan(copy,4))
  assert.equal(JSON.stringify(api.plan(copy,3))!==JSON.stringify(api.plan(s,3)),choice==='apply')
 }
 record(items.find(t=>t.weighted),1,{slow:'yes'})
 record(box,1,{slow:'yes'})
 assert(api.strain(s,1).widespread)
 assert.equal(api.proposalList(s,1)[0].kind,'easy')
 assert.equal(api.compareTest({kg:20,max:6,grip:'Rings'},{kg:20,max:6,grip:'Overhand fixed bar'},s.c),null)
 console.log('Combined review, wall transitions, protected history, workload and decisions passed')
}
{
 const a=new Function(engine+'\nreturn {accessoryRows,setAccessory,carryAccessories,plan,classify}')()
 for(const days of [2,3,4]){
  const s=testConfig({...defaults,days,rehab:false,q:3})
  const all=a.accessoryRows(s,1)
  assert.deepEqual(new Set(all.map(x=>x.slot)),new Set(['triceps','delts','biceps','chest']))
  const old=liftScript(s,[1,2,3,4]),before=a.plan(s,2)
  for(const row of a.accessoryRows(s,2))a.setAccessory(s,row,1)
  assert.deepEqual(a.plan(s,1),a.plan(testConfig(s.c),1))
  const after=a.plan(s,2)
  for(const {i,j,slot} of all){
   const x=before[i].list[j],y=after[i].list[j]
   assert.equal(y.slot,slot)
   assert.notEqual(x.n,y.n)
   assert.deepEqual([x.s,x.r,x.rest,x.rir,x.auxId],[y.s,y.r,y.rest,y.rir,y.auxId])
   assert.equal(a.classify(x.n)[1],a.classify(y.n)[1])
  }
  const out=liftScript(s,[1,2,3,4])
  assert.match(out.script,/OverheadCableTricepsExtension: Triceps Extension, Cable/)
  assert.match(out.script,/CableLateralRaise: Lateral Raise, Cable/)
  const older=old.manifest.find(x=>x.w===2&&x.n==='Cable pressdown')
  assert.equal(syncRows([history(older,'2x12 5kg')],old.manifest,s).length,0)
  const fresh=out.manifest.find(x=>x.id===older.id)
  assert.equal(syncRows([history(fresh,'2x12 5kg')],out.manifest,s).length,1)
  assert(!a.plan(s,4).flatMap(d=>d.list).some(x=>x.slot))
  const {i,j}=all.find(r=>r.slot==='triceps')
  s.logs['2-'+i+'-'+j]={...good,aux:true,joints:'worse',snapshot:{n:after[i].list[j].n}}
  const change=a.accessoryRows(s,1).find(r=>r.i===i&&r.j===j)
  assert.equal(change.from,3)
  a.setAccessory(s,change,2)
  assert.equal(a.plan(s,2)[i].list[j].n,'Overhead cable triceps extension')
  const paused=a.plan(s,3)[i].list[j]
  assert.equal(paused.n,'Overhead dumbbell triceps extension')
  assert.equal(paused.s,0)
  assert.equal(a.carryAccessories(s)['triceps-'+i][1],2)
 }
 assert(a.accessoryRows(testConfig(defaults),1).some(x=>x.slot==='biceps'))
 assert(!a.accessoryRows(testConfig(pressing),1).some(x=>x.slot==='biceps'))
 console.log('Accessory changes, timing, dose, joint pauses, optional arm work, history, rollover and Liftosaur checks passed')
}
{
 const {assessmentSignals,verdict,boxDose,fourthRule}=new Function(engine+';return {assessmentSignals,verdict,boxDose,fourthRule}')()
 const s=testConfig({...pressing,vestLimit:20,vestStep:2.5})
 const [,v,h]=movements(s)
 for(const t of [v,h]){
  const totals=[0,0,0]
  for(let max=2;max<=100;max++){
   const waves=totals.map((_,stage)=>boxDose(s,t,9,{max,vest:0},stage).steps)
   assert.notDeepEqual(waves[0],waves[2])
   waves.forEach((steps,stage)=>{
    const total=steps.reduce((n,[sets,reps])=>n+sets*reps,0)
    assert(total>=totals[stage])
    totals[stage]=total
   })
  }
 }
 s.tests[1][v.key]={max:8,vest:0,bw:99}
 const q={max:7,vest:5,bw:99}
 assert.equal(boxDose(s,v,9,q).rate,2.5)
 s.c.volumeRate=2
 assert.equal(boxDose(s,v,9,q).rate,2)
 assert.equal(boxDose(s,h,9,q).rate,2.5)
 const clean={...good,actual:'8,8,8,8',standardSet:'on',actualLoad:'0',snapshot:{n:'Box HSPU',s:4,r:8,rir:3},lastRir:'3'}
 for(const flag of [{discomfort:1},{lastRir:'0'},{slow:'yes'},{complete:'no'},{form:'no'}]){
  s.logs={'1-1-0':{...clean,...flag},'2-1-0':clean}
  assert(!reviewEvidence(s,v,5).good)
  s.logs['3-1-0']=clean
  assert(reviewEvidence(s,v,5).eligible)
  assert.equal(decision(s,v,5).action,'Advance')
 }
 for(const joints of ['worse','']){
  s.logs['1-1-0']={...clean,joints}
  assert(!reviewEvidence(s,v,5).good)
 }
 s.logs={'5-1-0':clean,'6-1-0':clean}
 s.tests[5]={[v.key]:{max:11,vest:0}}
 assert.equal(decision(s,v,9,{max:8,vest:2.5}).stage,2)
 assert.equal(assessmentSignals({...clean,lastRir:'5+'}).gap,2)
 assert.equal(verdict({...clean,lastRir:'1'}),'Repeat')
 assert.equal(verdict({...clean,lastRir:'2'}),'Progress')
 assert.equal(assessmentSignals({...clean,joints:'worse'}).performance,'yes')
 assert.equal(verdict({...clean,joints:'worse'}),'Pause')
 const p=testConfig({...defaults,push:'none',pull:'pullup',q:3,rehab:false})
 p.logs={'1-0-0':good,'1-2-0':{...good,slow:'yes'}}
 assert.equal(dose(adaptive(p,2)[0].list[0]),'5 × 4')
 assert.equal(dose(adaptive(p,2)[2].list[0]),'4 × 2')
 p.logs['1-2-0'].joints='worse'
 assert(adaptive(p,2)[0].list[0].paused)
 const future=testConfig({...defaults,push:'none',pull:'pullup',q:3,rehab:false})
 const [t]=movements(future)
 assert.equal(fourthRule(future,t).action,'Projected build')
 const outlook=liftScript(future,[13,14,15]).script
 assert.match(outlook,/projection only/)
 assert.match(outlook,/5x4/)
 launch(future,13)
 assert.equal(fourthRule(future,t).action,'Hold')
 assert.equal(dose(adaptive(future,13)[0].list[0]),dose(adaptive(future,15)[0].list[0]))
 const a=testConfig(pressing)
 const triceps=w=>adaptive(a,w)[0].list.find(x=>x.slot==='triceps')
 const first=triceps(1)
 const entry={...good,aux:true,actual:'15, 15',actualLoad:'10',lastRir:'3',loadStep:'1.25',snapshot:first}
 a.logs[first.auxId]=entry
 assert.match(triceps(2).note,/\+11.25 kg/)
 assert.match(liftScript(a,[2]).script,/11.25kg/)
 entry.actual='13, 12'
 assert.equal(triceps(2).r,'13–15')
 entry.actual='15, 15'
 for(const extra of [{form:'no'},{joints:''},{discomfort:1},{lastRir:'1'},{actual:'15'},{actualLoad:''},{easy:true}]){
  a.logs[first.auxId]={...entry,...extra}
  assert(!triceps(2).note.includes('11.25 kg'))
 }
 console.log('Engine regressions passed for all eight programming fixes')
}
{
 const api=new Function(engine+';return {modelSpec,fitModel,carryModels,trainingPoints,plan}')()
 const s=testConfig({...pressing,vestLimit:20,vestStep:2.5},10)
 const [primary,vol,str]=movements(s)
 const spec=api.modelSpec(s,vol,s.tests[1][vol.key])
 const pick=(w,i=1,src=s)=>api.plan(src,w)[i].list[0]
 assert.notEqual(spec.key,api.modelSpec(s,str,s.tests[1][str.key]).key)
 assert.equal(pick(9).model.estimate,7.5)
 assert.equal(pick(9).model.trial,2.5)
 assert.equal(pick(9).model.applied,false)
 s.modelSettings={[spec.key]:{enabled:true,from:9}}
 const first=pick(9)
 assert.equal(first.model.next,2.5)
 assert(first.r>=4&&first.r<=6)
 assert.match(liftScript(s,[9]).script,/BoxHSPU: Pike Push Up, Bodyweight .*2.5kg/)
 assert(!pick(12).model)
 assert(!pick(1).model.applied)
 const sample=(x,n,weight,date)=>({...good,actual:String(n),firstRir:'2',lastRir:'2',standardSet:'on',workoutDate:date,loggedAt:date,snapshot:{model:x.model,n:x.n,s:x.s,r:x.r,note:x.note,rir:2},modelValue:weight})
 s.logs[first.id]=sample(first,8,2.5,'2026-12-01')
 const second=pick(10)
 assert.equal(second.model.next,2.5,'One automatic change per block')
 // A manually recorded second value is still a valid model observation.
 s.logs[second.id]=sample(second,6,5,'2026-12-08')
 const fit=()=>api.fitModel(s,spec)
 assert.equal(fit().pairs,1)
 assert(fit().rate<2.5&&fit().rate>1.25)
 assert.equal(pick(9).note,first.note)
 assert.equal(api.fitModel(s,spec,100).pairs,0)
 const point=s.logs[second.id]
 for(const change of [{discomfort:1},{firstRir:''},{form:'no'},{joints:''},{standardSet:false},{easy:true},{resumed:true},{slow:'yes'}]){
  s.logs[second.id]={...point,...change}
  assert.equal(fit().clean.length,1)
  assert.equal(fit().rate,2.5)
 }
 s.logs[second.id]={...point,complete:'no',loggedAt:'2026-12-23'}
 assert.equal(fit().pairs,1)
 s.logs[second.id]={...point,workoutDate:'2026-12-23'}
 assert.equal(fit().pairs,0)
 s.logs[second.id]={...point,joints:'worse'}
 assert(pick(11).paused)
 s.logs[second.id]=point
 const carried=api.carryModels(s)
 assert.equal(api.fitModel({...carried,logs:{}},spec).rate,fit().rate)
 assert.equal(carried.modelSettings[spec.key].from,1)
 s.modelSettings[spec.key].override=3
 assert.equal(fit().rate,3)
 s.modelSettings[spec.key]={since:'2026-12-30'}
 assert.equal(fit().clean.length,0)
 const wallKey=pick(1,0).model.key
 s.modelSettings[wallKey]={enabled:true}
 assert.equal(pick(1,0).model.next,-12)
 assert.match(pick(1,0).note,/12 cm head target/)
 const pull=testConfig({...defaults,rehab:false,push:'none',q:3},7)
 const pt=movements(pull)[0]
 pull.tests[1][pt.key].grip='Overhand fixed bar'
 const pk=pick(1,0,pull).model.key
 pull.modelSettings={[pk]:{enabled:true}}
 assert(pick(1,0,pull).model.applied)
 pull.tests[1][pt.key].grip='Rings'
 assert.notEqual(pick(1,0,pull).model.key,pk)
 console.log('Calibration, pair filtering, chronological predictions, limits, recovery, rollover and model separation passed')
}
{
 const web=name=>require('fs').readFileSync('web/'+name+'.js','utf8')
 const ui=new Function(engine+'\n'+web('review').slice(web('review').indexOf('function modelCards'))+'\n'+web('app').slice(web('app').indexOf('function calibrationFields'))+'\nfunction esc(s){return String(s)} function opt(k,v){return "<option>"+v+"</option>"} return {modelCards,calibrationFields}')()
 const s=testConfig({...pressing,vestLimit:20},10)
 assert.match(ui.modelCards(s,1),/Performance model/)
 assert.match(ui.modelCards(s,1),/Advice only/)
 assert.match(ui.calibrationFields({},adaptive(s,1)[0].list[0]),/Actual head target/)
 assert.match(ui.calibrationFields({},adaptive(s,1)[1].list[0]),/First-set RIR/)
 assert.equal(ui.calibrationFields({},{auxId:'1-0-2'}),'')
}
{
 const {fitModel,modelSpec,plan,carryModels}=new Function(engine+';return {fitModel,modelSpec,plan,carryModels}')()
 // Compare independent pairs with known difficulty effects. Batch entry times
 // are identical even for workouts that happened weeks apart.
 function synthetic(step,prior,losses,days=7,kind='depth'){
  const modelHistory=losses.flatMap((loss,i)=>[0,1].map(j=>({
   key:'x',cycle:i+1,value:step*j,capacity:10-j*loss,bw:99,day:j,w:1,
   stamp:'2026-10-12',date:new Date(Date.UTC(2026,1,1+j*days)).toISOString().slice(0,10)
  })))
  return fitModel({modelHistory},{kind,key:'x',prior,step})
 }
 const halves=Array.from({length:20},(_,i)=>i%2)
 const depth=synthetic(1,1,halves)
 assert.equal(depth.pairs,20)
 assert(depth.rate>1.7&&depth.rate<2)
 assert.equal(synthetic(1.25,2.5,halves,7,'box').rate,2.5)
 assert.equal(synthetic(1,1,[0,-1,2,1]).pairs,4)
 assert.equal(synthetic(1,1,[0,-1]).confidence,'Low')
 for(const kind of ['depth','box','pull'])for(const days of [14,15,21,22]){
  assert.equal(synthetic(1,1,[1],days,kind).pairs,days<=(kind==='pull'?14:21)?1:0)
 }
 assert.equal(synthetic(1,1,[1],14).pairs,1)
 assert.equal(synthetic(1,1,[1],15).pairs,1)
 let seed=381,err=0
 const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
 for(let i=0;i<400;i++){
  const losses=Array.from({length:24},()=>Math.floor(0.5+rand())+(rand()<.15?(rand()<.5?-1:1):0))
  const f=synthetic(1.25,2.5,losses,7,'box')
  assert.equal(f.pairs,24)
  assert(Number.isFinite(f.rate))
  err+=Math.abs(f.rate-2.5)
 }
 assert(err/400<.85)
 console.log('400 simulated histories, mean absolute rate error', (err/400).toFixed(2),'kg/rep. Small steps',depth.rate,'cm/rep and',synthetic(1.25,2.5,halves,7,'box').rate,'kg/rep')
 for(const [i,max,vest,expected] of [[1,7,0,0],[1,8,0,0],[2,5,0,0],[2,4,10,7.5]]){
  const s=testConfig({...pressing,vestLimit:20})
  const t=movements(s)[i],a=s.tests[1][t.key]={max,vest}
  const key=modelSpec(s,t,a).key
  s.modelSettings={[key]:{enabled:true}}
  const x=plan(s,1)[i].list[0]
  assert(x.model.applied)
  assert.equal(x.model.next,expected)
  assert.equal(x.rir,2)
  assert(x.r<=max+(vest-expected)/2.5-2)
 }
 const s=testConfig(pressing,10),[wall,v]=movements(s)
 s.modelSettings={'wall-floor':{enabled:true},'wall-volume':{limit:10,enabled:true}}
 const old=plan(s,1)[0].list[0]
 s.logs[old.id]={...good,standardSet:'on',actual:'8',firstRir:'2',modelValue:12,workoutDate:'2026-01-02',snapshot:old}
 assert.equal(plan(s,2)[0].list[0].model.next,-12)
 s.tests[1][v.key]={wallSlot:'volume',wallDeficit:15,max:8}
 assert.equal(plan(s,1)[1].list[0].s,0)
 assert.equal(carryModels(s).modelSettings['wall-volume'].limit,10)
 assert(!liftScript(s,[1,2,3,4]).script.includes('DeficitWallHSPU'))
 const a=testConfig(pressing)
 const triceps=w=>plan(a,w)[0].list.find(x=>x.slot==='triceps')
 const x=triceps(1)
 a.logs[x.auxId]={...good,joints:'',aux:true,snapshot:x,actual:'15,15',actualLoad:'10',lastRir:'3'}
 assert.equal(triceps(2).loadKg,10)
 a.logs[x.auxId].joints='ok'
 a.interventions=[{kind:'cut',name:'Cable pressdown',from:2,until:3,after:10}]
 assert.equal(triceps(2).loadKg,10)
 assert.equal(triceps(2).s,1)
 assert.match(liftScript(a,[2]).script,/CablePressdown: .*1x12-15 10kg/)
 a.interventions[0].kind='easy'
 assert.equal(triceps(2).loadKg,null)
}
{
 const src=require('fs').readFileSync('web/app.js','utf8')
 const fields=new Function('state',engine+'\n'+src.slice(src.indexOf('function extraFields'))+'\nfunction localDate(){return "2026-12-15"} function esc(s){return String(s)} function opt(){return ""} return extraFields')({logs:{}})
 const [w,b]=adaptive(testConfig(pressing,8),1).map(d=>d.list[0])
 assert.match(fields({},b),/name="actualLoad"[^>]+value="0"/)
 assert.match(fields({},w),/name="modelValue"[^>]+value="12"/)
 assert.match(fields({date:'2026-12-03',actualLoad:2.5},b),/name="workoutDate"[^>]+value="2026-12-03"/)
 assert.match(fields({actualLoad:2.5},b),/name="actualLoad"[^>]+value="2.5"/)
 assert.match(fields({modelValue:0},w),/name="modelValue"[^>]+value="0"/)
 assert.equal(syncRows([history(firstBox,'1x8 2kg, 2x6 1kg')],m,box)[0].data.actualLoad,2)
 console.log('Workout dates, actual weight, depth and mixed-load import passed')
}
{
 const api=new Function(engine+'\n'+syncSource+'\nconst esc=String;return {boxTrial,boxField,boxDose,plan,fitModel,modelSpec,trainingPoints,testPoint,reviewEvidence}')()
 const s=testConfig({...pressing,vestLimit:20,vestStep:2.5},9)
 const t=movements(s)[1],a=s.tests[1][t.key]
 a.vest=0
 s.tests[5]={}
 s.reviews[5]={[t.key]:{stage:1}}
 const log=(n,sets)=>s.logs[n+'-1-0']={...good,actual:Array(sets).fill(7).join(','),standardSet:'on',actualLoad:'0',snapshot:{n:t.name,s:sets,r:7}}
 log(6,4)
 const trial=()=>api.boxTrial(s,t,8,a,true)
 assert.equal(trial().cap,0)
 log(7,5)
 assert(api.reviewEvidence(s,t,9).eligible)
 assert.equal(trial().stage,1)
 assert.equal(trial().max,7)
 assert.equal(trial().cap,2.5)
 assert.equal(trial().after,8)
 assert.equal(api.boxDose(s,t,8,a).increase,2.5)
 assert.match(api.boxField(s,t,8,a,{},true),/max="2.5"/)
 assert.match(api.boxField(s,t,8,a,{},false),/max="0"/)
 s.reviews[5][t.key].stage=0
 assert.equal(trial().cap,0)
 s.reviews[5][t.key].stage=1
 s.logs['7-1-0'].joints=''
 assert.equal(trial().cap,0)
 s.logs['7-1-0'].joints='ok'
 s.c.vestLimit=2
 assert.equal(trial().cap,0)
 s.c.vestLimit=20
 s.c.vestStep=5
 assert.equal(trial().cap,0)
 s.c.vestStep=2.5
 for(const focus of ['range','support','bottom']){
  delete s.logs['5-1-0']
  s.reviews[5][t.key].focus=focus
  const x=api.plan(s,5)[1].list[0]
  assert.equal(x.modification,focus)
  assert.equal(x.model.applied,false)
  s.logs['5-1-0']={...good,actual:'6',firstRir:'2',standardSet:'on',modelValue:0,workoutDate:'2026-03-16',snapshot:{...x,testKey:t.key,note:'Different wording',modified:!!x.modification}}
  assert.match(api.trainingPoints(s)[0].reason,/modified/i)
 }
 const r={max:7,vest:2.5,confirmed:true,date:'2026-04-06',testRir:'1'}
 const point=api.testPoint(s,t,r,8)
 assert.equal(point.capacity,8)
 assert.equal(api.testPoint(s,t,{...r,testRir:''},8),null)
 assert.equal(api.testPoint(s,t,{...r,confirmed:false},8),null)
 s.benchmarks={'8-1':{...r,point}}
 assert(!api.trainingPoints(s,80).some(z=>z.benchmark))
 assert.equal(api.trainingPoints(s,90).filter(z=>z.benchmark).length,1)
 const spec=api.modelSpec(s,t,a)
 const pair=(year,cycle)=>[0,1].map(j=>({cycle,key:spec.key,value:j*2.5,capacity:10-j,day:j,bw:99,date:year+'-01-0'+(j+1)}))
 const fit=modelHistory=>api.fitModel({modelHistory},spec)
 const base=fit(pair(2026,1)),old=fit([...pair(1990,2),...pair(2026,1)])
 assert(Math.abs(base.uncertainty-old.uncertainty)<1e-8)
 assert(base.residualDf>0&&base.residualDf<2)
 const noisy=fit([...pair(2026,1),...pair(2026,2).map(p=>({...p,capacity:10-4*p.day}))])
 assert(noisy.uncertainty>fit([...pair(2026,1),...pair(2026,2)]).uncertainty)
 console.log('Week 8 vest unlock, saved stage, safety gates, modified setups, optional retests and uncertainty passed')
}
{
 const s=testConfig({...pressing,vestLimit:20,vestStep:2.5},7)
 const t=movements(s)[1],a=s.tests[1][t.key]
 a.vest=0
 const ui={form:{},dialog:{close(){}},skip:{}}
 const source=[engine,workouts,syncSource,...['coach','integrations'].map(n=>require('fs').readFileSync('web/'+n+'.js','utf8'))].join('\n')
 const api=new Function('state','ui',source+`
 const esc=String,opt=String,localDate=()=>'2026-12-30',testCue=()=>'',gripField=()=>''
 const show=(_,html)=>ui.html=html,persist=next=>{Object.assign(state,next);return true},render=()=>{},toast=()=>{}
 const $=id=>id==='#dialog'?ui.dialog:id==='#benchform'?ui.form:ui.skip
 class FormData{get(k){return ui.fields[k]??null}has(k){return k in ui.fields}}
 return {plan,reviewEvidence,trainingPoints,boxTrial,boxField,logTest,reconcileBenchmark,carryModels}`)(s,ui)
 const evidence=()=>api.reviewEvidence(s,t,5)
 const trial=()=>api.boxTrial(s,t,4,a,true)
 const log=(n,modification)=>s.logs[n+'-1-0']={...good,actual:'8,8,8,8',standardSet:'on',actualLoad:'0',snapshot:{s:4,r:8,modification,modified:!!modification}}
 for(const kind of ['cue','volume','review','assisted','bottom','range','support']){
  log(2,kind);log(3,kind)
  assert(evidence().good,kind)
  assert.equal(evidence().eligible,!['assisted','support'].includes(kind),'Extra support cannot establish an unassisted setup')
  assert.equal(trial().cap,0,'modified sessions do not raise estimated capacity')
 }
 for(const kind of ['easy','reduced','deload']){
  log(3,kind)
  assert.equal(evidence().clean,1)
  assert(!evidence().good)
 }
 log(2);log(3)
 assert.equal(trial().targetStage,1)
 assert.equal(trial().after,7)
 assert.match(api.boxField(s,t,4,a,{},true),/max="2.5"/)
 s.logs['3-1-0'].resumed=true
 assert.equal(trial().cap,0)
 log(3)
 s.readiness={'1-1':'light'}
 assert.equal(api.plan(s,1)[1].list[0].modification,'reduced')
 delete s.readiness
 for(const kind of ['cue','volume','easy']){
  s.interventions=[{kind,from:1,until:1,after:0,name:t.name,cue:'Control descent'}]
  const x=api.plan(s,1)[1].list[0]
  assert.equal(x.modification,kind==='easy'?'easy':'review')
 }
 delete s.interventions
 a.testRir='2'
 assert.equal(api.plan(s,1)[1].list[0].model.predicted,9)
 a.testRir=''
 assert.equal(api.plan(s,1)[1].list[0].model.predicted,7)
 ui.fields={max:'7',vest:'2.5',confirmed:'on',date:'2026-12-29',testRir:'2'}
 api.logTest('4-1')
 assert.match(ui.html,/name="testRir"/)
 ui.form.onsubmit({preventDefault(){}})
 const record=s.benchmarks['4-1']
 assert.equal(record.point.capacity,9)
 assert(record.stamp&&record.stamp===record.point.stamp)
 for(const mode of ['keep','skip','wall','offline']){
  s.benchmarks['4-1']=record
  api.reconcileBenchmark(s,4,1,t,'test',{max:7,vest:2.5,date:record.date,testRir:'2',change:true})
  assert.deepEqual(s.benchmarks['4-1'].point,record.point)
  api.reconcileBenchmark(s,4,1,t,mode)
  assert(!s.benchmarks['4-1'].change)
  assert.equal(api.trainingPoints(s).length,0)
  assert.equal(api.carryModels(s).modelHistory.length,0)
 }
 console.log('Progression exclusions, upcoming vest policy, stale tests, light days, both benchmark forms and rollover passed')
}
{
 const api=new Function(engine+'\n'+workouts+'\nreturn {reviewEvidence,fourthChoice,sessionWeek}')()
 for(const end of [4,8,12,16]){
  const s=testConfig({...pressing},9),t=movements(s)[1]
  const log=(n,data={})=>s.logs[n+'-'+t.tracks[0]]={...good,actual:'8,8,8,8',standardSet:'on',actualLoad:'0',snapshot:{n:t.name,s:4,r:8,modification:n===end?'deload':null},...data}
  log(end-2);log(end-1)
  const review=()=>api.reviewEvidence(s,t,end+1)
  assert(review().eligible)
  log(end)
  assert.equal(review().slow,false,'Clean deload week '+end)
  assert(review().eligible&&review().good)
  assert.equal(review().clean,2)
  if(end===12)assert.equal(api.fourthChoice(s,t).action,'Build')
  for(const [data,flag] of [[{slow:'yes'},'slow'],[{form:'no'},'failed'],[{joints:'worse'},'pause'],[{joints:''},'pending']]){
   log(end,data)
   assert(review()[flag]&&!review().good&&!review().eligible)
  }
 }
 for(const end of [4,8]){
  const s=testConfig({...defaults,push:'none',pull:'chin',q:3,rehab:false},6),t=movements(s)[0]
  for(const n of [end-2,end-1])for(const tr of t.tracks)s.logs[n+'-'+tr]={...good}
  s.logs[end+'-'+t.tracks[0]]={...good,snapshot:{modification:'deload'}}
  assert(api.reviewEvidence(s,t,end+1).good)
  const scheduled=()=>api.sessionWeek(s,end).flatMap(d=>d.benchmarks).find(b=>b.t.key===t.key)
  assert.equal(scheduled()?.reason,'')
  s.logs[end+'-'+t.tracks[0]].slow='yes'
  assert.match(scheduled().reason,/recovery/i)
  s.logs[end+'-'+t.tracks[0]].slow='no'
  s.logs[end+'-'+t.tracks.at(-1)]={...good}
  assert.equal(scheduled(),undefined)
 }
 console.log('Deload progression, shared tracks, Week 12 route and adverse feedback passed')
}
{
 const api=new Function(engine+'\n'+syncSource+'\n'+require('fs').readFileSync('web/coach.js','utf8')+'\nconst esc=String;return {boxField,boxTrial,boxStageLabel,updateReviewVests}')()
 const s=testConfig({...pressing,vestLimit:20,vestStep:2.5},9)
 const items=movements(s),[wall,t,deep]=items,a=s.tests[1][t.key]
 for(const w of [2,3])s.logs[w+'-1-0']={...good,actual:'8,8,8,8',standardSet:'on',actualLoad:'0',snapshot:{s:4,r:8}}
 s.benchmarks={'4-0':{change:true}}
 assert.match(api.boxField(s,t,4,a,{},true),/max="0"/)
 assert.match(api.boxField(s,t,4,a,{},true,true),/data-cap="2.5"/)
 assert.match(api.boxStageLabel(t,api.boxTrial(s,t,4,a,true,true)),/Current · Accumulation · 5–8 reps.*Next · Development · 5–7 reps at 2 RIR/)
 const input={value:'2.5'},hint={},lock={}
 const box={dataset:{base:'0',cap:'2.5'},querySelector:k=>({'[name="vest"]':input,'.vestHint':hint,'.vestLock':lock})[k]}
 const cards=items.map(x=>({querySelector:()=>x===t?box:null}))
 for(const other of [wall,deep,t,null]){
  const locked=!!other&&other!==t
  api.updateReviewVests(cards,items,other?{[other.key]:{change:true}}:{})
  assert.equal(input.max,locked?'0':'2.5')
  assert.equal(input.value,'2.5')
  assert.equal(hint.hidden,locked)
  assert.equal(lock.hidden,!locked)
 }
 console.log('Live vest limits, saved reservations, draft values and next-stage display passed')
}
