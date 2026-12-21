import { labEntries } from './lab-attachment.js'
import { catalog } from './catalog.js'
import { createLearningLayer } from './learn.js'
import { shadowSwap } from './learning-shadow.js'
import { variationCatalog } from './learning-variations.js'

const joints=['shoulder','elbow','wrist']
const name=id=>catalog.find(x=>x.id===id)?.name ?? id
const label=s=>String(s).replaceAll('-',' ').replace(/^./,c=>c.toUpperCase())
const text=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num=(n,d=2)=>Number.isFinite(n)?String(+n.toFixed(d)):'—'
const signed=n=>n>0?'+'+num(n):num(n)
const movement=id=>text(name(id))
const field=(key,title,value,min,step='any',max='')=>
  '<label>'+title+'<input type="number" inputmode="decimal" name="'+key+'" min="'+min+'" step="'+step+
  '" max="'+max+'" value="'+text(value??'')+'"></label>'

export function settingsHTML(settings={}) {
  const priority=settings.priority??[]
  const choices=[...new Set([...priority,...catalog.map(x=>x.pattern)])].filter(x=>x!=='rehab')
  const options=choices.map(x=>'<option value="'+text(x)+'">'+text(label(x))+'</option>').join('')
  return '<form class="learning" id="learnPrefs"><p>For shadow review only. Leave a field blank to clear it. Your workouts stay the same.</p>'+
    '<h3>Priority order</h3><p>Highest priority first. This order is saved for future analysis.</p>'+
    '<ol id="learnOrder">'+priority.map(x=>'<li>'+text(label(x))+'</li>').join('')+'</ol>'+
    '<div class="learnPair"><select aria-label="Movement pattern" name="pattern">'+options+'</select>'+
    '<button type="button" class="btn" id="addPattern">Add priority</button></div>'+
    '<h3>Schedule</h3><div class="learnPair">'+field('sessionMinutes','Minutes per session',settings.sessionMinutes,1,1,1440)+
    field('availableDays','Days per week',settings.availableDays,1,1,7)+'</div>'+
    '<h3>Weekly joint caps</h3><p>Shared exposure units across all exercises. These estimates are not medical limits. All three are needed for a trial.</p>'+
    '<div class="learnTriple">'+joints.map(j=>field(j,label(j),settings.jointCaps?.[j],0)).join('')+'</div>'+
    '<p role="alert" id="learnError"></p><button class="primary wide">Save learning settings</button></form>'
}

export function withPreferences(plan,priority,values) {
  const learning={...plan.learning}
  const value=key=>typeof values[key]==='string'?values[key].trim():values[key]
  for(const key of ['priority','sessionMinutes','availableDays','jointCaps']) delete learning[key]
  if(priority.length) learning.priority=[...new Set(priority)]
  for(const [key,max] of [['sessionMinutes',1440],['availableDays',7]]) {
    const raw=value(key)
    if(raw==null || raw==='') continue
    const n=Number(raw)
    if(!Number.isInteger(n)||n<1||n>max) throw Error('Check the schedule.')
    learning[key]=n
  }
  for(const j of joints) {
    const raw=value(j)
    if(raw==null || raw==='') continue
    const n=Number(raw)
    if(!Number.isFinite(n)||n<0) throw Error('Check the weekly caps.')
    ;(learning.jointCaps??={})[j]=n
  }
  return {...plan,learning}
}

