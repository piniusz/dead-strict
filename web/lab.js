import {diagnose,pressJoints,recommendation,predict,report,eligible,match,readDiary,saveDiary,wallMeasurement,labelAgreement} from './lab-study.js'
import {step,detect,assess,strictSet} from './lab-motion.js'
import {offerAttachment,filmMode,completedLabs,labEntries,studyDefaults} from './lab-attachment.js'

// The clip and diary stay local. Only an explicit tap saves workout metrics.
const root=document.querySelector('#formLab')
const q=selector=>root.querySelector(selector)
const icon=d=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>'
const videoIcon=icon('M3 5h12v14H3z M15 10l6-3v10l-6-3')
const fileIcon=icon('M3 6h7l2 2h9v12H3z M3 11h18')
const playIcon=icon('M6 4v16l13-8z')
const lock=icon('M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 14v3')
root.innerHTML=`
 <div id="labWorkout" hidden>
  <div><button type="button" class="btn" data-do="back">← Back to Track</button><small></small><button type="button" data-do="labPain">Stop for pain</button></div>
  <div id="labRest" hidden></div><div class="srOnly" id="labTimerStatus" role="status"></div>
 </div>
 <div class="labTitle"><h1>Form Lab</h1><span>Beta</span><button id="labClear" class="btn" hidden>Clear clip</button></div>
 <div id="labIntro">
  <div class="labBanner">
   <div><h2>Review your set</h2><p>Time each rep, spot slowdowns and check your last clean rep in slow motion.</p></div>
   <svg viewBox="0 0 244 140" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g stroke="#86c8a9" opacity=".27"><path d="M10 24H230M10 48H230M10 72H230M10 96H230M10 120H230M26 10V130M50 10V130M74 10V130M98 10V130M122 10V130M146 10V130M170 10V130M194 10V130M218 10V130"/></g>
    <g stroke="#80cba4" stroke-width="2"><path d="M16 44V20h24m160 0h24v24M16 96v24h24m160 0h24V96"/></g>
    <path d="M46 32H192" stroke="#e5f7e9" stroke-width="5"/>
    <g stroke="#99d7b4" stroke-width="6" opacity=".36"><path d="M72 32l1 39 22 32 7 31m64-102-1 39-22 32-7 31M95 103h48"/><circle cx="119" cy="85" r="10"/></g>
    <path d="M72 32 52 68l39-13 12 50 32 0 12-50 39 13-20-36" stroke="#154739" stroke-width="16"/>
    <path d="M72 32 52 68l39-13h56l39 13-20-36M91 55l12 50 32 0 12-50M103 105l-2 20m34-20 2 20M119 55v-9" stroke="#cafe88" stroke-width="4"/>
    <circle cx="119" cy="34" r="12" fill="#cafe88"/>
    <g fill="#eaffce" stroke="#154739" stroke-width="2"><circle cx="52" cy="68" r="5"/><circle cx="186" cy="68" r="5"/><circle cx="91" cy="55" r="5"/><circle cx="147" cy="55" r="5"/><circle cx="72" cy="32" r="5"/><circle cx="166" cy="32" r="5"/></g>
   </svg>
  </div>
 </div>
 <div id="labGrid">
  <div id="labViewer" hidden>
   <div id="labFilm">
    <video id="labVideo" playsinline muted preload="auto" disablepictureinpicture></video>
    <canvas id="labOverlay" aria-hidden="true"></canvas>
    <span id="labBadge" hidden></span>
   </div>
   <div id="labTransport">
    <input type="range" min="0" max="1" value="0" step="0.01" id="labSeek" aria-label="Video position">
    <div class="labBar">
     <button id="labPlay" aria-label="Play clip">${playIcon}</button>
     <output id="labClock">0.0 s</output>
     <button id="labSpeed">1×</button>
     <button id="labOverlayBtn" aria-pressed="true" hidden>Overlay</button>
    </div>
   </div>
   <div id="labReplayBar" hidden class="labBar"><button id="labPrev">Previous</button><button id="labCurrent">Replay</button><button id="labNext">Next</button></div>
   <div id="labBusy" hidden><div class="labBar"><span role="status" id="labStatus"></span><button id="labCancel">Cancel</button></div><progress id="labProgress" max="1" value="0"></progress></div>
  </div>
  <div id="labPanel">
   <div id="labSetup" class="card">
    <div id="labImport" hidden>
     <div id="labCards" role="group" aria-label="Workout exercise"></div>
     <div id="labSetupLine"></div>
    </div>
    <details id="labDetails" open>
     <summary>Trim clip &amp; edit details</summary>
     <label for="labMode">Exercise</label>
     <select id="labMode"><option value="box">Box HSPU</option><option value="wall">Wall HSPU</option><option value="chin">Chin-up</option><option value="pull">Pull-up</option></select>
     <p id="labTip"></p>
     <div id="labRange" hidden>
      <div class="labBar"><strong>Set window</strong><button id="labReset">Full clip</button></div>
      <p>Scrub to each end of your set and tap to trim, or scan the full clip.</p>
      <div class="labTrim"><button class="btn" id="labFrom"></button><button class="btn" id="labTo"></button></div>
      <label class="labCheck"><input type="checkbox" id="labPose"> Add joint tracking <span>Optional</span></label>
      <p>Downloads MediaPipe from jsDelivr and Google. Processing stays on this device. Tracking may miss hidden joints.</p>
     </div>
    </details>
    <div id="labInputs">
     <button class="primary wide" id="labChoose">${fileIcon} Choose video</button>
     <button class="btn wide" id="labRecord">${videoIcon} Record a set</button>
     <input type="file" id="labFile" accept="video/*" hidden>
     <input type="file" id="labCamera" accept="video/*" capture="environment" hidden>
    </div>
    <button class="primary wide" id="labAnalyze" hidden>Analyze set</button>
   </div>
   <div id="labError" role="alert" hidden></div>
   <div id="labResults" hidden></div>
   <p class="labPrivate">${lock}<span>Video stays on this device. Diary entries stay in this browser. Only summaries you attach sync with your workout.</span></p>
  </div>
 </div>`

