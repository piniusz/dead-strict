import assert from 'node:assert/strict'
import {api,cfg,fixture,logweek,review} from './helpers/training.mjs'

const athlete=(id,level,values={})=>fixture({...cfg(id,level),classic2:true,focus:[]},{'Wall heel pulls':4,...values})
const work=(s,w)=>api.plan(s,w).flatMap(d=>d.list).filter(x=>x.key)
const reps=x=>Array.from({length:x.s},(_,j)=>api.targetAt(x,j))

// Each Classic slot retains its own setup and workload, even where two
// weekly visits use the same test. Exercise real logs and morning checks.
for(const [id,count] of Object.entries({planche:4,lever:4,hand:3,one:3,ninety:4,dip:2,pullup:2,chin:2,wall:3})){
 for(let level=1;level<=count;level++){
  if((id==='ninety'&&level===1)||(id==='wall'&&level===2))continue
  let s=athlete(id,level)
  for(let w=1;w<=3;w++){
   const rows=work(s,w).filter(x=>x.n!=='Box HSPU')
   assert(rows.length,id+' '+level)
   s=logweek(s,w)
   for(const x of rows){
    const why=x.n+' W'+w
    assert(x.classic2&&x.s>0,why)
    assert.equal(api.verdict(s.logs[x.id],s,x.id),'Progress',why)
    const type=api.movementKind(x.n)
    if(type==='balance'){
     assert.deepEqual([x.s,x.skillAttempts,x.r],[1,w===3?6:5,level===2?1:'3s'],why)
    }else if(type==='unilateral'||type==='transition'){
     assert.deepEqual([x.s,x.r],[w===3?4:3,1],why)
    }else if(String(x.r).endsWith('s')){
     const easy=id==='planche'&&level>1&&x.n==='Planche lean'
     assert.deepEqual([x.s,x.r],easy?[2,'5s']:[3,(4+w)+'s'],why)
    }else if(/HSPU/.test(x.n)){
     assert.deepEqual(reps(x),w===3?[2,2,2,1]:[2,2,2],why)
    }else{
     const start=/Pike push-up|Parallel bar dip/.test(x.n)?4:3
     assert.deepEqual(reps(x),Array.from({length:x.s},(_,j)=>start+Number(j<w-1)),why)
     assert.equal(x.rir,2,why)
    }
   }
  }
 }
}

// Quality is required on every set. An isolated change in one weekly
// visit must not suppress a different visit's earned progression.
for(const [id,level,field,invalid] of [
 ['lever',2,'line','Broke'],['planche',3,'line','Broke'],['hand',3,'entries',1],
 ['hand',2,'exits',1],['one',2,'right',0],['ninety',3,'press','Missed']
]){
 const s=logweek(logweek(athlete(id,level),1),2)
 const x=work(s,2).find(x=>x.adaptiveSkill)
 const a=s.logs[x.id]
 a.sets.at(-1).setup[field]=invalid
 assert.equal(api.verdict(a,s,x.id),'Hold',x.n)
 const y=work(s,3).find(y=>y.track===x.track)
 assert.deepEqual([y.s,y.r,y.skillAttempts],[x.s,x.r,x.skillAttempts],x.n)
 if(id==='lever')assert.equal(work(s,3).at(-1).r,'7s')
}
{
 let s=athlete('pullup',2,{'Strict pull-up':2})
 for(let w=1;w<=4;w++){
  if(w<4)assert.deepEqual(reps(work(s,w)[0]),Array(2+w).fill(1))
  s=logweek(s,w)
 }
 const flat=review(s,5).next
 assert.deepEqual(reps(work(flat,5)[0]),[1,1,1,1,1])
 const improved=review(s,5,'gain').next
 assert.deepEqual(reps(work(improved,5)[0]),[2,2,1,1])
}
{
 const s=logweek(athlete('chin',1),1)
 const x=work(s,1)[0]
 s.logs[x.id].firstRir='1'
 assert.equal(api.verdict(s.logs[x.id],s,x.id),'Hold')
 assert.deepEqual(reps(work(s,2)[0]),reps(x))
 s.logs[x.id].firstRir='2'
 s.logs[x.id].sets.at(-1).setup.support='different support'
 assert.deepEqual(reps(work(s,2)[0]),reps(x))
}
{
 // A fresh test alone cannot unlock an advanced shape. Two quality
 // checks can suggest a separate trial while keeping working holds intact.
 let s=fixture({push:'planche',p:2,pull:'lever',q:3,classic2:true,days:2,focus:[]})
 const holds=w=>work(s,w).filter(x=>['Tuck planche','Straddle front lever'].includes(x.n))
 for(let w=1;w<=8;w++){
  s=logweek(s,w)
  if(w===4||w===8){
   s=review(s,w+1).next
   const next=holds(w+1)
   assert.equal(next.length,4)
   for(const x of next){
    assert.equal(x.r,w===4?'7s':'8s')
    assert.equal(/separate trial/i.test(x.basis),w===8)
   }
  }
 }
}
{
 let s=fixture({push:'hand',p:3,pull:'one',q:3,classic2:true,days:2,focus:[]})
 for(let w=1;w<=16;w++){
  s=logweek(s,w)
  if(w%4===0)s=review(s,w+1).next
 }
 const next=work(JSON.parse(JSON.stringify(s)),1)
 assert.equal(next.length,4)
 for(const x of next){
  if(x.n==='Freestanding handstand')assert.equal(x.skillAttempts,6)
  else assert.deepEqual([x.n,x.s,x.r],['One-arm pull-up',4,1])
 }
}
console.log('Classic 2.0 skill standards, timed holds, bodyweight progression and reserve passed')
