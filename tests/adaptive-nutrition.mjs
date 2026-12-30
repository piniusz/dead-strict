import assert from 'node:assert/strict'
import {api,fixture,logweek,review} from './helpers/training.mjs'
const cfg={adaptive:true,push:'wall',pull:'chin',p:2,q:3,focus:['arms','shoulders'],days:3,kg:90}
const list=(s,w)=>api.plan(s,w).flatMap(d=>d.list)
const sets=(s,w,slot)=>list(s,w).filter(x=>x.slot===slot).map(x=>x.s)
const first=(s,w,slot)=>list(s,w).find(x=>x.slot===slot)
const work=(s,w)=>list(s,w).filter(x=>x.main||x.n==='Box HSPU').map(x=>[x.n,x.s,x.r,x.repsBySet,x.note,x.rir])
const offers=(s,w)=>api.adaptiveOffers(s,w,'bulk').map(o=>o.slot)
const freeze=s=>JSON.stringify(s.logs)
const stalled=c=>{
 if(c.x.adaptiveRole!=='isolation')return
 for(const r of c.rows){
  r.reps=c.x.slot==='delts'||c.x.slot==='rearDelts'?16:11
  r.value=5
 }
 if(c.x.finalRir)c.rows.at(-1).rir=1
}
function train(s,start,end,edit=stalled){
 for(let w=start;w<=end;w++){
  s=logweek(s,w,c=>edit(c,w))
  if(w%4===0)s=review(s,w+1).next
 }
 return s
}
// Each slot scores by the actual, uniform work weight. The last clean set
// may be close to failure. Extra reps are suggestions inside the range.
let s=fixture(cfg)
const curl=(kg,effort)=>c=>{
 if(c.x.slot==='biceps'){
  for(const row of c.rows){row.value=kg;row.reps=12}
  c.rows.at(-1).rir=effort
 }
}
s=logweek(s,1,curl(11,1))
assert.equal(first(s,2,'biceps').loadKg,11)
s=logweek(s,2,curl(12,0))
assert.equal(first(s,3,'biceps').loadKg,12)
const afterOne=structuredClone(s)
s=logweek(s,3,curl(12,1))
assert.equal(first(s,4,'biceps').loadKg,12)
s=train(s,4,4)
assert.equal(first(s,5,'biceps').loadKg,13)
const before=freeze(s)
assert.equal(first(s,2,'biceps').loadKg,11)
assert.equal(first(s,3,'biceps').loadKg,12)
assert.equal(freeze(s),before)
for(const field of ['mixed','setup','early']){
 let copy=logweek(afterOne,3,c=>{
  curl(12,1)(c)
  if(c.x.slot!=='biceps')return
  if(field==='mixed')c.rows[1].value=13
  if(field==='setup')c.f.changed=true
  if(field==='early')c.rows[0].rir=0
 })
 copy=train(copy,4,4)
 assert.equal(first(copy,5,'biceps').loadKg,12,field)
}
console.log('11 kg prescribed, 12 kg logged, 12 kg repeated then 13 kg. No credit for mixed, changed or early exhausted sets.')

