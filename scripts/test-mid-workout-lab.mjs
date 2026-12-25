import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {offerAttachment,filmMode,completedLabs,labEntries,studyDefaults,compactLab} from '../web/lab-attachment.js'
import {readDiary,saveDiary} from '../web/lab-study.js'
const source=k=>readFileSync('web/'+k+'.js','utf8')
const lab=source('lab')
const code=['engine','workouts','sync','pathways','coach','integrations','track'].map(source).join('\n')
const fixture=readFileSync('scripts/test-coaching.cjs','utf8').split('function fixture')[1].split('function record')[0]
const scan={mode:'wall',direction:'target',depth:12,hands:0,intent:'work',date:'2026-09-04',count:2,loss:20,reps:[{up:.8},{up:1}],
  prediction:{range:[1,3]},rating:0,id:'private-clip'}
const node=tag=>({tag,children:[],dataset:{},style:{setProperty(){}},classList:{toggle(){}},
  append(n){this.children.push(n)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v},
  scrollIntoView(){},dispatchEvent(){},scrollTop:0,showModal(){this.open=true},close(){this.open=false},
  getBoundingClientRect(){return {top:150,bottom:40}},querySelector(key){return this[key]??=node(key)}})
const elements={}
const $=key=>key==='#track input:invalid'?null:elements[key]??=node(key)
globalThis.document={createElement:node,addEventListener(){}}
const all=n=>[n,...n.children.flatMap(all)]
const tap=(root,label)=>{
 const b=all(root).find(n=>n.tag==='button'&&n.textContent===label)
 assert.ok(b,label);b.onclick({stopPropagation(){}})
}
const click=action=>({target:{closest:()=>({dataset:{do:action},closest:key=>({dataset:{card:'0',row:'0'}})})}})
const box={id:'1-1-0',x:{n:'Box HSPU',model:{key:'box-strength-22'},boxSetup:'x'.repeat(60)},
  val:0,rows:[{value:3,done:true},{value:5,done:true},{value:0}],f:{pain:true}}
assert.deepEqual(studyDefaults(box,scan.date,98),{mode:'box',depth:'22',load:5,variation:'x'.repeat(45),
 date:scan.date,bw:98,symptoms:true})
for(const x of [{rehab:true},{returning:true},{returnOnly:true},{modification:'bridge'},{n:'Ring row'}])
 assert.equal(filmMode({...box,x:{...box.x,...x}}),null)
assert.equal(filmMode({...box,b:{}}),null)
assert.equal(filmMode({...box,id:null}),null)
for(const [n,mode] of [['Weighted chin-up','chin'],['Strict pull-up','pull'],['Full-ROM wall HSPU','wall']])
 assert.equal(filmMode({...box,x:{n}}),mode)

// A partially completed card only asks for RIR on visible Track fields.
function blankRir(done,f,total=3){
 const card={...box,f,rows:Array.from({length:total},(_,i)=>({done:i<done}))}
 let blank
 offerAttachment(node('div'),{...scan,mode:'box'},()=>({logs:{}}),undefined,{
  active:{cards:[card],date:scan.date},nudge:value=>blank=value})
 return blank
}
assert.equal(blankRir(1,{first:'3'}),false)
assert.equal(blankRir(1,{first:''}),true)
assert.equal(blankRir(2,{first:'3',last:''}),false)
assert.equal(blankRir(2,{first:'3',early:true}),true)
assert.equal(blankRir(3,{first:'3',last:''}),true)
assert.equal(blankRir(3,{first:'3',last:'1'}),false)
assert.equal(blankRir(1,{first:'2'},1),false)
assert.equal(blankRir(1,{first:'2',early:true}),false)

