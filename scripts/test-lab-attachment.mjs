import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compactLab,validLab,offerAttachment,labEntries} from '../web/lab-attachment.js'
import {reviewModel,reviewHTML} from '../web/learning-review.js'
import {fixture} from './shadow-fixture.mjs'
import {outcomeLedger,fatigueReport} from './learning-node.mjs'

const source=file=>readFileSync('web/'+file+'.js','utf8')
const bindings=source('learning-ui').match(/const rules=({[^}]+})/)[1]
const {rules,defaults,plan,feedbackRecord}=new Function(source('engine')+'\n'+source('integrations')+
  '\nreturn {rules:'+bindings+',defaults,plan,feedbackRecord}')()
const original={...fixture(),week:8,checks:{},tests:{1:{}},c:{...defaults,kg:100,pull:'none',rehab:false}}
const id='7-2-0', log=original.logs[id]
const scan={mode:'box',intent:'work',date:log.workoutDate,count:3,loss:50,rating:5,
  video:new Blob(['PRIVATE']),id:'PRIVATE',variation:'PRIVATE',prediction:{range:[0,1]},
  reps:[{up:.75,zone:'Bottom',stall:0},{up:1,zone:'Middle',stall:.45,grinder:true},
    {up:1.5,zone:'Top',stall:0,joints:'PRIVATE'},{up:2,zone:'Top',stall:.8}]}
const lab=compactLab(scan,2)
assert.deepEqual(lab,{ascentTimes:[.75,1,1.5],paceLoss:50,stallThird:'middle',grinder:true,
  setIndex:2,labRirRange:[0,1],recordedAt:lab.recordedAt,mode:'press'})
assert.ok(validLab(lab)&&JSON.stringify(lab).length<300)
for(const up of [0,-1,Infinity,NaN,'2'])assert.equal(compactLab({...scan,reps:[{up}],count:1},1),null)
for(const patch of [{count:0},{count:5},{loss:Infinity},{mode:'other'},{prediction:{range:[3,1]}}])
  assert.equal(compactLab({...scan,...patch},1),null)
const single=compactLab({...scan,mode:'chin',count:1,loss:null,prediction:{}},1)
assert.equal(single.mode,'pull')
assert.equal(single.stallThird,null)
assert.equal(single.paceLoss,null)
assert.equal(single.labRirRange,null)
assert.equal(single.grinder,false)
assert.equal(compactLab(scan,0),null)

const node=tag=>({tag,children:[],append(child){this.children.push(child)},setAttribute(k,v){this[k]=v}})
globalThis.document={createElement:node}
let current=original,writes=0
function buttons(sample=scan,save=next=>{writes++;current=next;return true}){
  const host=node('div')
  offerAttachment(host,sample,()=>current,save)
  return host.children.flatMap(n=>n.children).filter(n=>n.tag==='button')
}
for(const patch of [{intent:'test'},{mode:'chin'},{date:'2020-01-01'},{count:0}])
  assert.equal(buttons({...scan,...patch}).length,0)
const tap=b=>b.onclick({stopPropagation(){}})
const stale=buttons()
current=structuredClone(original)
tap(stale[1])
tap(buttons(scan,()=>false)[1])
assert.equal(writes,0)
assert.deepEqual(current,original)
assert.deepEqual(buttons().map(b=>b.textContent),['Set 1','Set 2','Set 3'])
tap(buttons()[1])
assert.equal(writes,1)
const saved=current.logs[id]
assert.deepEqual(saved,{...log,labs:[{...lab,recordedAt:saved.updatedAt}],updatedAt:saved.updatedAt})
assert.ok(!log.lab)
assert.deepEqual(feedbackRecord({}, {notes:'edit'},saved).labs,saved.labs)
const legacy={...log,lab}
assert.deepEqual(labEntries(legacy),[lab])
assert.deepEqual(feedbackRecord({}, {},legacy).lab,lab)
const both={...legacy,labs:[{...lab,setIndex:3,video:'PRIVATE'},{...lab,paceLoss:25},null,{...lab,setIndex:1}]}
assert.deepEqual(labEntries(both).map(l=>[l.setIndex,l.paceLoss]),[[1,50],[2,25],[3,50]])
assert.doesNotMatch(JSON.stringify(labEntries(both)),/PRIVATE/)
assert.deepEqual(feedbackRecord({}, {},both).labs,both.labs)
assert.deepEqual(feedbackRecord({}, {},both).lab,lab)
assert.equal(labEntries({labs:Array.from({length:45},(_,i)=>({...lab,setIndex:i+1}))}).length,40)
assert.deepEqual(JSON.parse(JSON.stringify(current)),current)
assert.doesNotMatch(JSON.stringify(current),/PRIVATE|video|blob:/)
assert.deepEqual(plan(current,7),plan(original,7))
assert.deepEqual(outcomeLedger(current),outcomeLedger(original))
assert.deepEqual(fatigueReport(current),fatigueReport(original))
const review=s=>reviewModel(s,rules,'2026-03-02',{equipment:true,schedule:true,recovered:true,
  trial:true,reps:'5',reserve:'2',targetCm:'16'})
assert.equal(review(current).decision.status,'shadow')
assert.deepEqual(review(current).decision,review(original).decision)
assert.doesNotMatch(reviewHTML(review(original)),/Form Lab/)
assert.match(reviewHTML(review(current)),/Form Lab.*Set 2.*50% pace loss.*middle stall.*grinder.*0–1 RIR/)
// Retroactive uploads cannot displace evidence from a later workout.
const retro=structuredClone(current)
retro.logs[id].labs[0].recordedAt='2026-02-20T10:00:00Z'
retro.logs['6-2-0'].lab={...lab,recordedAt:'2026-02-25T10:00:00Z'}
assert.equal(review(retro).lab.date,log.workoutDate)
assert.deepEqual(review(retro).lab.metrics,retro.logs[id].labs[0])
const pending=structuredClone(current)
pending.logs[id].joints=''
assert.match(review(pending).decision.reason,/pending morning/)
assert.match(reviewHTML(review(pending)),/Form Lab/)
pending.logs[id].labs[0].stallThird='<img src=x>'
assert.doesNotMatch(reviewHTML(review(pending)),/Form Lab|<img/)
assert.ok(source('sw').includes("'/lab-attachment.js'"))
current.logs[id]=legacy
assert.match(reviewHTML(review(current)),/Set 2.*50% pace loss/)
tap(buttons({...scan,loss:24})[2])
assert.ok(!current.logs[id].lab)
assert.deepEqual(current.logs[id].labs.map(x=>x.setIndex),[2,3])
tap(buttons({...scan,loss:18})[1])
assert.deepEqual(current.logs[id].labs.map(x=>x.paceLoss),[18,24])
current.logs[id].labs[1].recordedAt='2020-01-01T10:00:00Z'
assert.match(reviewHTML(review(current)),/Set 2.*18% pace loss/)
tap(buttons().find(b=>b.textContent==='Remove S2'))
assert.deepEqual(current.logs[id].labs.map(x=>x.setIndex),[3])
tap(buttons().find(b=>b.textContent==='Remove S3'))
assert.ok(!current.logs[id].labs)
assert.equal(current.logs[id].firstRir,log.firstRir)
assert.equal(current.logs[id].lastRir,log.lastRir)
console.log('Form Lab attachment passed — one tap, privacy, stale targets, raw RIR, evidence and safety')