const base=train(fixture(cfg),1,8)
assert.equal(api.adaptiveMode(base,9),'maintain')
assert.deepEqual(api.adaptiveOffers(base,9),[])
assert.deepEqual(offers(base,8),[])
assert.deepEqual(offers(base,9).sort(),['biceps','delts','rearDelts','triceps'])
assert.equal(api.adaptiveSaveMode(base,9,'maintain','biceps'),false)
assert.equal(api.adaptiveSaveMode(base,9,'cut','triceps'),false)
assert.equal(api.adaptiveSaveMode(base,9,'bulk','primary'),false)
assert.equal(api.adaptiveSaveMode(base,9,'bogus'),false)
for(const reason of ['better','heavier','falling','setup','short','unrecovered','test']){
 const c=structuredClone(base)
 for(const w of [5,6,7]){
  const a=c.logs[w+'-0-3']
  if(reason==='better'||reason==='falling'){
   const n=reason==='better'?16+w-5:16-w+5
   a.sets.forEach(r=>r.reps=n)
   a.actual=a.sets.map(r=>r.reps).join(', ')
  }
  if(w!==7)continue
  if(reason==='heavier'){a.actualLoad=6;a.sets.forEach(r=>r.value=6)}
  if(reason==='setup')a.setupChanged=true
  if(reason==='short')a.shortRest=true
  if(reason==='unrecovered')delete a.morning
  if(reason==='test')a.easy=true
 }
 if(reason!=='test')assert(!offers(c,9).includes('delts'),reason)
}
s=structuredClone(base)
assert(api.adaptiveSaveMode(s,9,'bulk'))
assert.equal(api.adaptiveBonus(s,9),0)
assert.deepEqual(sets(s,9,'delts'),[5,5])
assert(api.adaptiveSaveMode(s,9,'bulk','delts'))
assert.deepEqual(sets(s,9,'delts'),[6,6])
assert.deepEqual(work(base,9),work(s,9))
assert.equal(api.adaptiveSaveMode(s,9,'bulk','biceps'),false)
assert.equal(api.adaptiveSaveMode(s,10,'bulk','biceps'),false)
assert(api.adaptiveSaveMode(s,10,'maintain'))
assert.deepEqual(sets(s,10,'delts'),[5,5])
assert(api.adaptiveSaveMode(s,10,'bulk'))
assert.deepEqual(sets(s,10,'delts'),[6,6])
assert.equal(freeze(s),freeze(base))
s=train(s,9,12)
assert(api.adaptiveSaveMode(s,13,'bulk','triceps'))
assert.equal(api.adaptiveBonus(s,13),4)
assert.deepEqual(sets(s,13,'triceps'),[5,4])
assert.equal(api.adaptiveSaveMode(s,14,'bulk','rearDelts'),false)
assert.deepEqual(sets(s,15,'delts'),sets(base,15,'delts'))
assert.deepEqual(sets(s,16,'triceps'),sets(base,16,'triceps'))
s=train(s,13,16)
assert.equal(api.adaptiveMode(s,1),'bulk')
assert.equal(api.adaptiveBonus(s,1),0)
assert.deepEqual(sets(s,1,'delts'),[2,2])
for(const [pull,slot,expected] of [['general','biceps',[3,2,3]],['chin','rearDelts',[7]]]){
 const c=pull==='general'?train(fixture({...cfg,pull}),1,8):structuredClone(base)
 assert(api.adaptiveSaveMode(c,9,'bulk',slot))
 assert.deepEqual(sets(c,9,slot),expected)
}
console.log('Bulk offers require comparable flat visits, explicit acceptance and a cycle-wide cap. Whole weekly sets, bonus reset and phase continuity passed.')

const cut=structuredClone(base)
assert(api.adaptiveSaveMode(cut,9,'cut'))
assert.deepEqual(sets(cut,9,'delts'),[5,5])
assert.deepEqual(api.adaptiveOffers(cut,9),[])
const falling=(c,w)=>{
 stalled(c)
 if(c.x.slot==='delts'&&c.x.auxId.split('-')[1]==='0')for(const r of c.rows)r.reps=16-(w-8)
}
s=train(cut,9,9,falling)
assert.deepEqual(sets(s,10,'delts'),[5,5])
s=train(s,10,10,falling)
assert.deepEqual(sets(s,11,'delts'),[4,5])
assert.equal(first(s,11,'delts').loadKg,5)
assert.equal(first(s,11,'delts').cutSets,1)
assert.deepEqual(work(s,11),work(train(structuredClone(base),9,10,falling),11))
s=train(s,11,12,falling)
assert.deepEqual(sets(s,13,'delts'),[2,5])
assert.equal(first(s,13,'delts').loadKg,5)
assert.equal(api.adaptiveBonus(s,13),0)
const top=train(structuredClone(cut),9,10,c=>{
 stalled(c)
 if(c.x.slot==='delts')for(const r of c.rows)r.reps=20
})
assert.equal(first(top,11,'delts').loadKg,5)
assert.deepEqual(sets(top,11,'delts'),[5,5])
console.log('Cut holds loads, removes a set after two comparable drops and respects the two-set floor. Primary work stays identical.')

// A full, clean visit below the range is still a data point for a Cut.
// A failed attempt or technical error still invokes the safety reduction.
const below=(c,w)=>{
 stalled(c)
 if(c.x.slot==='delts')for(const r of c.rows)r.reps=20-w
}
const firstDrop=train(structuredClone(cut),9,9,below)
assert.deepEqual(sets(firstDrop,10,'delts'),[5,5])
const secondDrop=train(firstDrop,10,10,below)
assert.deepEqual(sets(secondDrop,11,'delts'),[4,4])
const unsafe=train(structuredClone(cut),9,9,(c,w)=>{
 below(c,w)
 if(c.x.slot==='delts')c.f.form=true
})
assert.deepEqual(sets(unsafe,10,'delts'),[2,2])
console.log('Complete below-range visits respect the two-drop rule. Form and safety reductions still override it.')
