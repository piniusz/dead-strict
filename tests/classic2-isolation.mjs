import assert from 'node:assert/strict'
import {api,fixture,logweek,review} from './helpers/training.mjs'

const wall={classic2:true,push:'wall',p:2,pull:'general',q:1,days:3,focus:['arms','shoulders']}
const isolation=(s,w)=>api.plan(s,w).flatMap(d=>d.list).filter(x=>x.adaptiveRole==='isolation')
const sets=xs=>['biceps','triceps','delts','rearDelts'].map(k=>xs.reduce((n,x)=>n+(x.slot===k?x.s:0),0))
const opening=[4,4,4,2]
for(const opts of [{raiseSets:4},{raiseSets:6},{pull:'chin',q:3}]){
 let s=fixture({...wall,...opts})
 const specialized=api.adaptiveSpecialization(s.c)
 const targets=specialized?[opening,[5,5,6,3],[6,6,8,4],[7,7,10,5]]:
  [opening,[5,4,4,2],[6,4,4,2],[7,4,opts.raiseSets,2]]
 for(let w=1;w<=8;w++){
  const xs=isolation(s,w)
  if(!(w%4)){
   assert(xs.every(x=>x.light&&!x.finalRir))
   assert.deepEqual(sets(xs),specialized?opening:w===4?[3,2,2,1]:[4,2,opts.raiseSets===6?4:2,1])
  }else{
   assert.deepEqual(sets(xs),targets[Math.min(3,w-1)])
   assert(xs.every(x=>x.rir===2&&x.finalRir===(specialized?'0–1':undefined)))
   if(!specialized)assert.equal(xs.filter(x=>x.slot==='biceps').length,3)
  }
  if(w===7&&opts.raiseSets===6){
   // A light Friday has two raises instead of three. Its deload
   // prescription should therefore be one rather than two.
   const lighter=logweek({...s,readiness:{'7-2':'light'}},7)
   assert.deepEqual(sets(isolation(lighter,8)),[3,2,3,1])
  }
  s=logweek(s,w)
  if(w%4===0)s=review(s,w+1,'gain').next
 }
 for(const w of [15,16]){
  const xs=isolation(s,w)
  assert(xs.every(x=>x.light&&!x.finalRir))
  assert(sets(xs).every((n,i)=>n<=opening[i]))
 }
 if(specialized){
  for(let w=9;w<=11;w++)s=logweek(s,w,c=>{if(w>9&&c.x.main)c.f.slow=true})
  assert(api.classic2Recovery(s,12))
  const xs=isolation(s,12)
  assert(xs.every(x=>x.light&&!x.finalRir))
  assert(sets(xs).every((n,i)=>n<=opening[i]))
 }
}
for(const days of [2,4]){
 const s=fixture({...wall,days})
 assert.deepEqual(sets(isolation(s,1)),opening)
 assert(sets(isolation(s,4)).every((n,i)=>n<=opening[i]))
}
const general=fixture({...wall,push:'general'})
assert.equal(sets(isolation(general,1))[3],2)
console.log('PASS standard and specialized isolation targets, curl ramp, raise preference, deload and taper caps')
