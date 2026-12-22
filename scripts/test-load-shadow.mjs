import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {shadowLoad} from './simulator/load-shadow.mjs'
const slot={n:'Weighted pull-up',slotId:'pull-volume',setup:'fixed bar',testKey:'pull',grip:'Overhand fixed bar',stageId:'weighted'}
const sample=(week,rir,lastRir,load=15)=>({week,log:{snapshot:{...slot,rir,s:2,r:4,plannedKg:15},
 complete:'yes',actual:'4,4',lastRir,setLoads:[load,load],form:'yes',joints:'ok'}})
const input={slot,history:[sample(1,1,'3'),sample(2,3,'5+')],increment:2.5,bw:90,station:120,retest:15,action:'Repeat'}
const check=(patch,expected)=>assert.equal(shadowLoad({...input,...patch}).proposed,expected)
check({},17.5)
check({station:106},15)
check({station:null},null)
check({station:104},null)
check({protectedReturn:true},15)
check({action:'Reduce'},15)
check({retest:20},20)
for(const field of ['slotId','setup','grip','testKey','n'])check({slot:{...slot,[field]:'different'}},15)
for(const patch of [{lastRir:''},{lastRir:'4'},{setLoads:[15,12.5]},{setLoads:undefined},{actual:'3,4'},
 {discomfort:1},{form:'no'},{joints:'worse'},{easy:true},{resumed:true},{slow:'yes'},{speed:'New setup'},{setupChanged:true}]){
 const history=structuredClone(input.history)
 Object.assign(history[1].log,patch)
 check({history},15)
}
const raised=[sample(1,2,'2',17.5),sample(2,2,'2',17.5)]
raised[1].log.snapshot.originalTarget={kg:15,s:2,r:4}
raised[1].log.snapshot.loadKg=17.5
check({history:raised},17.5)
const accepted=structuredClone(raised[1])
accepted.week=3
check({history:[...input.history,accepted]},17.5)
check({history:[...input.history,accepted],retest:17.5},17.5)
check({history:raised,retest:17.5},17.5)
check({history:raised,retest:22.5},22.5)
check({history:[raised[0],input.history[1]]},15)
check({history:[raised[0],raised[0]]},15)
console.log('Shadow evidence and non-stacking checks passed')

// Paired, one-block counterfactual. The athlete and the retest are identical
// for both prescriptions. No user state, browser storage or live recommendations.
const code=['engine','workouts','coach','integrations','track'].map(k=>readFileSync('web/'+k+'.js','utf8')).join('\n')
const api=new Function('document','window',code+'\nreturn {defaults,movements,trackItems,trackFeedback,plan,decision,loadOn,chooseStepUp,exerciseIdentity}')({addEventListener(){}},{addEventListener(){}})
const stats={}
const holdout=process.argv.includes('--holdout')
let seed=holdout?293854:831722
const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)
const athletes=240
for(let id=0;id<athletes;id++){
 const bw=65+Math.floor(rng()*46),increment=[1.25,2.5,5][id%3]
 const base=20,station=bw+(id%7===0?base:50)
 const c={...api.defaults,kg:bw,increment,stationKg:station,rehab:false,push:'dip',p:3,q:3}
 let s={c,week:1,logs:{},checks:{},tests:{1:{}},reviews:{}}
 const items=api.movements(s,1)
 for(const t of items)s.tests[1][t.key]={bw,max:6,kg:t.weighted?base:0,...(t.name==='Weighted pull-up'?{grip:'Overhand fixed bar'}:{})}
 // Simulate ordinary, underloaded, voluntarily heavier and missing-RIR blocks.
 const style=id%4
 const reserve=style===0?0:style===1?2:1
 for(let week=1;week<=3;week++){
  s.week=week
  for(const day of [0,1,2]){
   if(week===3&&style===1){
    for(const x of api.plan(s,week)[day].list){
     if(x.stepUp?.load)s=api.chooseStepUp(s,x.id,x.stepUp.key,'load')
    }
   }
   for(const card of api.trackItems(s,week,day)){
    const x=card.x
    if(!x.testKey||!card.id)continue
    for(const row of card.rows){
     row.done=true
     if(style===2&&['Weighted dip','Weighted pull-up'].includes(x.n)&&row.value+increment+bw<=station)row.value+=increment
    }
    card.f.last=style===3?'':String(Math.min(5,+x.rir+reserve))
    const log=api.trackFeedback(card,'2027-01-'+String(week*7+day).padStart(2,'0'))
    log.joints='ok'
    s.logs[card.id]=log
    s.checks[card.id]=true
   }
  }
 }
 const history=Object.entries(s.logs).map(([key,log])=>({week:parseInt(key),log}))
 const tests=structuredClone(s.tests[1])
 for(const t of items)if(t.weighted&&id%5===1&&station>=bw+base+increment)tests[t.key].kg+=increment
 s.reviews[5]=Object.fromEntries(items.map(t=>[t.key,api.decision(s,t,5,tests[t.key])]))
 s.tests[5]=tests
 s.week=5
 for(const week of [5,6,7])for(const x of api.plan(s,week,true).flatMap(d=>d.list)){
  if(!['Weighted pull-up','Weighted dip'].includes(x.n)||!x.s||!api.loadOn(x))continue
  const slot={...x,...api.exerciseIdentity(s,x.id,x),setup:x.setup??x.testKey}
  const retest=api.loadOn(x),action=s.reviews[5][x.testKey].action
  const result=shadowLoad({slot,retest,action,history,bw,station,increment,protectedReturn:!!(x.light||x.rehab||x.returning||x.modification)})
  const m=stats[x.n]??={sets:0,raised:0,reserve:0,heavier:0,easyBefore:0,easyAfter:0,missBefore:0,missAfter:0,extraOnShock:0,extraByTrigger:{heavier:0,reserve:0},overLimit:0}
  const delta=result.proposed-retest
  assert.ok(delta>=0)
  if(delta>0){m.raised+=x.s;m[result.trigger]+=x.s}
  // Fictional change in day readiness, fatigue across sets and individual
  // load sensitivity. Pre-draw once per session for both arms.
  const shock=rng()<0.1?-4:0
  const noise=rng()*2-1,kgPerRep=(bw+retest)/30
  for(let i=0;i<x.s;i++){
   const margin=+x.rir+reserve+shock+noise+0.35*(x.s-1-i)
   const baseline=Math.floor(margin),shadow=Math.floor(margin-delta/kgPerRep)
   m.sets++
   m.easyBefore+=Number(baseline>=+x.rir+2)
   m.easyAfter+=Number(shadow>=+x.rir+2)
   const missed=margin=>Math.min(+x.r,Math.max(0,-margin))
   const extra=missed(shadow)-missed(baseline)
   m.missBefore+=missed(baseline)
   m.missAfter+=missed(shadow)
   if(shock)m.extraOnShock+=extra
   if(extra)m.extraByTrigger[result.trigger]+=extra
   m.overLimit+=Number(bw+result.proposed>station)
  }
 }
}
const pass=Object.values(stats).every(m=>m.easyAfter<m.easyBefore&&m.missAfter<=m.missBefore&&m.overLimit===0)
assert.equal(Object.keys(stats).length,2)
for(const m of Object.values(stats)){
 assert.ok(m.sets>0&&m.raised>0)
 assert.equal(m.overLimit,0)
}
console.log(JSON.stringify({holdout,athletes,stats,pass},null,2))
if(process.argv.includes('--require-pass')&&!pass)process.exitCode=1
