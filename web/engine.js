const goals={
 push:{wall:['Wall handstand push-up','Pike presses','Wall partials','Full depth'],planche:['Straddle planche','Planche lean','Tuck','Advanced tuck','Straddle'],ninety:['90-degree push-up','Wall strength','Freestanding HSPU','Assisted transitions','Full reps'],dip:['Weighted dip','Supported dips','Bodyweight','Weighted'],hand:['Freestanding handstand','Wall support','Wall releases','Freestanding'],none:['No push goal']},
 pull:{pullup:['Weighted pull-up','Assisted','Bodyweight','Weighted'],chin:['Weighted chin-up','Assisted','Bodyweight','Weighted'],lever:['Front lever','Tuck','Advanced tuck','Straddle','Full lever'],one:['One-arm pull-up','Two-arm base','Assisted singles','One-arm reps'],none:['No pull goal']}
}
// General development has no test levels. Keep it out of classic stage enumeration.
for(const side of ['push','pull'])Object.defineProperty(goals[side],'general',{value:['General '+side]})
function goalOptions(side){
 return {...goals[side],general:goals[side].general}
}
// Existing Classic plans keep their original isolation slots and log IDs.
// General and muscle priorities opt into the shared range-based exercises.
function usesRangeSlots(c){
 return !!c&&(!!c.adaptive||!!c.classic2||c.push==='general'||c.pull==='general'||Array.isArray(c.focus)&&c.focus.length>0)
}
function classicExtras(c){
 return usesRangeSlots(c)&&!c.adaptive
}
function classicStrengthConfig(c){
 return {...c,push:c.push==='general'?'none':c.push,pull:c.pull==='general'?'none':c.pull,
  side:false,arms:false,rings:false}
}
function adaptiveTestMin(c,t){
 if((c.adaptive||c.classic2)&&t.name==='Wall HSPU partials')return 1
 return (c.adaptive||c.classic2)&&['transition','unilateral','balance'].includes(movementKind(t.name))?1:t.seconds?4:2
}
function adaptiveTestMax(c,t){
 if((c.adaptive||c.classic2)&&['transition','unilateral'].includes(movementKind(t.name)))return 3
 if((c.adaptive||c.classic2)&&t.name==='Wall heel pulls')return 5
 return isWeightedPull({n:t.name})?999:t.seconds?600:100
}
const defaults={push:'wall',pull:'pullup',p:2,q:2,days:3,side:true,arms:true,rings:true,kg:99,target:75,block:12,shallow:11,deep:22,load:0,vest:0,volumeVest:0,vestLimit:0,vestStep:2.5,kgPerRep:2.5}
function make(c,w){
 const easy=w===4, P=c.push!=='none',Q=c.pull!=='none'
 const grid=c.days==4?[[0,-1],[-1,0],[2,-1],[-1,2]]:c.days==2?[[0,0],[2,2]]:[[0,0],[1,!P?1:-1],[2,2]]
 return grid.map(([a,b],index)=>{
 const day='Day '+(index+1)
 let list=[],tips=[],title='',pullTitle=''
 function move(n,s,r,rir=2,rest=3,note='',opt=false){
 if(easy&&opt)return
 let sets=easy?Math.max(1,Math.ceil(s/2)):s
 let amount=Array.isArray(r)?r[easy?0:w-1]:r
 list.push({n,s:sets,r:amount,rir:easy&&rir!=='–'?4:rir,rest,note})
 }
 const cue=t=>tips.push(t),seq=(x,y,z)=>[x,y,z],hold=(x,y,z)=>[x+'s',y+'s',z+'s'],single=seq(1,2,3),triple=seq(3,4,5),six=seq(6,7,8)
 const k=c.p,l=c.q
 if(P&&a>=0){
 let first=a===0,mid=a===1
 if(c.push==='wall'||c.push==='ninety'&&k===1){
 if(first){
 title='Wall strength'
 if(k===1&&c.push==='wall'){title='Pike strength';move('Pike push-up',3,seq(5,6,7),2,3,'Feet on floor');cue('Raise your feet only once all sets feel controlled.')}
 else{
 const full=c.push==='wall'&&k===3
 move(full?'Full-ROM wall HSPU':'Wall HSPU partials',4,seq(1,'2/1/1/1','2/2/1/1'),2,4,full?'Shoulders to hand level':c.block+' cm head target · Hands on floor')
 cue(full?'Keep heels light and push tall at lockout.':'Confirm 4 × 2 or 3 × 3 on two weeks before a 1 cm trial at review. Raise the target if singles slow down.')}
 }else if(mid){
 title='Pressing volume';move('Box HSPU',3,six,2,3,(k===1&&c.push==='wall')?'Feet supported · Shallow range':c.shallow+' cm deficit')
 cue('Keep your feet in the same spot. Use more support if the last rep loses depth.')
 }else{
 title='Deep pressing';let starter=k===1&&c.push==='wall'
 move('Box HSPU',3,triple,2,4,starter?'Comfortable depth':c.deep+' cm deficit · '+(easy?'No vest':c.vest?'+'+c.vest+' kg vest':'Start at bodyweight'))
 cue(starter?'Extend the range a little at a time.':'Confirm three sets at the top of this block’s range on two recovered weeks before a heavier test. Keep wall depth unchanged.')}
 }else if(c.push==='planche'){
 title=['Straight-arm strength','Scapular control','Planche practice'][a]
 if(mid){move('Scapular push-up',3,seq(8,10,12),3,2,'Elbows straight');move('Hollow body hold',2,hold(15,20,25),'–',1)}
 else{move(['','Planche lean','Tuck planche','Advanced tuck planche','Straddle planche'][k],k===1?3:4,k===1?hold(8,10,12):hold(4,6,8),'–',3,k===1?'Toes grounded · Shallow lean':'Parallettes · Use toe support as needed')
 if(k>1)move(first?'Planche lean':'Pseudo planche push-up',2,first?hold(10,12,15):triple,first?'–':3,2,'Easy lean')
 else move('Protracted plank',2,hold(15,18,20),'–',1,'Push the floor away')
 }
 cue('Keep elbows straight during holds. Add a little lean only after two comfortable sessions. Stop before your shoulders sink.')
 }else if(c.push==='ninety'){
 title=['Vertical strength','Bent-arm support','Transition practice'][a]
 if(first)move('Freestanding HSPU',4,single,2,4,'Use a spotter or wall as needed')
 if(mid)move('Bent-arm planche hold',3,hold(4,6,8),'–',3,'Feet supported · Horizontal torso')
 if(a===2)move(['','','Pseudo planche push-up','Assisted 90° push-up','90° push-up'][k],3,k===2?triple:seq(1,1,2),2,4,k===2?'Toes down':'Controlled return to handstand')
 cue('Only train freestanding with a reliable exit and clear space. Use the previous stage if balance breaks down.')
 }else if(c.push==='dip'){
 title=['Dip strength','Push volume','Dip practice'][a]
 if(mid)move('Close-grip push-up',3,six,3,2)
 else move(['','Feet-assisted dip','Parallel bar dip','Weighted dip'][k],first?4:3,first?triple:six,first?2:3,3,k===3&&!easy?(first?'Comfortable working load':'Lighter load'):'Use leg support if needed')
 cue('Use stable bars and a comfortable depth. Add one rep before increasing weight.')
 }else{
 title=['Handstand line','Balance practice','Handstand control'][a]
 move(['','Wall handstand','Wall heel pulls','Freestanding handstand'][k],4,k===2?triple:hold(8,10,12),'–',1,'Practise safe exits first')
 move('Box pike shrug',2,six,3,2)
 cue('Push tall through the shoulders. End each attempt well before fatigue. Use a clear practice area.')
 }
 }
 if(Q&&b>=0){
 let base=list.length
 if(b===1){
 pullTitle='Back volume';move('Ring row',3,seq(8,10,12),3,2,'Adjust body angle')
 }else if(c.pull==='lever'){
 pullTitle='Lever holds';move(['','Tuck','Advanced tuck','Straddle','Full'][l]+' front lever',3,hold(5,7,9),'–',3,'Use assistance as needed')
 move('Ring row',2,six,3,2);cue('Keep hips level. Lengthen the lever only after repeatable, pain-free holds.')
 }else if(c.pull==='one'){
 pullTitle='Unilateral strength';move(l===1?'Strict pull-up':l===2?'Assisted one-arm pull-up':'One-arm pull-up',3,l===1?triple:seq(1,1,2),2,4,l===1?'Two hands · No swing':'Each side · Start on weaker side')
 if(l>1)move('Two-arm pull-up',2,triple,3,3)
 cue('Reduce assistance only after all reps are smooth on both sides.')
 }else{
 let heavy=b===2,weighted=l===3&&!easy
 pullTitle=heavy?'Pulling strength':'Pulling volume'
 let lift=c.pull==='chin'?'chin-up':'pull-up'
 move((l===1?'Feet-assisted ':weighted?'Weighted ':'Strict ')+lift,3,l===1?triple:heavy?triple:seq(4,5,6),heavy?2:3,heavy?4:3,l===1?'Use enough leg support':weighted?(heavy?(c.load?'+'+c.load+' kg added':'Start with +1 kg if comfortable'):'Lighter than strength day'):'Bodyweight · Assist if needed')
 cue(l===3?'After clean triples build to 3 × 5, then add 1–2 kg on strength day.':l===2?'Reach 3 × 5 twice with two reps left before adding weight.':'Gradually reduce foot support, then try unassisted doubles.')
 }
 if(b===2&&base>0){list=list.slice(base).concat(list.slice(0,base));title='Pull strength & press'}
 }
 if(!title)title=pullTitle
 if(c.rings&&P&&a===(c.days===3?1:2))move('Ring push-up',2,seq(8,10,12),3,2,'Use floor if needed',true)
 if(c.side&&(P?a>=0:b!==1))move('Lateral raise',w===3?3:2,seq(12,15,18),3,1,'Dumbbell · Each side',true)
 if(c.arms&&P&&(a===2||a===0&&w>1))move('Cable pressdown',2,seq(10,12,15),3,1,'Light resistance',true)
 if(c.arms&&Q&&b>=0&&b!==1)move('Hammer curl',2,seq(10,12,15),3,1,'Each side · Only if comfortable',true)
 return {day,title,list,tips:easy?['Deload. Use an easier variation, remove added weight and leave four reps in reserve. Skip any movement that causes symptoms.']:tips,
 time:sessionMinutes(list)}
 })
}

// Keep the original generator for saved four-week plans.
const phaseNames=['Accumulation','Development','Intensification','Conditioning']
const phase=w=>Math.floor((w-1)/4)
const recovery=w=>w%4===0
const setCount=x=>x.minSets?x.minSets+'–'+x.s:x.s
function targetAt(x,j){return x.repsBySet?.[j]??(parseInt(x.r)||1)}
const dose=x=>x.s&&(x.valuesBySet||x.setNotes)?classic2DoseText(x):x.s&&x.skillAttempts?x.skillAttempts+' attempts':x.repsBySet?.length===x.s&&x.s?x.repsBySet.join('/')+' reps':setCount(x)+' × '+x.r
function assessmentSignals(a){
 const x=a.snapshot
 // A closer-to-failure finish applies only to the last prescribed isolation
 // set. A stopped visit, omitted row or extra set cannot inherit that cue.
 const final=x?.adaptive&&x.adaptiveRole==='isolation'&&x.finalRir&&x.s>0&&
  !x.light&&!x.modified&&!x.modification&&!x.returning&&!a.easy&&!a.resumed&&!a.split&&!a.stopReason&&
  a.complete==='yes'&&(!a.actual?.trim()||a.actual.trim().split(/[, ]+/).length===x.s)&&
  (!a.sets?.length||a.sets.length===x.s&&a.sets.every((r,i)=>r.number==null||+r.number===i+1))
 const range=String(final?x.finalRir:x?.rir??'').match(/^(\d+)(?:[–-](\d+))?$/)
 const known=a.lastRir!=null&&a.lastRir!==''&&Number.isFinite(parseInt(a.lastRir))
 const actual=known?parseInt(a.lastRir):null
 const gap=range&&known?actual-Math.max(+range[1],Math.min(actual,+(range[2]||range[1]))):null
 const earlyHard=final&&x.s>1&&(parseInt(a.firstRir)===0||a.sets?.slice(0,-1).some(r=>parseInt(r.rir)===0))
 const hard=a.slow==='yes'||a.speed==='Slower'||earlyHard||actual===0&&!(final&&range?.[1]==='0')||gap<=-2
 const effort=hard?'hard':gap>=2?'easy':'steady'
 const recovery=highSymptoms(a)||a.joints==='worse'?'pause':!a.joints?'pending':+a.discomfort>0?'monitor':'ok'
 return {performance:a.complete,technique:a.form,effort,recovery,gap}
}
// A planned stop is success at the low end only. Preserve the upper target
// in the snapshot so the work cannot earn credit for the skipped set.
function rangeMet(x,a){
 if(x?.adjustment?.kind!=='range'||x.minSets!==x.s-1||x.minSets<2||a?.stopReason!=='Planned'||
    !a.actual?.trim()||!['2','3','4','5+'].includes(String(a.lastRir))||a.form!=='yes'||a.slow!=='no'||
    a.speed==='Slower'||a.shortRest||!measuredAsPlanned({...a,snapshot:x}))return false
 const reps=a.actual.trim().split(/[, ]+/).map(Number)
 return reps.length===x.minSets&&reps.every((n,i)=>Number.isInteger(n)&&n>=targetAt(x,i))
}
function targetSets(x,a){
 return a?.complete==='yes'&&rangeMet(x,a)?x.minSets:x.s
}
// A skipped set is not a failed attempt. Keep complete=no for adherence.
function missedWork(a){
 if(a?.complete!=='no'||a.form!=='yes'||+a.discomfort>0||a.resumed||a.snapshot?.rehab||a.snapshot?.returning)return ''
 if(stepUpOutcome(a)||a.snapshot?.classic2&&classic2TrialMiss(a))return ''
 const plan=a.snapshot?.originalTarget||a.snapshot
 const sets=+plan?.s,target=parseInt(plan?.r)
 if(!(sets>0&&target>0)||a.stopReason==='Failed')return ''
 const reps=String(a.actual||'').trim().split(/[, ]+/).slice(0,sets).map(Number)
 if(!a.actual?.trim()||reps.some(n=>!Number.isInteger(n)||n<=0))return ''
 // A reduced target accepted after a miss changes only later sets.
 const adjusted=plan.classic2&&a.calibration?.field==='reps'&&a.calibration.delta<0?a.calibration.targets:null
 const deficit=reps.reduce((sum,n,j)=>{
  const change=j>0&&adjusted?.find(t=>t.number===j+1)
  return sum+Math.max(0,(change?change.reps:targetAt(plan,j))-n)
 },0)
 if(deficit>1&&!(deficit===2&&sets*target>=20))return ''
 if(reps.length<sets&&a.stopReason!=='Fatigue')return 'Hold'
 return deficit||a.stopReason==='Fatigue'?'Repeat':''
}
// Only an extra load on the missed set makes the attempt optional. A
// heavier successful set cannot cancel a miss at the planned weight.
function weightedMiss(a){
 const x=a?.snapshot
 if(!x||!repOnly(a)||a.stopReason||a.easy||x.light||x.model?.kind==='depth'||
    ['assisted','easy','reduced','return','bridge','deload','recovery','peak'].includes(x.modification)||
    !(isWeightedPull(x)||x.n==='Weighted dip'||x.n==='Box HSPU'))return
 const target=x.originalTarget||x,count=+target.s,reps=parseInt(target.r)
 const actual=String(a.actual||'').trim().split(/[, ]+/).slice(0,count).map(Number)
 if(!(count>0&&reps>0)||actual.length!==count||actual.some(v=>!Number.isInteger(v)||v<=0))return
 const misses=actual.flatMap((v,i)=>v<targetAt(target,i)?[i]:[])
 if(!misses.length)return
 const i=misses[0],row=a.sets?.[i],loads=a.stepUpLoads??a.setLoads
 const kg=Array.isArray(a.sets)?row?.value:Array.isArray(loads)?loads[i]:a.actualLoad??a.modelValue
 if(misses.length===1&&(!row?.unit||row.unit==='kg')&&(!row||+row.reps===actual[i])&&+kg>(x.valuesBySet?.[i]??plannedLoad(x)))return 'heavier'
 return 'regular'
}
// Keep the attempted dose and reported effort intact. Only the original
// prescription is required, and all symptom and form rules retain priority.
function stepUpOutcome(a){
 const target=a?.snapshot?.originalTarget
 if(!target)return weightedMiss(a)==='heavier'?'Hold':undefined
 if(a.stopReason==='Pain'||a.form!=='yes'||+a.discomfort>0||highSymptoms(a)||a.joints==='worse'||a.resumed||a.snapshot.returning||a.snapshot.rehab)return
 const {s,r,kg}=target
 const reps=String(a.actual||'').trim()
 const sets=reps?reps.split(/[, ]+/).map(Number):[]
 // Depth readings are centimetres, never evidence of extra weight.
 const loads=Array.isArray(a.stepUpLoads)?a.stepUpLoads:[a.actualLoad??(kg>0?a.modelValue:0)]
 const counted=loads.slice(0,sets.length?Math.min(s,sets.length):s)
 const short=sets.length?sets.length<s||sets.slice(0,s).some(n=>!Number.isInteger(n)||n<r):a.complete!=='yes'
 // Fall through to the ordinary miss, streak and review rules unless a
 // counted set actually used extra weight. Accepting an offer isn't enough.
 if(short)return counted.some(v=>+v>kg)?'Hold':undefined
 if(kg>0&&(!counted.length||counted.some(v=>!(+v>=kg))))return 'Hold'
 return 'Progress'
}
// Compare the work sets only. A raised target gets easier as the number
// grows, a deficit gets easier as it shrinks. Both are positive distances
// in the tracker, but model.next is signed (floor = 0).
function easierSetIssue(a){
 const x=a?.snapshot
 if(!x||!x.s||a.resumed||x.returning||x.adaptive&&x.reentry||x.rehab||a.stopReason==='Pain')return ''
 const depth=x.model?.kind==='depth',ref=setupForRead(x.n,x.reference)
 const initial=depth?x.model.next:plannedLoad(x)
 const count=x.originalTarget?.s??x.s
 const rows=Array.isArray(a.sets)?a.sets.slice(0,count):[]
 const distance=(cm,direction)=>direction==='Deficit'?+cm:-cm
 const lighter='Load below the prescribed weight'
 let lightSet=''
 for(const r of rows){
  if(!r||r.number>count||!specified(r.reps)||!(+r.reps>=0))continue
  const assigned=x.valuesBySet?.[(r.number||1)-1]
  const target=assigned==null?initial:depth&&x.model.partial?-assigned:assigned
  const z=setupForRead(x.n,r.setup)
  if(specified(r.value)){
   if(depth){
    const direction=z.direction||(r.unit==='Deficit cm'||!r.unit&&!x.model.partial?'Deficit':'Raised target')
    if(distance(r.value,direction)<target)return 'Easier wall depth than prescribed'
   }else if(+r.value<target&&+r.reps>0&&!lightSet)lightSet=lighter+' ('+(Number.isInteger(r.number)?'set '+r.number+', ':'')+Number(r.value)+' kg instead of '+Number(target)+' kg)'
  }
  if(specified(z.boxDepth)&&+z.boxDepth<+ref.boxDepth)return 'Box depth below the prescribed deficit'
  if(specified(z.fullDepth)&&specified(ref.fullDepth)&&distance(z.fullDepth,z.direction)<distance(ref.fullDepth,ref.direction))return 'Shorter wall range than prescribed'
  if(z.range==='Partial'&&ref.range==='Full')return 'Partial range instead of full range'
  if(z.assistance==='More'||ref.assistance==='None'&&z.assistance&&z.assistance!=='None')return 'More assistance than prescribed'
  // A missed rep at the programmed weight is still a miss when later
  // sets are lighter. This also covers old logs with no offer metadata.
  if(!depth&&a.complete==='no'&&+r.value===+target&&+r.reps<targetAt(x.originalTarget||x,(r.number||1)-1))return ''
 }
 if(rows.length)return lightSet
 const target=initial
 // Older summaries can still establish a lower load without set objects.
 if(depth)return specified(a.modelValue)&&(x.model.partial?-a.modelValue:+a.modelValue)<target?'Easier wall depth than prescribed':''
 const loads=a.stepUpLoads??a.setLoads??[a.actualLoad??a.modelValue]
 if(!Array.isArray(loads))return ''
 const counted=loads.slice(0,count),reps=String(a.actual||'').trim().split(/[, ]+/)
 if(a.complete==='no'&&counted.some((v,i)=>+v===+target&&specified(reps[i])&&+reps[i]<targetAt(x.originalTarget||x,i)))return ''
 return counted.some(v=>specified(v)&&+v<target)?lighter:''
}
// Resolve from history so editing a prior workout also corrects the streak.
function previousMiss(s,id,a){
 if(!s||!id||recovery(parseInt(id))&&!((s.c?.adaptive||s.c?.classic2)&&parseInt(id)===12&&!a.easy))return false
 const suffix=id.slice(id.indexOf('-'))
 for(let w=parseInt(id)-1;w>0;w--){
  const prior=s.logs[w+suffix]
  if(!prior||recovery(w)&&!((s.c?.adaptive||s.c?.classic2)&&w===12&&!prior.easy))continue
  if(prior.snapshot?.n!==a.snapshot.n||prior.snapshot?.testKey!==a.snapshot.testKey||prior.joints==='worse'||highSymptoms(prior))return false
  const step=stepUpOutcome(prior)
  if(step==='Hold')continue
  if(step==='Progress')return false
  const result=missedWork(prior)
  if(result!=='Hold')return result==='Repeat'
 }
 return false
}
function verdict(a,s,id){
 if(!a)return 'Unlogged'
 const z=assessmentSignals(a)
 if(z.recovery==='pause')return 'Pause'
 if(a.stopReason==='Pain'){
  if(a.actual?.trim()&&(z.performance==='no'||z.technique==='no'))return 'Reduce'
  return z.recovery==='pending'?'Morning check':'Hold'
 }
 if(z.technique==='no')return 'Reduce'
 if(a.snapshot?.classic2&&(classic2TrialMiss(a)||a.calibration&&classic2Adjusted(a)))return z.recovery==='pending'?'Morning check':'Hold'
 if(a.snapshot?.adaptiveSkill&&!a.resumed&&!a.snapshot.returning&&!a.snapshot.reentry&&a.stopReason!=='Failed'&&adaptiveSkillSetIssue(a))return z.recovery==='pending'?'Morning check':'Hold'
 if(a.snapshot?.classic2&&a.complete==='yes'&&!a.easy&&!a.stopReason&&!a.snapshot.finalRir){
  const goal=+a.snapshot.rir
  if([a.firstRir,a.lastRir,...(a.sets||[]).map(r=>r.rir)].some(v=>parseInt(v)<goal))return z.recovery==='pending'?'Morning check':'Hold'
 }
 const step=stepUpOutcome(a)
 // An easier set holds the session unless a planned-weight miss takes priority.
 if(a.stopReason!=='Failed'&&easierSetIssue(a))return z.recovery==='pending'?'Morning check':'Hold'
 if(step)return z.recovery==='pending'?'Morning check':step
 if(z.performance==='no'){
  const result=missedWork(a)
  if(!result||result==='Repeat'&&previousMiss(s,id,a))return 'Reduce'
  return z.recovery==='pending'?'Morning check':result
 }
 if(z.recovery==='pending')return 'Morning check'
 return z.recovery==='monitor'||z.effort==='hard'?'Repeat':'Progress'
}
function ladder(c,x,i){
 const wall=x.n.startsWith('Wall HSPU')||x.n.startsWith('Full-ROM')
 if(wall)return [[4,1],[5,1],[3,2],[4,2],[5,2],[3,3]]
 if(x.n==='Box HSPU')return i===1&&c.days===3?[[3,4],[3,5],[3,6],[4,5],[4,6]]:[[3,3],[4,3],[3,4],[4,4],[3,5]]
 if(/Weighted (pull-up|chin-up)/.test(x.n))return i===0?[[4,3],[4,4],[4,5]]:[[3,2],[4,2],[3,3],[4,3],[5,3]]
 const secs=String(x.r).endsWith('s'),r=parseInt(x.r),unit=secs?'s':''
 const max=/front lever/i.test(x.n)?c.pullMax:c.push==='planche'&&x.n===goals.push.planche[c.p]+(c.p===1?'':' planche')?c.pushMax:0
 if(secs&&max){
 const a=Math.max(1,Math.floor(max*.5)),b=Math.max(a,Math.floor(max*.6))
 return [[6,a+'s'],[5,b+'s'],[6,b+'s']]
 }
 const start=r
 const step=secs||r<6?1:2
 return [[x.s,start],[x.s+1,start],[x.s,start+step],[x.s+1,start+step],[x.s,start+2*step]].map(([s,r])=>[s,unit?r+unit:r])
}
function priorPlan(state,w){
 if(state.c.adaptive)return adaptiveBundle(state,w)
 const c=classicExtras(state.c)?classicStrengthConfig(state.c):state.c
 if(!state.logs)return make(c,w)
 const easy=recovery(w),conditioning=w>=13,logs=state.logs
 const regular=['pullup','chin'].includes(c.pull)&&c.q===3
 let days=make(c,1)
 return days.map((d,i)=>{
 if(regular&&c.days===3&&i===1){
 const idx=d.list.findIndex(x=>/Lateral raise|Ring push-up/.test(x.n))
 d.list.splice(idx<0?d.list.length:idx,0,{n:'Easy '+(c.pull==='chin'?'chin-up':'pull-up'),s:2,r:5,rir:4,rest:3,note:'Bodyweight or assisted'})
 d.list=d.list.filter(x=>x.n!=='Ring row')
 if(c.push==='none')d.title='Easy pulling'
 }
 if(c.push!=='none'&&c.arms&&(i===0||c.days===3&&i===1)&&!d.list.some(x=>x.n==='Cable pressdown'))
 d.list.push({n:'Cable pressdown',s:2,r:12,rir:3,rest:1,note:'Light resistance'})
 d.tips=d.tips.filter(t=>!/^Build one|^After 3|^After clean/.test(t))
 if(d.title==='Wall strength')d.tips.push('Lower under control. Press fast and lock out. Only try doubles when three clean reps are available.')
 if(d.list.some(x=>x.n==='Box HSPU'))d.tips.push('Start stacked over your hands. Press up and back together. Reduce depth if the press splits into two parts.')
 if(regular)d.tips.push('Use a verified station and a submaximal load. Keep the middle session easy.')
 if(easy||conditioning)d.tips=[easy?'Use easier variations and about half the sets. Skip isolation work.':'Choose an easy variation. Lower slowly and stay well short of fatigue.']
 d.list=d.list.map((x,j)=>{
 const accessory=/Lateral raise|Hammer curl|Cable pressdown|Ring push-up/.test(x.n)
 if(accessory){
 if(easy)return null
 if(x.n==='Lateral raise'){x.s=3;x.r='12–20'}
 else x.r=x.n==='Ring push-up'?'8–12':'12–15'
 if(conditioning){x.s=2;x.rir=4}
 if(x.n==='Cable pressdown'&&c.days===2&&i===days.length-1)x.note='Optional · Light resistance'
 return x
 }
 if(!x.s)return x
 const key=testKey(x),test=latestTest(state,w,key)||latestTest(state,w,x.n+' • '+x.note),timed=String(x.r).endsWith('s')
 const track=i+'-'+j,id=w+'-'+track
 if(state.tests&&(!test||test.skip)){
 x.s=0;x.r='Skip';x.untested=true;x.note='No test result · Reassess when ready';x.rest=0;x.rir='–';return x
 }
 const derived=test?.kg&&state.tests[test.week]?.[key]&&isWeightedPull(x)&&test.max>0?pullPrescription(c,test,i):null
 const steps=derived?derived.steps:test?calibrated(test.max,timed,x.n.startsWith('Easy ')):ladder(c,x,i)
 if(test){
 x.basis='Test · '+test.max+(timed?'s':' reps')+' · '+test.date+(test.kg!=null?' · +'+test.kg+' kg':'')
 if(test.kg!=null)x.note='Use tested load'
 x.rir=timed?'–':test.max<4?1:2
 }
 if(derived){
 x.note=derived.role+' · '+derived.load
 x.basis='From +'+test.kg+' kg × '+test.max+' · '+derived.pct+'% estimated total max'
 x.rir=derived.pct===70?4:2
 }
 let level=0,streak=0,paused=false,reduce=false,last='',projected=false,blocked=false
 for(let n=test?.week||1;n<w;n++){
 // Each measured block starts a fresh wave. Logged restrictions survive deloads.
 if(n%4===0&&(state.tests||projected))level=0
 const a=logs[n+'-'+track]
 if(!a){
 if(!recovery(n)&&n<13&&!blocked&&!paused&&!reduce){
 level=Math.min(steps.length-1,level+1)
 projected=true
 }
 continue
 }
 last=verdict(a,state,n+'-'+track)
 if(!recovery(n)||last!=='Progress')blocked=last!=='Progress'
 projected=false
 if(last==='Pause'){paused=true;level=0;reduce=true;streak=0;continue}
 if(paused&&!a.resumed)continue
 paused=false
 if(last==='Reduce'){level=Math.max(0,level-1);reduce=true;streak=0}
 else if(last==='Progress'&&!recovery(n)&&n<13){
 if(test?steps[level][1]>=2&&steps[level][0]>=4:level>=3)streak++
 if(!reduce&&!a.resumed)level=Math.min(steps.length-1,level+1)
 reduce=false
 }else if(last!=='Progress')streak=0
 }
 const fixed=!test&&x.n.startsWith('Easy ')
 const pick=fixed?[2,5]:steps[level]
 x.s=pick[0];x.r=pick[1]
 if(!test&&x.n==='Box HSPU'&&c.days===3&&i===1)x.rir=3
 const wall=/Wall HSPU|Full-ROM/.test(x.n)
 if(!test&&wall)x.rir='1–2'
 if(easy||conditioning||reduce||paused){
 x.s=easy?Math.ceil(steps[0][0]/2):conditioning&&!reduce?(w===13?2:3):Math.max(1,steps[0][0]-1)
 x.r=test?steps[0][1]:conditioning&&!easy&&!reduce?(String(x.r).endsWith('s')?steps[0][1]:wall||parseInt(x.r)<3?1:'6–8'):steps[0][1]
 if(conditioning&&!easy&&!reduce&&test){
 const units=Math.max(1,Math.floor(test.max*(w===15?.5:.4)))
 x.r=timed?units+'s':units
 }
 x.rir=x.rir==='–'?'–':4
 if(test)x.basis='Based on '+test.max+(timed?'s':' reps')+' · Reduced work'
 x.note=x.r==='6–8'?'Use assistance for easy reps · No added load':'Easier range or assistance · No added load'
 }
 if(paused){x.s=0;x.r='Hold';x.note='Skip until comfortable and cleared to resume.'}
 else if(!easy&&!conditioning&&!reduce){
 if(wall&&streak>=2&&x.n==='Wall HSPU partials')x.note+=' · Consider a 1 cm trial only with verified reps and clearance. Reset the block after a depth change.'
 else if(!fixed&&level===steps.length-1&&last==='Progress')x.note+=' · Consolidate before increasing difficulty.'
 if(x.n==='Box HSPU'&&i===days.length-1&&(test?x.r>=5:level===4)&&last==='Progress')x.note+=' Only consider a small, secure vest increase after clean sets with reserve.'
 }
 const entry=logs[id]
 if(entry?.snapshot)Object.assign(x,entry.snapshot)
 x.projected=!entry&&!easy&&!paused&&!blocked&&!reduce&&(projected||conditioning)
 x.testKey=key;x.id=id;x.paused=paused&&!entry;x.steps=fixed?[[2,5]]:steps;x.status=entry?verdict(entry,state,id):paused?'Pause':reduce?'Easier variation':last==='Hold'?'Hold':last==='Repeat'?'Repeat':last==='Morning check'?'Awaiting recovery':''
 return x
 }).filter(Boolean)
 d.time=sessionMinutes(d.list)
 return d
 })
}

