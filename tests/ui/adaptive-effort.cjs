// A close-to-failure finish is optional and only applies on the final
// isolation set. The rep suggestion must not reset the lower end of a range.
const {run,assert}=require('./dom.cjs')
const action=name=>'#track [data-do="'+name+'"]'

async function main(){
 const {api,fixture,logweek}=await import('../helpers/training.mjs')
 const s=fixture({push:'wall',pull:'chin',p:2,q:3,days:3,adaptive:true,focus:['arms','shoulders']})
 assert.match(api.liftScript(s,[1]).script,/2 RIR earlier - Final set 0-1 RIR/)
 const week=logweek(s,1,c=>{if(c.x.finalRir)c.rows.at(-1).rir='0'})
 const t=run({...week,week:2})
 t.click('[data-track="0"]')
 const cards=t.draft().cards
 const i=cards.findIndex(c=>c.x.finalRir&&c.rows.length>1&&c.x.repAim>c.target)
 assert(i>=0,'a clean first week earns a suggested rep')
 const c=cards[i],card='.quickCard[data-card="'+i+'"] '
 assert.equal(c.x.rir,2)
 assert.equal(c.x.r,c.x.range)
 assert(c.rows.every(r=>r.reps===c.x.repAim))
 assert.match(t.$(card+'.quickGoal').textContent,/2 RIR/)
 assert(cards.filter(k=>k.x.adaptiveRole!=='isolation').every(k=>!k.x.finalRir))
 for(let j=0;j<c.rows.length-1;j++){
  t.change(card+'[data-field=rir]',j===0?'1':'2')
  t.click(card+'[data-do=done]')
  if(j===0)assert.match(t.$(card+'.twarn').textContent,/Harder than planned/)
 }
 assert.match(t.$(card+'.quickGoal').textContent,/Final set · 0–1 RIR/)
 t.click(action('overview'))
 assert.match(t.$('.trackCard[data-card="'+i+'"]').textContent,/2 RIR earlier · Final set 0–1 RIR/)
 t.click(action('focus'))
 t.change('#jumpLift',String(i))
 const target=t.$('.focusTarget').textContent
 assert.match(target,/Final set · 0–1 RIR/)
 assert(target.includes(c.x.range)&&target.includes('Try '+c.x.repAim))
 t.click(action('quick'))
 t.change(card+'[data-field=reps]',String(c.target))
 t.change(card+'[data-field=rir]','0')
 t.click(card+'[data-do=done]')
 t.click(action('focus'))
 assert.match(t.$('.rateHint').textContent,/0–1 RIR/)
 assert.doesNotMatch(t.$('.rateHint').textContent,/Harder than planned/)
 t.click(action('finish'))
 const a={...t.data().logs[c.id],joints:'ok'}
 assert.equal(a.complete,'yes')
 assert.equal(a.firstRir,'1')
 assert.equal(a.lastRir,'0')
 assert.equal(a.snapshot.finalRir,'0–1')
 assert.equal(a.snapshot.repAim,c.x.repAim)
 assert.equal(t.exec('assessmentSignals(state.logs["'+c.id+'"]).gap'),0)
 assert.equal(api.verdict(a),'Progress')
 t.close()
 const grade=changes=>api.verdict({...a,...changes})
 const sets=structuredClone(a.sets)
 sets.at(-1).rir='1'
 assert.equal(grade({sets,lastRir:'1'}),'Progress')
 // A zero in the middle must not be hidden by an on-target final effort.
 sets[0].rir='2'
 sets.splice(1,0,{...sets[0],rir:'0'})
 sets.forEach((r,j)=>r.number=j+1)
 assert.equal(grade({sets,actual:sets.map(r=>r.reps).join(', '),lastRir:'1',firstRir:'2',
  snapshot:{...a.snapshot,s:sets.length}}),'Repeat')
 assert.equal(grade({firstRir:'0'}),'Repeat')
 assert.equal(grade({slow:'yes'}),'Repeat')
 assert.equal(grade({joints:'worse'}),'Pause')
 assert.equal(grade({form:'no'}),'Reduce')
 assert.equal(grade({complete:'no',stopReason:'Failed'}),'Reduce')
 assert.equal(grade({stopReason:'Pain'}),'Hold')
 for(const change of [{adaptive:false},{adaptiveRole:'primary'},{finalRir:undefined},{light:true},{modified:true},{s:c.x.s+1}]){
  assert.equal(grade({snapshot:{...a.snapshot,...change}}),'Repeat')
 }
 const meta={baseSets:2,cutSets:0,volumeBonus:1,boxDepth:12,boxStep:0}
 const saved=api.feedbackRecord({...c.x,...meta},{})
 for(const [key,val] of Object.entries(meta))assert.equal(saved.snapshot[key],val)
 assert.deepEqual(api.feedbackRecord({...c.x,finalRir:undefined},{},saved).snapshot,saved.snapshot)
 console.log('Optional rep aims and final-set RIR survive Quick log, All sets, Focus, export and recovery grading.')
}
main().catch(e=>{console.error(e);process.exit(1)})
