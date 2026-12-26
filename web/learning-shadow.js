// One read-only review at the boundary between blocks. No plan writes.
import { catalog } from './catalog.js'
import { variationCatalog, executionModifiers } from './learning-variations.js'
import { calibrationCleared, calibrationEvidence, estimateStart } from './learning-calibration.js'
import { dateOrNull, numberOrNull } from './learning-records.js'

const exposureTolerance = 1e-9
const joints = ['shoulder','elbow','wrist']
const regular = JSON.stringify(executionModifiers())
const keep = (reason, detail={}) => ({status:'keep', proposal:null, reason, ...detail})
const identity = v => v && JSON.stringify([v.goalId,v.stageId,v.slotId,v.slotPurpose])
const sameGoal = (a,b) => a.goalId===b.goalId && a.stageId===b.stageId
const mean = xs => xs.reduce((sum,x)=>sum+x,0)/xs.length
const weights = id => catalog.find(entry=>entry.id===id).joints

function veto(period) {
  const c=period.costs
  return c.budget!=='within budget' || c.pending || c.pauses || c.jointFlags ||
    c.worseMornings || c.widespread || c.reserveDrops || c.reduces || c.strainDays ||
    c.light || c.rest || c.skipped || period.lifts.some(l=>l.protected) ||
    period.budgets.some(w=>w.unknown.length || w.exceeded.length)
}

// Accessories have no Phase 2 capacity slope. Compare only documented
// clean first sets with the same cable load and reported reserve.
function cablePoint(plan,row) {
  const log=plan.logs[row.key]
  const reps=Number(String(log.actual).split(/[,\s]+/)[0])
  if (log.form!=='yes' || log.slow!=='no' || log.complete!=='yes' ||
      !(row.load>0) || !Number.isInteger(reps) || reps<1) return null
  // Ordinary accessory logs omit both first RIR and the modeled setup check.
  // Keep the work and its exposure without claiming a comparable plateau.
  if (row.firstRir==null || String(row.firstRir).trim()==='') return {reps,rir:null,load:row.load}
  const rir=numberOrNull(row.firstRir)
  if (!row.standard || !Number.isInteger(rir) || rir<0 || rir>4) return null
  return {reps,rir,load:row.load}
}

function describe(plan,periods,reports,rows) {
  const first=rows[0], slot=first.variation
  const cable=first.id==='pressdown'
  if (rows.some(r=>r.setup!==first.setup || r.id!==first.id || (!cable && !r.standard) ||
      !r.context.normal || !r.morning || r.inferredSets || r.sets!==r.targetSets ||
      r.tags.familiarization || r.tags.calibration || !r.date || !r.sets)) return null
  if (rows.some((r,i)=>i>0 && r.date<=rows[i-1].date)) return null
  const schedules=[], slopes=[], levels=[], cablePoints=[]
  for (const p of periods) {
    const block=rows.filter(r=>r.week>=p.start && r.week<p.end)
    for (let week=p.start;week<p.end;week++) {
      const sessions=block.filter(r=>r.week===week)
      if (!sessions.length || new Set(sessions.map(r=>r.date)).size!==sessions.length) return null
      schedules.push(sessions.map(r=>[r.session.split('-')[1],r.sets]).sort())
    }
    if (cable) {
      const points=block.map(r=>cablePoint(plan,r))
      if (points.includes(null)) return null
      cablePoints.push(...points)
      levels.push(points.some(x=>x.rir===null) ? null : mean(points.map(x=>x.reps+x.rir)))
      continue
    }
    const match=l=>l.id===first.id && l.setup===first.setup
    const l=p.lifts.find(match)
    const f=reports.find(r=>r.planId===p.planId && r.start===p.start)?.lifts.find(match)
    if (!l || l.healthyWeight!==1 || l.flags.length || l.usableWeeks.length!==3 ||
        !Number.isFinite(l.repsPerPeriod) || l.samples.length!==block.length ||
        !f || f.observations.length!==block.length || f.fatigue.status==='possible fatigue' ||
        f.consistency.spread>1.5 || f.entering.spread>1.5) return null
    slopes.push(l.repsPerPeriod)
    levels.push(mean(l.samples.map(s=>s.reps)))
  }
  // Compare each loading week with its counterpart, including day and dose.
  const wave=schedules.slice(0,3)
  if (schedules.length!==6 || wave.some((week,i)=>
    JSON.stringify(week)!==JSON.stringify(schedules[i+3]))) return null
  const dose=values=>values.every(n=>n===values[0])?values[0]:values
  // Cable work has no main-lift slope. A valid change is not a plateau.
  const baseline=cablePoints[0]
  const flat=cable ? cablePoints.every(x=>x.rir!==null && x.load===baseline.load &&
    x.reps===baseline.reps && x.rir===baseline.rir) :
    slopes.every(x=>Math.abs(x)<0.5) && Math.abs(levels[1]-levels[0])<0.5
  const growing=!cable && slopes.every(x=>x>=0.5) && levels[1]>=levels[0]
  return {slot,id:first.id,rows,last:rows.at(-1),slopes,levels,flat,growing,
    sets:dose(wave.map(week=>week.reduce((n,[,sets])=>n+sets,0))),frequency:dose(wave.map(week=>week.length))}
}

