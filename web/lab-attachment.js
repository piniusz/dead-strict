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

// Rebuild the allowlist even for restored drafts. Never spread a diary record.
function metrics(lab,setIndex=lab?.setIndex) {
  if(!validLab(lab))return null
  const {ascentTimes,paceLoss,stallThird,grinder,labRirRange,recordedAt,mode}=lab
  return {ascentTimes:[...ascentTimes],paceLoss,stallThird,grinder,
    labRirRange:labRirRange?[...labRirRange]:null,setIndex,recordedAt,mode}
}

export function labEntries(log) {
  const sets=new Map()
  for(const entry of [log?.lab,...(Array.isArray(log?.labs)?log.labs:[])]){
    if(validLab(entry))sets.set(entry.setIndex,metrics(entry))
  }
  return [...sets.values()].sort((a,b)=>a.setIndex-b.setIndex).slice(0,40)
}

export function filmMode(card) {
  const x=card?.x
  if(!card?.id||card.b||!x||x.rehab||x.returnOnly||x.returning||x.paused||
    ['bridge','return'].includes(x.modification))return null
  return Object.keys(exercises).find(k=>exercises[k].test(x.n))??null
}

export function completedLabs(card) {
  const mode=filmMode(card)
  if(!mode)return []
  return card.rows.filter(r=>r.done).slice(0,40).map((row,i)=>
    row.lab?.mode===modes[mode]?metrics(row.lab,i+1):null).filter(Boolean)
}

export function studyDefaults(card,date,bw) {
  const mode=filmMode(card)
  if(!mode)return null
  const {x}=card
  const value=card.rows.findLast(r=>r.done)?.value??card.val
  const box=x.model?.key?.match(/^box-(?:volume|strength)-([\d.]+)/)?.[1] ??
    x.testKey?.match(/([\d.]+) cm deficit/)?.[1]
  return {mode,date,bw:bw>0?bw:'',load:card.depth?0:value??0,
    depth:card.depth?value:mode==='box'?box??'':mode==='wall'?0:'',
    variation:String(x.boxSetup||x.grip||'').slice(0,45),symptoms:!!card.f.pain}
}

function targets(plan,scan) {
  const choices=[]
  for(const [id,log] of Object.entries(plan.logs??{})){
    if(log.workoutDate!==scan.date || log.resumed || filmMode({id,x:log.snapshot})!==scan.mode)continue
    const actual=String(log.actual??'').trim()
    const counts=/^\d+(?:(?:,\s*|\s+)\d+)*$/.test(actual)?actual.split(/[,\s]+/).map(Number):[]
    const sets=counts.length?counts.length:!actual&&log.complete==='yes'?log.snapshot.s:0
    if(!Number.isSafeInteger(sets)||sets<1||sets>100)continue
    const indices=Array.from({length:sets},(_,i)=>i+1).filter(i=>counts[i-1]!==0)
    if(indices.length)choices.push({id,log,indices})
  }
  return choices
}

function add(parent,tag,label){
  const node=document.createElement(tag)
  node.textContent=label
  parent.append(node)
  return node
}
function button(parent,label,click){
  const b=add(parent,'button',label)
  b.type='button'
  b.onclick=e=>{e.stopPropagation();click()}
  return b
}

