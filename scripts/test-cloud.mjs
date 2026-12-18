import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import test from 'node:test'

const source=name=>readFileSync('web/'+name+'.js','utf8')
const track=source('track'),app=source('app'),cloud=source('cloud'),coach=source('coach')
const plan={c:{days:3},week:1,checks:{},logs:{},tests:{},v:1}
const plain=value=>JSON.parse(JSON.stringify(value))

function device(active=plan,saved=[]){
 const store=new Map(),events={},elements={},calls=[],messages=[]
 const storage={
  limit:Infinity,
  getItem:key=>store.get(key)??null,
  removeItem:key=>store.delete(key),
  setItem(key,value){
   const next=new Map(store).set(key,value)
   if(this.fail===key||[...next.values()].join('').length>this.limit)throw Error('quota')
   store.set(key,value)
  }
 }
 for(const [key,value] of Object.entries({active,saved,cloud:{owner:'a',revision:1}})){
  storage.setItem('setform2-'+key,JSON.stringify(value))
 }
 const $=key=>['#review','#assessment'].includes(key)?null:elements[key]??={
  dataset:{},isConnected:true,open:false,close(){this.open=false}
 }
 const ctx=vm.createContext({
  $,localStorage:storage,AbortSignal,navigator:{onLine:false},defaults:{},goals:{push:{},pull:{}},
  document:{addEventListener(){},querySelectorAll:key=>[$(key)]},
  addEventListener:(key,fn)=>events[key]=fn,toast:t=>messages.push(t),
  setTimeout(){},clearTimeout(){},setInterval(){},controls(){},render(){},go(){},show(){},
  esc:String,label:()=> 'Plan',hasWork:()=>false,confirm:()=>true,
  fetch:async(url,options)=>{
   calls.push({url,body:options.body&&JSON.parse(options.body)})
   const [status,data]=ctx.respond(url,options)
   return {status,ok:status===200,json:async()=>data}
  },
  respond:()=>[200,{owner:'a',revision:2}]
 })
 ctx.window=ctx
 vm.runInContext(app.slice(app.indexOf('function read('),app.indexOf('const name='))+
  app.slice(app.indexOf('function archiveCurrent('),app.indexOf("$('#saved').onclick"))+
  track.slice(track.indexOf('function trackCommit('),track.indexOf('function renderTrackHome('))+
  coach.slice(coach.indexOf('function commitBlock('),coach.indexOf('function transitionFields('))+
  ';'+cloud.replace('paint();if(meta.owner)sync()',`
   window.api={sync,replace,canRefresh,combine,openCloud,localDoc,
    get meta(){return meta},get conflict(){return conflict},get state(){return state},get saved(){return saved}}
  `),ctx)
 ctx.navigator.onLine=true
 return {ctx,api:ctx.api,events,storage,store,calls,$,messages}
}

test('quota after plan save keeps upload pending',async()=>{
 const {ctx,storage,store,api,calls,$}=device()
 const next={...plan,week:2}
 storage.limit=[...store.values()].join('').length
 assert.equal(ctx.write('active',next),true)
 assert.deepEqual(plain(ctx.read('active')),next)
 assert.equal($('#cloudLabel').textContent,'Storage full · Export JSON')
 assert.equal(api.meta.dirty,true)
 storage.limit=Infinity
 await api.sync()
 assert.equal(calls[0].body.doc.active.week,2)
 assert.equal(api.meta.dirty,false)
})

test('full metadata storage retains uploaded revision without polling',async()=>{
 const {ctx,api,calls,storage,$}=device()
 ctx.write('active',{...plan,week:2})
 storage.fail='setform2-cloud'
 await api.sync()
 assert.equal(api.meta.revision,2)
 assert.equal(api.meta.dirty,false)
 assert.equal(ctx.read('cloud').revision,1)
 assert.equal($('#cloudLabel').textContent,'Storage full · Export JSON')
 await api.sync()
 assert.equal(calls.length,1)
 storage.fail=null
 await api.sync()
 assert.equal(ctx.read('cloud').revision,2)
 assert.equal(ctx.read('cloud').dirty,false)
 assert.equal(calls.length,1)
})

test('combine ignores timestamps and missing active plans',()=>{
 let tick=0
 const combine=new Function('date',cloud.slice(cloud.indexOf('function combine('),cloud.indexOf('async function openCloud'))+';return combine')(()=>++tick)
 const current={active:plan,saved:[]}
 const old={active:{...plan,week:3},saved:[]}
 const restored=combine(combine(old,current),current)
 assert.equal(tick,2)
 assert.equal(restored.saved.length,1)
 assert.match(restored.saved[0].title,/Other copy/)
 const copies={saved:[{title:'different',state:plan}]}
 assert.equal(combine(restored,copies).saved.length,1)
 assert.equal(combine(copies,copies).saved.length,1)
})

