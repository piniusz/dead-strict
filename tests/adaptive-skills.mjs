import assert from 'node:assert/strict'
import {api,dates,fixture,cfg,fill,logweek,review} from './helpers/training.mjs'

// Each check below represents a different visit. The benchmark is kept
// separate from the work at that setup and from the two later retests.
function practice(name,max,setup){
 const t={key:name,name,seconds:/planche|lever|handstand/i.test(name)}
 const base={max,setupValues:setup,date:dates(1,0)}
 const s={tests:{1:{[name]:base}},reviews:{}},rows=[]
 function plan(w){
  const x={n:name,testKey:name,adaptiveSkill:true,reference:api.referenceSetup(s,t,{n:name},w,base)}
  api.adaptiveSkill(s,w,t,base,x,rows)
  return x
 }
 function work(w,good=true){
  const x=plan(w),reps=parseInt(x.r)
  const z={...setup}
  if(x.skillAttempts)Object.assign(z,{attempts:x.skillAttempts,entries:x.skillAttempts-1,exits:x.skillAttempts-1,best:3})
  if('left' in z)z.left=z.right=reps
  const a={snapshot:x,workoutDate:dates(w,0),complete:'yes',form:'yes',joints:'ok',slow:'no',
   sets:Array.from({length:x.s},()=>({reps,setup:{...z},value:0,unit:'kg'})),
   actual:Array(x.s).fill(reps).join(', '),actualLoad:'0'}
  assert.equal(api.adaptiveSkillSetIssue(a),'')
  assert.equal(api.verdict(a),'Progress')
  rows.push({a,w,good})
  return a
 }
 function check(w,values={},overrides={}){
  const a={...base,date:dates(w,2),setupValues:{...setup,...values},...overrides}
  return api.adaptiveSkillReview(s,t,base,a)
 }
 function save(w){
  const review=check(w)
  s.reviews[w+1]={[name]:review}
  s.tests[w+1]={[name]:{...base,date:dates(w,2)}}
  return review
 }
 return {s,t,base,rows,plan,work,check,save}
}
for(const name of ['Tuck planche','Tuck front lever']){
 const z={legs:'Tuck',line:'Clean',assistance:'None'}
 if(name.includes('planche'))Object.assign(z,{toes:'None',lean:7})
 const p=practice(name,10,z)
 assert.deepEqual([1,2,3].map(w=>p.work(w).snapshot.r),['5s','6s','7s'])
 assert.equal(p.save(4).action,'Advance')
 assert.deepEqual([5,6,7].map(w=>p.work(w).snapshot.r),['7s','7s','8s'])
 assert.doesNotMatch(p.plan(9).basis,/optional separate trial/i)
 assert.match(p.save(8).reason,/two clean 10 s checks/i)
 assert.match(p.plan(9).basis,/optional separate trial/i)
 assert.equal(p.check(8,{line:'Broke'}).action,'Hold')
 assert.equal(p.check(8,{legs:'Advanced tuck'}).action,'Hold')
 assert.equal(p.check(8,{},{max:9}).action,'Repeat')
 assert.equal(p.check(8,{},{confirmed:false}).action,'Hold')
 p.s.tests[9][name].date=p.s.tests[5][name].date
 assert.doesNotMatch(p.plan(9).basis,/optional separate trial/i)
 p.s.tests[9][name].date=dates(8,2)
 p.s.reviews[5][name].reviewHold=true
 assert.doesNotMatch(p.plan(9).basis,/optional separate trial/i)
 const logged=p.rows.at(-1).a
 logged.sets.at(-1).setup.line='Broke'
 assert.equal(api.verdict(logged),'Hold')
 assert.doesNotMatch(p.plan(9).basis,/optional separate trial/i)
 const short=practice(name,6,z)
 assert.equal(short.work(1,false).snapshot.r,'3s')
 assert.equal(short.plan(2).r,'3s')
}
for(const name of ['Assisted one-arm pull-up','Assisted 90° push-up']){
 const unilateral=name.includes('one-arm')
 const z={assistance:'Band',support:'blue',...unilateral?
  {left:3,right:3,grip:'Rings',direction:'Vertical',range:'Full'}:
  {lower:'Clean',transition:'Clean',press:'Clean'}}
 const p=practice(name,3,z)
 assert.deepEqual([1,2,3,5].map(w=>p.work(w).snapshot.s),[3,3,4,4])
 assert.equal(p.plan(6).s,3)
 assert.match(p.plan(6).basis,/small reduction/i)
 assert.equal(p.check(4).action,'Advance')
 assert.equal(p.check(4,{support:'red'}).action,'Hold')
 assert.equal(p.check(4,unilateral?{left:3,right:2}:{},{max:2}).action,'Repeat')
 assert.equal(p.check(4,unilateral?{right:1}:{press:'Missed'}).action,'Hold')
 const previous=p.rows.at(-1),logged=previous.a
 previous.good=false
 assert.doesNotMatch(p.plan(6).basis,/small reduction/i)
 previous.good=true
 logged.workoutDate=p.rows.at(-2).a.workoutDate
 assert.doesNotMatch(p.plan(6).basis,/small reduction/i)
 logged.workoutDate=dates(5,0)
 logged.sets.at(-1).setup.support='red'
 assert.equal(api.verdict(logged),'Hold')
 assert.doesNotMatch(p.plan(6).basis,/small reduction/i)
 const row=logged.sets.at(-1)
 Object.assign(row.setup,{support:'blue'},unilateral?{left:1,right:0}:{press:'Missed'})
 assert.equal(api.verdict(logged),'Hold')
 logged.form='no'
 assert.equal(api.verdict(logged),'Reduce')
 const full=practice(name.replace('Assisted ',''),3,{...z,assistance:'None',direction:'None',support:''})
 for(const w of [1,2,3,5])full.work(w)
 assert.equal(full.plan(6).s,4)
 assert.doesNotMatch(full.plan(6).basis,/small reduction/i)
 const one=practice(name,1,unilateral?{...z,left:1,right:1}:z)
 for(const w of [1,2,3])assert.equal(one.work(w).snapshot.s,2)
 assert.doesNotMatch(one.plan(5).basis,/small reduction/i)
}
{
 const p=practice('Freestanding handstand',10,{attempts:5,entries:4,exits:4,best:10,assistance:'None'})
 assert.deepEqual([1,2,3].map(w=>p.work(w).snapshot.skillAttempts),[5,5,6])
 assert.equal(p.plan(5).s,1)
 assert.equal(p.plan(5).r,'3s')
 assert.equal(p.check(4,{entries:2,best:60},{max:60}).action,'Repeat')
 assert.equal(p.check(4,{attempts:6,entries:5,exits:5}).action,'Repeat')
 assert.equal(p.check(4,{exits:3}).action,'Hold')
 assert.equal(p.check(4,{assistance:'Wall'}).action,'Hold')
 assert.equal(p.save(4).action,'Advance')
 assert.match(p.save(8).reason,/two checks/i)
 const a=p.rows.at(-1).a
 a.sets[0].setup.entries=1
 assert.equal(api.verdict(a),'Hold')
 assert.equal(p.plan(5).skillAttempts,5)
 assert.equal(api.adaptiveSkillReview(p.s,p.t,p.base,null),null)
 assert.equal(api.adaptiveSkillReview(p.s,{name:'Weighted pull-up'},p.base,p.base),null)
}
console.log('Adaptive hold standards, bilateral singles, complete transitions and balance denominators passed')

