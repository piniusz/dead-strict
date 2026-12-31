function vestField(value,max,fixed=false){
 return '<label>Actual test vest (kg)<input name="vest" type="number" step=".25" min="0" max="'+max+'" '+(fixed?'readonly ':'')+'required value="'+esc(value)+'"></label>'
}
function boxField(s,t,w,a,v,eligible,liveReview=false){
 if(s.c.classic2){
  const vest=boxVest(s.c,t,a)
  return '<p>Repeat the same test vest and deficit. Keep the current test if that setup is unavailable.</p>'+vestField(vest,vest,true)
 }
 const {vest,cap,after,targetStage}=boxTrial(s,t,w,a||{max:0},eligible,liveReview)
 const hint='<p class="vestHint">'+(cap>vest?'Optional next test · +'+cap+' kg if secure for '+esc(phaseNames[targetStage])+'. Estimated clean capacity · '+after.toFixed(1)+' reps. Keep wall depth fixed.':'Repeat at the same load or lighter.')+'</p>'
 const field=hint+vestField(v.vest??vest,cap)
 if(!liveReview||cap<=vest)return field
 return '<div class="reviewVest" data-base="'+vest+'" data-cap="'+cap+'">'+field+'<p class="vestLock" hidden>Another setup change is selected. Keep this vest at '+vest+' kg or less, or undo the other change.</p></div>'
}
function boxMath(p){
 return 'A heavier trial must leave room for the lower end of the range and the target reserve. Estimated limit · '+Math.max(0,+p.estimate.toFixed(2))+' kg at '+p.rate+' kg per rep. '+(p.assist?'Increase foot support for the minimum reps.':'Use only confirmed loads for regular work.')
}
function boxStageLabel(t,p){
 const current='Current · '+(phaseNames[p.stage]||'Recovery')+' · '+p.min+'–'+p.max+' reps'
 if(!(p.targetStage<3))return current+'<br>Next block · Retest locked'
 const target=boxPolicy(boxDay(t),p.targetStage)
 return current+'<br>Next · '+phaseNames[p.targetStage]+' · '+target.low+'–'+target.high+' reps at '+target.rir+' RIR'
}
// Shared by the draft profile and both active equipment dialogs.
function classic2VestFields(c){
 const field=(k,title,min,fallback)=>'<label for="'+k+'">'+title+'<input id="'+k+'" name="'+k+'" type="number" min="'+min+'" max="40" step=".25" required value="'+esc(c[k]??fallback)+'"></label>'
 return '<div class="testfields">'+field('vestMin','Lightest wearable vest (kg)',0,0)+field('vestStep','Balanced step (kg)',.25,1)+'</div>'+
  '<p class="detail">Include the shell and the first balanced pair of weights. Enter 0 to start at one step. A 2 kg minimum and a 1 kg step allow bodyweight, 2 kg, 3 kg and up to your limit.</p>'+
  '<label class="field"><input type="checkbox" id="vestAdjust" name="vestAdjust" '+(c.vestAdjust!==false?'checked':'')+'>Allow vest changes between sets</label>'+
  field('vestChange','Smallest change while keeping the vest (kg)',.25,3)+
  '<p class="detail">When changes are allowed, you can also remove the whole vest. A fixed vest skips intermediate loads.</p>'
}
function boxDialog(){
 const c=state.c,w=activeStart(state)+3
 const field=(k,title,min,max)=>'<label>'+title+'<input type="number" name="'+k+'" min="'+min+'" max="'+max+'" step=".25" required value="'+(c[k]??defaults[k]??c.kgPerRep??2.5)+'"></label>'
 show('Box loads','<form id="boxForm"><p>Use a vest that stays secure upside down. The limit is a hard ceiling. Zero means bodyweight only. With a fixed vest, keep exactly the tested load or use bodyweight. Fixed mode replaces the adjustable limit.</p><label class="field"><input type="checkbox" name="fixedVest" '+(c.fixedVest?'checked':'')+'>Fixed vest · Only tested loads</label><div class="testfields">'+field('vestLimit','Vest limit (kg)',0,40)+(c.classic2?'':field('vestStep','Smallest step (kg)',.25,40))+field('volumeRate','Volume kg per rep',.5,5)+field('strengthRate','Strength kg per rep',.5,5)+'</div>'+(c.classic2?classic2VestFields(c):'')+'<div id="estimates"></div>'+(c.classic2?'<p>These starting estimates describe the added weight that costs about one clean rep. Classic 2.0 learns from matching sessions at each deficit. Check your first set when the vest load changes. Keep the test vest fixed for retests.</p>':'<p>These are starting estimates. Enabled models use the fitted rate or your override for retest decisions. Use 2.5 kg per rep if unsure. Only adjust from comparable results close together with identical bodyweight, depth and foot support. Different training blocks can reflect strength gains.</p><p>Heavier tests require two recovered sessions of at least three sets at the top of the range. Increase by one available step up to 2.5 kg, with wall depth unchanged. Record the actual test load before using it.</p>')+'<button class="primary wide">Save load settings</button></form>')
 const form=$('#boxForm'),values=()=>({...Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,+v])),fixedVest:form.elements.fixedVest.checked,...(c.classic2?{vestAdjust:form.elements.vestAdjust.checked}:{})})
 form.oninput=()=>{
 form.elements.vestLimit.readOnly=form.elements.fixedVest.checked
 if(c.classic2)return
 const s={...state,c:{...c,...values()}}
 $('#estimates').innerHTML=movements(s).filter(boxDay).map(t=>{
 const a=bench(s,w,t)
 if(!a||a.skip)return ''
 const p=boxTrial(s,t,w,a,true)
 return '<section class="testitem"><b>'+t.setup.split(' · ')[0]+' · '+boxStageLabel(t,p)+'</b><p>'+boxMath(p)+'</p><strong>'+(!vestAllowed(s,p.vest)?'Over limit · Retest lighter':p.increase?'Optional trial · +'+(p.vest+p.increase)+' kg':p.unlocked?'Stay at '+p.note:'Retest locked · '+p.note)+'</strong></section>'
 }).join('')
 }
 form.oninput()
 form.onsubmit=e=>{
  e.preventDefault()
  const changes=values()
  if(!persist({...state,c:{...c,...changes}}))return
  Object.assign(draft,changes);$('#dialog').close();render();toast('Box load settings saved')
 }
}

