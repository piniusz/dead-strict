// Only this allowlist crosses from the private scan into a workout.
const modes={box:'press',wall:'press',chin:'pull',pull:'pull'}
const exercises={
  box:/^Box HSPU$/,wall:/^(Wall HSPU partials|Full-ROM wall HSPU|Deficit wall HSPU)$/,
  chin:/^(Weighted |Strict |Easy |Feet-assisted )?chin-up$/i,
  pull:/^(Weighted |Strict |Easy |Feet-assisted |Two-arm )?pull-up$/i
}
export function validLab(lab) {
  if(!lab || !['press','pull'].includes(lab.mode))return false
  const {ascentTimes,paceLoss,stallThird,grinder,labRirRange:r,setIndex,recordedAt}=lab
  return Array.isArray(ascentTimes) && ascentTimes.length>0 && ascentTimes.length<=100 &&
    ascentTimes.every(n=>Number.isFinite(n)&&n>0) &&
    (paceLoss===null || Number.isFinite(paceLoss)) &&
    [null,'bottom','middle','top'].includes(stallThird) && typeof grinder==='boolean' &&
    (r===null || (Array.isArray(r)&&r.length===2&&r.every(Number.isInteger)&&r[0]>=0&&r[0]<=r[1]&&r[1]<=5)) &&
    Number.isSafeInteger(setIndex) && setIndex>0 &&
    typeof recordedAt==='string' && Number.isFinite(Date.parse(recordedAt))
}

export function compactLab(scan,setIndex) {
  if(!Number.isInteger(scan.count)||scan.count<1||scan.count>100||scan.count>scan.reps.length)return null
  const strict=scan.reps.slice(0,scan.count)
  const stall=strict.filter(r=>r.stall>0 && ['Bottom','Middle','Top'].includes(r.zone))
    .sort((a,b)=>b.stall-a.stall)[0]
  const range=scan.prediction?.range
  const lab={ascentTimes:strict.map(r=>r.up),paceLoss:scan.loss??null,
    stallThird:stall?.zone.toLowerCase()??null,grinder:strict.some(r=>r.grinder===true),
    labRirRange:Array.isArray(range)?[...range]:null,setIndex,
    recordedAt:new Date().toISOString(),mode:modes[scan.mode]}
  return validLab(lab)?lab:null
}

function targets(plan,scan) {
  const pattern=exercises[scan.mode]
  if(!pattern || !scan.date || scan.intent!=='work')return []
  const choices=[]
  for(const [id,log] of Object.entries(plan.logs??{})){
    const x=log.snapshot
    if(log.workoutDate!==scan.date || !pattern.test(x?.n) || x.rehab || x.returning || log.resumed)continue
    const actual=String(log.actual??'').trim()
    const counts=/^\d+(?:(?:,\s*|\s+)\d+)*$/.test(actual)?actual.split(/[,\s]+/).map(Number):[]
    const sets=counts.length?counts.length:!actual&&log.complete==='yes'?x.s:0
    if(!Number.isSafeInteger(sets)||sets<1||sets>100)continue
    const indices=Array.from({length:sets},(_,i)=>i+1).filter(i=>counts[i-1]!==0)
    if(indices.length)choices.push({id,log,indices})
  }
  return choices
}

// Read the current plan only when rendering choices. A stale button cannot
// attach to a replacement cycle or an edited workout with the same key.
export function offerAttachment(host,scan,read=()=>state,save=next=>persist(next)) {
  if(!compactLab(scan,1))return
  const plan=read()
  const choices=targets(plan,scan)
  if(!choices.length)return
  const add=(parent,tag,label)=>{
    const node=document.createElement(tag)
    node.textContent=label
    parent.append(node)
    return node
  }
  add(host,'strong','Attach Form Lab summary')
  add(host,'p','Tap the filmed set. Only metrics sync with your plan. Video stays on this device.')
  for(const {id,log,indices} of choices){
    const [week,day]=id.split('-')
    const label=log.snapshot.n+' · '+scan.date+' · Week '+week+' · Day '+(Number(day)+1)
    add(host,'p',label+(log.lab?' · Replace summary for set '+log.lab.setIndex:''))
    const buttons=add(host,'div','')
    buttons.className='labVotes'
    for(const i of indices){
      const button=add(buttons,'button','Set '+i)
      button.type='button'
      button.setAttribute('aria-label','Attach to '+label+' · Set '+i)
      button.onclick=event=>{
        event.stopPropagation()
        if(read()!==plan || plan.logs[id]!==log){
          host.textContent='Workout changed. Replay a rep to refresh the list.'
          return
        }
        const lab=compactLab(scan,i)
        if(!lab)return
        const updated={...log,lab,updatedAt:lab.recordedAt}
        const ok=save({...plan,logs:{...plan.logs,[id]:updated}})
        if(ok)host.textContent='Summary attached · '+label+' · Set '+i
        else status.textContent='Could not save. Try again.'
      }
    }
  }
  const status=add(host,'p','')
  status.setAttribute('role','status')
}
