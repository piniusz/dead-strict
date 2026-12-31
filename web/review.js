function effortReview(s,start){
 if(!s.tests||(!s.effortAdjustments&&!s.timeBudgets&&!Object.values(s.logs||{}).some(a=>a.snapshot?.adjustment)))return ''
 const rows=[]
 for(let w=start;w<start+3;w++)for(const [i,d] of plan(s,w).entries()){
  const where='W'+w+' · Day '+(i+1)
  for(const x of d.list){
   const change=x.adjustment
   if(!change)continue
   const a=s.logs?.[x.id],kg=change.kind==='load'
   const prior=kg?'+'+change.kg+' kg':change.base
   const now=kg?'+'+loadOn(x)+' kg':dose(x)
   const result=a?.complete==='yes'&&rangeMet(x,a)?'Stopped at '+x.minSets+' sets as planned.':a?.actual?'Logged '+a.actual+' reps.':a?'Logged.':'Planned.'
   rows.push('<p><b>'+where+' · '+esc(x.n)+'</b><br>'+esc(prior)+' → '+esc(now)+' · '+esc(result)+'<br>'+esc(change.reason)+'</p>')
  }
  if(d.budget)rows.push('<p><b>'+where+' · Time available</b><br>'+esc(budgetNote(d))+'</p>')
 }
 return rows.length?'<details class="brief"><summary>Plan adjustments ('+rows.length+')</summary>'+rows.join('')+'</details>':''
}
function trainingReview(start=blockStart(state.week)){
 const s=state,rows=blockStats(s,start),sum=k=>rows.reduce((n,r)=>n+r[k],0)
 const stats=[['Logs',sum('count')],['Clean',sum('progress')],['Pending',sum('pending')],['Paused',sum('pause')]]
 const notes=[]
 if(sum('pause'))notes.push('Symptoms triggered a pause. Check the affected exercise and its latest recovery feedback before adding load.')
 if(sum('pending'))notes.push('Finish the outstanding morning checks before progressing.')
 if(sum('hold')){
  const reasons=new Set(Object.entries(s.logs||{}).filter(([id,a])=>parseInt(id)>=start&&parseInt(id)<start+4&&verdict(a,s,id)==='Hold').map(([,a])=>a.stopReason))
  const labels=[['Time','Time ran out'],['Interrupted','Session interrupted'],['Equipment','Equipment unavailable'],['Pain','Stopped for pain']].filter(([key])=>reasons.has(key)).map(([,label])=>label)
  notes.push('Hold · '+sum('hold')+'. '+(labels.length?labels.join('. ')+'. ':'')+'Keep the same target and review the log before increasing.')
 }
 if(sum('reduce')||sum('repeat'))notes.push('Reduce · '+sum('reduce')+' / Repeat · '+sum('repeat')+'. Review missed sets, technique and effort.')
 if(!sum('count'))notes.push(classicExtras(s.c)?'Log your exercises to compare weeks. Planned sets and unreviewed imports are excluded.':'Log your main exercises to compare weeks. Planned sets and unreviewed imports are excluded.')
 else if(!notes.length&&sum('progress')===sum('count'))notes.push('Logged work met the targets with normal recovery. Follow the next planned step when ready.')
 const report=s.tests?movements(s,start).map(t=>movementReport(s,t,start)).join(''):''
 const total=sum('count'),clean=sum('progress'),pct=total?Math.round(100*clean/total):0
 const prev=start>1?blockStats(s,start-4).reduce((n,r)=>n+r.count,0):0
 const comparison=prev&&total?(total-prev>=0?'+':'')+(total-prev)+' logs vs previous block':''
 const banner='<section class="reviewHero"><div><small>WEEKS '+start+'–'+(start+3)+'</small><h3>'+(total?clean+' of '+total+' clean':'Awaiting your first log')+'</h3><span>'+(comparison||'Exercise feedback · '+sum('pending')+' pending')+'</span></div><b style="--pct:'+pct+'%"><span>'+(total?pct+'%':'—')+'</span></b></section>'
 const firstPending=Object.keys(s.logs||{}).find(k=>parseInt(k)>=start&&parseInt(k)<start+4&&!s.logs[k].joints)
 const next=firstPending?'<button id="reviewPending" class="btn wide">Finish W'+parseInt(firstPending)+' morning check</button>':''
 const timeline='<div class="trend">'+rows.map(r=>'<div><b>W'+r.w+'</b><span><i style="width:'+100*r.progress/Math.max(1,r.count)+'%"></i></span><small>'+(r.count?r.progress+' / '+r.count:'No logs')+'</small></div>').join('')+'</div>'
 const measure=s.measurements?.[s.week]||{}
 const breakdown=s.c.classic2?'<h3>Classic 2.0</h3><p>'+esc(progressionHelp(s.c))+'</p>'+(report||'<p>Compare your last two visits in Progress → General and muscle work. No max tests are required.</p>'):classicExtras(s.c)&&!report?'<p>Compare your last two visits in Progress → General and muscle work. Review each block after the lighter week. No max tests are required.</p>':
  '<h3>Movement breakdown</h3>'+(report||'<p>Add your baseline tests for a movement review.</p>')+'<details class="path"><summary>How block decisions work</summary><p>Two clean weeks allow a volume build. Three unchanged comparable tests with clean work shift the focus to capacity. Adjustments in two loading weeks lead to easier conditioning. A form break or missed target reduces the dose. Missing evidence holds progression. Unresolved symptoms pause the movement. The block review applies these decisions.</p></details>'
 show('Training review','<div class="reviewPane"><label>Four-week block<select id="reviewRange">'+[1,5,9,13].map(w=>opt(w,'Weeks '+w+'–'+(w+3),start)).join('')+'</select></label>'+banner+'<div class="metrics">'+stats.map(([k,v])=>'<div><b>'+v+'</b>'+k+'</div>').join('')+'</div><div class="tip">'+notes.map(esc).join('<br>')+'</div>'+next+effortReview(s,start)+'<h3>Clean work by week</h3>'+timeline+'<p class="detail">Clean means the target, technique, speed and recovery checks passed. Pending checks are included in the total.</p>'+coachPanel(s,start)+breakdown+'</div>'+
 '<h3>Measurements · History only</h3>'+Object.entries(s.measurements||{}).map(([w,m])=>'<p>W'+esc(w)+' · '+esc(m.kg)+' kg'+(m.arm?' · Arm '+esc(m.arm)+' cm':'')+(m.waist?' · Waist '+esc(m.waist)+' cm':'')+'</p>').join('')+
 '<form id="measure"><p>Record week '+s.week+' without changing your training loads. Use Plan → Bodyweight for future loads. Your current programming weight is '+bodyAt(s,s.week)+' kg.</p><div class="testfields">'+[['kg','Weight (kg)',30,250],['arm','Arm (cm)',10,80],['waist','Waist (cm)',30,220]].map(([k,l,min,max])=>'<label>'+l+'<input type="number" step=".1" min="'+min+'" max="'+max+'" name="'+k+'" '+(k==='kg'?'required':'')+' value="'+esc(measure[k]??(k==='kg'?bodyAt(s,s.week):''))+'"></label>').join('')+'</div><button class="btn wide">Save measurements</button></form>')
 bindCoach(start)
 if(firstPending)$('#reviewPending').onclick=()=>{$('#dialog').close();feedback(firstPending)}
 $('#reviewRange').onchange=e=>trainingReview(+e.target.value)
 $('#measure').onsubmit=e=>{
  e.preventDefault()
  const record=Object.fromEntries([...new FormData(e.target)].filter(([,v])=>v).map(([k,v])=>[k,+v]))
  if(!persist({...s,measurements:{...s.measurements,[s.week]:{...record,date:localDate()}}}))return
  trainingReview(start);toast('Measurements saved')
 }
}
$('#insights').onclick=()=>trainingReview()