function syncRows(records,manifest,s){
 const rows=[],used=new Set()
 for(const rec of records){
 const [header,...lines]=rec.text.split(/\r?\n/)
 const day=header.match(/dayName: "([^"]+)"/)?.[1],week=+header.match(/week: (\d+)/)?.[1]
 const date=header.slice(0,10)
 if(!day||!/^\d{4}-\d\d-\d\d$/.test(date))continue
 const options=manifest.filter(x=>x.day===day&&(!week||x.week===week))
 for(const line of lines){
 const [title,work]=line.trim().split(/\s+\/\s+/)
 if(!work)continue
 const [tag,name]=title.includes(': ')?title.split(': '):['',title]
 const matches=options.filter(x=>(!tag||tag===x.label)&&(name===x.name||name===x.name+', Bodyweight'))
 if(matches.length!==1)continue
 const x=matches[0],id=x.id
 if(used.has(id)||s.logs?.[id]||s.benchmarks?.[id]||s.imported?.[id])continue
 if(s.c&&s.tests&&accessoryIndex.has(x.n)){
  const [w,i,j]=id.split('-').map(Number),current=plan(s,w)[i]?.list[j]
  if(current?.n!==x.n||!current.s)continue
 }
 const reps=[],loads=[],perSet=[]
 for(const set of work.split(/,\s*/)){
 const m=set.match(/^(\d+)x(\d+)\b/i)
 if(!m||+m[1]>30||+m[2]>600)continue
 const load=set.match(/(-?[\d.]+)(kg|lb)/)
 loads.push(load?Math.round(+load[1]*(load[2]==='lb'?.45359237:1)*4)/4:undefined)
 for(let i=0;i<+m[1];i++){reps.push(+m[2]);perSet.push({number:reps.length,reps:+m[2],unit:'kg',value:loads.at(-1)??'',rir:'',setup:{}})}
 }
 if(!reps.length||!reps.some(Boolean)||reps.length>30)continue
 const data={date,workoutDate:date,title:x.n+(x.test?' retest':'')+' · '+x.day,actual:x.time?'':reps.join(', '),notes:('Liftosaur · '+date+' · '+work).slice(0,180)}
 if(!x.test&&!x.time){
  data.sets=perSet
  const matched=x.valuesBySet?.length===perSet.length&&perSet.every((set,i)=>set.value===x.valuesBySet[i])
  if(!matched&&loads.some(v=>v!==loads[0]))data.setupChanged=true
 }
 if(Number.isFinite(loads[0])&&loads.every(kg=>kg===loads[0]))data.actualLoad=loads[0]
 else if(loads.some(Number.isFinite))data.actualLoad=accessoryIndex.has(x.n)?'':loads[0]??''
 if(x.test){
 if(!x.time)data.max=reps[0]
 if(Number.isFinite(loads[0])){
 if(x.n==='Box HSPU')data.vest=loads[0]
 else if(x.n.startsWith('Weighted'))data.kg=loads[0]
 }
 }
 rows.push({...x,data,work});used.add(id)
 }
 }
 return rows
}