const v=q('#labVideo'),overlay=q('#labOverlay'),mode=q('#labMode')
const sec=n=>n.toFixed(1)+' s'
const pull=()=>['pull','chin'].includes(mode.value)
let url='',from=0,to=0,job=null,rows=[],reps=[],poses=[],summary=null,selected=0,loopEnd=null
let marks=[],rating=null,reveal=false,poseNote='',overlayOn=true,raf=0,ready=false
function analysisLabel(){
 q('#labAnalyze').textContent=pull()?(q('#labPose').checked?'Analyze set and hip drive':'Analyze timing only'):'Analyze set'
}
q('#labPose').onchange=analysisLabel
function tip(){
 q('#labPose').checked=pull()
 analysisLabel()
 q('#labTip').textContent=pull()?'Start and finish at a hang. Keep the bar, elbows, hips and knees in view. Joint tracking checks for early hip rise. A rear diagonal works best.':
 'Start and finish at lockout. Keep your hands, shoulders and hips in view. Use a fixed camera and one continuous set.'
}
tip()
mode.onchange=tip
function warn(message=''){
 q('#labError').textContent=message
 q('#labError').hidden=!message
}
let workoutQuickMode=false
function layout(){
 const busy=!!job,has=!!url,result=!!summary
 q('#labGrid').classList.toggle('hasClip',has)
 q('#labIntro').hidden=has||workoutQuickMode
 q('#labViewer').hidden=!has
 q('#labInputs').hidden=has
 q('#labClear').hidden=!has
 q('#labTransport').hidden=busy
 q('#labBusy').hidden=!busy
 q('#labSetup').hidden=busy||result
 q('#labResults').hidden=!result
 q('#labAnalyze').hidden=q('#labRange').hidden=!has
 q('#labOverlayBtn').hidden=!result
 q('#labReplayBar').hidden=!result
 q('#labAnalyze').disabled=q('#labFrom').disabled=q('#labTo').disabled=q('#labReset').disabled=!ready
 q('#labSeek').disabled=q('#labPlay').disabled=!ready
 q('#labFrom').textContent='Start · '+sec(from)
 q('#labTo').textContent='End · '+sec(to)
}
function release(){
 if(job){job.stop();job=null}
 cancelAnimationFrame(raf)
 v.pause()
 loopEnd=null
 rows=[];poses=[];reps=[];summary=null;marks=[];rating=null;reveal=false;poseNote=''
 q('#labResults').replaceChildren()
 warn()
 draw()
}
let attached=false,selection=new WeakMap(),importedCardId=null
function setupLine(){
 if(!workoutQuickMode)return
 const value=id=>q(id).value
 const depth=value('#studyDepth'),load=value('#studyLoad'),bw=value('#studyBw')
 const parts=['Imported from workout',mode.selectedOptions[0].textContent,
  !pull()&&depth!==''&&depth+' cm '+(mode.value==='box'?'deficit':value('#wallDirection')||'direction needed'),
  mode.value==='wall'&&value('#wallHands')!==''&&'hands '+value('#wallHands')+' cm',
  load!==''&&'+'+load+' kg',bw!==''&&'BW '+bw+' kg',value('#studyVariation').trim(),
  q('#studySymptoms').checked&&'Symptoms',q('#studyIntent').selectedOptions[0].textContent,value('#studyDate')]
 q('#labSetupLine').textContent=parts.filter(Boolean).join(' · ')
}
function quickMode(on){
 if(!on)importedCardId=null
 workoutQuickMode=on
 q('#labImport').hidden=!on
 const details=q('#labDetails')
 details.open=!on
 if(on)q('#labAnalyze').after(details)
 else q('#labInputs').before(details)
 if(!on)q('#labCards').replaceChildren()
 layout()
}
function cardPills(card,date,bw,cards,select){
 q('#labCards').replaceChildren()
 if(cards.length>1)for(const candidate of cards){
  const button=document.createElement('button')
  button.type='button'
  button.textContent=candidate.x.n
  button.setAttribute('aria-pressed',String(candidate===card))
  button.onclick=()=>{
   if(job||candidate===card||!select(candidate))return
   launchFromTrack(candidate,date,bw,cards,select,true)
  }
  q('#labCards').append(button)
 }
}
function launchFromTrack(card,date,bw,cards=[card],select,manual=false){
 if(job)return
 const defaults=studyDefaults(card,date,bw)
 if(!defaults)return
 if(url&&attached)clear()
 // Navigation never changes an unattached clip. An explicit pill tap keeps its video.
 if(url&&!manual){
  // The draft is re-read on re-entry. Rebind the pills without changing the clip's fields.
  if(workoutQuickMode)cardPills(cards.find(c=>c.id===importedCardId),date,bw,cards,select)
  return
 }
 quickMode(true)
 importedCardId=card.id
 cardPills(card,date,bw,cards,select)
 mode.value=defaults.mode
 mode.dispatchEvent(new Event('change'))
 q('#studyIntent').value='work'
 q('#studyDate').value=defaults.date
 q('#studyBw').value=defaults.bw
 q('#studyLoad').value=defaults.load
 q('#studyDepth').value=defaults.depth
 if(defaults.mode==='wall'){
  q('#wallDirection').value=defaults.direction
  q('#wallHands').value=defaults.hands
  if(!defaults.direction||defaults.hands==='')q('#labDetails').open=true
 }
 q('#studyVariation').value=defaults.variation
 q('#studySymptoms').checked=defaults.symptoms
 historyLab()
 setupLine()
}
function attachedScan(){
 attached=true
 if(rating!==null)commitStudy(true)
}
function clear(){
 attached=false
 release()
 ready=false
 const old=url
 url='';from=to=0
 v.removeAttribute('src');v.load()
 if(old)URL.revokeObjectURL(old)
 q('#labSeek').value=0
 historyLab()
 layout()
}
q('#labClear').onclick=()=>{
 clear()
 if(workoutLabContext())trackLabPage(true)
}
q('#labChoose').onclick=()=>q('#labFile').click()
q('#labRecord').onclick=()=>q('#labCamera').click()
q('#labCamera').onchange=q('#labFile').onchange=e=>{
 const file=e.target.files[0]
 if(!file)return
 e.target.value=''
 clear()
 url=URL.createObjectURL(file)
 labKey=''
 historyChoice=''
 const active=workoutLabContext()
 if(active&&!workoutQuickMode)q('#studyDate').value=active.date
 if(!active){
  q('#studyDate').value=todayLab()
  q('#studySymptoms').checked=false
  q('#studyIntent').value='work'
 }
 const source=url
 clipKey(file).then(key=>{
  if(source!==url)return
  labKey=key
  if(summary)renderResults()
 }).catch(()=>{})
 v.src=url;v.muted=true
 v.playbackRate=1;q('#labSpeed').textContent='1×'
 historyLab()
 layout()
}
function badClip(){
 clear()
 warn('This browser could not decode the video. Try an H.264 MP4 or record with high-efficiency video turned off.')
}
v.onerror=()=>{if(url&&v.error)badClip()}
v.onloadedmetadata=()=>{
 if(!url||v.currentSrc!==url)return
 if(!v.videoWidth||!Number.isFinite(v.duration)||v.duration<=0)return badClip()
 ready=true;to=v.duration
 q('#labSeek').max=to
 const factor=Math.min(1,960/Math.max(v.videoWidth,v.videoHeight))
 overlay.width=Math.round(v.videoWidth*factor);overlay.height=Math.round(v.videoHeight*factor)
 q('#labFilm').style.setProperty('--ratio',v.videoWidth/v.videoHeight)
 layout();draw()
}
q('#labSeek').oninput=e=>{v.pause();loopEnd=null;v.currentTime=+e.target.value;draw()}
q('#labReset').onclick=()=>{from=0;to=v.duration;warn();layout()}
q('#labFrom').onclick=()=>{from=v.currentTime;warn();layout()}
q('#labTo').onclick=()=>{to=v.currentTime;warn();layout()}
q('#labPlay').onclick=()=>{
 if(!v.paused)return v.pause()
 if(v.ended||v.currentTime>=v.duration-.03)v.currentTime=0
 loopEnd=null
 v.play().catch(()=>warn('Playback blocked. Tap play again.'))
}
q('#labSpeed').onclick=()=>{
 v.playbackRate=v.playbackRate===1?.5:v.playbackRate===.5?.25:1
 q('#labSpeed').textContent=v.playbackRate+'×'
}
q('#labOverlayBtn').onclick=e=>{
 overlayOn=!overlayOn
 e.currentTarget.setAttribute('aria-pressed',overlayOn)
 draw()
}
function nearest(list,t){
 let lo=0,hi=list.length
 while(lo<hi){const k=(lo+hi)>>1;if(list[k].t<t)lo=k+1;else hi=k}
 return !lo?list[0]:lo===list.length||t-list[lo-1].t<list[lo].t-t?list[lo-1]:list[lo]
}
function draw(){
 const t=v.currentTime,w=overlay.width,h=overlay.height,ctx=overlay.getContext('2d')
 q('#labSeek').value=t
 q('#labClock').textContent=sec(t)
 ctx.clearRect(0,0,w,h)
 const i=reps.findIndex(r=>r.start<=t&&t<=r.end),badge=q('#labBadge')
 badge.hidden=i<0||!overlayOn
 if(!overlayOn||i<0)return
 const rep=reps[i]
 badge.textContent='Rep '+(i+1)+' · '+(t>=rep.rise&&t<=rep.top?'Up':t<(pull()?rep.end-rep.down:rep.rise-rep.pause)?(pull()?'Hold':'Down'):(pull()?'Down':'Hold'))
 const body=nearest(poses,t),r=nearest(rows,t)
 ctx.lineCap='round'
 const size=Math.max(2,Math.min(w,h)*.006)
 if(body&&Math.abs(body.t-t)<.15&&body.body.length){
  ctx.strokeStyle='#cafe88';ctx.fillStyle='#fff';ctx.lineWidth=size
  for(const [a,b] of [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[24,26],[25,27],[26,28]]){
   const u=body.body[a],d=body.body[b]
   if(!(u?.visibility>=.65&&d?.visibility>=.65))continue
   ctx.beginPath();ctx.moveTo(u.x*w,u.y*h);ctx.lineTo(d.x*w,d.y*h);ctx.stroke()
   for(const p of [u,d]){ctx.beginPath();ctx.arc(p.x*w,p.y*h,size*1.25,0,Math.PI*2);ctx.fill()}
  }
 }else if(r&&Math.abs(r.t-t)<.14){
  ctx.lineWidth=size*.7;ctx.strokeStyle='#cafe88';ctx.fillStyle='#fff'
  for(const p of r.vectors){
   const x=p.x/r.w*w,y=p.y/r.h*h,ex=x+p.dx/r.w*w,ey=y+p.dy/r.h*h
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.stroke()
   ctx.beginPath();ctx.arc(ex,ey,size*.55,0,Math.PI*2);ctx.fill()
  }
 }
}
function tick(){
 if(job)return
 draw()
 if(loopEnd!==null&&v.currentTime>=loopEnd){v.pause();loopEnd=null}
 else if(!v.paused)raf=requestAnimationFrame(tick)
}
v.onplay=()=>{
 q('#labPlay').innerHTML=icon('M8 5v14M16 5v14')
 q('#labPlay').setAttribute('aria-label','Pause')
 cancelAnimationFrame(raf)
 if(!job)raf=requestAnimationFrame(tick)
}
v.onpause=()=>{
 q('#labPlay').innerHTML=playIcon;q('#labPlay').setAttribute('aria-label','Play clip')
 cancelAnimationFrame(raf)
 if(!job)draw()
}
v.onseeked=()=>{if(!job)draw()}
function cancel(message){
 if(!job)return
 release();v.playbackRate=1;q('#labSpeed').textContent='1×';layout();warn(message)
}
q('#labCancel').onclick=()=>cancel('')
function suspend(){
 if(document.hidden||root.hidden){
  if(job)cancel('Scan stopped. Keep Form Lab open and restart the scan.')
  else v.pause()
 }else if(summary)renderResults() // A workout may have been logged since the scan.
}
document.addEventListener('visibilitychange',suspend)
new MutationObserver(suspend).observe(root,{attributes:true,attributeFilter:['hidden']})
window.addEventListener('pagehide',()=>{if(url)clear()})
layout()