// The launched card wins ties, and saved logs remain separately selectable.
{
 const root=node('div')
 const card={...box,id:'1-2-0',rows:[{done:true,value:0}]}
 const plan={logs:{old:{snapshot:{n:box.x.n},actual:'3',workoutDate:scan.date}}}
 let chosen=null,saves=0
 const active={cards:[box,card],date:scan.date,cardId:card.id,
   attach(c,row,l){assert.equal(c,card);assert.equal(row,card.rows[0]);assert.equal(l.setIndex,1);return true},
   back:c=>{chosen=c}}
 offerAttachment(root,{...scan,mode:'box'},()=>plan,()=>assert.fail('wrong target'),
   {active,onAttach:()=>saves++})
 assert.equal(root.children[0].className,'labActive')
 assert.ok(all(root).some(n=>n.textContent==='Attach to a saved workout'))
 tap(root,'Attach to Set 1 & back to Track')
 assert.equal(chosen,card)
 assert.equal(saves,1)
}
// Run production Track handlers with a deterministic clock and JSON draft store.
const track=new Function('window','$','assert',code+'\nfunction fixture'+fixture+'\n'+`
let state=fixture({pull:'none',rehab:false},4),stored=null,signals=0,clock=null,recap='',dayPick=null
let allow=true,promptText='',audioTaps=0
const confirm=message=>{promptText=message;return allow}
const localDate=()=>'2026-09-04',esc=String,render=()=>{},toast=()=>{}
const alert=m=>assert.fail(m),show=(title,html)=>{recap=html}
const localStorage={removeItem:k=>{assert.equal(k,'setform2-live-workout');stored=null}}
const read=()=>stored&&JSON.parse(stored),write=(k,v)=>{assert.equal(k,liveKey);stored=JSON.stringify(v);return true}
const persist=next=>{state=next;return true}
const setInterval=fn=>{assert.equal(clock,null);clock=fn;return 1},clearInterval=()=>{clock=null}
const navigateTo=view=>trackLabPage(view==='lab')
trackScreen=()=>{}
trackSignal=()=>signals++
enableTrackAudio=()=>audioTaps++
return {start:()=>startTrack(1,0),click:trackClick,context:workoutLabContext,lab:trackLabPage,
 set allow(value){allow=value},get prompt(){return promptText},get audioTaps(){return audioTaps},
 get card(){return live.cards[0]},get current(){return live},get saved(){return state},
 get draft(){return read()},get recap(){return recap},get clock(){return clock},get signals(){return signals},
 feedback:()=>trackFeedback(live.cards[0],localDate()),morning:()=>morningResult(state,'2026-09-03'),
 reload(){stopTrackClock();live=null;startTrack(1,0,true)},
 redo(){drawTrack();saveLive()}
}`)({addEventListener(){}},$,assert)
let launched,attached=0,hint
const selection=new WeakMap()
globalThis.trackLab={busy:()=>false,filmMode,completedLabs,labEntries,launch:(...args)=>{launched=studyDefaults(...args)}}
const display=()=>{
 const root=node('div')
 offerAttachment(root,scan,()=>track.saved,()=>assert.fail('unexpected plan write'),{
  active:track.context(),selection,onAttach:()=>attached++,nudge:value=>hint=value})
 return root
}
const act=name=>track.click(click(name))
const rest=name=>$('#labWorkout').onclick(click(name))
const now=Date.now
let time=10000
Date.now=()=>time
track.start()
for(const row of track.card.rows)row.setup={direction:'Raised target',handHeight:0}
track.redo()
assert.ok($('#track').innerHTML.includes('Form Lab'))
assert.equal(($('#track').innerHTML.match(/data-do="lab"/g)||[]).length,1)
act('lab')
assert.equal($('#track').open,false)
assert.equal(launched.mode,'wall')
assert.equal(launched.bw,100)
assert.equal(launched.depth,12)
assert.equal(launched.date,scan.date)
let host=display()
assert.ok(all(host).some(n=>n.textContent==='Check off a completed set in Track first to attach'))
tap(host,'Back to Track')
assert.ok(!track.card.rows.some(r=>r.done))
act('done')
const end=time+track.current.rest.seconds*1000
act('lab')
const tapsBefore=track.audioTaps
rest('less')
assert.equal(track.audioTaps,tapsBefore+1)
rest('more')
time=end-500
track.clock()
assert.equal($('#labRest').querySelector('b').textContent,'Rest 0:01')
time=end
track.clock()
time+=1000
track.clock()
assert.equal(track.signals,1)
assert.equal($('#labRest').querySelector('b').textContent,'Over +0:01')
host=display()
assert.equal(hint,true)
tap(host,'Attach to Set 1 & back to Track')
assert.equal(attached,1)
assert.ok($('#track').open && $('#track').scrollTop>0)
assert.deepEqual(track.card.f,{})
assert.match($('#track').innerHTML,/S1 · 20% loss/)
assert.doesNotMatch(track.draft.cards[0].rows[0].lab.recordedAt,/private/)
track.reload()
assert.equal(track.card.rows[0].lab.setIndex,1)
act('lab')
track.clock()
assert.equal(track.signals,1)
rest('skip')
assert.equal(track.current.rest,null)
assert.ok($('#labRest').hidden)
tap(display(),'Replace Set 1 & back to Track')
assert.equal(attached,2)
const card=track.card
card.rows[1].done=card.rows[2].done=true
card.f.first='4';card.f.last='0'
track.redo()
act('back')
assert.equal(track.clock,null)
track.lab(true) // direct tab from a saved draft
host=display()
assert.equal(hint,false)
assert.ok(all(host).some(n=>n.textContent==='Set 1 ✓'))
tap(host,'Set 1 ✓')
host=display() // rating or replay redraw
assert.ok(all(host).some(n=>n.textContent==='Replace Set 1 & back to Track'))
tap(host,'Set 3')
scan.loss=42
tap(host,'Attach to Set 3 & back to Track')
assert.deepEqual(track.card.f,{first:'4',last:'0'})
assert.deepEqual(track.feedback().labs.map(l=>[l.setIndex,l.paceLoss]),[[1,20],[3,42]])
assert.equal(track.feedback().firstRir,'4')
assert.equal(track.feedback().lastRir,'0')
act('done') // uncheck first
assert.deepEqual(track.feedback().labs.map(l=>l.setIndex),[2])
track.card.rows[1].done=false
assert.deepEqual(track.feedback().labs.map(l=>l.setIndex),[1])
track.card.rows[1].done=true
act('done')
act('add')
assert.ok(!track.card.rows.at(-1).lab)
act('remove')
while(track.card.rows.length>3)act('remove')
act('remove')
assert.deepEqual(track.feedback().labs.map(l=>l.setIndex),[1])
const beforeDetach=track.draft
track.allow=false
act('detach:0')
assert.equal(track.prompt,'Remove Lab summary for set 1?')
assert.deepEqual(track.draft,beforeDetach)
assert.ok(track.card.rows[0].lab)
track.allow=true
act('detach:0')
assert.ok(!track.draft.cards[0].rows[0].lab)
assert.ok(!track.feedback().labs)
act('lab')
tap(display(),'Attach to Set 2 & back to Track')
act('discard')
assert.equal(track.clock,null)
assert.equal(track.draft,null)
assert.deepEqual(track.saved.logs,{})
assert.equal(track.context(),undefined)
track.start()
for(const row of track.card.rows)row.setup={direction:'Raised target',handHeight:0}
track.redo()
act('done')
act('lab')
const stale=display()
rest('back')
act('lab')
tap(stale,'Attach to Set 1 & back to Track')
assert.ok(!track.card.rows[0].lab)
tap(display(),'Attach to Set 1 & back to Track')
track.current.date='2026-09-03'
act('finish')
assert.match(track.recap,/S1 · 42% loss/)
const logged=track.saved.logs['1-0-0']
assert.equal(logged.firstRir,'')
assert.equal(logged.lastRir,'')
assert.deepEqual(track.morning().logs['1-0-0'].labs,logged.labs)
assert.equal(track.draft,null)
Date.now=now

