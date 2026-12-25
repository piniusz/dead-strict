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
const active={athleteMemory:{trials:[{start:5,outcome:'Improved'}],irritants:['Elbow']},c:{kg:99},checks:{},week:1,logs:{'1-0-0':{actual:'4,3,2',during:{date:'2026-10-20',side:'Left',discomfort:'2'},morning:{date:'2026-10-21',response:'ok'},joints:'ok',complete:'yes',form:'yes',snapshot:{n:'Box HSPU'}}},tests:{1:{press:{max:7}}},links:{1:{id:'xyz',name:'Setform'}},weighIns:{3:81,4:82},weighDates:{4:'2026-10-22'},endedVisits:[{week:1,day:0,reason:'Time',date:'2026-10-20'}],measurements:{3:{arm:40},4:{kg:83}}}
const doc={v:1,active,saved:[{title:'First',state:active}]}
const save=(base,doc2=doc,user='one')=>call(user,{base,account,doc:doc2})
assert.equal((await save(0,doc,'two')).status,403)
// Missing document version defaults to v1
assert.equal((await save(0,{active,saved:doc.saved})).status,200)
assert.deepEqual((await get()).doc,doc)
assert.equal((await get('two')).doc,null)
assert.equal((await save(0)).status,409)
assert.equal((await save(1,{active:null})).status,400)
// Indexed saved-plan validation
const invalidSaved=await save(1,{active,saved:[...doc.saved,{state:{week:1,checks:{}}}]})
assert.equal(invalidSaved.status,400)
assert.match((await invalidSaved.json()).error,/saved\[1\]/)
const wins=await Promise.all([save(1),save(1)])
assert.deepEqual(wins.map(w=>w.status).sort(),[200,409])
assert.equal((await get('one','?head')).revision,2)
assert.deepEqual((await get('one','?revision=1')).doc,doc)
for(let i=2;i<23;i++)assert.equal((await save(i)).status,200)
// Positive revision validation
for(const value of ['','0','-1','1.2','abc','Infinity','9007199254740992']){
 assert.equal((await call('one',null,'?revision='+value)).status,400)
}
assert.equal((await get('one','?history')).versions.length,20)
assert.equal((await call('one',null,'?revision=1')).status,404)
// Projection contents and same-week measurement precedence
const expected={
 athlete_profile:{current:active.c},
 training_cycles:{active:{week:1},0:{title:'First',week:1}},
 training_blocks:{1:{start:1,review:{},decisions:[],interventions:[]}},
 strength_tests:{'1-press':{week:1,movement:'press',max:7}},
 workouts:{'1-0':{visits:active.endedVisits,entries:{'1-0-0':{checked:false,movement:'Box HSPU'}}}},
 exercise_logs:active.logs,
 recovery_logs:{'1-0-0':{movement:'Box HSPU',joints:'ok',form:'yes',during:active.logs['1-0-0'].during,morning:active.logs['1-0-0'].morning}},
 liftosaur_links:active.links,
 body_measurements:{3:{kg:81,arm:40,programmingKg:81},4:{kg:83,programmingKg:82,effective:'2026-10-22'}}
}
for(const [table,rows] of Object.entries(expected)){
 const stored=DB.prepare('SELECT slot,details FROM '+table+' WHERE owner=?').bind(account).all().results
 assert.deepEqual(Object.fromEntries(stored.map(r=>[r.slot,JSON.parse(r.details)])),rows,table)
}
// Invalid body and sparse test batches
for(const body of ['null','[]','"x"','{']){
 const request=new Request('https://localhost/api/storage',{method:'PUT',body,
  headers:{'X-Setform':'plans','Content-Type':'application/json','oai-authenticated-user-id':'one'}})
 assert.equal((await site.fetch(request,{DB})).status,400)
}
const sparse={...doc,active:{...active,tests:{1:null,2:'invalid',3:[],4:{press:{max:7}}}}}
assert.equal((await save(23,sparse)).status,200)
assert.deepEqual((await get()).doc,sparse)
assert.deepEqual(DB.prepare('SELECT slot FROM strength_tests').all().results.map(r=>r.slot),['4-press'])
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