// All reports and engine safety reads use the same detached plan prefix.
export function reviewModel(input,rules,date,answers={}) {
  const s=structuredClone(input)
  const layer=createLearningLayer(rules)
  const doses=layer.doseLedger(s), periods=layer.outcomeLedger(s), reports=layer.fatigueReport(s)
  const recent=periods.slice(-2), last=recent.at(-1)
  const rows=doses.flatMap(g=>g.records).filter(r=>r.week>=recent[0]?.start)
  const nextWeek=(last?.end??0)+1
  const result={rows,recent,reports,nextWeek,decision:null}
  for(const row of rows)for(const metrics of labEntries(s.logs?.[row.key])){
    const order=result.lab?String(row.date).localeCompare(String(result.lab.date)):1
    if(order>0 || (order===0 && Date.parse(metrics.recordedAt)>Date.parse(result.lab.metrics.recordedAt)))
      result.lab={id:row.id,date:row.date,metrics}
  }
  const keep=reason=>({...result,decision:{status:'keep',reason,proposal:null}})
  if(!last || !rows.length) return keep('No completed training blocks.')
  const c=s.c
  if(periods.some(p=>p.costs.pending) ||
      s.elbow?.rows?.some(r=>!r.morning)) return keep('Finish pending morning checks before reviewing a swap.')
  if(rules.elbowHold(s) || rules.inReturn(s,nextWeek) || rules.needsPullBridge(s,nextWeek,0) ||
      ['push','pull'].some(g=>rules.returnStatus(s,g).mode || rules.needsReentry(s,nextWeek,0,g)))
    return keep('A pause, elbow hold or protected return is active.')
  if(recent.some(p=>p.costs.budget!=='within budget' || p.costs.jointFlags || p.costs.reserveDrops ||
      p.costs.widespread || p.costs.strainDays || p.costs.reduces || p.lifts.some(l=>l.protected)))
    return keep('Resolve symptoms, recovery or the weekly budget first.')
  if(recent.length<2 || recent.some(p=>p.partial) || ![9,13].includes(nextWeek))
    return keep('Need two complete prior blocks at a review boundary.')
  if(!rows.some(r=>r.variation?.slotPurpose==='primary'))
    return keep('These logs lack recorded primary slot identities. Historical slots cannot be inferred.')
  if(joints.some(j=>s.learning?.jointCaps?.[j]==null &&
    ![0,1,2].every(i=>s.learning?.weeks?.[nextWeek+i]?.jointCaps?.[j]!=null)))
    return keep('Set all three weekly joint caps in Learning settings to evaluate a trial.')
  if((s.learning?.availableDays??c.days)<c.days) return keep('Available days are below the current schedule.')
  if(Object.entries(s.readiness??{}).some(([k,v])=>parseInt(k)>=nextWeek && v!=='normal'))
    return keep('Review upcoming recovery adjustments first.')
  if(s.athleteMemory?.trials?.some(t=>t.cycle===(s.modelCycle||0) && (!t.outcome || t.start+8>nextWeek)))
    return keep('Complete the trial, exit review and cooldown before another swap.')
  const history=rules.weakSafety(s,last.start)
  if(history.elbow || history.banned.size) return keep('Review unresolved exercise or elbow symptoms first.')
  const candidates=new Map()
  for(const row of rows) {
    const v=row.variation
    if(!v?.valid || v.slotPurpose==='primary') continue
    for(const item of variationCatalog) {
      if(!item.eligibleSlots.includes(v.slotPurpose) ||
          (item.baseId!==row.id && !(item.id==='wall-reduced-range' && row.id==='box-hspu'))) continue
      const key=JSON.stringify([v.goalId,v.stageId,v.slotId,item.id])
      candidates.set(key,{item,slot:v,load:row.load})
    }
  }
  if(!candidates.size) return keep('No eligible secondary or accessory slot is recorded.')
  result.checks=[...new Set([...candidates.values()].map(x=>x.item))]
  const bw=rules.bodyAt(s,nextWeek)
  const options=[...candidates.values()].map(({item,slot,load})=>({
    slot,variationId:item.id,reps:Number(answers.reps),reserve:Number(answers.reserve),
    targetCm:answers.targetCm===''?null:Number(answers.targetCm),increment:c.increment||2.5,
    equipmentConfirmed:answers.equipment===true &&
      (item.calibration!=='total-system-load'||rules.pullAllowed(s,nextWeek,load)) &&
      (item.baseId!=='box-hspu'||rules.vestAllowed(s,load))
  }))
  const cleared=answers.recovered===true, fixed=answers.schedule===true
  const review={date,nextWeek,bw,options,
    trial:{active:answers.trial!==true,exitReviewed:answers.trial===true,cooldownBlocks:0},
    safety:{cleared,normal:cleared,jointsOK:cleared,symptomsClear:cleared,recovered:cleared,
      protected:false,rehab:false,overBudget:false,scheduleOK:fixed,fixedSchedule:fixed,
      equipmentOK:answers.equipment===true,cableAvailable:answers.equipment===true,exposureOK:fixed,
      stationKg:c.stationKg,vestKg:c.fixedVest?Math.max(c.vest||0,c.volumeVest||0):c.vestLimit??0,
      wallLimit:rules.wallCeiling(s)}}
  const cached={doseLedger:()=>doses,outcomeLedger:()=>periods,fatigueReport:()=>reports}
  result.decision=shadowSwap(cached,s,review)
  const proposal=result.decision.proposal
  if(proposal) {
    const {slot}=proposal
    const latest=rows.findLast(r=>!r.context.deload && r.id===proposal.outgoing &&
      r.variation?.slotId===slot.slotId && r.variation.goalId===slot.goalId && r.variation.stageId===slot.stageId)
    if(latest) {
      const log=s.logs[latest.key]
      result.current={reps:log.snapshot.r,rir:log.snapshot.rir,sets:latest.targetSets,
        load:latest.load,actual:log.actual,firstRir:latest.firstRir}
    }
  }
  return result
}