function activeChoices(host,scan,active,onAttach,nudge,selection) {
  if(!active || active.date!==scan.date)return
  const cards=active.cards.filter(c=>filmMode(c)===scan.mode)
  if(!cards.length)return
  const previous=selection.get(active.cards)
  const panel=add(host,'div','')
  panel.className='labActive'
  const picker=add(panel,'div','')
  picker.className='labVotes'
  const body=add(panel,'div','')
  function choose(card){
    body.replaceChildren()
    for(const [i,b] of [...picker.children].entries())b.setAttribute('aria-pressed',String(cards[i]===card))
    add(body,'strong',card.x.n+' · Active workout')
    const rows=card.rows.filter(r=>r.done)
    if(!rows.length){
      nudge(false)
      add(body,'p','Check off a completed set in Track first to attach')
      button(body,'Back to Track',()=>active.back(card))
      return
    }
    const chips=add(body,'div','')
    chips.className='labVotes'
    let selected
    const cta=button(body,'',()=>{
      const i=card.rows.filter(r=>r.done).indexOf(selected)
      const lab=compactLab(scan,i+1)
      if(!lab || !active.attach(card,selected,lab)){
        status.textContent='Could not save. Reopen Track and check the draft.'
        return
      }
      onAttach()
      active.back(card)
    })
    cta.className='primary wide'
    const status=add(body,'p','')
    status.setAttribute('role','status')
    function select(row,i){
      selected=row
      selection.set(active.cards,{card,row})
      for(const [j,b] of [...chips.children].entries())b.setAttribute('aria-pressed',String(j===i))
      cta.textContent=(validLab(row.lab)?'Replace':'Attach to')+' Set '+(i+1)+' & back to Track'
      const single=card.x.model&&rows.length===1&&(card.rows.length===1||card.f.early||card.rows.at(-1).done)
      const hasLast=!single&&(card.rows.at(-1).done||!!card.f.early)
      nudge((i===0&&!!card.x.model&&!card.f.first)||(i===rows.length-1&&hasLast&&!card.f.last))
    }
    rows.forEach((row,i)=>button(chips,'Set '+(i+1)+(validLab(row.lab)?' ✓':''),()=>select(row,i)))
    const index=rows.indexOf(previous?.row)
    const target=index<0?rows.length-1:index
    select(rows[target],target)
  }
  if(cards.length>1)cards.forEach(c=>button(picker,c.x.n+' · '+(active.cards.indexOf(c)+1),()=>choose(c)))
  choose(cards.includes(previous?.card)?previous.card:cards.find(c=>c.id===active.cardId)??cards[0])
}

export function offerAttachment(host,scan,read=()=>state,save=next=>persist(next),
  {active,onAttach=()=>{},nudge=()=>{},selection=new WeakMap()}={}) {
  if(scan.intent!=='work'||!scan.date||!compactLab(scan,1))return
  const plan=read()
  activeChoices(host,scan,active,onAttach,nudge,selection)
  const choices=targets(plan,scan)
  if(!choices.length)return
  add(host,'strong','Attach to a saved workout')
  for(const {id,log,indices} of choices){
    const [week,day]=id.split('-')
    const label=log.snapshot.n+' · '+scan.date+' · Week '+week+' · Day '+(Number(day)+1)
    add(host,'p',label)
    const buttons=add(host,'div','')
    buttons.className='labVotes'
    const entries=labEntries(log)
    const update=(i,detach)=>{
      if(read()!==plan || plan.logs[id]!==log){
        host.textContent='Workout changed. Replay a rep to refresh the list.'
        return
      }
      const labs=entries.filter(x=>x.setIndex!==i)
      if(!detach){
        if(labs.length>=40){status.textContent='Remove a summary before adding another.';return}
        labs.push(compactLab(scan,i))
      }
      const updated={...log,updatedAt:new Date().toISOString()}
      delete updated.lab
      delete updated.labs
      if(labs.length)updated.labs=labEntries({labs})
      if(!save({...plan,logs:{...plan.logs,[id]:updated}})){
        status.textContent='Could not save. Try again.'
        return
      }
      if(!detach)onAttach()
      host.textContent=(detach?'Summary removed':'Summary attached')+' · '+label+' · Set '+i
    }
    for(const i of indices){
      const exists=entries.some(x=>x.setIndex===i)
      const b=button(buttons,'Set '+i+(exists?' ✓':''),()=>update(i,false))
      b.setAttribute('aria-label',(exists?'Replace on ':'Attach to ')+label+' · Set '+i)
    }
    if(entries.length){
      const remove=add(host,'div','')
      remove.className='labVotes'
      for(const x of entries)button(remove,'Remove S'+x.setIndex,()=>update(x.setIndex,true))
    }
  }
  const status=add(host,'p','')
  status.setAttribute('role','status')
}
