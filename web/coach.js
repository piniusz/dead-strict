const themes=[
 ['Accumulate','Build clean volume','Repeat the same setup. End every set before a grind. Use the extra sets to make the movement more consistent.'],
 ['Develop','Build longer sets','Group more reps or seconds into each set. Weighted work shifts toward heavier triples and fours.'],
 ['Intensify','Practice harder efforts','Use shorter, faster sets and more rest. Reduce accessories. Change depth or resistance only with evidence from your review.'],
 ['Adaptive','Choose the next step for each lift','Week 12 feedback determines which movements rebuild volume, train capacity or need easier work. Retest in week 16 when recovered.']
]
const adaptiveThemes=[
 ['Foundation','Establish a repeatable week','Train your specific goal first. Add one clean rep at a time and log the next morning’s response.'],
 ['Build','Earn a harder step','Match position and reserve twice before increasing depth or resistance. Keep successful arm volume steady.'],
 ['Consolidate','Keep the standard','Week 12 uses recovery and training evidence. No retest is required.'],
 ['Finish','Practice and taper','Keep familiar setups in week 15. Check specific goals while fresh in week 16.']
]
const generalThemes=[
 ['Foundation','Find repeatable loads','Choose a setup you can repeat with the listed reserve. Log the load and reps for each set.'],
 ['Build','Add clean reps','Use the same setup and work toward the top of each rep range. Check recovery the next morning.'],
 ['Develop','Earn a harder step','Reach the top of the range on every set twice with reserve before adding weight or reducing assistance.'],
 ['Review','Compare your training','Check reps and load at the same setup. Week 16 is lighter. Review recovery before the next cycle.']
]
function trainingThemes(c){
 if(c.classic2)return [
  ['Calibrate','Find repeatable targets','Start from clean baselines. Log your first set and reps in reserve (RIR) to check a new load or depth. Review in week 4.'],
  ['Build','Build on recovered work','Use a consistent setup. Log the actual work and confirm recovery the next morning. Review in week 8.'],
  ['Progress','Check performance','Keep skill practice controlled. Week 12 is lighter if performance declines. Review recovery without retesting.'],
  ['Review','Finish fresh','Leave extra reserve during the week 15 taper. Retest specific goals in week 16 when recovered.']
 ]
 if(c.adaptive)return adaptiveThemes
 if(!classicExtras(c))return themes
 if([c.push,c.pull].every(goal=>goal==='general'||goal==='none'))return generalThemes
 return [themes[0],themes[1],
  ['Intensify',themes[2][1],'Use shorter, faster sets and more rest for your specific goals. Keep building reps in range on general and muscle work.'],
  ['Review',themes[3][1],themes[3][2]]]
}
function previewing(s,w){return !!s.tests&&blockStart(w)>activeStart(s)}
function roadmap(w){
 const b=phase(w),active=activeStart(state)
 const labels=trainingThemes(state.c)
 const route=b===3&&!state.c.classic2?movements(state).map(t=>esc(t.name+(boxDay(t)?' '+t.setup.split(' · ')[0]:''))+' · '+esc(fourthRule(state,t).action)).join('<br>'):''
 return '<div class="road">'+labels.map(([label],k)=>'<button data-w="'+(4*k+1)+'" aria-pressed="'+(k===b)+'"><small>W'+(4*k+1)+'–'+(4*k+4)+'</small>'+label+'<small>'+(4*k+1===active?'Active':4*k+1>active?'Preview':'History')+'</small></button>').join('')+'</div>'+
 '<div class="focus"><b>'+labels[b][1]+'</b><button data-guide="overview">Coaching guide</button><p>'+labels[b][2]+(route?'<br><br>'+route:'')+'</p><button data-map="1">Compare all 16 weeks</button></div>'
}
function nextAction(w){
 const active=activeStart(state),next=active+4
 const future=previewing(state,w)
 const items=movements(state),extras=classicExtras(state.c),generalOnly=extras&&!items.length
 const pending=Object.keys(state.logs).filter(k=>!state.logs[k].joints&&state.logs[k].workoutDate!==localDate()&&parseInt(k)>=active)
 const review=state.reviews?.[blockStart(w)]
 const decisions=review&&!generalOnly?'<details class="decisions"><summary>Why this block?</summary>'+items.map(t=>{
 const a=review[t.key]
 return !a?'':'<p><b>'+t.name+' · '+a.action+'</b><br>'+esc(a.reason)+'</p>'
 }).join('')+'</details>':''
 const latest=blockStart(w)===active
 let text=future?'Preview only · Assumes clean training and an unchanged test. Review week '+(next-1)+' to unlock the next prescription.':latest?'Week '+(next-1)+' review · Retest when recovered. Carry forward any result you cannot safely retest.':'This is a previous block. Your active prescription starts in week '+active+'.'
 if(latest&&next===13)text='Week 12 is an easy deload without testing. Review each lift to choose its next block.'
 if(generalOnly&&future)text='Preview only · Review week '+(next-1)+' to unlock the next prescription.'
 if((state.c.adaptive||extras)&&latest){
  if(!items.length)text='Review week '+(next-1)+' · Check your rep ranges and recovery. No max tests.'
  else if((state.c.adaptive||state.c.classic2)&&next===13)text='Week 12 · Check recovery. Reduce volume only when needed. No retest.'
  if(!pending.length&&adaptiveOffers(state,w).length)text+=' Bulk · Open Bodyweight to review an optional two extra weekly sets.'
 }
 if(pending.length)text+=' '+pending.length+' morning check'+(pending.length===1?'':'s')+' outstanding.'
 const action=latest||future?'<button class="btn" data-review="'+next+'">'+(next===17?'Cycle review':'Review block')+'</button>':'<button class="btn" data-w="'+active+'">Active block</button>'
 return '<div class="testbar"><div>'+text+'</div>'+action+'</div>'+decisions+
 '<div class="smallactions">'+(generalOnly?'':'<button data-history="true">Test history</button>')+
 '<button data-weight="'+w+'">Bodyweight · '+bodyAt(state,w)+' kg'+(state.c.adaptive||extras?' · '+nutritionLabels[adaptiveMode(state,w)]:'')+'</button>'+
 (!generalOnly&&active===1&&!hasWork()&&!future?'<button data-assess="1">Edit baseline</button>':'')+'</div>'
}
function mapView(){
 const active=activeStart(state)
 const intro=state.c.adaptive||state.c.classic2?'Future targets are estimates. Logged sessions and recovery determine your next step. Review every four weeks. Check specific goals in weeks 4, 8 and 16.':
  classicExtras(state.c)?'Every fourth week is lighter. General and muscle work progress from logged sets and recovery. '+(movements(state).length?'Retest only specific goals in weeks 4, 8 and 16.':'No max tests are required.'):'The first three weeks build toward the last target shown. The fourth is a deload. Previews assume a successful review. Your recorded results take priority.'
 show('16-week roadmap','<p>'+intro+'</p>'+trainingThemes(state.c).map(([label,focus],k)=>{
 const start=k*4+1,blocks=[0,1,2,3].map(offset=>sessionWeek(state,start+offset,true))
 let rows=''
 blocks[0].forEach((d,i)=>displaySlots(d,state.c).forEach(({x,j})=>{
 if(!x.id&&!x.adaptive&&!x.primer)return
 const cells=blocks.map(days=>days[i]?.list[j])
 rows+='<div class="maprow"><b>'+d.day+' · '+x.n+(x.primer?' · Primer':'')+'</b><span>'+esc(x.note)+'</span><div>'+cells.map((y,q)=>{
  if(!y||!state.c.adaptive&&x.adaptive&&x.n!==y.n)return '<span><small>W'+(start+q)+'</small>—</span>'
  const depth=y.s&&!y.replaced&&!y.valuesBySet&&y.adaptive&&y.model?.kind==='depth'?'<small>'+Math.abs(y.model.next)+' cm '+(y.model.next>0?'deficit':'target')+'</small>':''
  const extra=y.valuesBySet||y.setNotes?'':depth|| (y.s&&!y.replaced&&y.note!==x.note&&loadOn(y)!==loadOn(x)?'<small>'+(loadOn(y)?'+'+loadOn(y)+' kg':'Unloaded')+'</small>':'')
  return '<span><small>W'+(start+q)+'</small>'+(y.replaced?'Retest':y.s?esc(dose(y)):y.r)+extra+'</span>'
 }).join('')+'</div></div>'
 }))
 return '<section class="roaditem"><div class="eyebrow">'+label+' · '+(start>active?'Preview':start===active?'Active':'History')+'</div><h3>'+focus+'</h3><p>'+esc(testScheduleText(state,start+3))+'</p>'+rows+'<button class="wide btn" data-jump="'+start+'">Open weeks '+start+'–'+(start+3)+'</button></section>'
 }).join(''))
 document.querySelectorAll('[data-jump]').forEach(x=>x.onclick=()=>{$('#dialog').close();openWeek(x.dataset.jump)})
}
function technique(n){
 if(n==='Box HSPU')return 'Mark your hands and feet. Film the side and rear. Start with shoulders over hands, keep elbows above wrists and press up and back together. If you have to press straight up first, shorten the deficit. The scale reading only helps reproduce the setup.'
 if(/Wall HSPU|wall HSPU/.test(n))return 'Keep wall contact light. Start at lockout, descend under control and press without kicking or resting on your head. Floor level is an intermediate milestone. Full ROM means shoulders near hand level and a clean return to lockout. Use stable supports, clearance and a safe exit.'
 if(/planche/i.test(n)&&!n.includes('push-up')&&!n.includes('Bent-arm'))return 'Push the floor away and keep elbows straight. Film from the side. End the timer when the hips drop, elbows bend or lean shortens. Keep hand marks and assistance identical.'
 if(/lever/.test(n))return 'Use the same leg position and assistance. Keep elbows straight and hips in line with shoulders. End the hold when the hips drop or the lever shortens.'
 if(/chin-up|pull-up|row/i.test(n))return 'Match grip, implement and range to the test. Start under control, keep legs still and avoid reaching with the neck. For vertical pulls clear the bar cleanly and return to elbow extension. Keep sides matched on unilateral work. Use only a verified installation.'
 if(/handstand|90°|HSPU|Bent-arm/i.test(n))return 'Keep a reliable exit and clear space. Use the same assistance and stop before the line breaks. Film from the side to compare shoulder position, hip control and depth.'
 if(/dip/i.test(n))return 'Use stable bars. Control the descent to the same comfortable depth, then press smoothly to full support. Stop if your shoulder position changes.'
 return 'Use the same starting position, range and tempo every time. Stop before your line or speed changes. Compare a side video of the first and last set.'
}
function milestone(s,t,w){
 const a=prescribedTest(s,w,t),e=reviewEvidence(s,t,blockStart(w)+4)
 if(!a||a.skip)return 'Reintroduce only with a fresh comfortable test.'
 if(e.pause)return 'Pause this movement. Resolve symptoms before testing again.'
 if(s.c.classic2){
  if(t.name==='Wall HSPU partials')return 'Keep the retest height fixed. One rep in reserve is enough for a clean single. Before doubles, confirm four singles twice with at least two in reserve. Always keep a safe exit.'
  if(boxDay(t)==='volume')return 'Build to 3 × 10 twice. A vest increase needs three reps in reserve and a week without another new pressing trial.'
  if(boxDay(t))return 'Keep the same hand and foot positions. Aim for two reps in reserve at a new load. At the vest limit, build to eight paused reps.'
  if(t.weighted)return 'Log each set at the actual load. The next target uses your performance and recovery, rounded to the equipment step.'
  const skill=adaptiveSkillType(t.name)
  if(['planche','lever'].includes(skill)){
   if(t.setup==='Easy lean'||a.setupValues?.legs==='Full')return 'Keep the tested position. Stop at the first loss of line.'
   return 'Earn two clean '+adaptiveSkillSeconds(s,a)+' s tests and two recovered 3 × 8 s visits. '+
    (a.setupValues?.legs==='Lean'?'Begin a 0.5 cm lean increase with one 5 s hold.':'Build one hold at the next shape from 3 to 5 s before adding a second.')
  }
  if(['unilateral','transition'].includes(skill)&&/^Assisted /.test(t.name))return 'Test three clean singles and complete four singles on two recovered days before trying lighter support.'
  return adaptiveMilestone(t)
 }
 if(s.c.adaptive)return adaptiveMilestone(t)
 if(t.name==='Wall HSPU partials'){
 const next=wallNext(s,t,a)
 return wallGuide(s,a.depth??s.c.block)+'. '+(a.full?'Keep this range. Build to three strict reps.':next==null?'Check handle height and lockout clearance in Goal settings before progressing.':e.eligible?'Next review option · '+wallGuide(s,next)+'. Confirm at least two clean reps and normal recovery.':e.qualifying+'/2 qualifying weeks. Record actual reps and depth at 4×2 or 3×3. Confirm the same setup and recovery.')
 }
 if(boxDay(t))return 'Complete the top of the range for at least three sets twice with steady speed and normal recovery. Check Box loads before a heavier test.'
 if(t.name==='Box HSPU')return 'After two recovered sessions of at least three sets at the top of the current block range, review a small secure vest increase if available. Keep wall depth fixed.'
 if(isWeightedPull({n:t.name}))return 'Aim for +'+ +(bodyAt(s,w)*s.c.target/100).toFixed(2)+' kg for a strict single. Record a clean 5–8 rep set at a known load. Keep the same grip and equipment. After nine or more clean reps, the next test adds 2.5 kg if the station allows it. Never infer a fixed-bar max from rings.'
 if(t.seconds)return 'For a harder leverage trial, first repeat a clean 10-second hold with the same setup on two recovered days. Test one small change in support or position. If you cannot hold four clean seconds, return to the previous variation.'
 return 'If every set is crisp for two recovered exposures, change one variable at a time. Use Training details and a new baseline when the exercise or assistance changes.'
}
function explain(id){
 const [w,i,j]=id.split('-').map(Number),x=plan(state,w)[i].list[j]
 const t=movements(state,w).find(t=>t.key===x.key)
 if(x.classic2)return show(x.n,'<div class="reading"><h3>Week '+w+' · '+esc(dose(x))+'</h3><p>'+esc(x.note||'')+'</p>'+
  '<h3>'+(stageLabel(x)?esc(stageLabel(x))+' · ':'')+'Why this target?</h3><p>'+esc(x.basis||'Log the actual work and confirm recovery the next morning.')+'</p>'+
  (x.model&&!x.light?'<p>'+esc(classic2ModelText(x.model))+'</p>':'')+
  '<h3>When to progress</h3><p>'+esc(x.primer?'Keep these singles easy. The working wall sets determine the next height.':t?milestone(state,t,w):'Build reps in range. Repeat the top twice before increasing difficulty.')+'</p></div>')
 if(x.adaptive)return show(x.n,'<div class="reading"><h3>Week '+w+' · '+esc(dose(x))+'</h3><p>'+esc(x.note)+'</p><p>'+esc(x.basis||'Use full rest and keep the prescribed reserve.')+'</p><h3>When to progress</h3><p>'+esc(t?adaptiveMilestone(t):'Build reps in range. Repeat the top twice before increasing difficulty.')+'</p></div>')
 const a=prescribedTest(state,w,t)
 let math=a.max+(t.seconds?' clean seconds':' clean reps')+' on '+esc(a.date)+'. '+(t.seconds?'Hold durations are fractions of a clean timed hold.':'Start with roughly half your clean reps. Sets and rep grouping vary by block.')
 if(boxDay(t)){const p=boxDose(state,t,w,a,x.stage);math=p.basis+'. Leave two reps in reserve. Build sets before raising reps. '+boxMath(p)}
 if(isWeightedPull(x)&&a.kg){
 const b=x.stage>=3?0:x.stage,p=weightedWave(state.c,a,i,b,w,bodyAt(state,w))
 math=(a.max>8?'Recorded '+a.max+' reps. Training uses 8.<br>':'')+'Estimated total max · ('+(a.bw||state.c.kg)+' + '+a.kg+') × (1 + '+pullForPlan(a).max+'/30) ≈ '+estimated(pullForPlan(a),state.c.kg).toFixed(1)+' kg. '+(recovery(w)||x.stage>=3||x.light?'No added weight for this session.':p.role+' day · '+p.pct+'% of that estimate minus '+bodyAt(state,w)+' kg bodyweight, rounded to '+(state.c.increment||2.5)+' kg increments. '+p.load+'. Use a lower load if needed.')
 }
 if(x.model)math=(x.model.applied&&!boxDay(t)?'':math+'<br>')+esc(x.model.summary)+'<br>Estimated first-set capacity at the prescribed difficulty · '+x.model.predicted+' reps. See Training review → Performance model.'
 if(x.modification==='peak'||state.reviews?.[blockStart(w)]?.[t.key]?.performanceCut)math=esc(x.basis)+' · '+esc(x.note)
 if(x.stage>=3)math=esc(x.basis)+(x.stage===5?'. One set below the base prescription. Log clean sessions to unlock the next step.':'. Use assistance as needed. Keep the prescribed reserve throughout.')
 if(x.modification==='reduced'&&loadOn(x)>0)math=esc(x.basis)+' · '+esc(x.note)+'. The target reduces combined bodyweight and added load by 7.5%, rounded to your equipment increment.'
 const prev=historyFor(state,t,Math.max(1,w-4),w).filter(r=>r.tr===x.track&&!recovery(r.n)&&!r.a.easy&&!r.a.resumed&&r.a.snapshot?.n===x.n&&(!x.grip||r.a.snapshot?.grip===x.grip)).at(-1)
 const prior=prev?'W'+prev.n+' · '+(prev.a.actual||'Reps unrecorded')+' · '+prev.v+' · '+prev.a.snapshot.note:'No recent training log for this slot. Use the measured baseline.'
 const why=x.adjustment?'Original target · '+x.adjustment.base+(x.adjustment.kg?' at +'+x.adjustment.kg+' kg':'')+'. '+x.adjustment.reason:x.returning?'Protected return. Record the morning response before your next assisted day.':x.missingWeek?'W'+x.missingWeek+' is still open. Record it or mark the day Rest.':x.light||recovery(w)||x.modification==='peak'?x.basis:x.status||x.reason||themes[phase(w)][2]
 show(x.n,'<div class="reading"><h3>Week '+w+' · '+esc(x.s?dose(x):x.r)+'</h3><p>'+esc(x.note)+'</p>'+sessionBasis(x,false)+'<h3>Last session on this day</h3><p>'+esc(prior)+'</p><h3>Why this dose?</h3><p>'+esc(why)+'</p><h3>When to progress</h3><p>'+esc(milestone(state,t,w))+'</p><details class="path"><summary>Calculation and planned steps</summary><p>'+math+'</p><p>Planned steps · '+x.steps.map(z=>z.join(' × ')).join(' / ')+'. Repeats, low readiness and deloads can lower today’s dose.</p></details><h3>Technique check</h3><p>'+technique(x.n)+'</p></div>')
}
function testHistory(){
 show('Test history',movements(state).map(t=>'<section class="roaditem"><h3>'+t.name+'</h3><p>'+esc(setupLabel(t))+'</p>'+Object.keys(state.tests).map(w=>{
 const a=state.tests[w][t.key]
 if(!a)return ''
 return '<p>W'+w+' · '+(a.skip?'Skipped':esc(a.date)+' · '+resultLabel(t,a)+' · '+(a.bw||state.c.kg)+' kg BW')+'</p>'
 }).join('')+'</section>').join('')+
 (state.testAttempts?.length?'<section class="roaditem"><h3>Attempts kept for reference</h3>'+state.testAttempts.map(({name,setup,result:r,reason})=>'<p>'+esc(r.date)+' · '+esc(name)+' · '+esc(setup)+' · '+esc(resultLabel({name,setup},r))+' · '+esc(reason)+'</p>').join('')+'</section>':'')+
 '<p>Archived cycles remain in Saved plans. Results are stored in this browser.</p>')
}
function setupLabel(t,a){
 if(isWeightedPull({n:t.name}))return 'Shared pulling benchmark · '+safeGrip(a?.grip)
 if(t.name==='Wall HSPU partials'&&a?.depth!=null)return a.depth<0?'Hands on supports':'Hands on floor'
 if(t.name==='Box HSPU')return boxDescription({c:{}},t,a)
 return t.setup
}
function resultLabel(t,a){
 if(!a||a.skip)return 'Skipped'
 return (a.wallSlot?'Wall · '+a.wallDeficit+' cm · ':boxDay(t)||t.wallSlot?'Box · ':'')+(a.kg?'+'+a.kg+' kg × ':'')+a.max+(t.seconds?'s':a.max===1?' rep':' reps')+(a.depth!=null?' · '+signedWall(a.depth)+(a.full?' · Full ROM':''):'')+(a.vest!=null?' · '+a.vest+' kg vest':'')
}
function guide(){
 if(state.c.classic2)return show('Classic 2.0','<div class="reading"><h3>Check the first set</h3><p>'+esc(progressionHelp(state.c))+'</p>'+
  '<h3>Load and depth</h3><p>Follow the order shown. Use the harder setup for the first sets and switch back when indicated. Check your vest and station limits in Goal settings. The plan compares your logged reserve with clean retests and adjusts optimistic estimates.</p>'+
  (state.c.push==='wall'&&state.c.p!==1||state.c.push==='ninety'&&state.c.p===1?'<h3>Wall and box work</h3><p>Keep the wall retest height fixed. '+(state.c.days===3?'Test wall strength, shallow box reps and deep box strength on separate days. ':'')+'Use the same box deficits and test vest. Keep any wall primer easy before deep box work.</p>':'')+
  '<h3>Skill work</h3><p>Time only stable holds. Count controlled attempts and exits. For one-arm work, log both sides and use the weaker side to set the target.</p>'+
  '<h3>General and muscle work</h3><p>Build reps in the displayed range before adding resistance. Bodyweight settings include Maintain, Bulk and Cut for isolation volume.</p>'+
  '<h3>Finish fresh</h3><p>Keep familiar setups in weeks 13 and 14. Leave extra reserve in week 15. In week 16, keep your current test if you cannot repeat it safely.</p></div>')
 if(state.c.adaptive)return show('Adaptive training','<div class="reading"><h3>Specific goals</h3><p>Practice first with full rest. Compare clean reps at a fixed standard. Retest specific goals in weeks 4, 8 and 16 when recovered.</p><h3>General development</h3><p>Keep two or three reps in reserve. Reach the top of the range twice before adding resistance or reducing support.</p><h3>Muscle priorities</h3><p>Pair arm exercises after the main lifts. Compare photos and measurements under similar conditions at weeks 1, 8 and 16. Follow the weekly doses in your plan.</p><h3>Weekly bodyweight</h3><p>Open Plan → Bodyweight to choose Maintain, Bulk or Cut. Bodyweight changes affect total load and station checks. Added weight follows your training results.</p><p>From week 9 in Bulk, you can accept two extra weekly isolation sets for one stalled priority at a time, up to four extra sets per cycle. Cut can reduce sets after repeated losses in reps.</p><h3>Recovery</h3><p>Record the next morning’s response. Week 12 can be a lighter week if performance is declining. Taper in week 15. Stop for pain or loss of control.</p></div>')
 const extras=classicExtras(state.c)
 const extraGuide=extras?`<h3>General and muscle work</h3>
 <p>Use a repeatable setup and log the actual load, reps and reps in reserve (RIR). Reach the top of the range on all sets twice with the prescribed reserve and normal recovery before increasing the load one step. With bodyweight exercises, make one small change in difficulty.</p>
 <p>Do priority exercises after your main work. Follow the final-set RIR shown for each exercise. Check recovery the next morning. Compare the last two visits in Progress.</p>
 <h3>Weekly bodyweight</h3><p>Choose Maintain, Bulk or Cut in Plan → Bodyweight. From week 9 in Bulk, a stalled priority muscle may qualify for two extra isolation sets per week, up to four extra sets per cycle. In Cut, repeated rep losses can reduce isolation sets. Changing phases leaves strength targets alone.</p>`:''
 if(extras&&!movements(state).length)return show('Classic training','<div class="reading">'+extraGuide+
  '<h3>Every fourth week</h3><p>Weeks 4, 8, 12 and 16 are lighter. Open Review block to check training and recovery. General work requires no max tests.</p>'+
  '<h3>Recovery</h3><p>Warm up and leave the listed reserve. Light reduces sets for general and priority work. Rest removes the session. Stop for pain or loss of control. Use Recovery to manage a pause. Seek clinical guidance for persistent or worsening symptoms.</p></div>')
 show('Training guide',`<div class="reading">${extraGuide}<h3>Start with the exact skill</h3>
 <p>Choose one push and one pull at most. Only main movements need testing. Planks, rows, shrugs and other supporting work use easy ranges. Use a familiar variation that gives repeatable clean reps. If you only have one rep, make it easier before testing. Match range, grip, support and equipment. A slow or shortened rep ends the test.</p>
 <h3>Train with a buffer</h3><p>Warm up, then practice two easy sets. Leave the listed number of clean reps in reserve (RIR). Lower under control, then try to move up quickly. For holds, end before your position changes. A faster rep at identical depth is progress. Record that in your log.</p>
 <h3>Before training</h3><p>Use the readiness control if sleep, soreness or stress affect performance. ${extras?'Light reduces sets, including general and priority work.':'Light cuts sets and removes accessories.'} Rest removes that session. Never cram missed work into tomorrow. See More → Recovery for pulling stages.</p>
 <p>Use Time today to choose 30, 45 or 60 minutes before starting. Only optional exercises can move out. The day still shows any overrun after protecting main work, supporting lifts and rest. Compare weekly schedules in More before changing the next baseline.</p>
 <h3>Effort adjustments</h3><p>For wall partials, Box HSPU and weighted pull-ups, choose More → Goal settings. Log each set and record first and last RIR when known. Flag shorter rests. Check your joints the next morning.</p>
 <p>A changed press setup can call for a repeat. Two hard starts on strength pull-ups can lower the load one step. If reserve falls late twice, you may see a range such as 3–4 × 5. After three clean sets with at least 2 RIR, select Finish at 3 sets or do the fourth only if you can keep 2 RIR. See Training review for the reason.</p>
 <h3>While logging</h3><p>Quick log shows the next set for every exercise. Adjust reps and load or depth, then tap Log set on the exercise you did. Enter RIR for clean reps left in reserve. Leave it blank if unsure. Tap Edit to correct your last set or record a setup change. Use Stop for pain even with zero completed reps.</p>
 <p>Tap the exercise name to open Focus. During rest, the effort prompt names the set you finished. Use All sets for direct edits, added sets, support and range.</p>
 <h3>Supersets</h3><p>In Quick log, choose + Superset, select two exercises and tap Pair exercises. Log them separately in either order or tap Log both after finishing both sets. Keep the planned rest before repeating each lift. If one side is ahead, finish the other side individually. Undo both reopens the round. Edit lets you undo one side.</p>
 <h3>After each session</h3><p>Log actual reps or seconds and technique. Check joints tomorrow. Slow reps repeat. Missed reps or form loss reduce work. A worse morning, new unusual symptoms or discomfort at 5/10 or above pause related work. Open Recovery to manage a pause. You decide when to resume regular pulling. For pressing, two comfortable assisted days with morning checks and your confirmation lead to one lighter session. Stop any painful exercise. Seek clinical guidance for persistent or worsening symptoms.</p>
 <h3>How progress is decided</h3><p>Each training day progresses independently. Open Progress and select a lift to compare completed sets, matched work and recovery. Matching sets count automatically. Flag setup changes and shorter rests, then check recovery the next morning. Count two recovered loading weeks at least seven days apart in the same slot. A recent change in setup needs review. Unresolved pauses and missing recovery checks still apply across the lift. The last set is compared with the listed RIR. Zero reserve or missing the buffer by two or more reps calls for a repeat.</p>
 <p>Box work builds reps, then adds sets in Development. Intensification uses the latest tested load and longer rests. Enable calibrated targets to try one small increase across both box days per block when capacity allows. A reviewed setup change uses that allowance. For harder retests, log all reps and confirm actual load or depth on two qualifying weeks. Forecasts assume clean work. An open session waits for the previous log.</p>
 <h3>Every fourth week</h3><p>Follow retest cards in weeks 4, 8 and 16. Week 12 uses logs. Select a fresh date in Plan, with up to two retests per day. Carry a test with a reason if you have no suitable visit. Save a completed test now and confirm recovery on a later day. Crowded attempts stay in history for review.</p>
 <p>Use Review block to compare fresh tests and training evidence. Weighted pulling needs matching work on the volume and strength days. Enter earlier sessions with their real training dates. Missing measurements can hold an increase. A setup change needs its own evidence. Repeated stalls are a reason to check recovery, sleep and technique before adding work.</p>
 <h3>Using Form Lab</h3><p>Open Form Lab from the navigation bar or from a supported exercise after logging a filmed set. Enter your effort or skip it before revealing the analysis. Video stays on this device. A clip by itself cannot earn a heavier target.</p>
 <h3>Saving your work</h3><p>Open More → Gym readiness before training offline. Unfinished workouts, baseline drafts and the Lab diary stay in this browser. Check a backup previews the plan before you replace anything. Review a dated forecast before updating your external program.</p>
 <h3>Choosing a harder variation</h3><p>Use Why this target? for the exact standard. Change one thing at a time. A new skill stage needs a fresh test. Select it in Training details and use Baseline tests. Your old cycle is archived. Goal settings holds your station rating and usable wall height. The Pull-up goal keeps strict singles separate from rep tests.</p>
 ${extras?'':'<h3>Accessory work</h3><p>Log weight, reps for each set, last-set RIR and your smallest increment. Start at 3 RIR, then 2, then 1 for triceps and delts or 2 for curls and push-ups. Follow recovery overrides. When all sets reach the ceiling at the target reserve with recovery confirmed, the next session adds one increment and restarts the range. Each variation has its own history. Skip optional sets when the priority lift slows. Assistance volume drops in weeks 9–12. On three- and four-day plans, arms and side delts fall on Days 1 and 3.</p>'}
 <h3>Where the rules come from</h3><p>Mainente discusses leaving a buffer, monitoring speed, adapting frequency, technical regressions, and testing after lighter work. He illustrates 6×5s, 5×6s and 6×6s for a 10-second planche. His conditioning example concerns one athlete.</p>
 <p>Dead Strict chooses the 16-week sequence, loading percentages, estimated max formula, dose tables and review thresholds. These are coaching estimates. The published weighted program uses a 6–8 rep test, 5×5, light work and escalating triples. Dead Strict accepts 5–8, uses submaximal targets and avoids failed triples.</p>
 <h3>Read the original material</h3>`+[
['https://www.gornation.com/blogs/calisthenics-and-street-workout-interviews/alessandro-mainente-interview','Mainente interview · programming and athletes'],
['https://umbertomiletto.com/vuoi-migliorare-il-massimale-nelle-trazioni-ecco-come-fare/','Weighted pull-up example · Italian'],
['https://www.gymnasticbodies.com/forum/topic/37033-could-you-please-form-check-the-box-handstand-pushup','Box HSPU technique discussion'],
['https://skepticaldragoon.it/2017/08/21/3245/','Frequency and volume interview · Italian'],
['https://www.alessandromainente.it/trazioni-alla-sbarra/','Mainente’s pull-up guide · Italian']
].map(([u,n])=>'<a href="'+u+'" target="_blank" rel="noopener noreferrer">'+n+'</a>').join('')+'</div>')
}
const nutritionLabels={maintain:'Maintain',bulk:'Bulk',cut:'Cut'}
function adaptiveWeigh(w){
 const original=state,mode=adaptiveMode(state,w)
 const busy=()=>!!read(liveKey,null)
 const locked='Finish or cancel the open workout before updating your weight or phase.'
 show('Weekly bodyweight','<form id="mass"><div class="eyebrow">Week '+w+' · '+localDate()+'</div>'+
  '<label>Average bodyweight (kg)<input name="bw" type="number" step=".1" min="30" max="250" required value="'+bodyAt(state,w)+'"></label>'+
  (state.c.classic2?'<p class="detail">Station checks use bodyweight plus added weight. Enter your weekly average. Logged work and original tests stay fixed.</p>':
   state.c.adaptive?'<p class="detail">Bodyweight can affect the starting load. If you gain weight between cycles, the added load drops in the increments you selected. Once you log a working load this cycle, a weigh-in alone keeps it steady. Total load and station checks use bodyweight plus added weight.</p>':
   '<p class="detail">This weekly average updates unlogged weighted targets and station checks until your next weigh-in. Completed doses and original tests stay fixed.</p>')+
  '<label>Nutrition phase<select name="mode">'+Object.entries(nutritionLabels).map(([k,label])=>opt(k,label,mode)).join('')+'</select></label>'+
  '<p class="detail">Applies from week '+w+' until you change it. '+(state.c.adaptive?'Strength targets follow your training results.':'Phase changes affect isolation sets only.')+'</p>'+
  '<div id="phaseAdvice" aria-live="polite"></div>'+
  (busy()?'<p class="caution" role="status">'+locked+'</p>':'')+
  '<button class="primary wide" '+(busy()?'disabled':'')+'>Save weight and phase</button></form>')
 const form=$('#mass'),fields=form.elements
 function explain(){
  const phase=fields.mode.value,bonus=adaptiveBonus(state,w)
  let html=phase==='cut'?'<p>After two consecutive drops in reps across three comparable sessions, your plan keeps the weight and removes one set from that exercise, down to two sets.</p>':
   phase==='maintain'?'<p>Follow your planned sets and reps. Increase difficulty as you earn it.</p>':''
  if(bonus){
   const selected=Object.entries(adaptiveAreas).filter(([slot])=>adaptiveBonus(state,w,slot)).map(([slot,name])=>name+' +'+adaptiveBonus(state,w,slot))
   html+='<p><b>Accepted weekly sets · '+selected.join(' · ')+'</b><br>'+(phase==='bulk'?'Active during Bulk.':'Paused until you return to Bulk.')+'</p>'
  }
  if(phase==='bulk'){
   const offers=adaptiveOffers(state,w,phase)
   if(offers.length)html+='<section class="brief"><b>Optional · 2 extra sets per week</b><p>If you’re recovering well, choose one stalled priority muscle. Your current sets stay in place unless you opt in.</p>'+
    '<label>Weekly isolation work<select name="slot">'+opt('','Keep current sets','')+
    offers.map(({slot,label})=>opt(slot,label+' · +2 sets per week','')).join('')+'</select></label></section>'
   else if(bonus>=4)html+='<p>You’ve reached this cycle’s limit of four extra weekly sets.</p>'
   else html+='<p>From week 9, a stalled priority muscle can qualify for two extra isolation sets per week. You choose whether to add them.</p>'
  }
  $('#phaseAdvice').innerHTML=html
 }
 fields.mode.onchange=explain
 explain()
 form.onsubmit=e=>{
  e.preventDefault()
  if(busy())return saveProblem(locked)
  if(state!==original)return saveProblem('Your plan changed. Reopen Weekly bodyweight.')
  const next=structuredClone(state),slot=fields.slot?.value||''
  if(!adaptiveSaveMode(next,w,fields.mode.value,slot))return saveProblem('This option is no longer available. Reopen Weekly bodyweight to check your choices.')
  ;(next.weighIns??={})[w]=+fields.bw.value
  ;(next.weighDates??={})[w]=localDate()
  if(!persist(next))return
  $('#dialog').close();render()
  toast(slot?'Saved · 2 extra weekly sets accepted':'Weight and phase saved')
 }
}
function weigh(w){
 if(usesRangeSlots(state.c))return adaptiveWeigh(w)
 show('Weekly bodyweight','<form id="mass"><p>Effective '+localDate()+' · Week '+w+'. This weekly average updates unlogged weighted targets from this week until the next weigh-in. Completed doses and original tests stay fixed. Measurements in Progress are for history only.</p><label>Bodyweight in kg<input name="bw" type="number" step=".1" min="30" max="250" required value="'+bodyAt(state,w)+'"></label><button class="primary wide">Save weight</button></form>')
 $('#mass').onsubmit=e=>{
  e.preventDefault()
  const kg=+e.target.elements.bw.value
  if(!persist({...state,weighIns:{...state.weighIns,[w]:kg},weighDates:{...state.weighDates,[w]:localDate()}}))return
  $('#dialog').close();render()
 }
}
function focusChoices(t,v){
 const keys=t.seconds?['none','line','support']:['none','line','speed','range',...(/HSPU|dip|push-up/i.test(t.name)?['bottom']:[])]
 return '<label>Technique priority<select name="focus">'+keys.map(k=>opt(k,focusOptions[k],v.focus||'none')).join('')+'</select></label>'
}
function retainTest(s,id,t,reason){
 const previous=s.benchmarks?.[id]
 if(!previous||previous.skip||!previous.date)return
 ;(s.testAttempts??=[]).push({id,name:t.name,setup:t.setup,reason,result:structuredClone(previous)})
}
function reconcileBenchmark(s,end,i,t,mode,result){
 const id=end+'-'+i,logged=s.benchmarks?.[id]
 if(mode!=='test'){
  if(logged&&!logged.skip){
   retainTest(s,id,t,logged.cluster?'Test cluster':'Previous dose kept in review')
   s.benchmarks[id]={week:end,day:logged.day,mode,skip:true,confirmed:false,change:false,point:null}
  }
  return
 }
 if(result)(s.benchmarks??={})[id]=benchmarkRecord(s,t,end,{...result,day:logged?.day,confirmed:true},logged)
}
function updateReviewVests(cards,items,tests){
 // Only active fresh tests reserve the change. Preserve typed values
 // while a conflicting selection temporarily lowers the maximum.
 cards.forEach((card,i)=>{
  const box=card.querySelector('.reviewVest')
  if(!box)return
  const locked=items.some((t,j)=>i!==j&&tests[t.key]?.change)
  box.querySelector('[name="vest"]').max=locked?box.dataset.base:box.dataset.cap
  box.querySelector('.vestHint').hidden=locked
  box.querySelector('.vestLock').hidden=!locked
 })
}
function reviewHeadline(t,{action,delta,reviewHold,fromRetest}){
 if(fromRetest)return action+' · rebuild from the new test'
 if(action==='Repeat'&&reviewHold)return 'Repeat · keep the prescribed '+(t.weighted?'load':'target')
 if(action==='Repeat'&&t.weighted&&delta===0)return 'Repeat · no load change'
 return action+(delta!=null?' · '+(delta>0?'+':'')+delta+(t.weighted?' kg estimated total':t.seconds?'s':Math.abs(delta)===1?' rep':' reps'):'')
}
// Preview the same rollover and first-week prescriptions that Save uses.
// The comparison starts at earned work, excluding taper and recovery days.
function closingLoadPreview(s,items,cards,result,upcoming){
 const modes=cards.map(card=>card.querySelector('[name=mode]').value)
 const opening=(upcoming||adaptivePlan(prepareBlockReview(s,17,items,modes,result,new Map()).next,1)).flatMap(d=>d.list)
 const slots=(s.c.classic2?classic2Slots(s,14):adaptiveBundle(s,14)).flatMap(d=>d.list)
 const weight=kg=>'+'+kg+' kg'
 items.forEach((t,i)=>{
  const reason=cards[i].querySelector('.reviewReason')
  if(!t.weighted||!reason||['Pause','Skip'].includes(result.reviews[t.key].action))return
  let dropped=false
  const rows=slots.filter(x=>x.key===t.key&&x.adaptiveRole!=='practice').sort((a,b)=>a.adaptiveRole.localeCompare(b.adaptiveRole)).map(x=>{
   const previous=adaptiveHistory(s,17,x,t).work.findLast(row=>row.good)
   const from=previous&&plannedLoad(previous.a.snapshot)
   const first=opening.find(y=>y.track===x.track&&y.n===x.n)
   const to=first?.s?first.loadKg:null
   const drop=Number.isFinite(from)&&Number.isFinite(to)?+(from-to).toFixed(2):0
   if(drop>0)dropped=true
   const label=x.adaptiveRole==='volume'?'Volume':'Heavy'
   return '<div class="closingLoad"><b>'+label+'</b> <span>'+
    (Number.isFinite(from)?weight(from):'—')+' → '+(Number.isFinite(to)?weight(to):'On hold')+'</span>'+
    (drop>0?' <b class="loadDrop">'+drop+' kg drop</b>':'')+'</div>'
  })
  const hint=dropped&&modes[i]==='test'?
   '<div>If this test was unusual, choose <b>Keep current test</b> under Next step.</div>':''
  reason.insertAdjacentHTML('afterend','<div class="closingLoads"><div>Last working load → Week 1</div>'+rows.join('')+hint+'</div>')
 })
}
function reviewBlock(start){
 const s=state,c=s.c,items=movements(s,start-1),finish=start===17,condition=start===13
 const end=start-1,weakChoices=new Map()
 const storage='review-'+start+JSON.stringify(c)+JSON.stringify(s.tests),drafts=read(storage,{})
 const today=localDate()
 items.forEach((t,i)=>{
 const logged=s.benchmarks?.[end+'-'+i]
 if(logged)drafts[i]=logged.cluster?{...logged,mode:'keep',confirmed:false}:logged
 })
 const old=items.map(t=>prescribedTest(s,end,t))
 const evidence=items.map(t=>reviewEvidence(s,t,start))
 const title=finish?'Close this cycle':'Prepare weeks '+start+'–'+(start+3)
 const generalOnly=usesRangeSlots(c)&&!items.length
 const formIntro=generalOnly?'Review your training and recovery. Your general work continues without max tests.':condition?'Review weeks 9–12 for each lift.<br>Keep your tests until week 16.':'Week '+end+' results are filled in.<br>Confirm recovery for each new test.'
 const how=generalOnly?'Use the last two recovered visits at the same difficulty to judge progress.':condition?'Check the recommendation for each lift. Use Change to adjust the next step. Retest in week 16.':'Take one clean set while fresh. Use two warm-up sets, rest 3–5 minutes and stop before form or speed breaks down. Spread tests over separate days. Keep your current result if you are not ready. For offline training, choose Change and look under Next step.'
 const html=items.map((t,i)=>{
 const a=old[i],e=evidence[i],v=drafts[i]||{},pull=isWeightedPull({n:t.name})
 const recommendCondition=decision(s,t,start).action==='Condition'
 const transition=!c.classic2&&canSwitch(s,t,start),locked=(pull&&s.peaks?.[start-4]?.key===t.key)||e.pause||e.pending||e.failed||e.slow||condition||!c.adaptive&&!c.classic2&&!!transitionRule(s,t,start)
 const depth=t.name==='Wall HSPU partials'?(a?.depth??c.block):null
 const vest=boxDay(t)?boxVest(c,t,a):null
 const nextDepth=wallNext(s,t,a),change=!c.adaptive&&!c.classic2&&e.eligible&&!locked&&nextDepth!=null&&!wallLimitConflict(s,t,a)
 const h=historyFor(s,t,start-4,start)
 return '<section class="testitem"><div class="line reviewHeading"><h3>'+esc(t.name)+(t.name==='Box HSPU'?' · '+(boxRole(t)==='strength'?'Deep':'Shallow'):t.name==='Weighted dip'?' · '+esc(t.setup):'')+'</h3><button type="button" class="reviewToggle" aria-controls="reviewOptions'+i+'" aria-expanded="false" aria-label="Change settings for '+esc(t.name)+'">Change</button></div>'+
 '<div class="result" aria-live="polite"></div>'+
 '<div class="reviewOptions" id="reviewOptions'+i+'" hidden>'+
 (locked||c.adaptive||c.classic2?'':focusChoices(t,v))+'<label>Next step<select name="mode">'+(recommendCondition?'<option value="condition">Use recommended conditioning</option>':'')+(e.pause?'<option value="keep">Pause until cleared</option>':(a&&!a.skip?'<option value="keep">Keep current test</option>':'')+((!locked||condition&&!e.pause&&!e.pending&&!e.failed&&!e.slow)&&!e.good&&a&&!a.skip&&!finish&&!s.evidenceVersion?'<option value="offline">Confirm training done offline</option>':'')+(!locked||formRetestAllowed(s,t,start,e)?'<option value="test">Enter a fresh test</option>':'')+(transition?'<option value="wall">Switch to tested wall deficit</option>':'')+'<option value="skip">Skip this movement</option>')+'</select></label></div>'+
 '<label class="field offline" hidden><input type="checkbox" name="offline" required>I completed two clean weeks with reserve, steady speed and normal recovery, including both volume and strength where scheduled.</label>'+
 (transition?transitionFields(t,today,a,s):'')+
 '<div class="fresh" hidden><p>'+testCue(t,c.classic2?c:null)+'</p>'+
 (vest!=null?boxField(s,t,end,a,v,e.eligible&&!locked,true):'')+
 (change?'<label class="field"><input type="checkbox" name="change">Use '+wallGuide(s,nextDepth)+' after a successful test</label>':'')+
 (depth!=null?romField(v,a):'')+
 '<div class="testfields"><label>Clean '+(t.seconds?'seconds':'reps')+(pull?' (actual)':'')+'<input type="number" name="max" min="'+(pull?1:adaptiveTestMin(c,t))+'" max="'+adaptiveTestMax(c,t)+'" step="1" value="'+esc(v.max||'')+'" required></label>'+
 gripField(t,v.grip||a?.grip)+(t.weighted?'<label>Added kg<input name="kg" type="number" min=".25" max="200" step=".25" value="'+esc(v.kg||(pull&&a?.kg?pullRetestKg(s,end,a):a?.kg)||'')+'" required></label>':'')+
 '<label>Date<input type="date" name="date" required min="'+(a?.date||'2000-01-01')+'" max="'+today+'" value="'+esc(v.date||today)+'"></label></div>'+
 (typeof measureUI!=='undefined'?measureUI.testFields(s,t,end,a,v):'')+
 testReserveField(s,t,a,v)+'<label class="field"><input type="checkbox" name="confirmed" required>Clean technique and normal recovery the next morning</label></div>'+
 '<div class="reviewMeta">'+esc(t.name==='Box HSPU'?boxDescription(s,t,a):setupLabel(t,a))+' · '+esc(resultLabel(t,a))+'</div>'+
 '<span class="reviewEvidence"></span>'+
 (h.length?'<details class="reviewLog"><summary>Training log · '+e.clean+' of '+e.total+' clean</summary>'+h.map(({n,a,v})=>'<p>W'+n+' · '+v+' · '+esc(a.actual||a.snapshot&&dose(a.snapshot)||'No reps recorded')+' '+esc(a.speed||'')+' '+esc(a.notes||'')+'</p>').join('')+'</details>':'')+'</section>'
 }).join('')
 $('#program').innerHTML='<form class="card assessment" id="review"><div class="line"><h2>'+title+'</h2><button class="square" type="button" id="cancel" aria-label="Close review">'+ic('close')+'</button></div><p class="reviewIntro">'+formIntro+'</p><details class="reviewHow"><summary>'+(generalOnly&&!c.adaptive?'How to review':'How to test')+'</summary><p>'+how+'</p></details>'+blockBrief(s,end-3)+'<label>Current bodyweight (kg)<input type="number" step=".1" min="30" max="250" required name="bw" value="'+esc(drafts.bw||bodyAt(s,end))+'"></label>'+html+'<div id="weakReview"></div><p class="caution" role="alert" hidden id="reviewError"></p><button class="primary wide">'+(finish?'Archive and start next cycle':'Generate next block')+'</button></form>'
 const form=$('#review'),cards=[...form.querySelectorAll('.testitem')]
 cards.forEach((card,i)=>{
 const m=drafts[i]?.mode,select=card.querySelector('[name="mode"]')
 if([...select.options].some(o=>o.value===m))select.value=m
 const change=card.querySelector('[name="change"]')
 if(change)change.checked=!!drafts[i]?.change
 card.querySelector('[name="confirmed"]').checked=!!drafts[i]?.confirmed
 // Only the two optional controls collapse. Required inputs stay outside.
 const button=card.querySelector('.reviewToggle'),options=card.querySelector('.reviewOptions')
 const toggle=open=>{
  options.hidden=!open
  button.setAttribute('aria-expanded',String(open))
 }
 button.onclick=()=>toggle(options.hidden)
 toggle(select.selectedIndex>0||['test','offline','wall','skip'].includes(select.value)||!!card.querySelector('[name="focus"]')?.selectedIndex)
 })
 function compute(submitting=false){
 const bw=+form.elements.bw.value,store={bw},tests={},reviews={},confirmed={}
 let changes=0
 cards.forEach((card,i)=>{
 const get=n=>card.querySelector('[name="'+n+'"]'),t=items[i],a=old[i],mode=get('mode').value
 const switching=mode==='wall',fresh=mode==='test'||switching,box=card.querySelector('.fresh'),out=card.querySelector('.result')
 card.querySelector('.offline').hidden=mode!=='offline'
 get('offline').disabled=mode!=='offline'
 box.hidden=!fresh||switching
 box.querySelectorAll('input,select,textarea').forEach(x=>x.disabled=box.hidden)
 const wall=card.querySelector('.switchWall');if(wall){wall.hidden=!switching;wall.querySelectorAll('input,select,textarea').forEach(x=>x.disabled=!switching)}
 const r={max:+get('max').value,date:get('date').value,bw,testRir:switching?null:get('testRir')?.value}
 if(get('grip'))r.grip=get('grip').value
 if(t.weighted)r.kg=+get('kg').value
 if(t.name==='Weighted dip')r.dipSetup=c.dipSetup
 if(t.name==='Wall HSPU partials'){
  r.depth=get('change')?.checked?wallNext(s,t,a):a?.depth??c.block
  r.full=!!get('full')?.checked
  if(r.depth<0)r.handHeight=c.handHeight
 }
 if(boxDay(t))r.vest=+get('vest').value
 if(a?.wallSlot){r.wallSlot=a.wallSlot;r.wallDeficit=a.wallDeficit}
 if(switching){delete r.vest;Object.assign(r,{wallSlot:boxDay(t),wallDeficit:parseFloat(t.setup),date:get('wallDate').value,max:+get('wallMax').value})}
 r.change=switching||!!get('change')?.checked||r.vest>boxVest(c,t,a)
 if(mode==='test'&&typeof measureUI!=='undefined')measureUI.readTest(box,t,r)
 if(switching&&typeof measureUI!=='undefined'){
  r.handHeight=s.c.handHeight
  measureUI.readTest(wall,{...t,name:'Deficit wall HSPU'},r)
 }
 if(fresh&&r.change)changes++
 if(mode==='test'&&get('confirmed').checked&&get('max').validity.valid&&get('max').value&&r.date<localDate())confirmed[t.key]=r
 const focus=get('focus')?.value||'none'
 store[i]={...r,mode,focus}
 const test=fresh?r:mode==='skip'?{skip:true}:a
 if(fresh||mode==='skip')tests[t.key]=test
 const reviewState={...s,weighIns:{...s.weighIns,[start]:bw}}
 const decisionFor=decision(reviewState,t,start,fresh||mode==='skip'?test:null,mode)
 if(condition&&mode==='skip'&&!evidence[i].pause)Object.assign(decisionFor,{action:'Skip',reason:'Excluded from this block.'})
 if(!s.evidenceVersion&&condition&&mode==='offline'&&decisionFor.action==='Hold'&&!transitionRule(s,t,start))Object.assign(decisionFor,{stage:0,action:'Build',reason:'Two clean weeks confirmed in this review. Rebuild from the latest test.'})
 if(!s.evidenceVersion&&mode==='offline'&&decisionFor.action==='Repeat'&&!evidence[i].pause&&!evidence[i].failed&&!evidence[i].slow&&!evidence[i].pending){
 decisionFor.stage=Math.min(2,phase(start),decisionFor.stage+1)
 decisionFor.action='Advance'
 decisionFor.reason='Two clean weeks confirmed in the block review. Keep the tested setup.'
 }
 if(finish&&!c.adaptive&&!c.classic2&&!decisionFor.preserveStage&&!['Condition','Hold','Capacity','Transition','Reduce'].includes(decisionFor.action)){
 decisionFor.stage=0
 if(!decisionFor.action.match(/Pause|Skip|Reduce/)){decisionFor.action='Reset';decisionFor.reason='Rebuild clean volume with the latest benchmark.'}
 }
 decisionFor.focus=focus
 reviews[t.key]=decisionFor
 const message=evidence[i].msg
 card.querySelector('.reviewEvidence').textContent=decisionFor.formHold||decisionFor.reason.includes(message)?'':message
 if(switching&&!get('wallMax').validity.valid){out.textContent='Meet the wall benchmark or keep the current box test.';return}
 if(fresh&&(!get('max').validity.valid||t.weighted&&!get('kg').validity.valid)){out.textContent='Enter a clean result to calculate the next prescription.';return}
 const {action,stage}=decisionFor
 let sample='',reason=decisionFor.reason
 if(c.adaptive&&!finish&&test&&!test.skip&&action!=='Pause'){
 const draft={...reviewState,tests:{...s.tests,[start]:tests},reviews:{...s.reviews,[start]:reviews}}
 const upcoming=adaptivePlan(draft,start)
 sample=t.tracks.map(tr=>{
  const [i,j]=tr.split('-').map(Number),x=upcoming[i].list[j]
  return '<div class="reviewTarget"><span>'+upcoming[i].day+'</span><b>'+esc(x.s?dose(x):x.r)+'</b><span>'+esc(x.note)+'</span></div>'
 }).join('')
 if(t.weighted&&upcoming.some(d=>d.list.some(x=>x.key===t.key&&x.restoredLoad))){
  reason='Your week 4 test confirmed the earlier benchmark. Resume the earned loads shown above.'
 }
 }else if(!c.adaptive&&!c.classic2&&test&&!test.skip&&action!=='Pause'){
 sample=t.tracks.map(tr=>{
 const i=+tr.split('-')[0],p=reviewWork(reviewState,t,start,i,decisionFor.doseTest||test,decisionFor,stage),x=p.steps[0]
 const easier=action==='Reduce'&&!decisionFor.performanceCut
 return '<div class="reviewTarget"><span>'+bundle(s,1)[i].day+'</span><b>'+(easier?Math.ceil(x[0]/2):x[0])+' × '+esc(x[1])+'</b><span>'+(easier?'Easier variation':esc(p.note))+'</span></div>'
 }).join('')
 }
 out.innerHTML='<strong>'+esc(reviewHeadline(t,decisionFor))+'</strong>'+sample+'<div class="reviewReason">'+esc(reason)+'</div>'
 })
 updateReviewVests(cards,items,tests)
 write(storage,store)
 const preview=weakReview(s,start-4,reviews,confirmed)
 if(c.classic2&&items.length&&form.elements.bw.validity.valid){
  // Use the complete block and the same rollover as Save so that previews
  // account for all tests, the weigh-in and previously earned targets.
  const modes=cards.map(card=>card.querySelector('[name=mode]').value)
  const {next}=prepareBlockReview(s,start,items,modes,{bw,tests,reviews,preview},weakChoices)
  const opening=plan(next,next.week)
  if(finish&&items.some(t=>t.weighted))closingLoadPreview(s,items,cards,{bw,tests,reviews,preview},opening)
  items.forEach((t,index)=>{
   const reason=cards[index].querySelector('.reviewReason')
   if(!reason||['Pause','Skip'].includes(reviews[t.key].action))return
   const rows=opening.flatMap(d=>d.list.filter(x=>x.key===t.key).map(x=>
    '<div class="reviewTarget'+(x.valuesBySet||x.setNotes?' splitTarget':'')+'"><span>'+esc(d.day)+'</span><b>'+esc(x.s?dose(x):x.r)+'</b><span>'+esc([stageLabel(x),x.note].filter(Boolean).join(' · '))+'</span></div>'))
   reason.insertAdjacentHTML('beforebegin',rows.join(''))
  })
 }
 if(finish&&c.adaptive&&form.elements.bw.validity.valid&&items.some(t=>t.weighted)){
  closingLoadPreview(s,items,cards,{bw,tests,reviews,preview})
 }
 if(!submitting&&!c.classic2)bindWeakPanel($('#weakReview'),s,start-4,preview,weakChoices)
 return {bw,tests,reviews,changes,preview}
 }
 form.oninput=e=>{
 const card=e.target.closest('.testitem')
 if(card&&['wallMax','wallDate'].includes(e.target.name))card.querySelector('[name="wallOk"]').checked=false
 if(card&&(e.target.closest('.testMeasure')||['change','full','vest','kg','grip','date','max','testRir'].includes(e.target.name)))card.querySelector('[name="confirmed"]').checked=false
 compute()
 };compute()
 $('#cancel').onclick=()=>{render();$('#program').scrollIntoView()}
 form.onsubmit=e=>{
 e.preventDefault()
 const {bw,tests,reviews,changes,preview}=compute(true)
 const fail=msg=>{const err=$('#reviewError');err.hidden=false;err.textContent=msg}
 if(typeof measureUI!=='undefined')for(const t of items){
  const result=tests[t.key]
  if(!result||result.skip)continue
  if(result.wallSlot&&result.change){
   if(testEvidenceIssue(t,result)||+result.setupValues?.handHeight!==+s.c.handHeight)return fail('Confirm wall deficit, measured hand supports and setup before transfer.')
   continue
  }
  const issue=measureUI.issue(s,t,result)
  if(issue)return fail(t.name+' · '+issue)
 }
 if(Object.values(tests).some(a=>!a.skip&&(!a.date||a.date>=localDate())))return fail('Confirm recovery on a later local date. Save today’s test in Plan and return to Review tomorrow.')
 if(items.some(t=>tests[t.key]&&!tests[t.key].skip&&returnStatus(s,recoveryGroup(t.name)).mode))return fail('Keep the existing test until the recovery pause is resolved.')
 if(Object.keys(s.imported||{}).some(k=>parseInt(k)>end-4&&parseInt(k)<=end))return fail('Close the review and check or dismiss the synced results first.')
 if(facts(s,start-4,start-1).some(r=>!r.a.joints)||evidence.some(e=>e.pending))return fail('Complete the pending morning checks before generating a new block. Close this review and use Morning check.')
 if(Object.values(tests).some(a=>a.wallSlot&&a.change&&!Object.entries(tests).some(([k,v])=>v===a&&reviews[k]?.action==='Transition')))return fail('Keep the box day until the wall test and recovery criteria are met.')
 if(items.some(t=>isWeightedPull({n:t.name})&&tests[t.key]?.kg&&(!pullAllowed({...s,c:{...c,stationKg:c.stationKg}},end,tests[t.key].kg)||bw+tests[t.key].kg>c.stationKg)))return fail('Check station rating in Goal settings before recording this load.')
 const days=testDays(s,Object.fromEntries(items.flatMap((t,i)=>tests[t.key]&&!tests[t.key].skip?[[end+'-'+i,tests[t.key]]]:[])))
 if(Object.values(tests).some(a=>!a.skip&&days.get(a.date)?.size>2))return fail('More than two tests share a date. Keep the last fresh result for those lifts or retest on another available day. Your recorded attempts stay in history.')
 if(items.some(t=>t.name==='Weighted dip'&&tests[t.key]&&!tests[t.key].skip&&!dipAllowed(s,end,tests[t.key].kg,bw)))return fail('Check the dip setup and its independent combined limit in Goal settings.')
 if(Object.values(tests).some(a=>a.full&&a.depth>=0))return fail('Confirm shoulder-level range only on a measured deficit setup.')
 if(changes>1)return fail('Change just one setup per block. Choose one wall transition, depth increase or heavier box test.')
 if(items.some(t=>boxDay(t)&&tests[t.key]&&!tests[t.key].skip&&!vestAllowed(s,tests[t.key].vest)))return fail('Choose a vest within your equipment limit.')
 if(items.some(t=>isWeightedPull({n:t.name})&&tests[t.key]&&!tests[t.key].skip&&!tests[t.key].grip))return fail('Select the tested grip for weighted pulls.')
 let prepared
 try{
  prepared=prepareBlockReview(s,start,items,cards.map(card=>card.querySelector('[name="mode"]').value),{bw,tests,reviews,preview},weakChoices)
 }catch(err){return fail(err.message||'Check the selected trials before submitting.')}
 if(!commitBlock(prepared,finish))return fail('Could not save the next block. Current plan kept.')
 write(storage,{});go();toast('Your next four weeks are ready')
 }
 paintScreen();window.scrollTo(0,0)
}

