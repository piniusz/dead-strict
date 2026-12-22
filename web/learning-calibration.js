// Phase 4B. Pure offline analysis. No plan, slot or log writes.
import { variationCatalog, executionModifiers } from './learning-variations.js'
import { variationPrior } from './learning-priors.js'

const regular = JSON.stringify(executionModifiers())
const days = (a,b) => (Date.parse(a)-Date.parse(b))/86400000
const positive = n => Number.isFinite(n) && n>0
const validDate = d => typeof d==='string' && /^\d{4}-\d\d-\d\d$/.test(d) &&
  Number.isFinite(Date.parse(d)) && new Date(d).toISOString().startsWith(d)
const weighted = item => item.calibration==='total-system-load'
const candidate = q => variationCatalog.find(v=>v.id===q?.variationId)
const axes = ['support','grip','handHeight','depth','vest','targetCm']
const setupKey = q => JSON.stringify([q.date,q.bw,q.slot.goalId,q.slot.stageId,q.slot.slotId,
  q.slot.slotPurpose,q.variationId,q.reps,q.reserve,q.increment,...axes.map(k=>q.physical[k])])
const hold = reason => ({ status:'hold', reason, requiresApproval:true })

// Join only Phase 4 accepted samples to their own ledger series. Supply a
// chronological prefix of both reports, never a full future block in replay.
export function calibrationEvidence(doses, reports) {
  const index = new Map()
  for (const group of doses) for (const row of group.records) {
    index.set(JSON.stringify([group.planId,row.key]),row)
  }
  const out = []
  for (const period of reports) for (const lift of period.lifts) {
    if (lift.protected || lift.flags.length) continue
    for (const obs of lift.observations) {
      const row = index.get(JSON.stringify([period.planId,obs.key]))
      if (!row || row.id!==lift.id || row.setup!==lift.setup || !row.context.normal ||
          row.context.protect || row.capacity.reason || !row.standard || !row.morning ||
          row.tags.adjustedAfterSet1 || row.variation?.valid===false) continue
      const v = row.variation
      if (!v?.variationId && v && JSON.stringify(v.execution)!==regular) continue
      const [axis,support,grip,handHeight] = JSON.parse(row.setup)
      const physical = { support, grip, handHeight, targetCm:v?.targetCm }
      if (row.id==='box-hspu') {
        const match = String(axis).match(/(\d+(?:\.\d+)?) cm deficit/)
        if (!match) continue
        physical.depth = Number(match[1])
        physical.vest = row.load
      }
      if (row.id==='wall-hspu') physical.depth = row.depthCm
      out.push({ source:'observed', healthy:true, id:row.id, date:row.date, key:row.key,
        familiarization:row.tags.familiarization, raw:row.capacity.raw, added:row.load,
        bw:row.bodyweight, physical, spread:lift.entering.spread,
        variationId:v?.variationId ?? null, slot:v, series:row.setup })
    }
  }
  return out
}

export function calibrationCleared(s) {
  if (!s) return false
  if (s.cleared!==true || s.normal!==true || s.jointsOK!==true || s.scheduleOK!==true ||
      s.equipmentOK!==true || s.exposureOK!==true || s.protected!==false || s.rehab!==false ||
      s.paused || s.unusual || s.worse || s.discomfort>0 || s.returning ||
      s.elbowHold || s.deload || s.cramming || s.morningPending) return false
  return true
}

function allowed(q,item) {
  const s=q?.safety, p=q?.physical
  if (!item || !s || !p || !validDate(q.date) || !positive(q.bw) ||
      !Number.isInteger(q.reps) || q.reps<1 || !Number.isInteger(q.reserve) || q.reserve<2 ||
      !q.slot?.goalId || !q.slot.stageId || !q.slot.slotId || !item.eligibleSlots.includes(q.slot.slotPurpose)) return false
  if (!calibrationCleared(s)) return false
  if (item.calibration==='direct-calibration') return s.cableAvailable===true
  if (weighted(item)) return positive(q.increment) && positive(s.stationKg) && q.bw<=s.stationKg &&
    (item.baseId==='dip' ? !!p.support : !!p.grip)
  if (item.baseId==='box-hspu') return !!p.support && Number.isFinite(p.depth) && p.depth>=0 &&
    Number.isFinite(p.vest) && p.vest>=0 && Number.isFinite(s.vestKg) && p.vest<=s.vestKg
  if (item.baseId==='wall-hspu') return Number.isFinite(p.depth) && Number.isFinite(p.handHeight) &&
    p.handHeight>=0 && p.depth>=-p.handHeight && (p.depth>=0 || p.depth>=-s.wallLimit)
  return false
}