let liftKey='',connectedPrograms=null
async function liftRequest(action,params={}){
 const response=await fetch('/api/liftosaur',{method:'POST',headers:{'Content-Type':'application/json','X-Setform':'sync'},body:JSON.stringify({action,key:liftKey,...params})})
 const result=await response.json().catch(()=>({error:'Sync is unavailable. Try again or use the text export.'}))
 if(!response.ok||result.error)throw Error(result.error||'Sync failed.')
 return result
}
function blockExport(s,start){
 return liftScript(s,[start,start+1,start+2,start+3],true)
}
function syncDialog(){
 const s=state,start=s.logs?activeStart(s):1,link=s.links?.[start],range='Weeks '+start+'–'+(start+3)
 const {script:raw,manifest,total}=blockExport(s,start)
 const script=datedExport(s,raw)
 const changes=changedPrescriptions(link?.source,raw)
 const linked=link&&connectedPrograms?.some(x=>x.id===link.id&&x.name===link.name)
 const message='<p role="status" id="syncStatus"></p>'
 const info='<div class="eyebrow">Active block · '+range+'</div><p>Forecast · r'+(s.revision||0)+' · '+localDate()+(link?' · Previous copy '+esc(link.generated||'date unknown')+' (r'+esc(link.revision??'?')+')':'')+'</p>'+changes+(needsLiftUpdate(s)?'<p class="caution">Targets changed. Review the export, then update the linked program manually.</p>':'')
 const btn=(id,title,primary=false)=>'<button type="button" class="wide '+(primary?'primary':'btn')+'" id="'+id+'">'+title+'</button>'
 const run=(id,fn)=>{
 const button=$('#'+id)
 if(!button)return
 button.onclick=async()=>{
 const status=$('#syncStatus'),buttons=[...$('#modal').querySelectorAll('button')]
 buttons.forEach(b=>b.disabled=true);status.textContent='Contacting Liftosaur…'
 try{await fn(status)}catch(e){status.textContent=e.message}
 finally{buttons.forEach(b=>b.disabled=false)}
 }
 }
 if(!connectedPrograms){
 show('Liftosaur sync',info+'<p>Connect with the API key saved on your private Dead Strict server. The key stays on the server. Connecting only checks your program list.</p><details class="path"><summary>Use a different key for this session</summary><label>Temporary Liftosaur API key<input id="liftKey" type="password" autocomplete="off" placeholder="lftsk_…" spellcheck="false"></label><p>Leave blank to use the saved key. Disconnect or reload to clear a temporary key.</p></details>'+message+btn('connectLift','Connect',true)+btn('manualLift','Use text export'))
 $('#manualLift').onclick=liftDialog
 run('connectLift',async()=>{
 const key=$('#liftKey').value.trim()
 const result=await liftRequest('connect',{key})
 liftKey=key;connectedPrograms=result.programs;syncDialog()
 })
 return
 }
 show('Liftosaur sync',info+'<p>'+(linked?esc(link.name):link?'The original program could not be matched in this account. You can create a separate copy.':'Connected · No program linked for this block.')+'</p><p>'+total+' exercise entries. Send the active block again after changes. Upcoming targets assume clean sessions and normal recovery. Check the live day card before training. Loads use added kg. Keep Bodyweight for Bar off.</p><details class="path"><summary>Preview program</summary><textarea readonly aria-label="Program text">'+esc(script)+'</textarea></details>'+message+
 (linked?'<label class="field"><input type="checkbox" id="confirmExternal">I reviewed the forecast and changed targets before replacing the linked copy.</label>':'')+
 (linked&&s.logs?btn('readLift','Preview workout history',true):'')+
 (total?(linked?btn('updateLift','Update linked program'):'')+btn('createLift',linked?'Create and link a separate copy':'Create program in Liftosaur',!linked):'<p>There are no active exercises to send.</p>')+
 '<div id="imports"></div>'+btn('disconnectLift','Disconnect'))
 $('#disconnectLift').onclick=()=>{liftKey='';connectedPrograms=null;syncDialog()}
 async function send(update,status){
 if(state!==s||window.blockOldTab?.())return status.textContent='Plan changed. Reopen this preview.'
 if(update&&!$('#confirmExternal').checked)return status.textContent='Review the new targets and confirm the replacement first.'
 if(update&&!confirm('Replace the four weeks in '+link.name+' with the previewed program?')||!update&&linked&&!confirm('Keep the original in Liftosaur and link future imports to a new copy?')){status.textContent='Cancelled';return}
 const name=update?link.name:'Dead Strict W'+start+'-'+(start+3)+' '+crypto.randomUUID().slice(0,8)
 const data=await liftRequest(update?'update':'create',{name,text:script,...(update?{expected:link.text,id:link.id}:{})})
 const updated={...s,links:{...s.links,[start]:{...data,manifest,source:raw,generated:localDate(),revision:s.revision||0}}}
 connectedPrograms?.push({id:data.id,name:data.name})
 if(state!==s)return
 if(!persist(updated)){
  status.textContent='Sent to Liftosaur. Local link could not be saved. Check storage before retrying.'
  const retry=document.createElement('button')
  retry.textContent='Retry saving the local link'
  retry.onclick=()=>{if(state===s&&persist(updated)){render();syncDialog()}}
  status.after(retry);return
 }
 render();syncDialog();$('#syncStatus').textContent='Program synced. Open it in Liftosaur.'
 }
 run('createLift',status=>send(false,status))
 run('updateLift',status=>send(true,status))
 let cursor=null,records=[]
 run('readLift',async status=>{
 const batch=await liftRequest('history',{name:link.name,cursor})
 records.push(...batch.records);cursor=batch.next
 if(!status.isConnected)return
 const rows=syncRows(records,link.manifest,s)
 status.textContent=rows.length+' new matches from '+records.length+' linked workouts. Existing logs are preserved. Only uniquely matched exercises and retests are imported. Verify hold times manually.'
 $('#readLift').textContent=cursor!=null?'Load older workouts':'Refresh history'
 if(cursor==null)records=[]
 $('#imports').innerHTML=rows.length?'<p>Check the actual sets and load. Confirm speed, form and next-morning recovery in each workout before progressing.</p>'+rows.map((r,i)=>'<label class="field"><input type="checkbox" checked value="'+i+'"><span>W'+r.w+' · '+esc(r.day)+' · '+esc(r.n)+(r.test?' · Retest':'')+'<br>'+esc(r.data.date+' · '+r.work)+'</span></label>').join('')+btn('acceptLift','Import selected for review',true):''
 if(rows.length)$('#acceptLift').onclick=()=>{
 const chosen=[...document.querySelectorAll('#imports input:checked')].map(e=>rows[+e.value])
 if(!chosen.length)return
 if(s!==state)return saveProblem('Your plan changed. Refresh these workouts before importing.')
 const imported={...s.imported}
 for(const x of chosen)imported[x.id]={...x.data,needsReview:true}
 if(!persist({...s,imported}))return
 openDays=[0,1,2,3];$('#dialog').close();render();toast('Imported for review · '+chosen.length)
 }
 })
}