// A result belongs to one exact setup, shared across repeated practice days.
function supportDose(n){
 const work={'Scapular push-up':'8–12','Protracted plank':'10–15s','Hollow body hold':'12–20s','Box pike shrug':'6–10','Ring row':'6–10','Two-arm pull-up':'3–5','Close-grip push-up':'6–10'}
 return work[n]
}
function testsFor(c){
 const tests=[]
 for(const d of priorPlan({c,logs:{}},1))for(const x of d.list){
 if(!x.id||supportDose(x.n))continue
 const key=testKey(x)
 if(tests.some(t=>t.key===key))continue
 tests.push({key,name:x.n,setup:x.note,day:d.day,seconds:String(x.r).endsWith('s'),weighted:/^Weighted/.test(x.n),light:x.n.startsWith('Easy ')})
 }
 return tests
}
function isWeightedPull(x){return /^(Easy|Weighted) (chin-up|pull-up)$/.test(x.n)}
function testKey(x){return isWeightedPull(x)?x.n.replace('Easy ','Weighted ')+' • benchmark':x.n+' • '+x.note}
// Keep actual reps for history and Progress. Use the same input as an
// eight-rep test everywhere that sets a training load or calibrates it.
function pullForPlan(test){
 return test?.max>8?{...test,max:8}:test
}
function pullPrescription(c,test,i){
 const light=c.days===3&&i===1,heavy=i===c.days-1
 const pct=light?70:heavy?85:80
 const total=(c.kg+test.kg)*(1+pullForPlan(test).max/30)
 const added=Math.round((total*pct/100-c.kg)/2.5)*2.5
 const load=added>0?'+'+added+' kg':added<0?'Bodyweight · Assist if needed':'Bodyweight'
 const steps=light?[[2,5],[2,6],[3,5]]:heavy?[[4,2],[5,2],[4,3]]:[[4,4],[5,4],[4,5]]
 return {role:light?'Light':heavy?'Strength':'Volume',pct,steps,load}
}
function calibrated(m,seconds,light=false){
 const low=Math.max(1,Math.floor(m*(light?.4:.5)))
 const high=Math.min(m-1,Math.max(low,Math.floor(m*.6)))
 let series
 if(light)series=[[2,low],[3,low],[3,Math.max(low,Math.floor(m*.5))]]
 else if(seconds)series=high===low?[[4,low],[5,low],[6,low]]:[[6,low],[Math.ceil(6*low/high),high],[Math.ceil(6*low/high)+1,high]]
 else if(m===2)series=[[3,1],[4,1],[5,1]]
 else if(m===3)series=[[4,1],[5,1],[3,2]]
 else if(high===low)series=[[3,low],[4,low],[5,low]]
 else series=[[3,low],[4,low],[Math.ceil(4*low/high),high]]
 return series.map(([s,r])=>[s,seconds?r+'s':r])
}
function latestTest(state,w,key){
 for(let n=w;n>=1;n--){
 const result=state.tests?.[n]?.[key]
 if(result)return {...result,week:n}
 }
}

// A rolling cycle has one reviewed prescription per movement and block.
// Preview blocks assume success, never write history or authorize a new setup.
const blockStart=w=>4*phase(w)+1
function activeStart(s){
 let start=1
 for(const n of [5,9,13]){
 if(s.reviews?.[n]||s.tests?.[n]||Object.keys(s.logs||{}).some(k=>parseInt(k)>=n))start=n
 }
 return start
}
function bodyAt(s,w){
 for(let n=w;n>=1;n--)if(s.weighIns?.[n])return s.weighIns[n]
 return s.c.kg
}
// The former D2/D4 isolation slots have persisted exercise IDs. Keep their
// positions for old records and imports. Never move a log onto a new exercise.
function isolationDay(c,i){return c.days<3||i===0||i===2}
function arrangeIsolation(s,days){
 const c=s.c
 if(c.days<3)return
 // A four-day split previously put curls on pull days. Append, never insert.
 days.forEach((d,i)=>{
  if(!isolationDay(c,i))return
  const add=(n,sets,r,note)=>{
   if(!d.list.some(x=>x.n===n))d.list.push({n,s:sets,r,rir:3,rest:1,note})
  }
  if(c.side)add('Lateral raise',3,'12–20','Dumbbell · Each side')
  if(c.arms&&c.push!=='none')add('Cable pressdown',2,'12–15','Light resistance')
  if(c.arms&&c.pull!=='none')add('Hammer curl',2,'12–15','Each side · Only if comfortable')
 })
}
function bundle(s,w){
 if(s.c.adaptive)return adaptiveBundle(s,w)
 const a=priorPlan({c:s.c,logs:{}},1)
 if(!classicExtras(s.c))arrangeIsolation(s,a)
 a.forEach((d,i)=>d.list.forEach((x,j)=>{if(x.id){
 x.track=i+'-'+j
 x.key=testKey(x)
 if(supportDose(x.n)&&!latestTest(s,w,x.key)){
 x.support=true
 delete x.key
 delete x.id
 return
 }
 x.id=w+'-'+x.track
 }}))
 return classicExtras(s.c)?adaptiveBundle(s,w,a):a
}
function movements(s,w=activeStart(s)){
 const items=[]
 for(const d of bundle(s,w))for(const x of d.list){
 if(!x.key)continue
 let t=items.find(a=>a.key===x.key)
 if(!t){t={key:x.key,name:x.n,setup:x.note,seconds:String(x.r).endsWith('s'),weighted:/^Weighted/.test(x.n),day:d.day,tracks:[]};items.push(t)}
 t.tracks.push(x.track)
 }
 return items.map(t=>asWall(t,prescribedTest(s,w,t)))
}
function bench(s,w,t){
 return latestTest(s,w,t.key)||latestTest(s,w,t.name+' • '+t.setup)
}
// A rejected retest remains in history. Judge subsequent work and schedule
// the next retest against the benchmark the review actually prescribed.
function prescribedTest(s,w,t){
 return s.reviews?.[blockStart(w)]?.[t.key]?.doseTest||bench(s,w,t)
}
// A test suggestion is independent of the weight used for training.
// Check the station again on the test week in case bodyweight changed.
function pullRetestKg(s,w,base){
 const kg=+base.kg
 const next=base.nextTestKg??(base.max>8?kg+2.5:base.max<4?Math.max(.25,kg-2.5):kg)
 return next<=200&&pullAllowed(s,w,next)?next:kg
}
function historyFor(s,t,from,until){
 const rows=[]
 for(let n=from;n<until;n++)for(const tr of t.tracks){
 const a=s.logs[n+'-'+tr]
 if(a&&!(a.snapshot?.rehab&&isWeightedPull({n:t.name})))rows.push({n,tr,a,v:verdict(a,s,n+'-'+tr)})
 }
 return rows
}
function repOnly(a){return a?.complete==='no'&&a.form==='yes'&&
 !+a.discomfort&&a.joints!=='worse'&&!highSymptoms(a)&&!a.resumed&&
 !a.snapshot?.rehab&&!a.snapshot?.returning}
function reviewEvidence(s,t,from,start=Math.max(1,from-4)){
 const records=historyFor(s,t,start,from)
 const measured=s.evidenceVersion===2||records.some(r=>r.a.sets?.some(z=>z.unit))
 if(measured)records.sort(actualOrder)
 const loading=r=>s.c.adaptive||s.c.classic2?![4,8,15,16].includes(r.n)&&!(r.n===12&&r.a.easy):!recovery(r.n)
 const work=records.filter(loading)
 const proof=measured?proofFor(s,t,work):null
 // Older plans can still prove a lighter set even without the full v2
 // measurement record. A better retest must not override that hold.
 const lastEasier=s.evidenceVersion!==2&&t.tracks.map(tr=>work.findLast(r=>r.tr===tr))
  .find(r=>r?.v==='Hold'&&easierSetIssue(r.a))
 // A prescribed adjustment can count toward progression even when
 // the session cannot be compared to standard sets for model fitting.
 const reduced=({a})=>a.resumed||a.easy||a.light||a.snapshot?.light||['deload','easy','reduced'].includes(a.snapshot?.modification)
 const clean=work.filter(r=>r.v==='Progress'&&!reduced(r)&&!r.a.snapshot?.returning)
 const all=historyFor(s,t,1,from)
 let pause=false
 for(const r of all){
 if(r.v==='Pause')pause=true
 if(r.a.resumed&&r.v==='Progress')pause=false
 }
 const path=returnStatus(s,recoveryGroup(t.name),from*10)
 pause=pause&&!path.event||path.mode==='pause'
 const pending=path.pending||records.some(r=>!r.a.joints)||Object.keys(s.imported||{}).some(k=>parseInt(k)>=start&&parseInt(k)<from&&t.tracks.includes(k.split('-').slice(1).join('-')))
 // One clean loading week clears a small miss on that track. Other setbacks need two.
 const unresolved=records.filter(r=>{
  const needed=r.v==='Repeat'&&missedWork(r.a)?1:2
  return new Set(clean.filter(z=>z.tr===r.tr&&z.n>r.n).map(z=>z.n)).size<needed
 })
 const last=work.filter(r=>r.v!=='Hold'&&!(missedWork(r.a)&&!unresolved.includes(r))).slice(-2)
 const failed=unresolved.some(r=>r.v==='Reduce'&&!repOnly(r.a)&&!work.some(z=>z.tr===r.tr&&z.n>r.n&&wasReduced(z.a)&&z.v==='Progress'))
 const slow=path.mode==='return'||needsReentry(s,from,0,recoveryGroup(t.name))||unresolved.some(r=>r.v==='Repeat'||r.v==='Reduce'&&repOnly(r.a)||(loading(r)&&reduced(r)&&!wasReduced(r.a)))
 const shared=isWeightedPull({n:t.name})
 const checked=s.effortAdjustments===true&&effortLift(s,{n:t.name})
 const required=shared?[t.tracks[0],t.tracks.at(-1)]:t.tracks
 const matched=checked?clean.filter(({a,n})=>{
  const z=a.snapshot
  if(!z||z.testKey!==t.key||z.n!==t.name||!fullWork(a)||a.shortRest||z.modified||z.modification)return false
  // The proof already checked every measured set against its own target.
  // Extra trials and calibration still need an exact, repeatable dose.
  if(s.evidenceVersion===2)return proof.matched.some(r=>r.a===a)
  if(!measuredAsPlanned(a))return false
  if(shared)return z.grip===prescribedTest(s,n,t)?.grip&&z.model.bw===bodyAt(s,n)
  return recordedSetup(s,t,{a,n},true)
 }):clean
 const exposure=checked?required.every(tr=>twoTrainingWeeks(matched.filter(r=>r.tr===tr))):
  !shared||required.every(tr=>clean.some(r=>r.tr===tr))
 const good=!lastEasier&&(!proof||proof.eligible)&&exposure&&new Set(clean.map(r=>r.n)).size>=2&&last.every(r=>r.v==='Progress')&&!pending&&!failed&&!slow&&!pause
 const countWeeks=rows=>checked&&!twoTrainingWeeks(rows)?Math.min(1,rows.length):new Set(rows.map(r=>r.n)).size
 const qualifying=countWeeks(matched.filter(r=>recordedSetup(s,t,r)))
 const verified=countWeeks(matched.filter(r=>recordedSetup(s,t,r,true)))
 const eligible=good&&qualifying>=2
 const msg=pause?'Joint symptoms reported. Pause until cleared.':path.mode==='return'?'Protected return. Review the next step in Recovery.':pending?'Finish the morning checks before increasing effort.':failed?'A missed target or form break calls for an easier start.':slow?'Repeat the last comfortable workload after slowing or fatigue.':good?'At least two clean training weeks with recovery confirmed.':!exposure?'Log both volume and strength work before increasing load, or enter a fresh benchmark.':'Fewer than two clean weeks recorded. Carry the last safe dose or enter a fresh benchmark.'
 const evidence=checked&&!exposure&&!pause&&!pending&&!failed&&!slow?
  'Need two recovered weeks at least seven days apart with the prescribed '+(shared?'weight and grip on both volume and strength days.':'range, support and load.')+' Review the logs or enter a fresh test.':msg
 // A mismatched final session can hold a lift even after two clean weeks.
 // Point to that visit instead of claiming there wasn't enough training.
 const issue=lastEasier?easierSetIssue(lastEasier.a):proof?.reason
 const visit=lastEasier?lastEasier.n+'-'+lastEasier.tr:proof?.issueId
 const [week,day]=visit?.split('-')||[]
 const where=week?'W'+week+' · Day '+(+day+1)+' · ':''
 const reason=issue&&!pause&&!pending&&!failed&&!slow?where+issue+'. Keep the last verified dose.':evidence
 return {pause,pending,failed,slow,good,eligible,qualifying,verified,returning:path.mode==='return',msg:reason,clean:clean.length,total:work.length,...(proof?{proof}:{}),...(lastEasier?{easier:true}:{})}
}
function estimated(t,bw){return ((t.bw||bw)+t.kg)*(1+t.max/30)}
const reviewTolerance={reps:1,weighted:0.03}
function knownReserve(a){
 return a?.testRir!=null&&String(a.testRir).trim()!==''&&Number.isFinite(+a.testRir)
}
function effortMismatch(old,a){
 return !!(old&&a&&!a.skip&&!old.skip&&(old.grip||'')===(a.grip||'')&&old.wallSlot===a.wallSlot&&old.wallDeficit===a.wallDeficit&&
  (old.vest||0)===(a.vest||0)&&(old.depth??0)===(a.depth??0)&&knownReserve(old)&&knownReserve(a)&&+old.testRir!==+a.testRir)
}
function compareTest(old,a,c,applyTolerance=true){
 if(!old||old.skip||!a||a.skip||(old.grip||'')!==(a.grip||'')||old.wallSlot!==a.wallSlot||old.wallDeficit!==a.wallDeficit)return null
 if(a.depth<0&&a.handHeight!==old.handHeight)return null
 if(a.depth!==undefined&&a.depth!==(old.depth??c.block)||a.vest!==undefined&&a.vest!==(old.vest??0))return null
 if(effortMismatch(old,a))return null
 if((old.dipSetup||'')!==(a.dipSetup||'')||testSetupDifference(old,a))return null
 const reps=a.max-old.max
 if(applyTolerance&&reps<0&&(a.kg??0)===(old.kg??0)&&-reps<=reviewTolerance.reps)return 0
 if(a.kg!=null&&old.kg!=null){
  const bw=a.bw||old.bw||c.kg
  const base=estimated(old,bw),delta=estimated(a,bw)-base
  return applyTolerance&&delta<0&&-delta<=base*reviewTolerance.weighted?0:+delta.toFixed(2)
 }
 return reps
}
// Measurements stay in tests. Compare against the prescription actually used
// in the preceding block, including when a review kept an older result.
function reviewComparison(s,t,start,fresh){
 const measured=bench(s,start-1,t)
 const base=prescribedTest(s,start-1,t)
 const c={...s.c,kg:fresh?.bw||bodyAt(s,start)}
 const plan=a=>isWeightedPull({n:t.name})?pullForPlan(a):a
 const comparable=a=>a&&s.evidenceVersion===2&&retestIssue(t,base,a,s,start-1)?null:compareTest(plan(base),plan(a),c,false)
 const raw=comparable(fresh)
 const lower=raw<0
 const previousLower=comparable(measured)<0
 const outside=lower&&compareTest(plan(base),plan(fresh),c)<0
 const difficulty=lower&&historyFor(s,t,start-4,start).some(({n,a,v})=>!recovery(n)&&!a.aux&&v!=='Hold'&&!stepUpOutcome(a)&&
  (a.complete==='no'||a.slow==='yes'||a.speed==='Slower'))
 const confirmed=lower&&(previousLower||(outside&&difficulty))
 return {base,measured,lower,confirmed,difficulty,outside,delta:lower&&!confirmed&&!outside?0:raw}
}
function decision(s,t,start,fresh,mode){
 if(s.c.classic2)return classic2Decision(s,t,start,fresh,mode)
 if(s.c.adaptive)return adaptiveDecision(s,t,start,fresh,mode)
 const comparison=reviewComparison(s,t,start,fresh)
 const rule=blockDecision(s,t,start,fresh,comparison)
 const {base,measured,lower,confirmed}=comparison
 if(!base||base.skip||fresh?.skip||rule.action==='Pause')return rule
 const previous=s.reviews?.[start-4]?.[t.key]
 const prior=previous?.stage<=2?previous.stage:0
 if(fresh||['Advance','Build','New setup','Capacity','Transition'].includes(rule.action)){
  const e=reviewEvidence(s,t,start),testIssue=s.evidenceVersion===2&&fresh&&retestIssue(t,base,fresh,s,start-1)
  if(e.easier||s.evidenceVersion===2&&!e.good||testIssue){
   // A conservative review may still use the old reference. A new measurement
   // is history, even if its effort or setup cannot yet inform the next block.
   if(!['Hold','Reduce','Condition'].includes(rule.action)){
    Object.assign(rule,{action:'Repeat',stage:prior,reason:testIssue?'Keep the last verified dose. '+testIssue:e.msg})
   }
   Object.assign(rule,{doseTest:{...base},reviewHold:true})
  }
 }
 if(mode==='keep'&&rule.action==='Condition'){
  const e=reviewEvidence(s,t,start)
  const unsafe=historyFor(s,t,start-4,start).some(({a,v})=>v==='Pause'||a.form==='no'||+a.discomfort>0||a.resumed||a.snapshot?.returning||a.snapshot?.rehab)
  if(!unsafe&&!strain(s,start-4,start-1,true).flagged.some(safetyFlag)&&!e.failed&&!e.pending&&!e.returning&&!needsReentry(s,start,0,recoveryGroup(t.name))){
   Object.assign(rule,{action:'Repeat',stage:prior,reason:'Current test retained. Repeat the previous workload with reserve.'})
  }
 }
 if(start!==17&&(!fresh||(lower&&!confirmed)||effortMismatch(base,fresh))){
  rule.doseTest={...base,bw:fresh?.bw||bodyAt(s,start)}
  if(fresh||compareTest(base,measured,s.c,false)<0){
   const label=a=>(a.kg?'+'+a.kg+' kg × ':'')+a.max+(t.seconds?' s':a.max===1?' rep':' reps')+(a.vest?' with +'+a.vest+' kg vest':'')
   rule.reason+=' Measured '+label(fresh||measured)+'. Keeping the earlier benchmark of '+label(base)+' for programming.'
  }
 }
 if(isWeightedPull({n:t.name})&&fresh?.max>0){
  if(fresh.max<4){
   const testBlocked=rule.reviewHold
   if(!['Hold','Reduce','Condition'].includes(rule.action)){
    Object.assign(rule,{action:'Repeat',stage:start===17?0:prior,preserveStage:true})
   }
   rule.doseTest={...base,bw:fresh.bw||bodyAt(s,start)}
   rule.reviewHold=true
   // Carry a verified lighter test into the next cycle independently of
   // the benchmark that still determines training. Ignore off-plan tests.
   const valid=!retestIssue(t,base,fresh,s,start-1)
   const kg=valid?pullRetestKg(s,start,fresh):null
   if(valid)rule.doseTest.nextTestKg=kg
   const suggestion=valid&&kg<fresh.kg?'Try a lighter test at +'+kg+' kg.':'Choose a lighter setup for the next test.'
   rule.reason='Fewer than four reps. '+suggestion+' '+(rule.action==='Repeat'&&!testBlocked?'Keep the previous benchmark.':rule.reason)
  }else if(fresh.max>8&&!rule.reviewHold&&!rule.formHold&&!rule.doseTest){
   const kg=pullRetestKg(s,start,fresh)
   rule.reason+=' Recorded '+fresh.max+' reps. Training uses 8.'+(kg>fresh.kg?' Next test · +'+kg+' kg.':' Keep the current test load within the station limit.')
  }
 }
 return rule
}
function blockDecision(s,t,start,fresh,comparison){
 if(fresh?.wallSlot&&!comparison.base?.wallSlot&&fresh.wallSlot===boxDay(t)&&fresh.wallDeficit===parseFloat(t.setup)&&fresh.max>=(fresh.wallSlot==='volume'?7:3)&&canSwitch(s,t,start))return {action:'Transition',reason:'Confirmed wall benchmark at the same deficit. Start with the wall-specific dose.',stage:0,adaptive:true,delta:null}
 const route=transitionRule(s,t,start,fresh,comparison)
 if(route)return route
 if(start===13)return {...fourthChoice(s,t,fresh),adaptive:true}
 const e=reviewEvidence(s,t,start),old=comparison.base
 const stable=plateauReview(s,t,start,fresh,e)
 if(stable)return stable
 const {delta}=comparison
 const previous=s.reviews?.[start-4]?.[t.key]?.stage??phase(start)-1
 const prior=previous>2?0:previous
 let stage=Math.min(phase(start),prior+1),action='Advance',reason=e.msg
 if(e.pause){action='Pause';stage=0}
 else if(fresh?.skip||(!fresh&&(!old||old.skip))){action='Skip';stage=0;reason='No active test. Leave this variation out.'}
 else if(e.failed){stage=5;action='Reduce';reason=e.msg}
 else if(e.slow||e.pending||(!e.good&&!fresh)){stage=prior;action='Repeat'}
 else if(fresh&&old&&boxDay(t)&&e.eligible&&fresh.vest>boxVest(s.c,t,old)&&fresh.max>=boxFloor(t,stage)){
  reason='Recovered work and a heavier test confirm the new working load. Keep the earned stage.'
 }
 else if(fresh&&old&&delta===null){stage=0;action='New setup';reason='Rebuild from the clean capacity of the new setup.'}
 else if(fresh&&!e.good){
 if(delta!==null&&delta>=0)reason='A fresh, recovered benchmark confirms at least the previous capacity.'
 else{stage=0;action='Rebuild';reason='Use the new benchmark to establish repeatable work before loading harder.'}
 }
 const older=s.reviews?.[start-4]?.[t.key]
 if(action==='Repeat'&&older?.action==='Repeat')reason+=' Two reviews held. Compare side videos and recovery. Remove optional work for a week and retest the easiest version you can repeat.'
 if(action==='Advance'&&delta===0)reason+=' The benchmark held steady. Compare speed and range before changing leverage.'
 return {stage,action,reason,delta}
}
function weightedWave(c,test,i,b,w,bw){
 const light=c.days===3&&i===1,heavy=i===c.days-1
 const role=light?'Light':heavy?'Strength':'Volume'
 const index=light?1:heavy?2:0
 const pct=[[80,70,85],[83,70,86],[86,72,88]][b][index]
 const raw=estimated(pullForPlan(test),c.kg)*pct/100-bw
 const increment=c.increment||2.5
 const added=+(Math.round(raw/increment)*increment).toFixed(2)
 const load=added>0?'+'+added+' kg':added<0?'Assist ~'+Math.abs(added)+' kg':'Bodyweight'
 const steps=[
 [[[4,4],[5,4],[4,5]],[[2,5],[2,6],[3,5]],[[4,2],[5,2],[4,3]]],
 [[[5,3],[6,3],[5,4]],[[2,4],[2,5],[2,6]],[[4,2],[5,2],[6,2]]],
 [[[5,2],[6,2],[5,3]],[[2,3],[2,4],[2,5]],[[4,1],[5,1],[3,2]]]
 ][b][index]
 return {role,load,pct,steps,added}
}
function skillWave(m,seconds,b){
 if(!b)return calibrated(m,seconds)
 const reps=f=>Math.max(1,Math.min(m-1,Math.floor(m*f)))
 if(seconds){
 const lo=reps(b===1?.6:.5),hi=reps(b===1?.65:.6)
 const sets=b===1?[4,5,4]:[3,4,5]
 return sets.map((s,k)=>[s,(k===2&&hi>lo?hi:lo)+'s']).map(([s,r],k)=>[k===2&&hi===lo&&b===1?6:s,r])
 }
 if(m===2)return (b===1?[4,5,6]:[3,4,5]).map(s=>[s,1])
 if(m===3)return b===1?[[3,2],[4,2],[5,2]]:[[3,1],[4,1],[3,2]]
 const a=reps(.5),z=Math.min(m-1,Math.max(a+1,reps(.65)))
 return b===1?[[4,a],[3,z],[4,z]]:[[3,reps(.4)],[4,reps(.4)],[3,a]]
}
function reviewWork(s,t,w,i,test,rule,stage){
 const p=phaseWork(s,t,w,i,test,stage)
 if(!rule?.performanceCut)return p
 // Older reviews stored 'load' for a decline confirmed by tests alone.
 if(rule.performanceCut!=='sets')return p
 return {...p,steps:p.steps.map(([sets,reps])=>[Math.max(1,sets-1),reps]),basis:p.basis+' · One set less after confirmed decline'}
}
function phaseWork(s,t,w,i,test,stage){
 const c=s.c
 if(isWeightedPull({n:t.name}))test=pullForPlan(test)
 if(test.wallSlot&&stage!==5)return wallDose(t,test,stage)
 if(stage===5){
 const base=phaseWork(s,t,w,i,test,0)
 const steps=base.steps.map(([sets,reps])=>[Math.max(1,sets-1),reps])
 return {...base,steps}
 }
 if(stage>=3)return easierWave(s,t,test,stage)
 if(isWeightedPull({n:t.name})&&test.kg&&test.max>0){
 const p=weightedWave(c,test,i,stage,w,bodyAt(s,w))
 return {...p,assist:p.added<0,note:p.role+' · '+p.load,basis:'+'+test.kg+' kg × '+test.max+' · '+p.pct+'% estimated total max',rir:p.role==='Light'?4:2}
 }
 let note=t.setup
 if(t.name==='Wall HSPU partials')note=wallGuide(s,test.depth??c.block)+(test.full?' · Full ROM confirmed':'')
 if(boxDay(t))return boxDose(s,t,w,test,stage)
 if(test.kg)note='+'+test.kg+' kg · Same setup'
 if(stage===2)note+=' · '+(t.seconds?'Exact line, fresh holds':'Fast intent, longer rests')
 if(stage===2&&test.max===2)note+=' · Hold singles until a new test confirms 3 clean reps'
 const steps=skillWave(test.max,t.seconds,stage)
 const basis='Test · '+test.max+(t.seconds?'s':' reps')+' · '+test.date
 return {steps,note,basis,rir:t.seconds?'–':test.max<5?1:2}
}
// An existing plan stays unchanged until its athlete opts in. A new cycle
// inherits an explicit choice, but never a previous session's time limit.
function effortGoals(c){
 if(c.adaptive||c.classic2)return false
 return c.push==='wall'&&c.p>=2||c.pull==='pullup'&&c.q===3
}
function effortLift(s,x){
 if(s.c.adaptive||s.c.classic2)return false
 if(x.n==='Weighted pull-up')return s.c.pull==='pullup'
 return s.c.push==='wall'&&s.c.p>=2&&['Wall HSPU partials','Box HSPU'].includes(x.n)
}
function trainingDayNumber(a){
 const d=a?.workoutDate
 if(typeof d!=='string'||!/^\d{4}-\d\d-\d\d$/.test(d))return null
 const ms=Date.parse(d)
 return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===d?ms/86400000:null
}
function twoTrainingWeeks(rows){
 return rows.some(({a,n})=>{
  const first=trainingDayNumber(a)
  return first!=null&&rows.some(r=>r.n!==n&&trainingDayNumber(r.a)!=null&&trainingDayNumber(r.a)-first>=7)
 })
}
function fullWork(a){
 const z=a?.snapshot
 if(!z?.s||!a.actual?.trim())return false
 const reps=a.actual.trim().split(/[, ]+/).map(Number)
 return reps.length>=z.s&&reps.slice(0,z.s).every((n,i)=>Number.isInteger(n)&&n>=targetAt(z,i))
}
// The checkbox recorded an explicit confirmation, not whether the work
// matched. Read the immutable prescription and the actual sets every time.
// Older summaries without a reference still require their original evidence.
function standardWork(a,strict=!!a?.snapshot?.reference){
 if(!a)return false
 if(strict)return !measuredSetsIssue(a,true,'exact')
 return !!a.standardSet&&!a.supportUsed&&!a.setupChanged&&a.speed!=='New setup'&&!a.importPending&&!/Per set ·/.test(a.notes||'')
}
function measuredAsPlanned(a){
 const x=a?.snapshot,m=x?.model
 if(!m||!standardWork(a))return false
 const value=m.kind==='depth'?a.modelValue:a.actualLoad??a.modelValue
 return !prescriptionIssue(a,value)&&+value===Math.abs(m.next)
}
function matchesSlot(x,z,bw=x.model?.bw){
 return z&&z.testKey===x.testKey&&z.n===x.n&&z.grip===x.grip&&z.handHeight===x.handHeight&&
  z.boxSetup===x.boxSetup&&z.model?.key===x.model?.key&&z.model?.partial===x.model?.partial&&
  z.model?.next===x.model?.next&&z.model?.bw===bw
}
function matchedExposures(s,w,x,logs,mode){
 const [first,second]=logs.map(trainingDayNumber)
 if(first==null||second==null||second-first<7||!x.model||x.model.bw!==bodyAt(s,w))return false
 if(s.evidenceVersion===2&&(!sameWorkSetup(...logs)||logs.some(a=>!recoveryConfirmed(a)||!a.snapshot?.reference)))return false
 return logs.every(a=>{
  const z=a?.snapshot
  // A step-up compares added load. Verify each model against the weight
  // recorded on that day. Effort-based dose adjustments still match totals.
  const bw=mode==='stepUp'&&s.evidenceVersion===2&&isWeightedPull(x)?z?.reference?.bw:x.model.bw
  return matchesSlot(x,z,bw)&&z.rir===x.rir&&z.note===x.note&&!z.modified&&!z.modification&&!z.returning&&!z.rehab&&
   !z.adjustment&&!z.originalTarget&&!z.model?.applied&&!a.shortRest&&!a.aux&&!a.easy&&!a.resumed&&
   a.joints==='ok'&&!+a.discomfort&&!highSymptoms(a)&&a.form==='yes'&&a.slow==='no'&&a.speed!=='Slower'&&
   a.complete==='yes'&&verdict(a)==='Progress'&&fullWork(a)&&measuredAsPlanned(a)
 })
}
// Compare the previous weeks of this exact slot. A different Box support,
// wall height or pulling load is useful history, but cannot prove more work.
function adjustFromLogs(s,w,days){
 const start=blockStart(w)
 if(w===start||recovery(w)||start!==activeStart(s)||
    returnStatus(s,'pull').mode||returnStatus(s,'push').mode)return
 const block=Object.entries(s.logs).filter(([id])=>parseInt(id)>=start&&parseInt(id)<w)
 if(block.some(([,a])=>a.joints!=='ok'||highSymptoms(a)||+a.discomfort>0||a.resumed||a.snapshot?.returning))return
 for(const [i,d] of days.entries()){
  if(s.readiness?.[w+'-'+i]&&s.readiness[w+'-'+i]!=='normal')continue
  for(const x of d.list){
   if(!x.id||!effortLift(s,x)||x.rir!==2||!x.s||!x.model||x.model.applied||x.light||x.paused||x.focus||
      x.returning||x.modification||x.projected||x.missingWeek||x.stage>2||x.untested||s.checks?.[x.id]||
      s.imported?.[x.id]||s.logs[x.id]||s.reviews?.[start]?.[x.testKey]?.action==='Reduce')continue
   const pull=x.n==='Weighted pull-up'
   if(pull&&(!loadOn(x)||!pullAllowed(s,w,loadOn(x))))continue
   const group=recoveryGroup(x.n)
   if(needsReentry(s,w,i,group))continue
   const logs=Array.from({length:w-start},(_,j)=>s.logs[(start+j)+'-'+x.track])
   const last=logs.at(-1),z=last?.snapshot
   if(!matchesSlot(x,z)||z.originalTarget||z.adjustment&&z.adjustment.kind!=='setup'||z.modified||z.modification||z.model?.applied||
      z.note!==x.note||z.rir!==x.rir||!fullWork(last)||last.complete!=='yes'||last.form!=='yes'||
      last.slow!=='no'||last.easy||last.resumed||last.shortRest||last.supportUsed||verdict(last)!=='Progress')continue
   const calibration=s.modelSettings?.[x.model.key]
   if(calibration?.enabled&&w>=(calibration.from||1))continue
   if(logs.some(a=>trainingDayNumber(a)==null||a.shortRest||a.easy||a.supportUsed||a.snapshot?.modified||
      a.snapshot?.returning||a.snapshot?.rehab||verdict(a)!=='Progress')||
      logs.length===2&&trainingDayNumber(last)-trainingDayNumber(logs[0])<7)continue
   const adjust=(kind,reason)=>{
    x.adjustment={kind,reason,base:dose(x),kg:loadOn(x)}
    x.basis=reason
   }
   if(!measuredAsPlanned(last)){
    if(s.evidenceVersion===2&&!measuredSetsIssue(last,true))continue
    const changed=last.setupChanged||!standardWork(last)&&last.notes?.trim()||
     last.modelValue!=null&&last.modelValue!==''&&+last.modelValue!==Math.abs(z.model.next)
    if(!pull&&changed&&z.s*+z.r<=x.s*+x.r&&+z.r<=+x.r&&(z.s!==x.s||z.r!==x.r)){
     const issue=measuredSetsIssue(last,true)||'Check the previous setup'
     adjust('setup','W'+(w-1)+' · '+issue+'. Repeat only if the original setup is comfortable.')
     x.s=z.s;x.r=z.r
    }else x.checkSetup=(s.evidenceVersion===2&&measuredSetsIssue(last,true))||
     (pull?'Confirm the grip, actual weight and assistance before progressing.':'Confirm the tested range, support and load before progressing.')
    continue
   }
   if(logs.length!==2||!matchedExposures(s,w,x,logs)||!logs.every(a=>reserveMeasured({a})&&a.snapshot.s>1))continue
   if(x.s>=3&&logs.every(a=>reserveDrop({a})&&a.firstRir!=='5+'&&+a.lastRir===1)){
    adjust('range','Reserve fell from 3+ to 1 twice. Rest fully. Stop after '+(x.s-1)+' sets at 2 RIR. Take the last set only with enough margin to keep 2 RIR.')
    x.minSets=x.s-1
   }else if(pull&&i===days.length-1&&logs.every(a=>a.firstRir==='1'&&a.lastRir==='1')){
    const kg=loadOn(x),step=Number(s.c.increment??2.5),next=+(kg-step).toFixed(2)
    if(!(step>=.25&&step<=10&&Number.isInteger(4*step)&&next>0&&pullAllowed(s,w,next)))continue
    adjust('load','Two strength sessions started and ended at 1 RIR. Try one step below +'+kg+' kg. Check for 2 RIR on set one.')
    x.note=x.note.replace('+'+kg+' kg','+'+next+' kg')
    x.loadKg=next
    const predicted=+(x.model.predicted+step/x.model.rate).toFixed(1)
    x.model={...x.model,next,predicted,trial:next,summary:'Effort adjustment · +'+next+' kg · Check the first set at 2 RIR'}
   }
  }
  if(d.list.some(x=>x.adjustment))d.time=sessionMinutes(d.list)
 }
}