function comparison(proposal,period,current) {
  const p=proposal
  const lines=[]
  if(p) {
    const {start,request:q}=p
    const load=start.added>0?' +'+num(start.added)+' kg':' at bodyweight'
    const target=q.physical.depth==null?'':num(q.physical.depth)+' cm '+(p.variation.baseId==='wall-hspu'?'head target':'deficit')
    const prescription=start.status==='calibrate'?'Direct calibration · '+text(start.instruction):
      num(start.reps)+' reps'+load+' · '+num(q.reserve)+' RIR'
    const wave=value=>Array.isArray(value)?value.map(n=>num(n)).join(' / '):num(value)
    const dose=wave(p.weeklySets)+' sets · '+wave(p.frequency)+'× per week'
    const previous=current?[
      current.reps?'Last target · '+num(current.sets)+' × '+text(current.reps)+' at '+text(current.rir??'—')+' RIR':'',
      'Logged · '+text(current.actual)+' reps'+(current.load>0?' +'+num(current.load)+' kg':''),
      'First set · '+text(current.firstRir??'—')+' RIR'
    ].filter(Boolean).join('<br>'):'Follow the current plan'
    lines.push([movement(p.outgoing)+' · '+text(p.slot.slotId),text(label(p.variation.id))],
      [dose,dose],[previous,[target,prescription].filter(Boolean).join(' · ')])
  } else {
    const lifts=[...new Set((period?.lifts??[]).map(l=>movement(l.id)))]
    lines.push([lifts.join(', ')||'Current plan','No changes'])
  }
  return '<table><thead><tr><th scope="col">Current program</th><th scope="col">Shadow review</th></tr></thead><tbody>'+
    lines.map(([a,b])=>'<tr><td>'+a+'</td><td>'+b+'</td></tr>').join('')+'</tbody></table>'
}

function trialHTML(p) {
  const unit=p.start.method==='total-system-load'||p.variation.calibration==='total-system-load'?'ratio':'reps'
  const uncertainty=p.uncertainty==null?'Unknown':num(p.uncertainty,3)+' '+unit
  return '<h3>Why try it?</h3><p>'+text(p.hypothesis)+'</p><p>'+text(p.variation.jointConsiderations)+'</p>'+
    '<h3>Starting estimate</h3><p>'+text(label(p.confidence))+' · '+(p.start.posterior?.pairs??0)+' paired observations<br>Parameter SD · '+uncertainty+
    '</p><p>First session for familiarization and calibration. Confirm the setup and check joints the next morning.</p>'+
    '<h3>Weekly exposure</h3><p>Current → proposed · change / cap<br>Added load ceiling · '+num(p.jointReview.ceiling)+' kg</p>'+
    p.jointReview.weeks.map(w=>'<div class="learnWeek"><b>Week '+w.nextWeek+' · based on week '+w.week+'</b>'+
      joints.map(j=>{const a=w.loads[j]
        return '<div><span>'+label(j)+'</span><span>'+num(a.before)+' → '+num(a.after)+' ('+signed(a.delta)+') / '+num(a.cap)+'</span></div>'
      }).join('')+'</div>').join('')+
    '<h3>Trial limits</h3><p>'+text(p.exitCriteria)+'</p><p>Review after '+p.reviewAfterBlocks+' block · '+p.cooldownBlocks+' full block of cooldown.</p>'
}

