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
 assert.deepEqual(reps(work(improved,5)[0]),[2,1,1,1])
 assert.deepEqual(reps(work(logweek(improved,5),6)[0]),[2,2,1,1])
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
 // checks can qualify the primary slot, but the hold volume must be earned.
 let s=fixture({push:'planche',p:2,pull:'lever',q:3,classic2:true,days:2,focus:[]},
  {'Tuck planche':12,'Straddle front lever':12})
 const holds=w=>work(s,w).filter(x=>['Tuck planche','Straddle front lever'].includes(x.n))
 for(let w=1;w<=8;w++){
  s=logweek(s,w)
  if(w===4||w===8){
   s=review(s,w+1).next
   const next=holds(w+1)
   assert.equal(next.length,4)
   for(const x of next){
    assert.equal(x.r,w===4?'7s':'8s')
    assert.equal(/two clean 12 s checks/i.test(x.basis),w===8)
    assert.equal(x.setupsBySet,undefined)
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


// A top hold is an individual set, not a change to the tested shape or
// the secondary slot. Both directions can earn a trial in the same week.
const staged=(s,w)=>work(s,w).filter(x=>x.progression?.change)
const train=(s,start,end)=>{
 for(let w=start;w<=end;w++){
  s=logweek(s,w)
  if(w%4===0)s=review(s,w+1).next
 }
 return s
}
{
 const config={push:'planche',p:2,pull:'lever',q:3,classic2:true,days:2,focus:[]}
 const initial=fixture(config,{'Tuck planche':12,'Straddle front lever':12})
 const under=fixture(config,{'Tuck planche':10,'Straddle front lever':11})
 assert.equal(staged(train(under,1,9),10).length,0)
 const ready=train(initial,1,9)
 // One short check cannot be paired with the opening baseline.
 const short=structuredClone(ready)
 for(const {key} of staged(ready,10))short.tests[5][key].max=11
 assert.equal(staged(short,10).length,0)
 let s=ready
 for(const [w,state,count,seconds] of [
  [10,'Explore',1,[3,8,8]],[11,'Explore',1,[4,8,8]],[12,'Explore',1,[5,8,8]],
  [13,'Establish',2,[5,5,8]],[14,'Consolidate',3,[5,5,5]]
 ]){
  const trials=staged(s,w)
  assert.equal(trials.length,2,'W'+w)
  s=train(s,w,w)
  for(const x of trials){
   const {base,candidate,top,newTrial}=x.progression
   assert.deepEqual([x.progression.state,top,newTrial],[state,count,w===10])
   assert.equal(base,x.reference.legs)
   assert.equal(candidate,base==='Tuck'?'Advanced tuck':'Full')
   assert.deepEqual(reps(x),seconds)
   const a=s.logs[x.id]
   assert.equal(api.verdict(a,s,x.id),'Progress')
   assert.deepEqual(a.sets.map(r=>r.setup.legs),seconds.map((_,j)=>j<count?candidate:base))
   const mismatch=structuredClone(a)
   mismatch.sets.at(-1).setup.legs=count===3?base:candidate
   assert.equal(api.verdict(mismatch,s,x.id),'Hold')
  }
 }
 for(const w of [15,16])assert.equal(staged(s,w).length,0)
 // W4 and W8 passed. A W12 carry or skip is not another attempt. The
 // closing review must pair W16 with W8, yet respect a rejected W8.
 const completed=logweek(logweek(s,15),16)
 const trials=staged(ready,10)
 for(const {key} of trials){
  const t=api.movements(completed,16).find(t=>t.key===key)
  const base=completed.tests[9][key],fresh={...base,date:'2026-11-27'}
  const check=()=>api.adaptiveSkillReview(completed,t,base,fresh).reason
  for(const marker of ['carried','skip']){
   completed.tests[13][key]={...base,[marker]:true}
   assert.match(check(),/two clean 12 s checks/i)
  }
  completed.tests[13][key]={...base,carried:true}
  completed.reviews[9][key].reviewHold=true
  assert.doesNotMatch(check(),/two clean 12 s checks/i)
  delete completed.reviews[9][key].reviewHold
 }
 const saved=review(completed,17,a=>{delete a.carried})
 for(const {key} of trials)assert.match(saved.reviews[key].reason,/two clean 12 s checks/i)
 const closing=JSON.parse(JSON.stringify(saved.next))
 const next=staged(closing,1)
 assert.equal(next.length,2)
 for(const x of next){
  assert.deepEqual(reps(x),[5,5,5])
  assert.equal(x.progression.state,'Consolidate')
 }
 const resumed=staged(logweek(closing,1),2)
 assert.equal(resumed.length,2)
 for(const x of resumed)assert.deepEqual(reps(x),[6,5,5])
 // A failed top hold returns to full old holds; even after two clean
 // visits there is no isolated new trial just before the taper.
 const missed=logweek(ready,10,c=>{if(c.x.progression?.change)c.rows[0].reps=2})
 for(const x of trials){
  assert(api.classic2TrialMiss(missed.logs[x.id]))
  const retry=work(missed,11).find(y=>y.track===x.track)
  assert.equal(retry.progression,undefined)
  assert.deepEqual(reps(retry),[8,8,8])
 }
 const late=train(missed,11,12)
 assert.equal(staged(late,13).length,0)
 assert.equal(staged(train(late,13,13),14).length,0)
}
{
 const s=train(fixture({push:'planche',p:4,pull:'lever',q:2,classic2:true,days:2,focus:[]},
  {'Straddle planche':12,'Advanced tuck front lever':12}),1,9)
 const changes=staged(s,10)
 assert.deepEqual(changes.map(x=>x.progression.candidate).sort(),['Full','Straddle'])
 const completed=logweek(s,10)
 for(const x of changes){
  assert.deepEqual(reps(x),[3,8,8])
  assert.equal(api.verdict(completed.logs[x.id],completed,x.id),'Progress')
  const t=api.movements(s,10).find(t=>t.key===x.key)
  assert.match(api.milestone(s,t,10),/12 s tests.*3 to 5 s/)
 }
}
{
 const lean=train(athlete('planche',1),1,9)
 const x=staged(lean,10)[0]
 assert.equal(x.progression.change,'lean')
 assert.deepEqual(reps(x),[5,8,8])
 assert.deepEqual(x.setupsBySet,[{lean:.5},{lean:0},{lean:0}])
 const done=logweek(lean,10)
 assert.equal(api.verdict(done.logs[x.id],lean,x.id),'Progress')
 assert.deepEqual(reps(staged(done,11)[0]),[5,5,8])
}
{
 const assisted=(name='red band',max=3)=>{
  const s=fixture({push:'ninety',p:3,pull:'one',q:2,classic2:true,days:3,focus:[]},
   {'Assisted one-arm pull-up':max,'Assisted 90° push-up':max})
  for(const a of Object.values(s.tests[1]))if(a.setupValues.assistance==='Band')a.nextSupport=name
  return s
 }
 for(const start of [1,2,3]){
  const before=train(assisted('red band',start),1,3)
  const r=review(logweek(before,4),5,(a,t)=>{
   if(!/^Assisted /.test(t.name))return
   a.max=2
   if('left' in a.setupValues)a.setupValues={...a.setupValues,left:3,right:2}
  })
  const singles=work(r.next,5).filter(x=>/^Assisted /.test(x.n))
  assert.equal(new Set(singles.map(x=>x.key)).size,2)
  for(const x of singles){
   assert.equal(r.reviews[x.key].action,start===3?'Repeat':'Advance')
   if(start<=2)assert.match(r.reviews[x.key].reason,/tested support/i)
  }
  if(start<=2){
   const next=train(r.next,5,7)
   assert.equal(staged(next,7).length,0)
   for(const x of work(next,7).filter(x=>/^Assisted /.test(x.n)))assert.equal(x.s,4)
  }
 }
 let s=train(assisted(),1,5)
 for(const [w,count] of [[6,1],[7,2],[9,3],[10,4]]){
  const trial=staged(s,w)
  assert.equal(trial.length,2)
  s=logweek(s,w)
  for(const x of trial){
   assert.deepEqual([x.r,x.s,x.progression.top],[1,4,count])
   const a=s.logs[x.id]
   assert.equal(api.verdict(a,s,x.id),'Progress')
   assert.deepEqual(a.sets.map(z=>z.setup.support),reps(x).map((_,j)=>j<count?'red band':x.reference.support))
   const wrong=structuredClone(a)
   wrong.sets[0].setup.support=''
   assert.equal(api.verdict(wrong,s,x.id),'Hold')
  }
  if(w===7)s=train(s,8,8)
 }
 const none=train(assisted(''),1,5)
 assert.equal(staged(none,6).length,0)
 const heavier=assisted('15 kg')
 for(const a of Object.values(heavier.tests[1]))if(a.nextSupport)Object.assign(a.setupValues,{assistance:'Counterweight',support:'10 kg'})
 assert.equal(staged(train(heavier,1,5),6).length,0)
}
{
 // Inflated first-set estimates at bodyweight cannot overrule a flat check.
 let s=athlete('chin',2)
 for(let w=1;w<=4;w++)s=logweek(s,w,c=>{if(c.x.key)c.f.first=c.f.last='4'})
 const flat=review(s,5).next
 for(const x of work(flat,5)){
  assert(x.rirConflict&&x.rirBias>0&&!x.calibration.allowUp)
  assert.deepEqual(reps(x),reps(work(s,3).find(y=>y.track===x.track)))
 }
}
console.log('Classic 2.0 skill standards, staged holds, assisted trials, rollover and reserve passed')
