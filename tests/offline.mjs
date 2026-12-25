// An in-memory CacheStorage and mocked network, no browser or account needed.
import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'
const code=fs.readFileSync('web/sw.js','utf8')
const db=new Map(),origin='https://unit-test.invalid'
const cache={
 async open(k){if(!db.has(k))db.set(k,new Map())
  const rows=db.get(k)
  return {async keys(){return [...rows.keys()].map(k=>({url:new URL(k,origin).href}))},async put(k,r){rows.set(k,r.clone())},async match(k){return rows.get(k)?.clone()},async delete(k){return rows.delete(k)}}},
 async keys(){return [...db.keys()]},async delete(k){return db.delete(k)}
}
function worker(build){
 const listeners={},log=[]
 let mode='ok',skipped=''
 const ctx={URL,Response,AbortSignal,AbortController,location:{origin},caches:cache,
  self:{clients:{async claim(){}},addEventListener(k,f){listeners[k]=f}},
  setTimeout(f,time){assert.equal(time,2600);return setTimeout(f,35)},clearTimeout,
  async fetch(input,{signal}={}){
   const path=typeof input==='string'?input:new URL(input.url).pathname
   log.push(path)
   if(mode==='stall')return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true}))
   if(mode==='offline'||path===skipped)throw Error('offline')
   if(mode==='redirect')return Response.redirect(origin+'/login',302)
   if(mode==='html')return new Response('<html>sign in</html>',{headers:{'content-type':'text/html'}})
   if(Number(mode))return new Response('denied',{status:+mode})
   return new Response(path==='/'?'<div id="cloudLabel">'+build+'</div>':build+path)
  }}
 vm.runInNewContext(code.replace('__BUILD__',build),ctx)
 const life=event=>{let done;listeners[event]({waitUntil(p){done=p}});return done}
 const read=async()=>{let done,v;listeners.message({data:{type:'readiness'},ports:[{postMessage(x){v=x}}],waitUntil(p){done=p}});await done;return v}
 const request=(path='/',method='GET')=>{
  let result
  listeners.fetch({request:{url:new URL(path,origin).href,method},respondWith(p){result=p}})
  return result
 }
 return {life,read,request,log,mode:v=>mode=v,skip:v=>skipped=v}
}
const old=worker('A')
await old.life('install')
await old.life('activate')
const start=await old.read()
assert.ok(start.total>=40&&start.total===start.count&&start.complete&&!start.locked)
assert.equal(start.version,'setform-A')
assert.equal(old.request('/api/storage'),undefined)
assert.equal(old.request('/api/storage','PUT'),undefined)
assert.equal(old.request('/sync'),undefined)
assert.equal(old.request('https://outside.invalid/app.js'),undefined)
assert.equal(old.request('/','POST'),undefined)
old.mode('stall')
assert.equal(await (await old.request('/app.js')).text(),'A/app.js')
assert.match(await (await old.request()).text(),/cloudLabel/)
old.mode(503)
assert.equal((await old.request()).status,200)
for(const denied of [401,403,407,'redirect','html']){
 old.mode(denied)
 const bad=await old.request()
 assert.doesNotMatch(await bad.text(),/cloudLabel/)
 assert.ok((await old.read()).locked)
 old.mode('offline')
 assert.equal((await old.request()).status,403)
 assert.equal((await old.request('/app.js')).status,403)
 old.mode('ok')
 assert.equal((await old.request('/app.js')).status,403)
 assert.equal((await old.request()).status,200)
 assert.equal((await old.read()).locked,false)
}
const other=worker('B')
other.skip('/app.js')
await assert.rejects(other.life('install'))
assert.equal((await other.read()).complete,false)
assert.equal((await old.read()).complete,true)
old.mode('offline')
assert.equal(await (await old.request('/app.js')).text(),'A/app.js')
other.skip('')
await other.life('install')
assert.equal((await other.read()).complete,true)
old.mode(403)
assert.equal((await old.request()).status,403)
await other.life('activate')
other.mode('offline')
assert.equal((await other.request()).status,403)
assert.equal((await other.request('/session-ui.js')).status,403)
assert.equal((await other.read()).locked,true)
other.mode('ok')
assert.equal((await other.request()).status,200)
assert.equal((await other.read()).locked,false)
assert.equal(db.has('setform-A'),false)
other.mode('offline')
assert.equal(await (await other.request('/app.js')).text(),'B/app.js')
db.get('setform-B').delete('/session-ui.js')
assert.equal((await other.read()).complete,false)
assert.equal((await other.request('/app.js')).type,'error')
console.log('Offline cache passed · stalled requests, lockout, sign-in, API isolation, incomplete install and missing files')
