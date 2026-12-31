// Exercise every specific level, plus General, for three 16-week cycles.
// Optional zero-based row arguments split the same matrix across workers.
import assert from 'node:assert/strict'
import {api,fixture,levels,logweek,review} from './helpers/training.mjs'
const options=side=>levels.filter(z=>z.side===side).concat({id:'general',level:1})
const pushes=options('push'),pulls=options('pull')
const cases=process.argv.length>2?process.argv.slice(2).map(Number):pushes.map((_,i)=>i)
for(const i of cases){
 const a=pushes[i],b=i===pushes.length-1?pulls.at(-1):pulls[i%pulls.length]
 const days=[2,3,4][i%3]
 const name=[a.id+a.level,b.id+b.level,days+'d'].join(' ')
 let s=fixture({classic2:true,push:a.id,p:a.level,pull:b.id,q:b.level,days,vestStep:1,increment:1,focus:[]})
 for(const test of Object.values(s.tests[1])){
  test.date='2025-12-22'
  if(test.setupValues.assistance==='Band')test.nextSupport='lighter band'
 }
 for(let cycle=0;cycle<3;cycle++){
  const offset=(cycle-2)*16
  for(let w=1;w<=16;w++){
   const all=api.plan(s,w).flatMap(d=>d.list)
   const trials=new Set()
   for(const x of all){
    const ref=[name,cycle+1,w,x.n,x.basis,x.note].join(' ')
    assert.doesNotMatch([api.dose(x),x.note,x.basis].join(' '),/NaN|undefined|Infinity/,ref)
    if(!x.key)continue
    assert(x.s>0&&parseInt(x.r)>0,ref)
    if(x.valuesBySet||x.setupsBySet)assert.equal((x.valuesBySet||x.setupsBySet).length,x.s,ref)
    if(x.progression?.newTrial){
     const dir=api.recoveryGroup(x.n)
     assert(!trials.has(dir)&&w<13&&!x.light,ref)
     trials.add(dir)
    }
   }
   s=logweek(s,w,undefined,offset)
   for(const x of all.filter(x=>x.key&&!x.light)){
    const log=s.logs[x.id]
    assert(log?.snapshot&&log.sets.length===x.s,[name,w,x.n].join(' '))
    if(x.valuesBySet||x.setupsBySet)assert.equal(api.measuredSetsIssue(log,true),'',[name,w,x.n].join(' '))
   }
   if(w%4===0)s=JSON.parse(JSON.stringify(review(s,w+1,'flat',offset).next))
  }
  assert(s.c.classic2&&Object.keys(s.logs).length===0,name)
 }
 console.log('PASS',name,'48 weeks, flat retests and reloaded reviews')
}