// Estimate in tenths of a minute so an exact time boundary stays in budget.
// The upper set count is reserved even when the last set is conditional.
function sessionMinutes(list,tests=0){
 const rows=list.filter(x=>x.s>0&&!x.optionalOff&&!x.replaced)
 const work=rows.reduce((n,x)=>n+6*x.s+(x.s-1)*Math.round(10*x.rest),0)
 return 5*Math.ceil(((rows.length||tests?60:0)+work+tests*100)/50)
}
function sessionDuration(d){
 if(!d.list.some(x=>x.minSets))return d.time
 const low=sessionMinutes(d.list.map(x=>x.minSets?{...x,s:x.minSets}:x))
 return low<d.time?low+'–'+d.time:d.time
}
function dayHasWork(s,key){
 const match=id=>id.startsWith(key+'-')
 return Object.keys(s.logs||{}).some(match)||Object.keys(s.imported||{}).some(match)||
  Object.keys(s.checks||{}).some(id=>match(id)&&s.checks[id])||
  Object.values(s.benchmarks||{}).some(b=>!b.skip&&b.week+'-'+b.day===key)
}
function budgetAvailable(s,w,i,d){
 const ready=s.readiness?.[w+'-'+i]
 return !!(s.tests&&s.logs&&blockStart(w)===activeStart(s)&&!(s.c.classic2?classic2Recovery(s,w):recovery(w))&&(!ready||ready==='normal')&&
  !returnStatus(s,'pull').mode&&!returnStatus(s,'push').mode&&
  d.time&&d.list.every(x=>x.optionalOff||x.s&&!x.returning&&!x.paused&&!x.untested&&!x.modification&&!x.light))
}
function timeBudget(list,limit){
 const extras=list.filter(x=>x.slot&&(!x.adaptive||x.adaptiveRole==='isolation')&&x.auxId&&x.s&&!x.optionalOff)
 const core=sessionMinutes(list.filter(x=>!extras.includes(x)))
 if(core>limit)return {limit,omitted:[],over:core}
 // At most four accessory slots. Keep as many sets as fit, breaking ties
 // by original exercise order. Never remove a skill or a support exercise.
 let best=-1,omitted=[]
 for(let mask=0;mask<2**extras.length;mask++){
  const skip=extras.filter((x,j)=>!(mask&(1<<j)))
  const keep=list.filter(x=>!skip.includes(x))
  const sets=keep.reduce((n,x)=>n+x.s,0)
  if(sets>best&&sessionMinutes(keep)<=limit){best=sets;omitted=skip.map(x=>x.auxId)}
 }
 return {limit,omitted}
}
function setTimeBudget(s,w,i,limit){
 const key=w+'-'+i
 if(![0,30,45,60].includes(limit)||!Number.isInteger(w)||w<1||w>16||!Number.isInteger(i)||
    i<0||i>=s.c.days||blockStart(w)!==activeStart(s)||(s.c.classic2?classic2Recovery(s,w):recovery(w))||dayHasWork(s,key))return null
 const timeBudgets={...s.timeBudgets}
 delete timeBudgets[key]
 if(limit){
  const d=plan({...s,timeBudgets},w)[i]
  if(!budgetAvailable(s,w,i,d))return null
  timeBudgets[key]=timeBudget(d.list,limit)
 }
 return {...s,timeBudgets}
}
function applyTimeBudget(s,w,i,d){
 const key=w+'-'+i,rule=s.timeBudgets[key]
 if(![30,45,60].includes(rule?.limit)||recovery(w))return
 const started=dayHasWork(s,key)
 if(!started&&!budgetAvailable(s,w,i,d))return
 // Keep the omitted slots stable once the first exercise has been saved.
 const b=started?rule:timeBudget(d.list,rule.limit),names=[]
 for(const x of d.list){
  if(!x.slot||!x.auxId||!x.s||x.paused||x.returning||s.logs[x.auxId]||s.checks?.[x.auxId]||
     s.imported?.[x.auxId]||!Array.isArray(b.omitted)||!b.omitted.includes(x.auxId))continue
  names.push(x.n)
  x.optionalOff=true;x.s=0;x.r='Skip';x.rest=0
 }
 d.time=sessionMinutes(d.list)
 d.count=d.list.filter(x=>!x.optionalOff).length
 const limit=b.limit
 d.budget={limit,names,over:d.time>limit?(b.over||d.time):0}
}
function budgetNote(d){
 if(!d.budget)return ''
 const {limit,names,over}=d.budget
 if(over)return limit+' min available. Allow about '+over+' min for all main sets without extras. The full plan is unchanged. Keep full rests.'
 return limit+' min available. '+(names.length?'Omitted '+names.join(', ')+'. Main work and rest stay the same.':'The full session fits.')
}

function plan(s,w,forecast=false){
 if(s.c.classic2)return classic2Plan(s,w,forecast)
 if(s.c.adaptive)return adaptivePlan(s,w,forecast)
 if(!s.tests||!s.logs)return classicExtras(s.c)?bundle(s,w):priorPlan(s,w)
 const days=applyActions(s,w,basePlan(s,w,forecast))
 if(s.effortAdjustments===true)adjustFromLogs(s,w,days)
 offerStepUps(s,w,days)
 if(s.timeBudgets)days.forEach((day,i)=>applyTimeBudget(s,w,i,day))
 return days
}
// A weekly slot has two comparable exposures before its third loading day.
// Recheck the evidence every time the plan is rebuilt, including after edits.
function offerStepUps(s,w,days){
 const start=blockStart(w)
 if(w!==start+2||start!==activeStart(s)||
    returnStatus(s,'pull').mode||returnStatus(s,'push').mode)return
 const block=Object.entries(s.logs).filter(([id])=>blockStart(parseInt(id))===start)
 if(block.some(([,a])=>highSymptoms(a)||+a.discomfort>0||a.joints!=='ok'||a.form==='no'||a.resumed||
    a.snapshot?.returning||a.snapshot?.rehab||a.snapshot?.modification==='bridge'))return
 for(const d of days)for(const x of d.list){
  if(!x.testKey||!x.id||!x.track||!x.s||x.focus||!Number.isInteger(+x.r)||+x.r<=0||x.paused||x.light||x.untested||
     x.projected||x.returning||x.modification||x.adjustment||x.model?.applied||x.stage>2||s.logs[x.id]||
     s.checks?.[x.id]||s.imported?.[x.id]||s.reviews?.[start]?.[x.testKey]?.action==='Reduce')continue
  const logs=[s.logs[start+'-'+x.track],s.logs[(start+1)+'-'+x.track]]
  if(s.evidenceVersion===2&&(logs.some((a,i)=>evidenceIssue(s,null,a,start+i)||!standardWork(a,true))||!twoTrainingWeeks(logs.map((a,n)=>({a,n})))||!sameWorkSetup(...logs)))continue
  if(s.effortAdjustments===true&&effortLift(s,x)&&!matchedExposures(s,w,x,logs,'stepUp'))continue
  if(!logs.every(a=>{
   const z=a?.snapshot
   if(!z||a.speed==='New setup'||a.supportUsed||a.slow==='yes'||!/^([0-5]|5\+)$/.test(a.lastRir))return false
   if(z.model&&a.modelValue!=null&&a.modelValue!==''&&+a.modelValue!==Math.abs(z.model.next))return false
   return z.testKey===x.testKey&&z.n===x.n&&z.grip===x.grip&&z.boxSetup===x.boxSetup&&
    z.handHeight===x.handHeight&&!z.modified&&!z.modification&&!a.aux&&!a.easy&&a.form==='yes'&&
    a.complete==='yes'&&verdict(a)==='Progress'&&assessmentSignals(a).gap>=2
  }))continue
  const kg=loadOn(x),next=+(kg+(s.c.increment||2.5)).toFixed(2)
  const load=isWeightedPull(x)&&kg>0&&next>kg&&next<=200&&pullAllowed(s,w,next)?next:null
  const evidence=logs.map(a=>[a.snapshot.rir,a.lastRir,a.snapshot.s,a.snapshot.r,a.snapshot.note,a.actualLoad,a.modelValue,a.workoutDate])
  const key=JSON.stringify([x.testKey,x.s,x.r,x.rir,x.note,load,evidence])
  const saved=s.stepUps?.[x.id]
  const choice=saved?.key===key?saved.choice:null
  if(choice==='keep')continue
  const offer=x.stepUp={key,kg,load,reps:+x.r+1,base:dose(x),evidence:evidence.map(([target,last])=>last+' vs '+target)}
  if(choice!=='rep'&&!(choice==='load'&&load))continue
  x.originalTarget={s:x.s,r:+x.r,kg}
  if(choice==='load'){
   x.note=x.note.replace(/\+[\d.]+ kg/,'+'+load+' kg')
   x.loadKg=load
   if(x.model){
    const predicted=+(x.model.predicted-(load-x.model.next)/x.model.rate).toFixed(1)
    x.model={...x.model,next:load,predicted,summary:'Confirmed one-step increase · +'+load+' kg'}
   }
  }else x.r=offer.reps
  offer.accepted=choice
  x.basis='Confirmed step-up · This workout only · '+x.basis
 }
}
function chooseStepUp(s,id,key,choice){
 const [w,i,j]=id.split('-').map(Number)
 const offer=plan(s,w)[i]?.list[j]?.stepUp
 if(!offer||offer.key!==key||!['rep','load','keep','undo'].includes(choice)||choice==='load'&&!offer.load)return null
 const stepUps={...s.stepUps}
 if(choice==='undo')delete stepUps[id]
 else stepUps[id]={key,choice}
 return {...s,stepUps}
}
// Reduce total system mass by 7.5%, then round the added load to the
// available increment. Use the prescription, never a heavier actual set.
function reducedLoad(s,a,n,w,p){
 if(a.joints!=='ok'||a.importPending||a.limitReview||a.setupChanged||a.supportUsed||a.split||weightedMiss(a)!=='regular')return 0
 const x=a.snapshot,box=x.n==='Box HSPU',kg=+plannedLoad(x)
 const step=+(box?s.c.vestStep:s.c.increment)||2.5
 const bw=+(x.reference?.bw??x.model?.bw??bodyAt(s,n))
 if(!(kg>0&&bw>0&&step>0)||box&&s.c.fixedVest)return 0
 const next=(bw+kg)*.925-bodyAt(s,w)
 const units=Math.min(Math.round(next/step),Math.ceil(kg/step)-1,Math.floor(loadOn(p)/step))
 return +(Math.max(0,units)*step).toFixed(2)
}
function basePlan(s,w,forecast=false){
 if(s.c.classic2)return classic2Plan(s,w,forecast)
 if(s.c.adaptive)return adaptivePlan(s,w,forecast)
 const first=blockStart(w),b=phase(w),deload=recovery(w),preview=first>activeStart(s)
 const days=bundle(s,w),items=movements(s,w)
 if(classicExtras(s.c))prescribeAdaptiveSlots(s,w,forecast,days,items)
 const reservation={used:Object.values(s.tests?.[first]||{}).some(r=>r.change)||Object.entries(s.logs||{}).some(([id,a])=>{
  const m=a.snapshot?.model
  if(blockStart(parseInt(id))!==first||parseInt(id)>w||m?.kind!=='box')return false
  const t=items.find(z=>z.key===a.snapshot.testKey||z.tracks.includes(id.split('-').slice(1).join('-')))
  return t&&(+(a.actualLoad??a.modelValue??m.next)>boxVest(s.c,t,prescribedTest(s,w,t)))
 })}

 return days.map((d,i)=>{
 const ready=s.readiness?.[w+'-'+i]||'normal'
 const fatigue=ready==='light'
 const off=ready==='rest'
 if(deload||b===3)d.tips=[deload?'Cut sets and remove load. Reassess after recovery, on a separate fresh day.':'Follow the route shown for each lift. Keep the prescribed reserve.']
 if(fatigue||off)d.tips=[off?'Rest today. Resume when recovered.':'Use easy assistance, skip extras and stop before fatigue.']
 if(classicExtras(s.c)&&fatigue)d.tips=['Use easy assistance and fewer sets. Stop before fatigue.']
 if(d.list.some(x=>x.finalRir))d.tips.push(isolationCue)
 d.list=d.list.map(x=>{
 if(x.adaptive)return x
 if(!x.key){
 if(x.support){
 x.r=supportDose(x.n);x.s=deload||b===2?1:2;x.rir=x.r.includes('s')?'–':3
 x.note+=' · Easy assistance as needed'
 if(fatigue||off){x.s=0;x.r='Skip';x.untested=true;x.rest=0}
 return x
 }
 if(!/Lateral raise|Hammer curl|Cable pressdown|Ring push-up/.test(x.n))return x
 if(deload||fatigue||off)return null
 x.rir=/curl|push-up/i.test(x.n)?[3,2,2,2][(w-1)%4]:[3,2,1,2][(w-1)%4]
 if(b===2)x.s=Math.max(1,x.s-1)
 if(b===3&&items.some(t=>['Condition','Pause','Reduce','Hold'].includes(fourthRule(s,t).action))){x.s=2;x.rir=4}
 return x
 }
 const t=items.find(t=>t.key===x.key)
 const entry=s.logs[x.id],rule=b===3?fourthRule(s,t):s.reviews?.[first]?.[x.key]
 const test=rule?.doseTest||bench(s,w,t)
 if(!test||test.skip||rule?.action==='Skip'){
 x.s=0;x.r='Skip';x.untested=true;x.note='No active benchmark · Reassess when ready';x.rest=0;x.rir='–';x.testKey=x.key;delete x.id;return x
 }
 const stage=rule?.stage??b
 if(test.wallSlot)x.n=t.name
 const p=reviewWork(s,t,w,i,test,rule,stage)
 let missingWeek=0,level=0,completedLevel=0,held=false,reduce=rule?.action==='Reduce'&&!rule.performanceCut,paused=false,projected=preview,last='',reducedKg=0
 // A pain report applies across every day using the same tested movement.
 for(const row of historyFor(s,t,1,w+1)){
 if(row.n===w&&+row.tr.split('-')[0]>=i)continue
 if(row.v==='Pause')paused=true
 else if(row.a.resumed&&row.v==='Progress')paused=false
 }
 for(let n=Math.max(first,test.week||1);n<w;n++){
 const a=s.logs[n+'-'+x.track]
 if(!a&&(s.imported?.[n+'-'+x.track]||s.readiness?.[n+'-'+i])){held=true;level=completedLevel;continue}
 if(!a){
  if(stage===5||!forecast&&!preview){held=true;missingWeek=n;level=completedLevel}
  else if(!held&&!reduce){level=Math.min(2,level+1);projected=true}
  continue
 }
 missingWeek=0
 // A setup repeat used the preceding step. Progress from the work that
 // actually took place, even when the previous log is edited later.
 if(s.effortAdjustments===true&&a.snapshot?.adjustment?.kind==='setup'&&a.snapshot.testKey===x.key){
  const used=p.steps.findIndex(([sets,reps])=>sets===a.snapshot.s&&reps===a.snapshot.r)
  if(used>=0)level=Math.min(level,used)
 }
 completedLevel=level
 last=verdict(a,s,n+'-'+x.track)
 projected=preview
 held=last!=='Progress'||a.easy||a.resumed
 const easier=last==='Hold'&&easierSetIssue(a)
 if(easier)x.checkSetup=easier+'. Keep the same target.'
 else delete x.checkSetup
 if(s.evidenceVersion===2&&!held){
  const issue=evidenceIssue(s,t,a,n)
  if(issue){held=true;last='Hold';x.checkSetup=issue+'. Keep the last verified dose.'}
 }
 if(last==='Reduce'||last==='Pause'&&recoveryGroup(t.name)!=='pull'){
  reduce=true;level=0
  reducedKg=last==='Reduce'?reducedLoad(s,a,n,w,p):0
 }
 else if(last==='Progress'&&wasReduced(a)){reduce=false;held=true;level=0}
 else if(!held){if(!reduce)level=Math.min(2,level+1);reduce=false}
 }
 // Performance is track-local. An outstanding morning check holds a
 // shared lift at its last completed level without resetting other tracks.
 if(t.tracks.length>1&&historyFor(s,t,first,w+1).some(r=>(r.n<w||+r.tr.split('-')[0]<i)&&!r.a.joints)){
  level=Math.min(level,completedLevel)
 }
 let [sets,reps]=p.steps[level]
 const lighterLoad=reduce&&reducedKg>0&&!deload&&!fatigue
 x.steps=p.steps;x.testKey=x.key;x.rir=p.rir;x.basis=(b===3&&![3,4].includes(stage)?rule.action+' · ':'')+p.basis;x.note=p.note
 if(stage===2&&!deload)x.rest=Math.max(x.rest,4)
 if(deload||reduce||fatigue){
 sets=Math.max(1,Math.ceil(p.steps[0][0]/2))
 reps=p.steps[0][1]
 x.note='Easier range or assistance · No added load'
 x.basis=deload?'Deload':fatigue?'Low readiness':'Reduced after missed reps or form loss'
 if(lighterLoad){
  x.note=p.note.replace(/\+[\d.]+ kg/,'+'+reducedKg+' kg')
  x.basis='Fewer sets and a lighter load after missed reps'
 }
 x.rir=t.seconds?'–':4
 }
 x.s=sets;x.r=reps;x.paused=paused&&!entry
 if(paused&&returnStatus(s,recoveryGroup(t.name),w*10+i).event){paused=false;x.paused=false}
 if(paused||off){x.s=0;x.r=paused?'Hold':'Rest';x.note=paused?'Skip until comfortable and cleared to resume.':'Recovery day';x.rest=0;x.basis='';if(off)x.untested=true}
 x.projected=!entry&&projected
 x.status=entry?verdict(entry,s,x.id):paused?'Pause':lighterLoad?'Reduced load':reduce?'Easier variation':last==='Hold'?'Hold':last==='Repeat'?'Repeat':last==='Morning check'?'Awaiting recovery':''
 x.stage=stage;x.reason=rule?.reason||''
 x.missingWeek=missingWeek
 if(missingWeek&&!entry&&!deload&&!paused&&!off&&!reduce)x.status='Held · W'+missingWeek+' unlogged'
 if(t.name==='Wall HSPU partials')x.handHeight=test.depth<0?s.c.handHeight:0
 if(isWeightedPull(x))x.grip=safeGrip(test.grip)
 x.light=fatigue||reduce
 x.modification=deload?'deload':x.light?'reduced':p.assist?'assisted':stage===3||stage===4?'recovery':null
 if(rule?.focus&&rule.focus!=='none'&&!deload&&!paused&&!off){
  if(!x.light&&['support','range','bottom'].includes(rule.focus))x.modification=rule.focus
 }
 if(!off&&!entry&&wallLimitConflict(s,t,test)){
  x.s=0;x.r='Hold';x.untested=true;x.rest=0;x.note='Check hand height and usable wall limit in Goal settings before loading.';x.basis=''
 }else if(!entry){
  const path=returnStatus(s,recoveryGroup(t.name),w*10+i+1)
  if(path.mode&&!off){
   if(path.pending)holdExercise(x,'Finish the morning check before returning')
   else if(path.latest===w*10+i)holdExercise(x,'Recovery check first · No more related work today')
   else protectExercise(x,path)
  }
  else if(x.s&&!deload&&!off&&needsReentry(s,w,i,recoveryGroup(t.name))){
   x.s=1;x.r=t.seconds?'3s':1;x.rir=t.seconds?'–':4;x.light=true;x.modification='reduced'
   x.basis='First session back · Confirm recovery before regular work'
   x.note='Assisted re-entry · No added load'
  }else if(!rule?.performanceCut&&!applyPeak(s,t,test,x,w,i))recommendModel(s,t,test,x,w,i,reservation)
  if(x.s&&t.name==='Weighted dip'){
   x.dipSetup=s.c.dipSetup||''
   if(!dipAllowed(s,w,loadOn(x)))holdExercise(x,'Set your dip equipment and combined working limit in Goal settings.')
  }
  if(x.s&&boxDay(t)&&!vestAllowed(s,loadOn(x)))holdExercise(x,'Vest exceeds the saved limit · Check Box loads or retest lighter')
  if(x.s&&isWeightedPull(x)){
   if(x.grip==='Grip unconfirmed')holdExercise(x,'Confirm the tested grip in Goal settings')
   else if(!pullAllowed(s,w,loadOn(x)))holdExercise(x,'Check the station rating in Goal settings before loading')
   else if(test.grip)x.note+=' · '+x.grip
  }
  // Model calibration can replace the whole setup note. Attach the cue last.
  if(x.s&&!deload&&!paused&&!off&&!x.returning&&!['bridge','reduced','peak'].includes(x.modification)&&rule?.focus&&rule.focus!=='none'&&focusOptions[rule.focus]){
   x.focus=rule.focus
   x.note+=' · '+focusOptions[x.focus]
  }
  if(missingWeek&&x.s&&!deload&&!x.light)x.basis='Log W'+missingWeek+' or mark Rest to resolve · '+x.basis
 }
 if(x.n==='Box HSPU')x.boxSetup=s.boxSetup||''
 if(s.evidenceVersion===2&&!entry)x.reference=referenceSetup(s,t,x,w,test)
 if(entry?.snapshot){
 Object.assign(x,entry.snapshot)
 x.paused=false;x.status=verdict(entry,s,x.id)
 if(!entry.snapshot.basis)x.basis='Recorded workout'
 }
 return x
 }).filter(Boolean)
 d.time=off?0:sessionMinutes(d.list)
 return d
 })
}

