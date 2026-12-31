// Skill quality is independent of the number of completed sets. Keep the
// Classic exercise roles and measure each one against its own tested setup.
function classic2Skill(s,w,x,t,base,history,blocked,changed=false){
 const kind=adaptiveSkillType(x.n)
 const last=history.at(-1),snap=last?.a.snapshot
 const same=snap?.n===x.n&&compatibleSetup(x.n,snap.reference,referenceSetup(s,t,x,w,base),true)
 if(kind){
  x.adaptiveSkill=true
  // The shared skill rules use rested attempts, line quality, weaker-side
  // reps or a complete transition. A hold cannot grant an extra attempt.
  adaptiveSkill(s,w,t,base,x,history,blocked,blocked)
  // A rollover snapshot has no current-cycle sets. It can preserve a
  // proven dose, without counting as a new qualifying visit or trial.
  if(same&&last.w===0&&!adaptiveSkillResultIssue(x.n,base.setupValues,base.max,5)){
   if(kind==='balance'&&snap.skillAttempts===6){
    x.skillAttempts=6
    x.note='6 rested attempts · Log every entry and controlled exit. Stop if exits are unsafe.'
   }
   if((kind==='unilateral'||kind==='transition')&&base.max>=2&&snap.s===4)x.s=4
  }
  // The early-cycle ceiling limits new increases. An established 8 s
  // hold can continue at that duration when the new check supports it.
  if((kind==='lever'||kind==='planche')&&same&&snap.r==='8s'&&base.max>=10)x.r='8s'
  if(kind==='balance'){
   // Log one round, including misses. A sixth attempt is a volume
   // increase, never permission to change the balance drill or support.
   if(w>=13&&snap?.skillAttempts!==6&&x.skillAttempts===6){
    x.skillAttempts=5
    x.note=x.note.replace(/^6 /,'5 ')
   }
   if(w>=13)x.basis='Keep the same drill and stop if controlled exits become unreliable.'
  }else if(kind==='planche'&&t.setup==='Easy lean'){
   x.s=2
   x.r=Math.min(parseInt(x.r),Math.max(1,Math.floor(+base.max/2)))+'s'
   x.basis='Easy support after the main hold. Preserve the same reach and clean line.'
  }else classic2SkillStage(s,w,x,t,kind,base,history,blocked,changed,same)
  return
 }
 const advance=same&&last.good&&!blocked
 if(t.seconds){
  // Bent-arm support is a timed assistance exercise for the transition.
  // Never count it toward straight-arm leverage trials.
  const ceiling=Math.max(1,Math.min(10,Math.floor(base.max*.75)))
  const start=Math.min(5,Math.max(1,Math.floor(base.max*.5)))
  x.s=3
  x.r=Math.min(ceiling,same?parseInt(snap.r)+Number(advance):start)+'s'
  x.rir='–'
  x.basis='Build one clean second at a time at the same support. Stop when the line breaks.'
  return
 }
 classic2Bodyweight(x,t,base,history,same,advance,w>=13||changed)
}

// Use only the next measured shape, the smallest lean mark, or a
// specific lighter support the athlete has chosen. Never rank band colors.
function classic2SkillOption(kind,x,base,previous){
 const z=base.setupValues
 if(!z||!z.assistance||z.assistance!=='None'&&!specified(z.support))return
 if(kind==='lever'||kind==='planche'){
  if(z.legs==='Lean'&&x.n==='Planche lean'&&specified(z.lean)&&+z.lean>=0&&+z.lean<=99.5)
   return {change:'lean',base:+z.lean,candidate:+z.lean+.5}
  const next={Tuck:'Advanced tuck','Advanced tuck':'Straddle',Straddle:'Full'}[z.legs]
  if(next)return {change:'legs',base:z.legs,candidate:next}
 }else if(/^Assisted /.test(x.n)&&['Band','Feet','Counterweight'].includes(z.assistance)){
  const current=String(z.support).trim()
  const next=base.nextSupport??(previous?.change==='support'?previous.candidate:'')
  if(typeof next!=='string')return
  const target=next.trim()
  if(!target||target.length>100||target.toLowerCase()===current.toLowerCase())return
  if(z.assistance==='Counterweight'){
   const kg=v=>Number(v.match(/^(\d+(?:\.\d+)?)\s*(?:kg)?$/i)?.[1])
   if(!(kg(target)>0&&kg(target)<kg(current)))return
  }
  return {change:'support',base:current,candidate:target}
 }
}

