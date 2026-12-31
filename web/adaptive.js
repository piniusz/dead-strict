// Three-day specialization plans. A cycle's slot layout is independent of its
// history. Easy weeks hide unused slots instead of shifting positional log IDs.
const adaptiveFocusGroups={
 arms:['biceps','triceps'],shoulders:['sideDelts','rearDelts'],
 biceps:['biceps'],triceps:['triceps'],chest:['chest'],
 back:['upperBack','lats'],lats:['lats'],upperBack:['upperBack'],sideDelts:['sideDelts']
}
function adaptiveValidFocus(values){
 if(!Array.isArray(values)||values.length>2||values.some(v=>!Object.hasOwn(adaptiveFocusGroups,v)))return false
 const areas=values.flatMap(v=>adaptiveFocusGroups[v])
 return new Set(areas).size===areas.length
}
function adaptiveFocus(c){
 const selected=[]
 if(Array.isArray(c.focus))for(const id of c.focus)if(adaptiveValidFocus([...selected,id]))selected.push(id)
 return selected
}
const priorityLabels={arms:'Arms',shoulders:'Shoulders',biceps:'Biceps',triceps:'Triceps',chest:'Chest',back:'Back',lats:'Lats',upperBack:'Upper back',sideDelts:'Side delts'}
function priorityNames(c){
 const labels={...priorityLabels}
 if(c.push==='none')Object.assign(labels,{arms:'Biceps',shoulders:'Rear delts'})
 if(c.pull==='none'||c.pull==='one')labels.arms='Triceps'
 if(c.pull==='none')labels.shoulders='Side delts'
 return adaptiveFocus(c).map(k=>labels[k])
}
// Phase preferences are dated. Accepted extras are separate from the
// planned ramp, so changing a weigh-in cannot manufacture a new bonus.
const adaptiveAreas={biceps:'Biceps',triceps:'Triceps',delts:'Side delts',rearDelts:'Rear delts'}
function adaptiveMode(s,w){
 for(let week=w;week>=1;week--){
  const mode=s.adaptiveNutrition?.modes?.[week]
  if(['bulk','maintain','cut'].includes(mode))return mode
 }
 return 'maintain'
}
function adaptiveBonus(s,w,slot){
 const entries=Object.entries(s.adaptiveNutrition?.bonuses||{}).filter(([week,area])=>
  +week>=9&&+week<=w&&+week<15&&Object.hasOwn(adaptiveAreas,area))
 return entries.sort(([a],[b])=>a-b).slice(0,2).filter(([,area])=>!slot||slot===area).length*2
}
// Keep the first common sets of three comparable visits. Extra sets,
// different loads, and easier or interrupted weeks cannot create a trend.
function adaptiveCutMiss(row){
 const a=row?.a
 return !!(a&&repOnly(a)&&!a.stopReason&&a.slow==='no'&&!row.issue&&!a.setupChanged&&
  !a.easy&&!a.resumed&&recoveryConfirmed(a)&&a.sets?.length===a.snapshot.s&&
  a.sets.every(r=>r.reps>0)&&['Repeat','Reduce'].includes(row.v))
}
function adaptiveTrend(history,cut=false){
 const rows=history.filter(({a})=>!a.easy&&!a.resumed&&!a.snapshot.modified&&!a.snapshot.modification).slice(-3)
 if(rows.length!==3||!rows.every(r=>r.good||cut&&adaptiveCutMiss(r)))return ''
 const [first,second,last]=rows.map(r=>r.a)
 const days=[first,second,last].map(trainingDayNumber)
 if(days.some(d=>d==null)||days[1]<=days[0]||days[2]<=days[1])return ''
 const count=Math.min(...rows.map(({a})=>a.snapshot.s))
 if(!count||!rows.every(({a})=>recordedAccessoryLoad(a)&&+a.actualLoad===+first.actualLoad&&
   a.sets?.length===a.snapshot.s&&a.sets.every((set,i)=>+set.number===i+1&&Number.isInteger(+set.reps)&&+set.reps>0)&&
   sameWorkSetup(first,a)&&a.snapshot.rir===first.snapshot.rir&&a.snapshot.finalRir===first.snapshot.finalRir))return ''
 const effort=rows.map(({a})=>parseInt(a.lastRir)).filter(Number.isFinite)
 if(effort.length&&effort.length!==3||Math.max(...effort)-Math.min(...effort)>1)return ''
 const [a,b,c]=rows.map(({a})=>a.sets.slice(0,count).reduce((sum,r)=>sum+Number(r.reps),0))
 if(a>b&&b>c)return 'falling'
 return a===b&&b===c?'flat':''
}
function adaptiveOffers(s,w,mode=adaptiveMode(s,w)){
 if(!usesRangeSlots(s.c)||mode!=='bulk'||w<9||w>=15||adaptiveRecovery(s,w)||
    blockStart(w)!==activeStart(s)||adaptiveBonus(s,16)>=4||
    Object.keys(s.adaptiveNutrition?.bonuses||{}).some(k=>blockStart(+k)===blockStart(w)))return []
 const candidates=new Map()
 const declines=adaptiveDeclines(s,w-4,w)
 for(const d of bundle(s,w))for(const x of d.list){
  if(x.adaptiveRole!=='isolation')continue
  const group=recoveryGroup(x.n)
  const unsafe=returnStatus(s,group).mode||needsReentry(s,w,0,group)||
   [...declines].some(n=>recoveryGroup(n)===group)
  const {work:history}=adaptiveHistory(s,w,x)
  const ready=!unsafe&&!s.logs?.[x.auxId]&&adaptiveTrend(history)==='flat'&&
   history.at(-1).w>=w-2
  candidates.set(x.slot,ready&&candidates.get(x.slot)!==false)
 }
 return [...candidates].filter(([,ready])=>ready).map(([slot])=>({slot,label:adaptiveAreas[slot]}))
}
function adaptiveSaveMode(s,w,mode,slot=''){
 if(!usesRangeSlots(s.c)||!Number.isInteger(w)||w<1||w>16||!['bulk','maintain','cut'].includes(mode))return false
 if(slot&&!adaptiveOffers(s,w,mode).some(o=>o.slot===slot))return false
 const state=s.adaptiveNutrition??={}
 ;(state.modes??={})[w]=mode
 if(slot)(state.bonuses??={})[w]=slot
 return true
}
function adaptiveIsolation(s,w,x,history,preview,missing,visits,declines){
 const mode=adaptiveMode(s,w),last=history.at(-1),snap=last?.a.snapshot
 const specialized=adaptiveSpecialization(s.c)
 const setback=declines.some(n=>recoveryGroup(n)===recoveryGroup(x.n))
 if(specialized||x.classic2){
  const opening=visits===3&&+x.auxId.split('-')[1]<2?1:2
  const before=snap?.baseSets??snap?.s??opening
  if(!preview&&(missing||last&&!last.good||setback))x.s=Math.min(x.s,before)
  if(setback&&mode!=='cut'&&x.s>opening)x.s--
  if(!preview&&last&&x.s>before+1)x.s=before+1
  if(specialized)x.finalRir='0–1'
 }
 x.baseSets=x.s
 if(mode==='bulk'){
  const extra=adaptiveBonus(s,w,x.slot)
  // Two weekly sets must remain whole even for a three-day curl slot.
  // Place the first pair on days 1 and 3. A single-slot area gets both.
  const day=+x.auxId.split('-')[1]
  x.volumeBonus=setback?0:visits===1?extra:visits===3&&day===1?0:extra/2
  x.s+=x.volumeBonus
 }else if(mode==='cut'){
  x.holdLoad=true
  x.cutMiss=adaptiveCutMiss(last)
  if(x.s>2){
   const prior=adaptiveMode(s,w-1)==='cut'?snap?.cutSets||0:0
   const falling=adaptiveTrend(history,true)==='falling'
   x.cutSets=Math.min(x.s-2,prior+Number(falling))
   x.s-=x.cutSets
  }
 }
}
// Compare the last two working visits on the same weekly slot. A single
// interrupted session or an easier practice day cannot trigger a deload.
function adaptiveDeclines(s,from,until){
 const slots=new Map(),declines=new Set()
 for(const [id,a] of Object.entries(s.logs||{})){
  const [week,day,j,part]=id.split('-')
  if(+week<from||+week>=until||rangeRestWeek(s,+week)||part||!a.snapshot||a.snapshot.primer||a.easy||a.resumed)continue
  const key=day+'-'+j,rows=slots.get(key)||[]
  rows.push({week:+week,id,a});slots.set(key,rows)
 }
 for(const rows of slots.values()){
  const [a,b]=rows.sort((a,b)=>a.week-b.week).slice(-2)
  if(!b||a.a.workoutDate===b.a.workoutDate||!sameWorkSetup(a.a,b.a))continue
  if(plannedLoad(a.a.snapshot)!==plannedLoad(b.a.snapshot))continue
  if([a,b].every(row=>['Reduce','Repeat','Pause'].includes(verdict(row.a,s,row.id))))declines.add(b.a.snapshot.n)
 }
 return declines
}
function rangeRestWeek(s,w){
 return s.c.adaptive||s.c.classic2?[4,8,15,16].includes(w):recovery(w)
}
function adaptiveRecovery(s,w){
 if(s.c.classic2)return classic2Recovery(s,w)
 if(!s.c.adaptive)return recovery(w)
 return w===12?adaptiveDeclines(s,9,12).size>=2:[4,8,16].includes(w)
}
function adaptiveSpecialization(c){
 const focus=adaptiveFocus(c)
 return (c.adaptive||+c.days===3)&&c.push==='wall'&&c.pull==='chin'&&+c.q===3&&focus.includes('arms')&&focus.includes('shoulders')
}
// Day order is fixed. The same seven slots absorb each step of the ramp.
function adaptiveSetTarget(slot,i,w){
 const stage=w<4?w-1:3
 const weekly={biceps:[4,5,6,7],triceps:[4,5,6,7],delts:[4,6,8,10],rearDelts:[2,3,4,5]}[slot][stage]
 if(slot==='rearDelts')return weekly
 const extra=slot==='triceps'?i===1:i===2
 return extra?Math.ceil(weekly/2):Math.floor(weekly/2)
}
function adaptiveSpecific(id){return id&&id!=='none'&&id!=='general'}
// For Classic the tested lifts and their support work already have positions.
// Append the shared General and priority slots after those positions are fixed.
function adaptiveBundle(s,w,classicDays){
 const c=s.c, push=adaptiveSpecific(c.push),pull=adaptiveSpecific(c.pull),dual=push&&pull
 const areas=adaptiveFocus(c).flatMap(v=>adaptiveFocusGroups[v])
 const focus=k=>areas.includes(k)
 const days=['Monday','Wednesday','Friday'].map((day,i)=>({day:'Day '+(i+1),title:day,list:[],tips:[]}))
 function add(i,n,sets,r,note,role='support',opts={}){
  const list=days[i].list,j=list.length,track=i+'-'+j
  const x={n,s:sets,r,note,rir:2,rest:role==='isolation'?1:role==='primary'?4:3,
   adaptive:true,adaptiveRole:role,...opts}
  if(x.n==='Neutral-grip pulldown')x.slot='pulldown'
  if(x.main){
   x.key=x.testKey=testKey(x);x.track=track;x.id=w+'-'+track
   if(['unilateral','transition','lever','planche','balance'].includes(movementKind(n)))x.adaptiveSkill=true
  }else x.auxId=w+'-'+track
  list.push(x)
  return x
 }
 const primary=(i,n,r,note)=>add(i,n,3,r,note,'primary',{main:true})
 const practice=(i,x,sets,r)=>add(i,x.n,sets,r,x.note,'practice',{main:true,rir:3})
 const volume=(i,x)=>add(i,x.n,3,6,x.note,'volume',{main:true,rir:3})
 const row=(i,count=3)=>add(i,'Ring row',count,'8–12','Repeat the same body angle')
 const press=(i,count=3)=>add(i,'Handle push-up',count,'8–12','Stable handles or floor')
 const basicPull=(i,count=3)=>add(i,'Strict pull-up',count,'6–10','Full range · Assist as needed','general')
 const mainPull=dual?2:0
 const handstand=c.push==='hand'
 const wall=c.push==='wall'||c.push==='ninety'&&c.p===1
 if(push&&!classicDays){
  if(wall){
   const starter=c.push==='wall'&&c.p===1,full=c.push==='wall'&&c.p===3
   const x=primary(0,starter?'Pike push-up':full?'Full-ROM wall HSPU':'Wall HSPU partials',starter?5:2,
    starter?'Feet on floor':full?'Shoulders to hand level':c.block+' cm head target · Hands on floor')
   practice(dual?1:2,x,2,starter?4:2)
   add(1,'Box HSPU',dual?2:3,6,c.shallow+' cm deficit · Repeat foot marks','box',{rir:3})
  }else if(c.push==='dip'){
   const x=primary(0,['','Feet-assisted dip','Parallel bar dip','Weighted dip'][c.p],3,'Stable bars · Same comfortable depth')
   add(1,'Close-grip push-up',2,'8–12','Smooth lockout')
   volume(dual?1:2,x)
  }else if(c.push==='planche'){
   const n=['','Planche lean','Tuck planche','Advanced tuck planche','Straddle planche'][c.p]
   primary(0,n,'5s','Match lean and toe contact')
   add(1,'Scapular push-up',2,'8–12','Elbows straight')
   add(1,'Hollow body hold',2,'15–25s','Keep the line')
   add(dual?1:2,n,dual?2:3,'4–6s','Easier lean or more support · Stop before loss of line','practice',{rir:'–'})
  }else if(handstand){
   const x=primary(0,['','Wall handstand','Wall heel pulls','Freestanding handstand'][c.p],c.p===2?1:'3s','Record entries, exits and best hold')
   add(1,'Wall handstand',4,'8s','Easy line drills · Exit under control','support',{rir:'–'})
   add(1,'Box pike shrug',2,'6–10','Push tall')
   practice(dual?1:2,x,1,c.p===2?1:'3s')
  }else if(c.push==='ninety'){
   primary(0,['','','Freestanding HSPU','Assisted 90° push-up','90° push-up'][c.p],1,'Control lowering, transition and return')
   add(1,'Bent-arm planche hold',3,'4–6s','Use foot support · Horizontal torso','support',{rir:'–'})
   add(dual?1:2,c.p===2?'Pseudo planche push-up':'Freestanding HSPU',2,c.p===2?'3–5':'1–2','Controlled practice · Use support as needed','practice')
  }
 }
 if(pull&&!classicDays){
  if(['pullup','chin'].includes(c.pull)){
   const n=['','Feet-assisted ','Strict ','Weighted '][c.q]+(c.pull==='chin'?'chin-up':'pull-up')
   const x=primary(mainPull,n,3,c.q===1?'Repeat foot support':'Full range · Match grip')
   row(1,dual?2:3)
   volume(dual?0:2,x)
  }else if(c.pull==='lever'){
   const n=goals.pull.lever[c.q].replace(' lever','')+' front lever'
   primary(mainPull,n,'5s','Match leg shape and support')
   row(1)
   add(dual?0:2,n,dual?2:3,'4–6s','Easier lever · Keep hips level','practice',{rir:'–'})
   if(!dual)add(2,'Two-arm pull-up',2,'6–8','Easy pulls','support',{rir:3})
  }else if(c.pull==='one'){
   primary(mainPull,['','Strict pull-up','Assisted one-arm pull-up','One-arm pull-up'][c.q],c.q===1?3:1,c.q===1?'Two hands · No swing':'Each side · Weaker side first')
   row(1,2)
   add(dual?0:2,'Two-arm pull-up',3,'4–6','Comfortable full reps','support',{rir:3})
  }
 }
 if(c.pull==='general'){
  basicPull(0)
  const middle=row(1)
  if(classicDays)middle.adaptiveRole='general'
  add(2,'Neutral-grip pulldown',2,'8–12','Controlled stretch · Or assisted pull-ups','general')
  add(2,'Ring row',2,'10–15','Use a lighter angle','general')
 }
 if(c.push==='general'){
  press(0).adaptiveRole='general'
  add(1,'Pike push-up',3,'6–10','Control the descent','general')
  add(2,'Floor push-up',2,'8–15','Smooth lockout','general')
 }
 // Allocate existing compound work to a priority before adding more.
 if(focus('chest')&&c.push!=='none'&&c.push!=='general'&&c.push!=='dip'){
  press(0,2);press(2,2)
 }
 if(c.pull!=='none'){
  if(focus('lats')&&c.pull==='general'&&!focus('upperBack')){
   days[2].list.find(x=>x.n==='Neutral-grip pulldown').s=4
   days[2].list.find(x=>x.n==='Ring row').s=0
  }
  if(focus('lats')&&['lever','one'].includes(c.pull))add(1,'Neutral-grip pulldown',2,'8–12','Keep the arms fresh','general')
  if(focus('upperBack')){
   if(c.pull==='general'){
    days[2].list.find(x=>x.n==='Ring row').s=3
   }else if(!classicDays||c.pull!=='lever')row(0,2)
  }
 }
 const generalPair=c.push==='general'&&c.pull==='general'
 const curl=({chin:2,one:0,pullup:4,lever:4})[c.pull]??(generalPair||['planche','ninety'].includes(c.push)?4:6)
 const triceps=['dip','planche','ninety'].includes(c.push)?2:4
 const sideCap=['wall','dip','general'].includes(c.push)&&!['lever','one'].includes(c.pull)
 const sides=sideCap&&c.raiseSets===6&&w>4?6:4
 const iso=(i,slot,count)=>{
  const [name,note]=accessorySlots[slot].choices[slotChoice(s,slot,i,w)]||accessorySlots[slot].choices[0]
  add(i,name,count,slot==='delts'?'12–20':slot==='biceps'&&i===0?'8–12':'10–15',note,'isolation',{slot})
 }
 for(const i of [0,1,2]){
  if(focus('biceps')&&c.pull!=='none'&&curl&&(i!==1||curl===6))iso(i,'biceps',curl===6?2:curl/2)
  if((dual&&wall?i!==0:i!==1)&&focus('triceps')&&c.push!=='none')iso(i,'triceps',triceps/2)
  if(i!==1&&focus('sideDelts')&&c.push!=='none')iso(i,'delts',sides/2)
  if((generalPair?i!==1:i===1)&&focus('rearDelts')&&c.pull!=='none')add(i,'Reverse fly',2,'12–20','Dumbbells or cable · Smooth arc','isolation',{slot:'rearDelts'})
 }
 for(const [i,d] of days.entries()){
  // Place practice before support without changing indices between weeks.
  if(i===1&&c.push==='general'&&c.pull==='general')d.list.sort((a,b)=>Number(b.n==='Pike push-up')-Number(a.n==='Pike push-up'))
  if(i===1)d.list.sort((a,b)=>Number(b.adaptiveRole==='practice'||!!b.main)-Number(a.adaptiveRole==='practice'||!!a.main))
  d.list=d.list.filter(x=>x.s)
  d.list.forEach((x,j)=>{
   if(x.adaptiveRole==='isolation'&&adaptiveSpecialization(c)&&!rangeRestWeek(s,w)&&!adaptiveRecovery(s,w)){
    x.s=adaptiveSetTarget(x.slot,i,w)
   }
   const track=i+'-'+j,id=w+'-'+track
   if(x.main){x.track=track;x.id=id}
   else x.auxId=id
  })
  d.title=d.list[0]?.n||'Rest'
  d.tips=['Finish with clean reps in reserve. Rest fully before the priority movement.']
  d.time=sessionMinutes(d.list)
 }
 return classicDays?appendClassicSlots(s,w,classicDays,days):days
}

