function blockStats(s,start){
 const weeks=[start,start+1,start+2,start+3]
 return weeks.map(w=>{
  const entries=Object.entries(s.logs||{}).filter(([id])=>parseInt(id)===w)
  const rows=entries.map(([,v])=>v),results=entries.map(([id,v])=>verdict(v,s,id))
  const count=decision=>results.filter(v=>v===decision).length
  return {w,count:rows.length,progress:count('Progress'),pending:rows.filter(v=>!v.joints).length,
   reduce:count('Reduce'),pause:count('Pause'),repeat:count('Repeat'),hold:count('Hold'),
   reps:rows.reduce((n,v)=>n+(v.actual&&!String(v.snapshot?.r).includes('s')?v.actual.split(/[, ]+/).reduce((a,r)=>a+(Number(r)||0),0):0),0)}
 })
}
// View selection stays local to the tab. Only an explicit week selection updates the plan.
let screenName='train',dayPick=null,browseWeek=null
const destinations={train:'Train',plan:'Plan',progress:'Progress',lab:'Form Lab',more:'More'}
function initNavigation(){
 Object.assign(paths,{lab:'M3 9V5a2 2 0 0 1 2-2h4m6 0h4a2 2 0 0 1 2 2v4m0 6v4a2 2 0 0 1-2 2h-4m-6 0H5a2 2 0 0 1-2-2v-4M3 12h5l2-5 4 10 2-5h5',trend:'M3 4v16h18M6 15l5-6 4 3 6-8',calendar:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8 15h3'})
 $('#quickRecovery').onclick=()=>recoveryDialog()
 $('#quickGoals').onclick=()=>goalSettings()
 $('#dock').innerHTML=Object.entries(destinations).map(([k,v],i)=>'<button data-view="'+k+'">'+ic(['push','calendar','trend','lab','settings'][i],24)+v+'</button>').join('')
 document.addEventListener('click',e=>{
  const week=e.target.closest('[data-week-link]')
  if(week)return openWeek(week.dataset.weekLink)
  const link=e.target.closest('[data-view]')
  if(link)navigateTo(link.dataset.view)
 })
 window.addEventListener('popstate',()=>navigateTo(location.hash.slice(1),false))
 screenName=Object.hasOwn(destinations,location.hash.slice(1))?location.hash.slice(1):'train'
}
function navigateTo(view,push=true){
 const previous=screenName
 screenName=Object.hasOwn(destinations,view)?view:'train'
 if(push&&location.hash!=='#'+screenName)history.pushState(null,'','#'+screenName)
 trackLabPage(screenName==='lab')
 if(screenName==='lab')paintScreen()
 else if(screenName==='train'&&!$('#program').children.length){screenName='more';paintScreen();toast('Select at least one goal first')}
 else if($('#review')||($('#assessment')&&(state.tests||hasWork()||state.legacy))||($('#days')&&['plan','train'].includes(screenName)&&screenName!==previous))render()
 else paintScreen()
 window.scrollTo(0,0)
}
function paintScreen(){
 const active=!!$('#days')
 const page=screenName==='lab'?'lab':!active&&$('#review')?'form':!active&&screenName==='train'?'baseline':screenName
 document.body.dataset.screen=page
 for(const el of document.querySelectorAll('[data-page]'))el.hidden=el.dataset.page!==page
 $('#program').hidden=page==='lab'||page==='more'||(!active&&['plan','progress'].includes(page))
 $('#stats').hidden=!active||page!=='progress'
 $('#empty').hidden=active||!['plan','progress'].includes(page)
 $('#emptyTitle').textContent=destinations[screenName]
 for(const b of $('#dock').children){
  if(b.dataset.view===screenName)b.setAttribute('aria-current','page')
  else b.removeAttribute('aria-current')
 }
 $('#quickSettings').hidden=!active||!state.tests
 if(active&&screenName==='progress')$('#numbers').innerHTML=progressSummary(state.week)
 if(typeof studio!=='undefined')studio.paint(page,active)
}
function pastTraining(s){
 const past=s.pastSessions
 if(!past)return ''
 const reports=Array.isArray(past.rows)?past.rows:[]
 const logged=Object.entries(past.logs||{}).map(([id,a])=>{
  const date=a.workoutDate||a.date||'Week '+parseInt(id)
  return [date,a.snapshot?.n||'Recorded work',a.actual,a.notes].filter(Boolean).map(esc).join(' · ')
 })
 const items=logged.concat(reports.map(a=>[a.date,a.side,a.effort,a.pain!=null?'Discomfort '+a.pain+'/10':'',a.morning].filter(Boolean).map(esc).join(' · ')))
 return items.length?'<details class="brief"><summary>Archived entries · '+items.length+'</summary><p>These records are separate from your current targets.</p>'+
  items.map(label=>'<p>'+label+'</p>').join('')+'</details>':''
}
function progressSummary(w){
 const start=blockStart(w),rows=blockStats(state,start)
 const sum=k=>rows.reduce((n,r)=>n+r[k],0)
 return '<div class="eyebrow">Block '+(phase(w)+1)+' · Weeks '+start+'–'+(start+3)+'</div><h1>Progress</h1>'+(typeof studio!=='undefined'?studio.progress(state,w):'')+strengthPanel(state)+pastTraining(state)+'<h3>Block activity</h3><div class="score">'+
 [['count','Logs'],['progress','Clean'],['pending','Pending'],['pause','Paused']].map(([k,v])=>'<div><strong>'+sum(k)+'</strong>'+v+'</div>').join('')+
 '</div><h3>Clean logs by week</h3>'+rows.map(r=>'<button class="statline" data-week-link="'+r.w+'">Week '+r.w+'<span><i style="width:'+(100*r.progress/Math.max(1,r.count))+'%"></i></span>'+(r.count?r.progress+' / '+r.count:'—')+ic('next',16)+'</button>').join('')
}
function chooseDay(days,w){
 if(dayPick?.w===w&&days[dayPick.i])return dayPick.i
 const draft=read(liveKey,null)
 if(draft?.w===w&&days[draft.i])return draft.i
 const next=days.findIndex((d,i)=>state.tests&&trackButton(d,w,i))
 return next<0?0:next
}
function sessionHeader(days,w,i){
 const d=days[i],block=phase(w),active=activeStart(state)
 return '<div class="weekline"><button aria-label="Previous week" data-w="'+(w-1)+'" '+(w<=1?'disabled':'')+'>'+ic('next')+'</button><button data-view="plan">Week '+w+' · '+(state.tests?trainingThemes(state.c)[block][0]:'Training')+ic('down',16)+'</button><button aria-label="Next week" data-w="'+(w+1)+'" '+(w>=(state.logs?16:4)?'disabled':'')+'>'+ic('next')+'</button></div>'+
 '<div class="daypicker">'+days.map((day,j)=>{
 const done=day.list.some((x,k)=>state.checks[w+'-'+j+'-'+k])&&!trackButton(day,w,j)&&blockStart(w)===active
 return '<button data-session="'+j+'" aria-pressed="'+(i===j)+'">'+esc(day.day)+(done?ic('check',15):'')+'</button>'
 }).join('')+'</div>'+
 '<section class="hero"><div><div class="eyebrow">'+(state.tests&&blockStart(w)!==active?(blockStart(w)>active?'Forecast':'History'):(state.c.adaptive||state.c.classic2?adaptiveRecovery(state,w):recovery(w))?'Recovery week':state.c.classic2&&w===15?'Taper':esc(d.day))+'</div><h1>'+esc(d.title)+'</h1><div class="duration">'+ic('clock',16)+' ~'+sessionDuration(d)+' min · '+(d.count??d.list.length)+' exercises</div></div><img src="athlete.svg" alt=""></section>'
}
function selectSession(days,w,i){
 dayPick={w,i}
 $('#sessionHead').innerHTML=sessionHeader(days,w,i)+(typeof studio!=='undefined'&&state.tests?studio.session(days,w,i):'')
 document.querySelectorAll('#days > .day').forEach((el,j)=>{el.hidden=j!==i;el.open=i===j})
}

function openWeek(w){
 if(!Number.isInteger(+w)||+w<1||+w>(state.logs?16:4))return
 browseWeek=+w
 if(screenName==='plan'){render();window.scrollTo(0,0)}else navigateTo('plan')
}

// Current cycle only. A change of load, grip or range starts a separate series.
function liftSeries(s,t,points,grips){
 const groups=new Map()
 function add({key,label,depth},date,reps,capacity,source,w,rir){
  if(!(reps>0)||!Number.isFinite(capacity))return
  if(!groups.has(key))groups.set(key,[label,[]])
  const rows=groups.get(key)[1]
  if(source==='Test'&&rows.some(r=>r.date===date&&r.source===source&&r.reps===reps))return
  rows.push({date,reps,capacity,source,w,rir,depth})
 }
 function setup(spec,value,a){
  const id=window.exerciseIdForProgress?.(t)||t.name
  const depth=spec?.kind==='depth'?-value:null
  const deficit=boxDay(t)?parseFloat(t.setup):null
  const vest=boxDay(t)?Number(value):null
  const kg=spec?.kind==='pull'?Number(value):a.kg??null
  const z=a.setupValues||a.reference
  const setupKey=s.evidenceVersion===2?z?skillSignature(t.name,z):'unknown':null
  const key=JSON.stringify([id,depth,deficit,vest,kg,a.grip||null,depth<0?Number(a.handHeight||0):null,setupKey])
  const meta=z?.bw&&z?.implement&&kg!=null?' · '+z.implement+' · '+(+z.bw+Number(kg)).toFixed(1)+' kg total':z?.dipSetup?' · '+z.dipSetup:''
  return {key,depth,label:display(spec,value,a)+meta}
 }
 function display(spec,value,a){
  if(spec?.kind==='depth')return signedWall(-value)+(value>0&&a.handHeight?' · '+a.handHeight+' cm handles':'')
  if(spec?.kind==='box')return parseFloat(t.setup)+' cm deficit · '+value+' kg vest'
  if(spec?.kind==='pull')return safeGrip(a.grip)+' · +'+value+' kg'
  return [t.setup,a.kg!=null?'+'+a.kg+' kg':''].filter(Boolean).join(' · ')
 }
 function test(a,w){
  if(!a||a.skip||a.keep||!a.date||!!a.wallSlot!==!!t.wallSlot)return
  if(s.evidenceVersion===2&&testEvidenceIssue(t,a))return
  const spec=modelSpec(s,t,a)
  if(grips)pullEstimate(grips,a,+w)
  add(setup(spec,spec?.base,a),a.date,+a.max,benchmarkCapacity(a),'Test',+w,a.testRir)
 }
 for(const [w,batch] of Object.entries(s.tests))test(batch[t.key]||batch[t.name+' • '+t.setup],w)
 for(const [id,a] of Object.entries(s.benchmarks||{})){
  const [w,i]=id.split('-').map(Number)
  if(a.confirmed&&movements(s,w)[i]?.key===t.key)test(a,w)
 }
 for(const p of points){
  const a=s.logs[p.id],x=a?.snapshot
  if(p.reason||p.benchmark||!x?.model)continue
  if(grips&&x.model.kind==='pull'&&x.testKey===t.key&&isWeightedPull(x))pullEstimate(grips,x,p.w,p)
  if(x.n!==t.name)continue
  const sameBox=boxDay(t)&&x.model.key==='box-'+boxDay(t)+'-'+parseFloat(t.setup)
  if(x.testKey!==t.key&&!sameBox)continue
  add(setup(x.model,p.value,x),p.date,Number(a.actual.trim().split(/[, ]+/)[0]),p.capacity,'Set + RIR',p.w,a.firstRir)
 }
 for(const [,rows] of groups.values())rows.sort((a,b)=>String(a.date).localeCompare(String(b.date)))
 return [...groups.values()].sort((a,b)=>String(b[1].at(-1).date).localeCompare(String(a[1].at(-1).date)))
}
// Progress shows all measured reps, even if training uses eight. For working sets
// the model's capacity is first-set reps plus first-set RIR.
function pullEstimate(grips,a,w,point){
 if(!Number.isInteger(w)||w<1)return
 const kind=a.setupValues?.implement||a.reference?.implement
 const grip=safeGrip(a.grip)+(kind?' · '+kind:''),test=!point
 const bw=test?a.bw:point.bw
 const kg=test?a.kg:point.value,max=test?a.max:point.capacity,date=test?a.date:point.date
 if(safeGrip(a.grip)==='Grip unconfirmed'||!Number.isFinite(bw)||bw<=0||!Number.isFinite(kg)||kg<0||
    !Number.isInteger(max)||!Number.isFinite(Date.parse(date)))return
 if(test&&(a.confirmed===false||kg===0||max<1))return
 if(!grips.has(grip))grips.set(grip,[])
 const rows=grips.get(grip)
 // The review copies a retest to the next block. Plot it in its recorded week.
 const duplicate=test&&rows.find(r=>r.test&&r.date===date&&r.kg===kg&&r.max===max)
 if(duplicate){duplicate.w=Math.min(duplicate.w,w);return}
 rows.push({date,w,kg,bw,max,test,total:estimated({kg,bw,max},bw)})
}
function pullTrend(grip,rows){
 rows=rows.slice().sort((a,b)=>a.w-b.w||a.date.localeCompare(b.date))
 const best=new Map()
 for(const r of rows){
  const prior=best.get(r.w)
  if(!prior||r.total>prior.total||r.total===prior.total&&!prior.test)best.set(r.w,r)
 }
 const weekly=[...best.values()],first=weekly[0],last=weekly.at(-1)
 const tests=rows.filter(r=>r.test),values=weekly.concat(tests).map(r=>r.total)
 const low=Math.floor(Math.min(...values))-1,high=Math.ceil(Math.max(...values))+1
 const x=r=>first.w===last.w?160:38+246*(r.w-first.w)/(last.w-first.w)
 const y=r=>95-84*(r.total-low)/(high-low)
 const coords=weekly.map(r=>[x(r),y(r)])
 const axis=[high,(high+low)/2,low].map((v,i)=>{
  const y=11+42*i
  return '<text x="0" y="'+(y+4)+'">'+v+'</text><path d="M32 '+y+'H288" stroke="var(--line)" stroke-dasharray="3 3"/>'
 }).join('')
 const line='<polyline points="'+coords.join(' ')+'" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linejoin="round"/>'
 const dots=weekly.filter(r=>!r.test).map(r=>'<circle cx="'+x(r)+'" cy="'+y(r)+'" r="3.5" fill="currentColor"/>').join('')
 const markers=tests.map(r=>'<rect x="-4" y="-4" width="8" height="8" rx="1" transform="translate('+x(r)+' '+y(r)+') rotate(45)" fill="var(--ink)"/>').join('')
 // Keep both ends and space labels by their actual positions. A handful
 // of entries can still be crowded when training weeks are missing.
 const ticks=[first]
 for(const r of weekly.slice(1,-1))if(x(r)-x(ticks.at(-1))>=30&&x(last)-x(r)>=30)ticks.push(r)
 if(last!==first)ticks.push(last)
 const weeks=ticks
  .map(r=>'<text x="'+Math.min(280,x(r))+'" y="115" text-anchor="middle">W'+r.w+'</text>').join('')
 const added=r=>'+'+(r.total-r.bw).toFixed(1)+' kg'
 return '<section class="pullTrend"><div class="pullGrip">'+esc(grip)+' · W'+last.w+' best</div><div class="pullValue"><strong>'+last.total.toFixed(1)+' kg</strong> Estimated max (total)</div>'+
  '<p>'+added(last)+' added at '+last.bw+' kg bodyweight</p>'+
  '<div class="pullKey"><span>Test</span><span>Weekly best</span></div>'+
  '<svg aria-hidden="true" viewBox="0 0 292 122">'+axis+line+dots+markers+weeks+'</svg>'+
  '<details><summary>Results · '+rows.length+'</summary><p>The line connects each week’s best total. Diamonds show every test. Tests use completed reps. Training uses first-set reps plus reserve.</p>'+
  rows.slice().reverse().map(r=>'<p class="pullPoint"><span>W'+r.w+' · '+esc(r.date)+' · '+(r.test?'Test':'Training')+'<br>'+r.bw+' kg BW · +'+r.kg+' kg × '+r.max+(r.test?(r.max===1?' rep':' reps'):' incl. RIR')+'</span><b>'+r.total.toFixed(1)+' kg<br>'+added(r)+' added</b></p>').join('')+
  '</details></section>'
}
// A fresh test and a working set plus reserve measure different things.
function sourceSeries(rows){
 return [...new Set(rows.map(r=>r.source))].map(source=>rows.filter(r=>r.source===source))
  .sort((a,b)=>b.at(-1).date.localeCompare(a.at(-1).date))
}
function strengthLine([setup,rows],unit){
 return sourceSeries(rows).map(series=>strengthTrend(setup,series,unit)).join('')
}
function strengthTrend(setup,rows,unit){
 const last=rows.at(-1),first=rows[0],logs=rows.filter(r=>r.source!=='Test')
 const best=(logs.length?logs:rows).reduce((a,b)=>a.reps>b.reps?a:b)
 const bestLabel=(logs.length?'Best logged set ':'Best test ')+best.reps+' '+unit+(best.rir!=null&&best.rir!==''?' @ RIR '+esc(best.rir):'')
 const values=rows.map(r=>logs.length?r.capacity:r.reps),low=Math.min(...values),range=Math.max(...values)-low
 const coords=values.map((v,i)=>[4+292*i/Math.max(1,values.length-1),range?36-30*(v-low)/range:21])
 const chart=rows.length<2?'<small>Trend starts with a second result.</small>':
  '<svg viewBox="0 0 300 42" aria-hidden="true"><polyline points="'+coords.join(' ')+'" fill="none" stroke="currentColor" stroke-width="2"/>'+
  coords.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3" fill="currentColor"/>').join('')+'</svg>'
 return '<details class="series"><summary>'+esc(setup||'Standard setup')+(logs.length?' · Training':' · Tests')+'<span><b>'+(logs.length?'Estimated max ':'Latest test ')+(logs.length?last.capacity:last.reps)+' '+unit+'</b>'+bestLabel+'</span>'+chart+
 '<small>'+esc(first.date)+(rows.length>1?' – '+esc(last.date):'')+' · '+rows.length+' result'+(rows.length===1?'':'s')+'</small></summary>'+
 rows.map(r=>'<p>'+esc(r.date)+' · '+r.source+' · '+r.reps+(r.capacity!==r.reps?' + '+(r.capacity-r.reps)+' RIR':'')+'</p>').join('')+'</details>'
}
function goalHeadline(s,lifts,points){
 const t=lifts.find(t=>t.name==='Wall HSPU partials')||lifts[0]
 if(!t)return ''
 const [setup,rows]=liftSeries(s,t,points)[0]||['Awaiting baseline',[]]
 const block=sourceSeries(rows.filter(r=>blockStart(r.w)===blockStart(s.week))).find(series=>series.length>=2)||[]
 const metric=r=>r.source==='Test'?r.reps:r.capacity
 const delta=block.length>1?metric(block.at(-1))-metric(block[0]):null
 const wall=t.name==='Wall HSPU partials'
 const depth=wall&&rows.at(-1)?.depth
 const distance=depth>0?' · '+depth+' cm to floor':''
 let change='Awaiting comparable results'
 if(delta!=null){
  const difference=delta===0?'No change':(delta>0?'+':'')+delta+(t.seconds?' sec':Math.abs(delta)===1?' rep':' reps')
  change=difference+(block[0].source==='Test'?' in tests':' in training')+' this block'
 }
 return '<section class="goalLead"><b>'+esc(wall?'Wall HSPU':t.name)+' · '+esc(setup)+'</b><div>'+change+distance+'</div></section>'
}
function strengthPanel(s){
 if(!s.tests)return ''
 const lifts=movements(s),points=trainingPoints(s)
 const paths=['push','pull'].map(side=>{
  const goal=s.c[side],levels=goals[side][goal]
  if(!levels||goal==='none'||goal==='general')return ''
  let steps=levels.slice(1),index=s.c[side==='push'?'p':'q']-1
  if(goal==='wall'){
   const t=lifts.find(t=>t.name==='Wall HSPU partials'),a=t&&bench(s,activeStart(s),t)
   steps=['Head target','Floor','Deficit','Full ROM']
   index=index===0?-1:index===2?3:!a||a.skip?-1:a.full?3:a.depth<0?2:a.depth===0?1:0
   if(index<0){steps.unshift(s.c.p===1?'Pike':'Baseline');index=0}
  }
  return '<div class="goalPath"><b>'+esc(levels[0])+'</b>'+'<div>'+steps.map((v,i)=>i===index?'<strong aria-current="step">'+esc(v)+'</strong>':esc(v)).join(' → ')+'</div></div>'
 }).join('')
 const general=usesRangeSlots(s.c)?adaptiveProgressPanel(s):''
 if(!lifts.length&&general)return general
 return general+goalHeadline(s,lifts,points)+'<h3>Milestones</h3>'+paths+'<h3>Strength · This cycle</h3><p class="detail">Training estimates include first-set reps in reserve.</p>'+
 lifts.map(t=>{
  const grips=isWeightedPull({n:t.name})?new Map():null
  const series=liftSeries(s,t,points,grips)
  const detail=series.map(pair=>strengthLine(pair,t.seconds?'sec':'reps')).join('')
  const trends=grips?[...grips].map(([grip,rows])=>pullTrend(grip,rows)).join(''):''
  return '<section class="lift"><b>'+esc(t.name)+(boxDay(t)?' · '+boxDay(t):'')+'</b>'+trends+
   (grips&&detail?'<details class="pullDetails"><summary>By added weight</summary>'+detail+'</details>':detail||(!trends?'<p class="detail">No confirmed result yet.</p>':''))+'</section>'
 }).join('')
}

// General work has no max test. Keep its actual training record visible
// beside any specific goals instead of rendering an empty milestone chart.
function adaptiveDescription(c){
 const directions=['push','pull'].filter(side=>c.adaptive||c[side]!=='none').map(side=>goals[side][c[side]]?.[0])
 return [...directions,...priorityNames(c)].filter(Boolean).join(' · ')
}
function adaptiveProgressPanel(s){
 const latest=new Map()
 for(const [id,a] of Object.entries(s.logs||{}).sort(([a],[b])=>a.localeCompare(b,'en',{numeric:true}))){
  if(!a.aux||!a.snapshot?.adaptive||!a.actual||a.resumed)continue
  // Classic can use the same exercise at different ranges on different days.
  const n=s.c.adaptive?a.snapshot.n:'Day '+(+id.split('-')[1]+1)+' · '+a.snapshot.n
  const rows=latest.get(n)||[]
  rows.push({id,a});latest.set(n,rows.slice(-2))
 }
 const work=[...latest].map(([n,rows])=>'<p><b>'+esc(n)+'</b><br>'+rows.map(({id,a})=>
  'W'+parseInt(id)+' · '+esc(a.actual)+(String(a.snapshot.r).endsWith('s')?' s':' reps')+
  (+a.actualLoad?' · '+esc(a.actualLoad)+' kg':'')+' · '+esc(verdict(a,s,id))).join('<br>')+'</p>').join('')
 const schedule=s.c.adaptive?'Adaptive · Three days':(s.c.classic2?'Classic 2.0 · ':'Classic · ')+s.c.days+' days per week'
 return '<section class="brief"><div class="eyebrow">'+esc(schedule)+'</div><h3>'+esc(adaptiveDescription(s.c))+'</h3>'+
  '<p>Compare the last two visits at the same setup. Progress in range and check recovery. Measure size under similar conditions at weeks 1, 8 and 16.</p>'+
  (work?'<details><summary>General and muscle work</summary>'+work+'</details>':'<p>Log a session to see general and muscle work here.</p>')+'</section>'
}
