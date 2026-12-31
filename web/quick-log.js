// A superset is a view over the same workout rows. Never reorder the plan,
// copy a prescription into a different slot, or count a round as one set.
const quickLog=(()=>{
 const number=(c,j)=>rowIndex(c,j)+1
 const open=c=>c.rows.findIndex(r=>!r.done)
 const stopped=(d,c)=>c.f.pain||c.f.stop==='Planned'||relatedStop(d,c)
 const pairable=c=>!!c?.id&&!c.b&&!c.timed&&!c.x.skillAttempts
 const eligible=d=>d.cards.flatMap((c,i)=>pairable(c)&&!stopped(d,c)&&open(c)>=0?[i]:[])
 function pair(d){
  const ids=d.pair
  return Array.isArray(ids)&&ids.length===2&&ids[0]!==ids[1]&&ids.every(i=>Number.isInteger(i)&&pairable(d.cards[i]))?ids:[]
 }
 function round(d){
  const sides=pair(d).map(i=>({i,j:open(d.cards[i])}))
  if(d.hold||sides.length!==2||sides.some(({i,j})=>j<0||stopped(d,d.cards[i])))return
  const [a,b]=sides
  if(number(d.cards[a.i],a.j)===number(d.cards[b.i],b.j))return sides
 }
 function start(d){
  // Existing drafts already have a view. Retests need their full instructions.
  const mode=d.cards.some(c=>c.b)?'focus':read('workout-view','quick')
  d.quick=!['focus','overview'].includes(mode)
  d.overview=mode==='overview'
 }
 function modes(d){
  const mode=d.quick?'quick':d.overview?'overview':'focus'
  return '<div class="logMode" role="group" aria-label="Workout view">'+
   [['quick','Quick log'],['focus','Focus'],['overview','All sets']].map(([key,title])=>
    '<button type="button" data-do="'+key+'" aria-pressed="'+(mode===key)+'">'+title+'</button>').join('')+'</div>'
 }
 function choose(d){
  const ids=eligible(d),current=pair(d)
  if(d.hold)return
  const preset=[...new Set([...current.filter(i=>ids.includes(i)),...ids])]
  const selector=(name,title,index)=>'<label>'+title+'<select required name="'+name+'">'+
    ids.map(i=>opt(i,d.cards[i].x.n,preset[index])).join('')+'</select></label>'
  show('Superset','<form id="pairForm">'+(ids.length>1?
   '<p>Keep two exercises together at the top. Log each set separately or tap Log both when you’ve done both sets. Keep the planned rest before repeating each exercise.</p>'+
   '<div class="pairFields">'+selector('first','Exercise A',0)+selector('second','Exercise B',1)+'</div>'+
   '<p class="measureError" role="alert"></p><button class="primary wide" type="submit">Pair exercises</button>':
   '<p>You need two exercises with sets left. Holds and retests are logged separately.</p>')+
   (current.length?'<button type="button" class="btn wide" id="unpair">Unpair exercises</button>':'')+'</form>')
  const form=$('#pairForm')
  function apply(ids){
   if(live!==d||!sessionStore.current(state,d)||!sessionStore.sameDraft(d))return sessionStore.keepConflict(d)
   if(d.openedDay!==localDate()){$('#dialog').close();return reviewWorkoutDate(d)}
   if(ids.length){
    if(ids[0]===ids[1]||!ids.every(i=>eligible(d).includes(i))){
     form.querySelector('[role=alert]').textContent='Choose two different exercises with sets left.'
     return
    }
    d.pair=ids
   }else delete d.pair
   $('#dialog').close()
   drawTrack();saveLive()
   $('#workContent').scrollTop=0
   $('#track [data-do=pair]')?.focus({preventScroll:true})
  }
  if(current.length)$('#unpair').onclick=()=>apply([])
  form.onsubmit=e=>{
   e.preventDefault()
   if(ids.length>1)apply([+form.elements.first.value,+form.elements.second.value])
  }
 }
 function field(c,r,key,label){
  const count=key==='reps',needed=count||!implementLoad(c.x)
  return '<label><span>'+label+'</span><input type="number" inputmode="'+(count?'numeric':'decimal')+'" min="0" max="'+
   (count?(c.timed?86400:999):c.depth?60:300)+'" step="'+(count?'1':'any')+'" data-field="'+key+'" value="'+esc(r[key])+'"'+
   (needed?' required':' placeholder="kg"')+'></label>'
 }
 function effort(r){
  return '<label class="reserve"><span>RIR</span><select data-field="rir" aria-label="Reps in reserve, optional">'+
   '<option value="" aria-label="Unsure">–</option>'+['0','1','2','3','4','5+'].map(v=>opt(v,v,r.rir)).join('')+'</select></label>'
 }
 function latest(c){
  const j=c.rows.findLastIndex(r=>r.done)
  if(j<0)return ''
  const r=c.rows[j],label=measuredUnit(c.unit,r.setup)
  const result=(c.timed?r.reps+' s':repText(r.reps))+' · '+r.value+' '+(label==='kg'?'kg':label==='Target cm'?'cm target':'cm deficit')
  const rir=specified(r.rir)?' · '+r.rir+' RIR':''
  return '<button type="button" data-do="measure:'+j+'" data-edit-set="'+j+'" class="quickEdit"><span>✓ Set '+number(c,j)+' · '+esc(result+rir)+'</span><strong>Edit</strong></button>'
 }
 function card(d,i,letter=''){
  const c=d.cards[i],{x,f,rows}=c,j=open(c),r=rows[j],done=rows.filter(z=>z.done).length
  const stop=stopped(d,c),closed=stop||!r,offset=c.splitDone||0
  const goalValue=c.timed?(x.repsBySet?trackerSetTarget(c,j)+' s':x.r):repText(rowGoal(c,j))
  const finish=trackerFinishRir(c,j)
  const reserve=finish?' · Final set · '+esc(finish)+' RIR':x.rir!=null&&x.rir!=='–'?' · '+esc(x.rir)+' RIR':''
  const target=c.b?esc(c.b.adaptiveSkill?c.b.target:'One clean test'):x.skillAttempts?esc(dose(x)):esc(goalValue)+reserve+' · '+esc(x.rest)+' min rest'
  const note=esc(f.deeper?wallGuide(state,c.next):trackerNote(c,j))
  const headline='<button type="button" class="quickTitle" data-do="jumpSet:'+i+':'+(j<0?rows.length-1:j)+'" aria-label="'+
   esc(x.n)+' · Open exercise details">'+(letter?'<span class="sideLetter">'+letter+'</span>':'')+'<strong>'+esc(x.n)+
   '</strong><span class="setCount">'+(done+offset)+' / '+(rows.length+offset)+'</span><span class="chevron" aria-hidden="true">›</span></button>'
  let body=''
  if(stop)body='<p class="'+(f.stop==='Planned'?'quickGoal':'twarn')+'">'+
   (f.pain?'Stopped for pain. Keep the report when you save.':relatedStop(d,c)?'Related work is paused. Review Recovery before continuing.':'Planned stop selected.')+'</p>'
  else if(r){
   const unit=measuredUnit(c.unit,r.setup)
   const amount=unit==='kg'?implementLoad(x)?'Weight kg':'Added kg':unit
   const goal='<p class="quickGoal">'+(c.b?'':'Goal · ')+target+'</p>'
   const cue=(note?'<p class="quickCue">'+note+'</p>':'')+(x.boxSetup?'<p class="quickCue">'+esc(x.boxSetup)+'</p>':'')+
    (x.adjustment||x.checkSetup?'<p class="effortNote">'+esc(x.adjustment?.reason||x.checkSetup)+'</p>':'')
   const busy=d.hold?.i===i&&d.hold.j===j
   const skill=x.adaptiveSkill&&typeof measureUI!=='undefined'
   const summary=skill&&(x.skillAttempts||['unilateral','transition'].includes(movementKind(x.n)))
   const fields=c.b?trackBtn('jumpSet:'+i+':'+j,'Open retest'):summary?
    measureUI.editButton(c,r,j)+(skillCheckIssue(x.n,r.setup,false)?'':trackBtn('done',x.skillAttempts?'Log attempts':'Log set '+number(c,j),false,'',!!d.hold)):
    c.timed?trackBtn('done',busy?'Timing…':'Start hold',false,'Start hold',!!d.hold):
    field(c,r,'reps','Reps')+field(c,r,'value',amount)+effort(r)+
    trackBtn('done','Log set '+number(c,j),false,'Log set '+number(c,j),!!d.hold)
   body=goal+cue+'<div class="quickFields'+(c.b||c.timed||summary?' single':'')+'" data-row="'+j+'">'+fields+'</div>'
  }
  const last=latest(c)
  const lastIndex=rows.findLastIndex(z=>z.done),recent=rows[lastIndex]
  const low=trackerLowRir(c,lastIndex,recent?.rir)
  const lab=labCardAction(c,true),advice=closed?'':workoutUI.guidance(d,i)
  return '<section class="quickCard'+(closed?' finished':'')+'" data-card="'+i+'"><div class="quickHead">'+headline+lab+'</div>'+body+
   (advice||(low&&!closed?'<p class="twarn">'+lowReserveLabel(recent.reps,trackerSetTarget(c,lastIndex))+'. Rest fully and ease back if needed.</p>':''))+
   (x.adaptiveSkill&&recent&&['lever','planche'].includes(movementKind(x.n))&&!recent.setup?.line?'<p class="quickCue">Edit the logged set to record your line at the end of the hold.</p>':'')+
   last+
   (x.minSets&&done===x.minSets&&!stop?'<div class="rangeFinish">'+trackBtn('jumpSet:'+i+':'+Math.max(0,j),'Review lower target')+'</div>':'')+'</section>'
 }

 function summary(d){
  const [a,b]=pair(d),action=round(d)
  if(d.hold)return ''
  if(action){
   const [{i,j}]=action,n=number(d.cards[i],j)
   const label='Log both · Set '+n+' · '+d.cards[a].x.n+' and '+d.cards[b].x.n
   return '<button type="button" class="primary logBoth" data-do="logBoth" data-round="'+key(action)+'" aria-label="'+esc(label)+'">Log both · Set '+n+'</button>'
  }
  if([a,b].some(i=>stopped(d,d.cards[i])))return '<p>Superset paused. Check each exercise below.</p>'
  const next=[a,b].map(i=>open(d.cards[i]))
  if(next.every(j=>j<0))return '<p>Superset complete</p>'
  if(next.some(j=>j<0))return '<p>Finish the remaining sets individually.</p>'
  const n=number(d.cards[a],next[0]),m=number(d.cards[b],next[1])
  return '<p>Log '+(n<m?'A':'B')+' · Set '+Math.min(n,m)+' to finish this round.</p>'
 }
 function list(d){
  const ids=pair(d),canPair=ids.length||eligible(d).length>1
  const heading='<div class="quickHeading"><b>'+(ids.length?'Superset':'Week '+d.w+' · Day '+(d.i+1))+'</b>'+
   (canPair?trackBtn('pair',ids.length?'Edit pair':'+ Superset',false,'',!!d.hold):'')+'</div>'
  const group=ids.length?'<div class="superset">'+heading+ids.map((i,k)=>card(d,i,k?'B':'A')).join('')+
   '<div class="pairSummary">'+summary(d)+'</div></div>':heading
  return '<div class="quickList">'+group+d.cards.map((_,i)=>ids.includes(i)?'':card(d,i)).join('')+'</div>'+
   '<p class="quickHint">Tap an exercise name for setup, technique and set details. RIR means clean reps left in reserve. Leave it blank if unsure.</p>'
 }
 const key=sets=>sets.map(({i,j})=>i+'.'+j).join('-')
 function undoable(d){
  const items=d.lastRound?.sets,last=d.lastSet
  return Array.isArray(items)&&items.length===2&&items[0]?.i!==items[1]?.i&&items[1]?.i===last?.i&&items[1]?.j===last?.j&&
   items.every(v=>Number.isInteger(v?.i)&&Number.isInteger(v?.j)&&d.cards[v.i]?.rows[v.j]?.done)
 }
 function undo(d){
  if(!undoable(d)||d.hold)return
  const {sets,priorRest,priorLast}=d.lastRound
  for(const {i,j} of sets)unlogSet(d,i,j)
  d.rest=d.cards.some(c=>c.f.pain)?null:priorRest||null
  d.lastSet=priorLast||null
  d.focus=sets[0]
  delete d.lastRound
  drawTrack();saveLive()
 }
 function log(d,btn){
  const items=round(d)
  if(!d.quick||!items||key(items)!==btn.dataset.round)return
  // Validate both without changing either row. A warning about equipment
  // requires a single-set confirmation and must never be accepted in bulk.
  for(const {i,j} of items){
   if(!canLogRow(d,i,j,true))return
  }
  const stamp=Date.now(),priorRest=d.rest,priorLast=d.lastSet
  for(const {i,j} of items){
   logSet(d,i,j,stamp)
   workoutUI.advance(d,i,j)
  }
  d.lastRound={sets:items,priorRest,priorLast}
  d.pairedWork=true
  drawTrack();saveLive()
 }
 return {start,modes,list,pair,choose,log,undo,undoable,round}
})()
