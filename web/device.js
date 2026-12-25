// Device checks and exports never call the account or the workout provider.
globalThis.deviceTools=(()=>{
 const pref='quiet-check'
 const nowKey=()=>JSON.stringify([read('cloud',{}).owner||'device',state.planId||'legacy',state.cycleId||''])
 const button=(key,label)=>'<button type="button" class="btn" data-tool="'+key+'">'+label+'</button>'
 function screen(page,active){
  if(page==='more'){
   const host=$('#deviceTools')
   host.innerHTML='<h2>Your device</h2><div class="toolGrid">'+button('status','Gym readiness')+button('backup','Check a backup')+
    (active?button('summary','Share with a coach')+button('quiet','Check-in reminder'):'')+button('study','Training studies')+'</div>'
   host.onclick=e=>{
    const action=e.target.closest('button')?.dataset.tool
    if(action==='status')ready()
    if(action==='backup')window.backupRecovery()
    if(action==='summary')summary()
    if(action==='quiet')settings()
    if(action==='study')globalThis.studies?.home()
   }
  }
  if(page==='progress')globalThis.studies?.link()
  if(active)void remind()
 }
 function readiness(){
  return new Promise(resolve=>{
   const worker=navigator.serviceWorker?.controller
   if(!worker||!globalThis.MessageChannel)return resolve(null)
   const channel=new MessageChannel()
   const finish=v=>{clearTimeout(timer);channel.port1.close();resolve(v)}
   const timer=setTimeout(()=>finish(null),2500)
   channel.port1.onmessage=e=>finish(e.data)
   try{worker.postMessage({type:'readiness'},[channel.port2])}catch{finish(null)}
  })
 }
 async function ready(){
  const local=window.deviceStatus(),s=read('active',null),d=read(liveKey,null)
  const conflicts=sessionStore.conflicts().length,baseline=read('baseline-v2',null)
  const checks=Object.keys(morningGroups(s||{},localDate())).length
  const queue=local.conflict?'Resolve account conflict':local.stale?'Reopen this tab after saving a copy':local.storageFull?'Device full · back up now':
   local.meta.dirty?'Changes pending':local.busy?'Saving now':local.meta.owner?'No local changes queued':'Off · device only'
  show('Gym readiness','<p>Local check only. No account request or upload.</p>'+
   '<section id="shellStatus" class="brief" role="status">Checking offline files…</section>'+
   '<h3>Last device save</h3><p>'+(s?.savedAt?esc(localStamp(s.savedAt))+' · Revision '+Number(s.revision):'No dated save yet')+'</p>'+
   '<p>'+esc(local.counts)+'</p><p><b>Private sync</b> · '+queue+'</p>'+
   '<p><b>To finish</b> · '+(d?'Workout in progress':'No workout draft')+' · '+conflicts+' conflicting copies · '+
   (baseline?.fields?.length?'Unfinished baseline · ':'')+Object.keys(s?.imported||{}).length+' unreviewed imports · '+checks+' dates awaiting a check-in</p>'+
   '<p>Finish or save your drafts before changing devices. Leave storage intact. If files are missing, reconnect, sign in, close all Dead Strict tabs, reopen and check again.</p>'+
   '<div class="toolGrid">'+button('backup','Backup & recovery')+(conflicts?button('repair','Review drafts'):'')+button('again','Check again')+'</div>')
  const host=$('#shellStatus')
  $('#modal [data-tool=backup]').onclick=window.backupRecovery
  $('#modal [data-tool=again]').onclick=ready
  if(conflicts)$('#modal [data-tool=repair]').onclick=()=>sessionStore.resolve()
  const file=await readiness()
  if(!host.isConnected)return
  host.textContent=!file?'Offline access unverified. Open online in a supported browser and check again.':
   (file.locked?'Sign in again before training offline':file.complete?'Offline files ready':'Some offline files are missing')+
   ' · '+file.version+' · '+file.count+' of '+file.total+' files'
 }
 const validDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)
 const num=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0||typeof v==='string'&&/^\d+(?:\.\d+)?$/.test(v)
 function publicRows(s){
  const rows=[]
  for(const a of Object.values(s.logs||{})){
   const n=a.snapshot?.n,date=a.workoutDate||a.date
   if(!validDate(date)||typeof n!=='string'||!n.length)continue
   const timed=String(a.snapshot.r||'').endsWith('s')
   const sets=Array.isArray(a.sets)?a.sets:typeof a.actual==='string'&&a.actual.trim()?a.actual.trim().split(/[, ]+/).map(reps=>({reps,value:a.modelValue??a.actualLoad,unit:a.snapshot.model?.kind==='depth'?'cm':'kg'})):[]
   const values=sets.flatMap(r=>{
    if(!num(r?.reps)||+r.reps===0)return []
    const unit=['kg','Target cm','Deficit cm','cm'].includes(r.unit)?r.unit:''
    const distance=unit==='Deficit cm'?'cm deficit':unit==='Target cm'?'cm target':'cm'
    const load=!num(r.value)||!unit?'':unit==='kg'?' +'+Number(r.value)+' kg':' · '+Number(r.value)+' '+distance
    return [{work:Number(r.reps)+(timed?' s':' reps')+load,rir:r.rir==='5+'?'5+':num(r.rir)?Number(r.rir):null}]
   })
   if(values.length)rows.push({date,n:n.replace(/[\u0000-\u001f]/g,' ').slice(0,100),values})
  }
  return rows.sort((a,b)=>a.date.localeCompare(b.date))
 }
 function report(rows,names,from,to,effort){
  return rows.filter(r=>names.includes(r.n)&&r.date>=from&&r.date<=to)
   .map(r=>r.date+' · '+r.n+'\n'+r.values.map((v,i)=>(i+1)+'. '+v.work+(effort&&v.rir!==null?' · RIR '+v.rir:'')).join('\n')).join('\n\n')
 }
 function summary(){
  const rows=publicRows(state),names=[...new Set(rows.map(a=>a.n))].sort()
  if(!rows.length)return show('Coach summary','<p>Log a dated working set to make a summary. Tests, symptoms and zero-set stops are never included.</p>')
  show('Coach summary','<form id="coachForm"><p>Choose the dates and lifts. Includes completed reps or seconds and recorded loads or depths. Leaves out symptoms, notes, setup, bodyweight, tests and video.</p>'+
    '<div class="measureGrid"><label>From<input type="date" name="from" required value="'+rows[0].date+'"></label><label>Through<input type="date" name="to" required value="'+rows.at(-1).date+'"></label></div>'+
    '<fieldset><legend>Lifts to include</legend>'+names.map((n,i)=>'<label class="field"><input type="checkbox" name="lift" value="'+i+'">'+esc(n)+'</label>').join('')+'</fieldset>'+
    '<label class="field"><input type="checkbox" name="effort">Include recorded reps in reserve</label>'+
    '<label>Exact text to share<textarea id="coachText" rows="8" readonly></textarea></label><p role="status" id="shareStatus"></p>'+
    '<div class="toolGrid">'+button('download','Download text')+(navigator.clipboard?.writeText?button('copy','Copy text'):'')+
    (navigator.share?button('share','Choose recipient'):'')+'</div></form>')
  const form=$('#coachForm'),area=$('#coachText'),msg=$('#shareStatus')
  function refresh(){
   const f=new FormData(form),range=f.get('from')&&f.get('to')&&f.get('from')<=f.get('to')
   const selected=f.getAll('lift').map(i=>names[i])
   area.value=range?report(rows,selected,f.get('from'),f.get('to'),f.has('effort')):''
   msg.textContent=!range?'Choose a valid date range.':!selected.length?'Select at least one lift.':!area.value?'No working sets in these dates.':'Review every line before sharing.'
   for(const b of form.querySelectorAll('button'))b.disabled=!area.value
  }
  form.oninput=form.onchange=refresh;refresh()
  form.onsubmit=e=>e.preventDefault()
  form.onclick=async e=>{
   const k=e.target.dataset.tool
   if(!k||!area.value)return
   try{
    if(k==='download')downloadLocal('dead-strict-summary.txt',area.value,'text/plain')
    if(k==='copy'){await navigator.clipboard.writeText(area.value);msg.textContent='Copied to clipboard.'}
    if(k==='share')await navigator.share({text:area.value})
   }catch(err){msg.textContent=err.name==='AbortError'?'Sharing cancelled.':'Could not share. Select the text or download a copy.'}
  }
 }
 function quiet(now,start,end){
  return start===end?false:start<end?now>=start&&now<end:now>=start||now<end
 }
 const tag='dead-strict-check'
 let sending=false
 async function dismiss(reg){
  try{for(const n of await reg?.getNotifications?.({tag})||[])n.close()}catch{}
 }
 async function remind(){
  if(sending||!navigator.serviceWorker?.getRegistration)return
  const settings=read(pref,null)
  if(!settings)return
  sending=true
  try{
   const reg=await navigator.serviceWorker.getRegistration()
   const current=()=>Object.keys(morningGroups(state,localDate())).sort()
   if(!settings.enabled||settings.binding!==nowKey()||!current().length)return await dismiss(reg)
   if(document.visibilityState!=='visible'||globalThis.Notification?.permission!=='granted'||!reg?.showNotification)return
   const time=localStamp(Date.now()).slice(-5),today=localDate()
   if(quiet(time,settings.start,settings.end)||time<settings.at||settings.sent===today)return
   const latest=read(pref,null)
   if(latest?.sent===today||!latest?.enabled||JSON.stringify(latest)!==JSON.stringify(settings))return
   await reg.showNotification('Dead Strict',{body:'Your check-in is ready.',tag,silent:true,renotify:false})
   if(!current().length||JSON.stringify(read(pref,null))!==JSON.stringify(settings))return await dismiss(reg)
   write(pref,{...settings,sent:today})
  }catch{}finally{sending=false}
 }
 function settings(){
  const prev=read(pref,{}),on=prev.binding===nowKey()&&prev.enabled
  const supported=!!(globalThis.Notification?.requestPermission&&navigator.serviceWorker?.getRegistration)
  show('Quiet check-in','<form id="quietForm"><p>A quiet notification when you open or return to this plan with a pending check-in. At most once per local day. No background scheduling or messages when the app is closed.</p>'+
   '<p>Preview · “Your check-in is ready.”</p><label class="field"><input type="checkbox" name="enabled" '+(on?'checked':'')+(!supported?' disabled':'')+'>Allow reminders on this device</label>'+
   '<label>Show after<input type="time" required name="at" value="'+esc(prev.at||'08:00')+'"></label>'+
   '<div class="measureGrid"><label>Quiet from<input type="time" required name="start" value="'+esc(prev.start||'21:00')+'"></label><label>Quiet until<input type="time" required name="end" value="'+esc(prev.end||'07:00')+'"></label></div>'+
   '<p id="quietMessage" role="status">'+(supported?'Choose different quiet start and end times.':'Notifications are unavailable here. Train still shows your check-ins.')+'</p>'+
   '<button class="primary wide">Save on this device</button></form>')
  const form=$('#quietForm'),msg=$('#quietMessage')
  form.onsubmit=async e=>{
   e.preventDefault()
   const f=new FormData(form),enabled=f.has('enabled')
   const data={enabled,binding:nowKey(),start:f.get('start'),end:f.get('end'),at:f.get('at'),sent:prev.sent}
   if(enabled){
    if(data.start===data.end)return msg.textContent='Choose two different quiet times.'
    try{
     if(await Notification.requestPermission()!=='granted')return msg.textContent='Permission was not granted. Change it in your browser settings to opt in.'
     const reg=await navigator.serviceWorker.getRegistration()
     if(!reg?.showNotification)return msg.textContent='Finish installing offline access and try again.'
    }catch{return msg.textContent='Notifications are unavailable. Check your browser settings.'}
   }
   if(!form.isConnected||data.binding!==nowKey()||!write(pref,data))return
   $('#dialog').close()
   toast(enabled?'Quiet reminders on':'Reminders off')
   void remind()
  }
 }
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void remind()})
 return {screen,ready,readiness,publicRows,report,quiet,remind,summary,settings}
})()
