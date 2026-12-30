// Use the real Set details form, workout controls, timers and stored results.
const {run,assert}=require('./dom.cjs')

const card='.quickCard[data-card="0"] '
const finish='#track [data-do=finish]'
const attempts={attempts:5,entries:4,exits:4,best:9}
const phases={lower:'Clean',transition:'Clean',press:'Clean'}
const paths=[
 ['hand',3,attempts,9,9],
 ['hand',2,{...attempts,best:4},4,4],
 ['ninety',3,phases,1,1],
 ['one',2,{left:1,right:1},1,1]
]
function record(t,setup,score){
 for(const [key,value] of Object.entries(setup))t.change('#setDetails [data-setup="'+key+'"]',String(value))
 const count=t.$('#setDetails [name=count]')
 if(count.type!=='hidden')t.change('#setDetails [name=count]',String(score))
 t.save('#setDetails')
 assert(!t.$('#dialog').open,t.$('#setDetails .measureError')?.textContent)
}
async function main(){
 const {fixture,cfg}=await import('../helpers/training.mjs')
 const make=(goal,level)=>fixture({...cfg(goal,level),adaptive:true,focus:[]},{'Wall heel pulls':4})
 for(const [goal,level,setup,workScore,testScore] of paths){
  const t=run(make(goal,level))
  t.click('[data-track="0"]')
  const count=t.draft().cards[0].rows.length
  for(let j=0;j<count;j++){
   // A previous set's outcomes must never become the next set's results.
   assert(!t.$(card+'[data-do=done]'))
   t.click(card+'.editSet')
   const first=Object.keys(setup)[0]
   assert.equal(t.$('#setDetails [data-setup="'+first+'"]').value,'')
   record(t,setup,workScore)
   t.click(card+'[data-do=done]')
   assert(!t.draft().hold)
   assert(t.draft().cards[0].rows[j].done)
  }
  t.click(finish)
  const log=t.data().logs['1-0-0']
  assert.equal(log.snapshot.adaptiveSkill,true)
  if(goal==='hand'){
   assert.equal(log.snapshot.skillAttempts,5)
   assert.equal(log.sets.length,1)
  }
  assert.equal(log.actual,Array(count).fill(workScore).join(', '))
  for(const set of log.sets)for(const [k,v] of Object.entries(setup))assert.equal(set.setup[k],String(v))
  t.close()

  const u=run({...make(goal,level),week:4})
  u.click('[data-session="2"]')
  u.click('[data-track="2"]')
  const c=u.draft().cards[0]
  assert(c.b.adaptiveSkill)
  assert(u.$('.focusTarget').textContent.includes(c.b.target))
  u.click('.focusSet .editSet')
  if(goal==='one'){
   u.change('#setDetails [data-setup=left]','4')
   u.change('#setDetails [data-setup=right]','1')
   u.save('#setDetails')
   assert.match(u.$('#setDetails .measureError').textContent,/three singles/)
  }
  record(u,goal==='one'?{left:3,right:1}:setup,testScore)
  u.click('#track .saveSet [data-do=done]')
  assert(!u.draft().hold)
  u.click(finish)
  const result=u.data().benchmarks[c.id]
  assert.equal(result.max,testScore)
  assert.equal(result.confirmed,false)
  if(goal==='one')assert.deepEqual([result.setupValues.left,result.setupValues.right],['3','1'])
  u.close()
 }
 console.log('Skill rounds in Quick log and Focus retests preserve counted outcomes and weaker-side scoring')
 for(const [goal,level] of [['planche',3],['lever',2]]){
  const t=run(make(goal,level))
  t.click('[data-track="0"]')
  t.click(card+'[data-do=done]')
  assert(t.draft().hold)
  t.exec('live.hold.startedAt=Date.now()-10000')
  t.click('#track [data-do=stop]')
  assert.match(t.$(card).textContent,/record your line/)
  t.click(card+'.quickEdit')
  record(t,{line:'Clean'},5)
  const [first,second]=t.draft().cards[0].rows
  assert.equal(first.setup.line,'Clean')
  assert(!second.setup.line)
  t.close()
 }
 console.log('Straight-arm timers preserve clean seconds and ask for fresh line quality on each hold')
}
main().catch(e=>{console.error(e);process.exit(1)})