function limitation(item,current,series) {
  const peers=series.filter(x=>sameGoal(current.slot,x.slot))
  const mains=peers.filter(x=>x.slot.slotPurpose==='primary')
  if (mains.length!==1 || !mains[0].flat) return null
  const primary=mains[0]
  const pressing=['wall-hspu','wall-hspu-full','dip'].includes(primary.id)
  if (item.baseId==='pressdown' && !pressing) return null
  if (item.baseId==='box-hspu' && primary.id!=='wall-hspu') return null
  if (item.calibration==='total-system-load' && item.baseId!==primary.id) return null
  const boxes=peers.filter(x=>x.id==='box-hspu' && x!==primary)
  const depth=x=>Number(x.last.testKey?.match(/([\d.]+) cm deficit/)?.[1])
  if (item.id==='wall-reduced-range') {
    if (primary.id==='wall-hspu' && current.id==='box-hspu' && current.growing &&
        boxes.every(x=>x.growing)) return {primary,signal:current,reason:'Box capacity rose in both blocks while wall capacity stayed flat.'}
    return null
  }
  if (current.id!==item.baseId || !current.flat) return null
  if (item.id==='box-bottom-pause') {
    const shallow=boxes.find(x=>x.growing && depth(x)<depth(current))
    if (shallow) return {primary,signal:shallow,reason:'Shallow Box capacity rose while the deeper Box and wall stalled.'}
  }
  if (peers.some(x=>x.slot.slotPurpose!=='accessory' && x.growing)) return null
  return {primary,signal:current,reason:'The primary and this slot stayed flat for two low-cost blocks.'}
}

// Replay all three complete loading weeks, including unrelated exercises.
// Use a ceiling even when a numeric start cannot be estimated.
function exposure(plan,p,current,item,q,start) {
  const kg=numberOrNull(plan.c?.kg)
  const cable=item.baseId==='pressdown'
  const ceiling=item.calibration==='total-system-load' || cable ? current.last.load : q.physical.vest??0
  if (!(kg>0) || !Number.isFinite(ceiling) || ceiling<0 || start.added>ceiling ||
      (item.calibration==='total-system-load' && q.bw+ceiling>q.safety.stationKg)) return null
  const weeks=[]
  for (let i=0;i<3;i++) {
    const week=p.start+i
    const budget=p.budgets.find(w=>w.week===week)
    const outgoing=current.rows.filter(r=>r.week===week)
    if (!budget || !outgoing.length || outgoing.some(r=>!Number.isFinite(r.jointUnits))) return null
    const units=outgoing.reduce((sum,r)=>sum+r.sets,0)*((cable?0:q.bw)+ceiling)/kg
    const removed=outgoing.reduce((sum,r)=>sum+r.jointUnits,0)
    const nextWeek=week+4
    const caps={...plan.learning?.jointCaps,...plan.learning?.weeks?.[nextWeek]?.jointCaps}
    const loads={}
    for (const j of joints) {
      const before=budget.load[j], cap=numberOrNull(caps?.[j])
      const subtract=removed*weights(current.id)[j], add=units*weights(item.baseId)[j]
      const after=Math.max(0,before-subtract)+add
      if (budget.missingByJoint[j] || !Number.isFinite(after) || cap===null || cap<0 ||
          before+exposureTolerance<subtract || before>cap+exposureTolerance || after>cap+exposureTolerance) return null
      loads[j]={before,subtract,add,delta:add-subtract,after,cap}
    }
    weeks.push({week,nextWeek,loads})
  }
  return {ceiling, weeks}
}

function request(review,option,item,current,primary,evidence) {
  const {date,bw,safety}=review
  const wall=item.id==='wall-reduced-range'
  const source=wall?primary:current
  const last=evidence.find(r=>r.key===source.last.key && r.date===source.last.date)
  const physical=item.baseId==='pressdown'?{}:{...last?.physical}
  if (wall) {
    if (!Number.isFinite(physical.depth) || !(option.targetCm>physical.depth)) return null
    physical.depth=physical.targetCm=option.targetCm
  }
  const {goalId,stageId,slotId,slotPurpose}=current.slot
  const slot={goalId,stageId,slotId,slotPurpose}
  return {date,bw,safety,slot,physical,variationId:item.id,
    increment:option.increment,reps:option.reps,reserve:option.reserve}
}