function movementReport(s,t,start){
 const a=bench(s,start,t)
 if(!a||a.skip)return ''
 const tests=Object.entries(s.tests).filter(([w,row])=>+w<=start&&row[t.key]&&!row[t.key].skip).map(([week,row])=>({...row[t.key],week:+week}))
 const b=tests.at(-2),delta=b?compareTest(b,a,s.c,false):null
 const change=effortMismatch(b,a)?'Different RIR · compare again':delta==null?(b?'Setup changed':'Baseline'):(delta>0?'+':'')+delta+(a.kg!=null?' kg estimated total':t.seconds?' s':' reps')
 const history=historyFor(s,t,start,start+4)
 const e=reviewEvidence(s,t,start+4)
 const unit=t.seconds?'s':'reps'
 const bars=[0,1,2,3].map(offset=>{
  const w=start+offset, entries=history.filter(h=>h.n===w)
  let target=0,actual=0,known=0
  for(const d of sessionWeek(s,w))for(const x of d.list){
   if(x.key!==t.key||x.replaced||!x.s)continue
   const sets=targetSets(x,s.logs?.[x.id])
   if(Number.isFinite(parseInt(x.r)))for(let j=0;j<sets;j++)target+=targetAt(x,j)
  }
  for(const {a} of entries){
   if(!a.actual?.trim())continue
   known++;actual+=a.actual.trim().split(/[ ,]+/).reduce((n,value)=>n+(Number(value)||0),0)
  }
  return {w,target,actual,known,partial:known<entries.length}
 })
 const max=Math.max(1,...bars.flatMap(r=>[r.target,r.actual]))
 const graph='<div class="repLegend"><span>Target</span><span>Logged '+unit+'</span></div><div class="repBars">'+bars.map(r=>'<div><strong>W'+r.w+'</strong><div><i style="width:'+r.target*100/max+'%"></i><i style="width:'+r.actual*100/max+'%"></i></div><small>'+(r.target||'—')+' / '+(r.known?r.actual+(r.partial?'*':''):'—')+'</small></div>').join('')+'</div>'
 let call=e.pause?'Pause':e.pending?'Review recovery':e.failed?'Reduce':e.slow?'Repeat':e.good?'Ready to build':'Gather evidence'
 let why=e.good?'Two clean weeks recorded. Confirm the next step at block review.':e.msg
 if(s.c.classic2){
  const route=decision(s,t,start+4)
  call=route.action;why=route.reason
 }else if(start===9||start===13&&!history.length){
  const route=fourthRule(s,t)
  call=(s.reviews?.[13]?'Block 4 · ':'Provisional · ')+route.action;why=route.reason
 }
 if(!s.c.classic2&&(boxDay(t)||t.name==='Wall HSPU partials')&&start!==9&&!e.pause&&!e.pending&&!e.failed&&!e.slow){
  why+=' '+e.qualifying+'/2 weeks qualify for a harder setup. '+(boxDay(t)?'Record the load and three top-of-range sets.':'Confirm depth, support and actual reps at 4×2 or 3×3.')
 }
 const recorded=history.filter(r=>r.a.actual?.trim()).length
 const chartNote=bars.some(r=>r.partial)?' * Some sets have no recorded reps or seconds.':''
 const last=history.at(-1)
 return '<section class="reportCard"><header><b>'+esc(t.name)+'</b><small>'+esc(change)+'</small></header><span class="detail">'+esc(setupLabel(t,a))+'</span><p>'+esc(resultLabel(t,a))+' · '+e.clean+' clean loading sessions</p>'+graph+'<div class="detail">Targets may change. '+recorded+' entries with actual '+unit+'. Dashes indicate no value. Tests and practice excluded.'+chartNote+'</div><div class="nextDose"><b>'+esc(call)+'</b><p>'+esc(why)+'</p></div>'+
 (last?'<p class="detail">Latest · W'+last.n+' · '+esc(last.v)+' · '+esc(last.a.speed||'Speed unreported')+'</p>':'')+
 '<details class="path"><summary>Tests and feedback</summary>'+tests.map(v=>'<p>W'+v.week+' · '+esc(resultLabel(t,v))+'</p>').join('')+history.map(r=>'<p>W'+r.n+' · '+esc(r.v)+' · '+esc(r.a.actual||'No set values')+' '+esc(r.a.notes||'')+'</p>').join('')+'</details></section>'
}