const focusOptions={grip:'Keep the tested grip and watch for slipping',lockout:'Finish each rep under control without grinding',none:'Standard setup',line:'Check the first and last rep on video',bottom:'Pause briefly in a comfortable bottom position',speed:'Stop at the first clear slowdown',range:'Use assistance for full clean range',support:'Use more support and keep the same body line'}

function boxDay(t){return t.name==='Box HSPU'&&t.setup.includes('cm deficit')?(t.setup.includes('cm deficit · ')?'strength':'volume'):null}
function boxVest(c,t,a){return a?.vest??(boxDay(t)==='strength'?c.vest:c.volumeVest)??0}
function boxNote(t,v){return t.setup.split(' · ')[0]+' · '+(v?'+'+v+' kg vest':'Bodyweight')}
function boxPolicy(slot,stage){
 const strength=slot==='strength'
 const [low,high,rir]=(strength?[[4,5,2],[3,5,2],[3,4,2]]:[[6,8,3],[5,7,2],[4,6,2]])[stage]||[strength?3:5,strength?5:8,2]
 return {low,high,rir,min:strength?3:Math.min(low,5),reserve:2}
}
function boxFloor(t,stage){
 const p=boxPolicy(boxDay(t),stage)
 return p.min+p.reserve
}
function boxStage(s,t,w){
 const start=blockStart(w)
 return start===13?fourthRule(s,t).stage:s.reviews?.[start]?.[t.key]?.stage??phase(w)
}
// Earning a heavier test and fitting a step inside the rep range are
// independent requirements. Neither requires topping out at the new load.
function vestStepFor(t,stage,origin,capacity,rate,step,limit,earned){
 const {low,high,rir}=boxPolicy(boxDay(t),stage)
 const after=capacity-step/rate,estimate=origin+(capacity-low-rir)*rate
 const fits=stage<3&&step>0&&step<=2.5&&origin+step<=limit&&after>=low+rir-1e-8
 return {after,estimate,increase:fits&&(earned||capacity>high+rir)?step:0}
}
function boxTrial(s,t,w,a,eligible,liveReview=false){
 const stage=boxStage(s,t,w),p=boxDose(s,t,w,a,stage)
 const end=blockStart(w)+3
 const evidence=reviewEvidence(s,t,end+1)
 const route=transitionRule(s,t,end+1)
 const reserved=!liveReview&&movements(s,end).some((other,i)=>other.key!==t.key&&s.benchmarks?.[end+'-'+i]?.change)
 const unlocked=eligible&&evidence.eligible&&!reserved&&end!==12&&(!route||route.action==='Capacity')
 const spec=modelSpec(s,t,a)
 if(!spec||s.c.fixedVest||!vestAllowed(s,p.vest))return {...p,increase:0,cap:s.c.fixedVest?p.vest:Math.min(p.vest,s.c.vestLimit||0),stage,unlocked:false}
 const fit=fitModel(s,spec,end*10)
 const rate=fit.settings.enabled&&w>=(fit.settings.from||1)?fit.rate:p.rate
 // Qualify on the completed block, then price the trial for the next one.
 const targetStage=end===16?0:decision(s,t,end+1,null).stage
 const bw=bodyAt(s,end)
 const recent=fit.clean.filter(z=>!z.benchmark&&!z.cycle&&z.w>=blockStart(end)&&Math.abs(bw-z.bw)<=1)
 const forecast=rollingCapacity(a,spec.base,p.vest,0,rate,recent,end,false,bw)
 // Two completed standard sessions establish a lower bound even without
 // first-set RIR. Never infer extra reserve from the prescribed RIR.
 const demonstrated=historyFor(s,t,blockStart(end),end).filter(({a:r,v,n})=>{
  const x=r.snapshot
  if(!x||v!=='Progress'||(s.evidenceVersion===2?evidenceIssue(s,t,r,n):!standardWork(r)))return false
  const load=s.evidenceVersion===2?plannedLoad(x):specified(r.actualLoad)?+r.actualLoad:x.model?.next??0
  return !x.modified&&!x.modification&&!r.easy&&!r.resumed&&!r.light&&!x.light&&
   load===p.vest&&Math.abs(bw-(x.model?.bw??bodyAt(s,n)))<=1
 }).map(({a:r})=>Number(r.actual?.trim().split(/[, ]+/)[0]||r.snapshot.r)).filter(n=>n>0&&n<=20)
 const capacity=demonstrated.length>=2?Math.max(forecast,Math.min(...demonstrated.slice(-2))):forecast
 const step=vestStepFor(t,targetStage,p.vest,capacity,rate,s.c.vestStep||2.5,s.c.vestLimit||0,unlocked)
 const increase=unlocked?step.increase:0
 return {...p,...step,rate,increase,cap:p.vest+increase,stage,targetStage,unlocked}
}
function boxDose(s,t,w,a,stage=boxStage(s,t,w)){
 const c=s.c,heavy=boxDay(t)==='strength',{min,high:max,reserve}=boxPolicy(boxDay(t),stage),vest=boxVest(c,t,a)
 // A difference between blocks includes training adaptation. Never fit a
 // load response from those results. Accept explicit same-setup calibration.
 const key=heavy?'strengthRate':'volumeRate'
 const rate=Math.max(.5,Math.min(5,+c[key]||+c.kgPerRep||2.5))
 const step=c.vestStep||2.5,limit=c.fixedVest?vest:c.vestLimit||0
 const {estimate,increase}=vestStepFor(t,stage,vest,a.max,rate,step,limit,true)
 const drop=Math.ceil(Math.max(0,min+reserve-a.max)*rate/step)*step
 const work=c.fixedVest?vest:Math.max(0,vest-drop),capacity=Math.floor(a.max+(vest-work)/rate)-reserve
 const top=Math.max(min,Math.min(max,capacity)),assist=capacity<min
 const low=Math.max(min,top-1)
 let steps
 if(stage===2){
  // Use the confirmed load. At the rep floor, back off after the peak week.
  steps=top===min?[[3,min],[4,min],[3,min]]:[[3,low],[4,low],[4,top]]
 }else if(stage===1){
  steps=top===min?[[3,min],[4,min],[5,min]]:[[4,low],[4,top],[5,top]]
 }else if(top===min)steps=[[2,min],[3,min],[4,min]]
 else if(top===max)steps=[[3,low],[3,top],[4,top]]
 else steps=[[3,low],[4,low],[3,top]]
 const basis=(stage===2?'Intensification · Tested load · ':'')+(heavy?'Strength':'Volume')+' · '+min+'–'+max+' reps · '+a.max+' clean at +'+vest+' kg · '+rate+' kg/rep'+(c[key]?' · manual estimate':' · default estimate')
 return {steps,note:boxNote(t,work)+(assist?' · Use more foot support to keep 2 reps in reserve':''),basis,rir:2,increase,vest,rate,estimate,min,max,assist}
}

// Week 12 is a review, not a mandatory reset. Decide separately for each test.
function fourthChoice(s,t,fresh){
 const e=reviewEvidence(s,t,13),test=prescribedTest(s,12,t)
 const pick=(action,stage,reason)=>({action,stage,reason,delta:null})
 if(!test||test.skip)return pick('Skip',0,'No active benchmark.')
 if(e.pause)return pick('Pause',3,'Symptoms worsened. Leave this movement out until cleared to resume.')
 if(e.pending)return pick('Hold',5,'Finish recovery checks and review imported work before deciding.')
 const flags=strain(s,9,12,true).flagged
 const local=flags.filter(r=>t.tracks.includes(r.track))
 const bad=new Set(local.map(r=>r.w))
 if(bad.size>=2&&local.every(effortOrEasy)&&!e.failed&&!e.returning)return repeatStage(s,t,13,'Work completed with high effort or lighter days. Repeat with reserve.')
 if(bad.size>=2)return pick('Condition',3,'Training needed adjustment in '+bad.size+' different weeks. Use controlled, assisted work with extra reserve.')
 if(e.failed)return formReview(s,t,13,fresh,e)||pick('Reduce',5,'A missed target or form break calls for an easier return before rebuilding.')
 if(!e.good&&!e.returning&&!flags.some(safetyFlag)&&!needsReentry(s,13,0,recoveryGroup(t.name))&&bad.size===1&&historyFor(s,t,9,12).some(({a,v})=>v==='Repeat'&&a.complete==='yes'&&!+a.discomfort&&!a.easy&&!a.resumed))
  return pick('Repeat',0,'One hard week. Repeat the base prescription with reserve.')
 if(!e.good)return pick('Hold',5,e.slow?'A slower or modified session calls for a conservative start.':'Need two clean weeks and all required exposures. Start conservatively and earn increases with logged work.')
 const stable=plateauReview(s,t,13,fresh,e)
 if(stable)return stable
 return pick('Build',0,'At least two clean weeks with normal recovery. Rebuild volume from the latest test.')
}
function fourthRule(s,t){
 const saved=s.reviews?.[13]?.[t.key]
 if(saved?.adaptive||saved?.action==='Skip')return saved
 if(saved&&Object.keys(s.logs||{}).some(k=>parseInt(k)>=13))return {...saved,stage:3}
 const choice=transitionRule(s,t,13)||fourthChoice(s,t)
 if(!saved&&activeStart(s)<13&&!historyFor(s,t,9,13).length&&choice.action==='Hold'&&!reviewEvidence(s,t,13).pending)
  return {stage:0,action:'Projected build',reason:'Assumes a successful review. Confirm in week 12.'}
 return choice
}
function fourthName(s){
 if(!s.tests)return 'Conditioning'
 if(activeStart(s)<13)return 'Adaptive'
 const routes=[...new Set(movements(s).map(t=>fourthRule(s,t).action).filter(v=>v!=='Skip'))]
 return routes.length===1?routes[0]:'Adaptive'
}
function easierWave(s,t,test,stage){
 const condition=stage===3,capacity=stage===4,box=boxDay(t),m=test.max
 const title=condition?'Conditioning':capacity?'Capacity':'Conservative start'
 const label=box?t.setup.split(' · ')[0]+' · ':''
 let steps
 if(box){
  const min=box==='volume'?5:3,max=box==='volume'?8:5
  const reps=Math.max(min,Math.min(max, m-(condition?4:3)))
  steps=capacity?[[3,reps],[4,reps],[4,Math.min(max,reps+1)]]:[[2,reps],[3,reps],[3,Math.min(max,reps+1)]]
  if(reps===max)steps=[[2,reps-1],[3,reps-1],[3,reps]]
 }else if(t.seconds){
  const r=Math.max(1,Math.floor(m*(capacity?.5:.35)))
  steps=[[2,r+'s'],[3,r+'s'],[3,(r+1)+'s']]
 }else{
  const low=Math.max(1,Math.floor(m*(capacity?.6:.5)))
  steps=low===1?[[2,1],[3,1],[4,1]]:[[2,low],[3,low],[3,low+1]]
 }
 const note=label+(box?'Adjust foot support':t.name==='Wall HSPU partials'?'Raise the head target as needed':'Easier range or assistance')+' · No added load'+(condition?' · Controlled descent':'')
 return {steps,note,basis:title+' · Test '+m+(t.seconds?'s':' reps'),rir:t.seconds?'–':condition?4:3}
}

// Classifications describe exposures, never measured joint forces.
function classify(n=''){
 if(n==='Reverse fly')return ['Pull','Rear delts',['Shoulder']]
 if(!n)return ['Unknown','Unknown',[]]
 if(/overhead .*triceps/i.test(n))return ['Push','Triceps',['Shoulder','Elbow']]
 if(/pressdown/i.test(n))return ['Push','Triceps',['Elbow']]
 if(/curl/i.test(n))return ['Pull','Biceps',['Elbow','Wrist']]
 if(/lateral/i.test(n))return ['Push','Side delts',['Shoulder']]
 if(/row/i.test(n))return ['Pull','Rows',['Shoulder','Elbow']]
 if(/lever|pull|chin/i.test(n)&&!/heel pulls/i.test(n))return ['Pull','Vertical pull / lever',['Shoulder','Elbow','Wrist']]
 if(/hollow/i.test(n))return ['Core','Core',[]]
 return ['Push',/HSPU|handstand|pike|heel pulls/i.test(n)?'Vertical press':'Push / support',['Shoulder','Elbow','Wrist']]
}
function facts(s,start,end=start+3){
 return Object.entries(s.logs||{}).filter(([id])=>parseInt(id)>=start&&parseInt(id)<=end).map(([id,a])=>{
  const [w,i,j]=id.split('-').map(Number),n=a.snapshot?.n||'', [pattern,group,joints]=classify(n)
  const v=verdict(a,s,id),flag=setback(a,v)
  return {id,a,w,i,j,day:w+'-'+i,n,pattern,group,joints,v,flag,track:i+'-'+j,location:a.location||'',pain:+a.discomfort||0}
 }).sort((a,b)=>a.w-b.w||a.i-b.i||a.j-b.j)
}
function safetyFlag(x){
 return x.pain>0||x.a.form==='no'||x.v==='Pause'
}
function effortOrEasy(x){
 const {a,v}=x
 return a.complete==='yes'&&!safetyFlag(x)&&
 (v==='Repeat'||v==='Progress'&&(a.easy||a.light||a.snapshot?.light)&&!a.resumed&&!a.snapshot?.returning&&!a.snapshot?.rehab)
}
function strain(s,start,end=start+3,blockRule=false){
 const rows=facts(s,start,end),patterns=[]
 const main=new Set(blockRule?movements(s,start).flatMap(t=>t.tracks):[])
 const flagged=rows.filter(x=>{
  if(!x.flag||recovery(x.w))return false
  if(!blockRule||safetyFlag(x))return true
  if(x.a.aux||!main.has(x.track)||x.v==='Reduce'&&repOnly(x.a))return false
  // Retire resolved setbacks using the same evidence window as reviewEvidence.
  return new Set(rows.filter(y=>y.track===x.track&&y.w>x.w&&!recovery(y.w)&&!y.a.aux&&y.v==='Progress'&&!y.a.easy&&!y.a.resumed&&!y.a.snapshot?.returning&&!wasReduced(y.a)).map(y=>y.w)).size<2
 })
 const count=arr=>new Set(arr).size
 for(const pat of ['Push','Pull']){
  const bad=flagged.filter(x=>x.pattern===pat)
  if(blockRule&&bad.every(effortOrEasy))continue
  if((!blockRule||bad.some(safetyFlag)||count(bad.map(x=>x.w))>=2)&&count(bad.map(x=>x.day))>=2&&count(bad.map(x=>x.track+'-'+x.n))>=2)patterns.push(pat)
 }
 const areas=[]
 for(const joint of ['Shoulder','Elbow','Wrist','Other']){
  const related=rows.filter(x=>x.location===joint&&(x.pain>0||x.v==='Pause'))
  if(related.length)areas.push({joint,days:count(related.map(x=>x.day)),max:Math.max(...related.map(x=>x.pain)),movements:[...new Set(related.map(x=>x.n))]})
 }
 const widespread=(!blockRule||!flagged.every(effortOrEasy))&&(!blockRule||flagged.some(safetyFlag)||count(flagged.map(x=>x.w))>=2)&&count(flagged.map(x=>x.day))>=3&&['Push','Pull'].every(p=>flagged.some(x=>x.pattern===p))
 return {rows,flagged,patterns,areas,widespread}
}
function repeatStage(s,t,start,reason){
 const previous=s.reviews?.[start-4]?.[t.key]?.stage
 const stage=previous<=2?previous:0
 return {action:'Repeat',stage,reason,adaptive:true,preserveStage:true}
}
function plateauReview(s,t,start,fresh,e){
 if(!e.good||start<9)return
 const tests=Object.entries(s.tests||{}).filter(([w])=>+w<start).map(([,row])=>row[t.key]).filter(Boolean)
 if(fresh)tests.push(fresh)
 const last=tests.slice(-3).map(a=>isWeightedPull({n:t.name})?pullForPlan(a):a)
 if(last.length<3||!last.slice(1).every((a,i)=>a.max===last[i].max&&a.kg===last[i].kg&&compareTest(last[i],a,s.c,false)===0))return
 return {...repeatStage(s,t,start,'Stable tests and clean work. Keep the previous workload.'),delta:fresh?0:null}
}
// Only an isolated final loading-week form break can use a confirming retest.
function formRetestAllowed(s,t,start,e){
 if(!e.failed||e.pause||e.pending||e.returning||e.slow||s.peaks?.[start-4]?.key===t.key)return false
 const rows=historyFor(s,t,start-4,start)
 const breaks=rows.filter(r=>r.a.form==='no')
 if(breaks.length!==1||breaks[0].n!==start-2)return false
 return !rows.some(({a,v})=>+a.discomfort>0||highSymptoms(a)||v==='Pause'||a.resumed||a.snapshot?.returning||a.snapshot?.rehab)
}
function formReview(s,t,start,fresh,e){
 if(!fresh||!formRetestAllowed(s,t,start,e))return
 const {base,lower,delta}=reviewComparison(s,t,start,fresh)
 if(delta==null||lower)return
 return {...repeatStage(s,t,start,'One form break followed by a matching or better test. Repeat the previous workload with strict form.'),
  delta,formHold:true,doseTest:{...base,bw:fresh.bw||bodyAt(s,start)}}
}
function transitionRule(s,t,start,fresh,comparison=reviewComparison(s,t,start,fresh)){
 const e=reviewEvidence(s,t,start),old=comparison.base
 if(e.pause||fresh?.skip||(!fresh&&(!old||old.skip)))return null
 const select=(action,stage,reason)=>({action,stage,reason,adaptive:true,delta:comparison.delta})
 if(e.pending)return select('Hold',5,'Finish recovery checks before reviewing the next block.')
 const f=strain(s,start-4,start-1,true),pattern=classify(t.name)[0]
 const bad=f.flagged.filter(r=>t.tracks.includes(r.track))
 const joint=f.areas.find(x=>x.days>=2&&classify(t.name)[2].includes(x.joint))
 if(f.widespread)return select('Condition',3,'Push and pull work needed adjustments on at least three days. Rebuild with assistance and extra reserve.')
 const hardWeeks=new Set(bad.map(r=>r.w)).size>=2
 if(hardWeeks&&bad.every(effortOrEasy)&&!e.failed&&!e.returning&&!joint&&!f.patterns.includes(pattern))return repeatStage(s,t,start,'Work completed with high effort or lighter days. Repeat with reserve.')
 if(hardWeeks)return select('Condition',3,'This movement needed adjustments in two loading weeks. Use controlled, easier work.')
 if(!e.failed&&effortMismatch(comparison.base,fresh))return select('Hold',5,'Different test RIR. Keep the last comfortable dose and compare tests at the same effort before changing load.')
 if(e.failed)return formReview(s,t,start,fresh,e)||select('Reduce',5,'A form break or missed work with symptoms calls for an easier return.')
 if(!e.returning&&!joint&&(comparison.outside||comparison.confirmed)){
  const previous=s.reviews?.[start-4]?.[t.key]?.stage
  const stage=previous<=2?previous:0
  if(comparison.confirmed){
   const reason=comparison.difficulty?'Decline with missed reps or slowing. Remove one set per exposure.':'Two lower tests. Use the fresh benchmark with the usual sets and load steps.'
   return {...select('Reduce',stage,reason),performanceCut:comparison.difficulty?'sets':'benchmark'}
  }
  return select('Repeat',stage,'One lower test without supporting training evidence. Repeat the previous prescription.')
 }
 if(joint||f.patterns.includes(pattern))return select('Hold',5,joint?joint.joint+' symptoms on '+joint.days+' days. Check related exercises before adding stress.':pattern+' work slowed or needed adjustment across exercises. Hold progression and reassess.')
 return null
}
function asWall(t,a){
 if(!a?.wallSlot)return t
 return {...t,name:'Deficit wall HSPU',setup:a.wallDeficit+' cm deficit · '+a.wallSlot,wallSlot:a.wallSlot}
}
function canSwitch(s,t,start){
 if(s.c.push!=='wall'||!boxDay(t)||![5,9,17].includes(start)||parseFloat(t.setup)>wallCeiling(s)||!reviewEvidence(s,t,start).good)return false
 const wall=movements(s,start-1).find(x=>['Full-ROM wall HSPU','Wall HSPU partials'].includes(x.name))
 if(!wall||!reviewEvidence(s,wall,start).good||reviewEvidence(s,t,start).verified<2)return false
 if(wall.name==='Wall HSPU partials'&&reviewEvidence(s,wall,start).verified<2)return false
 const q=prescribedTest(s,start-1,wall)
 if(!q||q.skip||q.max<2||wall.name==='Wall HSPU partials'&&(q.depth??s.c.block)>0)return false
 if(transitionRule(s,wall,start)&&transitionRule(s,wall,start).action!=='Capacity')return false
 const choice=transitionRule(s,t,start)
 return !choice||choice.action==='Capacity'
}
function wallDose(t,a,stage){
 const volume=a.wallSlot==='volume',cap=Math.max(1,Math.min(volume?8:5,a.max-2)),low=Math.min(cap,Math.max(volume?5:1,cap-1))
 const easier=stage===3||stage===4
 const steps=easier?[[2,low],[3,low],[3,cap]]:cap===low?[[3,cap],[4,cap],[5,cap]]:[[3,low],[4,low],[3,cap]]
 return {steps,note:a.wallDeficit+' cm deficit · Back to wall · '+a.wallSlot+(easier?' · Reduce depth as needed':''),basis:'Wall test · '+a.max+' reps',rir:easier?4:2}
}
function supportsLog(x){return !x.key&&x.s>0&&(x.adaptive||accessoryIndex.has(x.n)||/Ring row|Box pike shrug|Hollow body hold|Protracted plank|Scapular push-up/i.test(x.n))}
function actionMatches(x,r,w,i){
 if(!(r.from<=w&&w<=r.until&&w*10+i>r.after))return false
 if(!x.s||x.untested||x.paused||x.light||x.modification==='peak'||x.support&&r.kind==='volume')return false
 if(r.target&&x.key!==r.target||r.name&&x.n!==r.name&&(!x.slot||x.slot!==accessoryIndex.get(r.name)?.slot)||r.pattern&&classify(x.n)[0]!==r.pattern||r.joint&&!classify(x.n)[2].includes(r.joint))return false
 return !!x.key||supportsLog(x)
}
function applyActions(s,w,days){
 // An open day can be revisited out of order. Never use an older date
 // to bypass a current pause or an assisted return on a later day.
 const latest={}
 for(const group of ['pull','push']){
  const path=returnStatus(s,group)
  if(path.mode)latest[group]=path.latest
 }
 for(const [i,d] of days.entries()){
  for(const [j,x] of d.list.entries()){
   const id=w+'-'+i+'-'+j,log=s.logs?.[id]
   const slot=accessoryIndex.get(x.n)?.slot
   if(!x.adaptive&&slot&&!x.key&&slot!=='chest'&&!isolationDay(s.c,i)&&!log&&!s.checks?.[id]&&!s.imported?.[id]){
    x.optionalOff=true;x.s=0;x.r='Skip';x.rest=0
    continue
   }
   if(slot&&!x.key&&!x.adaptive){
    x.slot=slot
    const option=accessorySlots[slot].choices[slotChoice(s,slot,i,w)]
    if(option&&x.n!==option[0]){
     x.n=option[0]
     x.note=(x.note.startsWith('Optional')?'Optional · ':'')+option[1]
    }
   }
   if(supportsLog(x)){
    x.auxId=id
    if(log?.snapshot){
     Object.assign(x,log.snapshot)
     if(implementLoad(x))x.note=x.note.replace(' · Bodyweight',' · Set weight')
     x.status=verdict(log,s,id)
    }
    const earlier=Object.entries(s.logs||{}).filter(([k,a])=>a.aux&&(a.snapshot?.n===x.n||slot&&accessoryIndex.get(a.snapshot?.n)?.slot===slot)&&(+k.split('-')[0]*10+(+k.split('-')[1])<w*10+i)).sort(([k],[m])=>k.localeCompare(m,'en',{numeric:true}))
    let paused=false
    for(const [,a] of earlier){if(verdict(a)==='Pause')paused=true;else if(a.resumed&&verdict(a)==='Progress')paused=false}
    if(paused&&!log&&!returnStatus(s,recoveryGroup(x.n),w*10+i).event){x.s=0;x.paused=true;x.r='Hold';x.note='Paused after symptoms · Resume only when cleared'}
   }
   const group=recoveryGroup(x.n)
   if(!log&&!s.checks?.[id]&&!s.imported?.[id]&&group&&latest[group]>w*10+i&&!x.untested){
    holdExercise(x,'Later symptoms reported · Review Recovery before related work')
    continue
   }
   if(!log&&!x.untested&&!x.key&&group&&x.s&&!(group==='push'&&x.adaptiveRole==='general'&&(x.returning||x.reentry))){
    const path=returnStatus(s,group,w*10+i+1)
    if(path.mode&&path.pending)holdExercise(x,'Finish the morning check before returning')
    else if(path.mode&&path.latest===w*10+i)holdExercise(x,'Recovery check first · No more related work today')
    else if(path.mode||needsReentry(s,w,i,group))holdExercise(x,'Held during '+group+' recovery · Review in Recovery')
   }
   if((s.c.classic2?classic2Recovery(s,w):recovery(w))||log)continue
   if(!x.adaptive&&slot&&x.s&&!x.paused)accessoryDose(s,x,w,i)
   if(!x.adaptive&&slot&&x.s&&!x.paused)accessoryProgress(s,x,w,i)
   const rules=(s.interventions||[]).filter(r=>actionMatches(x,r,w,i))
   if(!rules.length)continue
   if(x.adaptive){
    if(rules.some(r=>r.kind==='easy'))adaptiveLight(s,w,i,x,false,true)
    else if(rules.some(r=>r.kind==='cut')&&x.s>1){
     x.s--
     if(x.repsBySet)x.repsBySet=x.repsBySet.slice(0,x.s)
     if(x.classic2)for(const k of ['valuesBySet','setNotes','setupsBySet'])if(x[k])x[k]=x[k].slice(0,x.s)
     if(x.classic2)delete x.calibration
     x.modification='review'
    }else continue
    x.note+=' · Review adjustment'
    continue
   }
   if(slot&&rules.some(r=>r.kind==='cut'||r.kind==='easy')){x.r=x.range||x.r;setAccessoryLoad(x,rules.some(r=>r.kind==='easy')?null:x.previousKg);x.basis='Hold progression during reduced work'}
   const cut=rules.some(r=>r.kind==='cut'),easy=rules.some(r=>r.kind==='easy')
   if(easy){if(slot){x.r=x.range||x.r;x.basis='Review recovery week'}x.s=Math.ceil(x.s/2);x.note='Easier variation · No added load';x.rir=x.rir==='–'?'–':4;x.light=true}
   else if(cut){if(x.s<=1&&!rules.some(r=>r.cue))continue;x.s=Math.max(1,x.s-1)}
   else if(rules.some(r=>r.kind==='volume'))x.s+=1
   const cues=[...new Set(rules.map(r=>r.cue).filter(Boolean))]
   x.modification=easy?'easy':'review'
   x.note+=' · Review adjustment'+(cues.length?' · '+cues.join(' · '):'')
  }
  d.count=d.list.filter(x=>!x.optionalOff).length
  d.time=sessionMinutes(d.list)
 }
 return days
}