// Exercise the actual launch and diary callbacks with an isolated device store.
const diary=new Map()
globalThis.localStorage={getItem:k=>diary.get(k),setItem:(k,v)=>diary.set(k,v)}
const launch=lab.slice(lab.indexOf('let attached=false'),lab.indexOf('function clear(){'))
const commit=lab.slice(lab.indexOf('function commitStudy('),lab.lastIndexOf('labFields()'))
const session=new Function('q','studyDefaults','readDiary','saveDiary','scan',`
const mode=q('#labMode'),labKey=scan.id
const pull=()=>['pull','chin'].includes(mode.value),sec=String
let workoutQuickMode=false,ready=true,summary=null,from=0,to=2
${lab.slice(lab.indexOf('function layout()'),lab.indexOf('function release()'))}
${lab.slice(lab.indexOf("q('#labAnalyze').onclick=async"),lab.indexOf(' freshStudy()'))}
}

let url='blob:private',job=null,rating=null,labWrite='',clears=0
let labSnapshot={...scan,rating:null}
const clear=()=>{url='';clears++;attached=false},historyLab=()=>{},renderResults=()=>{}
const confirm=()=>{throw Error('Unexpected confirmation')},warn=m=>{q('#labError').textContent=m}
${launch}
${commit}
return {launch:launchFromTrack,attach:attachedScan,set job(x){job=x},get clears(){return clears},
 standalone:()=>quickMode(false),busy:()=>!!job,setupLine,
 set clip(value){url=value;attached=false;layout()},
 set rating(n){rating=n;labSnapshot.rating=n},get url(){return url}}
`)($,studyDefaults,readDiary,saveDiary,scan)
const details=$('#labDetails'),analyze=$('#labAnalyze')
analyze.after=el=>{assert.equal(el,details);details.position='after analyze'}
$('#labInputs').before=el=>{assert.equal(el,details);details.position='before inputs'}
$('#labMode').selectedOptions=[{textContent:'Box HSPU'}]
$('#studyIntent').selectedOptions=[{textContent:'Working set'}]
session.launch(box,scan.date,98)
assert.equal(session.url,'blob:private')
session.attach()
assert.deepEqual(readDiary(),[])
session.job={}
session.launch(box,scan.date,98)
assert.equal(session.clears,0)
session.job=null
session.launch(box,scan.date,98)
assert.equal(session.clears,1)
for(const [field,value] of Object.entries({labMode:'box',studyDate:scan.date,studyIntent:'work',
  studyBw:98,studyDepth:'22',studyLoad:5,studyVariation:'x'.repeat(45)}))assert.equal($('#'+field).value,value)