function blockBrief(s,start){
 const f=strain(s,start)
 const status=f.widespread?'Possible accumulated fatigue across push and pull.':f.patterns.length?f.patterns.join(' and ')+' work needed adjustments on multiple days.':f.rows.length?'No repeated pattern across lifts yet.':'No exercise feedback yet.'
 return '<section class="brief"><div class="eyebrow">Block signals · W'+start+'–'+(start+3)+'</div><strong>'+esc(status)+'</strong><p>'+f.flagged.length+' of '+f.rows.filter(r=>!recovery(r.w)).length+' loading entries needed adjustment. A flag means slowing, zero reserve, symptoms, missed work, a form break or a reduced session.</p>'+
 f.areas.map(a=>'<p><b>'+a.joint+'</b> · '+a.days+' day(s) · peak '+a.max+'/10<br>'+esc(a.movements.join(', '))+'</p>').join('')+
 '</section>'
}
function goalPath(s,start){
 const c=s.c,ts=movements(s,start),bw=bodyAt(s,Math.min(start+3,Math.max(start,s.week)))
 let out=''
 for(const side of ['push','pull']){
  const id=c[side],level=side==='push'?c.p:c.q
  if(id==='none')continue
  const [name,...path]=goals[side][id]
  out+='<section class="brief"><div class="eyebrow">'+esc(name)+'</div>'+path.map((n,i)=>i+1==level?'<b>'+esc(n)+'</b>':esc(n)).join(' → ')
  if(c.adaptive||c.classic2||id==='general'){
   const t=ts.find(t=>recoveryGroup(t.name)===side)
   out+='<p>'+esc(id==='general'?'Build to the top of each rep range twice with reserve before increasing difficulty. No maximum test.':t?c.classic2?milestone(s,t,start):adaptiveMilestone(t):'Repeat controlled work, then reassess.')+'</p></section>'
   continue
  }
  if(id==='wall'){
   const t=ts.find(x=>/^(Wall HSPU partials|Full-ROM wall HSPU)$/.test(x.name)),a=t&&bench(s,start,t)
   if(a&&!a.skip){
    const full=t.name==='Full-ROM wall HSPU'||a.full,depth=a.depth??c.block
    const ev=reviewEvidence(s,t,start+4),next=wallNext(s,t,a)
    out+='<p>'+a.max+' tested reps · '+(full?(a.max>=3?'Three-rep milestone reached':'Build to three full reps'):signedWall(depth)+' · '+(next==null?'Check usable height in Goal settings':ev.eligible&&start!==9?'Next test option · '+signedWall(next):ev.qualifying+'/2 verified weeks · Retest only in weeks 4, 8 or 16'))+'</p>'
   }
   out+='<p>Floor → gradually increase deficit → shoulders level with hands → 3 strict back-to-wall reps.</p>'
   for(const t of ts.filter(x=>boxDay(x)||x.wallSlot)){
    const a=bench(s,start,t),slot=t.wallSlot||boxDay(t),volume=slot==='volume'
    out+='<p><b>'+esc(t.day+' · '+slot+' · '+t.setup.split(' · ')[0])+'</b><br>'
    if(t.wallSlot)out+='Wall benchmark · '+a.max+' reps'
    else out+=(a&&!a.skip?'Box test +'+(a.vest||0)+' kg × '+a.max:'Awaiting box test')+' · optional +20 kg × '+(volume?8:5)+'<br>'+(canSwitch(s,t,start+4)?'Wall trial available at review.':'Log two verified weeks at each setup with a floor or deeper wall test of 2+ reps. Confirm clearance in Goal settings. No new test in week 12.')+' Switch only after '+(volume?7:3)+' clean wall reps at this exact deficit with safe clearance and normal next-day recovery.'
    out+='</p>'
   }
  }
  if(['pullup','chin'].includes(id)){
   const t=ts.find(x=>isWeightedPull({n:x.name})),a=t&&bench(s,start,t)
   out+='<p>Target · +'+ +(bw*c.target/100).toFixed(2)+' kg ('+c.target+'% of '+bw+' kg) × 1 · '+(id==='pullup'?'strict overhand fixed bar':'strict chin-up')+'</p>'
   if(a&&!a.skip&&a.kg!=null){
    const body=a.bw||bw
    out+='<p>'+esc(a.grip||'Grip unconfirmed')+' · +'+a.kg+' kg × '+a.max+' at '+body+' kg<br>Estimated single · +'+(estimated(a,body)-body).toFixed(1)+' kg ('+Math.round((estimated(a,body)/body-1)*100)+'%) for that setup only. Confirm the goal with an actual strict single.</p>'
   }else out+='<p>Awaiting a weighted benchmark.</p>'
  }
  out+='</section>'
 }
 return out
}
function coachPanel(s,start){
 if(!s.tests)return ''
 const items=movements(s,start)
 const {weeks,keys}=workload(s,start),sum=k=>weeks.reduce((n,w)=>n+w[k],0)
 const cards=proposalList(s,start),rows=facts(s,start),history=Object.values(s.choices||{}).reverse()
 const suggest=cards.map((r,i)=>'<section class="brief suggestion"><strong>'+esc(r.title)+'</strong><p>'+esc(r.why)+'</p><details><summary>Preview '+r.edits.length+' changes</summary>'+r.edits.map(e=>'<p>W'+e.w+' '+esc(e.day+' · '+e.n)+'<br>'+e.from+' → '+e.to+' sets × '+esc(e.reps)+' · '+esc(e.note)+'</p>').join('')+'</details><div class="coachActions">'+[['apply','Apply'],['keep','Keep plan'],['later','Remind in 24h']].map(([v,n])=>'<button type="button" data-choice="'+v+'" data-idx="'+i+'">'+n+'</button>').join('')+'</div></section>').join('')
 const group=keys.map(k=>'<tr><th>'+esc(k)+'</th>'+weeks.map(w=>{const a=w.totals[k];return '<td>'+(a?a.sets+'/'+a.target:'–')+'</td>'}).join('')+'</tr>').join('')
 return weakPanel(s,start)+'<h3>Coach review</h3>'+blockBrief(s,start)+suggest+(cards.length?'': '<p class="detail">'+(start===activeStart(s)?'No new changes proposed for remaining sessions.':'Recommendations are available in the active block.')+'</p>')+
 (history.length?'<details class="brief"><summary>Decision history · '+history.length+'</summary>'+history.map(h=>'<p>'+esc(h.date+' · '+h.title)+'<br>'+esc(({apply:'Applied',keep:'Kept plan',later:'Deferred 24h'})[h.choice])+' · W'+h.from+'–'+h.until+'</p>').join('')+'</details>':'')+
 '<h3>Workload</h3><section class="brief"><b>'+sum('started')+' of '+sum('scheduled')+' block sessions started</b><p>'+sum('tests')+' benchmarks · '+sum('practice')+' easy practice sets. These are separate from regular working sets.</p><p>'+sum('recorded')+' sets from entries · '+sum('estimated')+' inferred from completion. Each cell shows completed / planned sets. Groups overlap. Joint counts indicate exposure only.</p><table class="loads"><thead><tr><th>Sets</th>'+weeks.map(w=>'<th>W'+w.w+'</th>').join('')+'</tr></thead><tbody>'+group+'</tbody></table></section>'+
 (rows.length?'<details class="brief"><summary>Evidence by session</summary>'+rows.map(({a,n,w,v,location,pain})=>'<p>'+esc(['W'+w,n,v,signalSummary(a),a.lastRir?'RIR '+a.lastRir:'',a.actualLoad?'+'+a.actualLoad+' kg':'',a.sticking,a.supportUsed,location?location+' '+(a.side||'')+' '+pain+'/10':''].filter(Boolean).join(' · '))+'</p>').join('')+'</details>':'')+
 modelCards(s,start)+'<h3>Goal paths</h3>'+goalPath(s,start)+
 (classicExtras(s.c)&&!items.length?'':'<details class="brief"><summary>Block decisions · '+(s.reviews?.[start+4]?'saved':'provisional')+'</summary>'+items.map(t=>{const d=s.reviews?.[start+4]?.[t.key]||decision(s,t,start+4,null);return '<p><b>'+esc(t.name+' · '+t.day+' · '+d.action)+'</b><br>'+esc(d.reason)+'</p>'}).join('')+'</details>')
}
function chooseProposal(s,start,r,choice,now=Date.now()){
 const current=proposalList(s,start,now).find(x=>x.id===r.id)
 if(!current||JSON.stringify(current)!==JSON.stringify(r))return false
 const {edits,...rule}=current
 if(choice==='apply')(s.interventions??=[]).push({...rule,date:localDate()})
 ;(s.choices??={})[r.id]={...rule,choice,date:localDate(),later:choice==='later'?now+86400000:0}
 return true
}
function bindCoach(start){
 bindModels(start)
 const reset=$('#resetIrritants')
 if(reset)reset.onclick=()=>{
  if(!confirm('Clear all remembered exercise exclusions? Logs, past results and current recovery restrictions will stay in place.'))return
  const next={...state,athleteMemory:structuredClone(state.athleteMemory||{trials:[]})}
  resetIrritants(next)
  if(!persist(next))return
  trainingReview(start)
  $('#memoryHistory').open=true
  $('#memoryHistory').scrollIntoView({block:'nearest'})
  toast('Remembered exclusions cleared')
 }
 const cards=proposalList(state,start)
 document.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{
  const next=structuredClone(state)
  const ok=chooseProposal(next,start,cards[b.dataset.idx],b.dataset.choice)
  if(ok){if(!persist(next))return;render()}
  trainingReview(start)
  toast(ok?({apply:'Upcoming sessions updated',keep:'Plan unchanged',later:'Deferred for 24 hours'})[b.dataset.choice]:'Review refreshed. Check the latest targets.')
 })
}