function workload(s,start){
 const weeks=[],all={}
 for(let w=start;w<start+4;w++){
  const totals={},sessions=new Set(),done=new Set(),sessionsDone=new Set()
  let planned=0,recorded=0,estimated=0
  const sessionsPlan=sessionWeek(s,w)
  const tests=sessionsPlan.flatMap(d=>d.benchmarks).filter(b=>!b.reason&&!b.record?.skip).length
  const practice=sessionsPlan.flatMap(d=>d.practice).reduce((n,x)=>n+x.s,0)
  for(const [i,d] of sessionsPlan.entries()){
   if(d.practice.length||d.benchmarks.some(b=>!b.reason&&!b.record?.skip))sessions.add(i)
   if(d.benchmarks.some(b=>b.record&&!b.record.skip))sessionsDone.add(i)
  }
  for(const [i,d] of sessionsPlan.entries())for(const [j,x] of d.list.entries()){
   if(!x.s||x.replaced||x.untested)continue
   const id=w+'-'+i+'-'+j,log=s.logs?.[id],checked=s.checks?.[id]
   const [pattern,group,joints]=classify(x.n)
   const reps=String(log?.actual||'').trim().split(/[, ]+/).filter(r=>+r>0)
   const count=reps.length||(checked||log?.complete==='yes'?x.s:0)
   const target=targetSets(x,log)
   planned+=target;sessions.add(i)
   if(log||checked){sessionsDone.add(i);done.add(id)}
   if(reps.length)recorded+=count
   else estimated+=count
   for(const key of [pattern,group,...joints]){
    const cell=totals[key]??={target:0,sets:0}
    cell.target+=target;cell.sets+=count
    all[key]=true
   }
  }
  weeks.push({w,totals,planned,tests,practice,recorded,estimated,scheduled:sessions.size,started:sessionsDone.size,entries:done.size})
 }
 return {weeks,keys:Object.keys(all)}
}
function proposalList(s,start,now=Date.now()){
 if(!s.tests||start!==activeStart(s)||facts(s,start).some(x=>!x.a.joints))return []
 const f=strain(s,start),options=[],prior=s.interventions||[]
 const latest=Math.max(start*10-1,...f.rows.map(x=>x.w*10+x.i),...Object.keys({...s.checks,...s.imported}).filter(k=>(s.checks?.[k]||s.imported?.[k])&&parseInt(k)>=start).map(k=>parseInt(k)*10+Number(k.split('-')[1])))
 const from=Math.max(start,Math.floor(latest/10),blockStart(s.week)===start?s.week:start),until=Math.min(16,start+3,from+2)
 const add=(code,title,why,rule)=>{
  const id=start+'-'+code,answer=s.choices?.[id]
  if(answer?.choice==='keep'||answer?.later>now||prior.some(r=>r.id===id))return
  const r={id,from,until,after:latest,title,why,...rule}
  const edits=actionPreview(s,r)
  if(edits.length)options.push({...r,edits})
 }
 if(f.widespread){
  add('reset','Take a lighter training week',s.c.adaptive?'Three or more disrupted training days across push and pull. Use the taper dose.':'Three or more disrupted training days across push and pull. Cut sets by roughly half and use easier unloaded variations.',{kind:'easy',until:Math.min(start+2,from+1)})
  return options
 }
 for(const area of f.areas.filter(x=>x.days>=2)){
  add(area.joint,'Reduce '+area.joint.toLowerCase()+' exposure',area.days+' days with reports across '+area.movements.join(', ')+'. Remove one set from related exercises, keeping at least one.',{kind:'cut',joint:area.joint})
 }
 for(const pattern of f.patterns){
  const name=pattern==='Push'?'Cable pressdown':'Hammer curl'
  add(pattern+'-extra','Trim '+(pattern==='Push'?'triceps':'biceps')+' volume','Multiple '+pattern.toLowerCase()+' exercises needed adjustment on separate days. Remove one accessory set per session first.',{kind:'cut',name})
  add(pattern,'Ease '+pattern.toLowerCase()+' workload','Repeated difficulty across related exercises. Remove one set per movement, keeping at least one.',{kind:'cut',pattern})
 }
 for(const t of movements(s,start)){
  const flags=f.flagged.filter(r=>t.tracks.includes(r.track))
  if(flags.length>=2&&!f.patterns.includes(classify(t.name)[0]))add('lift-'+t.key,'Trim '+t.name+' volume',flags.length+' difficult exposures in this block. Remove one set per session.',{kind:'cut',target:t.key})
 }
 return options.filter((x,i)=>options.findIndex(y=>y.id===x.id)===i)
}
function actionPreview(s,r){
 const next={...s,interventions:[...(s.interventions||[]),r]},edits=[]
 for(let w=r.from;w<=r.until;w++){
  if(recovery(w))continue
  const future=plan(next,w)
  plan(s,w).forEach((d,i)=>d.list.forEach((x,j)=>{
   const y=future[i].list[j]
   if(y.s!==x.s||y.note!==x.note)edits.push({w,day:d.day,n:x.n,from:x.s,to:y.s,reps:x.r,note:y.note})
  }))
 }
 return edits
}

// Keep the template and its track indices stable. Resolve only the accessory
// name and setup after the planner has selected the day's dose.
const accessorySlots={
 triceps:{label:'Triceps',choices:[
  ['Cable pressdown','Light resistance','Triceps Pushdown, Cable'],
  ['Overhead cable triceps extension','Cable · Face away from pulley','Triceps Extension, Cable'],
  ['Overhead dumbbell triceps extension','Dumbbell · Each side','Triceps Extension, Dumbbell']
 ]},
 delts:{label:'Side delts',choices:[
  ['Lateral raise','Dumbbell · Each side','Lateral Raise, Dumbbell'],
  ['Cable lateral raise','Low cable · Each side','Lateral Raise, Cable'],
  ['Seated dumbbell lateral raise','Seated · Each side','Lateral Raise, Dumbbell']
 ]},
 biceps:{label:'Biceps',choices:[
  ['Hammer curl','Each side · Only if comfortable','Hammer Curl, Dumbbell'],
  ['Cable bicep curl','Low cable · Only if comfortable','Bicep Curl, Cable'],
  ['Dumbbell bicep curl','Each side · Only if comfortable','Bicep Curl, Dumbbell']
 ]},
 chest:{label:'Chest',choices:[
  ['Ring push-up','Use floor if needed','Push Up'],
  ['Floor push-up','Hands on floor','Push Up'],
  ['Handle push-up','Stable handles · Comfortable depth','Push Up']
 ]}
}
const accessoryIndex=new Map(Object.entries(accessorySlots).flatMap(([slot,g])=>g.choices.map(([name,note,lift],index)=>[name,{slot,index,name,note,lift}])))
function slotChoice(s,slot,i,w){
 const changes=s.accessories?.[slot+'-'+i]||{}
 for(let week=w;week>=1;week--)if(changes[week]!=null)return changes[week]
 if(usesRangeSlots(s.c)){
  if(slot==='biceps')return i===1?0:2
  if(slot==='triceps'&&i===(s.c.days===2?1:2))return 1
 }
 return 0
}
function slotStart(s,i,j,w){
 for(let week=16;week>=w;week--){
  const id=week+'-'+i+'-'+j
  if(s.logs?.[id]||s.checks?.[id]||s.imported?.[id])return week+1
 }
 return w
}
function accessoryRows(s,week){
 const rows=[]
 bundle(s,1).forEach((d,i)=>d.list.forEach((x,j)=>{
  const slot=accessoryIndex.get(x.n)?.slot
  if(!slot||x.key||x.adaptive&&!x.slot||!x.adaptive&&slot!=='chest'&&!isolationDay(s.c,i))return
  let from=slotStart(s,i,j,week)
  while(from<=16&&((!s.c.adaptive&&!x.adaptive&&recovery(from))||['rest','light'].includes(s.readiness?.[from+'-'+i])))from++
  rows.push({slot,i,j,day:d.day,from,value:slotChoice(s,slot,i,from)})
 }))
 return rows
}
function setAccessory(s,row,value){
 const {slot,i,from}=row
 if(from>16||!accessorySlots[slot]?.choices[value]||value===row.value)return
 const timeline=((s.accessories??={})[slot+'-'+i]??={})
 for(const w of Object.keys(timeline))if(+w>=from)delete timeline[w]
 timeline[from]=value
}
function carryAccessories(s){
 return Object.fromEntries(Object.keys(s.accessories||{}).map(k=>{
  const [slot,i]=k.split('-')
  return [k,{1:slotChoice(s,slot,i,16)}]
 }))
}

function implementLoad(x){
 return !!x.slot&&x.slot!=='chest'&&!(x.light&&x.note?.includes('No added load'))
}
function setAccessoryLoad(x,kg){
 x.loadKg=kg??null
 x.note=(x.note.startsWith('Optional')?'Optional · ':'')+accessoryIndex.get(x.n).note+(kg?' · +'+kg+' kg':implementLoad(x)?' · Set weight':kg==null?'':' · Bodyweight')
}
function recordedAccessoryLoad(a){
 return !a.easy&&!a.resumed&&a.actualLoad!=null&&a.actualLoad!==''&&Number.isFinite(+a.actualLoad)&&+a.actualLoad>=0
}
function accessoryProgress(s,x,w,i){
 const [min,max]=String(x.r).split('–').map(Number)
 if(!max)return
 x.range=x.r
 const history=Object.entries(s.logs||{}).filter(([id,a])=>{
  const [week,day]=id.split('-').map(Number)
  return a.aux&&a.snapshot?.n===x.n&&week*10+day<w*10+i
 }).sort(([a],[b])=>a.localeCompare(b,'en',{numeric:true}))
 const a=history.at(-1)?.[1]
 x.basis='Log reps per set, weight and RIR to progress.'
 if(!a){if(implementLoad(x))x.note+=' · Set weight';return}
 const prior=history.slice().reverse().find(([,z])=>recordedAccessoryLoad(z))
 x.previousKg=prior?+prior[1].actualLoad:null
 setAccessoryLoad(x,x.previousKg)
 if(s.evidenceVersion===2&&(measuredSetsIssue(a,true)||!trainingDayNumber(a)||a.shortRest))return
 if(x.rir===4||a.easy||a.resumed||verdict(a)!=='Progress'||!a.complete||!a.form){
  x.basis='Hold progression until a clean, recovered session.'
  return
 }
 const reps=String(a.actual||'').trim().split(/[, ]+/).map(Number)
 const sets=+a.snapshot.s,kg=Number(a.actualLoad)
 if(!sets||reps.length!==sets||!reps.every(n=>Number.isInteger(n)&&n>=min)||a.actualLoad==null||a.actualLoad===''||!Number.isFinite(kg)||kg<0||a.lastRir==null||a.lastRir==='')return
 const target=+a.snapshot.rir||2,spare=parseInt(a.lastRir)
 if(!Number.isFinite(spare))return
 const floor=Math.min(...reps),up=floor>=max&&spare>=target
 const step=Math.max(.25,Math.min(10,+a.loadStep||1))
 const load=up?+(kg+step).toFixed(2):kg
 if(load>300)return
 const next=up?min:Math.min(max,floor+(spare>=target?1:0))
 x.r=next===max?max:next+'–'+max
 setAccessoryLoad(x,load)
 x.basis=(up?'All sets at ceiling. Increase by '+step+' kg and restart':spare<target?'Repeat with more reserve':'Build toward '+max+' reps per set')+' · Range '+x.range
}