assert.equal($('#studySymptoms').checked,true)
session.rating=0
session.attach()
assert.equal(readDiary().length,1)
session.rating=2
session.attach()
assert.equal(readDiary().length,1)
assert.equal(readDiary()[0].rating,2)
session.rating=null
session.attach()
assert.equal(readDiary()[0].rating,2)
// Direct dock entry from a stored draft. Resting filmable card wins over the first card.
globalThis.trackLab=Object.assign(session,{filmMode,completedLabs,labEntries})
session.clip=''
track.lab(true)
assert.equal(details.open,true)
assert.equal(details.position,'before inputs')
delete track.saved.logs['1-0-0'] // Reopen the fictional Wall slot for a two-card workout.
track.start()
track.current.cards.push(structuredClone(box))
track.current.rest={i:track.current.cards.length-1,startedAt:Date.now(),seconds:120}
track.card.f.first='3'
track.card.f.last='1'
track.redo()
track.lab(true)
track.lab(false)
$('#studyDepth').value=''
track.lab(true)
for(const [field,value] of Object.entries({labMode:'box',studyDate:scan.date,studyIntent:'work',
  studyBw:100,studyDepth:'22',studyLoad:5,studyVariation:'x'.repeat(45)}))assert.equal($('#'+field).value,value)
assert.equal($('#studySymptoms').checked,true)
assert.equal(details.open,false)
assert.equal(details.position,'after analyze')
assert.equal($('#labImport').hidden,false)
assert.match($('#labSetupLine').textContent,/Imported from workout · Box HSPU · 22 cm deficit · \+5 kg · BW 100 kg/)
assert.equal($('#labInputs').hidden,false)
session.clip='blob:keep'
assert.equal(analyze.hidden,false)
assert.equal(analyze.disabled,false)
const wall=track.card.x.n,pills=$('#labCards')
session.job={}
tap(pills,wall)
assert.equal($('#labMode').value,'box')
assert.equal(track.draft.labCardId,undefined)
session.job=null
tap(pills,wall)
assert.equal(track.draft.labCardId,track.card.id)
assert.equal($('#labMode').value,'wall')
assert.equal($('#studyDepth').value,12)
assert.equal($('#studySymptoms').checked,false)
assert.equal(track.draft.cards[0].f.first,'3')
assert.equal(track.draft.cards[0].f.last,'1')
assert.equal(session.url,'blob:keep')
$('#studyDepth').value='10'
session.setupLine()
assert.match($('#labSetupLine').textContent,/10 cm target/)
track.lab(false)
track.lab(true)
assert.equal($('#studyDepth').value,'10')
tap(pills,'Box HSPU')
assert.equal(track.draft.labCardId,box.id)
assert.equal($('#studyDepth').value,'22')
details.querySelectorAll=()=>[]
for(const key of ['#studyDepth','#studyLoad']){
 const field=$(key),old=field.value
 let focused=false
 field.value=''
 field.focus=()=>{assert.equal(details.open,true);focused=true}
 details.open=false
 await analyze.onclick()
 assert.match($('#labError').textContent,/Enter /)
 assert.equal(focused,true)
 field.value=old
}
details.open=false
let reported=false
details.querySelectorAll=()=>[{checkValidity:()=>false,reportValidity:()=>{assert.equal(details.open,true);reported=true}}]
await analyze.onclick()
assert.equal(reported,true)
track.lab(false)
assert.ok(lab.indexOf('id="labAttach"')<lab.indexOf('class="labList"'))
assert.match(lab,/const showRir=rating!==null\|\|reveal/)
assert.match(lab,/hidden=!blank\|\|showRir\|\|!estimate/)
const html=readFileSync('web/index.html','utf8')
assert.doesNotMatch(html,/<script(?![^>]* src=)|\son\w+\s*=/i)
const assets=readdirSync('web').filter(f=>/\.(js|css)$/.test(f)&&f!=='sw.js')
for(const name of assets)assert.ok(source('sw').includes("'/"+name+"'"),name)
console.log('Mid-workout Lab passed — draft rows, timer, launch, saved sets, recap, cancellation, diary and offline assets:',assets.length)