function signalSummary(a){
 const z=assessmentSignals(a)
 return [z.performance==='yes'?'Target met':z.performance==='no'?'Target missed':'',z.technique==='yes'?'Form OK':z.technique==='no'?'Form break':'',z.gap==null?'':(z.gap>0?'+':'')+z.gap+' RIR vs target','Recovery '+z.recovery].filter(Boolean).join(' · ')
}

function modelCards(s,start){
 if(s.c.adaptive)return ''
 const all=movements(s,start)
 if(s.c.classic2){
  const cards=all.map(t=>{
   const spec=modelSpec(s,t,prescribedTest(s,start,t))
   if(!spec)return ''
   const f=fitModel(s,spec,(start+4)*10)
   return '<section class="brief"><strong>'+esc(spec.name)+'</strong><p><b>'+(+f.learned.toFixed(2))+' '+esc(spec.unit)+' per rep</b> · '+(f.weak?'Starting estimate':'Learned estimate')+
    '</p><p>'+f.clean.length+' matching results · '+esc(f.confidence)+' confidence</p><p>'+esc(reserveConfidence(classic2Reliability(s,t,start+4)))+'</p></section>'
  }).join('')
  return cards?'<h3>Performance model</h3><p>These estimates show how much extra weight or depth costs one clean rep. The plan learns automatically. Check the first set after a change.</p>'+cards:''
 }
 const next=blockStart(s.week)===start?s.week:start
 const upcoming=[]
 for(let w=next;w<start+4;w++){
  if(recovery(w))continue
  for(const d of plan(s,w))for(const x of d.list){
   if(x.model&&!s.logs?.[x.id]&&!s.checks?.[x.id]&&!s.imported?.[x.id]&&!upcoming.some(y=>y.x.track===x.track))upcoming.push({w,day:d.day,x})
  }
 }
 const html=all.map((t,index)=>{
  const spec=modelSpec(s,t,prescribedTest(s,start,t))
  if(!spec)return ''
  const f=fitModel(s,spec,(start+4)*10),z=f.settings
  const conflict=wallLimitConflict(s,t,prescribedTest(s,start,t))
  const trials=upcoming.filter(y=>y.x.model.key===spec.key)
  const rows=f.rows.slice(-12).reverse().map(r=>'<p>'+esc((r.cycle?'Cycle '+r.cycle+' · ':'')+'W'+r.w+' · '+(r.date||'Date unknown')+' · '+(r.reason||Math.abs(r.value)+' '+spec.unit+' · '+r.capacity+' reps capacity'+(r.benchmark?' · Confirmed retest':' · error '+(r.error>0?'+':'')+r.error+' reps')))+'</p>').join('')
  const config=start===activeStart(s)?'<form data-fit="'+index+'"><label>Override '+spec.unit+' per rep (blank to learn)<input name="override" type="number" step=".01" min=".25" max="10" value="'+esc(z.override||'')+'"></label>'+
   (spec.kind==='depth'&&!spec.partial&&!spec.primary?'<label>Maximum safe wall deficit (cm)<input type="number" name="limit" min="0" max="60" step=".25" value="'+esc(z.limit??spec.base)+'"></label>':'')+
   '<label class="field"><input type="checkbox" name="enabled" '+(z.enabled?'checked':'')+'>Use calibrated targets in upcoming sessions from W'+next+'</label><p>Changes apply to open work. Confirm the first set and ease back if reserve is short. '+(spec.kind==='box'?'Set vest steps and maximum in Box loads.':spec.kind==='depth'?'Use stable supports, full clearance and a safe exit. Partial targets stop at floor level.':'Use the tested grip and a rated station.')+'</p><div class="coachActions"><button type="submit">Save model</button><button type="button" data-reset>Reset learning</button></div></form>':''
  return '<section class="brief"><strong>'+esc(spec.name)+'</strong><p><b>'+f.rate+' '+spec.unit+'/rep</b> · '+(z.override?'Manual override':f.weak?'Starting assumption':'Learned estimate')+' · '+(z.enabled?'Adaptive':'Advice only')+'</p><p>Strength confidence · '+f.strength+'<br>Coefficient confidence · '+f.confidence+'</p>'+
   (conflict?'<p class="caution">Paused · Tested deficit '+spec.base+' cm exceeds your saved '+z.limit+' cm limit. Confirm equipment clearance and correct the limit or retest at a smaller deficit.</p>':'')+
   trials.map(({w,day,x})=>'<p><b>W'+w+' '+day+'</b> · '+esc(x.model.summary)+'<br>Prescribed capacity estimate · '+x.model.predicted+' reps</p>').join('')+
   (!trials.length?'<p>No open calibration sets for the selected weeks.</p>':'')+
   '<details><summary>Evidence &amp; settings · '+f.clean.length+' usable sets</summary><p>Starting estimate '+spec.prior+' · Learned '+f.learned+' '+spec.unit+'/rep · '+f.pairs+' independent pairs · '+f.effective.toFixed(1)+' effective pairs. '+(f.mae==null?'No errors measured yet.':'Mean absolute error '+f.mae+' reps.')+'</p>'+config+rows+'</details></section>'
 }).join('')
 if(!html)return ''
 return '<h3>Performance model</h3><p class="detail">First-set reps + first-set RIR estimate capacity. Last-set RIR tracks effort. The estimate is a destination. Each trial moves at most one available step. Only enabled models change the plan and export.</p>'+html+
 '<details class="brief"><summary>How learning works</summary><p>Recent clean sets update strength. The model compares different loads or depths within 21 days for wall and box HSPUs or 14 days for weighted pulls in the same cycle and setup, with bodyweight within 1 kg. Pulling uses total mass. A set counts in only one pair. Recovered retests with an explicit RIR can inform sensitivity. They do not count as extra training sessions. Slope estimates stay close to the starting assumption until repeated evidence accumulates. Zero and reversed rep changes count. A weighted regression estimates reps per unit, then converts to units per rep. Strength confidence uses recent prediction errors. Coefficient confidence also uses variation, recency and weighted residual uncertainty. Both are heuristics. Wall depth changes only at review.</p><p>Error is actual capacity minus predicted capacity at the recorded load or depth. Earlier logs without first-set data stay in training history. Reset ignores older observations without deleting them. Holds, assisted work and skill changes use their existing progression rules.</p></details>'
}
function bindModels(start){
 document.querySelectorAll('[data-fit]').forEach(form=>{
  const t=movements(state,start)[+form.dataset.fit],spec=modelSpec(state,t,prescribedTest(state,start,t))
  function update(reset){
   const store={...state.modelSettings}
   const f=new FormData(form)
   store[spec.key]=reset?{since:new Date().toISOString(),limit:store[spec.key]?.limit}:{...store[spec.key],enabled:f.has('enabled'),override:+f.get('override')||null,limit:f.has('limit')?+f.get('limit'):undefined,from:blockStart(state.week)===start?state.week:start}
   if(!persist({...state,modelSettings:store}))return
   render();trainingReview(start)
   const heading=[...document.querySelectorAll('.reviewPane h3')].find(h=>h.textContent==='Performance model')
   heading?.scrollIntoView()
   toast(reset?'Learning reset · Logs preserved':'Model settings saved')
  }
  form.onsubmit=e=>{e.preventDefault();update(false)}
  form.querySelector('[data-reset]').onclick=()=>{if(confirm('Reset this model to advice only and ignore prior observations? Training logs stay intact.'))update(true)}
 })
}

