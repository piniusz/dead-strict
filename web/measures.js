
// Render a single schema everywhere so the numbers in Track, an edited log
// and a retest remain directly comparable.
const measureUI=(()=>{
 const fields=(n,values={},omit=[])=>{
  const z=setupForRead(n,values)
  return '<div class="measureGrid">'+measurementFields(n).filter(([k])=>!omit.includes(k)).map(([k,label,type])=>{
   const v=z[k]??'',id=' data-setup="'+k+'"'
   let input
   if(type==='text')input='<textarea rows="1" class="expandField" maxlength="100"'+id+'>'+esc(v)+'</textarea>'
   else if(typeof type[0]==='string')input='<select'+id+'><option value="">Unknown</option>'+type.map(o=>opt(o,o,v)).join('')+'</select>'
   else input='<input type="number"'+id+' min="'+type[0]+'" max="'+type[1]+'" step="'+type[2]+'" inputmode="'+(type[2]===1?'numeric':'decimal')+'" value="'+esc(v)+'">'
   return '<label>'+esc(label)+(optionalSetup[k]?' (optional)':'')+input+'</label>'
  }).join('')+'</div>'
 }
 const readFields=box=>Object.fromEntries([...box.querySelectorAll('[data-setup]')].map(el=>[el.dataset.setup,el.value.trim()]))
 function initial(s,t,w,a){
  const n=t.name
  const ref=referenceSetup(s,t,{n,grip:a?.grip},w,a||{})
  if(/^(Weighted |Easy |Strict |Parallel bar |Two-arm )/.test(n))ref.assistance??='None'
  return ref
 }
 function brief(n,z={}){
  z=setupForRead(n,z)
  const labels={bw:'kg bodyweight',handHeight:'cm hand height',fullDepth:'cm at full ROM',boxDepth:'cm deficit',lean:'cm lean',left:'left',right:'right',attempts:'attempts',entries:'stable',exits:'exits',best:'s best'}
  return measurementFields(n).filter(([k])=>specified(z[k])&&!(k==='support'&&z.assistance==='None')).map(([k])=>z[k]+(labels[k]?' '+labels[k]:'')).join(' · ')
 }
 function supportField(s,t,value){
  if(!s.c.classic2||!t||!/^Assisted /.test(t.name)||!['unilateral','transition'].includes(movementKind(t.name)))return ''
  return '<label>Next lighter support you can safely use (optional)<textarea rows="1" class="expandField" data-next-support maxlength="100">'+esc(value??'')+'</textarea></label>'
 }
 function testFields(s,t,w,a,v={},importing=false){
  const values=v.setupValues||(!importing?initial(s,t,w,a):{})
  const omit=isWeightedPull({n:t.name})?['grip']:[]
  const both=movementKind(t.name)==='unilateral'
  const skill=(s.c.adaptive||s.c.classic2)&&['transition','balance','lever','planche','unilateral'].includes(movementKind(t.name))
  return '<details class="testMeasure"'+(both||skill?' open':'')+'><summary>Test setup'+(both?' · Enter both sides':v.setupVerified?' · Recorded':'')+'</summary>'+
   (skill?'<p>'+esc(skillCheckIssue(t.name)||'Check your line and support at the end of the hold.')+'</p>':'')+
   '<p class="detail">The displayed setup counts automatically. Record any differences.'+(both?' The lower count is used.':'')+'</p>'+
   fields(t.name,values,omit)+
   (importing?'':supportField(s,t,v.nextSupport??a?.nextSupport))+
   [[v.setupChanged,'setupChanged','Setup changed'],[v.form==='no','form','Form break'],[v.slow==='yes','slow','Slower rep']]
    .map(([flag,key,label])=>flag?'<label class="field"><input type="checkbox" data-flagged="'+key+'" checked>'+label+' during the test</label>':'').join('')+
   '<label class="field"><input type="checkbox" data-verified '+(v.setupVerified?'checked':'')+'>I checked these details (optional)</label></details>'
 }
 function readTest(el,t,a){
  const box=el.querySelector('.testMeasure')
  if(!box)return
  const z=readFields(box)
  const next=box.querySelector('[data-next-support]')
  if(next)a.nextSupport=next.value.trim().slice(0,100)
  if(a.grip)z.grip=a.grip
  if(t.name==='Weighted dip')a.dipSetup=z.dipSetup
  if(t.name==='Box HSPU')for(const k of ['feet','hands','boxDepth'])if(specified(z[k]))a[k]=z[k]
  for(const el of box.querySelectorAll('[data-flagged]:checked')){
   const key=el.dataset.flagged
   a[key]=key==='form'?'no':key==='slow'?'yes':true
  }
  a.setupValues=z
  a.setupVerified=box.querySelector('[data-verified]').checked&&!measuredIssue(t.name,z)
  if(specified(z.bw))a.bw=+z.bw
  const score=measureValue(t.name,z,a.max)
  if(score!==a.max){
   const input=el.querySelector('[name=max]')
   if(input)input.value=String(score)
   a.max=score
  }
  if(movementKind(t.name)==='transition'&&[z.lower,z.transition,z.press].some(v=>v!=='Clean')||z.line==='Broke')a.setupVerified=false
  updateHint(el,t,a)
 }
 function updateHint(el,t,a){
  const box=el.querySelector('.testMeasure')
  let p=box.querySelector('.metricHint')
  if(!p){p=document.createElement('p');p.className='metricHint detail';p.setAttribute('role','status');box.append(p)}
  p.textContent=testEvidenceIssue(t,a)||'Setup recorded.'
 }
 function issue(s,t,a){
  if(a.skip||a.keep)return ''
  const z=a.setupValues||{},kind=movementKind(t.name)
  const msg=measuredIssue(t.name,z,false)
  if(msg)return msg
  if((s.c.adaptive||s.c.classic2)&&['unilateral','transition','balance'].includes(kind)){
   const problem=skillCheckIssue(t.name,z)
   if(problem)return problem
   if(!(a.max>=adaptiveTestMin(s.c,t)&&a.max<=adaptiveTestMax(s.c,t)))return 'Check the clean result or skip this test if no attempt was successful.'
  }
  if(kind==='unilateral'&&(!specified(z.left)||!specified(z.right)||!specified(z.assistance)||!specified(z.direction)))return 'Record both sides, assistance and direction. Choose Skip if unknown.'
  if(kind==='box'&&boxDay(t)&&specified(z.boxDepth)&&+z.boxDepth!==parseFloat(t.setup))return 'Depth differs from the selected Box test. Change the baseline or skip this test.'
  if(t.name==='Weighted dip'&&a.dipSetup!==s.c.dipSetup)return 'Match the dip supports selected in Goal settings.'
  if(t.name==='Wall HSPU partials'&&a.depth!=null&&z.direction&&z.direction!==(a.depth>0?'Raised target':a.depth<0?'Deficit':'Floor'))return 'Check whether the head target is above, level with or below the hands.'
  if(z.direction==='Deficit'&&(+z.handHeight<Math.abs(a.depth||a.wallDeficit)||a.handHeight!=null&&+z.handHeight!==a.handHeight))return 'Check the hand supports and measured deficit.'
  if(t.name==='Weighted dip'&&specified(a.bw)&&!dipAllowed(s,s.week||1,a.kg,a.bw))return 'Check the measured bodyweight and combined dip load.'
  if(isWeightedPull({n:t.name})&&a.bw+a.kg>s.c.stationKg)return 'The recorded total exceeds the pulling station rating.'
  if(z.implement==='Bodyweight'&&a.kg>0)return 'Select the implement used for the added mass.'
  return ''
 }
 const effortOptions=v=>'<option value="">Unsure</option>'+['0','1','2','3','4','5+'].map(r=>opt(r,r,v)).join('')
 function editSet(c,r,i,j){
  const n=c.x.n
  const initial=r.setup||{},timed=c.timed,wall=c.depth
  const label=timed?'Clean seconds':'Clean reps'
  const skill=c.x.adaptiveSkill,kind=movementKind(n)
  const calculated=skill&&(kind==='unilateral'||kind==='balance'&&timed)
  const hint=c.b?.adaptiveSkill?c.b.target:c.x.skillAttempts?'Record the full round of '+c.x.skillAttempts+' attempts here. Include misses.':skill?skillCheckIssue(n)||'Record your line and assistance for this hold.':''
  const count=calculated?'<input type="hidden" name="count" value="'+esc(r.reps)+'">':
   '<label>'+label+'<input type="number" name="count" value="'+esc(r.reps)+'" min="0" max="'+(timed?86400:999)+'" required></label>'
  show(n+' · Set '+(rowIndex(c,j)+1),'<form id="setDetails">'+(hint?'<p>'+esc(hint)+'</p>':'')+'<div class="measureGrid">'+count+
   '<label>'+(wall?'Distance (cm)':implementLoad(c.x)?'Weight (kg)':'Added weight (kg)')+'<input type="number" inputmode="decimal" min="0" step=".01" name="mass" value="'+esc(r.value)+'" max="'+(wall?60:300)+'" required'+(wall&&c.b?' readonly':'')+'></label>'+
   '<label>Reps in reserve<select name="effort">'+effortOptions(r.rir??'')+'</select></label></div>'+
   '<p class="detail">Zero means no clean rep left. Unsure leaves this effort out of comparisons. End a hold as soon as the line breaks.</p>'+
   fields(n,initial)+(r.elapsed!=null?'<p>Elapsed time · '+esc(r.elapsed)+' s. Count only stable seconds.</p>':'')+
   (c.b?supportField(state,c.b.t,r.nextSupport??c.b.a.nextSupport):'')+
   '<label class="field"><input type="checkbox" name="reuse" checked>Use this setup for remaining unlogged sets'+(c.x.setupsBySet||c.x.valuesBySet?' with the same target':'')+'</label>'+
   '<label class="field"><input type="checkbox" name="verified" '+(c.f.confirmed?'checked':'')+'>I checked these details (optional)</label>'+
   '<p role="alert" class="measureError"></p><button class="primary wide">Apply set details</button>'+
   (live.quick&&r.done&&!live.hold?'<button type="button" class="btn wide" id="undoOne">Undo this set only</button>':'')+'</form>')
  const form=$('#setDetails')
  if(c.fixedTest)form.elements.mass.readOnly=true
  const undo=form.querySelector('#undoOne')
  if(undo)undo.onclick=()=>{
   if(live?.cards[i]!==c||!sessionStore.current(state,live)||!sessionStore.sameDraft(live))return sessionStore.keepConflict(live)
   if(live.openedDay!==localDate()){$('#dialog').close();return reviewWorkoutDate(live)}
   if(!r.done||live.hold)return
   unlogSet(live,i,j)
   live.focus={i,j}
   $('#dialog').close()
   drawTrack();saveLive()
   workoutUI.scrollToSet(live)
  }
  form.onsubmit=e=>{
   e.preventDefault()
   if(live?.cards[i]!==c||!sessionStore.current(state,live)||!sessionStore.sameDraft(live))return sessionStore.keepConflict(live)
   const z=readFields(form),els=form.elements
   const reps=measureValue(n,z,+els.count.value)
   let problem=measuredIssue(n,z,els.verified.checked)
   if(c.fixedTest&&(+els.mass.value!==c.val||c.x.reference?.boxDepth!=null&&+z.boxDepth!==+c.x.reference.boxDepth))problem='Repeat the measured box depth and vest load.'
   if(!problem&&skill)problem=skillCheckIssue(n,z,!!c.b)
   if(!problem&&c.b?.adaptiveSkill&&!(reps>=1&&reps<=adaptiveTestMax(state.c,c.b.t)))problem='Check the result or skip this test in Plan if no attempt was successful.'
   if(implementLoad(c.x)&&!(+els.mass.value>0))problem='Enter the weight in kg.'
   if(r.elapsed!=null&&reps>r.elapsed)problem='Clean time cannot exceed elapsed time'
   if(problem){form.querySelector('.measureError').textContent=problem;return}
   if(+els.mass.value!==r.value)r.loadEdited=true
   if(reps!==r.reps&&c.x.calibration)r.repEdited=true
   const next=form.querySelector('[data-next-support]')
   if(next)r.nextSupport=next.value.trim().slice(0,100)
   const setup=z.direction===initial.direction?trackerDepthSetup(c.x,els.mass.value,z):z
   Object.assign(r,{reps,value:+els.mass.value,rir:els.effort.value,setup})
   if(els.reuse.checked){
    const ref={...z}
    for(const k of ['left','right','attempts','entries','exits','best','lower','transition','press','line'])delete ref[k]
    for(const [k,other] of c.rows.entries()){
     if(other.done||other===r)continue
     if(c.x.valuesBySet&&trackerValue(c,k)!==trackerValue(c,j))continue
     if(c.x.setupsBySet&&skillSignature(n,prescribedSetup(c.x,rowIndex(c,k)))!==skillSignature(n,prescribedSetup(c.x,rowIndex(c,j))))continue
     other.setup={...ref}
    }
   }
   c.f.confirmed=els.verified.checked
   if(z.line==='Broke'||['lower','transition','press'].some(k=>['Break','Missed'].includes(z[k])))c.f.form=true
   if(r.done)setReserve(c,j,r.rir)
   else if(c.b)c.f.test=r.rir
   if(!saveLive())return
   $('#dialog').close()
   drawTrack()
   $('#track [data-card="'+i+'"] [data-edit-set="'+j+'"]')?.focus({preventScroll:true})
  }
 }
 function editButton(c,r,j){
  const label=brief(c.x.n,r.setup)
  const cue=c.x.adaptiveSkill&&(skillCheckIssue(c.x.n,r.setup,!!c.b)||(['planche','lever'].includes(movementKind(c.x.n))&&!r.setup?.line?'Record your line at the end of the hold.':''))
  return '<button type="button" class="editSet" data-do="measure:'+j+'" data-edit-set="'+j+'" aria-label="'+esc(c.x.n)+' · Edit set '+(rowIndex(c,j)+1)+' effort, support and range">'+
   (r.rir!==''&&r.rir!=null?'RIR '+esc(r.rir)+' · ':'')+esc(cue||label||'Effort, assistance & range')+' <span aria-hidden="true">›</span></button>'
 }
 function reviewCard(c){
  if(!c.rows.some(r=>r.done))return ''
  const issue=c.rows.filter(r=>r.done).map(r=>measuredIssue(c.x.n,r.setup)).find(Boolean)
  return issue?'<div class="measureStatus"><small>'+esc(issue)+' in Set details for a comparable record.</small></div>':''
 }
 function manualFields(a,x,importing){
  const known=a.sets?.length
  const varied=!importing&&!a.loggedAt&&(x.valuesBySet||x.setupsBySet)
  const values=known?a.sets[0].setup:importing||a.loggedAt?{}:x.reference||{}
  const standard=!x.model&&x.n!=='Box HSPU'&&x.modification!=='peak'
  return '<details class="testMeasure" id="manualMeasurements"'+(x.adaptiveSkill||varied?' open':'')+'><summary>Set measurements'+(known?' · '+known+' recorded':'')+'</summary>'+
   '<p>Record the work performed. Matching sets count automatically. Edit individual sets if anything differed.</p>'+
   (a.snapshot&&!a.snapshot.reference?'<label class="field"><input type="checkbox" name="reviewReference">I checked these original measurements against my training record.</label>':'')+
   (importing||a.importPending?'<p class="caution">Imported work needs explicit review of each load, setup and range. Missing measurements stay out of progression.</p>':'')+
   fields(x.n,values)+(standard?'<label class="field"><input type="checkbox" name="standardSet" '+(a.standardSet?'checked':'')+'>I used the recorded setup</label>':'')+
   '<label class="field"><input type="checkbox" id="separateMeasures" '+(known||varied?'checked':'')+'>Edit individual sets</label><div id="individualSets"'+(varied?' data-planned':'')+'></div></details>'
 }
 function manualRows(form,a,x){
  const host=form.querySelector('#individualSets'),toggle=form.querySelector('#separateMeasures')
  if(!host||!toggle)return
  const count=()=>form.querySelector('[name=actual]').value.trim().split(/[, ]+/).filter(Boolean).length
  const update=()=>{
   host.hidden=!toggle.checked
   for(let i=host.children.length;i<count()&&i<40;i++){
    const r=a.sets?.[i],depth=(a.snapshot?.model||x.model)?.kind==='depth'
    const planned=host.hasAttribute('data-planned')
    const value=(depth&&r?.unit==='kg'?'':r?.value)??(planned?x.valuesBySet?.[i]:null)??(depth?form.elements.modelValue?.value:form.elements.actualLoad?.value)??''
    const setup=r?.setup||(planned?prescribedSetup(x,i):readFields(form.querySelector('#manualMeasurements > .measureGrid')))
    const box=document.createElement('fieldset')
    box.innerHTML='<legend>'+esc(x.n)+' · Set '+(i+1)+'</legend><div class="measureGrid"><label>'+(depth?'Distance (cm)':'Load (kg)')+
     '<input type="number" data-individual="value" min="0" max="'+(depth?60:300)+'" step=".01" value="'+esc(value)+'"></label><label>RIR<select data-individual="effort">'+effortOptions(r?.rir??'')+'</select></label></div>'+
     fields(x.n,setup)
    host.append(box)
   }
   for(const [i,el] of [...host.children].entries())el.disabled=el.hidden=!toggle.checked||i>=count()
   for(const el of form.querySelectorAll('#manualMeasurements > .measureGrid [data-setup]'))el.disabled=toggle.checked
   form.querySelector('#manualMeasurements > .measureGrid').hidden=toggle.checked
  }
  toggle.addEventListener('change',update)
  form.querySelector('[name=actual]').addEventListener('input',update)
  update()
 }
 function manualCollect(data,form,a,x){
  const section=form.querySelector('#manualMeasurements')
  if(!section)return
  const single=readFields(section.querySelector('.measureGrid'))
  const depth=(a.snapshot?.model||x.model)?.kind==='depth'
  const unit=depth?((a.snapshot?.model||x.model).partial?'Target cm':'Deficit cm'):'kg'
  const list=form.querySelector('#individualSets')
  const rows=data.actual.trim().split(/[, ]+/).filter(Boolean).map((count,i)=>{
   const el=form.querySelector('#separateMeasures').checked&&list.children[i]
   const v=el?el.querySelector('[data-individual=value]').value:depth?data.modelValue:data.actualLoad
   const setup=el?readFields(el):single
   const z=depthSetup(unit,v,trackerDepthSetup(x,v,setup))
   const row={...a.sets?.[i],number:i+1,value:specified(v)?+v:'',unit:measuredUnit(unit,z),setup:z,reps:measureValue(x.n,z,+count),rir:el?el.querySelector('[data-individual=effort]').value:''}
   if(unit==='kg'&&specified(z.bw)&&specified(v))row.systemKg=+(+z.bw+Number(v)).toFixed(2)
   else delete row.systemKg
   return row
  })
  data.sets=rows
  if(rows.length){
   const first=rows[0],last=rows.at(-1)
   data.actual=rows.map(r=>r.reps).join(', ')
   if(depth)data.modelValue=String(first.value)
   else data.actualLoad=String(first.value)
   if(first.rir!=='')data.firstRir=first.rir
   if(last.rir!=='')data.lastRir=last.rir
   // Match the tracker. Weight or distance alone is evaluated per set.
   if(rows.some(r=>r.unit!==unit))data.setupChanged=true
  }
 }
 function setSummary(a){
  return !a?.sets?.length?'':'<details class="setSummary"><summary>Actual sets · '+a.sets.length+'</summary>'+
   a.sets.map(r=>'<p><b>'+esc(r.number)+'. '+esc(r.reps)+(String(a.snapshot?.r).endsWith('s')?' s':' reps')+'</b>'+
    (a.snapshot?.repsBySet&&r.number<=a.snapshot.s?' · Goal '+esc(targetAt(a.snapshot,r.number-1)):'')+
    (specified(r.rir)?' · '+esc(r.rir)+' RIR':'')+' · '+esc(r.value)+' '+esc(r.unit)+(r.systemKg?' · '+esc(r.systemKg)+' kg total':'')+
    (r.elapsed!=null?' · '+esc(r.elapsed)+' s elapsed':'')+'<br>'+esc(brief(a.snapshot?.n,r.setup))+'</p>').join('')+'</details>'
 }
 return {fields,readFields,initial,brief,testFields,readTest,issue,editSet,editButton,reviewCard,manualFields,manualRows,manualCollect,setSummary}
})()
