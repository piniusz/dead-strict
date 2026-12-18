const fs=require('node:fs'),assert=require('node:assert/strict')
const code=['engine','workouts','pathways'].map(n=>fs.readFileSync('web/'+n+'.js','utf8')).join('\n')
new Function('assert',code+'\n'+String.raw`
const q={screen:'clear',response:'unknown',tolerance:'unknown',pain:2,side:'Left',pull:'wait'}
const p={q,level:elbowStart(q),rows:[],good:0}
assert.equal(p.level,0)
for(const [tolerance,level] of [['hold',1],['lower',2]])assert.equal(elbowStart({...q,response:'stable',tolerance}),level)
for(const delta of [{screen:'restricted'},{screen:'urgent'},{screen:'review'},{pain:5},{response:'worse'}])assert.equal(elbowStart({...q,...delta}),-1)
const s={week:1,c:{...defaults,rehab:false,q:3,stationKg:250},logs:{},checks:{},tests:{1:{}}}
for(const t of testsFor(s.c))s.tests[1][t.key]={max:6,kg:15,grip:'Overhand fixed bar',bw:99,depth:12}
assert.equal(elbowHold(s),'')
s.elbow=p
assert.equal(elbowHold(s),'pull')
const sets=plan(s,1).flatMap(d=>d.list)
assert(sets.some(x=>x.s&&/HSPU/.test(x.n)))
assert(sets.some(x=>isWeightedPull(x)))
assert(sets.filter(x=>recoveryGroup(x.n)==='pull').every(x=>!x.s))
assert(sessionWeek(s,4).flatMap(d=>d.benchmarks).some(b=>b.weighted&&b.reason.includes('Elbow')))
const hour=3600000
elbowRecord(p,'2026-01-01',0,1,'easy','')
assert.throws(()=>elbowMorning(p,'2026-01-01','ok'))
assert.equal(elbowStatus(p,'2026-01-02',24*hour),'check')
elbowMorning(p,'2026-01-02','ok')
assert.equal(elbowStatus(p,'2026-01-03',47*hour),'rest')
assert.throws(()=>elbowRecord(p,'2026-01-03',47*hour,1,'easy',''))
elbowRecord(p,'2026-01-03',48*hour,0,'easy','')
elbowMorning(p,'2026-01-04','ok')
assert.equal(p.good,2)
assert.equal(p.level,0)
assert.equal(elbowHold(s),'pull')
assert.deepEqual(carryRecovery(s).elbow,p)
elbowRecord(p,'2026-01-05',96*hour,2,'work','')
elbowMorning(p,'2026-01-06','worse')
assert.equal(elbowStatus(p,'2026-01-07',150*hour),'paused')
assert.equal(p.good,0)
p.q.screen='urgent'
assert(plan(s,1).flatMap(d=>d.list).every(x=>!x.s))
assert.deepEqual(s.logs,{})
assert.deepEqual(s.checks,{})
console.log('Elbow screening, symptom holds, retests, dose spacing, morning checks and rollover passed')
`)(assert)

new Function('assert',code+'\n'+String.raw`
const q={screen:'clear',response:'stable',pain:1,pull:'graded',side:'Left'}
let state={c:{...defaults,stationKg:0},logs:{},week:1,elbow:{q,level:0,sport:0,rows:[],good:0}}
const p=state.elbow
const hour=3600000,esc=String,localDate=()=>'2026-03-01'
assert.equal(sportGate(state,p),'')
assert.equal(elbowHold(state),'pull')
assert.equal(sportMove(state,p,1,localDate(),0),false)
assert.match(sportGate(state,p,2),/support/)
state.c.stationKg=200
assert.equal(sportGate(state,p,2),'')
state.carryPauses={pull:true}
assert.match(sportGate(state,p),/pause/)
delete state.carryPauses
for(const i of [1,3]){
 elbowRecord(p,'2026-01-0'+i,i*24*hour,0,'easy','')
 sportSession(p,'easy','5 kg')
 elbowMorning(p,'2026-01-0'+(i+1),'ok')
}
assert.equal(p.pullGood,2)
assert.equal(sportMove(state,p,1,localDate(),121*hour),true)
assert.equal(p.good,0)
assert.equal(p.pullGood,0)
assert.equal(sportMove(state,p,1,localDate(),121*hour),false)
const nodes={},$=id=>nodes[id],persist=next=>{state=next;return true},render=()=>{},FormData=class{constructor(f){return Object.entries(f)}}
let page
function show(t,html){page=html;for(const m of html.matchAll(/id="([^"]+)"/g))nodes['#'+m[1]]={}}
elbowDialog()
assert.match(page,/name="pullResult"/)
nodes['#elbowLog'].onsubmit({preventDefault(){},target:{pullResult:'pain',setup:'5 kg',pain:'1',effort:'easy'}})
assert.equal(state.elbow.stop,true)
assert.equal(state.elbow.rows.at(-1).pullResult,'pain')
assert.equal(state.elbow.rows.at(-1).setup,'5 kg')
console.log('Sport-specific pulling, station and pause gates, single progression and live elbow form passed')
`)(assert)