// Difficulty rises with added mass or deficit. Above-floor head targets
// use negative centimetres. Pull observations compare total system mass.
function modelSpec(s,t,a){
 const spec=modelParameters(s,t,a)
 if(spec&&s.evidenceVersion===2){
  // The key identifies a lift and its policy. Individual observations can
  // only calibrate a verified series with the same physical setup.
  const n=a.wallSlot?'Deficit wall HSPU':t.name
  spec.context=testEvidenceIssue(t,a)?'':skillSignature(n,setupForRead(n,a.setupValues,a),true)
 }
 return spec
}
function modelParameters(s,t,a){
 if(!a||a.skip||t.seconds)return
 const c=s.c,slot=boxDay(t)
 if(slot)return {key:'box-'+slot+'-'+parseFloat(t.setup),kind:'box',unit:'kg',name:t.setup.split(' · ')[0]+' box · '+slot,prior:c[slot+'Rate']||c.kgPerRep||2.5,base:boxVest(c,t,a),step:c.vestStep||2.5,limit:c.vestLimit||0}
 if(t.name==='Wall HSPU partials'||a.wallSlot){
  if(!a.wallSlot&&a.depth<0)return {key:'wall-primary',kind:'depth',unit:'cm',name:'Wall · main deficit',prior:1,base:-a.depth,step:1,limit:wallCeiling(s),partial:false,primary:true}
  const partial=!a.wallSlot
  return {key:partial?'wall-floor':'wall-'+a.wallSlot,kind:'depth',unit:'cm',name:partial?'Wall · head target':'Wall deficit · '+a.wallSlot,prior:1,base:partial?-(a.depth??c.block):a.wallDeficit,step:1,limit:partial?0:a.wallDeficit,partial}
 }
 if(s.c.classic2&&t.name==='Weighted dip'&&a.kg>=0)return {key:'dip-'+(a.dipSetup||c.dipSetup),kind:'dip',name:t.name,unit:'kg',prior:Math.min(8,((a.bw||c.kg)+a.kg)/30),base:a.kg,step:c.increment||2.5,limit:200}
 if(isWeightedPull({n:t.name})&&(a.kg>0||s.c.classic2&&a.kg===0))return {key:t.name+' '+(a.grip||'unconfirmed'),kind:'pull',name:t.name+' · '+(a.grip||'grip unconfirmed'),unit:'kg',prior:+Math.min(8,((a.bw||c.kg)+a.kg)/30).toFixed(2),base:a.kg,step:c.increment||2.5,limit:200}
}
function wallLimitConflict(s,t,a){
 if(a?.skip)return false
 if(t.name==='Wall HSPU partials'&&a?.depth<0)return -a.depth>wallCeiling(s)||a.handHeight!=null&&a.handHeight!==s.c.handHeight
 if(!a?.wallSlot)return false
 if(a.wallDeficit>wallCeiling(s))return true
 const limit=s.modelSettings?.['wall-'+a.wallSlot]?.limit
 return limit!=null&&a.wallDeficit>limit
}
function observationReason(a,w,strict=!!a.snapshot?.reference){
 if((a.snapshot?.classic2?w===15||[4,8,16].includes(w):recovery(w))||highSymptoms(a)||a.easy||a.resumed||a.snapshot?.modified||a.snapshot?.modification)return 'Recovery or modified work'
 if(!a.joints)return 'Recovery pending'
 if(a.joints!=='ok'||+a.discomfort>0)return 'Joint feedback'
 if(a.form!=='yes'||((a.slow!=='no'||a.speed==='Slower')&&!a.cleanFirst))return 'Form or speed'
 if(!['yes','no'].includes(a.complete))return 'Missing outcome'
 if(stepUpOutcome(a)==='Hold')return a.snapshot?.originalTarget?'Optional attempt below original target':'Miss at extra weight'
 if(strict){
  const issue=measuredSetsIssue(a,true,'exact')
  if(issue)return issue
  if(!recoveryConfirmed(a))return 'Confirm recovery on a later date'
 }else if(!standardWork(a))return 'Setup or assistance unconfirmed'
 if(!a.actual?.trim()||a.firstRir==null||a.firstRir===''||!Number.isInteger(+a.firstRir)||+a.firstRir<0||+a.firstRir>4)return 'Missing first set or RIR'
 if(a.modelValue==null||a.modelValue===''||!Number.isFinite(+a.modelValue)||+a.modelValue<0)return 'Missing load or depth'
 const n=+a.actual.trim().split(/[, ]+/)[0]
 if(!Number.isInteger(n)||n<1||n>20)return 'Outside model range'
 return ''
}
function benchmarkCapacity(r){
 const reserve=Number(r.testRir)
 return +r.max+(Number.isInteger(reserve)&&reserve>=0&&reserve<=4?reserve:0)
}
function benchmarkRecord(s,t,w,result,previous){
 const record={...result,week:w,mode:'test',skip:false,stamp:previous?.stamp||new Date().toISOString()}
 record.point=testPoint(s,t,record,w)
 return record
}
function testPoint(s,t,r,w){
 if(s.evidenceVersion===2&&r&&retestIssue(t,prescribedTest(s,w,t),r,s,w))return null
 if(isWeightedPull({n:t.name})){
  if(r?.max<4)return null
  r=pullForPlan(r)
 }
 if(!r?.confirmed||r.skip||r.testRir==null||r.testRir===''||!Number.isInteger(+r.testRir)||+r.testRir<0||+r.testRir>4||!r.date||!(r.max>0&&r.max<=20))return null
 const spec=modelSpec(s,t,r)
 if(!spec||spec.kind==='pull'&&!r.grip||wallLimitConflict(s,t,r))return null
 return {key:spec.key,context:spec.context,value:spec.base,capacity:benchmarkCapacity(r),bw:r.bw||bodyAt(s,w),day:w*10+9,w,date:r.date,stamp:r.stamp,benchmark:true,reason:''}
}
function trainingPoints(s,before=170){
 const out=[]
 for(const [id,log] of Object.entries(s.logs||{})){
  const a=log.snapshot?.classic2&&log.calibration?classic2Observation(log):log
  const [w,i]=id.split('-').map(Number),m=a.snapshot?.model
  if(!m||a.snapshot.primer||w*10+i>=before)continue
  const match=a.snapshot?.testKey||(!a.snapshot?.modification&&s.c&&s.reviews?.[blockStart(w)]?movements(s,w).find(t=>t.tracks.includes(id.slice(id.indexOf('-')+1)))?.key:null)
  const focus=s.reviews?.[blockStart(w)]?.[match]?.focus
  const reason=m.kind==='box'&&a.snapshot.boxSetup!=null&&a.snapshot.boxSetup!==(s.boxSetup||'')?'Box setup changed':(['support','range','bottom'].includes(focus)?'Modified work':observationReason(a,w,s.evidenceVersion===2))||
   (!Number.isFinite(Date.parse(a.workoutDate||a.date))?'Confirm workout date':''),value=m.partial?-Number(a.modelValue):Number(a.modelValue)
  const capacity=Number(a.actual?.trim().split(/[, ]+/)[0])+Number(a.firstRir)
  out.push({key:m.key,context:a.sets?.[0]?.setup?skillSignature(a.snapshot.n,a.sets[0].setup,true):undefined,reason,value,capacity,bw:m.bw,day:w*10+i,w,id,date:a.workoutDate||a.date||'',stamp:a.loggedAt||'',track:id.slice(id.indexOf('-')+1),error:reason?null:+(capacity-(m.predicted+(m.next-value)/m.rate)).toFixed(1)})
 }
 for(const [id,b] of Object.entries(s.benchmarks||{})){
  if(!b.confirmed||b.skip||b.cluster)continue
  let point=b.point
  // Older Quick log retests cached a null point solely for a missing checkbox.
  if(s.evidenceVersion===2){
   const [w,i]=id.split('-').map(Number)
   if(![4,8,16].includes(w)||w*10+9>=before||!specified(b.testRir))continue
   const t=movements(s,w)[i]
   point=t&&testPoint(s,t,b,w)
  }
  if(point&&point.day<before)out.push({...point,id})
 }
 return out.sort((a,b)=>a.day-b.day)
}
function carryModels(s){
 const past=[...(s.modelHistory||[]),...trainingPoints(s).filter(p=>!p.reason).map(p=>({...p,cycle:(s.modelCycle||0)+1}))]
 return {athleteMemory:carryWeakMemory(s),modelHistory:past.slice(-240),modelCycle:(s.modelCycle||0)+1,modelSettings:Object.fromEntries(Object.entries(s.modelSettings||{}).map(([k,v])=>[k,{...v,from:1}]))}
}
function pairWindow(spec){return spec.kind==='pull'?14:21}
function fitModel(s,spec,before=170){
 const settings=s.modelSettings?.[spec.key]||{}
 const rows=[...(s.modelHistory||[]),...trainingPoints(s,before)].filter(p=>p.key===spec.key&&(!settings.since||p.stamp>settings.since))
 // Submission time is only for reset boundaries. Unknown workout dates
 // retain their audit trail but cannot contribute to a time-based fit.
 const clean=rows.filter(p=>!p.reason&&Number.isFinite(Date.parse(p.date))&&
  (s.evidenceVersion!==2||matchingContext(p.context,spec.context)&&trainingDayNumber({workoutDate:p.date})!=null))
  .sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)||a.day-b.day).slice(-50)
 const adjusted=p=>p.value+(['pull','dip'].includes(spec.kind)?p.bw:0)
 const prior=spec.prior,unit=spec.step||1,used=new Set(),pairs=[]
 const latest=Date.parse(clean.at(-1)?.date)
 const age=p=>(latest-Date.parse(p.date))/86400000
 for(let j=clean.length-1;j>0;j--){
  if(used.has(j))continue
  const b=clean[j]
  for(let i=j-1;i>=0;i--){
   const a=clean[i],days=age(a)-age(b)
   if(days>pairWindow(spec))break
   if(used.has(i)||a.cycle!==b.cycle||a.day===b.day||s.evidenceVersion===2&&days<=0||Math.abs(a.bw-b.bw)>1)continue
   const x=(adjusted(b)-adjusted(a))/unit
   if(!Number.isFinite(x)||Math.abs(x)<1e-8||a.value===b.value)continue
   // Keep zero and negative capacity differences. Pair selection never uses y.
   pairs.push({x,y:a.capacity-b.capacity,weight:2**(-age(b)/84-days/28)})
   used.add(i);used.add(j);break
  }
 }
 // Ridge on reps per equipment step, centred on the prior. One step
 // corresponds to the same amount of prior information in any units.
 const beta0=unit/prior,lambda=2
 let xx=0,xy=0,leverage2=0,sumW=0,w2xx=0
 for(const {x,y,weight} of pairs){
  const info=weight*x*x
  xx+=info;xy+=weight*x*y;leverage2+=info*info
  sumW+=weight;w2xx+=weight*info
 }
 const raw=(xy+lambda*beta0)/(xx+lambda)
 const weak=xx===0||xy<=0||raw<beta0*.25
 const learned=weak?prior:+Math.max(.25,prior*.5,Math.min(10,prior*3,unit/raw)).toFixed(2)
 const effective=leverage2?xx*xx/leverage2:0
 const residual=pairs.reduce((n,p)=>n+p.weight*(p.y-raw*p.x)**2,0)
 // Weighted residual df = trace((I-H)' W (I-H)), H = x x' W / (xx+lambda).
 // One prior residual stabilises tiny samples. Keep leverage concentration
 // separate from the noise estimate and shrinkage of the fitted slope.
 const denom=xx+lambda
 const residualDf=Math.max(0,sumW-(2-xx/denom)*w2xx/denom)
 const variance=(1+residual)/(1+residualDf)
 const uncertainty=Math.sqrt(variance/denom)
 const recent=clean.filter(r=>!r.cycle&&age(r)<=42)
 const errors=recent.filter(r=>Number.isFinite(r.error)).map(r=>Math.abs(r.error))
 const mae=errors.length?+(errors.reduce((a,b)=>a+b,0)/errors.length).toFixed(1):null
 const strength=errors.length>=6&&mae<=1?'High':errors.length>=2&&mae<=2?'Medium':'Low'
 const confidence=weak?'Low':effective>=5&&xx>=6&&uncertainty<raw*.35&&mae!=null&&mae<=1.5?'High':effective>=1.8&&xx>=1&&uncertainty<raw?'Medium':'Low'
 return {rows,clean,pairs:pairs.length,learned,rate:+settings.override||learned,mae,confidence,strength,settings,effective,weak,uncertainty,residualDf}
}
function modelTarget(t,x,stage){
 const slot=boxDay(t)||t.wallSlot
 if(slot){const p=boxPolicy(slot,stage);return [p.low,p.high,p.rir]}
 if(isWeightedPull({n:t.name}))return [Math.min(...x.steps.map(z=>z[1])),Math.max(...x.steps.map(z=>z[1])),+x.rir]
 return [1,3,Math.max(1,+x.rir||2)]
}
function rollingCapacity(a,base,origin,offset,rate,recent,w,pull,bw){
 const testCapacity=benchmarkCapacity(pull?pullForPlan(a):a)+(base-origin-offset)/rate
 let sum=0,weights=0
 for(const p of recent.slice(-5)){
  const k=.65**(w-p.w)
  sum+=k*(p.capacity+(p.value-origin+(pull?p.bw-bw:0))/rate);weights+=k
 }
 return (testCapacity+sum*2)/(1+weights*2)
}
function recommendModel(s,t,a,x,w,i,reservation={}){
 const spec=modelSpec(s,t,a)
 if(!spec||x.stage==null||x.stage>2||!x.s||x.light||recovery(w)||x.paused||x.untested||/Assist ~/i.test(x.note))return
 const before=w*10+i,bw=bodyAt(s,w),fit=fitModel(s,spec,before),{rate,settings}=fit
 let [low,high,rir]=modelTarget(t,x,x.stage),goal=(low+high)/2+rir
 const pull=spec.kind==='pull',depth=spec.kind==='depth'
 const base=spec.base,offset=pull?bw-(a.bw||bw):0
 const prescribed=depth?base:+(x.note.match(/\+([\d.]+) kg/)?.[1]||0)
 const recent=fit.clean.filter(p=>!p.benchmark&&!p.cycle&&p.w>=(a.week||1)&&w-p.w<=3&&Math.abs(bw-p.bw)<=1)
 const last=recent.filter(p=>p.track===x.track).at(-1)
 const origin=depth||spec.kind==='box'&&s.c.fixedVest?prescribed:last?.value??prescribed
 const capacity=rollingCapacity(a,base,origin,offset,rate,recent,w,pull,bw)
 const policy=boxDay(t)&&boxPolicy(boxDay(t),x.stage)
 if(policy&&capacity<low+rir){
  low=policy.min;rir=policy.reserve;goal=Math.max(low,Math.min(high,capacity-rir))+rir
 }
 const ideal=origin+(capacity-goal)*rate
 const cap=depth&&!spec.partial&&!spec.primary?Math.min(settings.limit??base,wallCeiling(s)):policyLimit(s,spec)
 const floor=spec.partial?-40:0,step=spec.step
 const clamped=Math.max(floor,Math.min(cap,ideal))
 const earned=policy&&reviewEvidence(s,t,w,blockStart(w)).eligible
 const vestStep=policy&&vestStepFor(t,x.stage,origin,capacity,rate,step,cap,earned)
 const direction=capacity<low+rir?-1:(policy?vestStep.increase>0:capacity>high+rir)?1:0
 const candidate=+(origin+direction*step).toFixed(2)
 const permitted=direction<0||(policy?vestStep.increase>0:step<=2.5&&candidate<=cap&&capacity-step/rate>=low+rir)
 const next=+(!depth&&direction&&permitted&&candidate>=floor&&candidate<=cap?candidate:origin).toFixed(2)
 const predicted=+(capacity+(origin-next)/rate).toFixed(1)
 const previous=historyFor(s,t,1,w+1).filter(r=>r.n*10+Number(r.tr.split('-')[0])<before)
 const changedSetup=reservation.used||s.c.fixedVest&&policy
 const conflicts=!!policy&&(s.c.fixedVest&&direction!==0||changedSetup&&direction>0)
 const priorTrack=previous.filter(r=>r.tr===x.track).at(-1)
 const missing=priorTrack&&priorTrack.n>=(a.week||1)&&(!last||last.id!==priorTrack.n+'-'+priorTrack.tr)&&!recovery(priorTrack.n)
 const repeatDose=priorTrack&&priorTrack.n>=blockStart(w)&&missedWork(priorTrack.a)&&priorTrack.v!=='Reduce'
 const insufficient=s.evidenceVersion===2&&direction>0&&!proofFor(s,t,previous.filter(r=>r.n>=blockStart(w)&&!recovery(r.n))).eligible
 const blocked=insufficient||repeatDose||x.modification||conflicts||x.missingWeek&&direction>0||missing&&direction>0||previous.some(r=>!r.a.joints)||previous.slice(-1).some(r=>r.v!=='Progress'||r.a.easy||r.a.resumed)||
  Object.keys(s.imported||{}).some(k=>parseInt(k)<=w&&t.tracks.includes(k.split('-').slice(1).join('-')))||s.checks?.[x.id]||s.imported?.[x.id]||
  (s.interventions||[]).some(r=>actionMatches(x,r,w,i))
 const ok=!blocked&&next<=cap&&next>=floor&&predicted>=low+rir&&(!pull||!!a.grip)
 const applied=!!settings.enabled&&ok&&(s.evidenceVersion!==2||!!spec.context)&&w>=(settings.from||1)
 if(applied&&policy&&next>origin)reservation.used=true
 const protect=!x.modification&&!depth&&!!settings.enabled&&w>=(settings.from||1)&&!applied&&!s.checks?.[x.id]&&!s.imported?.[x.id]&&last&&(origin<prescribed||policy&&origin>prescribed&&changedSetup&&priorTrack?.v==='Progress'&&origin<=cap&&!missing)
 const priorDose=repeatDose&&priorTrack.a.snapshot
 const keep=priorDose?.model?.key===spec.key&&!x.modification&&priorDose.model.next>=floor&&priorDose.model.next<=cap
 const target=keep?priorDose.model.next:applied?next:protect?origin:prescribed
 if(keep){x.r=priorDose.r;x.s=priorDose.s;x.rir=priorDose.rir}
 const forecast=+(capacity+(origin-target)/rate).toFixed(1)
 const format=v=>spec.partial?Math.abs(v)+' cm head target':depth?v+' cm deficit':'+'+v+' kg'
 const estimate=+(Math.max(floor,Math.min(spec.partial?0:depth?60:200,ideal))).toFixed(2)
 const summary=low+'–'+high+' reps at '+rir+' RIR · Estimate '+format(estimate)+' · '+(depth&&direction>0?'Keep tested depth until block review':conflicts?'Keep the newly tested setup':missing&&direction>0?'Confirm a fresh first set before increasing':blocked?'Hold calibration':pull&&!a.grip?'Confirm grip at retest':!ok?'Check assistance or use an easier setup':(applied?'Using ':'Next trial ')+format(next))+(clamped!==ideal?' · Setup limit':'')
 x.model={key:spec.key,bw,partial:spec.partial,kind:spec.kind,rate,next:target,predicted:forecast,trial:next,estimate,summary,applied,high}
 if(applied){
  const reps=Math.max(low,Math.min(high,Math.floor(predicted-rir)))
  x.r=Math.min(reps,Math.max(low,+x.r))
  x.rir=rir
  x.steps=x.steps.map(([n,r])=>[n,Math.min(reps,Math.max(low,+r))])
 }
 if(keep||applied||protect){
  if(depth)x.note=x.note.replace(/^[\d.]+ cm (head target|deficit)/,format(target))
  else if(pull)x.note=x.note.replace(/\+[\d.]+ kg|Bodyweight/,target?format(target):'Bodyweight')
  else x.note=boxNote(t,target)
  x.basis=summary+(protect?' · Previous confirmed setup retained':' · Confirm the first set before continuing')
  if(settings.enabled&&w>=(settings.from||1))x.note+=' · Calibration set first. Ease back if reserve is short.'
 }
}

// Files saved before v55 identified exercises by week, day and row.
// Rebuild just the old row order, then translate every reference together.
// No prescription or arm work from the retired plan becomes pulling credit.
function trainingConfig(config,weighted=false){
 const c={...config}
 if(usesRangeSlots(c)){
  if(c.classic2){delete c.adaptive;c.vestStep=+c.vestStep||1}
  if(c.adaptive)c.days=3
  c.focus=adaptiveFocus(c)
  c.raiseSets=c.raiseSets===6?6:4
 }
 if(weighted&&['chin','pullup'].includes(c.pull))c.q=3
 delete c.rehab
 delete c.returnStep
 return c
}
function previousSlotIds(s,joined){
 const cache=new Map()
 function layout(w){
  if(cache.has(w))return cache.get(w)
  const c={...s.c,pull:'none'},full=!!s.tests&&!!s.logs
  const old=priorPlan({c,logs:s.logs?{}:null},full?1:w)
  if(full)arrangeIsolation({c},old)
  const days=full?bundle(s,w):priorPlan({c:s.c,logs:s.logs?{}:null},w)
  const keys=[],slots=old.map(({list},i)=>{
   // The former slot followed pressing, even on a strength-first day.
   const hasPull=c.days===4?i%2===1:c.days!==3||i!==1||c.push==='none'
   if(hasPull){
    const first=list.findIndex(x=>accessoryIndex.has(x.n))
    list.splice(first<0?list.length:first,0,null)
   }
   return list.map(x=>{
    if(!x&&!(joined&&w>=joined))return -1
    const j=days[i].list.findIndex(y=>x?y.n===x.n:isWeightedPull(y))
    const key=days[i].list[j]?.key
    if(key&&!keys.includes(key))keys.push(key)
    return j
   })
  })
  const tests=full?movements(s,w).map(t=>t.key):[]
  const map={slots,tests:keys.map(key=>tests.indexOf(key))}
  cache.set(w,map)
  return map
 }
 return id=>{
  const parts=String(id).split('-'),[w,i,j]=parts.map(Number)
  // Pain-only reports have their own non-positional keys.
  if(!Number.isInteger(w)||w<1||w>16||!Number.isInteger(i)||parts.length>2&&!Number.isInteger(j))return id
  const {slots,tests}=layout(w),test=parts.length===2
  const index=test?tests[i]:slots[i]?.[j]
  if(index==null||index<0)return null
  parts[test?1:2]=index
  return parts.join('-')
 }
}
function normalizeTraining(plan){
 const old=plan.c
 if(!old||!('rehab' in old||'returnStep' in old||plan.elbow||plan.returnStages||plan.pullStart))return plan
 const joined=+plan.pullStart||0
 const s={...plan,c:trainingConfig(old,joined>0)}
 delete s.elbow
 delete s.returnStages
 delete s.pullStart
 if(plan.elbow?.rows?.length)s.pastSessions={...s.pastSessions,rows:plan.elbow.rows}
 if(!old.rehab||old.pull==='none')return s
 if(joined){
  const start=blockStart(joined),key=(s.c.pull==='chin'?'Weighted chin-up':'Weighted pull-up')+' • benchmark'
  const rule=s.reviews?.[start]?.[key]
  if(rule?.reason==='Re-enter from a verified benchmark with a lighter first session.'){
   s.reviews={...s.reviews,[start]:{...s.reviews[start],[key]:{...rule,reason:'Starting targets from the measured baseline.'}}}
  }
 }
 const translate=previousSlotIds(s,joined)
 function migrate(map,kind){
  const entries=[]
  for(const [id,value] of Object.entries(map)){
   const key=translate(id)
   if(!key||value?.snapshot?.rehab){
    const past=s.pastSessions??={}
    ;(past[kind]??={})[id]=value
   }else{
    const track=key.split('-').slice(1,3).join('-')
    entries.push([key,value?.snapshot?.track?{...value,snapshot:{...value.snapshot,track}}:value])
   }
  }
  return Object.fromEntries(entries)
 }
 for(const k of ['logs','checks','imported','benchmarks','stepUps','splitSets','visits'])if(s[k])s[k]=migrate(s[k],k)
 if(s.timeBudgets)s.timeBudgets=Object.fromEntries(Object.entries(s.timeBudgets).map(([k,b])=>[k,
  Array.isArray(b?.omitted)?{...b,omitted:b.omitted.map(translate).filter(Boolean)}:b]))
 if(s.athleteMemory?.clearedSignals)s.athleteMemory={...s.athleteMemory,clearedSignals:migrate(s.athleteMemory.clearedSignals,'signals')}
 if(s.testAttempts)s.testAttempts=s.testAttempts.map(a=>({...a,id:translate(a.id)||a.id}))
 if(s.links)s.links=Object.fromEntries(Object.entries(s.links).map(([k,link])=>[k,
  !Array.isArray(link.manifest)?link:{...link,manifest:link.manifest.map(x=>({...x,id:translate(x.id)})).filter(x=>x.id)}]))
 for(const k of ['carryPauses','pauseAnchor','releases'])if(s[k]){
  s[k]={...s[k]}
  delete s[k].pull
 }
 const anchor=s.pauseAnchor?.push,release=s.releases?.push
 if(anchor?.existing)s.pauseAnchor.push={...anchor,existing:anchor.existing.map(translate).filter(Boolean)}
 if(release)s.releases.push={...release,event:translate(release.event),
  token:release.token?.replace(/"(\d{1,2}-\d+-\d+)"/g,(_,id)=>JSON.stringify(translate(id)))}
 return s
}

function carryRecovery(s){
 const carryPauses={}
 for(const g of ['push','pull'])if(returnStatus(s,g).mode||needsReentry(s,17,0,g))carryPauses[g]=true
 return {carryPauses}
}
function symptomObservation(a,date){
 return {date,location:a.location||'',side:a.side||'',discomfort:String(a.discomfort||0),unusual:!!a.unusual}
}
function highSymptoms(a){
 return [a,a.during,a.morning].some(v=>v&&(+v.discomfort>=5||!!v.unusual))
}
function recoveryGroup(name){
 if(/heel pulls?|protracted plank/i.test(name))return 'push'
 if(/pull|chin|row|lever|curl|reverse fly/i.test(name))return 'pull'
 if(/HSPU|handstand|pike|push.up|dip|planche|pressdown|triceps|lateral|bent.arm/i.test(name))return 'push'
 return ''
}
// The assisted progression is specific to pressing. Pulling only observes
// an explicit symptom stop. The athlete decides when to lift that pause.
function recoveryConfirmed(a){
 const work=trainingDayNumber(a),check=trainingDayNumber({workoutDate:a.morning?.date})
 return a.joints==='ok'&&a.morning?.response==='ok'&&work!=null&&check!=null&&check>work&&
  (typeof localDate!=='function'||a.morning.date<=localDate())
}
function returnStatus(s,group,before=170){
 const anchor=s.pauseAnchor?.[group]
 let mode=s.carryPauses?.[group]?'pause':'',event=mode?'carried-'+group+(anchor?'-'+anchor.id:''):'',days=new Set(),pending=false,latest=0
 if(!group)return {mode,days:0}
 const rows=Object.entries(s.logs||{}).map(([id,a])=>{
  const [w,i,j]=id.split('-').map(Number)
  return {id,a,at:w*10+i,j}
 }).filter(r=>r.at<before&&recoveryGroup(r.a.snapshot?.n||'')===group).sort((a,b)=>a.at-b.at||a.j-b.j)
 const approval=s.releases?.[group],strict=s.evidenceVersion===2
 let since='',token=event
 for(const {a,id,at} of rows){
  if(anchor?.existing?.includes(id))continue
  const v=verdict(a)
  if(v==='Pause'){
   mode='pause';event=id;days.clear();latest=at;pending=!a.joints
   const date=a.morning?.response==='worse'?a.morning.date:a.workoutDate
   if(date&&date>since)since=date
   token=JSON.stringify([event,since,a.updatedAt,a.unusual,a.discomfort])
   continue
  }
  if(!mode||group==='pull')continue
  if(!a.joints)pending=true
  if(a.aux&&!a.resumed&&!(a.snapshot?.adaptive&&a.snapshot?.returning))continue
  if(a.resumed||a.snapshot?.returning){
   const valid=!strict||recoveryConfirmed(a)&&a.actual?.trim()&&a.actual.trim().split(/[, ]+/).some(v=>+v>0)&&a.workoutDate>since
   if(v==='Progress'&&valid&&!+a.discomfort&&(mode==='return'||a.resumed)&&at>latest){
    mode='return';days.add(a.workoutDate||at);latest=at
    if(strict){
     since=a.workoutDate
     token+='/'+JSON.stringify([id,since,a.morning.date,a.updatedAt])
    }
    if(days.size>=2&&!pending&&approval?.event===event&&approval.after===latest&&before>latest&&(!approval.token||approval.token===token))mode=''
   }else if(v!=='Progress'){days.clear();latest=at}
  }
 }

 if(group==='pull'&&mode&&approval?.event===event&&approval.after>=latest&&
    (approval.token===token||approval.token?.startsWith(token+'/')))mode=''
 return {mode,event,days:days.size,pending,latest,token}
}
function needsReentry(s,w,i,g){
 if(g!=='push')return false
 const after=s.releases?.push?.after||0
 if(!after||after>=w*10+i)return false
 return !Object.entries(s.logs||{}).some(([id,a])=>{
  const [week,day]=id.split('-').map(Number),at=week*10+day
  return at>after&&at<w*10+i&&(!a.aux||a.snapshot?.adaptiveRole==='general')&&!a.resumed&&a.snapshot?.modification==='reduced'&&
   recoveryGroup(a.snapshot.n)===g&&verdict(a)==='Progress'&&(s.evidenceVersion!==2||recoveryConfirmed(a)&&!!a.actual?.trim())
 })
}
function holdExercise(x,note){
 x.s=0;x.r='Hold';x.note=note;x.rest=0;x.rir='–';x.basis='';x.untested=true
 delete x.model
}
function protectExercise(x,path){
 if(path.mode==='pause'){
  if(recoveryGroup(x.n)==='pull'){
   holdExercise(x,'Paused after symptoms · Manage in Recovery')
   x.paused=true;x.status='Pause'
   return
  }
  x.s=0;x.paused=true;x.r='Hold';x.rest=0;x.rir='–';x.status='Pause'
  x.note='Paused after symptoms · Resume only if comfortable and cleared'
  x.basis='';delete x.model
 }else if(path.mode==='return'){
  x.returning=true;x.light=true;x.modification='return';x.s=1;x.r=1;x.rir=4
  x.note='Repeat one comfortable assisted rep · No added load'
  x.basis='Protected return · '+path.days+' recovered day'+(path.days===1?'':'s')+' · Confirm the next step in Recovery'
  delete x.model
 }
}
function wasReduced(a){return ['reduced','bridge'].includes(a.snapshot?.modification)}
function setback(a,v=verdict(a)){
 // A lighter set cannot erase a separate report of slowing or discomfort.
 if(v==='Hold'&&easierSetIssue(a)){
  const signals=assessmentSignals(a)
  return signals.effort==='hard'||signals.recovery==='monitor'
 }
 return ['Pause','Reduce'].includes(v)||v==='Repeat'&&!missedWork(a)||!!(a.easy&&!wasReduced(a)&&!a.snapshot?.returning&&a.snapshot?.modification!=='easy')&&a.snapshot?.modification!=='deload'
}
function targetGrip(c){return c.pull==='chin'?'Underhand fixed bar':'Overhand fixed bar'}
function safeGrip(g){return ['Overhand fixed bar','Underhand fixed bar','Neutral handles','Rings'].includes(g)?g:'Grip unconfirmed'}
function pullAllowed(s,w,kg){
 const rating=s.c.stationKg
 return rating>0&&bodyAt(s,w)+Math.max(0,+kg||0)<=rating+1e-8
}
function dipAllowed(s,w,kg,bw=bodyAt(s,w)){
 // Legacy replays lacking the equipment fields are readable. Active plans
 // require their own dip setup before issuing any weighted prescription.
 if(!s.evidenceVersion&&s.c.dipLimit==null)return true
 return !!s.c.dipSetup?.trim()&&+s.c.dipLimit>0&&+bw+Math.max(0,+kg||0)<=s.c.dipLimit+1e-8
}
function policyLimit(s,spec){return spec.kind==='box'&&s.c.fixedVest?spec.base:spec.limit}
function vestAllowed(s,kg){
 return !(kg>0)||kg<=(s.c.vestLimit||0)||s.c.fixedVest===true&&(!s.evidenceVersion||!s.c.vestLimit&&!s.c.vestCapSet)
}
function signedWall(depth){
 return depth<0?Math.abs(depth)+' cm deficit':depth===0?'Floor level':depth+' cm head target'
}
function wallGuide(s,depth){
 if(depth>=0)return signedWall(depth)+' · Hands on floor'
 const elevation=+s.c.handHeight||0
 return signedWall(depth)+' · Hands raised '+elevation+' cm · Head target '+Math.max(0,+(elevation+depth).toFixed(2))+' cm above floor'
}
function wallCeiling(s){return Math.max(0,Math.min(+s.c.handHeight||0,+s.c.wallLimit||0))}
function wallNext(s,t,a){
 if(t.name!=='Wall HSPU partials'||a?.full||a?.skip)return null
 const depth=a?.depth??s.c.block
 const next=depth>0?Math.max(0,depth-1):Math.max(-wallCeiling(s),depth-1)
 return next<depth?+next.toFixed(2):null
}
function recordedSetup(s,t,r,verifyOnly=false){
 const {a,n}=r,x=a.snapshot
 if(!x||!x.s)return false
 const test=prescribedTest(s,n,t)
 const depth=t.name==='Wall HSPU partials',box=boxDay(t)
 if(!depth&&!box)return false
 // Historical snapshots without measured fields cannot prove a new setup.
 const reps=String(a.actual||'').trim().split(/[, ]+/).map(Number)
 const measured=s.evidenceVersion===2
 if(measured?evidenceIssue(s,t,a,n):!standardWork(a))return false
 if(!reps.length||reps.some(k=>!Number.isInteger(k)||k<=0)||x.returning||['support','assisted'].includes(x.modification))return false
 // Price a normal trial from the verified prescription. A harder set can
 // satisfy it but cannot move the starting point for the next increase.
 if(depth){
  const target=test?.depth??s.c.block
  const cm=measured&&x.model?.kind==='depth'?Math.abs(x.model.next):a.modelValue
  if(!specified(cm)||+cm!==Math.abs(target)||x.model&&!!x.model.partial!==(target>=0))return false
  if(target<0&&x.handHeight!==s.c.handHeight||target>=0&&+x.handHeight>0)return false
  if(verifyOnly)return reps.length>=x.s&&reps.every(k=>k>=parseInt(x.originalTarget?.r??x.r))
  return reps.filter(k=>k>=2).length>=4||reps.filter(k=>k>=3).length>=3
 }
 if(x.boxSetup!=null&&x.boxSetup!==(s.boxSetup||''))return false
 const kg=measured?plannedLoad(x):a.actualLoad??a.modelValue
 const high=x.model?.high??boxPolicy(box,x.stage??s.reviews?.[blockStart(n)]?.[t.key]?.stage??phase(n)).high
 if(kg==null||kg==='')return false
 const baseline=boxVest(s.c,t,test)
 if(+kg!==baseline&&!(x.model?.applied&&+kg===x.model.next&&+kg>baseline&&+kg-baseline<=(s.c.vestStep||2.5)))return false
 return verifyOnly?reps.length>=x.s&&reps.every(k=>k>=parseInt(x.originalTarget?.r??x.r)):reps.filter(k=>k>=high).length>=3
}

