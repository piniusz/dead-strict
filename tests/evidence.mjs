// Deliberately run the same tracker, morning checks and block decisions used
// in production. Synthetic matched controls must still earn their increases.
import assert from 'node:assert/strict'
import {api,levels,cfg,fixture,dates,logday,movements} from './helpers/training.mjs'
const pairs=levels.filter(x=>x.side==='push').flatMap(p=>levels.filter(x=>x.side==='pull')
 .flatMap(q=>[2,3,4].map(days=>({push:p.id,p:p.level,pull:q.id,q:q.level,days}))))
const solo=levels.map(x=>cfg(x.id,x.level,2))
const dayD=n=>new Date(Date.UTC(2026,7,10+n)).toISOString().slice(0,10)
const results={},seen=new Set()
function run(plan,variant,offset=0){
 const both=plan.push!=='none'&&plan.pull!=='none'
 let s=fixture({...plan,side:both,arms:both,rings:both})
 for(let w=1;w<=3;w++)for(let i=0;i<plan.days;i++){
  const order=variant==='backfill'?[0,3,1,2][w]:w
  const date=variant==='compressed'?dayD((w-1)*plan.days+i+offset):variant==='duplicate'?dayD(offset):dates(order,i,plan.days)
  const changed=variant==='backfill'&&w===1||variant==='changedMiddle'&&w===2||variant==='changedLatest'&&w===3
  s=logday(s,w,i,null,{date,check:variant!=='pending',edit(c){
   if(!c.x.key)return
   if(changed)c.f.changed=true
   if(variant==='mixed'&&c.rows.length>1)c.rows.at(-1).value=c.val+1
   if(variant==='noCheckbox')c.f.confirmed=false
   if(variant==='assisted')for(const row of c.rows)row.setup.assistance=['box','wall'].includes(api.movementKind(c.x.n))?'More':'Other'
   if(variant==='interrupted'&&c.rows.length>1){c.rows.at(-1).done=false;c.f.stop='Interrupted'}
   if(variant==='break')c.f.form=true
  }})
 }
 for(const t of movements(s,4)){
  const rule=api.decision(s,t,5,null,'keep')
  // The added kg is harder on weighted work. A taller head target is
  // easier, and a kg entry cannot establish difficulty on untargeted skills.
  const heavier=variant==='mixed'&&(t.weighted||t.name==='Box HSPU')
  const expected=heavier||['control','paired','changedMiddle','noCheckbox'].includes(variant)
  assert.equal(rule.action==='Advance',expected,JSON.stringify({plan,variant,offset,move:t.key,rule}))
  if(variant==='control')seen.add(t.name)
  const row=results[variant]??={checked:0,advanced:0}
  row.checked++
  if(rule.action==='Advance')row.advanced++
 }
}
for(const option of solo){
 for(let i=0;i<7;i++)run(option,'compressed',i)
 for(const v of ['backfill','control','changedMiddle','changedLatest','duplicate','mixed','noCheckbox','assisted','pending','interrupted','break'])run(option,v)
}
for(const pair of pairs)run(pair,'paired')
assert.equal(results.control.advanced,44)
assert.equal(results.paired.advanced,1963)
assert.equal(results.compressed.checked,308)
console.log('Production evidence checks · '+seen.size+' named tests · '+pairs.length+' paired schedules')
console.table(results)
