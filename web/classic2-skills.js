// Skill quality is independent of the number of completed sets. Keep the
// Classic exercise roles and measure each one against its own tested setup.
function classic2Skill(s,w,x,t,base,history,blocked){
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
  if(kind==='planche'&&t.setup==='Easy lean'){
   x.s=2
   x.r=Math.min(parseInt(x.r),Math.max(1,Math.floor(+base.max/2)))+'s'
   x.basis='Easy support after the main hold. Preserve the same reach and clean line.'
  }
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
 classic2Bodyweight(x,t,base,history,same,advance)
}

function classic2Bodyweight(x,t,base,history,same,advance){
 const previous=same&&history.at(-1).a.snapshot
 const capacity=benchmarkCapacity(base)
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
  const work=Math.min(ceiling*n,Math.max(n,next))
  adaptiveReps(x,Array.from({length:n},(_,j)=>Math.floor(work/n)+Number(j<work%n)))
 }
 x.rir=capacity>1?reserve:'–'
 const confirmed=advance&&adaptivePair(history,z=>z.s===x.s&&z.r===ceiling&&!z.repsBySet)
 if(capacity<=1)x.basis='Choose easier support and record a fresh baseline before repeating hard singles.'
 else if(confirmed&&ceiling===top){
  const nextStage=/^Feet-assisted/.test(x.n)?'Try slightly less foot support':
   x.n==='Pike push-up'?'Try slightly higher feet':
   /^(Strict (pull|chin)-up|Parallel bar dip)$/.test(x.n)?'Check readiness for the next goal level':'Test a harder progression separately'
  x.basis='Two recovered top sessions. '+nextStage+' with a fresh baseline.'
 }else if(confirmed)x.basis='Keep the tested setup. A fresh check can confirm room for more reps.'
 else x.basis='Add one total rep after recovered work. Keep '+reserve+' clean '+(reserve===1?'rep':'reps')+' in reserve.'
}