// No external requests in the default path. The optional sandbox has its own
// policy and receives one downscaled frame at a time, never the source file.
function jointTracker(run){
 const frame=document.createElement('iframe'),{port1:port,port2}=new MessageChannel()
 frame.hidden=true;frame.setAttribute('sandbox','allow-scripts')
 frame.src='/lab-pose.html';frame.title='Optional joint overlay'
 let available=false,last=-1,waiting=false,finish
 const loaded=new Promise(resolve=>finish=resolve)
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
 const flip=!pull(),scale=Math.min(1,384/Math.max(v.videoWidth,v.videoHeight))
 canvas.width=Math.round(v.videoWidth*scale);canvas.height=Math.round(v.videoHeight*scale)
 if(flip){ctx.translate(canvas.width,canvas.height);ctx.rotate(Math.PI)}
 function stop(){available=false;clearTimeout(timer);finish();port.close();frame.remove()}
 function fail(){poseNote='Joint tracking unavailable. Timing and motion trails still work.';stop()}
 const timer=setTimeout(fail,18000)
 port.onmessage=({data})=>{
  if(job!==run)return
  if(data.failed)return fail()
  if(data.ready){available=true;clearTimeout(timer);finish();return}
  waiting=false
  if(Array.isArray(data.body))poses.push(data)
 }
 frame.onload=()=>frame.contentWindow?.postMessage('load','*',[port2])
 frame.onerror=fail
 root.append(frame)
 return {loaded,stop,sample(t){
  if(!available||waiting||t-last<.12)return
  last=t;waiting=true
  try{
   ctx.drawImage(v,0,0,canvas.width,canvas.height)
   const image=ctx.getImageData(0,0,canvas.width,canvas.height)
   port.postMessage({image,t,flip},[image.data.buffer])
  }catch{fail()}
 }}
}
q('#labAnalyze').onclick=async()=>{
 if(!ready||job)return
 const details=q('#labDetails')
 for(const field of details.querySelectorAll('input,select,textarea')){
  if(!field.checkValidity()){details.open=true;field.reportValidity();return}
 }
 if(!pull()&&q('#studyDepth').value===''){
  warn('Enter the box deficit or wall target in cm, including 0 if applicable.')
  details.open=true;q('#studyDepth').focus();return
 }
 if(q('#studyLoad').value===''){
  details.open=true;q('#studyLoad').focus()
  return warn('Enter added load, including 0 for bodyweight.')
 }
 freshStudy()
 if(!wallMeasurement(setupLab())){
  details.open=true;q('#wallDirection').focus()
  return warn('Check the wall direction, distance and hand support height. A deficit must fit below the hands.')
 }
 if(to-from<.7||to-from>120)return warn('Choose a window between 0.7 and 120 seconds. Set the start before the end.')
 release()
 const canvas=document.createElement('canvas')
 const scale=160/Math.max(v.videoWidth,v.videoHeight)
 const w=canvas.width=Math.round(v.videoWidth*scale),h=canvas.height=Math.round(v.videoHeight*scale)
 if(Math.min(w,h)<36)return warn('The frame is too narrow. Use a standard portrait or landscape clip.')
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 const progress=q('#labProgress'),status=q('#labStatus')
 const callback=typeof v.requestVideoFrameCallback==='function'
 let previous,handle,watchdog,tracker,next=from,started=false
 const run=job={stop(){
  if(handle!=null){if(callback)v.cancelVideoFrameCallback(handle);else cancelAnimationFrame(handle)}
  tracker?.stop();clearTimeout(watchdog);v.onended=null
 }}
 status.textContent='Preparing video…';progress.value=0
 layout()
 function arm(){
  clearTimeout(watchdog)
  watchdog=setTimeout(()=>{if(job===run)cancel('Playback stalled. Try a shorter clip or an H.264 MP4.')},10000)
 }
 function done(){
  if(job!==run)return
  run.stop();job=null
  v.pause();v.playbackRate=.5;q('#labSpeed').textContent='0.5×'
  reps=detect(rows,h,pull())
  if(!reps.length){
   rows=[];poses=[];v.currentTime=from;layout()
   return warn('No complete rep found. Check the exercise and trim to the set. Keep the camera still and include both the up and down phases.')
  }
  if(tracker&&!poseNote){
   const during=poses.filter(p=>p.t>=reps[0].start&&p.t<=reps.at(-1).end)
   const visible=during.filter(p=>[11,12,13,14,15,16,23,24].filter(i=>p.body[i]?.visibility>=.65).length>=3)
   poseNote=visible.length?'Joint overlay available on '+Math.round(100*visible.length/during.length)+'% of pose samples. Only visible joints are drawn.':'No reliable joints found. Showing motion trails.'
  }
  const angles=pull()?[]:pressJoints(reps,poses,v.videoWidth/v.videoHeight)
  summary=diagnose(reps,rows,assess(reps,rows,pull(),poses),angles)
  selected=Math.max(0,summary.calls.findIndex(c=>c.label!=="Likely strict"));marks=reps.map(()=>null);rating=null
  overlayOn=true;q('#labOverlayBtn').setAttribute('aria-pressed','true')
  layout();renderResults();v.currentTime=reps[selected].start;draw()
 }
 function processFrame(t){
  if(t+.006<next||t<from-.01)return
  const gap=t-(rows.at(-1)?.t??-1)
  if(gap<.045)return
  if(t-next>.1)next=t
  next+=1/12
  ctx.drawImage(v,0,0,w,h)
  const data=ctx.getImageData(0,0,w,h).data,gray=new Uint8Array(w*h)
  for(let i=0,k=0;i<gray.length;i++,k+=4)gray[i]=(data[k]*3+data[k+1]*6+data[k+2])/10
  const r=previous?step(previous,gray,w,h):{shift:0,n:0,vectors:[]}
  // Keep the numeric motion signal and only a sparse overlay for playback.
  r.vectors=r.vectors.filter((p,i)=>i%Math.ceil(r.vectors.length/36)===0)
  rows.push({t,w,h,...r});previous=gray
  tracker?.sample(t)
  progress.value=Math.max(0,(t-from)/(to-from))
  status.textContent='Scanning · '+Math.round(progress.value*100)+'%'
  arm()
 }
 function schedule(){
  handle=callback?v.requestVideoFrameCallback(frame):requestAnimationFrame(frame)
 }
 function frame(now,metadata){
  if(job!==run)return
  const t=metadata?.mediaTime??v.currentTime
  try{
   if(v.readyState>=2&&!v.seeking&&t<=to+.01)processFrame(t)
   if(t>=to-.01&&started)return done()
   schedule()
  }catch{cancel('This video could not be sampled. Try a different format.')}
 }
 try{
  if(q('#labPose').checked){
   status.textContent='Loading joint model…'
   tracker=jointTracker(run)
   await tracker.loaded
   if(job!==run)return
  }
  v.currentTime=from;v.playbackRate=tracker?1:1.5
  v.onended=done;arm()
  status.textContent='Scanning · keep this tab open'
  await v.play()
  if(job!==run)return
  started=true;schedule()
 }catch{if(job===run)cancel('Unable to play this clip. Check playback and retry with an H.264 MP4.')}
}
function replay(i){
 selected=i
 const r=reps[i]
 loopEnd=Math.min(to,r.end+.12)
 v.currentTime=Math.max(from,r.start-.12)
 v.play().catch(()=>warn('Tap play to review this rep.'))
 renderResults()
 if(q('#labViewer').getBoundingClientRect().top<0)q('#labViewer').scrollIntoView({block:'start'})
}
q('#labPrev').onclick=()=>replay(selected-1)
q('#labCurrent').onclick=()=>replay(selected)
q('#labNext').onclick=()=>replay(selected+1)
let blindLabel=null
function blindCheck(){
 const replayed=labSeen||revealedClips.has(labKey)||!!readDiary()?.some(s=>s.id===labKey)
 q('#labResults').innerHTML='<section class="labRate" id="blindCheck"><div class="eyebrow">Before results</div><h2>How did that set feel?</h2>'+
  '<p>How many more strict reps could you have done? Zero means no clean reps left. Your answer stays separate from the video estimate.</p>'+
  (replayed?'<p>You have reviewed this clip. Another rating will be kept as history only.</p>':
   '<details class="labExplain"><summary>Optional blind clip check</summary><p>Replay the clip first, then count the clean reps before any form break. Mark missing or obscured frames so this stays out of comparisons.</p>'+
   '<label>My strict count<input id="blindCount" type="number" min="0" max="100" step="1"></label>'+
   '<label>View<select id="blindView"><option value="">Choose visibility</option><option value="clear">Clear throughout</option><option value="missing">Missing frames</option><option value="unclear">Obstructed or unsure</option></select></label></details>')+
  '<div class="labVotes">'+['0','1','2','3','4','5+'].map(r=>'<button data-rir-lab="'+r+'" aria-label="'+r+' reps in reserve">'+r+'</button>').join('')+'</div>'+
  '<button class="btn wide" id="labReveal">Skip effort and review clip</button></section>'
}
function renderResults(){
 if(rating===null&&!reveal){blindCheck();return}
 q('#labCurrent').textContent='Replay rep '+(selected+1)
 q('#labPrev').disabled=selected===0
 q('#labNext').disabled=selected===reps.length-1
 const {hz,calls}=summary
 const currentStrict=strictSet(reps,rows,summary,marks)
 const {labels,count,loss}=currentStrict
 const {estimate,repDetails,maxBox,learning,save}=describeLab(currentStrict)
 const max=Math.max(...reps.map(r=>r.up))
 const showRir=rating!==null||reveal
 const timeLost=loss==null?'—':Math.abs(loss)+'%'
 const call=calls[selected]
 const tone=l=>l==='Likely strict'||l==='Strict'?'clean':l==='Assisted'||l==='Likely assisted'?'assist':'review'
 const waiting=pull()&&calls.some(c=>c.reason.includes('Hip movement unavailable'))
 const end=count===reps.length?'All reps look strict.':('Rep '+(count+1)+' ends the strict run · '+labels[count].toLowerCase()+'.')
 const basis=count===0?'No strict run from the start.':count===1?'Only the first rep counts.':'Pace and effort use reps 1–'+count+'.'
 q('#labResults').innerHTML=`
 <div class="labBar"><h2>${mode.selectedOptions[0].textContent}</h2><button id="labAgain" class="btn">Re-scan</button></div>
 <div class="labNumbers" aria-live="polite">
 <div><strong>${count}/${reps.length}</strong>Strict run</div>
 <div><strong>${count?sec(reps[count-1].up):'—'}</strong>Last strict up</div>
 <div><strong>${timeLost}</strong>${loss<0?'Pace gain':'Pace loss'}</div></div>
 <p>${end} ${basis}</p>${maxBox}
 ${waiting?'<p class="labPoseNote">'+(q('#labPose').checked?(poseNote.startsWith('Joint tracking unavailable')?'Joint tracking failed to load. Re-scan online to check hip drive.':'Keep both hips and shoulders visible. Try a brighter diagonal view.'):'Re-scan with joint tracking enabled to check hip drive.')+'</p>':''}
 <div class="labRate"><h3>Effort check</h3><p id="labBlindHint" hidden>Track RIR is blank. Rate this set blind before revealing.</p>
 <p>${!estimate?'No reliable estimate for these settings and strict reps.':showRir?'Experimental estimate · '+estimate.join('–')+' RIR (low confidence).':'Estimate hidden until you rate or reveal.'}</p>
 ${learning}<strong>Your strict RIR${count?' after rep '+count:''}</strong>
 <div class="labVotes">${['0','1','2','3','4','5+'].map(r=>`<button data-rir-lab="${r}" aria-pressed="${rating===r}">${r}</button>`).join('')}</div>
 ${estimate&&!showRir?'<button class="btn wide" id="labReveal">Skip effort and review clip</button>':''}
 <p>${rating==null?'Optional · How many more reps could you do with the same form?':estimate?(parseInt(rating)>=estimate[0]&&parseInt(rating)<=estimate[1]?'Within the estimated range.':'Outside the estimate. Trust your own assessment.'):'Attaching saves this rating to your device diary only.'}</p></div>
 <div id="labAttach"></div>
 <div class="labRate" id="labVerdict">
  <div class="labBar"><strong>Rep ${selected+1} · ${reps[selected].start.toFixed(1)}–${sec(reps[selected].end)}</strong><button data-replay="${selected}">Replay</button></div>
  <span class="labCall ${tone(labels[selected])}">${labels[selected]}</span>
  <p>${marks[selected]?'Your correction · Original call was '+call.label.toLowerCase()+'. ':''}${call.reason}</p>
  ${repDetails}<details class="labExplain"><summary>Correct this rep</summary>
   <div class="labVotes">${['Strict','Questionable','Assisted'].map(m=>`<button data-mark="${m}" aria-pressed="${marks[selected]===m}">${m}</button>`).join('')}</div>
  </details>
  ${marks[selected]?'<button class="btn" data-mark="Auto">Restore automatic verdict</button>':''}
 </div>
 <div class="labList">
  <div class="labRow labHead"><span>Rep</span><span>Ascent</span><span>Down</span><span>Verdict</span></div>
  ${reps.map((r,i)=>`<button class="labRow" data-replay="${i}" aria-label="Replay rep ${i+1}, ${sec(r.up)} up, ${sec(r.down)} down, ${labels[i]}" aria-pressed="${selected===i}">
   <span>${i+1}${calls[i].grinder?" •":""}</span><span class="labMeter"><i style="width:${100*r.up/max}%"></i><b>${sec(r.up)}</b></span><span>${sec(r.down)}</span><span><b class="labCall ${tone(labels[i])}">${labels[i]}</b>${playIcon}</span></button>`).join('')}
 </div>
 <p class="labPoseNote">A dot marks a grinder. Tap a rep to see its sticking region and joint angles. Verdicts are provisional. ${pull()?'A rear view may hide hip drive and chin clearance.':'Motion alone cannot verify depth or lockout.'}</p>
 ${save}<details class="labExplain"><summary>How this was measured</summary>
 <p>${hz.toFixed(1)} samples/s · Automatic verdicts use only visible motion. Saved results include your corrections. Re-scanning starts a fresh analysis.</p>
 <p>Motion trails show moving patches of the image. We pair ${pull()?'up then down':'down then up'} strokes and select the strongest continuous series. Pauses between strokes are excluded from ascent and descent times. Setup, partial reps or camera movement can distort the count.</p>
 <p>The strict run stops at the first unclear, questionable or assisted rep. Pace loss uses 1 − first ascent time / last strict ascent time, assuming equal distance. This is a timing comparison. Actual depth, speed in m/s and strict form are unverified.</p>
 <p>The generic RIR bands assume maximal intent. At 20–34% pace loss the guess is 1–3 RIR, at 35% or more it is 0–2. These cutoffs are unvalidated. Single sets cannot calibrate RIR.</p>
 <p>Ascent thirds use upward image motion. A pause of at least 0.4 s inside the middle 80% of travel can indicate a stall. A stall plus 40% slowing, a stall of at least 0.65 s, or a 1.5 s or longer rise at least 2.5 times the initial ascent time marks a possible grinder. The reference is the median of the first two ascent times. Intentional pauses invalidate effort estimates.</p>
 <p>For maximum tests only, subtract one for a final strict grinder at four or more strict reps. This suggestion never changes the planner. Compare projected joint angles with rep one on a fixed side view. Flags use changes over 15° at the elbow, 12° of torso lean, 18° at the hip or 6% of image height for shoulder drift. These are experimental movement cues.</p>
 <p>Personal estimates need 6 blind ratings across 3 dates with the same exercise, setup and depth. We compare within 15 points of pace loss, 5 kg added load, 5 kg known bodyweight and 3 reps. Closer sets have more weight. We average by date and keep two dates of weight on the generic estimate when available. Error compares the original point estimate with your rating, never your actual capacity.</p>
 <p>A travel change over 20% from the median of the first three available reps or a sudden ascent time drop over 22% after rep 2 prompts review. ${pull()?'Pulls need visible hips and shoulders. Early hip rise alone is questionable. Combined with a sudden speed-up or knee drive it suggests assistance. We look for two consecutive samples with hips rising over 3% of frame height relative to shoulders and knee drive over 4% relative to hips.':''}</p>
 </details>
 ${poseNote?'<p class="labPoseNote">'+poseNote+'</p>':''}`
 offerAttachment(q('#labAttach'),labSnapshot,undefined,undefined,{
  active:workoutLabContext(),onAttach:attachedScan,selection,
  nudge:blank=>{q('#labBlindHint').hidden=!blank||showRir||!estimate}
 })
}
q('#labResults').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.id==='studySave')return commitStudy()
 if(b.id==='labAgain'){release();layout();return}
 if(b.id==='labReveal'||b.dataset.rirLab){
  const count=q('#blindCount'),view=q('#blindView')
  if(count&&view){
   if(!count.reportValidity())return
   if(count.value!==''&&!view.value){warn('Choose how well you could see the set.');view.focus();return}
   if(view.value==='clear'&&count.value===''){warn('Enter a count or clear the optional label.');count.focus();return}
   blindLabel=view.value?{visibility:view.value,count:count.value===''?null:+count.value}:null
  }
  warn()
 }
 if(b.id==='labReveal'){reveal=true;labBlind=false}
 if(b.dataset.replay!==undefined)return replay(+b.dataset.replay)
 if(b.dataset.mark){
  attached=false
  labWrite=''
  const before=strictSet(reps,rows,summary,marks).count
  marks[selected]=b.dataset.mark==='Auto'?null:b.dataset.mark
  if(strictSet(reps,rows,summary,marks).count!==before){rating=null;reveal=false}
 }
 if(b.dataset.rirLab){
  labBlind=!!labKey&&!labSeen&&!revealedClips.has(labKey)&&!reveal
  rating=rating===b.dataset.rirLab?null:b.dataset.rirLab
  labWrite=''
 }
 renderResults()
}