function commitBlock(prepared,finish){
 const prior=saved
 if(finish&&prepared.next&&typeof sessionStore!=='undefined'){
  prepared.next=sessionStore.protect(state,prepared.next)
  prepared.next.planId??=state.planId||sessionStore.uid()
  prepared.next.cycleId??=sessionStore.uid()
 }
 if(finish&&!archiveCurrent(prepared.archive))return false
 if(!persist(prepared.next)){
  if(saved!==prior&&write('saved',prior))saved=prior
  return false
 }
 if(finish)draft={...state.c}
 return true
}

function transitionFields(t,today,a,s){
 const min=boxDay(t)==='volume'?7:3
 return '<div class="switchWall" hidden><p>Use a separate fresh day after a comfortable progression to '+esc(t.setup.split(' · ')[0])+'. Only enter a completed back-to-wall test at this exact deficit with stable supports, full lockout clearance and a safe exit. Stop before grinding. Keep the box if you cannot meet the standard.</p><label>Clean wall reps · at least '+min+'<input name="wallMax" type="number" min="'+min+'" max="100" step="1" required></label><label>Wall test date<input name="wallDate" type="date" min="'+esc(a.date||'2000-01-01')+'" max="'+today+'" required></label><label class="field"><input type="checkbox" name="wallOk" required>Same deficit, strict reps, safe setup and normal next-morning recovery</label>'+
  (typeof measureUI==='undefined'?'':measureUI.testFields(s,{...t,name:'Deficit wall HSPU'},s.week,{wallSlot:boxDay(t),wallDeficit:parseFloat(t.setup),handHeight:s.c.handHeight},{}))+'</div>'
}

