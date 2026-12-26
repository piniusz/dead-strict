(()=>{
const endpoint='/api/storage', label=$('#cloudLabel')
let meta=read('cloud',{}),storageFull=false,busy=false,stale=false,conflict=false,timer,installPrompt
const normalizeDoc=doc=>({v:doc.v??1,active:normalizeState(doc.active),saved:normalizeSaved(doc.saved)})
const localDoc=()=>normalizeDoc({active:read('active',null),saved:read('saved',[])})
const describe=d=>!d?.active?'No active plan · '+(d?.saved?.length||0)+' saved':esc(windowLabel(d.active.c))+' · Week '+d.active.week+' · '+Object.keys(d.active.logs||{}).length+' exercise logs · '+d.saved.length+' saved'
const windowLabel=c=>[goals.push[c.push]?.[0],goals.pull[c.pull]?.[0]].filter(Boolean).join(' + ')
const date=t=>localStamp(t)
function status(title,kind=''){
 label.textContent=title;$('#cloud').dataset.sync=kind
}
function remember(m,required=false){
 const old=meta
 meta=m
 storageFull=!write('cloud',m)
 if(!storageFull)return
 status('Storage full · Export JSON','alert')
 if(required){
  meta=old
  throw Error('Storage full. Download your JSON backup.')
 }
}
function paint(){
 if(stale)return status('Reload this tab','alert')
 if(storageFull)return status('Storage full · Export JSON','alert')
 if(conflict)return status('Review both copies','alert')
 if(meta.invalid)return status(meta.invalid,'alert')
 if(!meta.owner)return status('Set up cloud sync')
 if(!navigator.onLine)return status(meta.dirty?'Offline · Changes queued':'Offline · Device copy','alert')
 if(busy)return status('Syncing…')
 if(meta.dirty)return status('Changes queued','alert')
 status('Synced · v'+meta.revision,'ok')
}
async function request(query='',payload){
 const response=await fetch(endpoint+query,{method:payload?'PUT':'GET',cache:'no-store',redirect:'error',headers:{'X-Setform':'plans','Content-Type':'application/json'},body:payload?JSON.stringify(payload):undefined,signal:AbortSignal.timeout(16000)})
 const result=await response.json().catch(()=>({error:'Reopen Dead Strict online to sign in.'}))
 if(response.status===400&&payload&&!stale&&JSON.stringify(payload.doc)===JSON.stringify(localDoc())){
  meta={...meta,invalid:result.error||'Invalid plan. Local copy kept.'}
  remember(meta)
 }
 if(response.status===409)conflict=true
 if(!response.ok||result.error)throw Error(result.error||'Sync failed. Device copy kept.')
 if(meta.owner&&result.owner&&meta.owner!==result.owner)throw Error('Account changed. Switch back before syncing.')
 if(result.doc)result.doc=normalizeDoc(result.doc)
 return result
}
function exportDoc(doc){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify({format:'Setform 1',...doc},null,2)],{type:'application/json'}))
 a.href=url;a.download='setform-'+localDate()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function parseBackup(text){
 const invalid=()=>{throw Error('Invalid backup. Choose a complete Setform 1 JSON export.')}
 const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
 let doc
 try{doc=JSON.parse(text)}catch{invalid()}
 if(doc?.format!=='Setform 1'||doc.v!==1||!Array.isArray(doc.saved))invalid()
 // Only plain-text notes and saved-plan titles have escaped text sinks.
 const entries=new Set(doc.saved)
 function validate(value,depth=0){
  if(depth>80)invalid()
  for(const [key,item] of Object.entries(value)){
   if(['__proto__','constructor','prototype'].includes(key)||/<[a-z!/]/i.test(key))invalid()
   const free=key==='note'||key==='notes'||key==='title'&&entries.has(value)
   if(free&&item!=null&&typeof item!=='string')invalid()
   if(typeof item==='string'&&!free&&/<[a-z!/]/i.test(item))invalid()
   if(typeof item==='number'&&!Number.isFinite(item))invalid()
   if(item&&typeof item==='object')validate(item,depth+1)
  }
 }
 validate(doc)
 function check(a){
  if(!record(a)||!record(a.c)||!record(a.checks)||!Number.isInteger(a.week)||a.week<1||a.week>16||a.v!==1)invalid()
  const c=a.c
  if(![2,3,4].includes(c.days)||!Object.hasOwn(goals.push,c.push)||!Object.hasOwn(goals.pull,c.pull))invalid()
  if(a.logs!==undefined&&(!record(a.logs)||!Object.values(a.logs).every(x=>record(x)&&
   (['yes','no'].includes(x.complete)||typeof x.actual==='string'&&x.actual.trim()))))invalid()
  if(Object.values(a.logs||{}).some(r=>r.sets!==undefined&&(!Array.isArray(r.sets)||r.sets.length>100||r.sets.some(row=>!record(row)||row.setup!=null&&!record(row.setup)))))invalid()
  if(a.testAttempts!==undefined&&(!Array.isArray(a.testAttempts)||a.testAttempts.some(r=>!record(r)||!record(r.result))))invalid()
  if(a.endedVisits!==undefined&&(!Array.isArray(a.endedVisits)||a.endedVisits.some(r=>!record(r))))invalid()
  if(a.weighIns!==undefined&&(!record(a.weighIns)||!Object.entries(a.weighIns).every(([w,kg])=>
   /^(?:[1-9]|1[0-6])$/.test(w)&&Number.isFinite(kg)&&kg>=30&&kg<=250)))invalid()
  if(a.benchmarks!==undefined&&(!record(a.benchmarks)||!Object.entries(a.benchmarks).every(([id,b])=>
   /^(?:4|8|12|16)-\d+$/.test(id)&&record(b)&&b.week===parseInt(id)&&
   (b.skip===true||Number.isFinite(b.max)&&b.max>0))))invalid()
  for(const key of ['tests','reviews']){
   if(a[key]!==undefined&&(!record(a[key])||!Object.values(a[key]).every(row=>record(row)&&Object.values(row).every(record))))invalid()
  }
  try{sessionWeek(normalizeState(structuredClone(a)),a.week)}catch{invalid()}
 }
 check(doc.active)
 for(const entry of doc.saved){
  if(!record(entry)||typeof entry.title!=='string')invalid()
  check(entry.state)
 }
 return normalizeDoc(doc)
}
function documentCounts(d){
 const a=d?.active
 if(!a)return 'No active plan'
 const logs=Object.values(a.logs||{})
 const retests=Object.values(a.benchmarks||{}).filter(b=>b&&!b.skip).length+(a.testAttempts?.length||0)
 const tests=Object.values(a.tests||{}).reduce((n,batch)=>n+Object.values(batch).filter(r=>!r.skip).length,0)
 const pending=logs.filter(v=>!v.joints).length,sets=logs.reduce((n,a)=>n+(a.sets?.length||String(a.actual||'').trim().split(/[, ]+/).filter(Boolean).length),0)
 return logs.length+' records · '+sets+' sets · '+tests+' baseline or review tests · '+retests+' retest attempts · '+pending+' recovery checks pending · '+(d.saved?.length||0)+' saved plans'
}
function backupScope(){
 return '<p class="scopeNotice"><b>What follows you</b> · Active and saved plans, finished sets, test results, measurements, recovery, notes and explicitly attached Lab summaries. Backups and private sync include sensitive training data.</p>'+
  '<p class="detail">Only on this device · Unfinished workouts, baseline drafts, unsaved forms, Form Lab diary, timing samples, studies, reminders, display settings and the previous restore. Clips stay local. Keep a separate Lab export if needed.</p>'
}
function localRecovery(){
 const local=localDoc()
 show('Check a backup',backupScope()+'<section class="brief"><b>Current device</b><p>'+esc(documentCounts(local))+'</p>'+
   button('downloadDoc','Download device backup')+button('undoRestore','Undo last restore')+
   '<label>Check a JSON file<input type="file" id="backupFile" accept=".json,application/json"></label><p>Preview and validate on this device. Nothing uploads or changes until you confirm replacement.</p><div id="restorePreview" aria-live="polite"></div><p role="status" id="cloudMsg"></p></section>')
 $('#downloadDoc').disabled=!local.active
 $('#downloadDoc').onclick=()=>exportDoc(local)
 bindRestore(local,$('#cloudMsg'))
}
window.backupRecovery=localRecovery
window.deviceStatus=()=>({busy,conflict,stale,storageFull,meta:{...meta},counts:documentCounts(localDoc())})
function bindRestore(local,msg){
 const input=$('#backupFile'),preview=$('#restorePreview')
 let selection=0
 const undo=$('#undoRestore')
 undo.hidden=!read('pre-restore',null)
 undo.onclick=()=>{input.value='';return choose(null,true)}
 input.onchange=()=>choose(input.files[0],false)
 async function choose(file,previous){
  const current=++selection
  preview.innerHTML=''
  msg.textContent=''
  if(!file&&!previous)return
  try{
   if(file?.size>16*1024*1024)throw Error('Choose a JSON backup under 16 MB.')
   const incoming=previous?read('pre-restore',null):parseBackup(await file.text())
   if(!incoming?.active)throw Error('Previous copy unavailable.')
   if(selection!==current||!preview.isConnected)return
   const summary=d=>describe(d)+'<br>'+esc(documentCounts(d))+(d.saved.length?'<ul>'+d.saved.map(x=>'<li>'+esc(x.title)+'</li>').join('')+'</ul>':'')
   preview.innerHTML='<div class="testitem"><b>Backup validated · Current device</b><p>'+summary(local)+'</p><b>Incoming preview</b><p>'+summary(incoming)+'</p></div>'+
    '<p class="caution">This replaces the entire active plan, logs, tests and saved plans, including unsynced changes. Sync will be off. Your cloud copy stays unchanged. One previous device copy is kept locally for undo. A new restore replaces that copy.</p>'+
    button('restoreDoc','Replace device plans',true)
   $('#restoreDoc').onclick=()=>{
    if(selection!==current||!preview.isConnected||busy||stale||JSON.stringify(local)!==JSON.stringify(localDoc())){
     msg.textContent='Device changed or syncing. Reopen Private cloud before restoring.'
     return
    }
    if(read('live-workout',null)){msg.textContent='Finish or discard the current workout before restoring.';return}
    if(!confirm('Replace the active plan and all saved plans on this device with this backup and turn off sync?'))return
    clearTimeout(timer)
    try{
     replace(incoming,null,local)
     $('#dialog').close()
     toast('Backup restored on this device · Sync is off')
    }catch{msg.textContent='Restore failed. Check device storage and reopen Private cloud.'}
   }
  }catch(e){if(selection===current)msg.textContent=e.message}
 }
}
function replace(doc,head,backup){
 if(stale||!doc?.active)throw Error('Reload to continue.')
 const keys=['active','saved','cloud']
 if(backup)keys.unshift('pre-restore')
 const before=keys.map(k=>['setform2-'+k,localStorage.getItem('setform2-'+k)])
 const old=meta,prior={state,saved,draft,openDays,conflict}
 doc=normalizeDoc(doc)
 let retained=false
 if(typeof sessionStore!=='undefined'){
  const protectedPlan=sessionStore.protect(state,doc.active)
  retained=JSON.stringify(protectedPlan)!==JSON.stringify(doc.active)
  if(retained)doc.active=sessionStore.prepare(protectedPlan,doc.active)
 }
 try{
  // Save the previous plan before touching the current one. Quota failure aborts.
  if(backup){
   if(backup.active)localStorage.setItem('setform2-pre-restore',JSON.stringify(backup))
   else localStorage.removeItem('setform2-pre-restore')
   if(backup.active&&localStorage.getItem('setform2-pre-restore')!==JSON.stringify(backup))throw Error('Could not retain the current device copy.')
  }
  localStorage.setItem('setform2-active',JSON.stringify(doc.active))
  localStorage.setItem('setform2-saved',JSON.stringify(doc.saved))
  if(localStorage.getItem('setform2-active')!==JSON.stringify(doc.active)||localStorage.getItem('setform2-saved')!==JSON.stringify(doc.saved))throw Error('The saved documents did not match.')
  remember(head?{owner:head.owner,revision:head.revision,updated:head.updated,dirty:retained}:{},true)
  state=doc.active;saved=doc.saved;draft={...state.c};openDays=[0];conflict=false;controls();render();paint()
  if(retained)toast('Kept your local recovery restrictions and equipment limits. Review before syncing.')
 }catch(err){
  // Undo in reverse order so each intermediate pair also fits the quota.
  try{
   for(const [key,value] of before.reverse()){
    if(localStorage.getItem(key)===value)continue
    if(value===null)localStorage.removeItem(key)
    else localStorage.setItem(key,value)
   }
  }catch(undo){
   // DOMException.message may be read-only.
   Object.defineProperty(err,'message',{value:err.message+' · Undo failed: '+undo.message,configurable:true})
  }
  meta=old
  if(state!==prior.state){
   ;({state,saved,draft,openDays,conflict}=prior)
   try{controls();render();paint()}catch{}
  }
  throw err
 }
}
function canRefresh(){
 return !read('live-workout',null)&&!$('#track').open&&!$('#dialog').open&&!$('#review')&&!$('#assessment')&&JSON.stringify(draft)===JSON.stringify(state.c)&&!document.activeElement?.matches('input,textarea,select')
}
async function sync(){
 if(stale||busy||conflict||meta.invalid||!meta.owner||!navigator.onLine)return paint()
 if(storageFull&&!meta.dirty){remember(meta);return paint()}
 busy=true;paint()
 let failed=false
 try{
  if(meta.dirty){
   const doc=localDoc(),base=meta.revision
   if(!doc.active)return
   let head
   try{head=await request('',{account:meta.owner,base,doc})}
   catch(err){
    if(!conflict||stale)throw err
    const latest=await request()
    if(stale||JSON.stringify(latest.doc)!==JSON.stringify(localDoc()))throw err
    conflict=false
    head=latest
   }
   if(!stale)remember({...meta,revision:head.revision,updated:head.updated,dirty:JSON.stringify(head.doc??doc)!==JSON.stringify(localDoc())})
  }else{
   const head=await request('?head')
   if(head.revision!==meta.revision){
    if(meta.dirty){conflict=true;return}
    if(!canRefresh()){failed=true;status('Cloud update ready','alert');return}
    const latest=await request()
    if(meta.dirty){conflict=true;return}
    if(!canRefresh()){failed=true;status('Cloud update ready','alert');return}
    replace(latest.doc,latest);toast('Updated from your private cloud')
   }
  }
 }catch(e){failed=true;if(storageFull||meta.invalid)return paint();status(conflict?'Review both copies':'Sync paused · Retry','alert')}
 finally{busy=false;if(!failed){paint();if(meta.dirty&&!conflict&&!stale&&navigator.onLine)schedule()}}
}
function schedule(){clearTimeout(timer);timer=setTimeout(sync,750)}
window.planChanged=()=>{
 if(!meta.owner||stale)return
 meta={...meta,dirty:true,invalid:undefined}
 schedule();remember(meta);paint()
}
window.blockOldTab=()=>{if(stale)toast('Another tab changed the plan. Reload before editing.');return stale}
window.addEventListener('storage',e=>{
 if(['setform2-active','setform2-saved','setform2-cloud',null].includes(e.key)){
  stale=true;paint();toast('Another tab changed this plan. Reload to continue.')
 }
})
const button=(id,title,main=false)=>'<button class="wide '+(main?'primary':'btn')+'" id="'+id+'">'+title+'</button>'
function combine(first,second){
 if(!first?.active&&second?.active)return combine(second,first)
 const all=[...(first?.saved||[]),...(second?.saved||[])]
 if(second?.active&&JSON.stringify(first.active)!==JSON.stringify(second.active))all.unshift({title:'Other copy · '+date(Date.now()),state:second.active})
 const copies=new Map()
 for(const entry of all){
  const key=JSON.stringify(entry.state),prior=copies.get(key)
  if(!prior){copies.set(key,{...entry});continue}
  const titles=[prior.title,entry.title].filter(Boolean).flatMap(title=>title.split(' / '))
  prior.title=[...new Set(titles)].join(' / ')
 }
 return {active:first?.active,saved:[...copies.values()]}
}
async function openCloud(){
 if(stale){location.reload();return}
 if(busy){toast('Sync in progress. Try again in a moment.');return}
 clearTimeout(timer)
 const local=localDoc()
 show('Private cloud',backupScope()+'<div class="testitem"><div class="eyebrow">This device</div><p>'+describe(local)+'</p>'+button('downloadDoc','Download JSON backup')+'<details class="path"><summary>Restore from JSON backup</summary>'+button('undoRestore','Undo last restore on this device')+'<label>Choose a Dead Strict backup<input type="file" id="backupFile" accept=".json,application/json"></label><div id="restorePreview" aria-live="polite"></div></details></div><div id="remoteInfo"><p>Checking your account…</p></div><p role="status" id="cloudMsg"></p>')
 $('#downloadDoc').onclick=()=>exportDoc(local)
 const panel=$('#remoteInfo'),msg=$('#cloudMsg')
 bindRestore(local,msg)
 function fail(e){msg.textContent=e.name==='TypeError'?'Connection unavailable. Reopen online and sign in.':e.message}
 try{
  const remote=await request()
  if(!panel.isConnected)return
  const other=remote.doc,first=!meta.owner,same=JSON.stringify(local)===JSON.stringify(other),different=other&&local.active&&!same
  const mismatch=(different||!local.active&&local.saved.length&&other)&&(first||meta.revision!==remote.revision&&meta.dirty)
  const info=other?describe(other)+'<br>Version '+remote.revision+' · '+date(remote.updated):'No backup yet'
  panel.innerHTML='<div class="testitem"><div class="eyebrow">Private cloud</div><p>'+info+'</p></div>'+
   (other?'<p>'+esc(documentCounts(other))+'</p>':'')+
   (first?'<p>Enable automatic sync of your plan, tests, saved copies, measurements, training notes and recovery feedback to your private account. Unsubmitted forms stay here. Use only a personal device. Offline records remain accessible on this device.</p>':'<p>Changes sync automatically while open. Your latest 20 cloud versions are available for recovery.</p>')+
   (mismatch?'<p class="caution">Choose the active plan. The other plan goes to Saved plans. Both sets of saved copies are kept.</p>'+button('keepLocal','Keep both · Use this device',true)+button('keepCloud','Keep both · Use cloud'):
   !other?(local.active?button('uploadDoc','Enable sync and back up this device',true):'<p>Generate a plan here first, or back up your existing plan from your phone.</p>'):
   first||!local.active||!meta.dirty&&meta.revision!==remote.revision||same&&meta.dirty?button('pullDoc',first?'Use cloud plan and enable sync':'Load cloud copy',true):
   meta.dirty?button('uploadDoc','Sync device changes',true):'<p>Up to date</p>')+
   (other?'<details class="path"><summary>Version history</summary><div id="versions"></div></details>':'')+
   (meta.owner?button('pauseCloud','Turn off sync on this device'):'')+
   '<p>Download a JSON copy for an independent backup.</p>'
  function action(id,fn){
   const el=$('#'+id);if(!el)return
   el.onclick=async()=>{
    if(busy||stale||JSON.stringify(local)!==JSON.stringify(localDoc())){msg.textContent='Plan changed. Reopen Private cloud.';return}
    if(read('live-workout',null)){msg.textContent='Finish the draft before changing cloud plans or account settings.';return}
    busy=true;paint();msg.textContent='Saving…'
    try{await fn();if(panel.isConnected)$('#dialog').close();toast('Storage updated')}
    catch(e){fail(e)}finally{busy=false;paint()}
   }
  }
  async function send(doc){
   doc=normalizeDoc(doc)
   if(typeof sessionStore!=='undefined'){
    const merged=sessionStore.protect(other?.active,sessionStore.protect(state,doc.active))
    if(JSON.stringify(merged)!==JSON.stringify(doc.active))doc.active=sessionStore.prepare(merged,doc.active)
   }
   const head=await request('',{base:remote.revision,account:remote.owner,doc})
   if(JSON.stringify(local)!==JSON.stringify(localDoc())){conflict=true;throw Error('Device changed. Review copies again.')}
   replace(doc,head)
  }
  action('uploadDoc',()=>send(local))
  action('keepLocal',()=>send(combine(local,other)))
  action('keepCloud',()=>send(combine(other,local)))
  action('pullDoc',async()=>{const latest=await request();if(JSON.stringify(local)!==JSON.stringify(localDoc()))throw Error('Device changed. Reopen Private cloud.');replace(latest.doc,latest)})
  action('pauseCloud',()=>{remember({},true);conflict=false})
  if(other){
   const {versions}=await request('?history')
   if(!panel.isConnected)return
   $('#versions').innerHTML=versions.map(v=>button('rev'+v.revision,'v'+v.revision+' · '+date(v.updated))).join('')
   for(const v of versions)action('rev'+v.revision,async()=>{
    const old=await request('?revision='+v.revision)
    if(!confirm('Restore v'+v.revision+' as active? The current plan will be kept in Saved plans.')){msg.textContent='';return}
    await send(combine(combine(old.doc,other),local))
   })
  }
 }catch(e){panel.innerHTML=button('retryCloud','Retry');$('#retryCloud').onclick=openCloud;fail(e)}
}
$('#cloud').onclick=openCloud
window.addEventListener('online',sync);window.addEventListener('offline',paint)
document.addEventListener('visibilitychange',()=>{if(!document.hidden||meta.dirty)sync()})
setInterval(()=>{if(!document.hidden&&!$('#dialog').open)sync()},30000)
const installButton=$('#install')
let installed=window.matchMedia?.('(display-mode: standalone)').matches||navigator.standalone
function installState(){
 installButton.hidden=!!installed
 installButton.textContent=installPrompt?'Install Dead Strict':'Install help'
}
installState()
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;installState()})
window.addEventListener('appinstalled',()=>{installed=true;installPrompt=null;installState()})
installButton.onclick=async()=>{
 if(installPrompt){
  const prompt=installPrompt
  installPrompt=null
  installState()
  try{await prompt.prompt();return}catch{}
 }
 show('Install Dead Strict','<p>Open this page in a regular Chrome tab on Android. Tap ⋮ → Add to Home screen → Install. A shortcut opens in Chrome.</p><p>If Install is unavailable, close all Dead Strict tabs and reopen the site while online. Keep your site data.</p><div class="testitem"><div class="eyebrow">Install checks</div><p id="installChecks" role="status">Checking app files…</p></div>')
 const status=$('#installChecks')
 async function check(name,run){
  try{if(await run())return name+' ✓'}catch{}
  return name+' unavailable'
 }
 const checks=await Promise.all([
  check('Manifest',async()=>{
   const r=await fetch('/manifest.webmanifest',{credentials:'include',signal:AbortSignal.timeout(6000)})
   return r.ok&&(await r.json()).short_name==='Dead Strict'
  }),
  ...[192,512].map(size=>check(size+'px icon',async()=>{
   const img=new Image()
   img.src='/icon'+size+'.png'
   await img.decode()
   return img.naturalWidth===size&&img.naturalHeight===size
  })),
  check('Offline mode',async()=>!!(await navigator.serviceWorker?.getRegistration())?.active)
 ])
 status.textContent=checks.join(' · ')+(installPrompt?' · Ready to install. Close this panel and tap Install Dead Strict.':' · Browser install prompt unavailable.')
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>toast('Offline setup unavailable in this browser'))
paint();if(meta.owner)sync()
})()