function classic2SkillStage(s,w,x,t,kind,base,history,blocked,changed,same){
 const last=history.at(-1),snap=same&&last.a.snapshot
 const timed=kind==='lever'||kind==='planche'
 const main=x.track===(kind==='lever'||kind==='unilateral'?t.tracks.at(-1):t.tracks[0])
 const prior=snap?.progression
 const count=timed?3:4
 const option=classic2SkillOption(kind,x,base,prior)
 const match=p=>option&&p?.change===option.change&&p.base===option.base&&p.candidate===option.candidate
 const threshold=timed?adaptiveSkillSeconds(s,base):3
 const eligible=+base.max>=threshold&&!testEvidenceIssue(t,base)&&
  !adaptiveSkillResultIssue(x.n,base.setupValues,base.max,5)
 // Assisted practice need not reset to three singles when a new support
 // is unavailable. The measured benchmark always uses the tested setup.
 if(!timed&&eligible&&snap?.s===4&&(last.good||!last.w)){
  x.s=4
  if(/^Assisted /.test(x.n))x.basis='Keep four clean singles at the tested support. Stop if control slips.'
 }
 const checks=timed&&eligible&&!blocked&&adaptiveSkillChecks(s,t,w,base)
 if(checks)x.basis='Two clean '+threshold+' s checks. '+(main&&option?
  'Earn two recovered 3 × 8 s visits before the next leverage trial.':
  'Keep this slot at the tested shape and support.')
 if(timed&&w>=13)x.basis='Consolidate this shape. Save new leverage trials for the next cycle.'
 if(!eligible||!main||!option)return
 let top=0,proven,entry=option.change==='legs'?3:5
 if(match(prior)){
  // A poor trial cannot replace the last controlled dose. Preserve
  // completed stages across a review, rest week or cycle boundary.
  proven=history.findLast(r=>r.good||!r.w)?.a.snapshot
  if(!match(proven?.progression)){
   x.s=count
   x.r=timed?'8s':1
   x.basis='Return to the proven setup. Rebuild control before the next trial.'
   return
  }
  top=proven.progression.top
  const advance=!blocked&&last.good
  // A new leg position is a large step. Build one controlled hold to
  // five seconds before moving another set to the harder shape.
  if(option.change==='legs'&&top===1&&targetAt(proven,0)<5)
   entry=targetAt(proven,0)+Number(advance)
  else{
   entry=5
   if(advance)top=Math.min(count,top+1)
  }
 }else{
  if(w>=13||blocked||changed||!same||timed&&!checks)return
  if(!adaptivePair(history,z=>z.n===x.n&&!z.setupsBySet&&z.s===count&&
    z.r===(timed?'8s':1)&&!z.repsBySet))return
  top=1
 }
 const state=top===count?'Consolidate':top===1?'Explore':'Establish'
 x.progression={...option,state,top,newTrial:!proven}
 const label=v=>option.change==='support'?(v===option.base?'Tested support':'Lighter support'):v+(option.change==='lean'?' cm lean':'')
 x.s=count
 x.setupsBySet=Array.from({length:count},(_,i)=>({[option.change]:i<top?option.candidate:option.base}))
 x.setNotes=x.setupsBySet.map(z=>label(z[option.change]))
 if(timed){
  // Once all three are controlled, add a single total second at a time.
  const full=proven?.progression.top===count
  const seconds=full?Math.min(8*count,adaptiveUnits(proven)+Number(last.good&&!blocked)):entry*count
  adaptiveReps(x,Array.from({length:count},(_,i)=>i>=top?8:Math.floor(seconds/count)+Number(i<seconds%count)))
  x.r+='s'
 }else x.rir=1
 const mastered=top===count&&adaptivePair(history,z=>match(z.progression)&&
  z.progression.top===count&&(!timed||adaptiveUnits(z)===count*8))
 x.basis=state+' · '+top+' of '+count+' at '+label(option.candidate)+'. '+
  (mastered?'Record a new baseline at this setup before going harder.':'Keep the original setup for retests.')
 x.note=(timed?'Stop at the first loss of line. ':x.note+' ')+'Restore the previous setup if control slips.'
}

function classic2Bodyweight(x,t,base,history,same,advance,frozen){
 const previous=same&&history.at(-1).a.snapshot
 const capacity=Math.max(+base.max,benchmarkCapacity(base)-Math.ceil(x.rirBias||0))
 const first=x.track===t.tracks[0]
 const volume=t.tracks.length>1&&(movementKind(x.n)==='pull'?first:!first)
 const vertical=/^(Freestanding|Full-ROM wall) HSPU$/.test(x.n)
 const top=vertical?3:volume||x.n==='Pike push-up'?8:5
 const reserve=capacity<4?1:2
 const ceiling=Math.max(1,Math.min(top,capacity-reserve))
 const [sets,reps]=calibrated(capacity,false)[0]
 const start=Math.min(ceiling,reps)
 const accessory=t.setup==='Easy lean'
 const count=accessory?2:capacity<=3?3:volume?4:sets
 // A higher retest expands headroom. It never jumps the athlete to a
 // larger prescription in one step. A weaker test can cap the dose now.
 const total=previous?adaptiveUnits(previous):count*start
 const next=total+Number(!!advance)
 if(ceiling===1){
  x.s=Math.min(capacity<=1?1:accessory?2:5,next)
  x.r=1
 }else{
  let n=previous?Math.min(advance?4:5,previous.s):count
  // If the reserve requirement caps each set at two reps, allow one
  // single in a fourth set after two recovered sessions of doubles.
  if(advance&&!accessory&&n===3&&ceiling===2&&adaptivePair(history,z=>z.s===3&&z.r===2&&!z.repsBySet))n++
  // Regroup five singles into four sets before adding a sixth rep.
  const regroup=previous?.s===5&&total===5&&n===4
  const work=Math.min(ceiling*n,Math.max(n,regroup?total:next))
  adaptiveReps(x,Array.from({length:n},(_,j)=>Math.floor(work/n)+Number(j<work%n)))
 }
 x.rir=capacity>1?reserve:'–'
 const confirmed=advance&&adaptivePair(history,z=>z.s===x.s&&z.r===ceiling&&!z.repsBySet)
 if(capacity<=1)x.basis='Choose easier support and record a fresh baseline before repeating hard singles.'
 else if(confirmed&&ceiling===top&&!frozen){
  const nextStage=/^Feet-assisted/.test(x.n)?'Try slightly less foot support':
   x.n==='Pike push-up'?'Try slightly higher feet':
   /^(Strict (pull|chin)-up|Parallel bar dip)$/.test(x.n)?'Check readiness for the next goal level':'Test a harder progression separately'
  x.basis='Two recovered top sessions. '+nextStage+' with a fresh baseline.'
 }else if(confirmed)x.basis='Keep the tested setup. A fresh check can confirm room for more reps.'
 else x.basis='Add one total rep after recovered work. Keep '+reserve+' clean '+(reserve===1?'rep':'reps')+' in reserve.'
}