function weakPanel(s,start,preview,choices){
 if(s.c.classic2)return ''
 const findings=preview?.findings||detectWeakPoints(s,start)
 const memory=preview?.memory||s.athleteMemory||{}
 const safety=weakSafety(s,start)
 if(classicExtras(s.c)&&!movements(s,start).length&&!memory.trials?.length&&!safety.banned.size)return ''
 const labels={'wall-transfer':'Wall transfer','deep-lag':'Deep range','fatigue-drop':'Work capacity'}
 const cards=findings.map((f,i)=>{
  const pick=choices?.get(weakId(f))
  const options=f.candidates.map((p,j)=>{
   const text=p.slot?'Day '+(p.i+1)+' · '+p.name:'Cue only'
   return '<option value="'+j+'" '+(pick===weakChoiceId(p)?'selected':'')+'>'+esc(text)+' ('+p.score+')</option>'
  }).join('')
  const p=f.candidates[0]
  return '<section class="brief weak"><div class="eyebrow">'+esc(f.confidence)+' confidence</div><strong>'+esc(f.name)+' · '+esc(labels[f.limiter]||f.limiter)+'</strong><p>'+esc(f.evidence)+'</p>'+
   (p?'<p>'+esc(f.candidates.some(x=>x.slot)||!weakMap[classify(f.name)[0]+' '+f.limiter]?.[1]?p.why:'No eligible swap. Use the technique cue on its own.')+'</p><b>Focus · '+esc(focusOptions[p.focus])+'</b>'+
   '<details><summary>Ranked choices</summary>'+f.candidates.map(x=>'<p>'+esc((x.previous?x.previous+' → ':'')+x.name)+(x.slot?' · Day '+(x.i+1):'')+'<br>'+x.base+' base + '+x.wins+' × 4 − '+x.losses+' × 2 = <b>'+x.score+'</b></p>').join('')+'</details>'+
   (preview?'<label>Next block<select data-weak-select="'+i+'">'+options+'</select></label><div class="coachActions"><button type="button" data-weak-apply="'+i+'" aria-pressed="'+!!pick+'">'+(pick?'Applied for next block ✓':'Apply')+'</button><button type="button" data-weak-keep="'+i+'">Keep plan</button></div>':''):
   '<p>Keep the current plan. Check recovery, the block decision and any manual technique priority first.</p>')+'</section>'
 }).join('')
 const trials=(memory.trials||[]).slice().reverse().map(t=>{
  const r=t.result
  return '<section class="brief"><b>'+esc(t.outcome||'In progress')+' · '+esc(t.movement)+'</b><p>Cycle '+(t.cycle+1)+' · W'+t.start+'–'+(t.start+3)+' · '+esc(labels[t.limiter]||t.limiter)+'</p><p>'+esc(t.name)+' · '+esc(focusOptions[t.focus])+'</p><p>'+esc(t.evidence)+'</p>'+
   (r?'<p>'+r.cleanWeeks+' clean focus weeks'+(t.slot?' · '+r.exposure+' accessory weeks':'')+' · '+r.hits+'/'+r.total+' flagged sessions · '+(r.delta==null?'No comparable test':'Test change '+r.delta)+'</p>':'')+'</section>'
 }).join('')
 return '<h3>Weak points</h3><p class="detail">'+(preview?'Optional trials for the next block. Sets, ranges and RIR stay on your existing plan. Your usual accessory returns at deload. Choose one per lift and slot. Apply stages a choice until you submit this review. A manual focus takes priority.':'These are possible limiters. Choose trials in Plan → Review block or Cycle review at the end of the block.')+'</p>'+
 (cards||'<p>No repeated signal or comparable cross-lift gap yet.</p>')+
 '<details class="brief"><summary>How the scores work</summary><p>Two reports this block, or three over two blocks with at least one now. Exclude deloads and light work. Two clean equal-rep sessions falling from 3+ to 0–1 RIR also flag fatigue.</p><p>Low means one week. Medium means at least two weeks. High requires three current reports or repeated fatigue plus two reserve drops. A flat or falling wall or deep test alongside improving box or shallow reps is Medium, or High with a good block review. Changed range, lower vest loads and missing tests do not count as gains.</p>'+
 '<p>Default exercise order scores 3, 2, 1. Cue only starts at 0. Each improvement adds 4 and each unsuccessful trial subtracts 2 for that movement, limiter and choice. Ties follow the listed order. Only existing slots qualify. A pause, two discomfort days or a trial swap with discomfort of 3/10 or higher excludes that exercise. A worse morning counts as a pause. Recent shoulder symptoms exclude overhead options.</p>'+
 '<p>A trial needs a good review, two clean weeks with the focus and two recovered weeks using any selected swap. A lower share of flagged sessions without a worse test counts as improvement. Cross-lift trials require an improved comparable target test. Week 8 skips those trials because Week 12 has no retest. Side-delt selection stays manual. Reserve-drop trials need two more weeks with recorded RIR. Missing evidence and joint concerns earn no points. These are associations, not proof.</p>'+
 Object.entries(weakMap).map(([k,[cue,slot,order]])=>'<p><b>'+esc(labels[k]||k)+'</b> · '+esc(focusOptions[cue])+'<br>'+esc(slot?order.map(i=>accessorySlots[slot].choices[i][0]).join(' → '):'Cue only')+'</p>').join('')+'</details>'+
 '<details id="memoryHistory" class="brief" '+(preview&&trials?'open':'')+'><summary>Athlete memory · '+(memory.trials||[]).length+((memory.trials||[]).length===1?' trial':' trials')+'</summary><p>Excluded from suggestions · '+esc([...safety.banned].join(', ')||'None')+'</p>'+
 (!preview&&safety.banned.size?'<button type="button" class="btn" id="resetIrritants">Reset irritant memory</button><p class="detail">Clears remembered exclusions only. Recent symptoms and active recovery holds still apply.</p>':'')+
 (memory.irritantsClearedAt?'<p class="detail">Memory reset · '+esc(memory.irritantsClearedAt.slice(0,10))+'</p>':'')+trials+'</details>'
}
function bindWeakPanel(host,s,start,preview,choices){
 const draw=()=>{host.innerHTML=weakPanel(s,start,preview,choices)}
 const rows=preview.findings
 for(const [id,pick] of choices)if(!rows.some(f=>weakId(f)===id&&f.candidates.some(p=>weakChoiceId(p)===pick)))choices.delete(id)
 draw()
 host.oninput=e=>{
  e.stopPropagation()
  const i=e.target.dataset.weakSelect
  if(i==null)return
  choices.delete(weakId(rows[i]))
  const b=host.querySelector('[data-weak-apply="'+i+'"]')
  b.textContent='Apply';b.setAttribute('aria-pressed','false')
 }
 host.onclick=e=>{
  const {weakKeep,weakApply}=e.target.dataset
  if(weakKeep==null&&weakApply==null)return
  const i=weakKeep??weakApply,f=rows[i],id=weakId(f)
  if(weakKeep!=null)choices.delete(id)
  else{
   const p=f.candidates[+host.querySelector('[data-weak-select="'+i+'"]').value]
   for(const other of rows){
    if(weakId(other)===id)continue
    const prev=other.candidates.find(c=>weakChoiceId(c)===choices.get(weakId(other)))
    if(prev&&(other.movementKey===f.movementKey||p.slot&&p.slot===prev.slot&&p.i===prev.i)){
     toast('Tap Keep plan on the conflicting trial first.');return
    }
   }
   choices.set(id,weakChoiceId(p))
  }
  draw()
  host.querySelector('[data-weak-apply="'+i+'"]').focus({preventScroll:true})
 }
}