function pendingSync(){
 const rows=Object.entries(state.imported||{})
 if(!rows.length)return ''
 return '<details class="path" open><summary>Imported drafts · '+rows.length+' awaiting review</summary>'+rows.map(([id,a])=>'<div class="syncbar"><button class="btn" data-pending="'+esc(id)+'">Review W'+parseInt(id)+(id.split('-').length===3?' · Day '+(Number(id.split('-')[1])+1):'')+' · '+esc((a.title||a.date||'').split(' · ')[0])+'</button><button class="btn" data-discard="'+esc(id)+'">Dismiss draft</button></div>').join('')+'</details>'
}

function needsLiftUpdate(s){
 const first=activeStart(s),link=s.links?.[first]
 return !!link&&(link.source||link.text)!==blockExport(s,first).script
}

function datedExport(s,raw){
 return raw?'// Dead Strict forecast - revision '+(s.revision||0)+' - generated '+localDate()+
  '. Check live prescriptions, recovery holds and equipment before training.\n'+raw:''
}
function changedPrescriptions(before,after){
 if(!before)return '<p>No earlier prescription copy on this device.</p>'
 const lines=s=>{
  const result=new Map()
  let week='',day='',note='',position=0
  for(const line of s.split('\n')){
   if(line.startsWith('# Week'))week=line
   else if(line.startsWith('## ')){day=line;position=0}
   else if(line.startsWith('// '))note=line.slice(3)
   else if(line.includes(' / ')){
    const label=week+' · '+day+' · '+line.split(' / ')[0]
    result.set(label.replaceAll('#','').trim(),(++position)+' · '+note+' · '+line.slice(line.indexOf(' / ')+3))
   }
  }
  return result
 }
 const old=lines(before),now=lines(after)
 const changed=[...new Set([...old.keys(),...now.keys()])].filter(k=>old.get(k)!==now.get(k))
 return changed.length?'<details class="brief" open><summary>'+changed.length+' changed prescriptions</summary>'+changed.map(k=>'<p><b>'+esc(k)+'</b><br>'+esc(old.get(k)||'Added')+' → '+esc(now.get(k)||'Removed')+'</p>').join('')+'</details>':'<p>Prescriptions match the linked copy.</p>'
}