function appendClassicSlots(s,w,days,slots){
 // Three days use the original layout. On two full-body days or four
 // alternating days, each direction has two visits. Split the middle
 // work between them, preserving weekly sets and one log per exercise.
 const split=days.length!==3,extra=days.map(()=>[])
 for(const [i,d] of slots.entries())for(const x of d.list){
  let day=i
  if(split){
   const pull=recoveryGroup(x.n)==='pull'
   const later=i===2||i===1&&x.n==='Pike push-up'
   day=days.length===2?Number(later):Number(pull)+2*Number(later)
   if(x.slot==='biceps'&&slots[1].list.some(z=>z.slot==='biceps')){
    if(i===1)continue
    x.s++
   }
   if(x.adaptiveRole==='isolation'&&accessorySlots[x.slot]){
    const options=accessorySlots[x.slot].choices
    const [n,note]=options[slotChoice(s,x.slot,day,w)]||options[0]
    x.n=n;x.note=note
   }
  }
  extra[day].push(x)
 }
 for(const [i,d] of days.entries()){
  const ordered=extra[i].sort((a,b)=>Number(a.adaptiveRole==='isolation')-Number(b.adaptiveRole==='isolation'))
  if(!d.list.length&&ordered.length)d.title=ordered[0].n
  for(const x of ordered){
   x.auxId=w+'-'+i+'-'+d.list.length
   d.list.push(x)
  }
  d.time=sessionMinutes(d.list)
 }
 return days
}