function labHTML({id,date,metrics:m}) {
  const pace=m.paceLoss===null?'':num(Math.abs(m.paceLoss))+'% pace '+(m.paceLoss<0?'gain':'loss')
  return '<p>'+['Form Lab',movement(id),text(date),'Set '+num(m.setIndex),pace,
    m.stallThird?text(m.stallThird)+' stall':'',m.grinder?'grinder':'',
    m.labRirRange?'Lab estimate '+m.labRirRange.join('–')+' RIR':''].filter(Boolean).join(' · ')+'</p>'
}

function evidenceHTML({recent,reports,rows,lab}) {
  const count=key=>rows.filter(r=>r.tags[key]).length
  return '<h3>Evidence</h3><p>'+rows.length+' exercise logs · '+count('familiarization')+' familiarization · '+count('calibration')+' calibration</p>'+
    (lab?labHTML(lab):'')+recent.map(p=>{
      const report=reports.find(r=>r.planId===p.planId && r.start===p.start)
      return '<section class="learnWeek"><b>Weeks '+p.start+'–'+p.end+' · '+text(p.costs.budget)+'</b>'+
        '<p>'+p.loadingWeeksObserved.length+'/3 loading weeks · '+p.costs.pending+' pending checks</p>'+
        p.lifts.map(l=>{
          const f=report?.lifts.find(t=>t.id===l.id && t.setup===l.setup)
          const v=l.variation
          const role=v?.slotPurpose?label(v.slotPurpose)+' · '+v.slotId:'Untagged'
          const flags=[...l.flags,l.protected?'Protected':'',l.partial?'Partial block':'',f?.fatigue.status==='possible fatigue'?'Possible fatigue':''].filter(Boolean)
          const spread=f?.consistency.spread
          return '<article><strong>'+text(l.testKey||name(l.id))+'</strong><br>'+text(role)+
            '<br>'+l.samples.length+' samples · '+signed(l.repsPerPeriod)+' reps/block<br>RIR spread · '+
            (spread==null?'Insufficient data':num(spread)+' reps across '+f.consistency.sessions+' sessions')+
            (flags.length?'<br>'+text(flags.join(' · ')):'')+'</article>'
        }).join('')+'</section>'
    }).join('')+(recent.length?'<p>Slopes use comparable work at a reference setup. RIR spread measures consistency, not accuracy. A dash means insufficient evidence.</p>':'')
}

function checksHTML(items,answers) {
  const check=(key,title)=>'<label class="learnCheck"><input type="checkbox" name="'+key+'" '+(answers[key]?'checked':'')+'>'+title+'</label>'
  return '<details class="path" '+(answers.recovered?'':'open')+'><summary>Check trial eligibility</summary>'+
    '<form id="learnCheck"><p>For this preview only. Nothing here changes the plan.</p>'+
    check('recovered','Recovered, symptom-free and cleared for normal work')+
    check('schedule','Repeat the same three-week set pattern and days, with other exposure unchanged, time to recover and no compressed sessions')+
    check('trial','No active trial, outstanding exit review or cooldown')+
    check('equipment','Available and verified equipment for these options')+
    '<ul>'+items.map(x=>'<li>'+text(x.equipment)+'</li>').join('')+'</ul>'+
    '<div class="learnPair">'+field('reps','Trial reps',answers.reps,1,1)+field('reserve','Target RIR',answers.reserve,2,1,4)+'</div>'+
    (items.some(x=>x.id==='wall-reduced-range')?field('targetCm','Easier wall target (cm, optional)',answers.targetCm,0):'')+
    '<button class="btn wide">Preview only</button></form></details>'
}

export function reviewHTML(model,answers={}) {
  const {decision,recent,checks}=model,p=decision.proposal
  return '<div class="learning"><section class="learnDecision"><small>ADVISORY ONLY</small><h3>'+
    (p?'One trial to consider':'Keep current program')+'</h3><p>'+text(decision.reason)+'</p></section>'+
    comparison(p,recent.at(-1),model.current)+'<p>Your training plan and safety holds stay in effect. Any future change requires your approval.</p>'+
    (p?trialHTML(p):'')+(checks?checksHTML(checks,answers):'')+
    '<button type="button" class="btn wide" id="editLearning">Learning settings</button>'+evidenceHTML(model)+'</div>'
}
