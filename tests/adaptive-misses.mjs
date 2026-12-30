import assert from 'node:assert/strict'
import {api,fixture,logweek,review} from './helpers/training.mjs'

const configs=[
 {push:'none',pull:'pullup',q:3},
 {push:'none',pull:'chin',q:3},
 {push:'dip',p:3,pull:'none'}
]
const start=(options=configs[0])=>fixture({adaptive:true,days:3,...options})
const work=(s,w)=>api.plan(s,w).flatMap(d=>d.list.filter(x=>x.main))
const primary=(s,w)=>work(s,w)[0]
const dose=x=>[x.s,x.repsBySet||x.r,x.loadKg]
const miss=card=>{for(const r of card.rows)r.reps--}
const reduced=kg=>Math.max(0,Math.round(((90+kg)*.925-90)/2.5)*2.5)

// Run both weekly slots through reviews using real tracking, morning checks
// and saved snapshots. W4 and W8 must remain test weeks, not retries.
for(const config of configs)for(const misses of [[2],[5],[9],[2,5,9]]){
 let s=start(config)
 const plans={}
 for(let w=1;w<=14;w++){
  const xs=plans[w]=work(s,w)
  assert.deepEqual(xs.map(x=>x.adaptiveRole),['primary','volume'])
  if([4,8].includes(w)){
   assert(xs.every(x=>x.modification==='deload'&&!x.weightedRecovery))
  }else for(const [i,x] of xs.entries()){
   const first=misses[0],again=misses.length>1
   const kg=plans[first]?.[i].loadKg
   const message=x.n+' '+x.adaptiveRole+' W'+w+' after W'+misses
   const retry=first===2?5:first+2
   const target=i?6:3
   if(w===first+1||again&&w===10){
    assert.deepEqual(dose(x),[2,2,reduced(plans[w-1][i].loadKg)],message)
    assert.equal(x.modification,'reduced')
    assert.equal(x.rir,4)
   }else if(w===retry||again&&w===11){
    assert.deepEqual(dose(x),[3,target,w===retry?kg:kg-2.5],message)
    assert(!x.modification&&x.weightedRecovery)
   }else if(again&&w===6){
    assert.deepEqual(dose(x),[3,target,kg-2.5],message)
    assert(!x.modification&&x.weightedRebuild)
   }else if(w>retry){
    assert.equal(x.s,3,message)
    assert(x.loadKg>=kg-(again?2.5:0),message)
   }
  }
  s=logweek(s,w,c=>{if(c.x.main&&misses.includes(w))miss(c)})
  if(w%4===0)s=review(s,w+1).next
 }
 for(const [i,x] of plans[14].entries()){
  const original=plans[misses[0]][i].loadKg
  assert(x.loadKg>=original-(misses.length>1?2.5:0))
  if(misses[0]===2&&misses.length===1)assert(x.loadKg>original)
 }
 // Planning ahead and revisiting W3 must never rewrite what was logged.
 const before=JSON.stringify(s.logs)
 assert.deepEqual(work(s,3).map(dose),plans[3].map(dose))
 assert.equal(JSON.stringify(s.logs),before)
}
console.log('Weighted pull, chin and dip retries passed through W14 for primary and volume slots')

const heavy=fn=>card=>{if(card.x.adaptiveRole==='primary')fn(card)}
const failed=logweek(start(),1,heavy(miss))
const recovery=edit=>logweek(structuredClone(failed),2,edit&&heavy(edit))
const recovered=recovery()
assert.deepEqual(dose(primary(recovered,3)),[3,3,30])
assert.deepEqual(dose(primary(recovery(c=>{c.f.last='3'}),3)),[2,2,20])
assert.deepEqual(dose(primary(recovery(c=>{c.rows[0].value-=2.5}),3)),[2,2,20])
assert.deepEqual(dose(primary(recovery(miss),3)),[2,2,20])
const pending=structuredClone(recovered)
delete pending.logs['2-0-0'].morning
assert.deepEqual(dose(primary(pending,3)),[2,2,20])
assert.equal(primary({...recovered,c:{...recovered.c,stationKg:112.5}},3).s,0)
assert.equal(primary({...recovered,readiness:{'3-0':'light'}},3).modification,'deload')
const changed=logweek({...structuredClone(failed),weighIns:{2:92}},2)
assert.deepEqual(dose(primary(changed,3)),[3,3,30])

// On a retry even a single missed rep triggers one step down, whereas an
// initial single miss repeats and safety events keep the original guardrails.
const one=heavy(c=>{c.rows[0].reps--})
assert.deepEqual(dose(primary(logweek(start(),1,one),2)),[3,3,30])
const again=logweek(structuredClone(recovered),3,one)
assert.deepEqual(dose(primary(review(logweek(again,4),5).next,5)),[3,3,27.5])
for(const edit of [
 c=>{c.f.form=true},
 c=>{c.rows.at(-1).done=false;c.f.stop='Failed'},
 c=>{Object.assign(c.f,{pain:true,location:'Shoulder',painScore:1});miss(c)}
]){
 const s=logweek(structuredClone(recovered),3,heavy(edit))
 const x=primary(review(logweek(s,4),5).next,5)
 assert(!x.weightedRebuild&&!x.weightedRecovery)
 assert(x.s===0||x.loadKg===0)
}

// Legacy data can include a normal visit incorrectly based on the 2×2 load.
const legacy=logweek(structuredClone(recovered),3)
const old=legacy.logs['3-0-0']
old.snapshot.loadKg=old.snapshot.model.next=20
old.actualLoad=old.modelValue='20'
old.snapshot.note='+20 kg · Overhand fixed bar'
for(const r of old.sets){r.value=20;r.systemKg=110}
assert.deepEqual(dose(primary(review(logweek(legacy,4),5).next,5)),[3,3,30])

// Rollover is bound to the exact exercise and slot, within equipment limits.
const carry=(kg,n='Weighted pull-up')=>({...start(),adaptiveCarry:{weighted:{'0-0':{n,kg}}}})
for(const kg of [-2.5,NaN,135])assert.equal(primary(carry(kg),1).loadKg,30)
assert.equal(primary(carry(32.5,'Weighted chin-up'),1).loadKg,30)
assert.deepEqual(work(carry(35),1).map(x=>x.loadKg),[35,20])
assert.equal(primary(logweek(carry(35),1),2).loadKg,35)
assert.equal(primary(carry(0),1).loadKg,0)
console.log('Reserve, recovery, caps, symptom and failed-attempt safety, legacy logs and rollover passed')