function compatible(q,item,r) {
  const a=q.physical, b=r.physical
  if (!b) return false
  if (item.baseId==='box-hspu' || item.calibration==='difficulty-shift') {
    const wall=item.calibration==='difficulty-shift'
    const valid=p=>Number.isFinite(p.depth) && (p.targetCm==null || p.targetCm===(wall?p.depth:-p.depth))
    if (!valid(a) || !valid(b)) return false
    if (wall && !r.variationId) {
      if (b.depth>=a.depth || b.depth < -a.handHeight || (b.depth<0 && !(b.depth>=-q.safety.wallLimit))) return false
    } else if (b.depth!==a.depth) return false
    return ['support','grip','handHeight','vest'].every(k=>(a[k]??null)===(b[k]??null))
  }
  return axes.every(k=>(a[k]??null)===(b[k]??null))
}

function eligible(q,item,r) {
  if (!r) return false
  const age=days(q.date,r.date)
  if (r.source!=='observed' || r.healthy!==true || r.familiarization!==false ||
      r.protected || r.adjustedAfterSet1 || r.id!==item.baseId || !validDate(r.date) ||
      age<=0 || age>112 || !positive(r.raw) || !positive(r.bw) ||
      !compatible(q,item,r)) return false
  if (weighted(item) ? !Number.isFinite(r.added)||r.added<0 : Math.abs(q.bw-r.bw)>1) return false
  if (r.slot?.valid===false || r.slot?.execution && JSON.stringify(r.slot.execution)!==
      JSON.stringify(r.variationId ? item.execution : item.reference.execution)) return false
  if (r.spread!=null && (!Number.isFinite(r.spread) || r.spread<0)) return false
  if (r.slot?.stageId && r.slot.stageId!==q.slot.stageId ||
      r.slot?.goalId && r.slot.goalId!==q.slot.goalId) return false
  return r.variationId===null || r.variationId===item.id && r.slot?.slotId===q.slot.slotId &&
    r.slot.slotPurpose===q.slot.slotPurpose && r.slot.stageId===q.slot.stageId && r.slot.goalId===q.slot.goalId
}

// Unknown spread retains its own uncertainty, even when the regular lift is stable.
const variance = r => 0.5+(Number.isFinite(r.spread)?r.spread**2:2.25)
const total = r => (r.bw+r.added)*(30+r.raw)
function relation(item,prior,refs,targets) {
  let precision=1/prior.sd**2, sum=prior.mean*precision, pairs=0
  const used=new Set(), paired=new Set()
  // Reserve concurrent observations before bridging a deload or substitution.
  for (const window of [7,28]) {
    for (const t of targets) {
      if (paired.has(t.date)) continue
      const ref=refs.filter(r=>!used.has(r.date) && Math.abs(days(t.date,r.date))<=window)
        .sort((a,b)=>Math.abs(days(t.date,a.date))-Math.abs(days(t.date,b.date)))[0]
      if (!ref) continue
      paired.add(t.date)
      used.add(ref.date)
      const value=weighted(item)?total(t)/total(ref):t.raw-ref.raw
      const gap=Math.abs(days(t.date,ref.date))
      const noise=(variance(t)+variance(ref)+0.25*gap+0.5*Math.max(0,gap-7)) *
        (weighted(item)?1/30**2:1)
      precision+=1/noise
      sum+=value/noise
      pairs++
    }
  }
  return { mean:sum/precision, sd:Math.sqrt(1/precision), pairs }
}