function plannedLoad(x){return x.originalTarget?.kg??x.loadKg??x.model?.next??loadOn(x)}
function loadOn(x){return +(x.note?.match(/\+([\d.]+) kg/)?.[1]||0)}
function peakOffer(s,start){
 const t=movements(s,start).find(t=>isWeightedPull({n:t.name}))
 const no=reason=>({reason,t,eligible:false})
 if(!t)return no('A regular weighted benchmark comes first.')
 const a=bench(s,start,t)
 if(!a||a.skip||a.grip!==targetGrip(s.c))return no('Test the target grip first.')
 const target=+(bodyAt(s,start)*s.c.target/100).toFixed(2)
 if(!s.c.stationKg||!pullAllowed(s,start,target))return no('Verify a station rated for bodyweight plus the goal load.')
 if(![5,9].includes(start)||!reviewEvidence(s,t,start).good)return no('Use a clean block on the goal grip before weeks 5 or 9.')
 const old=bench(s,start-1,t)
 if(old?.grip!==a.grip||!old.kg||a.week<start-4)return no('Confirm a recent same-grip benchmark and a clean block on that setup.')
 if(!['Advance','Build'].includes(s.reviews?.[start]?.[t.key]?.action))return no('Complete a successful review before a peak.')
 if(estimated(pullForPlan(a),s.c.kg)<bodyAt(s,start)+target)return no('Keep building. The current estimate is below the target.')
 if(Object.keys({...s.logs,...s.imported,...s.checks}).some(id=>parseInt(id)>=start&&t.tracks.includes(id.split('-').slice(1).join('-'))))return no('Start a peak before logging the first pulling session of a block.')
 return {t,eligible:true,target,reason:'Optional single preparation · This is an estimate, not proof of a max.'}
}
function applyPeak(s,t,test,x,w,i){
 const start=blockStart(w),peak=s.peaks?.[start]
 if(!peak||peak.key!==t.key||recovery(w)||!x.s||x.light||x.paused||test.grip!==targetGrip(s.c)||x.stage>=3)return false
 if(!pullAllowed(s,w,peak.target)){holdExercise(x,'Check the station limit before resuming single preparation');return true}
 const before=historyFor(s,t,start,w+1).filter(r=>r.n<w||parseInt(r.tr)<i)
 const missed=Object.keys(s.readiness||{}).some(k=>parseInt(k)>=start&&parseInt(k)<=w&&t.tracks.some(tr=>parseInt(tr)===+k.split('-')[1])&&parseInt(k)*10+(+k.split('-')[1])<w*10+i)
 const expected=(w-start)*t.tracks.length+t.tracks.filter(tr=>parseInt(tr)<i).length
 const interrupted=before.length!==expected||missed||x.missingWeek||before.some(r=>!peakConfirmed(s,r))||Object.keys(s.imported||{}).some(k=>parseInt(k)>=start&&parseInt(k)<=w&&t.tracks.includes(k.slice(k.indexOf('-')+1)))
 if(interrupted){
  x.s=1;x.r=2;x.rir=4;x.note='Peak on hold · Easy assistance only · No added load';x.light=true;x.modification='easy'
  x.basis='Review prior work and recovery. No missed singles to make up.'
  return true
 }
 const light=s.c.days===3&&i===1,heavy=i===s.c.days-1,k=w-start
 const pct=(light?[.65,.65,.6]:heavy?[.86,.89,.82]:[.78,.8,.72])[k]
 const inc=s.c.increment||2.5
 const total=Math.min(estimated(pullForPlan(test),s.c.kg),bodyAt(s,w)+peak.target)
 const kg=+(Math.floor((pct*total-bodyAt(s,w))/inc)*inc).toFixed(2)
 x.steps=heavy?[[3,1],[2,1],[1,1]]:light?[[2,3],[2,2],[1,2]]:[[3,3],[3,2],[2,2]]
 ;[x.s,x.r]=x.steps[k]
 x.rest=heavy?5:3;x.rir=heavy?2:light?4:3
 x.note=(heavy?'Single practice':light?'Easy practice':'Peak volume')+' · '+(kg>0?'+'+kg+' kg':kg<0?'Assisted':'Bodyweight')
 x.basis='Single preparation · '+Math.round(pct*100)+'% of capped total · No grinding. Stop at any loss of range or speed.'
 x.modification='peak'
 return true
}
function peakConfirmed(s,r){
 const a=r.a,x=a.snapshot
 if(r.v!=='Progress'||a.easy||a.resumed||!standardWork(a)||x?.modification!=='peak'||x.grip!==targetGrip(s.c))return false
 const reps=String(a.actual||'').trim().split(/[, ]+/).map(Number)
 return reps.length===x.s&&reps.every(k=>k===+x.r)&&a.actualLoad!=null&&a.actualLoad!==''&&+a.actualLoad===loadOn(x)
}
function singleGate(s,t,w){
 const rows=historyFor(s,t,w-3,w)
 return !!s.peaks?.[w-3]&&s.peaks[w-3].key===t.key&&pullAllowed(s,w,bodyAt(s,w)*s.c.target/100)&&
  !Object.keys(s.readiness||{}).some(k=>parseInt(k)===w&&t.tracks.some(tr=>parseInt(tr)===+k.split('-')[1]))&&reviewEvidence(s,t,w+1).good&&[w-3,w-2,w-1].every(n=>
  t.tracks.every(tr=>rows.some(r=>r.n===n&&r.tr===tr&&peakConfirmed(s,r))))
}

// Keep slot indices stable when withholding optional assistance. Extra sets
// are earned with two clean weeks in the same slot and well-tolerated mains.
function accessoryDose(s,x,w,i){
 const slot=x.slot
 if(!slot||s.c.accessoryVolume==='full')return
 // Look back exactly two loading weeks, including missed weeks.
 let from=w,remaining=2
 while(from>1&&remaining){from--;if(!recovery(from))remaining--}
 const history=facts(s,from,w-1)
 const priority=slot==='biceps'?'Pull':'Push'
 const relevant=history.filter(r=>!r.a.aux&&r.pattern===priority)
 const work=history.filter(r=>r.a.aux&&accessoryIndex.get(r.n)?.slot===slot)
 const disrupted=[...relevant,...work].some(r=>r.v!=='Progress'||r.a.resumed||r.a.easy&&!recovery(r.w))
 const two=rows=>new Set(rows.filter(r=>!recovery(r.w)&&r.v==='Progress').map(r=>r.w)).size>=2
 const earned=!disrupted&&two(relevant)&&two(work)&&s.c.accessoryVolume!=='low'
 if(!earned){
  if(slot==='delts')x.s=Math.min(2,x.s)
  // Split the initial two curl sets across both days. Earn a second set per day.
  if(s.c.days>=3&&slot==='biceps')x.s=Math.min(1,x.s)
  if(s.c.days===2&&i===1&&slot==='biceps'){
   x.s=0;x.r='Skip';x.rest=0;x.optionalOff=true
   delete x.auxId
  }
 }
 if(disrupted&&x.s){x.s=Math.max(1,x.s-1);x.rir=4}
}

// Weak-point trials. A review builds a proposal on a copy. Only a submitted
// block review can write a choice, and only the named slot and cue can change.
const weakMap={
 'wall-transfer':['line','chest',[1,2,0],'Compare your body line from the side as you press. A stable push-up can help you rehearse it.'],
 'deep-lag':['bottom','chest',[2,1,0],'Control the turnaround within comfortable range. Keep the same depth.'],
 'fatigue-drop':['speed',null,[],'Watch rep speed across sets. Check that you take the full planned rest.'],
 'Body position':['line',null,[],'Compare the first and last reps from the same camera angle.'],
 Grip:['grip',null,[],'Check whether your hands slip before your pulling strength fades. Keep the tested grip.'],
 'Push Bottom':['bottom','chest',[2,1,0],'Practise a controlled turnaround without increasing depth.'],
 'Push Middle':['line',null,[],'Film the midpoint and compare the pressing path on your first and last reps.'],
 'Push Lockout':['lockout','triceps',[1,0,2],'Practise a controlled finish and compare a different triceps exercise.'],
 'Pull Bottom':['line',null,[],'Film how you initiate the pull without swinging.'],
 'Pull Middle':['line','biceps',[0,1,2],'Check your elbow path through the midpoint and compare curl variations.'],
 'Pull Lockout':['lockout','biceps',[0,1,2],'Check whether you can finish without reaching your chin forward.']
}
function stickingOptions(x){
 return ['Bottom','Middle','Lockout','Body position',...(classify(x.n)[0]==='Pull'?['Grip']:[]),'General fatigue']
}
function weakRows(s,t,start){
 return historyFor(s,t,start,start+4).filter(({a,n})=>!recovery(n)&&!a.aux&&!a.easy&&!a.resumed&&!a.snapshot?.light&&!a.snapshot?.returning&&!a.snapshot?.rehab&&(!a.snapshot?.testKey||a.snapshot.testKey===t.key)&&(!a.snapshot?.n||a.snapshot.n===t.name||isWeightedPull({n:t.name})&&isWeightedPull({n:a.snapshot.n})))
}
function reserveMeasured({a}){
 const reps=String(a.actual||'').trim().split(/[, ]+/).map(Number)
 return a.complete==='yes'&&a.form==='yes'&&a.joints==='ok'&&!+a.discomfort&&!highSymptoms(a)&&a.slow!=='yes'&&a.speed!=='Slower'&&
  !a.snapshot?.modified&&!a.snapshot?.modification&&(!a.snapshot?.model||standardWork(a))&&!/Per set ·/.test(a.notes||'')&&
  reps.length>=2&&reps.every(v=>v>0&&v===reps[0])&&(!a.snapshot?.s||reps.length===+a.snapshot.s)&&
  ['0','1','2','3','4','5+'].includes(String(a.firstRir))&&['0','1','2','3','4','5+'].includes(String(a.lastRir))
}
function reserveDrop(r){
 return reserveMeasured(r)&&parseInt(r.a.firstRir)>=3&&parseInt(r.a.lastRir)<=1
}
function weakHits(rows,limiter){
 return rows.filter(r=>limiter==='fatigue-drop'?reserveDrop(r)||r.a.sticking==='General fatigue':r.a.sticking===limiter).length
}
function weakBenchmark(s,t,start,index){
 const end=start+3,old=prescribedTest(s,start,t)
 const record=s.benchmarks?.[end+'-'+index]
 const fresh=record?record.confirmed&&!record.skip&&record.mode==='test'?record:null:s.tests?.[end+1]?.[t.key]
 if(!old||old.skip||!fresh||fresh.skip||fresh.confirmed===false||!(fresh.max>0&&old.max>0)||fresh.wallSlot!==old.wallSlot||
    old.date&&fresh.date&&fresh.date<=old.date||effortMismatch(old,fresh))return null
 if(s.evidenceVersion===2&&retestIssue(t,old,fresh,s,end))return null
 // Diagnostics still use measured gains, even inside the programming tolerance.
 const delta=compareTest(old,fresh,s.c,false)
 if(boxDay(t)){
  const kg=boxVest(s.c,t,fresh)-boxVest(s.c,t,old)
  if(kg<0)return null
  if(kg>0)return fresh.max>old.max?fresh.max-old.max:null
 }
 return delta
}
function irritantSignal(a){
 return JSON.stringify([a.snapshot?.n,a.location,+a.discomfort||0,verdict(a)==='Pause'])
}
function resetIrritants(s,now=new Date().toISOString()){
 const m=s.athleteMemory??={trials:[]}
 m.irritants=[]
 m.irritantsClearedAt=now
 m.clearedCycle=s.modelCycle||0
 // Match the exact symptom evidence, including legacy imports without timestamps.
 // An unrelated edit must not revive a cleared symptom or mask a new one.
 m.clearedSignals=Object.fromEntries(Object.entries(s.logs||{}).filter(([,a])=>+a.discomfort>0||verdict(a)==='Pause').map(([id,a])=>[id,irritantSignal(a)]))
}
function weakSafety(s,start){
 const m=s.athleteMemory
 const cleared=m?.irritantsClearedAt&&m.clearedCycle===(s.modelCycle||0)?m.clearedSignals:null
 const all=facts(s,1,start+3).filter(r=>cleared?.[r.id]!==irritantSignal(r.a))
 // Current recovery and recent exposure checks remain independent of long-term memory.
 const recent=strain(s,Math.max(1,start-4),start+3)
 const banned=new Set((s.athleteMemory?.irritants||[]).filter(n=>n!=='Elbow'))
 for(const r of all){
  if(r.v==='Pause'){
   if(r.n)banned.add(r.n)
  }
 }
 for(const n of accessoryIndex.keys()){
  const days=new Set(all.filter(r=>r.n===n&&r.pain>0).map(r=>r.a.workoutDate||r.day))
  if(days.size>=2)banned.add(n)
 }
 for(const trial of s.athleteMemory?.trials||[]){
  if(trial.slot&&trial.cycle===(s.modelCycle||0)&&all.some(r=>r.w>=trial.start&&r.w<trial.start+4&&r.i===trial.i&&r.n===trial.name&&(r.pain>=3||r.v==='Pause'||r.a.joints==='worse')))banned.add(trial.name)
 }
 return {banned,recent}
}
function weakIdentity(t){return t.name+'|'+(boxDay(t)||t.wallSlot||'')}
function weakCandidates(s,t,limiter,start,safety,memory){
 const pattern=classify(t.name)[0],map=weakMap[limiter]||weakMap[pattern+' '+limiter]
 if(!map)return []
 const [cue,slot,order,why]=map,focus=t.seconds&&cue!=='grip'?'line':cue
 const target=start===13?1:start+4
 const rows=accessoryRows(s,Math.min(16,start+3)).filter(r=>r.slot===slot)
 const blocked=returnStatus(s,pattern.toLowerCase(),(start+4)*10).mode
 const result=[]
 function offer(row,index,name,base){
  const key=JSON.stringify([weakIdentity(t),limiter,focus,name])
  const prior=memory.trials.filter(r=>r.key===key)
  const wins=prior.filter(r=>r.outcome==='Improved').length,losses=prior.filter(r=>r.outcome==='No improvement').length
  result.push({key,focus,previous:row?accessorySlots[slot].choices[slotChoice(s,slot,row.i,start===13?16:target)][0]:null,slot:row?.slot,i:row?.i,index,name,why,base,wins,losses,score:base+4*wins-2*losses})
 }
 if(!blocked&&slot)for(const [rank,index] of order.entries()){
  const name=accessorySlots[slot].choices[index][0]
  if(safety.banned.has(name)||/overhead .*triceps/i.test(name)&&safety.recent.areas.some(a=>a.joint==='Shoulder'))continue
  const row=rows.find(r=>{
   const w=start===13?16:target
   return slotChoice(s,slot,r.i,w)!==index&&(start===13||slotStart(s,r.i,r.j,w)===w&&!Object.keys(s.accessories?.[slot+'-'+r.i]||{}).some(k=>+k>=w&&+k<w+4))
  })
  if(row)offer(row,index,name,3-rank)
 }
 offer(null,null,'Cue only',0)
 return result.sort((a,b)=>b.score-a.score)
}
function weakMemory(s,start){
 const m=structuredClone(s.athleteMemory||{})
 m.trials??=[]
 m.irritants=[...weakSafety(s,start).banned]
 const ts=movements(s,start),rows=facts(s,start)
 for(const trial of m.trials){
  if(trial.outcome||trial.cycle!==(s.modelCycle||0)||trial.start!==start)continue
  const i=ts.findIndex(t=>t.key===trial.movementKey),t=ts[i]
  const logs=t?weakRows(s,t,start):[],hits=weakHits(logs,trial.limiter)
  const used=rows.filter(r=>r.n===trial.name&&r.i===trial.i)
  const cleanWeeks=new Set(logs.filter(r=>r.v==='Progress'&&(r.a.snapshot?.focus===trial.focus||r.a.snapshot?.note?.includes(focusOptions[trial.focus]))).map(r=>r.n)).size
  const exposure=new Set(used.filter(r=>!recovery(r.w)&&!r.a.easy&&!r.a.resumed&&r.v==='Progress').map(r=>r.w)).size
  const delta=t?weakBenchmark(s,t,start,i):null
  const symptoms=used.some(r=>r.v==='Pause'||r.pain>0)||logs.some(r=>r.v==='Pause'||+r.a.discomfort>0)
  const cross=['wall-transfer','deep-lag'].includes(trial.limiter)
  const measured=!trial.rirSignal||new Set(logs.filter(reserveMeasured).map(r=>r.n)).size>=2
  const enough=measured&&cleanWeeks>=2&&(!trial.slot||exposure>=2)&&logs.length>=2&&reviewEvidence(s,t,start+4).good
  const improved=cross?delta>0:hits*trial.total<trial.hits*logs.length&&(delta==null||delta>=0)
  trial.outcome=symptoms?'Joint concern':!enough||cross&&delta==null?'Inconclusive':improved?'Improved':'No improvement'
  trial.result={hits,total:logs.length,cleanWeeks,exposure,delta}
 }
 return m
}
function detectWeakPoints(s,start){
 if(!s.tests||!s.logs)return []
 const safety=weakSafety(s,start),memory=weakMemory(s,start),ts=movements(s,start)
 const deltas=ts.map((t,i)=>weakBenchmark(s,t,start,i)),findings=[]
 const improved=ts.map((t,i)=>({slot:boxDay(t),delta:deltas[i]})).filter(x=>x.slot&&x.delta>0)
 ts.forEach((t,i)=>{
  const rows=weakRows(s,t,start),prior=start>1?weakRows(s,t,start-4):[]
  const gate=reviewEvidence(s,t,start+4),delta=deltas[i]
  const name=t.name+(boxDay(t)?' · '+t.setup.split(' · ')[0]:'')
  function add(limiter,confidence,evidence){
   const held=safety.recent.rows.some(r=>r.w>=start&&!r.a.joints)||gate.pause||gate.pending||gate.returning||gate.failed||safety.recent.widespread||bench(s,start,t)?.skip
   const candidates=held?[]:weakCandidates(s,t,limiter,start,safety,memory)
   findings.push({movementKey:t.key,name,limiter,confidence,evidence,candidates,held,rirSignal:limiter==='fatigue-drop'&&rows.filter(reserveDrop).length>=2,hits:weakHits(rows,limiter),total:rows.length})
  }
  for(const p of stickingOptions({n:t.name})){
   const count=rows.filter(r=>r.a.sticking===p).length,previous=prior.filter(r=>r.a.sticking===p).length
   const fatigue=p==='General fatigue',drops=fatigue?rows.filter(reserveDrop).length:0
   if(count<2&&!(count&&count+previous>=3)&&drops<2)continue
   const weeks=new Set(rows.filter(r=>r.a.sticking===p||fatigue&&reserveDrop(r)).map(r=>r.n)).size
   add(fatigue?'fatigue-drop':p,weeks<2?'Low':count>=3||count>=2&&drops>=2?'High':'Medium',
    p+' reported in '+count+'/'+rows.length+' loading sessions this block and '+previous+' last block.'+(fatigue?' Reserve fell from 3+ to 0–1 on '+drops+' clean straight-set sessions.':''))
  }
  // W12 has no retests. Never offer an unscorable cross-lift trial at W8.
  if(start!==5&&delta!=null&&delta<=0){
   const wall=/^(Wall HSPU partials|Full-ROM wall HSPU)$/.test(t.name)
   const better=improved.find(x=>wall||boxDay(t)==='strength'&&x.slot==='volume')
   if(better)add(wall?'wall-transfer':'deep-lag',gate.good?'High':'Medium',
    name+' changed by '+delta+' reps while the '+better.slot+' box test gained '+better.delta+' reps at the same or heavier load.')
  }
 })
 return findings
}
function carryWeakMemory(s){
 const m=structuredClone(s.athleteMemory||{trials:[]})
 m.irritants=[...weakSafety(s,13).banned]
 delete m.clearedSignals
 for(const r of m.trials||[])if(!r.outcome)r.outcome='Inconclusive'
 return m
}
function weakId(f){return JSON.stringify([f.movementKey,f.limiter])}
function weakReview(s,start,reviews,confirmed){
 // Only confirmed, fresh tests from this form count. Keeping a test is not a plateau.
 const copy={...s,benchmarks:{...s.benchmarks}}
 const ts=movements(s,start)
 ts.forEach((t,i)=>{
  const a=confirmed[t.key]
  copy.benchmarks[(start+3)+'-'+i]=a?{...a,mode:'test',confirmed:true}:{skip:true}
 })
 const findings=detectWeakPoints(copy,start)
 for(const f of findings){
  const r=reviews[f.movementKey]
  if(!r||['Pause','Skip','Reduce','Transition','Condition','Hold','New setup'].includes(r.action)||r.focus&&r.focus!=='none'){
   f.candidates=[];f.held=true
  }
 }
 return {findings,memory:weakMemory(copy,start)}
}
function weakCommit(next,start,preview,choices,aliases={}){
 // Reconcile against a fresh preview and never accept an arbitrary exercise index.
 const m=structuredClone(start===1?next.athleteMemory||{trials:[]}:preview.memory),seen=new Set()
 m.trials??=[]
 const selected=[]
 for(const f of preview.findings){
  const choice=choices.get(weakId(f))
  if(!choice)continue
  const p=f.candidates.find(x=>weakChoiceId(x)===choice)
  if(!p)throw Error('The review changed. Check the trial again.')
  const movementKey=aliases[f.movementKey]||f.movementKey
  const rule=next.reviews[start]?.[movementKey]
  if(!rule||seen.has(movementKey)||p.slot&&seen.has(p.slot+'-'+p.i))throw Error('Choose one trial per movement and accessory slot.')
  seen.add(movementKey)
  if(p.slot)seen.add(p.slot+'-'+p.i)
  selected.push({p,f,rule,movementKey})
 }
 if(selected.length!==choices.size)throw Error('The review changed. Check the trial again.')
 for(const {p,f,rule,movementKey} of selected){
  rule.focus=p.focus
  if(p.slot){
   const k=p.slot+'-'+p.i,normal=slotChoice(next,p.slot,p.i,start)
   const timeline=((next.accessories??={})[k]??={})
   timeline[start]=p.index
   // Deload has no isolation work. Restore before rollover and preserve future edits.
   timeline[start+3]=normal
  }
  m.trials.push({cycle:next.modelCycle||0,start,movementKey,movement:f.name,limiter:f.limiter,rirSignal:f.rirSignal,hits:f.hits,total:f.total,evidence:f.evidence,
    key:p.key,slot:p.slot,i:p.i,name:p.name,focus:p.focus,score:p.score})
 }
 next.athleteMemory=m
}
function weakChoiceId(p){return JSON.stringify([p.key,p.i])}

// Retests are grouped by their actual local dates, independent of plan slots.
function testDays(s,extra={},exclude=[]){
 const dates=new Map(),add=(k,r)=>{
  if(exclude.includes(k)||!r?.date||r.skip||r.keep)return
  if(!dates.has(r.date))dates.set(r.date,new Set())
  dates.get(r.date).add(k)
 }
 for(const [id,r] of Object.entries(s.benchmarks||{}))if(!Object.hasOwn(extra,id))add(id,r)
 for(const [i,row] of (s.testAttempts||[]).entries())add('attempt-'+i,row.result)
 for(const [id,r] of Object.entries(extra))add(id,r)
 for(const r of s.singles||[])add('single-'+r.grip,r)
 return dates
}
function testDensity(s,date,ids=[]){
 const past=testDays(s,{},ids).get(date)?.size||0
 const planned=new Set(ids).size
 return {past,planned,excess:past+planned>2,remaining:Math.max(0,2-past)}
}
function testVisit(s,b,today){
 const date=s.visits?.[b.id]?.date
 if(date&&date>today)return 'Planned for '+date
 if(b.separate&&!date)return 'Choose a fresh visit or carry the previous test'
 const busy=testDensity(s,today,[b.id])
 if(busy.excess)return 'Two tests already recorded for '+today
 const reserved=Object.entries(s.visits||{}).filter(([id,v])=>id!==b.id&&v.date===today&&!s.benchmarks?.[id])
 if(!date&&busy.past+reserved.length>=2)return 'Today’s two test slots are reserved'
 return ''
}
function boxRole(t){
 return boxDay(t)||(/shallow/i.test(t.setup)?'volume':'strength')
}
function boxDescription(s,t,a){
 const strength=boxRole(t)==='strength'
 const depth=a?.setupValues?.boxDepth??a?.boxDepth
 const range=specified(depth)?depth+' cm deficit':t.setup.split(' · ')[0]
 const feet=a?.setupValues?.feet||a?.feet||s.c.boxFeet||s.boxSetup||'Mark foot position'
 const hands=a?.setupValues?.hands||a?.hands||s.c.boxHands||'Mark hand spacing'
 const kg=boxVest(s.c,t,a)
 return (strength?'Deep · Strength':'Shallow · Volume')+' · '+range+' · Feet '+feet+' · Hands '+hands+' · '+(kg?'+'+kg+' kg vest':'Bodyweight')
}

