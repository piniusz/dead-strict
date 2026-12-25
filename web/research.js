// Optional, local-only observations. Nothing here changes a training target.
// The three protocols freeze their question before accepting observations.
globalThis.studies=(()=>{
 const key=()=>'studies-v1-'+(read('cloud',{}).owner||'device')
 const data=()=>read(key(),{})
 const act=(k,name,main=false)=>'<button type="button" class="'+(main?'primary':'btn')+'" data-study="'+esc(k)+'">'+name+'</button>'
 const day=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/86400000)
 const choice=(k,text)=>'<label class="field"><input required type="checkbox" name="'+k+'">'+text+'</label>'
 const box=(label,name,min,max,step=1)=>'<label>'+label+'<input type="number" step="'+step+'" min="'+min+'" max="'+max+'" required name="'+name+'"></label>'
 const ownerGuard=()=>JSON.stringify([key(),state.edition||'',JSON.stringify(data())])
 function store(k,value,guard){
  if(guard!==ownerGuard())return saveProblem('This study or plan changed. Reopen it before adding an observation.')
  const out=data()
  if(value==null)delete out[k];else out[k]=value
  return write(key(),out)
 }
 function locked(s){
  return !!(returnStatus(s,'push').mode||elbowHold(s)==='all'||s.c.push==='none'||Object.values(s.logs||{}).some(a=>!a.joints&&recoveryGroup(a.snapshot?.n||'')==='push'))
 }
 function link(){
  const place=$('#deeper')
  if(!place||$('#studyButton'))return
  place.insertAdjacentHTML('beforeend','<button id="studyButton" class="btn wide" type="button">Training studies</button>')
  $('#studyButton').onclick=home
 }
 function view(title,body,buttons={}){
  show(title,'<div id="studyPanel">'+body+'</div>')
  const host=$('#studyPanel')
  host.onclick=e=>{
   const k=e.target.closest('button')?.dataset.study
   if(k==='home')home()
   else if(k&&buttons[k])buttons[k]()
  }
  return host
 }
 const back=()=>'<div class="toolGrid">'+act('home','All studies')+'</div>'
 function home(){
  const d=data(),guard=ownerGuard()
  view('Training studies','<p>Optional and private to this browser. You decide what to record or export. Study results never adjust a plan.</p>'+
    '<section class="brief"><h3>Deep Box comparison</h3><p>One question after a full cycle. How many clean first-set reps change with a two-second bottom pause?</p>'+
    act('pair',d.pair?'Review the comparison':'See the protocol')+'</section>'+
    '<section class="brief"><h3>When do I peak?</h3><p>Compare the same first-set result across at least three complete loading blocks. Block timing stays fixed.</p>'+
    act('peaks',d.peak?'Review matching blocks':'Choose an outcome')+'</section>'+
    '<section class="brief"><h3>What would athletes return for?</h3><p>Two fictional workout decisions. Compare a short check-in with full review. Collect answers with consent.</p>'+
    act('study','Run a local study')+'</section>'+
    '<p>Form Lab also supports blind counts and comparison of matched clips.</p>'+
    (Object.keys(d).length?'<div class="toolGrid">'+act('download','Export study data')+act('erase','Erase local studies')+'</div><p>Export includes private training outcomes, setup and anonymous responses. Keep it private.</p>':''),
    {pair,peaks,study,download:()=>downloadLocal('dead-strict-studies.json',JSON.stringify({...d,...(d.peak?{currentPeakResults:peakResults(d.peak,observations())}:{})},null,2)),
    erase:()=>{if(confirm('Erase all local study entries, including anonymous responses? Your plan stays intact.')&&guard===ownerGuard()&&write(key(),{}))home()}})
 }
 // The active copy wins when an archive contains the very same cycle.
 function observations(plans=[state,...read('saved',[]).map(v=>v.state)]){
  const found=[],seen=new Set()
  for(const s of plans){
   if(!s?.cycleId||seen.has(s.cycleId))continue
   seen.add(s.cycleId)
   for(const [id,a] of Object.entries(s.logs||{})){
    const x=a.snapshot,first=a.sets?.[0],w=Number(id.split('-')[0])
    if(!x?.slotId||a.aux||!first||!w||w>16||recovery(w)||!a.morning?.date||a.morning.response!=='ok'||
     x.variationId||x.modification||a.variationId||a.familiarization||a.calibration||a.stopReason&&a.stopReason!=='Planned'||
     !specified(first.rir)||!/^[0-4]$/.test(String(first.rir))||String(x.r).endsWith('s')||!a.loggedAt||!a.workoutDate||
     a.morning.date>localDate()||!a.standardSet||evidenceIssue({...s,evidenceVersion:2},null,a,w))continue
    const bw=+first.setup?.bw||+bodyAt(s,w)
    if(!bw||!Number.isFinite(bw)||!+first.reps||first.number!==1)continue
    const sig=JSON.stringify([x.goalId,x.stageId,x.slotId,x.slotPurpose,skillSignature(x.n,first.setup),first.unit,+first.value,bw,+first.rir])
    const label=x.n+' · '+x.slotId+' · '+first.value+' '+first.unit+' · '+bw+' kg BW · '+first.rir+' RIR'
    const date=a.workoutDate
    const stamp=JSON.stringify([s.cycleId,id,date,sig,+first.reps,a.morning.date,a.updatedAt])
    found.push({id,date,stamp,loggedAt:a.loggedAt,week:w,block:s.cycleId+'/'+blockStart(w),cycle:s.cycleId,
     goal:x.goalId,slot:x.slotId,name:x.n,sig,label,bw,setup:first.setup,kg:+first.value,rir:+first.rir,reps:+first.reps})
   }
  }
  return found.sort((a,b)=>b.date.localeCompare(a.date))
 }
 const desc=r=>'<b>'+esc(r.label)+'</b><br>'+esc(measureUI.brief(r.name,r.setup))
 const distinct=rows=>rows.filter((a,i)=>rows.findIndex(b=>b.sig===a.sig)===i)
 const optList=rows=>'<label>Reference set<select name="ref" required><option value="">Select a recovered set</option>'+
  rows.map((r,i)=>opt(i,r.date+' · '+r.label,'-')).join('')+'</select></label><p id="reference"></p>'
 function showRef(form,rows){
  form.elements.ref.onchange=()=>{
   const r=rows[form.elements.ref.value]
   $('#reference').innerHTML=r?desc(r):''
  }
 }
 function entered(o,ref,d){
  return o.sig===ref.sig&&o.date>=d.start&&Date.parse(o.loggedAt)>Date.parse(d.created)&&!d.existing.includes(o.cycle+'/'+o.id)
 }
 function peakResults(d,rows){
  const candidates=rows.filter(o=>entered(o,d.ref,d))
  const checked=candidates.filter(r=>d.reviewed.includes(r.stamp))
  const groups=new Map(),count=new Map()
  for(const r of checked){
   if(!groups.has(r.block))groups.set(r.block,[])
   groups.get(r.block).push(r)
   count.set(r.date,(count.get(r.date)||0)+1)
  }
  const blocks=[]
  for(const group of groups.values()){
   const ordered=group.sort((a,b)=>a.week-b.week)
   if(ordered.length!==3||ordered.some((r,i)=>(r.week-1)%4!==i||count.get(r.date)!==1||
    i>0&&(day(r.date,ordered[i-1].date)<4||day(r.date,ordered[i-1].date)>10)))continue
   const reps=ordered.map(r=>r.reps),best=Math.max(...reps)
   blocks.push({dates:ordered.map(r=>r.date),reps,weeks:reps.flatMap((v,i)=>v===best?[i+1]:[])})
  }
  const weeks=blocks.flatMap(r=>r.weeks)
  return {blocks,range:blocks.length<3?null:[Math.min(...weeks),Math.max(...weeks)],candidates}
 }
 function peaks(){
  const d=data().peak,guard=ownerGuard(),rows=observations(),choices=distinct(rows)
  const protocol='<p>Outcome fixed in advance · clean first-set reps at the same reported reserve, load, bodyweight, setup and slot. Review freshness, order and rest for each new session. Count weeks 1–3 on distinct dates, 4–10 days apart. Include ties. Exclude deloads, incomplete blocks and repeat dates.</p>'
  if(!d){
   view('Register peak timing',protocol+(choices.length?'<form id="peakForm">'+optList(choices)+choice('register','Use this reference prospectively. Earlier work cannot count.')+
    '<button class="primary wide">Register outcome</button></form>':'<p>First record a measured rep exercise with setup confirmed, first-set reserve and a good later recovery check. This supplies a reference only.</p>')+back())
   const form=$('#peakForm')
   if(!form)return
   showRef(form,choices)
   form.onsubmit=e=>{
    e.preventDefault()
    const ref=choices[form.elements.ref.value]
    if(ref&&store('peak',{ref,start:localDate(),created:new Date().toISOString(),metric:'clean-first-set-reps',reviewed:[],
     existing:rows.map(r=>r.cycle+'/'+r.id)},guard))peaks()
   }
   return
  }
  const {blocks,range,candidates}=peakResults(d,rows)
  const status=range?'Observed best weeks · '+(range[0]===range[1]?range[0]:range.join('–'))+' including ties. Descriptive only.':'Need three comparable blocks before reporting the range.'
  view('Peak timing','<section class="brief">'+desc(d.ref)+'<p>Since '+esc(d.start)+' · '+blocks.length+' complete blocks</p><b>'+status+'</b><p>Keep the current block length.</p></section>'+
   protocol+(blocks.length?'<h3>Verified blocks</h3>'+blocks.map(b=>'<p>'+b.dates[0]+' · '+b.reps.join(' / ')+' reps · best in week '+b.weeks.join(' and ')+'</p>').join(''):'')+
   (candidates.length?'<form id="peakChecks"><fieldset><legend>Fresh, same warm-up, order and rest</legend>'+
     candidates.map((r,i)=>'<label class="field"><input type="checkbox" name="check" value="'+i+'" '+(d.reviewed.includes(r.stamp)?'checked':'')+'>'+esc(r.date)+' · W'+r.week+' · '+r.reps+' reps</label>').join('')+
    '</fieldset><button class="btn wide">Save freshness review</button></form>':'<p>No new matched, measured sessions with recovery yet. Earlier sets and mismatches are excluded.</p>')+
   act('clear','End and erase this study')+back(),{clear:()=>{if(confirm('Erase this peak registration and freshness checks?')&&store('peak',null,guard))peaks()}})
  const form=$('#peakChecks')
  if(form)form.onsubmit=e=>{
   e.preventDefault()
   const reviewed=new FormData(form).getAll('check').map(i=>candidates[i].stamp)
   if(store('peak',{...d,reviewed},guard))peaks()
  }
 }
 function pairResults(d){
  const pairs=[]
  for(let i=0;i<d.sets.length-1;i+=2){
   const rows=d.sets.slice(i,i+2),a=rows.find(r=>r.kind==='regular'),b=rows.find(r=>r.kind==='paused')
   if(!a||!b||rows.some(r=>r.verified!==true||r.sig!==d.ref.sig||r.recovery<=r.date||r.date<=d.start||
      r.date<=d.practice||r.rest!==d.rest||r.reps<=0)||day(rows[1].date,rows[0].date)<2||day(rows[1].date,rows[0].date)>14)continue
   pairs.push({regular:a.reps,paused:b.reps,difference:b.reps-a.reps})
  }
  return pairs
 }
 function pair(){
  const d=data().pair,guard=ownerGuard(),rows=distinct(observations().filter(r=>r.name==='Box HSPU'&&r.slot==='deep'&&r.rir>=1))
  const protocol='<p>After week 16 and a recovery review, compare regular deep Box work with a two-second pause at the bottom. Record only previously agreed, completed work. Exclude familiarization. Use fresh first sets on separate dates 2–14 days apart, with the same warm-up, order, rest, bodyweight, vest, depth, hand and foot marks and reps in reserve.</p>'+
   '<p>No new sets are prescribed. Stop for pain or form loss. Log symptoms in Train or Recovery. A study entry cannot release a safety hold.</p>'
  if(locked(state))return view('Deep Box comparison',protocol+'<p class="caution">Resolve pending recovery, restrictions or missing push goals before registering new observations.</p>'+back())
  if(!d){
   view('Deep Box comparison',protocol+(rows.length?'<form id="registerPair">'+optList(rows)+box('Usual rest before the set (seconds)','rest',60,900)+
    choice('review','My 16-week cycle and review are complete. I am recovered and cleared for both conditions.')+
    '<button class="primary wide">Register one comparison</button></form>':'<p>First complete a measured deep Box session with a confirmed setup, reserve of at least one and a later normal recovery check.</p>')+back())
   const form=$('#registerPair')
   if(!form)return
   showRef(form,rows)
   form.onsubmit=e=>{
    e.preventDefault()
    const ref=rows[form.elements.ref.value],a=Math.random()<.5?'regular':'paused',b=a==='regular'?'paused':'regular'
    if(ref&&store('pair',{ref,start:localDate(),rest:+form.elements.rest.value,order:[a,b,b,a],sets:[],metric:'paused-minus-regular-first-set-reps'},guard))pair()
   }
   return
  }
  const pairs=pairResults(d),idx=d.sets.length,next=d.order[idx],previous=d.sets.at(-1)?.date||d.practice||d.start
  const report=pairs.map((r,i)=>'<p>Pair '+(i+1)+' · Regular '+r.regular+' · Paused '+r.paused+' · Difference '+(r.difference>0?'+':'')+r.difference+' reps</p>').join('')
  view('Deep Box comparison','<section class="brief">'+desc(d.ref)+'<p>Rest '+d.rest+' s · Registered '+esc(d.start)+'</p><p>'+d.order.join(' → ')+'</p>'+report+
    '<p>'+pairs.length+' matched pairs. Small samples describe these sets only. There is no estimate of transfer to the wall.</p></section>'+protocol+
    (next?'<form id="pairRecord"><h3>'+(d.practice?'Record '+next+' · '+(idx+1)+' of 4':'Confirm excluded familiarization')+'</h3>'+
      '<label>Completed date<input name="date" type="date" required min="'+esc(previous)+'" max="'+localDate()+'"></label>'+
      (d.practice?box('Clean first-set reps','reps',1,100)+box('Actual reps in reserve','rir',0,4)+box('Actual rest (seconds)','rest',60,900)+
       box('Bodyweight (kg)','bw',30,250,.1)+box('Vest (kg)','kg',0,100,.25)+box('Depth (cm)','depth',0,100,.5):'')+
      choice('ok','I used the exact setup and condition above. This was fresh, with normal recovery on a later date and no symptom concerns.')+
      '<p id="pairError" role="alert"></p><button class="primary wide">Record after recovery</button></form>':'<p>Comparison closed. Review the two pairs with your coach.</p>')+
      act('reset','End and erase comparison')+back(),{reset:()=>{if(confirm('Erase this comparison? Export it first if you need a copy.')&&store('pair',null,guard))pair()}})
  const form=$('#pairRecord')
  if(!form)return
  form.onsubmit=e=>{
   e.preventDefault()
   const f=new FormData(form),date=f.get('date'),err=$('#pairError')
   if(date<=d.start||date>=localDate()||day(date,previous)<(d.practice?2:1)||idx%2===1&&day(date,previous)>14)
    return err.textContent='Use a new post-registration date with a later recovery day. Leave at least two days after practice or a study set, and no more than 14 days within a pair.'
   if(d.practice){
    if(+f.get('rir')!==d.ref.rir||+f.get('kg')!==d.ref.kg||+f.get('bw')!==d.ref.bw||+f.get('depth')!==+d.ref.setup.boxDepth||+f.get('rest')!==d.rest)
     return err.textContent='Different setup, effort or rest. Excluded from the comparison. Keep this result in the ordinary diary.'
    d.sets.push({kind:next,reps:+f.get('reps'),date,sig:d.ref.sig,rest:d.rest,recovery:localDate(),verified:true})
   }else d.practice=date
   if(store('pair',d,guard))pair()
  }
 }

 const cases=[
  {name:'Pull-ups',short:'Yesterday’s first set matched your target. Recovery is still unanswered. Complete the check before considering a heavier load.',
   full:'Yesterday · Weighted pull-up · 4 × 3 with +15 kg. First set 3 at 2 RIR, last set 3 at 1 RIR. Grip and equipment matched. No recovery entry yet.',
   decision:'What comes first for the next pull session?',options:['Complete the recovery check','Add weight now','Delete the completed sets'],answer:0},
  {name:'Wall press',short:'The latest head target was 4 cm higher. Keep the prior range and verify the setup before going deeper.',
   full:'Wall press · 4 × 2, first set 2 at 3 RIR, last set 2 at 2 RIR. Recovery confirmed. Reference head target 6 cm. Latest head target 10 cm. Different ranges.',
   decision:'How should you interpret those press sets?',options:['They earn a deeper target','Verify the range before advancing','Switch the goal to weighted dips'],answer:1}
 ]
 function tally(rows){
  const summary={}
  for(const kind of ['short','full']){
   const trials=rows.flatMap(r=>r.trials).filter(t=>t.mode===kind)
   const times=trials.filter(t=>Number.isFinite(t.seconds)).map(t=>t.seconds).sort((a,b)=>a-b)
   summary[kind]={attempts:trials.length,correct:trials.filter(t=>t.correct).length,timed:times.length,
    median:times.length?(times[Math.floor((times.length-1)/2)]+times[Math.floor(times.length/2)])/2:null,
    prefer:rows.filter(r=>r.prefer===kind).length}
  }
  return summary
 }
 function study(){
  const research=data().athletes||[],guard=ownerGuard(),stats=tally(research)
  const decisions=[['load','When to change a target'],['recovery','When to do a recovery check'],['session','What to train next'],['none','None of these']]
  const answers=decisions.map(([k,label])=>label+' · '+research.filter(r=>r.returnFor===k).length).join('<br>')
  view('Athlete study','<p>For adult calisthenics athletes tracking skills or weighted sets. Use fictional cases only. The facilitator should keep personal history private while showing this screen. Each volunteer tries both formats. The order and case assignments rotate.</p>'+
    '<p>Record the task answers, time, preferred format and return decision on this device. No name or contact details. An export is possible. Close at any point to withdraw before saving.</p>'+
    '<form id="studyConsent">'+choice('consent','I’m an adult athlete in this group and consent to anonymous local recording and review of these answers.')+
    '<button class="primary wide">Start the two tasks</button></form>'+
    '<details class="path"><summary>'+research.length+' completed participants</summary>'+
    (research.length?['short','full'].map(mode=>{
     const x=stats[mode]
     return '<p><b>'+(mode==='short'?'Short check-in':'Full review')+'</b> · '+x.correct+'/'+x.attempts+' correct · Median '+(x.median===null?'time unavailable':x.median.toFixed(1)+' s over '+x.timed+' timed tasks')+' · '+x.prefer+' prefer this</p>'
    }).join('')+'<p>'+answers+'</p><p>Descriptive results only. Hidden-page time is excluded. No product decision is automatic.</p>'+
    act('export','Export anonymous responses')+act('undo','Withdraw last response'):'<p>No participant results yet.</p>')+'</details>'+back(),{
     export:()=>downloadLocal('dead-strict-athlete-study.json',JSON.stringify({protocol:'routine-review-1',stats,records:research},null,2)),
     undo:()=>{if(confirm('Withdraw the most recent response from this device?')&&store('athletes',research.slice(0,-1),guard))study()}
    })
  $('#studyConsent').onsubmit=e=>{
   e.preventDefault()
   const trials=[],number=research.length,firstCase=(number>>1)%2
   function task(){
    const which=trials.length?1-firstCase:firstCase,item=cases[which]
    const mode=(number+trials.length)%2?'full':'short'
    view(mode==='full'?'Full review':'Short check-in','<p>Fictional example · '+(trials.length+1)+' of 2</p><section class="brief"><b>'+item.name+'</b>'+
     (mode==='full'?'<p>'+item.full+'</p><h3>Next decision</h3>':'')+'<p>'+item.short+'</p></section>'+
     '<form id="studyTask"><fieldset><legend>'+item.decision+'</legend>'+
     item.options.map((o,i)=>'<label class="field"><input type="radio" name="answer" required value="'+i+'">'+o+'</label>').join('')+
     '</fieldset><button class="primary wide">Continue</button></form>')
    const form=$('#studyTask'),start=performance.now()
    let interrupted=false
    const hide=()=>{if(document.visibilityState!=='visible')interrupted=true}
    const cleanup=()=>{document.removeEventListener('visibilitychange',hide);$('#dialog').removeEventListener('close',cleanup)}
    document.addEventListener('visibilitychange',hide)
    $('#dialog').addEventListener('close',cleanup)
    form.onsubmit=e=>{
     e.preventDefault()
     cleanup()
     const answer=+new FormData(form).get('answer'),seconds=interrupted?null:Math.round((performance.now()-start)/100)/10
     trials.push({mode,case:which,answer,correct:item.answer===answer,seconds})
     if(trials.length<2)return task()
     view('Your next visit','<form id="studyExit"><label>Which format would you use?<select required name="prefer"><option value="">Choose one</option><option value="short">Short check-in</option><option value="full">Full review</option><option value="neither">Neither</option></select></label>'+
      '<label>Which decision would bring you back?<select name="returnFor" required><option value="">Choose one</option>'+decisions.map(([k,v])=>opt(k,v,'')).join('')+'</select></label>'+
      '<p>Save only if you still want these anonymous responses included.</p><button class="primary wide">Save response</button>'+act('discard','Withdraw')+'</form>',{discard:study})
     const exit=$('#studyExit')
     exit.onsubmit=e=>{
      e.preventDefault()
      const f=new FormData(exit)
      if(store('athletes',[...research,{trials,prefer:f.get('prefer'),returnFor:f.get('returnFor')}],guard))
       view('Thank you','<p>Your responses are saved on this device. Return the screen to the facilitator.</p>'+act('done','Study overview'),{done:study})
     }
    }
   }
   task()
  }
 }
 return {home,link,observations,peakResults,pairResults,tally,locked}
})()
