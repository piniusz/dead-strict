import assert from 'node:assert/strict'
import {localDB} from './local-db.mjs'
import site from '../dist/server/index.js'
import fs from 'node:fs'
import vm from 'node:vm'
const DB=localDB()
const call=(uid,body,query='')=>site.fetch(new Request('https://localhost/api/storage'+query,{method:body?'PUT':'GET',headers:{'X-Setform':'plans','Content-Type':'application/json',...(uid?{'oai-authenticated-user-id':uid}:{})},body:body?JSON.stringify(body):undefined}),{DB})
const get=async(user='one',query='')=>(await call(user,null,query)).json()
assert.equal((await call(null)).status,401)
assert.equal((await get(null,'/health')).ready,true)
const account=(await get()).owner
const active={athleteMemory:{trials:[{start:5,outcome:'Improved'}],irritants:['Elbow']},c:{kg:99},checks:{},week:1,logs:{'1-0-0':{actual:'4,3,2',joints:'ok',complete:'yes',form:'yes',snapshot:{n:'Box HSPU'}}},tests:{1:{press:{max:7}}},links:{1:{id:'xyz',name:'Setform'}},measurements:{1:{arm:42}}}
const doc={active,saved:[{title:'First',state:active}]}
const save=(base,doc2=doc,user='one')=>call(user,{base,account,doc:doc2})
assert.equal((await save(0,doc,'two')).status,403)
assert.equal((await save(0)).status,200)
assert.deepEqual((await get()).doc,doc)
assert.equal((await get('two')).doc,null)
assert.equal((await save(0)).status,409)
assert.equal((await save(1,{active:null})).status,400)
const wins=await Promise.all([save(1),save(1)])
assert.deepEqual(wins.map(w=>w.status).sort(),[200,409])
assert.equal((await get('one','?head')).revision,2)
assert.deepEqual((await get('one','?revision=1')).doc,doc)
for(let i=2;i<23;i++)assert.equal((await save(i)).status,200)
assert.equal((await get('one','?history')).versions.length,20)
assert.equal((await call('one',null,'?revision=1')).status,404)
for(const name of ['exercise_logs','recovery_logs','training_blocks','body_measurements','strength_tests','athlete_profile','workouts','liftosaur_links'])assert.equal(DB.prepare('SELECT count(*) n FROM '+name).first().n,1)
console.log('Verified migration, account boundaries, concurrent writes, rollback, revisions and projections')
const source=f=>fs.readFileSync('web/'+f+'.js','utf8')
const stats=new Function(source('engine')+source('navigation')+source('review').split("$('#insights')")[0]+';return blockStats')()
assert.equal(stats(active,1)[0].reps,9)
assert.equal(stats(active,1)[0].progress,1)
const events={},assets=new Map(),cache={put:(u,r)=>assets.set(u,r),match:u=>assets.get(u)}
let offline=false
const context={self:{addEventListener:(k,fn)=>events[k]=fn},location:{origin:'https://localhost'},caches:{open:()=>cache},fetch:async path=>{if(offline)throw Error();return site.fetch(new Request('https://localhost'+path),{})},URL,Response}
vm.runInNewContext(source('sw'),context)
let pending;events.install({waitUntil:p=>pending=p});await pending
assert.match(await assets.get('/').clone().text(),/<link rel="manifest" [^>]*crossorigin="use-credentials"/)
const manifestResponse=assets.get('/manifest.webmanifest')
assert.match(manifestResponse.headers.get('content-type'),/application\/manifest\+json/)
const manifest=await manifestResponse.clone().json()
assert.equal(manifest.display,'standalone')
for(const size of [192,512]){
 const icon=manifest.icons.find(i=>i.sizes===size+'x'+size)
 const png=Buffer.from(await assets.get(icon.src).clone().arrayBuffer())
 assert.equal(png.readUInt32BE(16),size)
 assert.equal(png.readUInt32BE(20),size)
}
offline=true
for(const path of ['/','/review.js','/app.js','/navigation.js','/lab-motion.js','/lab-study.js','/lab.js','/lab.css','/icon192.png']){
 events.fetch({request:new Request('https://localhost'+path),respondWith:v=>pending=v});const res=await pending
 assert.equal(res.status,200)
}
for(const path of ['/api/storage','/api/liftosaur'])assert.equal(events.fetch({request:new Request('https://localhost'+path),respondWith:()=>assert.fail()}),undefined)
console.log('Verified training review, offline asset fallback and exclusion of account data from service worker')