// Prepare the entire transaction off-state, including benchmark reconciliation
// and week-16 key remapping. No live state or saved archive changes on failure.
function carryLearningPreferences(s){
 const prefs={}
 for(const key of ['priority','sessionMinutes','availableDays','jointCaps']){
  if(s.learning?.[key]!=null)prefs[key]=structuredClone(s.learning[key])
 }
 return Object.keys(prefs).length?{learning:prefs}:{}
}
function prepareBlockReview(current,start,items,modes,result,weakChoices){
 const s=structuredClone(current),{bw,tests,reviews,preview}=structuredClone(result)
 const c=s.c,end=start-1,finish=start===17,aliases={}
 let next=s
 s.benchmarks??={}
 modes.forEach((mode,i)=>reconcileBenchmark(s,end,i,items[i],mode,tests[items[i].key]))
 if(finish){
 s.athleteMemory=structuredClone(preview.memory)
 const base={}
 for(const t of items){
 // Discard stale overrides. A form hold was just prescribed for the new block.
 if(reviews[t.key]&&!reviews[t.key].formHold&&!reviews[t.key].reviewHold)delete reviews[t.key].doseTest
 const a=reviews[t.key]?.doseTest||tests[t.key]||prescribedTest(s,end,t)
 if(a){const {week,...v}=a;base[t.key]={...v,bw:v.bw||c.kg}}
 }
 const renewed={...c,kg:bw}
 const renewedItems=movements({c:renewed,logs:{}})
 for(const t of renewedItems){
 const test=base[t.key];if(!test)continue
 if(test.depth!=null)renewed.block=Math.max(0,test.depth)
 if(test.vest!=null)renewed[boxDay(t)==='strength'?'vest':'volumeVest']=test.vest
 }
 const nextItems=movements({c:renewed,logs:{}})
 renewedItems.forEach((t,i)=>{
 const next=nextItems[i]?.key
 if(!next) return
 if(t.key!==next){
 aliases[t.key]=next
 base[next]=base[t.key];delete base[t.key]
 reviews[next]=reviews[t.key];delete reviews[t.key]
 }
 })
 next={c:renewed,...carryLearningPreferences(s),...carryRecovery(s),singles:s.singles,boxSetup:s.boxSetup,...carryModels(s),accessories:carryAccessories(s),week:1,checks:{},logs:{},tests:{1:base},reviews:{1:reviews}}
 if(usesRangeSlots(renewed)){
  next.adaptiveCarry=renewed.adaptive?adaptiveCycleCarry(s,tests):classicAccessoryCarry(s)
  next.adaptiveNutrition={modes:{1:adaptiveMode(s,end)},bonuses:{}}
  if(s.evidenceVersion)next.evidenceVersion=s.evidenceVersion
 }
 if(renewed.classic2)next.classic2Carry=classic2Carry(s,tests)
 if(!renewed.classic2&&effortGoals(renewed))next.effortAdjustments=s.effortAdjustments!==false
 if(s.recoveredWorkouts?.length)next.recoveredWorkouts=[...s.recoveredWorkouts]
 s.athleteMemory=structuredClone(next.athleteMemory)
 }else{
 s.tests[start]=tests
 ;(s.reviews??={})[start]=reviews
 ;(s.weighIns??={})[start]=bw
 s.week=start
 }
 weakCommit(next,finish?1:start,preview,weakChoices,aliases)
 return {next,archive:finish?s:null}
}