// layer is createLearningLayer's read-only interface. Review one complete
// chronological plan prefix at a time, never an archive plus a future plan.
export function shadowSwap(layer,plan,review) {
  const s=review?.safety
  if (!calibrationCleared(s) || s.recovered!==true || s.symptomsClear!==true ||
      s.fixedSchedule!==true || s.overBudget!==false || s.pendingMorning || s.pause || s.recovery || s.fatigue)
    return keep('Safety or recovery clearance is missing.')
  if (!plan?.logs || !Array.isArray(review.options)) return keep('Review a single plan and confirmed options.')
  const periods=layer.outcomeLedger(plan).slice(-2)
  const p=periods.at(-1)
  if (!p) return keep('No completed training blocks.')
  for (let week=p.start-4;week<=p.end+4;week++) {
    const context=plan.learning?.weeks?.[week]
    if (week<=p.end && (context?.rehab || context?.returnToPull)) return keep('Prior training differs from the current setup.')
    if (context?.setupChange || context?.deficit) return keep('Review setup or recovery context.')
  }
  if (periods.some(veto)) return keep('Resolve symptoms, recovery or the weekly budget first.')
  const doses=layer.doseLedger(plan)
  const rows=doses.flatMap(g=>g.records)
  if (rows.some(r=>r.week>=p.start-4 && (r.context.protect || !r.morning)))
    return keep('Protected work or a pending morning check blocks review.')
  if (review.trial?.active!==false || review.trial.exitReviewed!==true ||
      !Number.isInteger(review.trial.cooldownBlocks) || review.trial.cooldownBlocks!==0)
    return keep('Complete the trial, exit review and cooldown before another swap.')
  if (periods.length!==2 || periods[0].start+4!==p.start || periods.some(x=>x.partial) ||
      p.end>=16 || review.nextWeek!==p.end+1 || !dateOrNull(review.date) ||
      rows.some(r=>!r.date || r.date>=review.date)) return keep('Need two complete prior blocks at a review boundary.')
  const loading=rows.filter(r=>r.week>=p.start-4 && !r.context.deload)
  const lastDate=loading.map(r=>r.date).sort().at(-1)
  if (!lastDate || Date.parse(review.date)-Date.parse(lastDate)>21*86400000 ||
      loading.some(r=>!r.context.normal || r.variation?.valid===false))
    return keep('Review recent attendance, readiness and physical setup.')
  const reports=layer.fatigueReport(plan)
  const groups=new Map()
  for (const row of loading) {
    const v=row.variation
    if (!v) continue
    if (!v.valid || !v.goalId || !v.stageId || !v.slotPurpose) return keep('Confirm slot identity and setup.')
    if (v.variationId || JSON.stringify(v.execution)!==regular)
      return keep('Review prior variation work before another trial.')
    // Retain every row in the safety checks and weekly exposure totals.
    if (v.slotPurpose==='accessory' && !variationCatalog.some(item=>
      item.baseId===row.id && item.eligibleSlots.includes('accessory'))) continue
    const key=identity(v)
    if (!groups.has(key)) groups.set(key,[])
    groups.get(key).push(row)
  }
  const series=[...groups.values()].map(group=>describe(plan,periods,reports,group))
  if (series.some(x=>!x) || periods.some(p=>p.lifts.some(l=>l.flags.length)) ||
      reports.slice(-2).some(p=>p.lifts.some(l=>l.flags.length || l.fatigue.status==='possible fatigue' || l.consistency.spread>1.5)))
    return keep('Check technique, setup, fatigue and consistent logging first.')
  const evidence=calibrationEvidence(doses,reports)
  // Catalog order breaks ties. Never search for an unrelated substitute
  // after a targeted trial fails its load or safety check.
  for (const item of variationCatalog) {
    for (const current of series) {
      if (!item.eligibleSlots.includes(current.slot.slotPurpose) || current.slot.slotPurpose==='primary') continue
      const option=review.options?.find(o=>o?.variationId===item.id && identity(o.slot)===identity(current.slot))
      if (!option) continue
      const why=limitation(item,current,series)
      if (!why) continue
      if (option.equipmentConfirmed!==true) return keep('Confirm equipment for the targeted variation.')
      const q=request(review,option,item,current,why.primary,evidence)
      if (!q) return keep('Confirm an easier target at the same hand height.')
      const start=estimateStart(q,evidence)
      if (start.status==='hold') return keep(start.reason)
      const jointReview=exposure(plan,p,current,item,q,start)
      if (!jointReview) return keep('Weekly joint exposure is unknown or exceeds a limit.')
      const {id,sets,frequency}=current
      const describeSignal=x=>({slotId:x.slot.slotId,id:x.id,repsPerPeriod:x.slopes,meanCapacity:x.levels})
      return {status:'shadow',reason:why.reason,proposal:{
        slot:q.slot,outgoing:id,variation:item,weeklySets:sets,frequency,jointReview,
        evidence:[...new Set([why.primary,current,why.signal])].map(describeSignal),
        request:q,start,confidence:start.status==='calibrate'?'direct calibration required':
          start.posterior.pairs?'paired observations':'prior only',
        uncertainty:start.posterior?.sd ?? start.prior?.sd ?? null,
        familiarization:true,morningCheck:true,requiresApproval:true,
        supportingTag:typeof review.stickingPoint==='string'?review.stickingPoint:null,
        hypothesis:item.purpose+'. Transfer to the primary lift remains unproven.',
        exitCriteria:item.exitCriteria+'. Stop for symptoms or a safety hold. Compare capacity, reserve and joint tolerance before repeating.',
        reviewAfterBlocks:1,cooldownBlocks:1
      }}
    }
  }
  return keep('Maintain productive work or collect stronger evidence of a persistent limitation.')
}