test('combine keeps first copy and distinct titles',()=>{
 const {api}=device()
 const a={saved:[{state:plan,title:'A',tag:1}]}
 const b={saved:[{state:plan,title:'B',tag:2}]}
 const result=api.combine(api.combine(a,b),a)
 assert.deepEqual(plain(result.saved),[{state:plan,title:'A / B',tag:1}])
 assert.equal(a.saved[0].title,'A')
})

test('persist, trackCommit and commitBlock match stored active JSON',()=>{
 const {ctx,api,storage}=device()
 const same=()=>assert.equal(JSON.stringify(api.state),storage.getItem('setform2-active'))
 delete api.state.v
 delete api.state.logs
 api.state.week='2'
 assert.equal(ctx.persist(),true)
 same()
 assert.equal(api.state.week,2)
 assert.equal(ctx.trackCommit({c:plan.c,week:'3'}),true)
 same()
 assert.equal(api.state.v,1)
 assert.equal(ctx.commitBlock({next:{c:plan.c,week:'4'}},false),true)
 same()
 assert.equal(api.state.week,4)
})

test('failed save and delete preserve the library',()=>{
 const original=[{title:'First',state:plan}]
 const {ctx,api,$,storage}=device(plan,original)
 storage.fail='setform2-saved'
 ctx.savePlan()
 $('#nickname').value='Second'
 $('#saving').onsubmit({preventDefault(){}})
 assert.deepEqual(plain(api.saved),original)
 ctx.library()
 const button=$('[data-del]')
 button.dataset.del='0'
 button.textContent='Delete'
 button.onclick()
 button.onclick()
 assert.deepEqual(plain(api.saved),original)
 assert.deepEqual(plain(ctx.read('saved')),original)
})

test('block save failure rolls back archive and keeps active plan',()=>{
 for(const finish of [false,true]){
  const {ctx,api,storage}=device()
  const prepared={next:{...plan,week:5},archive:plan}
  storage.fail='setform2-active'
  assert.equal(ctx.commitBlock(prepared,finish),false)
  assert.deepEqual(plain(api.saved),[])
  assert.deepEqual(plain(ctx.read('saved')),[])
  assert.equal(api.state.week,1)
  assert.equal(ctx.read('active').week,1)
  storage.fail=null
  assert.equal(ctx.commitBlock(prepared,finish),true)
  assert.equal(api.saved.length,finish?1:0)
  assert.equal(ctx.read('active').week,5)
 }
})

test('untouched active plan opens baseline assessment',()=>{
 const {ctx,api}=device({c:plan.c,week:1})
 assert.equal('legacy' in api.state,false)
 ctx.renderTrackHome=()=>{}
 let assessment
 ctx.assessment=(...args)=>{assessment=args}
 vm.runInContext(app.slice(app.indexOf('function render(){'),app.indexOf("$('#program').addEventListener('click'"))+';render()',ctx)
 assert.deepEqual(assessment,[0,false])
})

test('only library open marks a plan without tests legacy',()=>{
 const legacy={c:plan.c,week:4}
 const expected={...legacy,v:1,logs:{},checks:{}}
 const initial=device(legacy)
 assert.deepEqual(plain(initial.api.state),expected)
 const cloud=device()
 cloud.api.replace({active:legacy,saved:[]},{owner:'a',revision:4})
 assert.deepEqual(plain(cloud.api.state),expected)
 const library=device(plan,[{title:'Old',state:legacy}])
 library.ctx.library()
 library.$('[data-open]').dataset.open='0'
 library.$('[data-open]').onclick()
 assert.deepEqual(plain(library.api.state),{...expected,legacy:true})
 assert.equal(device({...legacy,checks:{done:true}}).api.state.logs,undefined)
})

test('normalizes saved plans and pauses 400 retries until edit',async()=>{
 const {ctx,api,calls,$}=device(plan,[{state:{c:plan.c,week:'4'}},{state:{}}])
 ctx.respond=()=>[400,{error:'Invalid saved[1]. Local copy kept.'}]
 ctx.write('active',{...plan,week:2})
 await api.sync()
 const old=calls[0].body.doc.saved[0].state
 assert.equal(old.week,4)
 assert.deepEqual(old.checks,{})
 assert.deepEqual(old.logs,{})
 await api.sync()
 assert.equal(calls.length,1)
 assert.match($('#cloudLabel').textContent,/saved\[1\]/)
 ctx.respond=()=>[200,{revision:2}]
 ctx.write('saved',[])
 await api.sync()
 assert.equal(calls.length,2)
 assert.equal(api.meta.dirty,false)
})

test('unversioned plans become v1 on device and upload',async()=>{
 const legacy={c:plan.c,week:2,checks:{},tests:{}}
 const {ctx,api,calls}=device(legacy)
 assert.equal(api.state.v,1)
 ctx.write('active',legacy)
 ctx.write('saved',[{state:legacy}])
 assert.equal(ctx.read('active').v,1)
 assert.equal(ctx.read('saved')[0].state.v,1)
 await api.sync()
 const doc=calls[0].body.doc
 assert.equal(doc.v,1)
 assert.equal(doc.active.v,1)
 assert.equal(doc.saved[0].state.v,1)
})

