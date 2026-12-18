function blockStats(s,start){
 const weeks=[start,start+1,start+2,start+3]
 return weeks.map(w=>{
  const rows=Object.entries(s.logs||{}).filter(([id])=>parseInt(id)===w).map(([,v])=>v)
  return {w,count:rows.length,progress:rows.filter(v=>verdict(v)==='Progress').length,pending:rows.filter(v=>!v.joints).length,
   reduce:rows.filter(v=>verdict(v)==='Reduce').length,pause:rows.filter(v=>verdict(v)==='Pause').length,
   repeat:rows.filter(v=>verdict(v)==='Repeat').length,
   reps:rows.reduce((n,v)=>n+(v.actual&&!String(v.snapshot?.r).includes('s')?v.actual.split(/[, ]+/).reduce((a,r)=>a+(Number(r)||0),0):0),0)}
 })
}
// View selection stays local to the tab. Only an explicit week selection updates the plan.
let screenName='train',dayPick=null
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
 screenName=Object.hasOwn(destinations,view)?view:'train'
 if(push&&location.hash!=='#'+screenName)history.pushState(null,'','#'+screenName)
 if(screenName==='lab')paintScreen()
 else if(screenName==='train'&&!$('#program').children.length){screenName='more';paintScreen();toast('Select at least one goal first')}
 else if($('#review')||($('#assessment')&&(state.tests||hasWork()||state.legacy)))render()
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
 if(active)$('#numbers').innerHTML=progressSummary(state.week)
}
function progressSummary(w){
 const start=blockStart(w),rows=blockStats(state,start)
 const sum=k=>rows.reduce((n,r)=>n+r[k],0)
 return '<div class="eyebrow">Block '+(phase(w)+1)+' · Weeks '+start+'–'+(start+3)+'</div><h1>Progress</h1><div class="score">'+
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
 return '<div class="weekline"><button aria-label="Previous week" data-w="'+(w-1)+'" '+(w<=1?'disabled':'')+'>'+ic('next')+'</button><button data-view="plan">Week '+w+' · '+(state.tests?themes[block][0]:'Training')+ic('down',16)+'</button><button aria-label="Next week" data-w="'+(w+1)+'" '+(w>=(state.logs?16:4)?'disabled':'')+'>'+ic('next')+'</button></div>'+
 '<div class="daypicker">'+days.map((day,j)=>{
 const done=day.list.some((x,k)=>state.checks[w+'-'+j+'-'+k])&&!trackButton(day,w,j)&&blockStart(w)===active
 return '<button data-session="'+j+'" aria-pressed="'+(i===j)+'">'+esc(day.day)+(done?ic('check',15):'')+'</button>'
 }).join('')+'</div>'+
 '<section class="hero"><div><div class="eyebrow">'+(state.tests&&blockStart(w)!==active?(blockStart(w)>active?'Forecast':'History'):recovery(w)?'Recovery week':esc(d.day))+'</div><h1>'+esc(d.title)+'</h1><div class="duration">'+ic('clock',16)+' ~'+d.time+' min · '+(d.count??d.list.length)+' exercises</div></div><img src="athlete.svg" alt=""></section>'
}
function selectSession(days,w,i){
 dayPick={w,i}
 $('#sessionHead').innerHTML=sessionHeader(days,w,i)
 document.querySelectorAll('#days > .day').forEach((el,j)=>{el.hidden=j!==i;el.open=i===j})
}

function openWeek(w){
 state.week=+w;dayPick=null;persist();render();navigateTo('train')
}