// Measurement fields are shared between the set editor, assessment and
// history. A blank is unknown. A zero is a measurement.
function movementKind(n=''){
 if(/one-arm/i.test(n))return 'unilateral'
 if(/90°|90-degree/i.test(n))return 'transition'
 if(/front lever/i.test(n))return 'lever'
 if(/planche/i.test(n))return 'planche'
 if(/heel pulls|handstand/i.test(n))return 'balance'
 if(/Box HSPU/.test(n))return 'box'
 if(/wall HSPU/i.test(n))return 'wall'
 if(/dip/i.test(n))return 'dip'
 if(/pull-up|chin-up/i.test(n))return 'pull'
 return 'other'
}
function measurementFields(n){
 const assistance=['None','Band','Counterweight','Feet','Partner','Other']
 const grip=['Overhand fixed bar','Underhand fixed bar','Neutral handles','Rings']
 const body=[['bw','Bodyweight (kg)',[30,250,.1]],['implement','Added load held with',['Belt','Vest','Backpack','Between feet','Other','Bodyweight']]]
 const support=[['assistance','Assistance',assistance],['support','Band, anchor, foot position or counterweight (kg)','text']]
 const reach=[['range','Range',['Full','Partial','Changed']]]
 const control=['Clean','Break','Assisted','Missed']
 const legs=['Lean','Tuck','Advanced tuck','Straddle','Full']
 switch(movementKind(n)){
  case 'box':return [['boxDepth','Deficit (cm)',[0,100,.5]],['feet','Box height and foot mark','text'],['hands','Spacing and hand mark','text'],['assistance','Foot pressure',['Same as test','More','Less']]]
  case 'wall':return [['direction','Head relative to hands',['Raised target','Floor','Deficit']],...(n==='Full-ROM wall HSPU'?[['fullDepth','Head distance from hand level (cm)',[0,60,.5]]]:[]),['handHeight','Hand surface above floor (cm)',[0,100,.5]],['hands','Hand position','text'],['assistance','Support',['Same as test','More','Less']]]
  case 'dip':return [['dipSetup','Bar type and spacing','text'],...reach,...(/^Weighted/.test(n)?body:[]),...support]
  case 'pull':return [['grip','Grip',grip],...reach,...(/Weighted|Easy/.test(n)?body:[]),...support]
  case 'unilateral':return [['left','Left clean reps',[0,200,1]],['right','Right clean reps',[0,200,1]],['grip','Grip',grip],...support,['direction','Assistance direction',['None','Vertical','Lateral','Diagonal']],...reach]
  case 'balance':return [['attempts','Attempts',[1,100,1]],['entries','Stable entries',[0,100,1]],['exits','Controlled exits',[0,100,1]],['best','Best clean hold (s)',[0,3600,1]],['assistance','Support',['None','Wall','Spotter']]]
  case 'transition':return [['lower','Lowering',control],['transition','Transition',control],['press','Return to handstand',control],...support]
  case 'planche':return [['lean','Lean beyond wrist (cm)',[0,100,.5]],['legs','Leg position',legs],['toes','Toe contact',['None','Light','Supported']],['line','Line at stop',['Clean','Broke']],...support]
  case 'lever':return [['legs','Leg position',legs.slice(1)],['line','Line at stop',['Clean','Broke']],...support]
  default:return [...reach,...support]
 }
}
// Pre-v52 tests kept grip and bodyweight at the top level. Older drafts
// and logs may also have blank range and assistance. Read them consistently
// without updating any saved object or inventing a missing measurement.
function setupForRead(n,values,test){
 const z=values||{},kind=movementKind(n)
 if(kind!=='pull'&&kind!=='dip')return z
 if(!test&&specified(z.range)&&specified(z.assistance))return z
 const out={...z}
 if(!specified(out.range))out.range='Full'
 if(!specified(out.assistance))out.assistance='None'
 if(test)for(const k of ['bw',kind==='pull'?'grip':'dipSetup']){
  if(!(k in out)&&specified(test[k]))out[k]=test[k]
 }
 return out
}
function referenceSetup(s,t,x,w,a){
 const kind=movementKind(x.n)
 const z={...setupForRead(x.n,a?.setupValues,a)}
 if(kind==='pull'){
  z.grip=x.grip||z.grip||(s.c.pull==='chin'?'Underhand fixed bar':'Overhand fixed bar')
 }
 if(measurementFields(x.n).some(([k])=>k==='bw'))z.bw=bodyAt(s,w)
 else delete z.bw
 if(kind==='dip')z.dipSetup=s.c.dipSetup||z.dipSetup||''
 if(kind==='box'){
  if(z.boxDepth==null&&boxDay(t))z.boxDepth=parseFloat(t.setup)
  z.feet=z.feet||a?.feet||s.c.boxFeet||''
  z.hands=z.hands||a?.hands||s.c.boxHands||''
  z.assistance='Same as test'
 }
 if(kind==='wall'){
  const depth=x.model?.kind==='depth'?-x.model.next:a?.wallSlot?-a.wallDeficit:a?.depth??s.c.block
  if(x.n==='Full-ROM wall HSPU'){
   // A partial head target is not a full-ROM measurement.
   z.direction??=''
   z.handHeight??=''
  }else{
   z.direction=depth>0?'Raised target':depth===0?'Floor':'Deficit'
   z.handHeight=x.handHeight??a?.handHeight??z.handHeight??(depth>=0?0:'')
  }
  z.assistance='Same as test'
 }
 if(kind==='lever'||kind==='planche')z.legs??=/advanced tuck/i.test(x.n)?'Advanced tuck':/tuck/i.test(x.n)?'Tuck':/straddle/i.test(x.n)?'Straddle':/lean/i.test(x.n)?'Lean':'Full'
 if(kind==='transition')for(const k of ['lower','transition','press'])delete z[k]
 for(const k of ['attempts','entries','exits','best','left','right','line'])delete z[k]
 return z
}
function specified(value){return value!==undefined&&value!==null&&String(value).trim()!==''}
const optionalSetup={hands:'Hand position',feet:'Foot position',implement:'Load implement',support:'Support'}
function setupDifference(key,expected,actual){
 if(optionalSetup[key]&&(!specified(expected)||!specified(actual)))return false
 return String(expected??'').trim().toLowerCase()!==String(actual??'').trim().toLowerCase()
}
function testSetupDifference(base,fresh,trial=false,name=base.grip?'Weighted pull-up':base.dipSetup?'Weighted dip':''){
 const old=setupForRead(name,base.setupValues,base),now=setupForRead(name,fresh.setupValues,fresh)
 const keys=Object.keys(old).filter(k=>!['bw','left','right','attempts','entries','exits','best','line'].includes(k))
 return keys.find(k=>{
  if(trial&&['direction','handHeight','boxDepth'].includes(k))return false
  if(['handHeight','boxDepth','fullDepth','lean'].includes(k)&&specified(old[k])&&specified(now[k]))return +old[k]!==+now[k]
  return setupDifference(k,old[k],now[k])
 })
}
function retestIssue(t,base,fresh,s,w){
 const issue=testEvidenceIssue(t,fresh)
 if(issue||!base||base.skip)return issue
 if(base.grip!==fresh.grip)return 'Retest grip differs from the test grip.'
 if(t.weighted&&+fresh.kg!==+base.kg){
  const suggested=s&&isWeightedPull({n:t.name})&&pullRetestKg(s,w,base)
  if(!suggested||+fresh.kg!==suggested)return 'Retest load differs from the prescribed load.'
 }
 // A deliberately selected deeper wall or heavier Box trial has its own target.
 const trial=fresh.change&&(t.name==='Wall HSPU partials'||boxDay(t))
 if(!trial&&(fresh.depth!==base.depth||fresh.wallDeficit!==base.wallDeficit))return 'Retest depth differs from the prescribed depth.'
 if(!trial&&+(fresh.vest??0)!==+(base.vest??0))return 'Retest vest load differs from the prescribed load.'
 const key=testSetupDifference(base,fresh,trial,t.name)
 return key?(optionalSetup[key]||measurementFields(t.name).find(([k])=>k===key)?.[1]||'Setup')+' differs from the test.':''
}
function measuredIssue(n,z={},required=true){
 z=setupForRead(n,z)
 for(const [key,label,type] of measurementFields(n)){
  const val=z[key]
  if(!specified(val)){if(required&&!optionalSetup[key])return 'Enter '+label.toLowerCase();continue}
  if(type==='text'){if(typeof val!=='string'||String(val).length>100)return 'Check '+label.toLowerCase();continue}
  if(typeof type[0]==='string'){
   if(!type.includes(val))return 'Check '+label.toLowerCase()
  }else if(!Number.isFinite(+val)||+val<type[0]||+val>type[1]||Math.abs(+val/type[2]-Math.round(+val/type[2]))>1e-6)return 'Check '+label.toLowerCase()
 }
 if(n==='Full-ROM wall HSPU'&&specified(z.direction)&&specified(z.fullDepth)&&((z.direction==='Floor')!== (+z.fullDepth===0)||z.direction==='Deficit'&&!(+z.handHeight>=+z.fullDepth)))return 'Check full range, direction and support height'
 if(+z.entries>+z.attempts||+z.exits>+z.attempts||+z.best>0&&+z.entries===0)return 'Check attempts, stable entries, best hold and exits'
 if(movementKind(n)==='unilateral'&&specified(z.direction)&&(z.assistance==='None')!==(z.direction==='None'))return 'Check the assistance direction'
 return ''
}
function measureValue(n,z={},reps){
 if(movementKind(n)==='unilateral'&&specified(z.left)&&specified(z.right))return Math.min(+z.left,+z.right)
 if(movementKind(n)==='balance'&&specified(z.best)&&!n.includes('heel'))return +z.best
 return reps
}
function skillFields(n,model){
 return measurementFields(n).filter(([k])=>!(model&&k==='bw')&&!['attempts','entries','exits','best','left','right','lower','transition','press','line'].includes(k))
}
function skillSignature(n,z={},model=false){
 z=setupForRead(n,z)
 return JSON.stringify([n,...skillFields(n,model).map(([k,label,type])=>{
  if(typeof type[0]==='number'&&specified(z[k]))return +z[k]
  return String(z[k]??'').trim().toLowerCase()
 })])
}
function compatibleSetup(n,ref,z,ignoreBodyweight=false){
 ref=setupForRead(n,ref)
 z=setupForRead(n,z)
 return !skillFields(n,ignoreBodyweight).some(([k,,type])=>typeof type[0]==='number'&&specified(ref[k])&&specified(z[k])?
  +ref[k]!==+z[k]:setupDifference(k,ref[k],z[k]))
}
// Compare the prescribed depth after checking each actual set for difficulty.
// Retain the measured depth in the log and in exact comparisons.
function workSetup(x,z,mode){
 const ref=x.reference
 if(mode!=='progress'||!ref)return z
 if(x.n==='Box HSPU'&&specified(ref.boxDepth))return {...z,boxDepth:ref.boxDepth}
 if(x.model?.kind==='depth')return {...z,direction:ref.direction}
 if(x.n==='Full-ROM wall HSPU'&&specified(ref.fullDepth))return {...z,direction:ref.direction,fullDepth:ref.fullDepth}
 return z
}
function sameWorkSetup(a,b,mode){
 const n=a?.snapshot?.n
 const setup=r=>workSetup(r.snapshot,r.snapshot?.setupsBySet?r.snapshot.reference:r.sets?.[0]?.setup||{},mode)
 // Compare setup across visits. Each visit's bodyweight and total load
 // are checked against that visit's prescription in measuredSetsIssue.
 return !!n&&n===b?.snapshot?.n&&compatibleSetup(n,setup(a),setup(b),true)
}
function matchingContext(actual,expected){
 if(!actual||!expected)return false
 if(actual===expected)return true
 // Archived model points store the ordered signature, not the setup object.
 try{
  const [name,...a]=JSON.parse(actual),[target,...b]=JSON.parse(expected)
  const fields=skillFields(name,true)
  if(name!==target||a.length!==fields.length||b.length!==fields.length)return false
  const setup=values=>setupForRead(name,Object.fromEntries(fields.map(([k],i)=>[k,values[i]])))
  const left=setup(a),right=setup(b)
  return fields.every(([key])=>!setupDifference(key,left[key],right[key]))
 }catch{return false}
}
// A set can depart from the prescribed wall setup. Its measured direction
// travels with the distance even when the magnitude happens to be identical.
function measuredUnit(unit,setup){
 if(unit!=='Target cm'&&unit!=='Deficit cm')return unit
 if(setup?.direction==='Deficit')return 'Deficit cm'
 if(['Raised target','Floor'].includes(setup?.direction))return 'Target cm'
 return unit
}
// In Quick log the direction starts at the tested value. Lowering a
// raised target to zero places it at hand level without changing units.
function depthSetup(unit,value,z){
 return unit==='Target cm'&&specified(value)&&+value===0&&z?.direction==='Raised target'?{...z,direction:'Floor'}:z
}
function setData(c,r,index){
 const setup=depthSetup(c.unit,r.value,{...r.setup})
 const row={number:index+1+(c.splitDone||0),reps:measureValue(c.x.n,setup,r.reps),value:r.value,unit:measuredUnit(c.unit,setup),
  rir:r.rir??'',setup}
 for(const k of ['elapsed','interrupted','stableConfirmed','stable','lineBreak'])if(r[k]!=null)row[k]=r[k]
 if(row.reps!==r.reps)row.enteredReps=r.reps
 if(specified(setup.bw)&&c.unit==='kg')row.systemKg=+(+setup.bw+Number(r.value)).toFixed(2)
 return row
}
function prescriptionIssue(a,value,minimumSets){
 const x=a.snapshot,m=x.model,depth=m?.kind==='depth'
 const unit=depth?'Depth':'Load'
 if(!specified(value)||!Number.isFinite(+value))return 'Missing '+unit.toLowerCase()
 if(specified(a.modelValue)&&+a.modelValue!==+value)return unit+' in the log differs from the model entry'
 const target=depth?Math.abs(m.next):x.loadKg??loadOn(x)
 const original=depth?null:x.originalTarget?.kg
 if(!depth&&m&&+target!==+m.next)return 'Prescribed load and model target disagree'
 if(minimumSets){
  const minimum=specified(original)?+original:+target
  const meets=r=>depth&&m.partial?+r.value<=minimum:+r.value>=minimum
  if(!minimumSets.every(meets))return unit+' below the prescribed difficulty'
 }else if(+value!==+target&&!(specified(original)&&+value===+original))return unit+' differs from the prescription'
 for(const loads of [a.stepUpLoads,a.setLoads]){
  if(!loads)continue
  if(!Array.isArray(loads)||minimumSets&&loads.length!==minimumSets.length||
     loads.some((v,i)=>!specified(v)||+v!==+(minimumSets?minimumSets[i].value:value)))return 'Check the individual set loads'
 }
 return ''
}
function measuredSetsIssue(a,strict,mode='progress'){
 const x=a.snapshot||{},sets=a.sets,n=x.n
 if(a.stopReason==='Pain')return 'Review symptoms before returning to this exercise'
 if(a.limitReview)return 'Review the measured load and active equipment limit'
 if(a.importPending||a.reviewedImport&&!a.standardSet)return 'Review the imported sets'
 if(a.shortRest)return 'Rest was cut short'
 if(a.split)return 'The session was interrupted'
 if(a.supportUsed)return 'Extra support was used'
 if(!Array.isArray(sets)||!sets.length)return strict?'Review the actual sets and setup':''
 const first=sets[0],texts=String(a.actual||'').trim().split(/[, ]+/).map(Number)
 if(texts.length!==sets.length||sets.some((r,i)=>!r||+r.reps!==texts[i]))return 'Reconcile the individual sets with the log'
 const depth=x.model?.kind==='depth',unit=depth?x.model.partial?'Target cm':'Deficit cm':'kg'
 if(sets.some(r=>r.unit!==unit))return depth?'Depth units or direction differ from the prescription':'Check the load units'
 if(sets.some(r=>!specified(r.value)||!Number.isFinite(+r.value)||+r.value<0))return depth?'Missing or invalid set depth':'Missing or invalid set load'
 if(x.classic2&&(x.valuesBySet||x.setupsBySet))return classic2MeasuredRows(a,strict,mode)
 const minimum=mode==='progress'&&!a.aux&&(depth||isWeightedPull(x)||n==='Weighted dip'||n==='Box HSPU')
 if(!minimum&&sets.some(r=>+r.value!==+first.value))return depth?'Depth differs between sets':'Load differs between sets'
 const value=depth?a.modelValue:a.actualLoad
 if(!specified(value)||+first.value!==+value)return depth?'Set depth differs from the log':'Set load differs from the log'
 if(!a.aux){
  const issue=prescriptionIssue(a,value,minimum?sets:null)
  if(issue)return issue
  if(mode==='progress'){
   const easier=easierSetIssue(a)
   if(easier)return easier
  }
 }
 if(a.setupChanged||a.speed==='New setup')return 'Setup marked as changed'
 if(!strict||a.aux)return ''
 if(!x.reference)return 'Review the original test setup'
 const kind=movementKind(n),ref=setupForRead(n,x.reference),initial=workSetup(x,setupForRead(n,first.setup),mode)
 for(const r of sets){
  const z=depthSetup(r.unit,r.value,setupForRead(n,r.setup)),issue=measuredIssue(n,z)
  if(issue)return issue
  if(z.line==='Broke'||r.lineBreak||r.interrupted&&!r.stableConfirmed)return 'Confirm clean time and technique'
  if(z.range&&z.range!=='Full')return 'Range differs from the full test range'
  if(['More','Less'].includes(z.assistance))return 'Assistance differs from the test'
  if(kind==='transition'&&[z.lower,z.transition,z.press].some(v=>v!=='Clean'))return 'Confirm lowering, transition and return'
  if(kind==='balance'&&(!+z.entries||+z.exits<+z.entries))return 'Record stable entries and controlled exits'
  if(measureValue(n,z,+r.reps)!==+r.reps)return 'Use the weaker side or best clean hold'
  if(isWeightedPull(x)||n==='Weighted dip'){
   if(+z.bw!==+x.reference.bw||+r.systemKg!==+(+z.bw+Number(r.value)).toFixed(2))return 'Check bodyweight and total load'
   if(z.assistance!=='None')return 'Assistance differs from the unassisted test'
   if(z.implement==='Bodyweight'&&+r.value>0)return 'Added load recorded as bodyweight'
  }
  if(kind==='box'&&!specified(x.reference.boxDepth))return 'Record a measured Box depth'
  if(kind==='wall'&&depth){
   const direction=+r.value===0?'Floor':r.unit==='Deficit cm'?'Deficit':'Raised target'
   if(z.direction!==direction||direction==='Deficit'&&!(+z.handHeight>=+r.value))return 'Confirm depth, direction and hand support height'
  }
  const setup=workSetup(x,z,mode)
  for(const [key,label,type] of skillFields(n)){
   const v=ref[key]
   if(!specified(v)||typeof type[0]==='number'&&specified(setup[key])&&+setup[key]===+v)continue
   if(setupDifference(key,v,setup[key]))return (optionalSetup[key]||label)+' differs from the test'
  }
  if(!compatibleSetup(n,initial,setup))return 'Setups differ between sets'
 }
 return ''
}

// Review comparable work separately from completion, symptoms and effort.
// A scheduled week is an address. Evidence is ordered by the training date.
function actualOrder(r,q){
 return (trainingDayNumber(r.a)??-Infinity)-(trainingDayNumber(q.a)??-Infinity)||r.n-q.n||r.tr.localeCompare(q.tr,'en',{numeric:true})
}
function evidenceIssue(s,t,a,n,includeRecovery=true,{ignoreReps=false}={}){
 const x=a?.snapshot
 if(!a||!x||!x.s)return 'Missing original dose'
 if(trainingDayNumber(a)==null)return 'Check the workout date'
 if(x.classic2&&a.calibration&&classic2Adjusted(a))return 'First-set calibration · Confirm the adjusted target on a full visit'
 if(a.resumed||a.easy||x.returning||x.rehab||['assisted','easy','reduced','return','bridge','deload','support'].includes(x.modification))return 'Return or modified work'
 if(a.form!=='yes'||a.slow!=='no'||a.speed==='Slower')return 'Check form and speed'
 const easier=easierSetIssue(a)
 if(easier)return easier
 if(!ignoreReps&&(a.complete!=='yes'&&stepUpOutcome(a)!=='Progress'||stepUpOutcome(a)==='Hold'))return 'Prescribed sets incomplete'
 if(includeRecovery&&(!a.joints||a.joints!=='ok'||+a.discomfort||highSymptoms(a)))return 'Recovery unconfirmed'
 if(includeRecovery&&s.evidenceVersion===2&&!recoveryConfirmed(a))return 'Confirm recovery on a later date'
 if(includeRecovery&&a.morning&&(!a.morning.date||a.morning.date<=a.workoutDate))return 'Confirm recovery on a later date'
 if(!a.actual?.trim())return 'Enter the actual work'
 const target=x.originalTarget||x,minimum=parseInt(target.r),reps=String(a.actual).trim().split(/[, ]+/).map(Number)
 if(!ignoreReps&&(!(minimum>0)||reps.length<target.s||!reps.slice(0,target.s).every((v,i)=>Number.isInteger(v)&&v>=targetAt(target,i))))return 'Full prescription not verified'
 if(t&&(x.testKey!==t.key||x.n.replace(/^Easy /,'Weighted ')!==t.name.replace(/^Easy /,'Weighted ')))return 'Different movement or variation'
 const setup=measuredSetsIssue(a,s.evidenceVersion===2)
 if(setup)return setup
 if(x.adaptiveSkill){const skill=adaptiveSkillSetIssue(a);if(skill)return skill}
 if(t&&s.evidenceVersion===2){
  const test=prescribedTest(s,n,t)
  if(a.sets.some(r=>equipmentIssue(s,x.n,n,r)))return 'Review active equipment and measured mass'
  if(x.model?.kind==='depth'&&!x.model.partial&&a.sets.some(r=>+r.value>wallCeiling(s)))return 'Depth exceeds the active wall deficit limit'
  if(x.grip&&x.grip!==test?.grip)return 'Restore the tested grip'
  if(x.n==='Weighted dip'&&x.reference?.dipSetup!==s.c.dipSetup)return 'Check the dip setup'
  if(x.n==='Box HSPU'&&(x.boxSetup||'')!==(s.boxSetup||''))return 'Restore the tested Box positions'
  if(x.n==='Wall HSPU partials'&&test?.depth<0&&x.handHeight!==s.c.handHeight)return 'Verify the hand position and deficit'
  // Weigh-ins affect future prescriptions. Compare completed work with the
  // bodyweight in the original prescription, even after a same-week update.
  if(x.reference?.bw&&x.model?.bw&&+x.reference.bw!==+x.model.bw)return 'Confirm bodyweight for the date of training'
  if(x.originalTarget&&x.originalTarget.kg>0&&+a.actualLoad<+x.originalTarget.kg)return 'Confirm the original load'
 }
 return ''
}
function proofFor(s,t,work){
 const rows=work.slice().sort(actualOrder).map(r=>({...r,id:r.n+'-'+r.tr,day:trainingDayNumber(r.a),
  issue:evidenceIssue(s,t,r.a,r.n)||(r.v!=='Progress'?'Resolve the last effort or recovery check':'')}))
 const map=new Map()
 for(const r of rows){
  const key=r.tr+'@'+r.day,prior=map.get(key)
  if(!prior||r.issue)map.set(key,r)
 }
 const unique=[...map.values()],matched=unique.filter(r=>!r.issue&&r.day!=null)
 const roles=isWeightedPull({n:t.name})?[t.tracks[0],t.tracks.at(-1)]:t.tracks
 const missing=roles.find(tr=>{
  const z=matched.filter(r=>r.tr===tr)
  return z.length<2||z.at(-1).day-z[0].day<7||new Set(z.map(r=>r.n)).size<2
 })
 let recent,changed
 // A miss at extra weight earns no credit, but it does not invalidate two
 // earlier qualifying weeks. All other eligibility checks still apply.
 const neutral=r=>r.v==='Hold'&&weightedMiss(r.a)==='heavier'&&!evidenceIssue(s,t,r.a,r.n,true,{ignoreReps:true})
 for(const tr of t.tracks){
  const group=unique.filter(r=>r.tr===tr&&!neutral(r)),last=group.at(-1)
  // A planned lower bound is successful but adds no evidence for the
  // optional set. Two preceding full weeks must still earn the increase.
  const lower=last?.v==='Progress'&&rangeMet(last.a.snapshot,last.a)&&!measuredSetsIssue(last.a,s.evidenceVersion===2)
  if(last?.issue&&!lower||group.some(r=>r.day==null))recent=last?.issue?last:group.find(r=>r.day==null)
  if(s.evidenceVersion===2&&last&&!last.issue){
   const series=matched.filter(r=>r.tr===tr)
   const aligned=series.filter(r=>sameWorkSetup(r.a,last.a,'progress'))
   if(series.length>1&&(aligned.length<2||last.day-aligned[0].day<7))changed=last
  }
 }
 const requiredHint=isWeightedPull({n:t.name})?' on volume and strength days':''
 const reason=recent?.issue||(changed?'The latest setup needs a second matched session':
  missing?'Log two recovered weeks at least seven days apart'+requiredHint:'')
 return {reason,eligible:!reason,rows,matched,needed:missing,issueId:recent?.id||changed?.id,
  completed:unique.filter(r=>r.a.complete==='yes').length,
  comparable:unique.filter(r=>!evidenceIssue(s,t,r.a,r.n,false)).length,
  recovered:matched.length,distinct:new Set(matched.map(r=>r.day)).size,
  span:matched.length?matched.at(-1).day-matched[0].day:0}
}
function interruptionReview(s,t,asOf){
 const dates=Object.values(s.logs||{}).filter(a=>a.snapshot?.testKey===t.key&&trainingDayNumber(a)!=null&&a.actual?.trim()).map(a=>a.workoutDate).sort()
 const latest=dates.at(-1)||bench(s,s.week,t)?.date
 if(!latest||!asOf)return null
 const elapsed=(Date.parse(asOf)-Date.parse(latest))/86400000
 if(!Number.isFinite(elapsed)||elapsed<21)return null
 const choice=s.gapChecks?.[t.key]
 const reason=choice?.since===latest?choice.answer:''
 return {latest,elapsed,reason,action:reason==='trained'?'Compare recent outside training':reason==='off'?'Review a comfortable return':reason==='restricted'?'Review restrictions before training':'Check the break before increasing'}
}
// Suggestions for retrospective review only. These functions do not mutate a
// prescription, turn missing RIR into zero, or score video as effort.
function effortReplay(s,t,end=17,asOf){
 const records=historyFor(s,t,1,end).filter(r=>!recovery(r.n)).sort(actualOrder)
 const proof=proofFor(s,t,records.filter(r=>r.n>=Math.max(1,end-4)))
 const slots=t.tracks.map(tr=>{
  const list=records.filter(r=>r.tr===tr),last=list.at(-1)
  const observed=r=>{
   const a=r.a,z=a.snapshot
   if(evidenceIssue(s,t,a,r.n)||!Number.isFinite(+z.rir)||!(+z.rir>0)||!specified(a.firstRir)||!specified(a.lastRir))return 'uncertain'
   if(parseInt(a.firstRir)<+z.rir)return 'first'
   if(parseInt(a.lastRir)<+z.rir&&parseInt(a.firstRir)-parseInt(a.lastRir)>=1)return 'late'
   return 'steady'
  }
  const lastDay=last&&trainingDayNumber(last.a)
  const prior=list.findLast(r=>trainingDayNumber(r.a)!=null&&trainingDayNumber(r.a)<lastDay)
  const code=last?observed(last):'uncertain'
  const repeat=prior&&lastDay-trainingDayNumber(prior.a)>=7&&lastDay-trainingDayNumber(prior.a)<=21&&
   observed(prior)===code&&sameWorkSetup(prior.a,last.a)&&
   prior.a.actualLoad===last.a.actualLoad&&prior.a.modelValue===last.a.modelValue&&prior.a.snapshot.grip===last.a.snapshot.grip&&
   prior.a.snapshot.rir===last.a.snapshot.rir
  const hint=code==='first'?'First set hard · review starting load or range':code==='late'?
   repeat?'Repeated late drop · review final set and rest':'Late drop · check rest and repeat before changing sets':code==='steady'?'On target · no adjustment':'Effort or matched setup missing'
  return {tr,code,repeat:!!repeat,hint,id:last?last.n+'-'+tr:''}
 })
 return {slots,proof,gap:interruptionReview(s,t,asOf)}
}

// Explicit setup checks are shared by the review, model and history.
function testEvidenceIssue(t,a){
 if(!a||a.skip)return 'No completed test.'
 if(a.cluster)return 'Too many tests on the same day.'
 if(a.needsReview||a.importPending)return 'Review the imported test.'
 if(a.setupChanged)return 'Test setup marked as changed.'
 if(a.form==='no'||a.slow==='yes')return 'Technique or speed changed during the test.'
 const name=a.wallSlot?'Deficit wall HSPU':t.name,z=setupForRead(name,a.setupValues,a)
 const issue=measuredIssue(name,z)
 if(issue)return issue
 if(z.line==='Broke'||z.range&&z.range!=='Full'||['More','Less'].includes(z.assistance))return 'Check clean technique, range and assistance.'
 if(movementKind(name)==='transition'&&[z.lower,z.transition,z.press].some(v=>v!=='Clean'))return 'Verify both phases and the transition.'
 if(movementKind(name)==='balance'&&(!+z.entries||+z.exits<+z.entries))return 'Confirm stable entries and exits.'
 if(movementKind(name)==='unilateral'&&Math.min(+z.left,+z.right)!==+a.max)return 'Use the weaker side.'
 if(movementKind(name)==='wall'){
  const depth=a.wallSlot?-a.wallDeficit:a.depth
  if(depth!=null&&(z.direction!==(depth<0?'Deficit':depth>0?'Raised target':'Floor')||
    depth<0&&+z.handHeight<Math.abs(depth)))return 'Confirm signed depth and hand height.'
 }
 if(boxDay(t)&&!a.wallSlot&&+z.boxDepth!==parseFloat(t.setup))return 'Match the tested Box depth.'
 if(isWeightedPull({n:name})||name==='Weighted dip'){
  if(+a.bw!==+z.bw)return 'Check the test bodyweight.'
  if(z.assistance!=='None')return 'Assistance differs from the unassisted test.'
  if(+a.kg>0&&z.implement==='Bodyweight')return 'Added load recorded as bodyweight.'
  if(isWeightedPull({n:name})&&z.grip!==a.grip)return 'Check the test grip.'
 }
 return ''
}
function equipmentIssue(s,n,w,row){
 if(!row||!specified(row.value)||!Number.isFinite(+row.value))return ''
 const bw=specified(row.setup?.bw)?+row.setup.bw:bodyAt(s,w)
 if((isWeightedPull({n})||(s.c.adaptive||s.c.pull==='general')&&adaptiveStationPull(n)&&+row.value>0)&&(!pullAllowed(s,w,row.value)||bw+Number(row.value)>+s.c.stationKg))return 'The combined load exceeds the active pulling station limit.'
 if(n==='Weighted dip'&&!dipAllowed(s,w,row.value,bw))return 'Check the active dip station, setup and combined load.'
 if(n==='Box HSPU'&&!(s.c.classic2?classic2VestAllowed(s,row.value):vestAllowed(s,row.value)))return s.c.classic2?'Check the measured vest against the wearable minimum, balanced step and limit.':'The measured vest exceeds the active limit.'
 return ''
}
