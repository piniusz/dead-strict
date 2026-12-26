// The training projection and the historical measurement have different jobs.
import assert from 'node:assert/strict'
import {api,cfg,fixture,progress,review} from './helpers/training.mjs'

const base=(max=6,kg=20)=>fixture({...cfg('pullup',3),side:false,arms:false},
 {'Weighted pull-up':{kg,max}})
const t=api.movements(base(),1).find(t=>t.weighted)
const after=(s,w,max,kg)=>review(s,w,(a,lift)=>{
 if(t.key===lift.key)Object.assign(a,{max,kg,testRir:'1'})
})
const testKg=(s,w)=>api.sessionWeek(s,w).flatMap(d=>d.benchmarks).find(b=>b.weighted)?.testKg
const plan=(s,w)=>api.plan(s,w,true).flatMap(d=>d.list.filter(api.isWeightedPull).map(x=>
 [x.n,x.s,x.r,x.rir,x.note,x.model?.next,x.model?.trial,x.model?.predicted]))
const week4=progress(base(),1)
const standard=after(week4,5,8,20)
for(const max of [9,10,12,21]){
 const {next:s,reviews}=after(week4,5,max,20)
 assert.equal(s.tests[5][t.key].max,max)
 const b=Object.values(s.benchmarks).find(b=>b.grip)
 assert.equal(b.max,max)
 assert.equal(b.point.capacity,9,'8 reps plus one measured RIR')
 assert.equal(reviews[t.key].action,'Advance')
 assert.equal(reviews[t.key].delta,standard.reviews[t.key].delta)
 assert.equal(testKg(s,8),22.5)
 for(const w of [5,6,7])assert.deepEqual(plan(s,w),plan(standard.next,w))
}
for(const max of [1,2,3]){
 // A 4 to 3 decline is within the normal one-rep tolerance.
 const {next:s,reviews}=after(progress(base(4),1),5,max,20)
 const r=reviews[t.key]
 assert.equal(r.action,'Repeat')
 assert.equal(r.stage,0)
 assert.equal(r.doseTest.max,4)
 assert.equal(s.tests[5][t.key].max,max)
 assert.match(r.reason,/lighter.*17\.5/)
 assert.equal(testKg(s,8),17.5)
 assert.equal(Object.values(s.benchmarks).find(b=>b.grip).point,null)
}
const w8=progress(after(week4,5,9,20).next,5)
const measured=structuredClone(w8)
for(const kg of [20,22.5,25]){
 const r=after(w8,9,8,kg)
 assert.equal(r.reviews[t.key].action,kg===25?'Repeat':'Advance')
 if(kg===25)assert.match(r.reviews[t.key].reason,/Retest load/)
 else assert.equal(Object.values(r.next.benchmarks).find(b=>b.week===8&&b.grip).point.value,kg)
}
assert.deepEqual(w8,measured)
// An unplanned lighter test must not authorize its own next reduction.
assert.equal(testKg(after(week4,5,3,10).next,8),20)
const w12=progress(after(w8,9,9,22.5).next,9)
const w16=progress(review(w12,13,'carry').next,13)
assert.equal(testKg(w16,16),25)
const reset=after(w16,17,3,25)
assert.equal(reset.reviews[t.key].action,'Repeat')
assert.equal(reset.next.tests[1][t.key].kg,22.5)
assert.equal(testKg(reset.next,4),22.5)
assert.equal(Object.values(reset.archive.benchmarks).find(b=>b.week===16&&b.grip).max,3)
const raised=after(w16,17,9,25)
assert.equal(raised.next.tests[1][t.key].max,9)
assert.equal(testKg(raised.next,4),27.5)
const capped={...w8,c:{...w8.c,stationKg:112.5}}
assert.equal(testKg(capped,8),22.5)
const heavier={...capped,weighIns:{8:91}}
assert.equal(testKg(heavier,8),20)
assert.match(after(heavier,9,8,22.5).reviews[t.key].reason,/Retest load/)
// The third identical programming result must respect the plateau rule.
const flat=progress(after(progress(base(8),1),5,8,20).next,5)
assert.equal(after(flat,9,9,20).reviews[t.key].action,'Repeat')
console.log('Weighted retests preserve real reps, cap training and calibration, and respect station and plateau checks.')
