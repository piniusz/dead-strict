import assert from 'node:assert/strict'
import fs from 'node:fs'
import {step,detect,summarize,hipLead,assess,strictSet} from '../web/lab-motion.js'
import site from '../dist/server/index.js'

const w=90,h=160
const image=y=>{
 const a=new Uint8Array(w*h)
 for(let row=0;row<48;row++)for(let col=0;col<40;col++){
  a[(row+y)*w+col+20]=20+(row*51+col*87+row*col)%130
 }
 return a
}
function analyze(frames,pull){
 let prev
 const rows=frames.map((img,i)=>{
  const result=prev?step(prev,img,w,h):{shift:0,n:0}
  prev=img
  return {t:i/12,...result}
 })
 const reps=detect(rows,h,pull)
 return {reps,rows,stats:summarize(reps,rows,pull)}
}
function testVideo(pull){
 const start=pull?68:44,dir=pull?-1:1,frames=[image(start)]
 const walk=(y,dy,n)=>{for(let i=1;i<=n;i++)frames.push(image(y+dy*i))}
 walk(start,0,9)
 for(let i=0;i<4;i++){
  const slow=i===3
  const p=pull&&slow?1:2,d=!pull&&slow?1:2
  walk(start,p*dir,24/p);walk(start+24*dir,0,4)
  walk(start+24*dir,-d*dir,24/d);walk(start,0,5)
 }
 return frames
}
for(const pull of [true,false]){
 const {reps,stats,rows}=analyze(testVideo(pull),pull)
 assert.equal(reps.length,4)
 assert.equal(stats.loss,50)
 assert.deepEqual(stats.rir,[0,2])
 assert.equal(summarize(reps.slice(0,2),rows).rir,null)
 assert.equal(summarize(reps,rows.filter((r,i)=>i%5===0)).rir,null)
 const shorter=structuredClone(reps);shorter.at(-1).travel*=.7
 assert.equal(summarize(shorter,rows).loss,null)
 assert(summarize(shorter,rows).flags[3].includes('Shorter travel'))
 const cheat=structuredClone(reps);cheat.at(-1).up=.5
 assert(summarize(cheat,rows,pull).flags[3].includes('Sudden speed-up'))
 assert.equal(analyze(testVideo(pull).slice(0,24),pull).reps.length,0)
}
assert.equal(analyze(Array(30).fill(image(40)),true).reps.length,0)
const poses=[0,.1,.2].map(t=>({t,body:Array.from({length:25},(_,i)=>({y:i>=23?.65-t*.5:.25,visibility:1}))}))
assert(hipLead(poses,{rise:0,up:1}))
poses[0].body[11].visibility=.1
assert(!hipLead(poses,{rise:0,up:1}))
for(const path of ['/','/lab.js','/lab.css','/lab-pose.html','/lab-motion.js']){
 const resp=await site.fetch(new Request('https://localhost'+path),{})
 assert.equal(resp.status,200)
 const csp=resp.headers.get('Content-Security-Policy')
 if(path==='/lab-pose.html')assert.match(csp,/sandbox allow-scripts/)
 else{assert.match(csp,/media-src 'self' blob:/);assert(!csp.includes('jsdelivr'))}
}
const lab=fs.readFileSync('web/lab.js','utf8')
assert.doesNotMatch(lab,/localStorage|indexedDB|fetch\(|persist\(|state\.|\/api\//)
console.log('Form Lab passed press/pull detection, motion flags, missing frames, hip visibility, isolation and policy checks')
if(process.argv[2]){
 // Optional private fixture: ffmpeg -i <portrait clip> -vf fps=12,scale=90:160:flags=area -pix_fmt gray -f rawvideo <file.gray>
 const data=fs.readFileSync(process.argv[2])
 const {reps,stats}=analyze(Array.from({length:data.length/(w*h)},(_,i)=>data.subarray(i*w*h,(i+1)*w*h)),false)
 assert.equal(reps.length,6)
 assert(reps[0].start>11&&reps.at(-1).end<37)
 assert(stats.loss>=35&&stats.loss<=65)
 console.table(reps.map(r=>({start:r.start.toFixed(2),down:r.down.toFixed(2),up:r.up.toFixed(2)})))
 console.log(stats)
}

// Simulate 4 strict reps then a fifth with an early hip rise.
{
 const {reps,rows}=analyze(testVideo(true),true)
 const tail={...reps[0],start:13,rise:13,top:14,end:15.3}
 reps.push(tail)
 for(let i=1;i<=32;i++)rows.push({t:13+(i-1)/12})
 function scan({lead=false,knees=false,hidden=false}={}){
  const frames=reps.flatMap((r,i)=>[0,.13,.28,.44].map(dt=>{
   const shift=i===4&&dt>0
   const body=[]
   for(const id of [11,12,23,24,25,26]){
    body[id]={y:(id<23?.32:id<25?.62:.87)-dt*.35-(shift&&id>=23&&lead?.055:0)-(shift&&id>=25&&knees?.06:0),visibility:hidden&&i===4?.1:.99}
   }
   return {t:r.rise+dt,body}
  }))
  return assess(reps,rows,true,frames)
 }
 const motion=scan()
 assert.deepEqual(motion.calls.map(c=>c.label),Array(5).fill('Likely strict').fill('Questionable',4))
 const assisted=scan({lead:true})
 assert.equal(assisted.calls[4].label,'Likely assisted')
 const effort=strictSet(reps,rows,assisted)
 assert.equal(effort.count,4)
 assert.equal(effort.loss,50)
 assert.deepEqual(effort.rir,[0,2])
 assert.equal(strictSet(reps,rows,assisted,[null,'Assisted']).count,1)
 assert.equal(strictSet(reps,rows,assisted,[null,'Assisted']).rir,null)
 assert.equal(strictSet(reps,rows,assisted,[,,,, 'Strict']).count,5)
 assert.equal(strictSet(reps,rows,assisted).count,4)
 tail.up=2
 assert.equal(scan({lead:true}).calls.at(-1).label,'Questionable')
 assert.equal(scan({lead:true,knees:true}).calls.at(-1).label,'Likely assisted')
 assert.equal(scan({hidden:true}).calls.at(-1).label,'Unclear')
 assert.equal(strictSet(reps,rows,assess(reps,rows,true)).count,0)
 const missing=rows.filter(r=>r.t<13.2||r.t>14)
 assert.equal(assess(reps,missing,false).calls.at(-1).label,'Unclear')
 console.log('Automatic verdicts, strict prefix, RIR, correction and obscured pulls passed')
}