// All saved fields are summaries. No file names, frames, pose coordinates,
// plan keys, server requests or automatic changes to a training prescription.
const todayLab=()=>{const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
const escapeLab=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const numLab=(id,label,min,max)=>'<label>'+label+'<input id="'+id+'" type="number" step=".01" min="'+min+'" max="'+max+'"></label>'
const txtLab=(n,unit='')=>n==null?'—':escapeLab(n)+unit
let historyChoice='',labKey='',labSeen=false,labBlind=false,labSnapshot=null,labWrite=''
const revealedClips=new Set()
async function clipKey(file){
 const bytes=await new Blob([String(file.size),file.slice(0,65536),file.slice(file.size/2,file.size/2+65536),file.slice(-65536)]).arrayBuffer()
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('')
}
function setupLab(){
 const readNum=id=>q(id).value===''?null:Number(q(id).value)
 return {mode:mode.value,variation:q('#studyVariation').value.trim().toLowerCase(),date:q('#studyDate').value,
  bw:readNum('#studyBw'),load:readNum('#studyLoad'),depth:pull()?null:readNum('#studyDepth'),
  ...(mode.value==='wall'?{direction:q('#wallDirection').value,hands:readNum('#wallHands')}:{ }),
  symptoms:q('#studySymptoms').checked,intent:q('#studyIntent').value}
}
function labFields(){
 const el=document.createElement('div')
 el.id='studyFields'
 el.innerHTML=`
 <label>Set type<select id="studyIntent"><option value="work">Working set</option><option value="test">Strict AMRAP test</option><option value="tempo">Tempo or deliberate pauses</option></select></label>
 <div class="studyPair">
 <label>Date<input type="date" id="studyDate" required max="${todayLab()}" value="${todayLab()}"></label>
 ${numLab('studyBw','Bodyweight · kg',25,350)}
 ${numLab('studyLoad','Added kg · 0 for none',0,300)}
 ${numLab('studyDepth','<span id="studyDepthName"></span>',0,120)}</div>
 <div id="wallSetup" class="studyPair" hidden><label>Head relative to hands<select id="wallDirection"><option value="">Check direction</option><option value="target">Raised head target</option><option value="floor">Level with hands</option><option value="deficit">Deficit</option></select></label>${numLab('wallHands','Hand support height · cm',0,120)}</div>
 <label>Setup name (optional)<textarea rows="1" class="expandField" id="studyVariation" maxlength="45" placeholder="e.g. low box, rings, fixed bar"></textarea></label>
 <label class="labCheck"><input id="studySymptoms" type="checkbox"> Pain or unusual symptoms</label>
 <p>Choose AMRAP only for a maximum test. Use the same setup name for comparable sets. No changes to your plan.</p>`
 q('#labRange').append(el)
 q('#labDetails').addEventListener('input',setupLine)
 q('#labDetails').addEventListener('change',setupLine)
 q('#studyLoad').value='0'
 const diary=document.createElement('section')
 diary.id='studyHistory';diary.className='card'
 root.append(diary)
 const reset=()=>{
  historyChoice=''
  q('#studyDepth').parentElement.hidden=pull()
  q('#studyDepthName').textContent=mode.value==='wall'?'Distance from hands · cm':'Deficit · cm'
  q('#wallSetup').hidden=mode.value!=='wall'
  q('#wallDirection').value='';q('#wallHands').value=''
  q('#studyDepth').value='';q('#studyLoad').value='0';q('#studyVariation').value=''
  q('#studyIntent').value='work'
  historyLab()
 }
 mode.addEventListener('change',reset)
 el.addEventListener('change',historyLab)
 diary.onchange=e=>{if(e.target.id==='studyFilter'){historyChoice=e.target.value;historyLab()}}
 diary.onclick=e=>{
  const button=e.target.closest('button')
  if(!button)return
  const log=readDiary()
  if(!log)return
  if(button.dataset.remove){
   if(!confirm('Remove this Form Lab result and exclude it from future estimates?'))return
   if(!saveDiary(log.filter(x=>x.id!==button.dataset.remove)))return warn('Could not update local history.')
   if(button.dataset.remove===labKey)labWrite=''
   historyLab()
   if(summary)renderResults()
  }else if(button.id==='studyExport'){
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([JSON.stringify(log,null,2)],{type:'application/json'}))
   a.download='Form-Lab-'+todayLab()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
 }
 reset()
}
function historyLab(){
 const el=q('#studyHistory'),log=readDiary()
 if(!log){el.textContent='Device history unavailable. Analysis still works.';return}
 const cfg=setupLab()
 const entries=log.filter(x=>x.mode===cfg.mode).sort((a,b)=>b.date.localeCompare(a.date)||b.saved-a.saved)
 const key=x=>JSON.stringify([x.variation,x.depth,x.direction,x.hands,x.load,x.bw])
 const choices=[...new Map(entries.map(x=>[key(x),x])).values()]
 const filter=choices.find(x=>key(x)===historyChoice)||choices[0]
 const active=url||!filter?cfg:filter
 const profile=report(log,active)
 const agreement=labelAgreement(log,active)
 const {first,latest,delta}=profile
 const signed=n=>n>0?'+'+n:String(n)
 const label=mode.selectedOptions[0].textContent
 const setupName=s=>[s.variation||'Standard',s.depth==null?'':s.depth+' cm',s.mode==='wall'?(wallMeasurement(s)?s.direction+' · hands '+s.hands+' cm':'Direction or support unknown · History only'):'','+'+s.load+' kg',s.bw==null?'':'BW '+s.bw+' kg'].filter(Boolean).join(' · ')
 const detail=x=>'<details class="labExplain"><summary>'+escapeLab(x.date)+' · '+txtLab(x.count)+'/'+txtLab(x.total)+' strict · '+escapeLab(x.intent)+'</summary>'+
 '<p>'+escapeLab(setupName(x))+'</p><p>Pace loss '+txtLab(x.loss,'%')+' · Reported RIR '+txtLab(x.rating===5?'5+':x.rating)+' · Estimate '+escapeLab(x.prediction?.range?.join('–')||'—')+'</p>'+
 '<p>'+escapeLab(x.symptoms?'Symptoms reported':eligible(x)?'Used for learning':'History only')+' · Suggested max '+txtLab(x.max)+'</p>'+
 x.reps.map((r,i)=>'<p>'+escapeLab([i+1,r.label,r.manual?'corrected from '+r.original:'',r.effort,r.up+' s up',r.zone,r.stall?r.stall+' s stall':''].filter(Boolean).join(' · '))+'</p>').join('')+
 '<button class="btn" data-remove="'+escapeLab(x.id)+'">Remove result</button></details>'
 el.innerHTML=`<div class="labBar"><h2>Training history</h2><button class="btn" id="studyExport" ${log.length?'':'disabled'}>Export JSON</button></div>
 <p><strong>${label} · 16 weeks</strong></p>
 <p>${first?escapeLab(first.date+' to '+latest.date+' · '+first.technical+' to '+latest.technical+' strict reps ('+signed(delta)+') at +'+latest.load+' kg'):
 'Save AMRAPs on two dates at the same depth, setup and load to compare strict reps.'}</p>
 ${!url&&filter?'<label>Compare saved setups<select id="studyFilter">'+choices.map(s=>'<option value="'+escapeLab(key(s))+'" '+(key(s)===key(active)?'selected':'')+'>'+escapeLab(setupName(s))+'</option>').join('')+'</select></label>':'<p>Matched setup · '+escapeLab(setupName(active))+'</p>'}
 <p>${profile.n} usable ratings · ${profile.scored?profile.within+'% within one RIR across '+profile.scored+' predictions. Mean absolute error '+profile.mae+' reps.':'Prediction accuracy appears after blind ratings.'}</p>
 ${profile.bands.length?'<details class="labExplain"><summary>Your fatigue profile</summary>'+profile.bands.map(b=>'<p>'+b.r+' RIR · '+b.loss+'% median pace loss · '+b.n+' sets</p>').join('')+'</details>':''}
 <p>16 weeks ending at the latest matching test. Bodyweight must be within 3 kg or omitted on both tests. Learning uses all dates for this setup.</p>
 <details class="labExplain"><summary>All ${label} results (${entries.length})</summary>${entries.map(detail).join('')}</details>
 <details class="labExplain"><summary>Blind clip checks · ${agreement.usable} matched</summary><p>${agreement.disagree} disagreements on strict count. ${agreement.missing} excluded for missing or unclear views. ${agreement.usable?'Average absolute difference · '+agreement.meanDifference+' reps.':'Record your own strict count before opening the analysis.'} These comparisons never change training targets.</p></details>
 <p>Saved only in this browser. Export before clearing site data or changing phones.</p>`
}
function freshStudy(){
 blindLabel=null
 selection=new WeakMap()
 attached=false
 labSnapshot=null;labSeen=false;labBlind=false;labWrite=''
}
function describeLab(strict){
 const settings=setupLab()
 const rec=recommendation(summary.calls,strict,settings)
 const log=readDiary(),previous=log?.find(r=>r.id===labKey)
 if(previous?.blindLabel)blindLabel=previous.blindLabel
 const missingFrames=!!(blindLabel&&blindLabel.visibility!=='clear')||rows.some((r,i)=>i>0&&r.t-rows[i-1].t>.4)
 const originalCount=strictSet(reps,rows,summary,[]).count
 const current={...settings,...rec,id:labKey,total:reps.length,count:strict.count,loss:strict.loss,blindLabel,originalCount,missingFrames,
  quality:!missingFrames&&strict.count>=3&&summary.calls.slice(0,strict.count).every((c,i)=>c.trace&&c.label==='Likely strict'&&(!marks[i]||marks[i]==='Strict'))}
 if(missingFrames)Object.assign(current,{technical:null,max:null})
 const prediction=previous?.prediction&&previous.date===current.date&&previous.quality===current.quality&&previous.count===current.count&&previous.mode===current.mode&&
  previous.loss===current.loss&&previous.intent===settings.intent&&!settings.symptoms&&match(previous,current)&&previous.bw===current.bw?
  previous.prediction:predict(log||[],current)
 const call=summary.calls[selected],j=call.joints,t=call.trace
 const repDetails='<p><b>'+call.effort+'</b> · '+(t?
  (t.stall?t.stall+' s stall · ':'')+(t.zone?t.zone+' third':'No dominant sticking region')+
  '</p><p>Bottom / middle / top · '+t.thirds.join(' / ')+' s':'Timing too sparse')+'</p>'+
  (pull()?'':j?'<p>Elbow bottom / top · '+txtLab(j.bottom,'°')+' / '+txtLab(j.lockout,'°')+
  '</p><p>Torso from vertical '+txtLab(j.torso,'°')+' · Hip '+txtLab(j.hip,'°')+' · Shoulder at top '+txtLab(j.shoulder,'°')+'</p>':
  '<p>Joint angles unavailable. Enable tracking and keep one side visible.</p>')
 const maxBox=missingFrames?'<p>Missing or obstructed frames · Timing only. No suggested maximum.</p>':settings.intent==='test'||settings.symptoms?
  '<div class="studyMax"><b>Technical max '+txtLab(rec.technical)+' · Suggested max '+txtLab(rec.max)+'</b><p>'+rec.reason+'</p></div>':''
 const revealed=rating!==null||reveal
 if(revealed){labSeen=true;if(labKey)revealedClips.add(labKey)}
 const effectiveBlind=previous?.blind&&previous.rating===(rating==null?null:parseInt(rating))&&previous.count===strict.count&&prediction===previous.prediction
 labSnapshot={...current,prediction,rating:rating==null?null:parseInt(rating),blind:!!(effectiveBlind||labBlind&&!previous),
  reps:reps.map((r,i)=>{const c=summary.calls[i];return {up:Math.round(r.up*100)/100,down:Math.round(r.down*100)/100,
   label:strict.labels[i],original:c.label,manual:!!marks[i],reason:c.reason,joints:c.joints,
   effort:c.effort,grinder:c.grinder,relativeLoss:c.loss,...c.trace}})}
 return {repDetails,maxBox,estimate:prediction.range,learning:
  '<p>'+prediction.source+' · '+prediction.n+' nearby ratings on '+prediction.days+' days.</p>'+
  (rating==null?'':'<p>'+(eligible(labSnapshot)?'Eligible for personal learning.':'History only. Learning requires a blind rating of 0–4 on a full clean set of 3+ reps. Avoid deliberate tempo and symptom-limited sets.')+'</p>'),
  save:'<button class="btn wide" id="studySave" '+(!log||!labKey?'disabled':'')+'>'+(previous?'Update saved result':'Save result on this device')+'</button><p role="status">'+(!labKey?'Clip ID unavailable. This scan cannot be saved.':labWrite)+'</p>'}
}
function commitStudy(auto=false){
 if(!labSnapshot?.id){
  if(auto)toast('Summary attached. Clip ID unavailable for the local diary.')
  return
 }
 const log=readDiary()
 if(!log)return auto?toast('Summary attached. Cannot read the local diary.'):warn('Cannot read history. No changes made.')
 const old=log.find(x=>x.id===labKey)
 if(!auto&&old&&!confirm('Replace the saved analysis for this clip?'))return
 const item={...labSnapshot,saved:Date.now()}
 if(!saveDiary([...log.filter(x=>x.id!==labKey),item]))return auto?
  toast('Summary attached. Local diary could not be saved.'):warn('Could not save. Storage may be full.')
 labWrite='Saved to the local diary.'
 historyLab()
 if(!auto)renderResults()
}
labFields()
// Small bridge for the classic Track script. Never expose a clip or the diary.
globalThis.trackLab={filmMode,completedLabs,labEntries,launch:launchFromTrack,standalone:()=>{if(workoutQuickMode&&!job)quickMode(false)},busy:()=>!!job,cancelScan:()=>{if(job)cancel('')}}