function fallback(q,prior,reason) {
  return { status:'calibrate', setupKey:setupKey(q), variationId:q.variationId, morningCheck:true, prior, reason, calibration:true, requiresApproval:true,
    instruction:'Confirm an easy supported starting setup and record set one. Check joints tomorrow.' }
}
export function estimateStart(q,evidence) {
  const item=candidate(q)
  if (!allowed(q,item)) return hold('Safety or setup not confirmed')
  if (item.calibration==='direct-calibration') {
    return {...fallback(q,null,'Direct cable calibration required'), method:item.calibration,
      instruction:'Approve an easy cable load separately. Check elbow response tomorrow.'}
  }
  const ratio=weighted(item)
  const shift=item.calibration==='difficulty-shift'
  const prior=variationPrior(item)
  const groups=new Map(), targets=[]
  for (const r of evidence.filter(r=>eligible(q,item,r)).sort((a,b)=>b.date.localeCompare(a.date))) {
    const series=r.series ?? r.slot?.slotId ?? 'regular'
    const key=shift?JSON.stringify([series,r.physical.depth]):series
    if (!groups.has(key)) groups.set(key,[])
    const list=r.variationId?targets:groups.get(key)
    if (!list.some(x=>x.date===r.date)) list.push(r)
  }
  const choices=[]
  for (const refs of groups.values()) {
    const ref=refs[0]
    if (!ref) continue
    const age=days(q.date,ref.date)
    const continuing=targets.some(t=>days(q.date,t.date)<=7 && Math.abs(days(t.date,ref.date))<=28)
    if (age>(continuing?35:21) || ref.spread>2 ||
        ratio && Math.abs(ref.raw-q.reps-q.reserve)>2) continue
    const posterior=relation(item,prior,refs,targets)
    const score=days(q.date,ref.date)/7+variance(ref)+posterior.sd/prior.sd+
      (ratio?Math.abs(ref.raw-q.reps-q.reserve)/2:0)
    choices.push({ref,posterior,score})
  }
  const choice=choices.sort((a,b)=>a.score-b.score)[0]
  if (!choice) return fallback(q,prior,'No reliable direct reference')
  const {ref,posterior}=choice
  const base={ status:'review', setupKey:setupKey(q), requiresApproval:true, calibration:true, morningCheck:true,
    reference:{ key:ref.key, date:ref.date, slotId:ref.slot?.slotId }, prior, posterior,
    variationId:item.id, method:item.calibration }
  const referenceVariance=variance(ref)+0.25*Math.max(0,days(q.date,ref.date)-21)
  const uncertainty=Math.sqrt(posterior.sd**2+referenceVariance*(ratio?1/900:1))
  const buffer=1.5*uncertainty
  if (ratio) {
    // Translate the observed system load to the requested rep capacity first.
    const system=total(ref)/(30+q.reps+q.reserve)
    const estimate=system*posterior.mean-q.bw
    const safe=Math.min(estimate-system*buffer,q.safety.stationKg-q.bw)
    if (!Number.isFinite(safe/q.increment)) return hold('Invalid equipment or load')
    if (safe<0) return fallback(q,prior,'Requires assistance')
    return {...base, estimate, buffer:system*buffer, added:Math.floor(safe/q.increment)*q.increment, reps:q.reps}
  }
  const estimate=ref.raw+posterior.mean
  // Reserve an extra rep until there is a direct personal pair.
  const firstBuffer=buffer+(posterior.pairs===0?1:0)
  const reps=Math.floor(estimate-firstBuffer-q.reserve)
  if (reps<1) return fallback(q,prior,'Requires easier setup')
  return {...base,estimate,buffer:firstBuffer,reps:Math.min(q.reps,reps), added:q.physical.vest??0}
}

export function adjustFirstSet(q,start,feedback) {
  const item=candidate(q)
  if (!allowed(q,item) || item.calibration==='direct-calibration' || !['review','calibrate'].includes(start?.status) || start.setupKey!==setupKey(q) || !feedback ||
      feedback.clean!==true || feedback.discomfort!==0 || feedback.unusual || feedback.worse ||
      !Number.isInteger(feedback.reps) || feedback.reps<1) return hold('Review safety or first set')
  const rir=feedback.rir==='5+'?5:/^[0-5]$/.test(String(feedback.rir))?Number(feedback.rir):null
  if (!Number.isInteger(rir) || rir<0 || rir>5) return hold('Unknown reserve')
  // A prior-only session requires an independently approved starting load.
  const actual=feedback.added
  const prescribed=start.status==='calibrate'?q.reps:start.reps
  if (!Number.isFinite(actual) || actual<0 || !Number.isInteger(prescribed) || prescribed<1 ||
      feedback.setupConfirmed!==true || feedback.approved!==true ||
      (weighted(item) ? actual+q.bw>q.safety.stationKg ||
        Math.abs(actual/q.increment-Math.round(actual/q.increment))>1e-8 :
        actual!==(q.physical.vest??0))) return hold('Confirm actual first-set setup and load')
  const gap=Math.min(feedback.reps+rir-prescribed-q.reserve,rir-q.reserve)
  const next={status:'review', calibration:true, requiresApproval:true, morningCheck:true,
    firstSet:{reps:feedback.reps, rir:feedback.rir, added:actual}, reps:prescribed, added:actual}
  if (weighted(item)) {
    const system=q.bw+actual
    if (gap<0) {
      // Extra reps must never turn a missed reserve into a load increase.
      const capacity=Math.min(feedback.reps,prescribed)+rir
      const reduced=system*(30+capacity)/(30+prescribed+q.reserve)-q.bw
      next.added=Math.floor(reduced/q.increment)*q.increment
    } else if (gap>=2 && q.increment<=Math.min(2.5,0.02*system) &&
               system+q.increment<=q.safety.stationKg) next.added+=q.increment
    if (!Number.isFinite(next.added) || next.added<0 || q.bw+next.added>q.safety.stationKg) return hold('Equipment or assistance required')
  } else next.reps+=gap<0?Math.max(-3,gap):gap>=2?1:0
  if (next.reps<1) return hold('Use an easier setup')
  next.adjustedAfterSet1=next.added!==actual || next.reps!==prescribed
  return next
}
