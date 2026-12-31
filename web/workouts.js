// Display, print and Liftoscript share this session view. Original exercise
// indices stay stable, including in deload weeks that already contain logs.
function isolationFinishRir(x){
 return x.adaptive&&x.adaptiveRole==='isolation'&&!x.light&&!x.modified&&!x.modification&&!x.returning&&x.finalRir
}
function stageLabel(x){
 return x.s&&(x.primer?'Technique primer':x.progression?.state)||''
}
function prescribedRirText(x){
 const last=isolationFinishRir(x)
 return last?(x.s>1?x.rir+' RIR earlier · ':'')+'Final set '+last+' RIR':x.rir+' RIR'
}
function skillCheckIssue(n,z={},test=true){
 const kind=movementKind(n)
 if(kind==='unilateral'){
  if(!specified(z.left)||!specified(z.right))return 'Record clean reps for both sides. The weaker side counts.'
  if(test&&(+z.left>3||+z.right>3))return 'Record up to three singles per side.'
  if(!specified(z.direction))return 'Record the assistance direction for both sides.'
 }
 if(kind==='transition'&&[z.lower,z.transition,z.press].some(v=>!specified(v)))return 'Record the lowering, transition and return.'
 if((kind==='unilateral'||kind==='transition')&&!specified(z.assistance))return 'Record the assistance for these singles.'
 if(kind==='balance'&&[z.attempts,z.entries,z.exits,z.best].some(v=>!specified(v)))return 'Record attempts, stable entries, controlled exits and best hold.'
 return ''
}
function sessionWeek(s,w,forecast=false){
 const days=plan(s,w,forecast)
 days.forEach(d=>{d.benchmarks=[];d.practice=[]})
 if(!s.tests||![4,8,16].includes(w))return days
 const c=s.c,items=movements(s,w),last=days.length-1
 const wallMode=c.push==='wall'&&c.p!==1||c.push==='ninety'&&c.p===1
 const slots=days.map(()=>0)
 for(const [index,t] of items.entries()){
 const a=prescribedTest(s,w,t),e=reviewEvidence(s,t,w+1)
 if(!a||a.skip)continue
 const primary=/Wall HSPU|Full-ROM wall/.test(t.name)
 const pull=/pull-up|chin-up|front lever|ring row/i.test(t.name)
 const weighted=isWeightedPull({n:t.name})
 const testKg=weighted?pullRetestKg(s,w,a):a.kg
 const deep=t.wallSlot==='strength'||t.name==='Box HSPU'&&t.setup.includes('cm deficit · ')
 const positions=t.tracks.map(tr=>+tr.split('-')[0])
 let day=last
 if(c.days===4)day=pull?3:2
 if(c.days===3){
 if(primary||deep)day=2
 else if(weighted||positions.includes(1)&&!positions.includes(2))day=1
 else if(positions.includes(2))day=2
 else day=1
 }
 const id=w+'-'+index,record=s.benchmarks?.[id]
 if(c.days===2&&items.length>2&&positions[0]===0&&!primary&&t.name!=='Weighted dip'&&!weighted)day=0
 if(c.days===2&&pull&&items.length>2)day=0
 if(c.adaptive)day=c.days===3&&pull&&c.push!=='general'&&c.push!=='none'?1:last
 // The wall and both box tests use separate visits. Keep an existing
 // appointment or a legacy cycle that already logged the first day.
 if(c.classic2&&wallMode&&primary&&!t.tracks.some(tr=>s.logs?.[w+'-'+tr]))day=0
 if(record?.day!=null)day=record.day
 // Earlier practice on a shared track does not replace the scheduled test.
 if(t.tracks.some(tr=>parseInt(tr)>=day&&s.logs[w+'-'+tr]))continue
 const d=days[day],ready=s.readiness?.[w+'-'+day]
 const peak=weighted&&s.peaks?.[w-3]?.key===t.key
 if(peak)continue
 const reason=!record&&t.name==='Weighted dip'&&!dipAllowed(s,w,a.kg)?'Review dip supports and combined limit':!record&&returnStatus(s,recoveryGroup(t.name)).mode?'Paused · Review Recovery':weighted&&safeGrip(a.grip)==='Grip unconfirmed'?'Check grip in Goal settings':weighted&&!pullAllowed(s,w,testKg)?'Review station rating':boxDay(t)&&!(c.classic2?classic2VestAllowed:vestAllowed)(s,boxVest(c,t,a))?(c.classic2?'Review vest minimum, step and limit':'Review vest limit'):wallLimitConflict(s,t,a)?'Review wall deficit limit':e.pause?'Paused after symptoms':e.pending?'Morning check pending':e.failed&&!formRetestAllowed(s,t,w+1,e)||e.slow?'Recovery or form needs attention':ready&&ready!=='normal'?'Recovery day':''
 let setup=t.setup
 if(primary&&t.name==='Wall HSPU partials')setup=wallGuide(s,a.depth??c.block)
 if(t.name==='Box HSPU')setup=boxDescription(s,t,a)
 if(t.weighted)setup='+'+testKg+' kg added · '+(weighted?safeGrip(a.grip):t.setup+' · '+(a.dipSetup||s.c.dipSetup||'Check dip equipment'))
 const skill=(c.adaptive||c.classic2)&&movementKind(t.name)
 const cue=skill==='balance'?'5 rested attempts · record entries, exits and best hold':
  skill==='transition'?'Up to 3 rested singles · count complete returns':
  skill==='unilateral'?'Up to 3 singles per side · record both sides, weaker side scores':''
 const target=cue||(t.seconds?'1 clean hold':weighted?'1 × 5–8 clean reps':'1 clean max set')
 const b={id,index,t,a,day,setup,target,record,weighted,testKg,primary,reason,eligible:!c.adaptive&&!c.classic2&&e.eligible,deep}
 if(cue)b.adaptiveSkill=true
 d.benchmarks.push(b)
 if(reason||record?.skip)continue
 slots[day]++
 for(const x of d.list)if(x.key===t.key)x.replaced=true
 // A Wednesday retest replaces the later duplicate pull in this deload.
 for(let n=day+1;n<days.length;n++)for(const x of days[n].list)if(x.key===t.key)x.replaced=true
 if(!c.adaptive&&!c.classic2&&wallMode&&c.days===3&&t.name==='Box HSPU'&&!deep&&!s.readiness?.[w+'-0']){
 const r=Math.min(3,Math.max(1,Math.floor(a.max/2)))
 days[0].practice.push({n:t.name,s:2,r,rest:3,rir:4,note:setup+' · Easy practice, assist as needed'})
 }
 }
 days.forEach((d,i)=>{
 d.benchmarks.sort((a,b)=>Number(b.primary)-Number(a.primary))
 // Do not schedule more than two maximal efforts in a single session.
 let count=0
 for(const b of d.benchmarks)if(!b.reason&&!b.record?.skip)b.separate=++count>2
 if(slots[i]){
 d.title='Benchmark day'
 d.tips=['Warm up, take two easy practice sets, then rest 3–5 min. Stop at the first technique break or significant slowing. Never push through pain.'+(slots[i]>1?' Rest 8–10 min between tests. Move the next test to a fresh day if fatigued.':'')+' Record your results and confirm recovery the next morning.']
 }
 const list=d.list.filter(x=>!x.replaced).concat(d.practice)
 d.count=list.length+slots[i]
 if(!d.count){d.title='Recovery';d.tips=['No extra work after retesting. Use the block review when recovered.']}
 const onDay=d.benchmarks.filter(b=>!b.reason&&!b.record?.skip&&!b.separate&&!s.visits?.[b.id]?.date).length
 if(d.count&&s.readiness?.[w+'-'+i]!=='rest')d.time=list.length||onDay?sessionMinutes(list,onDay):0
 else d.time=0
 })
 return days
}
function testScheduleText(s,w){
 if(w===12&&s.c.classic2)return (classic2Recovery(s,w)?'Lighter week':'Normal work')+' · Review recovery without retesting.'
 if(classicExtras(s.c)&&!movements(s,w).length)return 'Deload · Review your rep ranges and recovery. No max tests.'
 if(w===12)return s.c.adaptive?'Review recovery and repeat the last good dose if needed. No retest.':'Deload only · Review each movement before weeks 13–16.'
 const plans=sessionWeek(s,w).map(d=>{
 const tests=d.benchmarks.filter(b=>!b.reason&&!b.record?.skip)
 return tests.length?d.day+' · '+tests.map(b=>b.t.name+(s.c.classic2&&boxDay(b.t)?' ('+boxDay(b.t)+')':'')+(b.separate?(s.visits?.[b.id]?.date?' (fresh day '+s.visits[b.id].date+')':' (choose a visit or carry)'):'')).join(' + '):''
 }).filter(Boolean)
 return plans.length?'Retests · '+plans.join('  /  '):'Easy work only. Carry forward any benchmark you cannot repeat safely.'
}