// Keep a weekly role separate from the benchmark (for example Friday's
// standard-height doubles must never move Monday's working depth).
function adaptiveSlotMatches(x,snap){
 return !!snap&&snap.n===x.n&&snap.testKey===x.testKey&&snap.adaptiveRole===x.adaptiveRole
}
function adaptiveLightVisit(snap){
 return snap.modification==='deload'||snap.modification==='recovery'
}
function adaptiveHistory(s,w,x,t){
 // Work sets the prescription. Feedback also includes safety reports on
 // lighter visits. Never let their temporary targets replace working ones.
 const work=[],feedback=[]
 let afterLight=false
 const suffix='-'+(x.id||x.auxId).split('-').slice(1).join('-')
 for(let week=1;week<w;week++){
  if(rangeRestWeek(s,week))continue
  const id=week+suffix,a=s.logs?.[id],snap=a?.snapshot
  if(!adaptiveSlotMatches(x,snap))continue
  afterLight=adaptiveLightVisit(snap)
  if(afterLight&&a.form!=='no'&&!a.stopReason&&!(+a.discomfort>0)&&a.joints!=='worse'&&!highSymptoms(a))continue
  const v=verdict(a,s,id)
  const issue=t?evidenceIssue(s,t,a,week):measuredSetsIssue(a,s.evidenceVersion===2)
  const earlierHard=(snap.finalRir||snap.classic2)&&snap.s>1&&(parseInt(a.firstRir)<snap.rir||
   a.sets?.slice(0,-1).some(r=>specified(r.rir)&&parseInt(r.rir)<snap.rir))
  const good=!earlierHard&&v==='Progress'&&!issue&&!a.easy&&!a.resumed&&!snap.modified&&!snap.modification&&!a.shortRest&&
    (s.evidenceVersion!==2||recoveryConfirmed(a))&&(!specified(a.lastRir)||!!snap.finalRir||!(+snap.rir>+a.lastRir))
  const row={w:week,a,good,v,issue}
  feedback.push(row)
  if(!afterLight)work.push(row)
 }
 return {work,feedback,afterLight}
}
function adaptivePair(history,ceiling){
 const [a,b]=history.slice(-2)
 return !!(a?.good&&b?.good&&a.w<b.w&&trainingDayNumber(a.a)!=null&&trainingDayNumber(b.a)-trainingDayNumber(a.a)>=7&&
  [a,b].every(row=>ceiling(row.a.snapshot,row.a))&&sameWorkSetup(a.a,b.a))
}
function adaptiveReps(x,values){
 x.s=values.length;x.r=values[0]
 if(values.some(v=>v!==x.r))x.repsBySet=values
 else delete x.repsBySet
}
function adaptiveLadder(x,low,progress){
 const amount=Math.max(0,Math.min(3,progress))
 adaptiveReps(x,[0,1,2].map(j=>low+Number(j<amount)))
}
function adaptiveUnits(x){
 return Array.from({length:x.s},(_,j)=>targetAt(x,j)).reduce((a,b)=>a+b,0)
}
// Replay each slot independently. The last proven working load, the next
// retry and the temporary recovery load have different jobs. Never promote
// a light visit to the working history, even when reading an older plan.
function adaptiveWeightedReturn(s,t,history,step){
 if(!history.some(row=>row.v==='Reduce'||row.a.snapshot.modification==='reduced'))return
 const down=kg=>+Math.max(0,kg-step).toFixed(2)
 let miss,proven
 for(const row of history){
  const {a,v}=row,z=a.snapshot,kg=plannedLoad(z)
  if(v==='Pause'||a.resumed||z.returning||z.reentry){
   miss=proven=undefined
   continue
  }
  if(miss&&testSetupDifference({setupValues:miss.a.snapshot.reference},{setupValues:z.reference},false,z.n))miss=undefined
  const technique=a.stopReason==='Failed'||a.form==='no'
  if(z.modification==='reduced'){
   // A review can also prescribe a light visit for the other weekly slot.
   miss??={a,kg:proven??kg}
   const check={...a,easy:false,snapshot:{...z,modification:null,light:false}}
   // A two-rep shortfall on 2×2 can be recorded as zero. Classic's
   // positive-rep check excludes that row. Keep an explicit Failed stop
   // on the separate safety path.
   const zero=repOnly(a)&&!a.stopReason&&a.sets?.length===z.s&&
    a.sets.some(r=>r.reps===0&&+r.value===kg)
   const short=(zero||weightedMiss(check)==='regular')&&!easierSetIssue(check)
   if(technique&&!miss.rebuild){
    miss.kg=down(miss.kg)
    miss.rebuild=true
   }
   miss.reduced=short?down(kg):v==='Reduce'?0:kg
   if(short&&kg>0)miss.rebuildKg=miss.reduced
   const gap=assessmentSignals(a).gap,day=trainingDayNumber(a)
   const later=day!=null&&(a===miss.a||trainingDayNumber(miss.a)!=null&&day>trainingDayNumber(miss.a))
   miss.ready=later&&v==='Progress'&&!(gap<0)&&!evidenceIssue(s,t,check,row.w)
   // The tracker marks every symptom report as Pain, including reports
   // after both sets. Verify completion before evaluating that case.
   const pain=+(a.discomfort||0)
   const mild=pain===1&&a.location&&(!a.stopReason||a.stopReason==='Pain')
   const close=pain===0&&!a.stopReason&&gap===-1
   const stable=later&&(mild||close)&&z.s===2&&z.r===2&&z.rir===4&&
    a.complete==='yes'&&a.sets?.length===2&&a.sets.every((r,i)=>
     r.number===i+1&&+r.reps>=2&&+r.value===kg&&(!specified(r.rir)||parseInt(r.rir)>=3))&&
    (!specified(a.firstRir)||parseInt(a.firstRir)>=3)&&!(gap < -1)&&
    recoveryConfirmed(a)&&+(a.morning.discomfort||0)<=pain&&(!a.during||+a.during.discomfort===pain)&&
    !evidenceIssue(s,t,{...check,stopReason:null},row.w,false)
   const prior=miss.stable
   if(stable&&prior&&day>trainingDayNumber(prior)&&plannedLoad(prior.snapshot)===kg&&
      +(prior.discomfort||0)===pain&&prior.location===a.location&&prior.side===a.side&&sameWorkSetup(prior,a)){
    if(!miss.rebuild)miss.kg=down(miss.kg)
    miss.rebuild=miss.ready=true
   }
   miss.stable=stable?a:null
   // After failing even the easier work, prove a full dose at the newly
   // manageable weight before resuming the ordinary ladder.
   if(miss.ready&&miss.rebuildKg!=null){
    if(kg===miss.rebuildKg){
     miss.kg=kg
     miss.rebuild=true
    }else{
     // A safety visit at bodyweight cannot substitute for the step down.
     miss.ready=false
     miss.reduced=miss.rebuildKg
    }
   }
   continue
  }
  if(a.easy||z.modification)continue
  const plain=(v==='Repeat'||v==='Reduce')&&weightedMiss(a)==='regular'&&a.joints==='ok'&&
    !a.importPending&&!a.limitReview&&!a.setupChanged&&!a.supportUsed&&!a.split
  if(miss?.ready&&!miss.rebuild&&kg===miss.kg&&plain){
   miss.kg=down(kg)
   miss.rebuild=true
  }else if(v==='Reduce'){
   // A failed trial cannot establish a higher baseline. A plain rep miss
   // at the planned load gets one retry there, as in Classic.
   const target=plain&&!z.calibration?.trial?kg:Math.min(proven??kg,kg)
   miss={a,kg:technique?down(target):target,rebuild:technique}
  }else if(miss&&kg<miss.kg&&miss.reduced!=null){
   // Older versions sometimes prescribed the temporary weight for the
   // next ordinary session too. Require a clean visit before restoring it.
   miss.ready=row.good
   miss.reduced=kg
  }else{
   if(row.good)proven=z.classic2&&classic2Pending(z)?z.progression.base:kg
   miss=undefined
  }
 }
 return miss
}
// The app already treats 21 days as a training interruption. Measure from
// dated work to the retest, and from rollover to opening the new slot.
// Replaying a historical cycle today must still use its training dates.
function adaptiveBreak(from,to){
 const start=trainingDayNumber({workoutDate:from}),end=trainingDayNumber({workoutDate:to})
 return start!=null&&end!=null&&end-start>=21
}
function adaptiveCarryCurrent(s,w,date,carry=s.adaptiveCarry){
 const today=typeof localDate==='function'&&localDate()
 if(adaptiveBreak(carry?.started,today))return false
 for(let n=1;n<=w;n++)if(adaptiveBreak(date,s.weighDates?.[n]))return false
 return true
}
// A weak closing test can cut both weighted days for the opening block.
// Only the next fresh, recovered check can undo that cut. Four weeks of
// uninterrupted training are not a four-week absence.
function adaptiveRetestRecovered(s,t,carry,history){
 const fresh=s.tests?.[5]?.[t.key],old=carry.benchmark
 if(!old||s.reviews?.[5]?.[t.key]?.action!=='Advance'||!adaptiveClosingDate(fresh)||
    retestIssue(t,prescribedTest(s,4,t),fresh,s,4)||!history.at(-1)?.good)return false
 const dates=[carry.date,...history.map(r=>r.a.workoutDate),fresh.date]
 if(dates.some((day,i)=>!day||i&&(day<=dates[i-1]||adaptiveBreak(dates[i-1],day)))||
    adaptiveBreak(fresh.date,s.weighDates?.[5]))return false
 // Use the ordinary review tolerance, without mistaking a cut for lost
 // reps. Added weight is capped separately at the proven working load.
 const reference={...old,bw:Math.min(old.bw,fresh.bw||bodyAt(s,5))}
 const delta=compareTest(reference,isWeightedPull({n:t.name})?pullForPlan(fresh):fresh,s.c)
 return delta!=null&&delta>=0
}
function adaptiveWeighted(s,w,t,base,x,visits,preview,blocked,changed=false){
 const {work:history,feedback}=visits
 const volume=x.adaptiveRole==='volume'
 const step=+s.c.increment||2.5,bw=bodyAt(s,w),pull=isWeightedPull(x)
 const rounded=kg=>+Math.max(0,Math.round(kg/step)*step).toFixed(2)
 const anchor=pull?pullForPlan(base):base
 const total=((+anchor.bw||bw)+(+anchor.kg||0))*(1+anchor.max/30)
 const allowed=v=>pull?pullAllowed(s,w,v):dipAllowed(s,w,v)
 const carry=s.adaptiveCarry?.weighted?.[x.track]
 const last=history.at(-1),snap=x.classic2?classic2Previous(history):last?.a.snapshot,report=feedback.at(-1)
 // Convert the scaled total back to added weight at today's bodyweight.
 // A cut must neither count twice nor earn an increase on its own.
 let kg=snap?plannedLoad(snap):rounded(Math.min(+base.kg,total*(volume?.76:.84)-bw))
 let returning=false
 // Each slot keeps the week 4 return until its first working visit.
 const restore=blockStart(w)===5&&last?.w<5&&carry?.n===x.n&&carry.scale<1&&
  adaptiveRetestRecovered(s,t,carry,history)
 if(carry?.n===x.n&&Number.isFinite(carry.kg)&&carry.kg>=0&&carry.kg<=200&&(restore||!snap)){
  const prior=+(carry.bw??base.bw??bw),scale=restore?1:carry.scale??1
  const adjusted=Math.min(carry.kg,rounded((prior+carry.kg)*scale-bw))
  if(prior>0&&scale>0&&scale<=1&&allowed(adjusted)){
   if(restore&&adjusted!==kg)x.restoredLoad=true
   // After a break use the easier of the test-based start and the last
   // proven dose. Expiry alone cannot earn a heavier volume day.
   const current=restore||adaptiveCarryCurrent(s,w,carry.date??base.date)
   kg=current?adjusted:Math.min(kg,adjusted)
   returning=w===1&&!current
  }
 }
 const clean=!!last?.good&&!blocked&&!x.restoredLoad
 const paired=pull&&(s.c.push==='wall'&&s.c.p===2||s.c.push==='dip'&&s.c.p===3||s.c.push==='ninety'&&s.c.p===1)
 const scheduled=[1,2,3,5,6,7,9,10,11,12,13,14].filter(n=>n<w&&!(paired&&!volume&&n===7)).length
 const ceiling=volume?8:4
 const earned=clean&&adaptivePair(history,z=>z.s===3&&z.r===ceiling&&!z.repsBySet&&plannedLoad(z)===kg)
 const trial=!s.c.classic2&&earned&&allowed(kg+step)&&kg+step<=200
 if(trial)kg=+(kg+step).toFixed(2)
 if(volume){
  x.s=3;x.r=trial?6:Math.min(8,Math.max(6,(+snap?.r||6)+Number(clean)))
  if(preview&&!last){
   let reps=scheduled
   while(reps>=4&&allowed(kg+step)&&kg+step<=200){kg+=step;reps-=4}
   x.r=Math.min(8,6+reps)
  }
 }else{
  const prev=snap?adaptiveUnits(snap)-9:0
  adaptiveLadder(x,3,preview&&!last?scheduled%5:trial?0:prev+Number(clean))
  if(preview&&!last)for(let k=0;k<Math.floor(scheduled/5)&&allowed(kg+step)&&kg+step<=200;k++)kg+=step
 }
 x.basis=trial?'Two recovered top sessions · Try one load step':(volume?'Build lighter sets to 3×8':'Build to 3×4')+' twice with two clean reps left'
 if(x.restoredLoad){
  delete x.repsBySet
  x.s=3;x.r=volume?6:3
  x.basis='Week 4 confirmed the previous benchmark. Resume the last proven load.'
 }
 if(earned&&!trial)x.basis='Repeat within the verified equipment limit'
 if(pull)x.grip=safeGrip(base.grip)
 else x.dipSetup=s.c.dipSetup
 const retry=w!==15&&!adaptiveRecovery(s,w)&&s.readiness?.[w+'-'+x.track.split('-')[0]]!=='light'&&
   adaptiveWeightedReturn(s,t,feedback,step)
 if(retry?.reduced!=null){
  x.weightedRecovery=true
  kg=retry.ready?retry.kg:retry.reduced
  delete x.repsBySet
  if(retry.ready){
   x.s=3;x.r=volume?6:3
   if(retry.rebuild)x.weightedRebuild=true
   x.basis=retry.rebuildKg!=null?'Recovery complete · Rebuild full sets at the manageable load':
    retry.rebuild?'Rebuild one step below the working load':'Recovery complete · Return to the working load'
  }else{
   x.s=2;x.r=2;x.rir=4;x.light=true;x.modification='reduced'
   x.basis=retry.rebuildKg===kg?'Rebuild gradually · Leave four reps in reserve':
    'Repeat the reduced dose until effort and recovery are confirmed'
  }
 }else if(report?.v==='Reduce'){
  const reduced=reducedLoad(s,report.a,report.w,w,{note:'+'+kg+' kg'})
  kg=reduced||0
 }
 x.loadKg=+kg.toFixed(2)
 x.note='+'+x.loadKg+' kg · '+(pull?x.grip:x.dipSetup||'Check dip equipment')
 if(x.classic2)classic2Weighted(s,w,t,base,x,history,earned&&!changed&&!retry&&!report?.a.calibration,blocked||!!retry)
 else if(pull)x.model={...modelSpec(s,t,base),kind:'pull',next:x.loadKg,bw}
 if(!x.loadKg)x.note=x.note.replace(/^\+0 kg/,'Bodyweight')
 if(returning){
  x.s=2;x.rir=3
  x.basis='First week after three weeks away · Two sets with three reps in reserve.'
 }
}
// Failed trials revert immediately. At an established height, two actual
// misses on separate visits retire that height until it is earned again.
function adaptiveWallBackoff(history,reference){
 let previous,backoff
 for(const {a,v,good} of history){
  const z=a.snapshot
  if(z.model?.kind!=='depth')continue
  if(good){previous=backoff=undefined;continue}
  // Completing an easier visit cannot prove the full dose at this height.
  if(z.modification==='reduced'&&v==='Progress')continue
  const missed=v==='Reduce'||v==='Repeat'&&missedWork(a)==='Repeat'
  const height=-z.model.next,day=trainingDayNumber(a)
  if(!missed||day==null){previous=undefined;continue}
  if(previous?.height===height&&previous.day<day&&height<reference){
   backoff=Math.min(reference,height+1)
  }
  previous={height,day}
 }
 return backoff
}
function adaptiveWall(s,w,t,base,x,history,preview,blocked){
 const last=history.at(-1),snap=last?.a.snapshot,practice=x.adaptiveRole==='practice'
 let depth=base.depth??s.c.block
 if(!practice){
  const carry=s.adaptiveCarry?.wall
  if(!snap&&carry?.reference===depth&&Number.isFinite(carry.depth)&&carry.depth<=depth&&adaptiveCarryCurrent(s,w,carry.date??base.date))depth=carry.depth
  if(snap?.model?.kind==='depth')depth=-snap.model.next
  // A missed trial has no claim on the next working height. A return to
  // triples here still needs two new successful exposures before retrying.
  const prior=history.at(-2)?.a.snapshot
  const revert=last&&!last.good&&snap.model?.kind==='depth'&&prior?.model?.next<snap.model.next
  if(revert)depth=-prior.model.next
  const backoff=adaptiveWallBackoff(history,base.depth??s.c.block)
  if(backoff!=null){
   depth=backoff
   x.wallBackoff=true
  }
  const next=wallNext(s,t,{...base,depth})
  const earned=!blocked&&adaptivePair(history,z=>z.model?.next===-depth&&z.s===3&&z.r===3&&!z.repsBySet)
  let progress=backoff!=null?0:revert?adaptiveUnits(prior)-6:snap?adaptiveUnits(snap)-6+Number(last.good&&!blocked):0
  if(earned&&next!=null){depth=next;progress=0}
  if(preview&&!last){
   const count=[1,2,3,5,6,7,9,10,11,12,13,14].filter(n=>n<w).length
   for(let k=0;k<Math.floor(count/5);k++)depth=wallNext(s,t,{...base,depth})??depth
   progress=count%5
  }
  if(base.max<5&&!snap)progress=0
  if(base.max<4&&(!snap||snap.r===1&&!adaptivePair(history,z=>z.r===1)))x.r=1
  else adaptiveLadder(x,2,progress)
  x.basis=earned&&next!=null?'Try a controlled double 1 cm deeper. Return to the last good depth if control drops.':'Earn 3×3 on two recovered Mondays with two clean reps left.'
 }else{
  x.r=base.max>=5?2:1
  x.basis='Compare the first double at the reference height. Stop if unusually hard.'
  x.rir=3
 }
 x.handHeight=depth<0?s.c.handHeight:0
 x.note=wallGuide(s,depth)
 x.model={...modelSpec(s,t,{...base,depth}),kind:'depth',next:-depth,partial:depth>=0,bw:bodyAt(s,w)}
}
function adaptiveStationPull(n){
 return ['Strict pull-up','Two-arm pull-up','Strict chin-up'].includes(n)
}
function adaptiveBoxState(s,z){
 const depth=+(z?.boxDepth??z?.reference?.boxDepth??s.c.shallow)
 return {boxDepth:depth,boxSetup:z?.boxSetup||'',loadKg:+z?.loadKg||0,boxStep:+z?.boxStep||0}
}
function adaptiveBoxMatch(s,z){
 return z&&+z.boxDepth===+s.c.shallow&&z.boxSetup===(s.boxSetup||'')
}
function adaptiveBoxEarned(history,x,current){
 return adaptivePair(history,(z,a)=>z.s===x.s&&a.sets?.length===z.s&&
  a.sets.every(r=>+r.reps>=8&&+r.setup?.boxDepth===current.boxDepth)&&
  (z.boxSetup||'')===current.boxSetup&&+z.reference?.boxDepth===current.boxDepth&&
  (+z.boxStep||0)===current.boxStep&&(+z.loadKg||0)===current.loadKg&&+a.actualLoad===current.loadKg)
}
function adaptiveBox(s,w,x,history,blocked,preview){
 const last=history.at(-1),snap=last?.a.snapshot
 const carry=s.adaptiveCarry?.box
 const prior=history.at(-2)?.a.snapshot||carry
 let current=adaptiveBoxState(s,snap||carry)
 const changed=!adaptiveBoxMatch(s,current)||current.loadKg<0||!Number.isInteger(current.boxStep)||current.boxStep<0||current.boxStep>3
 if(changed)current={boxDepth:+s.c.shallow,boxSetup:s.boxSetup||'',loadKg:0,boxStep:0}
 const previous=adaptiveBoxState(s,prior)
 const revert=!changed&&last&&!last.good&&prior&&adaptiveBoxMatch(s,previous)&&
  (current.loadKg>previous.loadKg||current.boxStep>previous.boxStep)
 if(revert)current=previous
 if(!vestAllowed(s,current.loadKg)){
  holdExercise(x,'Check the active vest limit in Goal settings.')
  return
 }
 const earned=!changed&&!blocked&&(!snap&&carry?.earned||adaptiveBoxEarned(history,x,current))
 let trial=false
 if(earned){
  const t={name:x.n,setup:current.boxDepth+' cm deficit'}
  const {increase}=vestStepFor(t,0,current.loadKg,8+x.rir,+s.c.kgPerRep||2.5,+s.c.vestStep||2.5,+s.c.vestLimit||0,true)
  if(increase&&!s.c.fixedVest&&vestAllowed(s,current.loadKg+increase)){
   current.loadKg=+(current.loadKg+increase).toFixed(2);trial=true
  }else if(current.boxStep<3){
   // Without a verified heavier vest, keep the same measured deficit and
   // use a short active pause. Do not infer extra clearance from a default.
   current.boxStep++;trial=true
  }
 }
 const increase=last?.good&&!blocked&&![5,6,7,12,13].includes(w)
 const projected=preview&&!last?[2,3,9,10,11,14].filter(n=>n<=w).length:0
 // A three-set slot may first reach 3×8 in week 14. Keep its reps as
 // well as its difficulty so the next cycle can actually pass that ceiling.
 const opening=carry?.sets===x.s&&Number.isInteger(carry.units)?carry.units:x.s*6
 const work=trial||changed?x.s*6:revert?prior===carry?opening:adaptiveUnits(prior):
  snap?adaptiveUnits(snap)+Number(increase):opening+projected
 const total=Math.min(x.s*8,Math.max(x.s*6,work))
 adaptiveReps(x,Array.from({length:x.s},(_,i)=>Math.floor(total/x.s)+Number(i<total%x.s)))
 Object.assign(x,current)
 x.note=boxNote({setup:x.boxDepth+' cm deficit'},x.loadKg)+' · Repeat foot marks'+
  (x.boxStep?' · '+x.boxStep+' s active pause above target, no head contact':'')
 x.reference=referenceSetup(s,{name:x.n,setup:x.boxDepth+' cm deficit'},x,w,{})
 x.basis=(trial?'Two recovered visits at the top. Return to six reps at the new difficulty. ':
  revert?'Return to the last controlled difficulty. ':'')+'Keep 2–3 clean reps in reserve. Stop before losing position.'
}
// When the closing review has no retest date, also check for a delayed
// review. Backfilled sessions can have a much earlier training date than
// the day they were logged. Do not treat entering history as time away.
function adaptiveLateReview(s){
 if(typeof localDate!=='function')return false
 let latest=''
 for(const a of Object.values(s.logs||{})){
  if(!a.actual?.trim())continue
  for(const date of [a.workoutDate,a.loggedAt?.slice(0,10)])if(date>latest)latest=date
 }
 return adaptiveBreak(latest,localDate())
}
function adaptiveClosingDate(fresh){
 if(fresh&&!fresh.carried&&!fresh.skip&&fresh.confirmed!==false)return fresh.date
}
// A rejected test cannot replace the benchmark. A comparable decline can
// still limit the next dose. Unrelated or missing evidence earns no change.
function adaptiveClosingChange(s,t,fresh,provenBw){
 const unchanged=()=>adaptiveLateReview(s)?null:{lower:false,scale:1}
 if(fresh?.skip)return null
 if(!adaptiveClosingDate(fresh))return unchanged()
 const latest=prescribedTest(s,16,t)
 const plan=a=>isWeightedPull({n:t.name})?pullForPlan(a):a
 const result=plan(fresh)
 let lower=false,scale=1,benchmark
 for(const test of [latest,prescribedTest(s,1,t)]){
  if(!test||test.skip)continue
  // Heavy and volume work may have been proven at different bodyweights.
  const base=plan(provenBw&&t.weighted?{...test,bw:provenBw}:test)
  const delta=compareTest(base,result,s.c)
  if(delta==null)return unchanged()
  if(delta<0){
   // The review shouldn't announce a rebuild for bodyweight loss alone.
   if(!t.weighted||result.max<base.max||result.kg<base.kg)lower=true
   if(t.weighted){
    const ratio=estimated(result,s.c.kg)/estimated(base,s.c.kg)
    if(ratio<scale){scale=ratio;benchmark=base}
   }
  }
 }
 return {lower,scale,benchmark}
}
// A missed set or taper still records training. Detect time away from
// dated visits, independently of the last successful working prescription.
// Keeping the existing test must not date the last visit back to week 8.
function adaptiveCarryDate(s,t,proven,fresh,end){
 const first=proven.a.workoutDate,date=adaptiveClosingDate(fresh)
 if(!first||date&&date<=first)return
 const dates=historyFor(s,t,proven.w,17).filter(({a})=>a.actual?.trim()&&trainingDayNumber(a)!=null)
  .map(({a})=>a.workoutDate).filter(d=>d>=first)
 if(date)dates.push(date)
 dates.sort()
 if(dates.some((day,i)=>i&&adaptiveBreak(dates[i-1],day))||adaptiveBreak(dates.at(-1),end))return
 return dates.at(-1)
}
function carryIsolation(carry,x,proven,s){
 const load=+proven.a.actualLoad,key=x.auxId.split('-').slice(1).join('-')
 if(!(load>0&&load<=300))return
 const slot=carry.isolation[key]={n:x.n,kg:load}
 if(s){
  // Taper visits count as attendance but cannot set the working weight.
  slot.date=proven.a.workoutDate
  for(let week=proven.w+1;week<=16;week++){
   const a=s.logs[week+'-'+key]
   if(adaptiveSlotMatches(x,a?.snapshot)&&a.actual?.trim()&&a.workoutDate>slot.date)slot.date=a.workoutDate
  }
 }
}
function classicAccessoryCarry(s){
 const carry={isolation:{}}
 for(const d of bundle(s,15))for(const x of d.list){
  if(x.adaptiveRole!=='isolation')continue
  const proven=adaptiveHistory(s,17,x).work.findLast(r=>r.good)
  if(proven)carryIsolation(carry,x,proven)
 }
 return carry
}
function adaptiveCycleCarry(s,tests,days=adaptiveBundle(s,14)){
 const items=movements(s,16),carry={weighted:{},isolation:{}}
 if(typeof localDate==='function')carry.started=localDate()
 const end=[...Object.values(s.logs).map(a=>a.workoutDate),...Object.values(s.weighDates||{}),
  ...Object.values(tests).map(a=>a.date)].filter(Boolean).sort().at(-1)
 for(const d of days)for(const x of d.list){
  const t=x.key&&items.find(t=>t.key===x.key)
  const {work:history,feedback}=adaptiveHistory(s,17,x,t)
  const proven=history.findLast(r=>r.good)
  const snap=proven?.a.snapshot
  if(!snap)continue
  const wall=x.adaptiveRole==='primary'&&x.n==='Wall HSPU partials'
  if(x.classic2&&x.adaptiveRole==='practice')continue
  if(x.classic2&&t&&!wall&&!t.weighted){
   classic2CarrySlot(s,carry,x,t,proven,tests[t.key],end)
  }else if(wall||t?.weighted){
   const bw=t.weighted?(snap.reference?.bw??bodyAt(s,proven.w)):undefined
   const fresh=tests[t.key],change=adaptiveClosingChange(s,t,fresh,bw)
   const date=adaptiveCarryDate(s,t,proven,fresh,end)
   if(!change||!date)continue
   if(wall){
    const reference=prescribedTest(s,16,t)?.depth??s.c.block
    if(snap.model?.kind!=='depth'||!Number.isFinite(snap.model.next))continue
    // A weak retest and repeated misses can describe the same setback.
    // Take the easier of the two targets without applying the cut twice.
    const previous=x.classic2&&classic2Pending(snap)?-snap.progression.base:-snap.model.next
    const depth=Math.max(previous+Number(change.lower),adaptiveWallBackoff(history,reference)??previous)
    carry.wall={reference,depth:Math.min(reference,depth),date}
    if(x.classic2&&depth===previous&&!change.lower)classic2CarrySlot(s,carry,x,t,proven,fresh,end)
   }else{
    const step=+s.c.increment||2.5,retry=adaptiveWeightedReturn(s,t,feedback,step)
    // An unearned trial cannot replace the last completed load. Preserve
    // a one-step rebuild, but never transfer the temporary 2×2 weight.
    const loss=retry?.rebuild||retry?.rebuildKg!=null?step:0
    const partial=x.classic2&&classic2Pending(snap)
    const kg=+Math.max(0,(partial?snap.progression.base:plannedLoad(snap))-loss).toFixed(2)
    if(partial&&!loss&&!change.lower)classic2CarrySlot(s,carry,x,t,proven,fresh,end)
    if(Number.isFinite(kg)&&kg<=200){
     const slot=carry.weighted[x.track]={n:x.n,kg,bw,scale:change.scale,date}
     if(change.lower&&change.benchmark)slot.benchmark=change.benchmark
    }
   }
  }else if(x.adaptiveRole==='box'){
   const box=adaptiveBoxState(s,snap)
   if(adaptiveBoxMatch(s,box))carry.box={...box,sets:snap.s,units:adaptiveUnits(snap),earned:adaptiveBoxEarned(history,x,box)}
  }else if(x.adaptiveRole==='isolation'){
   carryIsolation(carry,x,proven,s)
  }
 }
 return carry
}
function adaptiveRange(s,w,x,visits,blocked,preview){
 const {work:history,afterLight}=visits
 const last=history.at(-1),a=last?.a,snap=a?.snapshot
 if(x.adaptiveRole==='box')return adaptiveBox(s,w,x,history,blocked,preview)
 const [min,max]=String(x.r).split('–').map(parseFloat)
 if(!max||String(x.r).endsWith('s'))return
 x.range=x.r
 const actual=row=>String(row?.actual||'').trim().split(/[, ]+/).map(Number)
 const prior=history.findLast(row=>recordedAccessoryLoad(row.a)&&!row.a.split&&!row.a.limitReview&&
  !row.a.setupChanged&&!row.a.sets?.some(r=>+r.value!==+row.a.actualLoad))
 const cycle=x.classic2&&s.classic2Carry||s.adaptiveCarry
 const carry=cycle?.isolation?.[x.auxId.split('-').slice(1).join('-')]
 const kg=prior?+prior.a.actualLoad:carry?.n===x.n&&carry.kg>0&&carry.kg<=300&&
  adaptiveCarryCurrent(s,w,carry.date??cycle.started,cycle)?+carry.kg:0
 const spare=a=>!!a?.snapshot.finalRir||!specified(a?.lastRir)||parseInt(a.lastRir)>=+x.rir
 const isolation=x.adaptiveRole==='isolation'
 const top=adaptivePair(history,(z,r)=>(isolation?z.s>0:z.s===x.s)&&+r.actualLoad===kg&&spare(r)&&actual(r).length===z.s&&actual(r).every(n=>n>=max))
 const increase=top&&!blocked&&!x.holdLoad
 const step=Math.max(.25,Math.min(10,+a?.loadStep||1))
 let load=kg
 if(increase&&kg>0&&kg+step<=300)load=+(kg+step).toFixed(2)
 if(adaptiveStationPull(x.n)&&load>0&&!pullAllowed(s,w,load)){
  if(kg>0&&!pullAllowed(s,w,kg)){
   holdExercise(x,'Check the combined pulling station limit in Goal settings.')
   return
  }
  load=kg
 }
 if(!increase&&last?.good&&!blocked&&snap.s===x.s){
  const next=Math.min(max,Math.max(min,Math.min(...actual(a))+Number(spare(a))))
  if(isolation)x.repAim=next
  else x.r=next===max?max:next+'–'+max
 }else if(!isolation&&!increase&&snap&&(!last.good||afterLight))x.r=snap.r
 else if(isolation&&afterLight&&last?.good&&snap.repAim&&snap.s===x.s)x.repAim=snap.repAim
 x.basis=increase?(load>kg?'Two clean top sessions · Increase one step':'Two clean top sessions · Try a slightly harder variation with reserve'):'Build to '+max+' reps across all sets twice with reserve.'
 x.previousKg=kg
 if(load>0){
  x.loadKg=load;x.note+=' · +'+load+' kg'
 }else if(implementLoad(x))x.note+=' · Set weight'
}
function adaptiveDose(s,w,x,t,base,visits,preview,blocked){
 const {work:history,afterLight}=visits
 if(!t)return adaptiveRange(s,w,x,visits,blocked,preview)
 const kind=movementKind(x.n)
 if(x.n==='Wall HSPU partials')return adaptiveWall(s,w,t,base,x,history,preview,blocked)
 if(t.weighted)return adaptiveWeighted(s,w,t,base,x,visits,preview,blocked)
 if(x.adaptiveSkill){
  if(x.adaptiveRole==='practice'&&kind==='balance'){
   x.s=1;x.skillAttempts=5;x.note='Five rested attempts · Log every entry and exit';x.rir='–'
  }else adaptiveSkill(s,w,t,base,x,history,blocked,afterLight)
  return
 }
 const last=history.at(-1)
 if(x.adaptiveRole==='practice'){x.r=Math.min(x.r,Math.max(1,base.max-3));return}
 const pike=x.n==='Pike push-up',volume=x.adaptiveRole==='volume'
 const low=Math.max(1,Math.min(pike?5:volume?6:3,base.max-2))
 const max=pike||volume?8:x.n==='Freestanding HSPU'?2:5
 x.r=Math.min(max,Math.max(low,parseInt(last?.a.snapshot.r)||low)+Number(!!last?.good&&!blocked))
 if(adaptivePair(history,z=>z.r===max))x.basis=pike?'Try raising the feet slightly. Record the new setup separately.':'Consolidate, then test the next level in a new baseline.'
 else x.basis='Build repeatable clean reps with two left in reserve.'
}
// Skill checks use the measured result of the attempt. A long best hold,
// a strong side or an eccentric alone cannot certify the prescribed work.
function adaptiveSkillType(n){
 const k=movementKind(n)
 if(k==='planche'&&/push-up|bent-arm/i.test(n))return ''
 return ['lever','planche','balance','unilateral','transition'].includes(k)?k:''
}
function adaptiveSkillResultIssue(n,z={},count,attempts){
 const k=adaptiveSkillType(n)
 if(!k)return ''
 const missing=measuredIssue(n,z)
 if(missing)return missing
 if(k==='balance'){
  if(+z.attempts!==attempts)return 'Record all '+attempts+' attempts together, including misses.'
  if(+z.exits<+z.entries)return 'Confirm a controlled exit after each stable entry.'
  const need=Math.max(1,attempts-1)
  if(+z.entries<need)return 'Aim for '+need+' stable entries in '+attempts+' attempts with controlled exits.'
  if(!/heel pulls/i.test(n)&&(+z.best!==+count||+z.best<3))return 'Count stable entries of at least three seconds and record the best clean time.'
 }else if(k==='unilateral'||k==='transition'){
  const assisted=/^Assisted /i.test(n)
  if(assisted!==(z.assistance!=='None'))return 'Match the tested assistance or record a new baseline.'
  if(k==='unilateral'){
   if(z.range!=='Full'||+count!==Math.min(+z.left,+z.right))return 'Count full reps on the weaker side.'
  }else if([z.lower,z.transition,z.press].some(v=>v!=='Clean'))return 'Count only clean lowering, transition and return to handstand.'
 }else if(z.line!=='Clean')return 'Stop the timer at the first loss of line.'
 return ''
}
function adaptiveSkillSetIssue(a){
 const x=a?.snapshot
 if(!x||!adaptiveSkillType(x.n))return ''
 if(!x.reference||!a.sets?.length)return 'Record the tested skill setup and the actual attempts.'
 if(a.setupChanged||a.speed==='New setup')return 'Use a separate baseline for a changed setup.'
 for(const r of a.sets){
  if(!r||r.lineBreak||r.interrupted&&!r.stableConfirmed)return 'Confirm clean time and technique.'
  const issue=adaptiveSkillResultIssue(x.n,r.setup,r.reps,x.skillAttempts||5)
  if(issue)return issue
  const support=x.setupsBySet?.[r.number-1]?.support
  if(support&&support!==r.setup?.support)return 'Match the assigned support.'
  if(!compatibleSetup(x.n,x.setupsBySet?classic2SetRef(x,r.number-1):x.reference,r.setup))return 'Match the tested position and assistance or record a new baseline.'
 }
 return ''
}
// Only Classic 2.0 assigns a harder leg shape inside a work set. Separate
// Adaptive trials and measured half-centimetre leans keep the 10 s check.
function adaptiveSkillSeconds(s,base){
 return s.c?.classic2&&base.setupValues?.legs!=='Lean'?12:10
}
// The opening baseline is not a retest. Ignore empty reviews, but leave
// a gap for rejected fresh tests so two passes cannot bridge a failure.
function adaptiveSkillChecks(s,t,w,base,fresh){
 const k=adaptiveSkillType(t.name),rows=[]
 for(const start of [5,9,13]){
  if(start>w)break
  const a=s.tests?.[start]?.[t.key],rule=s.reviews?.[start]?.[t.key]
  if(!a||a.carried||a.skip)continue
  rows.push(rule?.reviewHold||rule?.action!=='Advance'?null:a)
 }
 if(fresh&&!fresh.carried&&!fresh.skip)rows.push(fresh)
 const [a,b]=rows.slice(-2)
 return !!(a&&b&&a.date&&b.date&&a.date<b.date&&[a,b].every(v=>
  v.confirmed!==false&&!testEvidenceIssue(t,v)&&
  compatibleSetup(t.name,base.setupValues,v.setupValues)&&
  !adaptiveSkillResultIssue(t.name,v.setupValues,v.max,5)&&
  (k==='balance'||+v.max>=adaptiveSkillSeconds(s,base)))&&compatibleSetup(t.name,a.setupValues,b.setupValues))
}
function adaptiveSkill(s,w,t,base,x,history,blocked=false,afterLight=false){
 const k=adaptiveSkillType(x.n)
 if(!k)return
 const prev=history.at(-1),earlier=history.at(-2),last=prev?.a?.snapshot
 const clean=row=>row?.good&&row.a?.snapshot?.n===x.n&&!adaptiveSkillSetIssue(row.a)&&
  compatibleSetup(x.n,base.setupValues,row.a.sets[0].setup)
 // Repeat earned singles or attempts after light work without granting
 // a new trial or an extra set for that visit.
 const controlled=clean(prev),ok=!blocked&&controlled,keep=ok||afterLight&&controlled
 const pair=ok&&clean(earlier)&&earlier.w!==prev.w&&
  trainingDayNumber(earlier.a)!=null&&trainingDayNumber(prev.a)>trainingDayNumber(earlier.a)&&
  sameWorkSetup(earlier.a,prev.a)&&earlier.a.snapshot.s===last.s&&earlier.a.snapshot.r===last.r
 const reason=prev&&!ok?'Repeat the last controlled dose. Check technique, effort and recovery. ':''
 x.rir='–'
 if(k==='balance'){
  // One summary preserves the denominator. The best timed attempt counts
  // for duration only; the stable entries and exits decide progression.
  const count=keep&&(last.skillAttempts===6||pair&&last.skillAttempts===5&&earlier.a.snapshot.skillAttempts===5)?6:5
  const drill=/heel pulls/i.test(x.n)
  x.s=1;x.r=drill?1:'3s';x.skillAttempts=count
  x.note=count+' rested attempts · Log together, including misses. '+(drill?'Count controlled releases.':'Hold stable for 3 seconds.')+' Stop if exits are unsafe.'
  const next=adaptiveSkillChecks(s,t,w,base)&&ok
  x.basis=reason+(next?'Two checks at 4/5 or better. Try one small balance challenge with a safe exit. Record a new stage separately.':'Build to 4 of 5 stable entries with controlled exits on two checks.')
  return
 }
 if(k==='lever'||k==='planche'){
  const cap=Math.max(1,Math.min(w<7?7:8,Math.floor(+base.max*.8)))
  const start=Math.max(1,Math.min(5,Math.floor(+base.max/2)))
  const same=last?.n===x.n&&last.reference&&compatibleSetup(x.n,last.reference,base.setupValues)
  const seconds=same&&parseInt(last.r)||start
  const step=ok&&last.s===3&&(seconds<7||pair)?1:0
  const trial=!s.c?.classic2&&ok&&adaptiveSkillChecks(s,t,w,base)
  x.s=3;x.r=Math.min(cap,seconds+step)+'s'
  x.note=k==='lever'?'Match leg shape and support. Stop when hips drop or elbows bend.':'Match lean, toe contact and support. Stop at bent elbows or sinking shoulders.'
  x.basis=reason+(trial?'Two recovered 10 s checks. Optional separate trial with one harder shape or less support. Revert unless you can exceed 4 clean seconds. Record a new baseline for any change.':'Keep the tested shape. Earn two recovered '+adaptiveSkillSeconds(s,base)+' s checks before changing leverage.')
  return
 }
 const assisted=/^Assisted /i.test(x.n)
 const trial=assisted&&base.max>=3&&pair&&last.s===4&&+last.r===1
 x.s=keep&&!trial&&(last.s===4||pair&&last.s===3&&+last.r===1)?4:3
 x.r=1;x.rir=+base.max>=3?2:1
 x.note=k==='unilateral'?'Singles per side · Start on the weaker side. Match support, grip and full range.':'Match support. Count the complete lowering, transition and return to handstand.'
 if(+base.max===1){
  x.s=2;x.rir='–'
  x.basis='Only one clean single in the check. Stop before a grind. Use an easier stage or more assistance with a new baseline if needed.'
  return
 }
 const support=base.max>=3?'Earn four clean singles on two recovered days before reducing support.':
  'Test three clean singles and earn four singles on two recovered days before reducing support.'
 x.basis=reason+(trial?'Two clean days of four singles. Try one small reduction in help separately. Restore support if control slips. A changed setup needs a new baseline.':assisted?support:'Repeat crisp singles with reserve. Stop before a failed attempt.')
}
function adaptiveSkillReview(s,t,base,fresh){
 const k=adaptiveSkillType(t.name)
 if(!k||!base||base.skip||!fresh||fresh.skip)return null
 const fail=reason=>({action:'Hold',reason})
 if(fresh.confirmed===false||fresh.carried||trainingDayNumber({workoutDate:fresh.date})==null||fresh.date<=base.date)return fail('Use a fresh check and confirm recovery on a later day.')
 const issue=testEvidenceIssue(t,fresh)
 if(issue)return fail(issue)
 if(!compatibleSetup(t.name,base.setupValues,fresh.setupValues))return fail('Keep the original setup. Record a new baseline for a change in support or position.')
 const repeat=reason=>({action:'Repeat',reason})
 const quality=adaptiveSkillResultIssue(t.name,fresh.setupValues,fresh.max,5)
 if(quality)return repeat(quality)
 const advance=reason=>({action:'Advance',reason})
 if(k==='balance'){
  return advance(adaptiveSkillChecks(s,t,16,base,fresh)?'Two checks at 4/5 or better with controlled exits. Try one small balance challenge.':'At least 4/5 stable entries with controlled exits. Repeat that result before a harder challenge.')
 }
 if(k==='lever'||k==='planche'){
  if(!(+fresh.max>=+base.max))return repeat('Clean time fell at this shape. Keep support steady and repeat.')
  const ready=adaptiveSkillChecks(s,t,16,base,fresh)
  if(s.c?.classic2){
   if(t.setup==='Easy lean'||base.setupValues?.legs==='Full')return advance('Keep the tested shape and support. Stop at the first loss of line.')
   const seconds=adaptiveSkillSeconds(s,base)
   return advance(ready?'Two clean '+seconds+' s checks. Earn two recovered 3 × 8 s visits before a leverage trial.':'Build clean time at this shape. Aim for two recovered '+seconds+' s checks.')
  }
  return advance(ready?'Two clean 10 s checks. Trial one change in leverage. Revert unless you can exceed 4 clean seconds.':'Build clean time at this shape. Two recovered 10 s checks unlock a separate leverage trial.')
 }
 const excess=k==='unilateral'&&Math.max(+fresh.setupValues.left,+fresh.setupValues.right)>3
 if(!excess&&/^Assisted /i.test(t.name)&&+fresh.max===2&&+base.max<=2)
  return advance('Keep building singles at the tested support. Check three clean singles before reducing assistance.')
 if(+fresh.max!==3||excess)return repeat(k==='unilateral'?'Check three rested singles per side. The weaker side sets the score.':'Check three rested singles. Count only complete returns to handstand.')
 return advance('Three clean singles'+(k==='unilateral'?' on each side':' with complete returns')+'. '+(/^Assisted /i.test(t.name)?'Earn two recovered days of four singles before reducing assistance. Record a new baseline for any change.':'Repeat crisp singles before adding reps.'))
}