test('dirty upload advances revision',async()=>{
 const {ctx,api,calls}=device()
 ctx.write('active',{...plan,week:2})
 assert.equal(api.meta.dirty,true)
 await api.sync()
 assert.equal(calls[0].body.base,1)
 assert.equal(calls[0].body.doc.active.week,2)
 assert.equal(ctx.read('cloud').revision,2)
 assert.equal(api.meta.dirty,false)
})

for(const same of [true,false]){
 test(same?'409 adopts identical revision':'409 freezes automatic sync on divergence',async()=>{
  const {ctx,api,calls}=device()
  ctx.write('active',{...plan,week:2})
  ctx.respond=(url,options)=>options.body?[409,{error:'Newer version'}]:
   [200,{owner:'a',revision:3,doc:same?api.localDoc():{active:plan,saved:[]}}]
  await api.sync()
  assert.equal(api.conflict,!same)
  assert.equal(api.meta.revision,same?3:1)
  assert.equal(api.meta.dirty,!same)
  assert.equal(calls.length,2)
  if(!same){
   await api.sync()
   assert.equal(calls.length,2)
   assert.equal(ctx.read('active').week,2)
  }
 })
}

test('stale tab allows no-ops and blocks real writes',async()=>{
 const {ctx,events,api,calls}=device()
 events.storage({key:'setform2-active'})
 assert.equal(ctx.write('active',plan),true)
 assert.equal(ctx.write('saved',[]),true)
 assert.equal(ctx.write('active',{...plan,week:2}),false)
 assert.equal(ctx.write('saved',[{state:plan}]),false)
 assert.equal(ctx.read('active').week,1)
 assert.equal(ctx.read('saved').length,0)
 await api.sync()
 assert.equal(calls.length,0)
})

test('replace restores device and memory on partial failure',()=>{
 for(const key of ['setform2-saved','setform2-cloud']){
  for(const absent of [false,true]){
   const {api,store,storage}=device()
   if(absent)store.delete('setform2-active')
   const before=new Map(store)
   storage.fail=key
   assert.throws(()=>api.replace({active:{...plan,week:3},saved:[{state:plan}]},{owner:'a',revision:2}))
   assert.deepEqual(store,before)
   assert.equal(api.meta.revision,1)
   assert.equal(api.state.week,1)
   assert.equal(api.saved.length,0)
  }
 }
})

test('replace preserves original error and reports failed undo',()=>{
 const {api,storage}=device()
 const old=api.meta,original=new DOMException('Saved list full','QuotaExceededError')
 const set=storage.setItem.bind(storage)
 storage.setItem=(key,value)=>{
  if(key==='setform2-saved')throw original
  if(key==='setform2-active'&&JSON.parse(value).week===1)throw Error('Active restore blocked')
  set(key,value)
 }
 assert.throws(()=>api.replace({active:{...plan,week:2},saved:[{state:plan}]},{owner:'a',revision:2}),
  err=>err===original&&/Saved list full.*Undo failed: Active restore blocked/.test(err.message))
 assert.equal(api.meta,old)
 assert.equal(api.state.week,1)
})

test('replace rollback fits quota when active shrinks and saved grows',()=>{
 const {api,store,storage}=device({...plan,note:'x'.repeat(150)})
 const before=new Map(store)
 const saved=[{state:plan,title:'x'.repeat(60)}]
 const size=JSON.stringify(plan).length+JSON.stringify(saved).length+store.get('setform2-cloud').length
 storage.limit=Math.max(size,[...store.values()].join('').length)
 assert.throws(()=>api.replace({active:plan,saved},{owner:'a',revision:2,updated:'x'.repeat(100)}))
 assert.deepEqual(store,before)
})

test('canRefresh protects open dialog and tracker',async()=>{
 for(const id of ['#dialog','#track']){
  const {api,$,calls}=device()
  assert.equal(api.canRefresh(),true)
  $(id).open=true
  assert.equal(api.canRefresh(),false)
  await api.sync()
  assert.deepEqual(calls.map(c=>c.url),['/api/storage?head'])
  assert.equal(api.meta.revision,1)
 }
})

test('restore keeps one Other copy across cloud and device',async()=>{
 const {api,ctx,$,calls}=device()
 ctx.respond=(url,options)=>{
  if(options.body)return [200,{owner:'a',revision:3}]
  if(url.endsWith('?history'))return [200,{versions:[{revision:1,updated:1}]}]
  const active=url.endsWith('?revision=1')?{...plan,week:4}:plan
  return [200,{owner:'a',revision:2,updated:2,doc:{active,saved:[]}}]
 }
 await api.openCloud()
 await $('#rev1').onclick()
 const {doc}=calls.at(-1).body
 assert.equal(doc.active.week,4)
 assert.equal(doc.saved.length,1)
 assert.match(doc.saved[0].title,/Other copy/)
 assert.equal(api.saved.length,1)
 assert.equal(api.saved[0].state.week,1)
 assert.equal(api.meta.revision,3)
})