// Reorder a display copy only. The original slot index stays in each log ID.
function orderWallPrimer(array,get,isTest=()=>false){
 const i=array.findIndex(v=>!isTest(v)&&get(v).primer)
 if(i<0)return array
 const box=array.find(v=>!isTest(v)&&get(v).n==='Box HSPU')
 if(box){
  const [primer]=array.splice(i,1)
  array.splice(array.indexOf(box),0,primer)
 }
 return array
}
function displaySlots(d,c){
 const slots=d.list.map((x,j)=>({x,j}))
 if(c.classic2)orderWallPrimer(slots,v=>v.x)
 return slots
}
function liftName(n){
 if(accessoryIndex.has(n))return accessoryIndex.get(n).lift
 const dict={
 'Deficit wall HSPU':'Handstand Push Up','Wall HSPU partials':'Handstand Push Up','Full-ROM wall HSPU':'Handstand Push Up','Freestanding HSPU':'Handstand Push Up',
 'Box HSPU':'Pike Push Up','Pike push-up':'Pike Push Up',

 'Neutral cable pulldown':'Lat Pulldown, Cable','Neutral-grip pulldown':'Lat Pulldown, Cable','Ring row':'Ring Row',
 'Reverse fly':'Reverse Fly, Dumbbell',
 'Protracted plank':'Plank','Hollow body hold':'Hollow Body Hold','Pseudo planche push-up':'Pseudo Planche Push Up',
 'Close-grip push-up':'Diamond Push Up','Scapular push-up':'Push Up','Box pike shrug':'Pike Push Up',
 'Wall heel pulls':'Handstand','Wall handstand':'Handstand','Freestanding handstand':'Handstand',
 'Assisted 90° push-up':'Handstand Push Up','90° push-up':'Handstand Push Up'
 }
 if(dict[n])return dict[n]
 if(/front lever/i.test(n))return 'Dead Hang'
 if(/planche/i.test(n))return 'Plank'
 if(/dip/i.test(n))return 'Chest Dip'
 if(/chin-up/i.test(n))return 'Chin Up'
 if(/pull/i.test(n))return 'Pull Up'
 throw Error('No exercise mapping for '+n)
}
function plain(v){return String(v).replace(/[\r\n]/g,' ').replace(/–/g,'-').replace(/·/g,'-').replace(/×/g,'x').replace(/°/g,' degree').trim()}
function liftLabel(n){return plain(n).replace(/[^a-zA-Z0-9 ]/g,' ').split(/ +/).filter(Boolean).map(s=>s[0].toUpperCase()+s.slice(1)).join('')}
function liftLine(x,tag,rest){
 const n=x.n,title=tag+liftLabel(n)
 const equipment=/, /.test(liftName(n))?'':', Bodyweight'
 const time=String(x.r).endsWith('s'),r=plain(x.r).replace(/s$/,'')
 const kg=x.loadKg!==undefined?x.loadKg:x.note.match(/\+(\d+(?:\.\d+)?) kg/)?.[1]
 const load=kg?' '+kg+'kg':''
 const pause=(rest||Math.round(x.rest*60))+'s'
 const timer=time?r.split('-')[0]+'s'+(x.test?'+':'')+'|'+pause:pause
 const reps=x.test?(time?'1':x.weighted?'5-8':'1+'):time?'1':r
 const split=x.valuesBySet||x.setNotes
 const detail=[n,stageLabel(x),x.note,split?dose(x):'',isWeightedPull(x)&&x.grip&&!x.note.includes(x.grip)?x.grip:'',x.missingWeek?'Earlier work unlogged. Check Dead Strict before training.':'',x.test?(x.testCue||'One clean test.')+' Stop before a grind or form loss. Enter result in Dead Strict.':x.skillAttempts?dose(x):x.rir!=='–'?prescribedRirText(x):'',time&&!split?(x.test?'Stop the count-up at your clean limit.':'Hold '+r+' seconds.'):''].filter(Boolean).join(' · ')
 const adjustment=x.adjustment?' · '+dose(x)+' · '+x.adjustment.reason:x.checkSetup?' · '+x.checkSetup:''
 // Liftosaur has no conditional last set. Export the earned minimum and
 // keep the optional set and stop rule in the exercise instructions.
 const count=x.minSets||x.s
 const sets=(split||x.repsBySet&&!time)&&!x.test?Array.from({length:count},(_,j)=>{
  const kg=x.valuesBySet&&x.model?.kind!=='depth'?' '+x.valuesBySet[j]+'kg':load
  const n=targetAt(x,j)
  return '1x'+(time?1:n)+kg+' '+(time?n+'s|'+pause:timer)
 }).join(', '):(x.skillAttempts||count)+'x'+reps+load+' '+timer
 return '// '+plain(detail+adjustment)+'\n'+title+': '+liftName(n)+equipment+' / '+sets+' / warmup: none'
}
function liftScript(s,weeks,forecast=weeks.length>1){
 let chunks=[],manifest=[],skipped=[],aliases=new Set(),total=0
 for(const w of weeks){
 const parts=[],booked=new Map()
 for(const d of sessionWeek(s,w,forecast)){
 const lines=[],notes=[],extra=[]
 if(d.budget)notes.push(plain(budgetNote(d)))
 function emit(x,tag,rest,to=lines,dayName=''){
 if(/planche|front lever|90°|shrug|heel pulls|scapular|ring push|one-arm|assisted|close-grip|box hspu/i.test(x.n))aliases.add(x.n+' → '+liftName(x.n))
 if(x.id||x.auxId)manifest.push({week:chunks.length+1,w,day:dayName||(to===extra?'Separate test '+(extra.length+1)+' after '+d.day:d.day+' '+plain(d.title)),id:x.id||x.auxId,label:tag+liftLabel(x.n),name:liftName(x.n),n:x.n,test:!!x.test,time:String(x.r).endsWith('s'),note:x.note,...(x.valuesBySet&&x.model?.kind!=='depth'?{valuesBySet:x.valuesBySet}:{})})
 to.push(liftLine(x,tag,rest))
 total++
 }
 const tests=d.benchmarks.filter(b=>{
  if(b.reason||b.record?.skip)return false
  if(s.evidenceVersion===2&&b.separate&&!s.visits?.[b.id]?.date){
   skipped.push('W'+w+' '+b.t.name+' · choose a visit or carry in Dead Strict')
   notes.push(plain(b.t.name)+' · choose a fresh visit or carry the previous test in Dead Strict.')
   return false
  }
  return true
 })
 for(const [k,b] of tests.entries()){
 const selected=s.visits?.[b.id]?.date
 if(selected&&!booked.has(selected))booked.set(selected,[])
 const x={id:b.id,n:b.t.name,note:b.setup+(s.visits?.[b.id]?.date?' · Planned '+s.visits[b.id].date:''),test:true,weighted:b.weighted,s:1,r:b.t.seconds?b.a.max+'s':1,rest:5}
 if(b.adaptiveSkill){
  x.testCue=b.target
  if(movementKind(b.t.name)==='balance')x.skillAttempts=5
 }
 emit(x,'Test'+(b.t.wallSlot?b.t.wallSlot==='strength'?'Deep':'Volume':b.t.name==='Box HSPU'?(b.deep||b.t.setup==='Comfortable depth'?'Deep':'Volume'):b.t.name==='Weighted dip'?(b.t.setup.startsWith('Lighter')?'Light':'Heavy'):''),selected?540:k<tests.length-1?540:300,selected?booked.get(selected):b.separate?extra:lines,selected?'Fresh tests '+selected:'')
 }
 if(tests.length)notes.push('Two easy warm-up sets, then 3-5 min rest. Test only when recovered. Allow 8-10 min between tests or split across fresh days.')
 const exercises=d.list.concat(d.practice)
 if(typeof studio!=='undefined')studio.order(exercises,x=>x,s.c)
 else if(s.c.classic2)orderWallPrimer(exercises,x=>x)
 for(const x of exercises){
 if(x.replaced)continue
 if(!x.s)continue
 emit(x,'')
 }
 if(lines.length){
 const header=(notes.length?'// '+notes.join(' ')+'\n':'')+'## '+d.day+' '+plain(d.title)
 parts.push(header+'\n\n'+lines.join('\n\n'))
 }else skipped.push('W'+w+' '+d.day)
 extra.forEach((line,i)=>parts.push('// On another fresh day, warm up before the test.\n## Separate test '+(i+1)+' after '+d.day+'\n\n'+line))
 }
 for(const [date,tests] of booked)parts.push('// Confirm timing and recovery before testing. Warm up and rest fully.\n## Fresh tests '+date+'\n\n'+tests.join('\n\n'))
 const title=classicExtras(s.c)?trainingThemes(s.c)[phase(w)][0]:w>=13?fourthName(s):phaseNames[phase(w)]
 if(parts.length)chunks.push('// Dead Strict week '+w+(forecast||previewing(s,w)?' - projection only. Review in Dead Strict before training.':'')+' Warm up before work sets.\n# Week '+w+' '+title+((s.c.classic2?classic2Recovery(s,w):recovery(w)&&!(s.c.adaptive&&w===12))?' Deload':s.c.classic2&&w===15?' Taper':'')+'\n\n'+parts.join('\n\n'))
 }
 return {manifest,script:chunks.join('\n\n'),skipped,aliases:[...aliases],total}
}