// Refresh only open prescriptions. All saved work remains on its original
// slot, including optional isolation work and omitted test-week exercises.
function adaptiveLight(s,w,i,x,deload,taper){
 if(x.classic2&&x.main)return classic2Light(s,w,x,deload,taper)
 if(x.classic2)delete x.calibration
 delete x.finalRir;delete x.repAim
 const c=s.c,wall=c.push==='wall'||c.push==='ninety'&&c.p===1
 if(x.adaptiveRole==='box'){
  x.loadKg=0;x.boxStep=0
  x.note=x.boxDepth+' cm deficit · Bodyweight · Repeat foot marks'
 }
 const singleWall=c.adaptive&&wall&&c.pull==='general'
 if(x.skillAttempts){
  x.skillAttempts=taper?4:3
  x.note=x.skillAttempts+' easy attempts · Count entries and controlled exits'
 }else if(x.main){
  delete x.repsBySet
  if(x.adaptiveRole==='primary'){
   x.s=2
   x.r=x.adaptiveSkill?(String(x.r).endsWith('s')?Math.min(4,parseInt(x.r))+'s':1):Math.min(taper&&(isWeightedPull(x)||x.n==='Weighted dip')?3:2,parseInt(x.r))
  }else if(deload)x.s=0
  else {x.s=Math.ceil(x.s/2);if(x.adaptiveRole==='practice'){x.s=2;x.r=1}}
 }else{
  const area=x.slot
  if(singleWall&&x.adaptiveRole==='box'){x.s=taper?2:0;x.r=5;delete x.repsBySet}
  else if(singleWall&&x.adaptiveRole==='isolation'){
   x.s=area==='biceps'?(taper?i===1?0:2:i===0?0:2):area==='delts'&&taper?2:1
  }else if(singleWall&&x.n==='Strict pull-up')x.s=2
  else if(singleWall&&i===1&&x.n==='Ring row')x.s=taper?2:3
  else if(singleWall&&i===2&&x.adaptiveRole==='general')x.s=taper?1:0
  else if(deload&&x.adaptiveRole==='support'&&i===1&&adaptiveSpecific(c.push)&&adaptiveSpecific(c.pull))x.s=0
  else x.s=Math.ceil(x.s/2)
  if(x.repsBySet)delete x.repsBySet
 }
 if(deload&&x.model?.kind==='depth'){
  const depth=prescribedTest(s,w,{name:x.n,key:x.key})?.depth??s.c.block
  x.model.next=-depth;x.model.partial=depth>=0
  x.note=wallGuide(s,depth)
  x.handHeight=depth<0?c.handHeight:0
 }
 if(x.s&&x.loadKg>0){
  const step=+c.increment||2.5
  const load=x.main?Math.max(0,Math.floor(((bodyAt(s,w)+x.loadKg)*.9-bodyAt(s,w))/step)*step):x.loadKg
  x.note=x.note.replace('+'+x.loadKg+' kg',load?'+'+load+' kg':'Bodyweight')
  x.loadKg=load
  if(x.model)x.model.next=load
 }
 if(x.rir!=='–')x.rir=deload?4:3
 x.basis=deload?'Easy work · Keep at least three clean reps left':'Taper · Use a familiar setup'
 x.light=true;x.modification=deload?'deload':'recovery'
 if(!x.s){x.optionalOff=true;x.rest=0;x.r='Skip'}
}
function adaptiveHarder(x,last){
 return x.adaptiveRole==='primary'&&last&&
 (x.model?.kind==='depth'&&x.model.next>last.model?.next||x.loadKg>plannedLoad(last))
}
function adaptivePlan(s,w,forecast=false){
 const days=adaptiveBundle(s,w)
 if(!s.tests||!s.logs)return days
 prescribeAdaptiveSlots(s,w,forecast,days,movements(s,w))
 applyActions(s,w,days)
 if(s.timeBudgets)days.forEach((day,i)=>applyTimeBudget(s,w,i,day))
 return days
}
const isolationCue='Isolation work · Keep 2 reps in reserve, then 0–1 on the final set with clean form.'
function prescribeAdaptiveSlots(s,w,forecast,days,items){
 const preview=forecast||blockStart(w)>activeStart(s)
 const deload=adaptiveRecovery(s,w),taper=!!(s.c.adaptive||s.c.classic2)&&w===15
 const easyTwelve=(s.c.adaptive||s.c.classic2)&&w>12&&adaptiveRecovery(s,12)
 const prior=Array.from({length:w-1},(_,j)=>j+1).findLast(n=>!rangeRestWeek(s,n)&&!(n===12&&easyTwelve))
 const declines=w>2?[...adaptiveDeclines(s,Math.max(1,w-3),w)]:[]
 const pressingDecline=s.c.raiseSets===6&&w>4&&declines.some(n=>recoveryGroup(n)==='push')
 const slots=days.flatMap(d=>d.list).filter(x=>x.adaptiveRole==='isolation')
 // An already-saved trial consumes this week's allowance, even if a later
 // visit was logged first. Never allocate a second trial after reload.
 const trials=new Set()
 if(s.c.classic2)for(const d of days)for(const x of d.list){
  const a=s.logs[x.id||x.auxId],snap=a?.snapshot
  if((snap?.progression?.newTrial??snap?.calibration?.trial)||a?.calibration?.delta>0)trials.add(recoveryGroup(x.n))
 }
 let changed=days.some(d=>d.list.some(x=>{
  const snap=s.logs[x.id]?.snapshot
  if(x.classic2)return false
  if(!snap||x.adaptiveRole!=='primary')return false
  const previous=adaptiveHistory(s,w,x,items.find(t=>t.key===x.key)).work.at(-1)
  return adaptiveHarder(x.main?snap:x,previous?.a.snapshot)
 }))
 // Resolve the shallow box after wall and deep box for the weekly trial
 // allowance. Work on a separate queue so day order and log IDs stay fixed.
 const queue=days.map((d,i)=>({i,d,list:d.list}))
 if(s.c.classic2){
  const shallow=x=>x.n==='Box HSPU'&&x.adaptiveRole==='volume'
  for(const entry of queue.slice()){
   const deferred=entry.list.filter(shallow)
   if(deferred.length){
    entry.list=entry.list.filter(x=>!shallow(x))
    queue.push({...entry,list:deferred})
   }
  }
 }
 for(const {i,d,list} of queue){
  const readiness=s.readiness?.[w+'-'+i]
  for(const x of list){
   if(!x.adaptive)continue
   const id=x.id||x.auxId,entry=s.logs[id],t=x.key&&items.find(z=>z.key===x.key)
   const base=t&&prescribedTest(s,w,t),rule=t&&s.reviews?.[blockStart(w)]?.[t.key]
   if(entry?.snapshot){
    Object.assign(x,entry.snapshot)
    x.status=verdict(entry,s,id)
    continue
   }
   if(readiness==='rest'){holdExercise(x,'Rest day');continue}
   if(t&&(!base||base.skip||rule?.action==='Skip')){
    holdExercise(x,'No active benchmark · Reassess when ready')
    continue
   }
   const visits=adaptiveHistory(s,w,x,t),last=visits.work.at(-1),report=visits.feedback.at(-1)
   // A lighter visit counts as attendance, but cannot earn an increase.
   const gap=prior&&!preview&&last?.w!==prior
   const missing=gap&&t&&!adaptiveSlotMatches(x,s.logs[prior+'-'+x.track]?.snapshot)
   const lighter=!(x.classic2?deload:recovery(w))&&s.interventions?.some(r=>r.kind==='easy'&&actionMatches(x,r,w,i))
   const path=returnStatus(s,recoveryGroup(x.n),w*10+i+1)
   const reviewHold=rule&&rule.action!=='Advance'&&(!last||last.w<blockStart(w))
   const blocked=!!(reviewHold||gap||visits.afterLight||path.pending||readiness==='light'||deload||taper||lighter||
    w===13&&easyTwelve||changed&&!x.classic2&&x.adaptiveRole==='primary')
   if(x.adaptiveRole==='isolation'&&!deload&&!taper&&readiness!=='light'){
    const frequency=slots.filter(z=>z.slot===x.slot).length
    adaptiveIsolation(s,w,x,visits.work,preview,gap,frequency,declines)
   }
   if(x.classic2&&t)classic2Dose(s,w,x,t,base,visits,blocked,trials.has(recoveryGroup(x.n)))
   else adaptiveDose(s,w,x,t,base,visits,preview,blocked)
   if(!x.s)continue
   if(x.classic2&&!t&&x.s>1&&x.range&&+x.rir>0&&!x.light&&!x.modification&&!path.mode){
    const ceiling=parseInt(x.range.split('–')[1])
    const room=(x.repAim??targetAt(x,0))<ceiling
    x.calibration={kind:'reps',confidence:'Low',allowUp:!!(w<13&&room&&!blocked&&last?.good&&!x.holdLoad)}
   }
   if(x.classic2){
    if(x.progression?.newTrial)trials.add(recoveryGroup(x.n))
   }else if(adaptiveHarder(x,last?.a.snapshot))changed=true
   if(missing&&!s.readiness?.[prior+'-'+i]&&!deload&&!taper){
    x.missingWeek=prior;x.status='Held · W'+prior+' unlogged'
   }else if(report&&!report.good&&!deload&&!x.weightedRecovery){
    x.status=report.v==='Progress'?'Hold':report.v
    x.basis=(report.issue||'Check effort and recovery')+'. Repeat at the last controlled dose.'
   }
   if(x.adaptiveRole==='isolation'&&x.slot==='delts'&&x.s===3&&!preview&&!x.finalRir&&!x.volumeBonus&&!x.cutSets){
    const same=visits.work.filter(r=>r.good)
    if(!last?.good||same.length<2||reviewHold||pressingDecline||changed&&last.a.snapshot.s<3)x.s=2
    if(pressingDecline)x.basis='Keep four weekly raise sets while pressing performance recovers.'
   }
   if(deload||taper||readiness==='light')adaptiveLight(s,w,i,x,deload||readiness==='light',taper)
   if(!x.s)continue
   if(!deload&&!taper&&!x.weightedRecovery&&!x.cutMiss&&(report?.v==='Reduce'||rule?.action==='Reduce'&&reviewHold)){
    delete x.repsBySet
    x.s=Math.min(2,x.s)
    if(!String(x.r).endsWith('s'))x.r=Math.min(parseInt(x.r),x.main?2:parseInt(x.r))
    if(x.classic2&&x.main&&!t.weighted)classic2Light(s,w,x,false,false)
    else x.rir=x.rir==='–'?'–':4
    x.light=true;x.modification='reduced'
    x.basis='Reduced after missed work · Leave ample reserve'
   }
   if(x.wallBackoff&&!deload&&!taper&&readiness!=='light')x.basis='Two missed visits · Rebuild at an easier height before going deeper.'
   if(x.light){delete x.finalRir;delete x.repAim;if(x.classic2)delete x.calibration}
   if(x.cutSets)x.basis='Cut · Keep the load and trim volume after consecutive rep declines.'
   if(x.model){x.model.applied=true;x.model.summary=x.basis}
   x.projected=preview
   if(!t&&s.c.push==='general'&&recoveryGroup(x.n)==='push'&&x.adaptiveRole!=='isolation'){
    x.adaptiveRole='general'
    if(path.mode){
     if(path.pending||path.latest===w*10+i)holdExercise(x,'Complete the morning check before returning.')
     else protectExercise(x,path)
     delete x.loadKg
    }else if(needsReentry(s,w,i,'push')){
     x.s=1;x.r=1;x.rir=4;x.modification='reduced';x.light=true
     x.reentry=true;x.note='Easy supported return · No added load';delete x.loadKg
    }
   }
   if(t){
    if(x.classic2&&boxDay(t)&&!(x.valuesBySet||[x.loadKg]).every(v=>classic2VestAllowed(s,v)))holdExercise(x,'Check the vest limit or use a lighter benchmark.')
    else if(wallLimitConflict(s,t,base)||x.model?.kind==='depth'&&x.model.next>wallCeiling(s))holdExercise(x,'Check the hand height and usable wall deficit.')
    else if(x.n==='Weighted dip'&&!dipAllowed(s,w,x.loadKg))holdExercise(x,'Check dip supports and combined working limit.')
    else if(isWeightedPull(x)&&(x.grip==='Grip unconfirmed'||!pullAllowed(s,w,x.loadKg)))holdExercise(x,'Check grip and station limit in Goal settings.')
    if(path.mode){
     if(path.pending||path.latest===w*10+i)holdExercise(x,'Complete the morning check before returning.')
     else protectExercise(x,path)
    }else if(needsReentry(s,w,i,recoveryGroup(x.n))&&x.s){
     x.s=1;x.r=t.seconds?'3s':1;x.rir=t.seconds?'–':4;x.light=true;x.modification='reduced'
     x.reentry=true;x.note='First session back · Easy variation, no added load'
     delete x.model;delete x.loadKg
    }
    if(!x.s||x.returning||x.modification==='reduced')delete x.repsBySet
    if(x.returning)delete x.loadKg
    if(x.classic2&&(!x.s||x.returning||x.reentry||x.light))classic2ClearStage(x)
    if(x.paused||x.returning||x.reentry){
     // These checks use a single supported effort, never an attempt at
     // the original strength or balance standard.
     delete x.adaptiveSkill;delete x.skillAttempts;delete x.reference
    }else x.reference=referenceSetup(s,t,x,w,base)
   }
  }
  if(!s.c.adaptive)continue
  d.tips=[deload?'Use easy work. Stop before a grind.':taper?'Reduce volume and keep familiar setups.':'Keep the first movement fresh. Add reps only with good recovery.']
  if(d.list.some(x=>x.finalRir))d.tips.push(isolationCue)
  if(adaptiveSpecific(s.c.push)&&adaptiveSpecific(s.c.pull))d.tips.push('If both goals qualify, try one harder setup this week and repeat the other.')
  d.title=d.list.find(x=>x.s)?.n||'Recovery'
 }
}
function adaptiveDecision(s,t,start,fresh,mode){
 const base=prescribedTest(s,start-1,t)
 const e=reviewEvidence(s,t,start)
 const result=(action,reason,carry=false)=>({adaptive:true,action,reason,stage:0,
  ...(carry&&base?{reviewHold:true,doseTest:{...base}}:{})})
 if(e.pause||e.returning)return result('Pause',e.msg,true)
 if(fresh?.skip||mode==='skip')return result('Skip','Excluded until reassessed.')
 if(!base||base.skip)return fresh?result('Build','Begin from the verified baseline.'):result('Skip','Set a fresh baseline first.')
 const issue=fresh&&s.evidenceVersion===2&&retestIssue(t,base,fresh,s,start-1)
 if(issue)return result('Hold',issue,true)
 const lowPull=isWeightedPull({n:t.name})&&fresh?.max>0&&fresh.max<4
 const closing=start===17&&(t.weighted||t.name==='Wall HSPU partials')
 const change=closing&&adaptiveClosingChange(s,t,fresh)
 if(closing&&!fresh&&!change&&e.good)return result('Repeat','After three weeks away, start from the current test.')
 if(closing&&fresh&&(lowPull||change?.lower)){
  const doseTest={...fresh}
  let reason=t.weighted?'Adjust the last completed working loads for the new test and bodyweight.':
   'Start one step easier than the last proven height, up to the test height.'
  if(lowPull){
   doseTest.nextTestKg=pullRetestKg(s,start,fresh)
   reason+=' Fewer than four reps. Try a lighter test at +'+doseTest.nextTestKg+' kg.'
  }
  return {...result(e.failed?'Reduce':'Repeat',reason),reviewHold:true,fromRetest:true,doseTest}
 }
 if(lowPull){
  const kg=pullRetestKg(s,start,fresh),r=result('Repeat','Fewer than four reps. Try a lighter test at +'+kg+' kg.',true)
  r.doseTest.nextTestKg=kg
  return r
 }
 if(!e.good)return result(e.failed?'Reduce':e.pause||e.pending?'Hold':'Repeat',e.msg,true)
 const skill=adaptiveSkillReview(s,t,base,fresh)
 if(skill)return result(skill.action,skill.reason,skill.action!=='Advance')
 if(fresh){
  const check=reviewComparison(s,t,start,fresh)
  if((check.confirmed&&!change)||effortMismatch(base,fresh))return result('Repeat','Keep the proven dose and confirm performance under matching conditions.',true)
 }
 const note=t.name==='Wall HSPU partials'?' Keep the test height fixed. Two recovered 3×3 sessions earn a 1 cm training trial.':
  isWeightedPull({n:t.name})&&fresh?.max>8?' Saved '+fresh.max+' reps. Use eight for planning and retest at +'+pullRetestKg(s,start,fresh)+' kg.':''
 return result('Advance','Continue from the last recovered dose.'+note)
}
function adaptiveMilestone(t){
 if(t.name==='Wall HSPU partials')return 'Keep the retest height fixed. Two recovered 3×3 Mondays at one working height earn a 1 cm trial with a safe exit.'
 if(t.weighted)return 'Repeat 3×4 twice with reserve before adding one step. Build lighter sessions to 3×8 separately.'
 const kind=movementKind(t.name)
 if(kind==='balance')return 'Track all five attempts, stable entries and controlled exits. Look for four successes on two checks.'
 if(['planche','lever'].includes(kind))return 'Confirm two clean 10-second holds before trying a new position.'
 if(['transition','unilateral'].includes(kind))return 'Repeat four controlled singles twice before trying less assistance. Record the new setup separately.'
 return 'Build repeatable clean reps with two left in reserve before moving to a harder variation.'
}