// Exercise the real slot identities, measured work, recovery and review
// machinery. A skill should behave the same on the pull-first day of a
// two-goal cycle as when it is the only specific goal.
const stages=[
 ...['planche','lever'].flatMap(id=>[1,2,3,4].map(level=>cfg(id,level))),
 cfg('hand',1),cfg('hand',2),cfg('hand',3),
 cfg('one',2),cfg('one',3),cfg('ninety',3),cfg('ninety',4)
].map(c=>({...c,push:c.push==='none'?'general':c.push,pull:c.pull==='none'?'general':c.pull}))
stages.push({push:'planche',p:3,pull:'lever',q:3},{push:'ninety',p:3,pull:'one',q:2},{push:'hand',p:3,pull:'lever',q:4})
for(const opts of stages){
 let s=fixture({...opts,days:3,adaptive:true,focus:['arms','shoulders']},{'Wall heel pulls':4})
 const items=api.movements(s,1)
 assert.equal(items.length,opts.push==='general'||opts.pull==='general'?1:2)
 const weeks=opts.push==='ninety'&&opts.pull==='one'?16:9
 for(let w=1;w<=weeks;w++){
  const sessions=api.sessionWeek(s,w)
  const main=sessions.flatMap(d=>d.list).filter(x=>x.adaptiveSkill&&x.adaptiveRole==='primary')
  if([4,8,16].includes(w)){
   const checks=sessions.flatMap(d=>d.benchmarks)
   assert.equal(checks.length,items.length)
   for(const b of checks){
    assert(!b.reason,b.t.name+' blocked by '+b.reason)
    const card=api.trackItems(s,w,b.day).find(c=>c.b?.id===b.id)
    assert(card,b.t.name+' missing retest')
    fill(card)
    Object.assign(card.rows[0].setup,b.a.setupValues)
    const done=api.trackResult(s,{w,i:b.day,date:dates(w,b.day),cards:[card]})
    assert.equal(done.benchmarks[b.id].max,b.a.max,b.t.name)
   }
  }else{
   assert.equal(main.length,items.length)
   for(const x of main){
    const k=api.movementKind(x.n)
    assert(x.s>0&&x.reference,x.n+' · W'+w)
    if(k==='balance')assert.equal(x.skillAttempts,w<=2?5:6,x.n+' · W'+w)
    if([6,11].includes(w)&&/^Assisted /.test(x.n))assert.match(x.basis,/small reduction/i)
    if(w===15)assert.equal(x.s,2)
    if(w===9&&['planche','lever'].includes(k))assert.match(x.basis,/optional separate trial/i)
   }
  }
  s=logweek(s,w)
  if(w%4===0){
   const r=review(s,w+1)
   for(const t of items){
    const rule=r.reviews[t.key]
    assert.equal(rule.action,'Advance',t.name+' · W'+w+' · '+rule.reason)
   }
   s=r.next
  }
 }
}
console.log('Adaptive training and review integration across '+stages.length+' skill stages and pairings passed')

// Two good weeks and a good benchmark must never hide an unverified last
// attempt. A long best hold alone cannot rescue a low success rate.
for(const [id,level,change] of [
 ['planche',3,{line:'Broke'}],['lever',2,{legs:'Full'}],
 ['hand',3,{entries:2,best:20}],['one',2,{support:'red band'}],
 ['one',2,{left:0}],['ninety',3,{press:'Missed'}]
]){
 let s=fixture({...cfg(id,level),adaptive:true})
 for(let w=1;w<=3;w++)s=logweek(s,w,c=>{
  if(w===3&&c.x.adaptiveRole==='primary')Object.assign(c.rows.at(-1).setup,change)
 })
 const t=api.movements(s,1)[0],a=s.logs['3-'+t.tracks[0]]
 assert.notEqual(api.verdict(a),'Progress',id)
 assert.equal(api.reviewEvidence(s,t,5).good,false,id)
 const rule=review(s,5).reviews[t.key]
 assert.notEqual(rule.action,'Advance',id)
 assert.equal(rule.reviewHold,true,id)
}
console.log('Last-session skill failures stay uncredited despite a successful retest')
